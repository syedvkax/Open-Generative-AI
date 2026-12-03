-- ThirdIdea: refer-a-friend credits and the affiliate program.
-- Run once in the Supabase SQL editor, after 0001_accounts_credits.sql.
--
-- Two kinds of link share one code space (referral_codes):
--   friend    — every user has one; when a friend first pays, the referrer
--               gets 200 credits and the friend 100 bonus credits.
--   affiliate — approved affiliates; they earn 30% of what their customers
--               pay for 12 months, held 30 days, paid out monthly.
-- People arriving through an affiliate link also get the 100 bonus credits.
-- Browsers can only READ their own rows; every write happens on the server.

-- ───────────────────────────── Tables ─────────────────────────────

create table if not exists public.referral_codes (
  code        text primary key check (code ~ '^[a-z0-9][a-z0-9-]{2,23}$'),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  kind        text not null check (kind in ('friend', 'affiliate')),
  created_at  timestamptz not null default now()
);
create unique index if not exists referral_codes_one_per_kind on public.referral_codes (user_id, kind);

create table if not exists public.affiliates (
  user_id          uuid primary key references public.profiles (id) on delete cascade,
  code             text not null unique references public.referral_codes (code),
  status           text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'suspended')),
  rate             numeric(5, 4) not null default 0.30,   -- share of each payment
  months           integer not null default 12,           -- how long a customer earns commission
  full_name        text not null,
  country          text,
  channels         text not null,                         -- links to website / social accounts
  audience_size    integer,
  promotion_plan   text,
  payout_method    text not null check (payout_method in ('paypal', 'wise')),
  payout_email     text not null,
  tax_form         text not null default 'none' check (tax_form in ('none', 'w9', 'w8ben')),
  admin_note       text,
  applied_at       timestamptz not null default now(),
  decided_at       timestamptz,
  updated_at       timestamptz not null default now()
);

-- One row per referred person. A person can be referred only once.
create table if not exists public.referrals (
  referred_user_id  uuid primary key references public.profiles (id) on delete cascade,
  referrer_user_id  uuid not null references public.profiles (id) on delete cascade,
  kind              text not null check (kind in ('friend', 'affiliate')),
  code              text not null,
  created_at        timestamptz not null default now(),
  first_paid_at     timestamptz,
  rewarded_at       timestamptz,          -- when the bonus credits were given
  check (referred_user_id <> referrer_user_id)
);
create index if not exists referrals_referrer_idx on public.referrals (referrer_user_id, created_at desc);

create table if not exists public.affiliate_payouts (
  id                 uuid primary key default gen_random_uuid(),
  affiliate_user_id  uuid not null references public.affiliates (user_id) on delete cascade,
  amount_usd         numeric(12, 2) not null check (amount_usd > 0),
  method             text not null,
  reference          text,                 -- PayPal / Wise transaction id
  paid_by            text,
  paid_at            timestamptz not null default now()
);
create index if not exists affiliate_payouts_aff_idx on public.affiliate_payouts (affiliate_user_id, paid_at desc);

-- One commission per customer payment. payment_ref is the Stripe invoice or
-- checkout session id, so a repeated webhook can't pay twice.
create table if not exists public.affiliate_commissions (
  id                 bigserial primary key,
  affiliate_user_id  uuid not null references public.affiliates (user_id) on delete cascade,
  referred_user_id   uuid not null references public.profiles (id) on delete cascade,
  payment_ref        text not null unique,
  payment_intent     text,
  gross_cents        integer,                   -- charged incl. tax, to match refunds
  amount_usd         numeric(12, 2) not null,   -- what the customer paid, before tax
  refunded_usd       numeric(12, 2) not null default 0,
  commission_usd     numeric(12, 2) not null,
  status             text not null default 'pending' check (status in ('pending', 'paid', 'void')),
  available_at       timestamptz not null,       -- end of the 30-day hold
  payout_id          uuid references public.affiliate_payouts (id),
  note               text,
  created_at         timestamptz not null default now()
);
create index if not exists affiliate_commissions_aff_idx on public.affiliate_commissions (affiliate_user_id, created_at desc);
create index if not exists affiliate_commissions_pi_idx on public.affiliate_commissions (payment_intent);

-- ───────────────────────── Row level security ─────────────────────────

alter table public.referral_codes         enable row level security;
alter table public.affiliates             enable row level security;
alter table public.referrals              enable row level security;
alter table public.affiliate_payouts      enable row level security;
alter table public.affiliate_commissions  enable row level security;

drop policy if exists "own codes" on public.referral_codes;
create policy "own codes" on public.referral_codes for select using (auth.uid() = user_id);

drop policy if exists "own affiliate" on public.affiliates;
create policy "own affiliate" on public.affiliates for select using (auth.uid() = user_id);

drop policy if exists "own referrals" on public.referrals;
create policy "own referrals" on public.referrals for select using (auth.uid() = referrer_user_id);

drop policy if exists "own payouts" on public.affiliate_payouts;
create policy "own payouts" on public.affiliate_payouts for select using (auth.uid() = affiliate_user_id);

drop policy if exists "own commissions" on public.affiliate_commissions;
create policy "own commissions" on public.affiliate_commissions for select using (auth.uid() = affiliate_user_id);

-- ───────────────────────── Payout function ─────────────────────────
-- Marks every payable commission of one affiliate as paid in a single step
-- and records the payout. Returns the amount, or null if nothing was due.

create or replace function public.record_affiliate_payout(p_affiliate uuid, p_method text, p_reference text, p_paid_by text)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  total numeric(12, 2);
  payout uuid;
begin
  -- Lock the affiliate's payable rows so two clicks can't pay twice.
  perform 1 from affiliate_commissions
   where affiliate_user_id = p_affiliate and status = 'pending' and available_at <= now()
   for update;

  select coalesce(sum(commission_usd), 0) into total
    from affiliate_commissions
   where affiliate_user_id = p_affiliate and status = 'pending' and available_at <= now();

  if total <= 0 then
    return null;
  end if;

  insert into affiliate_payouts (affiliate_user_id, amount_usd, method, reference, paid_by)
  values (p_affiliate, total, p_method, p_reference, p_paid_by)
  returning id into payout;

  update affiliate_commissions
     set status = 'paid', payout_id = payout
   where affiliate_user_id = p_affiliate and status = 'pending' and available_at <= now();

  return total;
end;
$$;

revoke all on function public.record_affiliate_payout(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.record_affiliate_payout(uuid, text, text, text) to service_role;
