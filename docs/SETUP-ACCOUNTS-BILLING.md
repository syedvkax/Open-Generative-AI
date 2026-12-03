# Accounts, credits and billing — setup

This adds sign-in, a credit balance per user, Stripe subscriptions and top-ups,
and a server-side gateway so customers never see the MuAPI key.

## How it works

1. A visitor signs in (Google or an emailed link) through Supabase Auth.
   New accounts get **30 free credits**.
2. The studio calls `/api/api/v1/...` as before. The gateway
   (`lib/gateway/muapi.js`) checks the sign-in cookie, then:
   - **Paid generation:** asks MuAPI for a price estimate, **holds** that many
     credits (+25%), sends the job with the server's MuAPI key, then **settles**
     to MuAPI's real charge and returns the rest of the hold.
   - **Failed job:** credits are refunded automatically.
   - **Polling a job:** only the user who started it can read it.
   - **Balance and history:** come from our database, never MuAPI's shared account.
3. **1 credit = $0.01 of MuAPI cost.** Plans sell credits at $0.025–$0.030.
4. Stripe grants credits: each paid subscription invoice adds the plan's monthly
   credits; each top-up pack adds its credits once.

Workflows, Agents, Design Agent and Explore Apps are **hidden** for now: they
run inside the one MuAPI account all users share, so users could see each
other's work. Turn them on only for your own testing
(`ENABLE_SHARED_STUDIOS=true` and `NEXT_PUBLIC_ENABLE_SHARED_STUDIOS=true`).

## One-time setup

### 1. Install the new packages

```bash
npm install
```

This adds `@supabase/ssr`, `@supabase/supabase-js`, `stripe` and `server-only`,
and updates `package-lock.json` (commit it).

### 2. Supabase

1. Create a project at supabase.com (free tier is fine to start).
2. **SQL Editor → New query**, paste `supabase/migrations/0001_accounts_credits.sql`, run it.
   Then do the same with `supabase/migrations/0002_referrals_affiliates.sql` (referrals and affiliates).
   Both files are safe to run again.
3. **Authentication → URL Configuration:**
   - Site URL: `http://localhost:3000` (later your real domain)
   - Redirect URLs: add `http://localhost:3000/auth/callback` and `https://YOUR-DOMAIN/auth/callback`
4. **Authentication → Providers → Google:** turn on and paste a Google OAuth
   client id/secret (Google Cloud Console → Credentials). Email links work without this.
5. **Project Settings → API:** copy the URL, `anon` key and `service_role` key.

### 3. Stripe (your Wyoming LLC account)

1. **Product catalog:** create 4 products with a **monthly recurring** price
   (Starter $12, Creator $29, Business $79, Agency $199) and 3 products with a
   **one-time** price (300 credits $10, 1,000 credits $30, 3,500 credits $90).
   Copy each `price_...` id.
2. **Settings → Billing → Customer portal:** turn it on (lets customers change plan, cancel, update card).
3. **Developers → Webhooks → Add endpoint:**
   - URL: `https://YOUR-DOMAIN/api/billing/webhook`
   - Events: `checkout.session.completed`, `invoice.paid`,
     `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`,
     `charge.refunded`, `charge.dispute.created` (the last two cancel affiliate commission on refunds and chargebacks)
   - Copy the signing secret (`whsec_...`).
4. For local testing, install the Stripe CLI and run
   `stripe listen --forward-to localhost:3000/api/billing/webhook`
   (it prints a `whsec_...` to use locally).

### 4. Environment variables

Copy `.env.example` to `.env.local` and fill everything in. On Vercel, add the
same variables under **Project → Settings → Environment Variables**.

### 5. Run it

```bash
npm run dev
```

Open http://localhost:3000 → you're sent to `/login` → sign in → studio shows
"30 credits" in the header. Try a cheap image model, then check
`/account` for the credit history.

## Test checklist

- [ ] Sign in with an email link and with Google
- [ ] New account shows 30 credits
- [ ] A cheap image generation lowers the balance by the right amount
- [ ] A generation with too few credits shows "Not enough credits"
- [ ] Stripe test card `4242 4242 4242 4242` on `/pricing` → plan credits arrive
- [ ] Top-up pack adds credits once (re-sending the webhook doesn't double it)
- [ ] Cancel in the portal → plan returns to Free at period end
- [ ] Signed-out calls to `/api/api/v1/...` return 401

## Changing prices or credits

- Plan prices: change them in Stripe, and the numbers shown in `lib/billing/plans.js`.
- Credits per plan / pack: `lib/billing/plans.js`.
- Free sign-up credits: the `30` in the SQL trigger (`handle_new_user`).
- Markup on model cost: `CREDITS_PER_USD` (default 100 = 1 credit per cent).

## Safety and admin

- Relaxed-moderation ("spicy") models are removed from the catalog and refused
  by the server. Prompts are checked by built-in rules before any credits are
  held; set `OPENAI_API_KEY` to add OpenAI's free moderation check.
- `/admin` shows users, subscribers, generations and model cost, and lets you
  give or take credits. Only emails in `ADMIN_EMAILS` can open it.
- Referrals and affiliates (rules in `lib/referrals/rules.js`):
  - Every user has an invite link (`/?ref=code`). When an invited friend first pays,
    the inviter gets 200 credits and the friend 100 bonus credits.
  - Affiliates apply at `/account/affiliate`; approve them at `/admin/affiliates`.
    They earn 30% of what their customers pay (before tax) for 12 months.
    Each commission is held 30 days; refunds and chargebacks reduce or cancel it.
  - Monthly payout: in `/admin/affiliates`, record the affiliate's tax form
    (W-9 / W-8BEN), send the "Ready" amount in PayPal or Wise, then record the
    payout with the transaction id. Minimum $50.
- `/terms`, `/privacy`, `/refund-policy` and `/affiliate-terms` are drafts: fill in the company name and contact
  email and have a lawyer review them.

## Known follow-ups

- Per-user separation for Workflows/Agents so they can be switched on.
- Copy generated media to our own storage (R2) — results still live on MuAPI's CDN.
- `/account`, `/login` and `/admin` are still English only; the public site and the affiliate pages are in all 20 languages.
