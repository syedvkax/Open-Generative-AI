import 'server-only';
import Stripe from 'stripe';
import { createAdminClient } from '@/lib/supabase/admin';

let stripeClient = null;

export function getStripe() {
  if (stripeClient) return stripeClient;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
  stripeClient = new Stripe(key);
  return stripeClient;
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
}

// Returns the user's Stripe customer id, creating the customer once.
export async function ensureStripeCustomer(user) {
  const db = createAdminClient();
  const { data: profile, error } = await db
    .from('profiles')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .single();
  if (error) throw error;
  if (profile?.stripe_customer_id) return profile.stripe_customer_id;

  const customer = await getStripe().customers.create({
    email: user.email || undefined,
    metadata: { user_id: user.id },
  });
  await db.from('profiles').update({ stripe_customer_id: customer.id }).eq('id', user.id);
  return customer.id;
}

export async function userIdForCustomer(customerId) {
  if (!customerId) return null;
  const db = createAdminClient();
  const { data } = await db
    .from('profiles')
    .select('id')
    .eq('stripe_customer_id', customerId)
    .maybeSingle();
  return data?.id || null;
}
