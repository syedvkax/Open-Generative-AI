import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { round2 } from '@/lib/referrals/rules';

// A record of every customer payment, for the admin Money view. Never
// throws: billing must keep working even if this bookkeeping fails.
export async function recordPayment({ id, userId, kind, item, grossCents, amountUsd, paymentIntent }) {
  if (!id || !(amountUsd > 0)) return;
  try {
    const gross = Number(grossCents || 0) / 100;
    await createAdminClient().from('payments').upsert({
      id,
      user_id: userId || null,
      kind,
      item: item || null,
      amount_usd: round2(amountUsd),
      tax_usd: round2(Math.max(0, gross - amountUsd)),
      payment_intent: paymentIntent || null,
    }, { onConflict: 'id', ignoreDuplicates: true });
  } catch (error) {
    console.error('[payments] record failed', error?.message);
  }
}

// charge.refunded: find the payment (by payment id, else customer + amount)
// and store how much was refunded, before tax.
export async function recordRefund(charge, refundedCents) {
  try {
    const db = createAdminClient();
    let row = null;
    if (charge.payment_intent) {
      ({ data: row } = await db.from('payments').select('id, amount_usd, tax_usd').eq('payment_intent', charge.payment_intent).maybeSingle());
    }
    if (!row && charge.customer) {
      const { data: profile } = await db.from('profiles').select('id').eq('stripe_customer_id', charge.customer).maybeSingle();
      if (profile) {
        const { data: rows } = await db.from('payments').select('id, amount_usd, tax_usd').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(20);
        row = (rows || []).find((p) => Math.round((Number(p.amount_usd) + Number(p.tax_usd)) * 100) === Number(charge.amount)) || null;
      }
    }
    if (!row) return;
    const gross = Number(row.amount_usd) + Number(row.tax_usd);
    const share = gross > 0 ? Math.min(1, Number(refundedCents || 0) / 100 / gross) : 1;
    await db.from('payments').update({ refunded_usd: round2(Number(row.amount_usd) * share) }).eq('id', row.id);
  } catch (error) {
    console.error('[payments] refund record failed', error?.message);
  }
}
