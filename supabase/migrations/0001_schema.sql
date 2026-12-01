-- NISSA PADEL — schéma initial
create extension if not exists btree_gist;

create type public.user_role as enum ('member', 'coach', 'staff', 'admin', 'super_admin');
create type public.activity as enum ('padel', 'pickleball');
create type public.booking_status as enum ('pending', 'confirmed', 'cancelled', 'completed', 'no_show');
create type public.payment_method as enum ('card', 'credits', 'cash');
create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'refunded', 'partially_refunded');
create type public.ledger_kind as enum ('plan_purchase', 'booking_debit', 'booking_refund', 'event_debit', 'event_refund', 'admin_adjustment');
create type public.registration_status as enum ('registered', 'waitlist', 'cancelled');

-- Profils (1 pour 1 avec auth.users)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  role public.user_role not null default 'member',
  created_at timestamptz not null default now()
);

-- Paramètres du club (ligne unique)
create table public.club_settings (
  id boolean primary key default true check (id),
  timezone text not null default 'Europe/Paris',
  cancel_deadline_hours int not null default 24 check (cancel_deadline_hours >= 0),
  hold_minutes int not null default 10 check (hold_minutes > 0)
);
insert into public.club_settings default values;

create table public.courts (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  activity public.activity not null,
  active boolean not null default true,
  position int not null default 0
);

-- Horaires d'ouverture par jour (0 = dimanche ... 6 = samedi, heure locale du club)
create table public.opening_hours (
  weekday smallint primary key check (weekday between 0 and 6),
  opens time not null,
  closes time not null,
  closed boolean not null default false,
  check (closes > opens)
);
insert into public.opening_hours (weekday, opens, closes) select d, '08:00', '23:00' from generate_series(0, 6) d;

-- Tarifs : prix par activité et par durée (modifiables en administration)
create table public.price_rules (
  id uuid primary key default gen_random_uuid(),
  activity public.activity not null,
  duration_minutes int not null check (duration_minutes > 0),
  price_cents int not null check (price_cents >= 0),
  active boolean not null default true,
  unique (activity, duration_minutes)
);

-- Fermetures / blocages de terrain
create table public.court_blocks (
  id uuid primary key default gen_random_uuid(),
  court_id uuid not null references public.courts (id) on delete cascade,
  during tstzrange not null,
  reason text,
  created_at timestamptz not null default now(),
  exclude using gist (court_id with =, during with &&)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  court_id uuid not null references public.courts (id),
  user_id uuid not null references public.profiles (id),
  activity public.activity not null,
  during tstzrange not null,
  status public.booking_status not null default 'pending',
  price_cents int not null check (price_cents >= 0),
  payment_method public.payment_method,
  hold_expires_at timestamptz,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  -- Garantie anti-double réservation, au niveau base de données
  constraint no_double_booking exclude using gist (court_id with =, during with &&)
    where (status in ('pending', 'confirmed', 'completed', 'no_show'))
);
create index bookings_user_idx on public.bookings (user_id, lower(during) desc);

create table public.booking_players (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  user_id uuid references public.profiles (id),
  display_name text not null
);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  pay_cents int not null check (pay_cents > 0),
  credit_cents int not null check (credit_cents >= pay_cents),
  perks text[] not null default '{}',
  active boolean not null default true,
  position int not null default 0
);
insert into public.plans (name, pay_cents, credit_cents, position) values
  ('Bronze', 10000, 11000, 1), ('Gold', 20000, 22500, 2), ('Platinum', 40000, 48000, 3);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id),
  amount_cents int not null check (amount_cents > 0),
  status public.payment_status not null default 'pending',
  purpose text not null check (purpose in ('plan', 'booking', 'event')),
  plan_id uuid references public.plans (id),
  booking_id uuid references public.bookings (id),
  event_id uuid,
  stripe_session_id text unique,
  stripe_payment_intent text unique,
  created_at timestamptz not null default now()
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id),
  amount_cents int not null check (amount_cents > 0),
  reason text,
  stripe_refund_id text unique,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

-- Registre des crédits : append-only, jamais modifié depuis le navigateur
create table public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id),
  delta_cents int not null check (delta_cents <> 0),
  kind public.ledger_kind not null,
  booking_id uuid references public.bookings (id),
  payment_id uuid references public.payments (id),
  note text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);
create index credit_ledger_user_idx on public.credit_ledger (user_id, created_at desc);

create view public.credit_balances with (security_invoker = true) as
  select user_id, sum(delta_cents)::int as balance_cents from public.credit_ledger group by user_id;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text,
  kind text not null default 'event' check (kind in ('event', 'tournament')),
  activity public.activity,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  price_cents int not null default 0 check (price_cents >= 0),
  capacity int not null check (capacity > 0),
  published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.payments add constraint payments_event_fk foreign key (event_id) references public.events (id);

create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  status public.registration_status not null default 'registered',
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create table public.coaches (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles (id),
  display_name text not null,
  bio text,
  hourly_rate_cents int check (hourly_rate_cents >= 0),
  active boolean not null default true
);

create table public.news_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  body text not null default '',
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  table_name text not null,
  row_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
