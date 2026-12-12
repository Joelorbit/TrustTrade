-- TrustTrade initial schema. All payment data is simulated; no funds move.
-- Authenticated users can read only their deal records. Writes are intentionally
-- disabled until the server-side commands and authorization policies are added.

create type public.deal_status as enum (
  'draft',
  'awaiting_acceptance',
  'awaiting_payment_evidence',
  'payment_review',
  'awaiting_delivery',
  'awaiting_buyer_confirmation',
  'disputed',
  'completed',
  'cancelled',
  'expired'
);

create type public.deal_party_role as enum ('buyer', 'seller');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 100)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles (id),
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '' check (char_length(description) <= 5000),
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null default 'ETB' check (currency ~ '^[A-Z]{3}$'),
  delivery_terms text not null check (char_length(delivery_terms) between 1 and 2000),
  deadline_at timestamptz,
  status public.deal_status not null default 'draft',
  terms_version integer not null default 1 check (terms_version > 0),
  invite_token_hash text unique,
  invite_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.deal_participants (
  deal_id uuid not null references public.deals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.deal_party_role not null,
  is_creator boolean not null default false,
  accepted_terms_version integer,
  joined_at timestamptz not null default now(),
  primary key (deal_id, user_id),
  unique (deal_id, role),
  check (accepted_terms_version is null or accepted_terms_version > 0)
);

create unique index one_creator_per_deal_idx
  on public.deal_participants (deal_id) where is_creator;

create table public.deal_terms_versions (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals (id) on delete cascade,
  version integer not null check (version > 0),
  terms jsonb not null,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (deal_id, version)
);

create table public.deal_events (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals (id) on delete cascade,
  actor_id uuid references public.profiles (id),
  event_type text not null check (char_length(event_type) between 1 and 80),
  details jsonb not null default '{}'::jsonb,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (deal_id, idempotency_key)
);

create table public.simulated_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals (id) on delete cascade,
  event_id uuid not null unique references public.deal_events (id),
  entry_type text not null check (char_length(entry_type) between 1 and 80),
  amount_minor bigint not null check (amount_minor >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  simulation_only boolean not null default true check (simulation_only),
  created_at timestamptz not null default now()
);

create table public.evidence_items (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals (id) on delete cascade,
  submitted_by uuid not null references public.profiles (id),
  evidence_type text not null check (evidence_type in ('payment', 'delivery', 'dispute')),
  storage_path text,
  note text not null default '' check (char_length(note) <= 2000),
  created_at timestamptz not null default now()
);

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals (id) on delete cascade,
  opened_by uuid not null references public.profiles (id),
  reason text not null check (char_length(reason) between 1 and 3000),
  resolution text check (resolution is null or char_length(resolution) <= 3000),
  resolved_by uuid references public.profiles (id),
  opened_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index deals_created_by_idx on public.deals (created_by, created_at desc);
create index deal_participants_user_idx on public.deal_participants (user_id, deal_id);
create index deal_events_timeline_idx on public.deal_events (deal_id, created_at);
create index evidence_items_deal_idx on public.evidence_items (deal_id, created_at);
create index disputes_deal_idx on public.disputes (deal_id, opened_at desc);

alter table public.profiles enable row level security;
alter table public.deals enable row level security;
alter table public.deal_participants enable row level security;
alter table public.deal_terms_versions enable row level security;
alter table public.deal_events enable row level security;
alter table public.simulated_ledger_entries enable row level security;
alter table public.evidence_items enable row level security;
alter table public.disputes enable row level security;

-- The SECURITY DEFINER helper avoids recursive RLS when checking the participant
-- table from a policy on that same table. Its only user identity is auth.uid().
create function public.is_deal_participant(target_deal_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.deal_participants p
    where p.deal_id = target_deal_id
      and p.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_deal_participant(uuid) from public;
grant execute on function public.is_deal_participant(uuid) to authenticated;

-- Profile inserts are created by a trusted auth trigger/service, not the client.
create policy "users can read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "users can update their own display name"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Participants may read a deal and its history. Client writes stay closed until
-- transactional server commands enforce role checks and append audit events.
create policy "participants can read deals"
  on public.deals for select to authenticated
  using (public.is_deal_participant(id));

create policy "participants can read deal participants"
  on public.deal_participants for select to authenticated
  using (public.is_deal_participant(deal_id));

create policy "participants can read terms history"
  on public.deal_terms_versions for select to authenticated
  using (public.is_deal_participant(deal_id));

create policy "participants can read deal events"
  on public.deal_events for select to authenticated
  using (public.is_deal_participant(deal_id));

create policy "participants can read simulated ledger events"
  on public.simulated_ledger_entries for select to authenticated
  using (public.is_deal_participant(deal_id));

create policy "participants can read evidence metadata"
  on public.evidence_items for select to authenticated
  using (public.is_deal_participant(deal_id));

create policy "participants can read disputes"
  on public.disputes for select to authenticated
  using (public.is_deal_participant(deal_id));
