-- ThirdIdea: admin controls, security limits, covers and email.
-- Run once in the Supabase SQL editor, after 0001 and 0002. Safe to re-run.
-- Everything here is server-only: browsers get no access to these tables
-- except where a policy below says otherwise.

-- ───────────────────────── Site settings ─────────────────────────
-- One row per setting. The app falls back to built-in defaults when a key
-- is missing, so this table can start empty.

create table if not exists public.site_settings (
  key         text primary key,
  value       jsonb not null,
  updated_by  text,
  updated_at  timestamptz not null default now()
);

-- ───────────────────────── Models and covers ─────────────────────────

create table if not exists public.model_settings (
  model_id    text primary key,          -- the studio model id, e.g. nano-banana
  enabled     boolean not null default true,
  featured    boolean not null default false,
  is_new      boolean not null default false,
  markup      numeric(6, 3) not null default 1.000 check (markup >= 0.5 and markup <= 10),
  sort        integer,
  updated_by  text,
  updated_at  timestamptz not null default now()
);

-- Pictures and clips shown on the website. key is 'model:<id>' or 'studio:<id>'.
create table if not exists public.media_covers (
  key           text primary key,
  url           text,
  kind          text not null default 'image' check (kind in ('image', 'video')),
  source        text not null default 'upload' check (source in ('upload', 'generated', 'url')),
  prompt        text,
  model_id      text,                    -- model used to generate it
  request_id    text,                    -- MuAPI job while generating
  status        text not null default 'ready' check (status in ('ready', 'pending', 'failed')),
  cost_usd      numeric(12, 6),
  error         text,
  updated_by    text,
  updated_at    timestamptz not null default now()
);

-- Public bucket for covers (images and short clips).
insert into storage.buckets (id, name, public)
values ('covers', 'covers', true)
on conflict (id) do nothing;

-- ───────────────────────── Users ─────────────────────────

alter table public.profiles add column if not exists status text not null default 'active';
alter table public.profiles drop constraint if exists profiles_status_check;
alter table public.profiles add constraint profiles_status_check check (status in ('active', 'suspended', 'banned'));
alter table public.profiles add column if not exists admin_note text;
alter table public.profiles add column if not exists signup_ip_hash text;
alter table public.profiles add column if not exists last_seen_at timestamptz;
alter table public.profiles add column if not exists daily_credit_cap integer;   -- null = use the site default
alter table public.profiles add column if not exists marketing_opt_in boolean not null default false;
alter table public.profiles add column if not exists unsubscribe_token uuid not null default gen_random_uuid();
alter table public.profiles add column if not exists welcome_sent_at timestamptz;
create index if not exists profiles_signup_ip_idx on public.profiles (signup_ip_hash, created_at);
create index if not exists profiles_email_idx on public.profiles (lower(email));

alter table public.generations add column if not exists hidden boolean not null default false;
alter table public.generations add column if not exists prompt_excerpt text;
create index if not exists generations_created_idx on public.generations (created_at desc);

-- Users must not see generations an admin removed.
drop policy if exists "own generations" on public.generations;
drop policy if exists "Users read own generations" on public.generations;
create policy "own generations" on public.generations for select using (auth.uid() = user_id and hidden = false);

