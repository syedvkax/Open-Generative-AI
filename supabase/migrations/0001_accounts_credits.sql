-- ThirdIdea: accounts, credits and billing
-- Run this once in the Supabase SQL editor (or with `supabase db push`).
--
-- Model: 1 credit = $0.01 of model cost (see lib/billing/plans.js).
-- Every change to a balance goes through the functions below so the
-- balance (profiles.credits) and the audit trail (credit_ledger) never drift.
-- Browsers can only READ their own rows; all writes happen on the server
-- with the service-role key.

-- ───────────────────────────── Tables ─────────────────────────────

create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  email               text,
  plan                text not null default 'free',
  credits             integer not null default 0,
  stripe_customer_id  text unique,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table if not exists public.credit_ledger (
  id          bigserial primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  delta       integer not null,            -- + adds credits, - spends credits
  balance     integer not null,            -- balance right after this entry
  reason      text not null,               -- signup_bonus | subscription | topup | generation_hold | generation_settle | generation_refund | admin
  ref         text,                        -- request id, Stripe id, etc.
  created_at  timestamptz not null default now()
);
create index if not exists credit_ledger_user_idx on public.credit_ledger (user_id, created_at desc);

create table if not exists public.generations (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  request_id       text unique,            -- MuAPI request id
  endpoint         text not null,          -- e.g. nano-banana-pro
  status           text not null default 'pending',  -- pending | completed | failed
  held_credits     integer not null default 0,
  charged_credits  integer not null default 0,
  cost_usd         numeric(12, 6),
  output_url       text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists generations_user_idx on public.generations (user_id, created_at desc);

create table if not exists public.subscriptions (
  user_id                 uuid primary key references public.profiles (id) on delete cascade,
  stripe_subscription_id  text unique,
  plan                    text not null,
  status                  text not null,
  current_period_end      timestamptz,
  updated_at              timestamptz not null default now()
);

-- Stripe webhook idempotency: each event id is processed once.
create table if not exists public.stripe_events (
  id          text primary key,
  type        text not null,
  created_at  timestamptz not null default now()
);

-- ───────────────────────── Row level security ─────────────────────────

alter table public.profiles       enable row level security;
alter table public.credit_ledger  enable row level security;
alter table public.generations    enable row level security;
alter table public.subscriptions  enable row level security;
alter table public.stripe_events  enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using (auth.uid() = id);

drop policy if exists "own ledger" on public.credit_ledger;
create policy "own ledger" on public.credit_ledger for select using (auth.uid() = user_id);

drop policy if exists "own generations" on public.generations;
create policy "own generations" on public.generations for select using (auth.uid() = user_id);

drop policy if exists "own subscription" on public.subscriptions;
create policy "own subscription" on public.subscriptions for select using (auth.uid() = user_id);
-- stripe_events: no policies = no browser access at all.

-- ───────────────────────── Credit functions ─────────────────────────
-- security definer + execute granted to service_role only.

-- Add (or remove, with a negative amount) credits unconditionally.
-- Used for grants, refunds and settling the final cost of a generation.
create or replace function public.adjust_credits(p_user uuid, p_delta integer, p_reason text, p_ref text default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_balance integer;
begin
  update profiles
     set credits = credits + p_delta, updated_at = now()
   where id = p_user
  returning credits into new_balance;

  if new_balance is null then
    raise exception 'profile % not found', p_user;
  end if;

  insert into credit_ledger (user_id, delta, balance, reason, ref)
  values (p_user, p_delta, new_balance, p_reason, p_ref);

  return new_balance;
end;
$$;

-- Take credits only if the balance covers them. Returns the new balance,
-- or null when there are not enough credits (nothing is changed then).
create or replace function public.hold_credits(p_user uuid, p_amount integer, p_reason text, p_ref text default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_balance integer;
begin
  if p_amount < 0 then
    raise exception 'amount must be positive';
  end if;

  update profiles
     set credits = credits - p_amount, updated_at = now()
   where id = p_user and credits >= p_amount
  returning credits into new_balance;

  if new_balance is null then
    return null;
  end if;

  insert into credit_ledger (user_id, delta, balance, reason, ref)
  values (p_user, -p_amount, new_balance, p_reason, p_ref);

  return new_balance;
end;
$$;

revoke all on function public.adjust_credits(uuid, integer, text, text) from public, anon, authenticated;
revoke all on function public.hold_credits(uuid, integer, text, text) from public, anon, authenticated;
grant execute on function public.adjust_credits(uuid, integer, text, text) to service_role;
grant execute on function public.hold_credits(uuid, integer, text, text) to service_role;

-- ───────────────────────── New-user trigger ─────────────────────────
-- Every new sign-up gets a profile and the free starter credits.
-- Change the 30 below to change the free credits.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;

  perform adjust_credits(new.id, 30, 'signup_bonus', null);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
