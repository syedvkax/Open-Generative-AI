// Plans, top-up packs and the credit rule, in one place.
// Prices live in Stripe; this file maps each Stripe price id (from env vars)
// to how many credits it grants. Change numbers here, not in the code paths.

// 1 credit = $0.01 of what MuAPI charges us for a generation.
export const CREDITS_PER_USD = Number(process.env.CREDITS_PER_USD || 100);

// Credits a brand-new account starts with (also set in the SQL trigger).
export const FREE_SIGNUP_CREDITS = 30;

export const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    priceUsd: 12,
    monthlyCredits: 400,
    stripePriceEnv: 'STRIPE_PRICE_STARTER',
    features: ['400 credits / month', 'All models', 'Scheduler', 'No watermark'],
    featureKeys: ['f.allModels', 'f.scheduler', 'f.noWatermark'],
  },
  {
    id: 'creator',
    name: 'Creator',
    priceUsd: 29,
    monthlyCredits: 1100,
    stripePriceEnv: 'STRIPE_PRICE_CREATOR',
    features: ['1,100 credits / month', '1 autopilot agent', 'Brand kit + editor', 'Analytics'],
    featureKeys: ['f.allModels', 'f.agent', 'f.brandKit', 'f.analytics'],
    highlight: true,
  },
  {
    id: 'business',
    name: 'Business',
    priceUsd: 79,
    monthlyCredits: 3200,
    stripePriceEnv: 'STRIPE_PRICE_BUSINESS',
    features: ['3,200 credits / month', '3 brands, 3 seats', 'Ad Studio + approvals', 'Priority queue'],
    featureKeys: ['f.allModels', 'f.team3', 'f.adStudio', 'f.priority'],
  },
  {
    id: 'agency',
    name: 'Agency',
    priceUsd: 199,
    monthlyCredits: 8000,
    stripePriceEnv: 'STRIPE_PRICE_AGENCY',
    features: ['8,000 credits / month', '10 brands, 10 seats', 'Client workspaces', 'API access'],
    featureKeys: ['f.allModels', 'f.team10', 'f.clients', 'f.api'],
  },
];

export const TOPUPS = [
  { id: 'topup_300', name: '300 credits', priceUsd: 10, credits: 300, stripePriceEnv: 'STRIPE_PRICE_TOPUP_300' },
  { id: 'topup_1000', name: '1,000 credits', priceUsd: 30, credits: 1000, stripePriceEnv: 'STRIPE_PRICE_TOPUP_1000' },
  { id: 'topup_3500', name: '3,500 credits', priceUsd: 90, credits: 3500, stripePriceEnv: 'STRIPE_PRICE_TOPUP_3500' },
];

export function getPlan(id) {
  return PLANS.find((plan) => plan.id === id) || null;
}

export function getTopup(id) {
  return TOPUPS.find((pack) => pack.id === id) || null;
}

export function stripePriceId(item, env = process.env) {
  return env[item.stripePriceEnv] || null;
}

// Reverse lookup used by the Stripe webhook: which plan is this price?
export function planForStripePrice(priceId, env = process.env) {
  if (!priceId) return null;
  return PLANS.find((plan) => env[plan.stripePriceEnv] === priceId) || null;
}

// Credits charged for a generation that cost us `usd`. Always at least 1.
export function creditsForUsd(usd) {
  const value = Number(usd);
  if (!Number.isFinite(value) || value <= 0) return 0;
  // Round to 6 decimals first so float noise (0.7200000001) doesn't add a credit.
  return Math.max(1, Math.ceil(Number((value * CREDITS_PER_USD).toFixed(6))));
}
