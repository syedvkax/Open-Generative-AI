import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/supabase/server';
import { getPlan, getTopup, stripePriceId } from '@/lib/billing/plans';
import { getStripe, ensureStripeCustomer, siteUrl } from '@/lib/billing/stripe';

// POST { kind: 'plan' | 'topup', id } → { url } of a Stripe Checkout page.
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const isPlan = body?.kind === 'plan';
  const item = isPlan ? getPlan(body?.id) : getTopup(body?.id);
  const priceId = item ? stripePriceId(item) : null;
  if (!item || !priceId) {
    return NextResponse.json({ error: 'That plan or pack is not available.' }, { status: 400 });
  }

  try {
    const customer = await ensureStripeCustomer(user);
    const base = siteUrl();
    const metadata = { user_id: user.id, kind: isPlan ? 'plan' : 'topup', item_id: item.id };

    const session = await getStripe().checkout.sessions.create({
      mode: isPlan ? 'subscription' : 'payment',
      customer,
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: user.id,
      metadata,
      ...(isPlan ? { subscription_data: { metadata } } : { payment_intent_data: { metadata } }),
      allow_promotion_codes: true,
      automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === 'true' },
      ...(process.env.STRIPE_AUTOMATIC_TAX === 'true' ? { customer_update: { address: 'auto' } } : {}),
      success_url: `${base}/account?checkout=success`,
      cancel_url: `${base}/pricing?checkout=cancelled`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('[billing] checkout failed:', error?.message);
    return NextResponse.json({ error: 'Could not start checkout. Please try again.' }, { status: 500 });
  }
}
