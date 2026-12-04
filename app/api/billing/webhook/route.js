import { NextResponse } from 'next/server';
import { getStripe, userIdForCustomer } from '@/lib/billing/stripe';
import { getTopup, planForStripePrice } from '@/lib/billing/plans';
import { grantCredits } from '@/lib/credits';
import { createAdminClient } from '@/lib/supabase/admin';
import { onCustomerPayment, onChargeReversed } from '@/lib/referrals';
import { invoiceAmountUsd, sessionAmountUsd } from '@/lib/referrals/rules';
import { recordPayment, recordRefund } from '@/lib/payments';

// Stripe → us. Grants credits for paid invoices and top-ups, and keeps the
// user's plan in sync. Each Stripe event is processed once (stripe_events).
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ACTIVE = new Set(['active', 'trialing']);

function subscriptionIdOf(invoice) {
  return (
    invoice.subscription ||
    invoice.parent?.subscription_details?.subscription ||
    null
  );
}

function priceIdOfInvoice(invoice) {
  const line = invoice.lines?.data?.find((l) => l.price || l.pricing) || invoice.lines?.data?.[0];
  return line?.price?.id || line?.pricing?.price_details?.price || null;
}

function priceIdOfSubscription(subscription) {
  return subscription.items?.data?.[0]?.price?.id || null;
}

function periodEndOf(subscription) {
  const seconds = subscription.current_period_end || subscription.items?.data?.[0]?.current_period_end;
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}

async function resolveUserId(object) {
  return (
    object.metadata?.user_id ||
    object.parent?.subscription_details?.metadata?.user_id ||
    object.subscription_details?.metadata?.user_id ||
    (await userIdForCustomer(object.customer))
  );
}

async function syncSubscription(subscription) {
  const db = createAdminClient();
  const userId = await resolveUserId(subscription);
  if (!userId) return;

  const plan = planForStripePrice(priceIdOfSubscription(subscription));
  const isActive = ACTIVE.has(subscription.status);

  await db.from('subscriptions').upsert({
    user_id: userId,
    stripe_subscription_id: subscription.id,
    plan: plan?.id || 'unknown',
    status: subscription.status,
    current_period_end: periodEndOf(subscription),
    updated_at: new Date().toISOString(),
  });

  await db
    .from('profiles')
    .update({ plan: isActive && plan ? plan.id : 'free', updated_at: new Date().toISOString() })
    .eq('id', userId);
}

async function handleEvent(event) {
  const object = event.data.object;

  switch (event.type) {
    // One-off top-up packs.
    case 'checkout.session.completed': {
      if (object.mode !== 'payment' || object.payment_status !== 'paid') return;
      const pack = getTopup(object.metadata?.item_id);
      const userId = object.metadata?.user_id || object.client_reference_id;
      if (!pack || !userId) return;
      // Referral first: it is safe to repeat, credit grants are not.
      await onCustomerPayment({
        userId,
        paymentRef: object.id,
        paymentIntent: typeof object.payment_intent === 'string' ? object.payment_intent : object.payment_intent?.id,
        grossCents: object.amount_total,
        amountUsd: sessionAmountUsd(object),
        paidAt: new Date((object.created || Date.now() / 1000) * 1000),
      });
      await grantCredits(userId, pack.credits, 'topup', object.id);
      await recordPayment({
        id: object.id, userId, kind: 'topup', item: pack.id,
        grossCents: object.amount_total, amountUsd: sessionAmountUsd(object),
        paymentIntent: typeof object.payment_intent === 'string' ? object.payment_intent : object.payment_intent?.id,
      });
      return;
    }

    // Subscriptions: every paid invoice (first month and each renewal) adds the plan's credits.
    case 'invoice.paid': {
      if (!subscriptionIdOf(object)) return;
      const plan = planForStripePrice(priceIdOfInvoice(object));
      const userId = await resolveUserId(object);
      if (!plan || !userId) {
        console.warn('[billing] paid invoice with unknown plan or user', object.id);
        return;
      }
      await onCustomerPayment({
        userId,
        paymentRef: object.id,
        paymentIntent: typeof object.payment_intent === 'string' ? object.payment_intent : object.payment_intent?.id,
        grossCents: object.amount_paid,
        amountUsd: invoiceAmountUsd(object),
        paidAt: new Date((object.status_transitions?.paid_at || object.created || Date.now() / 1000) * 1000),
      });
      await grantCredits(userId, plan.monthlyCredits, 'subscription', object.id);
      await recordPayment({
        id: object.id, userId, kind: 'subscription', item: plan.id,
        grossCents: object.amount_paid, amountUsd: invoiceAmountUsd(object),
        paymentIntent: typeof object.payment_intent === 'string' ? object.payment_intent : object.payment_intent?.id,
      });
      await createAdminClient()
        .from('profiles')
        .update({ plan: plan.id, updated_at: new Date().toISOString() })
        .eq('id', userId);
      return;
    }

    // Refunds and chargebacks reduce or cancel affiliate commission.
    case 'charge.refunded':
      await onChargeReversed({ charge: object, reversedCents: object.amount_refunded, ref: event.id });
      await recordRefund(object, object.amount_refunded);
      return;

    case 'charge.dispute.created': {
      const chargeId = typeof object.charge === 'string' ? object.charge : object.charge?.id;
      if (!chargeId) return;
      const charge = await getStripe().charges.retrieve(chargeId);
      await onChargeReversed({ charge, reversedCents: charge.amount, ref: event.id });
      return;
    }

    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      await syncSubscription(object);
      return;

    default:
      return;
  }
}

export async function POST(request) {
  const signature = request.headers.get('stripe-signature');
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event;
  try {
    const rawBody = await request.text();
    event = getStripe().webhooks.constructEvent(rawBody, signature, secret);
  } catch (error) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const db = createAdminClient();

  // Claim the event; a duplicate delivery hits the primary key and is skipped.
  const { error: claimError } = await db.from('stripe_events').insert({ id: event.id, type: event.type });
  if (claimError) {
    if (claimError.code === '23505') return NextResponse.json({ received: true, duplicate: true });
    console.error('[billing] could not record event', claimError.message);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  try {
    await handleEvent(event);
    return NextResponse.json({ received: true });
  } catch (error) {
    // Release the claim so Stripe's retry can process it again.
    await db.from('stripe_events').delete().eq('id', event.id);
    console.error('[billing] webhook failed', event.type, error?.message);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}
