import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/supabase/server';
import { getStripe, ensureStripeCustomer, siteUrl } from '@/lib/billing/stripe';

// POST → { url } of the Stripe customer portal (change plan, cancel, invoices).
export const dynamic = 'force-dynamic';

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  try {
    const customer = await ensureStripeCustomer(user);
    const session = await getStripe().billingPortal.sessions.create({
      customer,
      return_url: `${siteUrl()}/account`,
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('[billing] portal failed:', error?.message);
    return NextResponse.json({ error: 'Could not open billing. Please try again.' }, { status: 500 });
  }
}