-- New sign-ups: free credits come from site_settings (default 30).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  bonus integer;
begin
  insert into profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;

  select coalesce((select (value #>> '{}')::integer from site_settings where key = 'signup_credits'), 30)
    into bonus;
  if bonus > 0 then
    perform adjust_credits(new.id, bonus, 'signup_bonus', null);
  end if;
  return new;
exception when others then
  -- Never block a sign-up because of a bad setting value.
  insert into profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end;
$$;

-- ───────────────────────── Payments (for the money view) ─────────────────────────

create table if not exists public.payments (
  id            text primary key,           -- Stripe invoice or checkout session id
  user_id       uuid references public.profiles (id) on delete set null,
  kind          text not null check (kind in ('subscription', 'topup')),
  item          text,                       -- plan or pack id
  amount_usd    numeric(12, 2) not null,    -- before tax
  tax_usd       numeric(12, 2) not null default 0,
  refunded_usd  numeric(12, 2) not null default 0,
  payment_intent text,
  created_at    timestamptz not null default now()
);
create index if not exists payments_created_idx on public.payments (created_at desc);
create index if not exists payments_pi_idx on public.payments (payment_intent);

-- ───────────────────────── Rate limits and spend caps ─────────────────────────

create table if not exists public.rate_limits (
  key           text primary key,
  window_start  timestamptz not null,
  hits          integer not null
);

-- Counts one hit for `p_key`. True when still within p_max hits per window.
create or replace function public.hit_rate_limit(p_key text, p_window_seconds integer, p_max integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_hits integer;
begin
  insert into rate_limits (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update
    set hits = case when rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then 1 else rate_limits.hits + 1 end,
        window_start = case when rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then now() else rate_limits.window_start end
  returning hits into current_hits;

  -- Keep the table small.
  if random() < 0.01 then
    delete from rate_limits where window_start < now() - interval '2 days';
  end if;

  return current_hits <= p_max;
end;
$$;

-- Credits a user has spent on generations since a time (holds minus returns).
create or replace function public.credits_spent_since(p_user uuid, p_since timestamptz)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(-sum(delta), 0)::integer
    from credit_ledger
   where user_id = p_user
     and created_at >= p_since
     and (reason like 'hold:%' or reason in ('generation_settle', 'generation_refund'));
$$;

-- ───────────────────────── Moderation log ─────────────────────────

create table if not exists public.moderation_events (
  id              bigserial primary key,
  user_id         uuid references public.profiles (id) on delete set null,
  endpoint        text,
  reason          text not null,
  prompt_excerpt  text,
  created_at      timestamptz not null default now()
);
create index if not exists moderation_events_created_idx on public.moderation_events (created_at desc);

-- ───────────────────────── Gift credit codes ─────────────────────────

create table if not exists public.credit_codes (
  code        text primary key check (code ~ '^[A-Z0-9][A-Z0-9-]{3,31}$'),
  credits     integer not null check (credits > 0 and credits <= 100000),
  max_uses    integer not null default 1 check (max_uses > 0),
  uses        integer not null default 0,
  expires_at  timestamptz,
  active      boolean not null default true,
  note        text,
  created_by  text,
  created_at  timestamptz not null default now()
);

create table if not exists public.credit_code_redemptions (
  code        text not null references public.credit_codes (code) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (code, user_id)
);

-- Redeems a code once per user. Returns the credits added, or an error word.
create or replace function public.redeem_credit_code(p_user uuid, p_code text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  row credit_codes%rowtype;
begin
  select * into row from credit_codes where code = upper(trim(p_code)) for update;
  if not found or not row.active then return 'invalid'; end if;
  if exists (select 1 from credit_code_redemptions r where r.code = row.code and r.user_id = p_user) then return 'already'; end if;
  if row.expires_at is not null and row.expires_at < now() then return 'expired'; end if;
  if row.uses >= row.max_uses then return 'used_up'; end if;

  begin
    insert into credit_code_redemptions (code, user_id) values (row.code, p_user);
  exception when unique_violation then
    return 'already';
  end;

  update credit_codes set uses = uses + 1 where code = row.code;
  perform adjust_credits(p_user, row.credits, 'gift_code', row.code);
  return row.credits::text;
end;
$$;

-- ───────────────────────── Admins and audit log ─────────────────────────

create table if not exists public.admin_users (
  email       text primary key check (email = lower(email)),
  role        text not null check (role in ('owner', 'support', 'finance')),
  added_by    text,
  created_at  timestamptz not null default now()
);

create table if not exists public.admin_audit_log (
  id           bigserial primary key,
  admin_email  text not null,
  action       text not null,
  target       text,
  details      jsonb,
  created_at   timestamptz not null default now()
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);

-- ───────────────────────── Email ─────────────────────────

create table if not exists public.email_campaigns (
  id           uuid primary key default gen_random_uuid(),
  subject      text not null,
  body         text not null,              -- plain text / simple markdown
  audience     text not null check (audience in ('all_opted_in', 'paying', 'free', 'test')),
  status       text not null default 'draft' check (status in ('draft', 'sending', 'sent', 'failed')),
  sent_count   integer not null default 0,
  error        text,
  created_by   text,
  created_at   timestamptz not null default now(),
  sent_at      timestamptz
);

-- ───────────────────────── Lock everything down ─────────────────────────

alter table public.site_settings           enable row level security;
alter table public.model_settings          enable row level security;
alter table public.media_covers            enable row level security;
alter table public.payments                enable row level security;
alter table public.rate_limits             enable row level security;
alter table public.moderation_events       enable row level security;
alter table public.credit_codes            enable row level security;
alter table public.credit_code_redemptions enable row level security;
alter table public.admin_users             enable row level security;
alter table public.admin_audit_log         enable row level security;
alter table public.email_campaigns         enable row level security;

-- Covers are public pictures anyway; allow reading them.
drop policy if exists "covers are public" on public.media_covers;
create policy "covers are public" on public.media_covers for select using (status = 'ready');

revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.credits_spent_since(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.redeem_credit_code(uuid, text) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
grant execute on function public.credits_spent_since(uuid, timestamptz) to service_role;
grant execute on function public.redeem_credit_code(uuid, text) to service_role;
