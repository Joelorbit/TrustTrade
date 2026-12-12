-- Transaction commands are SECURITY DEFINER so every multi-row write is atomic.
-- Each function still derives the actor from auth.uid() and checks membership.

alter table public.deals
  add column terms_change_from_status public.deal_status,
  add column terms_change_pending_version integer,
  add column disputed_from_status public.deal_status,
  add column pending_payment_evidence_id uuid references public.evidence_items (id) on delete set null;

alter table public.disputes
  add column status text not null default 'open'
    check (status in ('open', 'resolved')),
  add column resolution_outcome text
    check (resolution_outcome is null or resolution_outcome in ('complete', 'cancel', 'resume_delivery'));

create index disputes_open_idx on public.disputes (opened_at desc) where status = 'open';

create table public.idempotency_requests (
  actor_id uuid not null references public.profiles (id) on delete cascade,
  operation text not null check (char_length(operation) between 1 and 80),
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 100),
  result_id uuid,
  created_at timestamptz not null default now(),
  primary key (actor_id, operation, idempotency_key)
);
alter table public.idempotency_requests enable row level security;

create function public.is_trusttrade_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

create function public.is_deal_participant_path(object_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.deal_participants p
    where p.deal_id::text = split_part(object_path, '/', 1)
      and p.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_trusttrade_admin() from public;
revoke all on function public.is_deal_participant_path(text) from public;
grant execute on function public.is_trusttrade_admin() to authenticated;
grant execute on function public.is_deal_participant_path(text) to authenticated;

create policy "admins can read all profiles"
  on public.profiles for select to authenticated
  using (public.is_trusttrade_admin());

create policy "admins can read all deals"
  on public.deals for select to authenticated
  using (public.is_trusttrade_admin());

create policy "admins can read all participants"
  on public.deal_participants for select to authenticated
  using (public.is_trusttrade_admin());

create policy "admins can read all terms versions"
  on public.deal_terms_versions for select to authenticated
  using (public.is_trusttrade_admin());

create policy "admins can read all deal events"
  on public.deal_events for select to authenticated
  using (public.is_trusttrade_admin());

create policy "admins can read all simulated ledger events"
  on public.simulated_ledger_entries for select to authenticated
  using (public.is_trusttrade_admin());

create policy "admins can read all evidence metadata"
  on public.evidence_items for select to authenticated
  using (public.is_trusttrade_admin());

create policy "admins can read all disputes"
  on public.disputes for select to authenticated
  using (public.is_trusttrade_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'deal-evidence',
  'deal-evidence',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "participants can read private deal evidence"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'deal-evidence'
    and (
      public.is_deal_participant_path(name)
      or public.is_trusttrade_admin()
    )
  );

create policy "users can upload evidence to their own deal folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'deal-evidence'
    and public.is_deal_participant_path(name)
    and split_part(name, '/', 2) = (select auth.uid())::text
    and split_part(name, '/', 3) <> ''
  );

create policy "users can remove their unattached evidence upload"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'deal-evidence'
    and public.is_deal_participant_path(name)
    and split_part(name, '/', 2) = (select auth.uid())::text
    and not exists (
      select 1 from public.evidence_items e where e.storage_path = storage.objects.name
    )
  );

create function public.create_deal(
  p_title text,
  p_description text,
  p_amount_minor bigint,
  p_currency text,
  p_delivery_terms text,
  p_deadline_at timestamptz,
  p_creator_role public.deal_party_role,
  p_invite_token_hash text,
  p_invite_expires_at timestamptz,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal_id uuid;
  v_terms jsonb;
  v_inserted integer;
begin
  if v_user_id is null then
    raise exception using errcode = '28000', message = 'Sign in before creating a deal.';
  end if;
  if coalesce(char_length(trim(p_title)), 0) not between 1 and 160
     or char_length(coalesce(p_description, '')) > 5000
     or coalesce(p_amount_minor, 0) <= 0
     or coalesce(p_currency, '') !~ '^[A-Z]{3}$'
     or coalesce(char_length(trim(p_delivery_terms)), 0) not between 1 and 2000
     or (p_deadline_at is not null and p_deadline_at <= now())
     or p_creator_role is null then
    raise exception using errcode = '22023', message = 'Deal terms are invalid.';
  end if;
  if coalesce(p_invite_token_hash, '') !~ '^[a-f0-9]{64}$'
     or p_invite_expires_at is null or p_invite_expires_at <= now()
     or p_invite_expires_at > now() + interval '30 days'
     or coalesce(char_length(p_idempotency_key), 0) not between 8 and 100 then
    raise exception using errcode = '22023', message = 'Invitation or request key is invalid.';
  end if;

  insert into public.idempotency_requests (actor_id, operation, idempotency_key)
  values (v_user_id, 'create_deal', p_idempotency_key)
  on conflict do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    select result_id into v_deal_id from public.idempotency_requests
    where actor_id = v_user_id and operation = 'create_deal'
      and idempotency_key = p_idempotency_key;
    return v_deal_id;
  end if;

  v_terms := jsonb_build_object(
    'title', trim(p_title),
    'description', coalesce(trim(p_description), ''),
    'amount_minor', p_amount_minor,
    'currency', p_currency,
    'delivery_terms', trim(p_delivery_terms),
    'deadline_at', p_deadline_at
  );

  insert into public.deals (
    created_by, title, description, amount_minor, currency, delivery_terms,
    deadline_at, status, invite_token_hash, invite_expires_at
  ) values (
    v_user_id, trim(p_title), coalesce(trim(p_description), ''), p_amount_minor,
    p_currency, trim(p_delivery_terms), p_deadline_at, 'awaiting_acceptance',
    p_invite_token_hash, p_invite_expires_at
  ) returning id into v_deal_id;

  insert into public.deal_participants (deal_id, user_id, role, is_creator, accepted_terms_version)
  values (v_deal_id, v_user_id, p_creator_role, true, 1);

  insert into public.deal_terms_versions (deal_id, version, terms, created_by)
  values (v_deal_id, 1, v_terms, v_user_id);

  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (
    v_deal_id, v_user_id, 'deal_created', jsonb_build_object('terms_version', 1),
    p_idempotency_key
  );
  update public.idempotency_requests set result_id = v_deal_id
  where actor_id = v_user_id and operation = 'create_deal'
    and idempotency_key = p_idempotency_key;

  return v_deal_id;
end;
$$;

create function public.preview_deal_invite(p_invite_token_hash text)
returns table (
  deal_id uuid,
  title text,
  description text,
  amount_minor bigint,
  currency text,
  delivery_terms text,
  deadline_at timestamptz,
  creator_name text,
  creator_role public.deal_party_role
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal public.deals%rowtype;
begin
  if v_user_id is null then
    raise exception using errcode = '28000', message = 'Sign in to review this invitation.';
  end if;

  select * into v_deal
  from public.deals d
  where d.invite_token_hash = p_invite_token_hash
  for update;
  if not found then return; end if;

  if v_deal.status = 'awaiting_acceptance'
     and v_deal.invite_expires_at <= now()
     and v_deal.terms_change_pending_version is null then
    update public.deals
    set status = 'expired', invite_token_hash = null, invite_expires_at = null, updated_at = now()
    where id = v_deal.id;
    insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
    values (
      v_deal.id, null, 'invitation_expired', '{}'::jsonb,
      'invitation-expired:' || v_deal.id::text
    ) on conflict (deal_id, idempotency_key) do nothing;
    return;
  end if;

  return query
    select d.id, d.title, d.description, d.amount_minor, d.currency,
           d.delivery_terms, d.deadline_at, p.display_name, creator.role
    from public.deals d
    join public.deal_participants creator
      on creator.deal_id = d.id and creator.is_creator
    join public.profiles p on p.id = creator.user_id
    where d.id = v_deal.id
      and d.invite_expires_at > now()
      and d.status = 'awaiting_acceptance'
      and d.terms_change_pending_version is null
      and not exists (
        select 1 from public.deal_participants mine
        where mine.deal_id = d.id and mine.user_id = v_user_id
      );
end;
$$;

create function public.respond_to_deal_invite(
  p_invite_token_hash text,
  p_accept boolean,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal public.deals%rowtype;
  v_creator_role public.deal_party_role;
  v_invitee_role public.deal_party_role;
  v_next_status public.deal_status;
  v_deal_id uuid;
  v_inserted integer;
begin
  if v_user_id is null then
    raise exception using errcode = '28000', message = 'Sign in to respond to this invitation.';
  end if;
  if coalesce(char_length(p_idempotency_key), 0) not between 8 and 100 then
    raise exception using errcode = '22023', message = 'Request key is invalid.';
  end if;

  insert into public.idempotency_requests (actor_id, operation, idempotency_key)
  values (v_user_id, 'respond_to_deal_invite', p_idempotency_key)
  on conflict do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    select result_id into v_deal_id from public.idempotency_requests
    where actor_id = v_user_id and operation = 'respond_to_deal_invite'
      and idempotency_key = p_idempotency_key;
    return v_deal_id;
  end if;

  select * into v_deal
  from public.deals d
  where d.invite_token_hash = p_invite_token_hash
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'This invitation is expired or no longer available.';
  end if;
  if v_deal.status = 'awaiting_acceptance' and v_deal.invite_expires_at <= now()
     and v_deal.terms_change_pending_version is null then
    update public.deals
    set status = 'expired', invite_token_hash = null, invite_expires_at = null, updated_at = now()
    where id = v_deal.id;
    insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
    values (v_deal.id, null, 'invitation_expired', '{}'::jsonb,
      'invitation-expired:' || v_deal.id::text)
    on conflict (deal_id, idempotency_key) do nothing;
    return null;
  end if;
  if v_deal.status <> 'awaiting_acceptance'
     or v_deal.terms_change_pending_version is not null then
    raise exception using errcode = 'P0002', message = 'This invitation is expired or no longer available.';
  end if;

  select role into v_creator_role
  from public.deal_participants
  where deal_id = v_deal.id and is_creator;
  v_invitee_role := case when v_creator_role = 'buyer' then 'seller' else 'buyer' end;
  if v_deal.created_by = v_user_id then
    raise exception using errcode = '42501', message = 'The creator cannot accept their own invitation.';
  end if;
  if p_accept is null then
    raise exception using errcode = '22023', message = 'Choose whether to accept this invitation.';
  end if;

  v_next_status := case when p_accept then 'awaiting_payment_evidence'::public.deal_status
                        else 'cancelled'::public.deal_status end;
  insert into public.deal_participants (deal_id, user_id, role, is_creator, accepted_terms_version)
  values (
    v_deal.id, v_user_id, v_invitee_role, false,
    case when p_accept then v_deal.terms_version else null end
  );

  update public.deals
  set status = v_next_status,
      invite_token_hash = null,
      invite_expires_at = null,
      updated_at = now()
  where id = v_deal.id;

  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (
    v_deal.id, v_user_id,
    case when p_accept then 'terms_accepted' else 'invitation_declined' end,
    jsonb_build_object('terms_version', v_deal.terms_version), 'respond_to_deal_invite:' || p_idempotency_key
  );
  update public.idempotency_requests set result_id = v_deal.id
  where actor_id = v_user_id and operation = 'respond_to_deal_invite'
    and idempotency_key = p_idempotency_key;
  return v_deal.id;
end;
$$;

create function public.expire_my_deal_invitations()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal record;
  v_expired integer := 0;
begin
  if v_user_id is null then
    raise exception using errcode = '28000', message = 'Sign in to load your deals.';
  end if;

  for v_deal in
    select d.id
    from public.deals d
    where d.created_by = v_user_id
      and d.status = 'awaiting_acceptance'
      and d.invite_expires_at <= now()
      and d.terms_change_pending_version is null
    for update skip locked
  loop
    update public.deals
    set status = 'expired', invite_token_hash = null, invite_expires_at = null, updated_at = now()
    where id = v_deal.id;
    insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
    values (v_deal.id, null, 'invitation_expired', '{}'::jsonb,
      'invitation-expired:' || v_deal.id::text)
    on conflict (deal_id, idempotency_key) do nothing;
    v_expired := v_expired + 1;
  end loop;
  return v_expired;
end;
$$;

create function public.revoke_deal_invitation(p_deal_id uuid, p_idempotency_key text)
returns public.deal_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal public.deals%rowtype;
begin
  select * into v_deal from public.deals where id = p_deal_id for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'This invitation can no longer be revoked.';
  end if;
  if v_deal.created_by <> v_user_id then
    raise exception using errcode = '42501', message = 'Only the creator can revoke this invitation.';
  end if;
  if exists (select 1 from public.deal_events where deal_id = p_deal_id and actor_id = v_user_id
      and event_type = 'invitation_revoked' and idempotency_key = 'revoke_deal_invitation:' || p_idempotency_key) then
    return 'cancelled';
  end if;
  if v_deal.status <> 'awaiting_acceptance' or v_deal.terms_change_pending_version is not null then
    raise exception using errcode = 'P0002', message = 'This invitation can no longer be revoked.';
  end if;

  update public.deals set status = 'cancelled', invite_token_hash = null,
    invite_expires_at = null, updated_at = now() where id = p_deal_id;
  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (p_deal_id, v_user_id, 'invitation_revoked', '{"resulting_status":"cancelled"}'::jsonb,
    'revoke_deal_invitation:' || p_idempotency_key);
  return 'cancelled';
end;
$$;

create function public.regenerate_deal_invitation(
  p_deal_id uuid,
  p_invite_token_hash text,
  p_invite_expires_at timestamptz,
  p_idempotency_key text
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal public.deals%rowtype;
  v_expires_at timestamptz;
begin
  if v_user_id is null then
    raise exception using errcode = '28000', message = 'Sign in to refresh this invitation.';
  end if;
  select * into v_deal from public.deals where id = p_deal_id for update;
  if not found then raise exception using errcode = 'P0002', message = 'Deal not found.'; end if;
  if v_deal.created_by <> v_user_id then
    raise exception using errcode = '42501', message = 'Only the creator can refresh this invitation.';
  end if;
  if exists (select 1 from public.deal_events where deal_id = p_deal_id and actor_id = v_user_id
      and event_type = 'invitation_reissued'
      and idempotency_key = 'regenerate_deal_invitation:' || p_idempotency_key) then
    return (select (details ->> 'expires_at')::timestamptz from public.deal_events
      where deal_id = p_deal_id and actor_id = v_user_id and event_type = 'invitation_reissued'
        and idempotency_key = 'regenerate_deal_invitation:' || p_idempotency_key);
  end if;
  if v_deal.status <> 'awaiting_acceptance' or v_deal.terms_change_pending_version is not null
     or coalesce(p_invite_token_hash, '') !~ '^[a-f0-9]{64}$'
     or p_invite_expires_at is null or p_invite_expires_at <= now()
     or p_invite_expires_at > now() + interval '30 days' then
    raise exception using errcode = '22023', message = 'This invitation cannot be refreshed now.';
  end if;
  update public.deals set invite_token_hash = p_invite_token_hash,
    invite_expires_at = p_invite_expires_at, updated_at = now() where id = p_deal_id;
  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (p_deal_id, v_user_id, 'invitation_reissued',
    jsonb_build_object('expires_at', p_invite_expires_at), 'regenerate_deal_invitation:' || p_idempotency_key);
  return p_invite_expires_at;
end;
$$;

create function public.propose_terms_revision(
  p_deal_id uuid,
  p_terms jsonb,
  p_idempotency_key text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal public.deals%rowtype;
  v_next_version integer;
begin
  select * into v_deal from public.deals where id = p_deal_id for update;
  if not found or not public.is_deal_participant(p_deal_id) then
    raise exception using errcode = '42501', message = 'You are not a participant in this deal.';
  end if;
  if exists (select 1 from public.deal_events where deal_id = p_deal_id
      and actor_id = v_user_id and event_type = 'terms_revision_proposed'
      and idempotency_key = 'terms_revision_proposed:' || p_idempotency_key) then
    select (details ->> 'terms_version')::integer into v_next_version
    from public.deal_events where deal_id = p_deal_id and actor_id = v_user_id
      and event_type = 'terms_revision_proposed'
      and idempotency_key = 'terms_revision_proposed:' || p_idempotency_key;
    return v_next_version;
  end if;
  if v_deal.status <> 'awaiting_payment_evidence'
     or v_deal.terms_change_pending_version is not null then
    raise exception using errcode = 'P0001', message = 'Terms can only be changed before payment evidence is submitted.';
  end if;
  if jsonb_typeof(p_terms) <> 'object'
     or length(coalesce(p_terms ->> 'title', '')) not between 1 and 160
     or length(coalesce(p_terms ->> 'description', '')) > 5000
     or coalesce((p_terms ->> 'amount_minor')::bigint, 0) <= 0
     or coalesce(p_terms ->> 'currency', '') !~ '^[A-Z]{3}$'
     or length(coalesce(p_terms ->> 'delivery_terms', '')) not between 1 and 2000
     or not (p_terms ? 'deadline_at')
     or (p_terms ->> 'deadline_at' is not null and (p_terms ->> 'deadline_at')::timestamptz <= now()) then
    raise exception using errcode = '22023', message = 'Proposed terms are invalid.';
  end if;

  select coalesce(max(version), v_deal.terms_version) + 1 into v_next_version
  from public.deal_terms_versions where deal_id = p_deal_id;
  insert into public.deal_terms_versions (deal_id, version, terms, created_by)
  values (p_deal_id, v_next_version, p_terms, v_user_id);
  update public.deals
  set status = 'awaiting_acceptance',
      terms_change_from_status = v_deal.status,
      terms_change_pending_version = v_next_version,
      updated_at = now()
  where id = p_deal_id;
  update public.deal_participants
  set accepted_terms_version = v_next_version
  where deal_id = p_deal_id and user_id = v_user_id;
  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (p_deal_id, v_user_id, 'terms_revision_proposed',
    jsonb_build_object('terms_version', v_next_version), 'terms_revision_proposed:' || p_idempotency_key);
  return v_next_version;
end;
$$;

create function public.respond_to_terms_revision(
  p_deal_id uuid,
  p_accept boolean,
  p_idempotency_key text
)
returns public.deal_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal public.deals%rowtype;
  v_pending_terms jsonb;
  v_proposer uuid;
  v_status public.deal_status;
begin
  select * into v_deal from public.deals where id = p_deal_id for update;
  if not found or not public.is_deal_participant(p_deal_id) then
    raise exception using errcode = '42501', message = 'You are not a participant in this deal.';
  end if;
  if exists (select 1 from public.deal_events where deal_id = p_deal_id
      and actor_id = v_user_id and event_type in ('terms_revision_accepted', 'terms_revision_rejected')
      and idempotency_key = 'respond_to_terms_revision:' || p_idempotency_key) then
    select (details ->> 'resulting_status')::public.deal_status into v_status
    from public.deal_events where deal_id = p_deal_id and actor_id = v_user_id
      and event_type in ('terms_revision_accepted', 'terms_revision_rejected')
      and idempotency_key = 'respond_to_terms_revision:' || p_idempotency_key;
    return v_status;
  end if;
  if v_deal.status <> 'awaiting_acceptance' or v_deal.terms_change_pending_version is null then
    raise exception using errcode = 'P0001', message = 'There is no pending terms revision.';
  end if;
  select created_by into v_proposer from public.deal_terms_versions
  where deal_id = p_deal_id and version = v_deal.terms_change_pending_version;
  if v_user_id = v_proposer then
    raise exception using errcode = '42501', message = 'Only the other deal participant can respond.';
  end if;
  if p_accept is null then
    raise exception using errcode = '22023', message = 'Choose whether to accept this revision.';
  end if;
  select terms into v_pending_terms from public.deal_terms_versions
  where deal_id = p_deal_id and version = v_deal.terms_change_pending_version;

  if p_accept then
    update public.deals set
      title = v_pending_terms ->> 'title',
      description = coalesce(v_pending_terms ->> 'description', ''),
      amount_minor = (v_pending_terms ->> 'amount_minor')::bigint,
      currency = v_pending_terms ->> 'currency',
      delivery_terms = v_pending_terms ->> 'delivery_terms',
      deadline_at = (v_pending_terms ->> 'deadline_at')::timestamptz
    where id = p_deal_id;
    update public.deal_participants set accepted_terms_version = v_deal.terms_change_pending_version
    where deal_id = p_deal_id and user_id = v_user_id;
    update public.deals set terms_version = v_deal.terms_change_pending_version
    where id = p_deal_id;
    v_status := v_deal.terms_change_from_status;
  else
    update public.deal_participants set accepted_terms_version = v_deal.terms_version
    where deal_id = p_deal_id and user_id = v_proposer;
    v_status := v_deal.terms_change_from_status;
  end if;

  update public.deals set status = v_status, terms_change_from_status = null,
    terms_change_pending_version = null, updated_at = now() where id = p_deal_id;
  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (p_deal_id, v_user_id,
    case when p_accept then 'terms_revision_accepted' else 'terms_revision_rejected' end,
    jsonb_build_object('terms_version', v_deal.terms_change_pending_version, 'resulting_status', v_status),
    'respond_to_terms_revision:' || p_idempotency_key);
  return v_status;
end;
$$;

create function public.add_deal_evidence(
  p_deal_id uuid,
  p_evidence_type text,
  p_storage_path text,
  p_note text,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role public.deal_party_role;
  v_status public.deal_status;
  v_evidence_id uuid;
begin
  if v_user_id is null then
    raise exception using errcode = '28000', message = 'Sign in to add evidence.';
  end if;
  if (p_storage_path is null and length(trim(coalesce(p_note, ''))) = 0)
     or length(coalesce(p_note, '')) > 2000
     or (p_storage_path is not null and (
       split_part(p_storage_path, '/', 1) <> p_deal_id::text
       or split_part(p_storage_path, '/', 2) <> v_user_id::text
       or split_part(p_storage_path, '/', 3) = ''
     )) then
    raise exception using errcode = '22023', message = 'Evidence details are invalid.';
  end if;
  select role into v_role from public.deal_participants
    where deal_id = p_deal_id and user_id = v_user_id;
  select status into v_status from public.deals where id = p_deal_id for update;
  if v_role is null or v_status is null then
    raise exception using errcode = '42501', message = 'You are not a participant in this deal.';
  end if;
  if exists (select 1 from public.deal_events where deal_id = p_deal_id
      and actor_id = v_user_id and event_type = 'evidence_added'
      and idempotency_key = 'add_deal_evidence:' || p_idempotency_key) then
    select (details ->> 'evidence_id')::uuid into v_evidence_id
    from public.deal_events where deal_id = p_deal_id and actor_id = v_user_id
      and event_type = 'evidence_added'
      and idempotency_key = 'add_deal_evidence:' || p_idempotency_key;
    return v_evidence_id;
  end if;
  if (p_evidence_type = 'payment' and (v_role <> 'buyer' or v_status <> 'awaiting_payment_evidence'))
     or (p_evidence_type = 'delivery' and (v_role <> 'seller' or v_status <> 'awaiting_delivery'))
     or (p_evidence_type = 'dispute' and v_status <> 'disputed')
     or p_evidence_type not in ('payment', 'delivery', 'dispute') then
    raise exception using errcode = '42501', message = 'Evidence is not allowed in the current deal state.';
  end if;
  if p_storage_path is not null and not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'deal-evidence' and o.name = p_storage_path
  ) then
    raise exception using errcode = '22023', message = 'Evidence file was not uploaded.';
  end if;

  insert into public.evidence_items (deal_id, submitted_by, evidence_type, storage_path, note)
  values (p_deal_id, v_user_id, p_evidence_type, p_storage_path, coalesce(trim(p_note), ''))
  returning id into v_evidence_id;
  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (p_deal_id, v_user_id, 'evidence_added',
    jsonb_build_object('evidence_type', p_evidence_type, 'evidence_id', v_evidence_id),
    'add_deal_evidence:' || p_idempotency_key);
  return v_evidence_id;
end;
$$;

create function public.submit_payment_evidence(
  p_deal_id uuid,
  p_evidence_id uuid,
  p_idempotency_key text
)
returns public.deal_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal public.deals%rowtype;
begin
  select * into v_deal from public.deals where id = p_deal_id for update;
  if not found then raise exception using errcode = 'P0002', message = 'Deal not found.'; end if;
  if not exists (select 1 from public.deal_participants where deal_id = p_deal_id and user_id = v_user_id and role = 'buyer') then
    raise exception using errcode = '42501', message = 'Only the buyer can submit payment evidence.';
  end if;
  if exists (select 1 from public.deal_events where deal_id = p_deal_id and actor_id = v_user_id
      and event_type = 'payment_evidence_submitted'
      and idempotency_key = 'submit_payment_evidence:' || p_idempotency_key) then
    return (select (details ->> 'resulting_status')::public.deal_status from public.deal_events
      where deal_id = p_deal_id and actor_id = v_user_id and event_type = 'payment_evidence_submitted'
        and idempotency_key = 'submit_payment_evidence:' || p_idempotency_key);
  end if;
  if v_deal.status <> 'awaiting_payment_evidence'
     or not exists (select 1 from public.evidence_items where id = p_evidence_id and deal_id = p_deal_id
       and submitted_by = v_user_id and evidence_type = 'payment') then
    raise exception using errcode = '42501', message = 'Payment evidence cannot be submitted in the current state.';
  end if;
  update public.deals set status = 'payment_review', pending_payment_evidence_id = p_evidence_id,
    updated_at = now() where id = p_deal_id;
  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (p_deal_id, v_user_id, 'payment_evidence_submitted',
    jsonb_build_object('evidence_id', p_evidence_id, 'resulting_status', 'payment_review'),
    'submit_payment_evidence:' || p_idempotency_key);
  return 'payment_review';
end;
$$;

create function public.review_payment_evidence(
  p_deal_id uuid,
  p_evidence_id uuid,
  p_received boolean,
  p_idempotency_key text
)
returns public.deal_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal public.deals%rowtype;
  v_event_id uuid;
  v_next_status public.deal_status;
begin
  select * into v_deal from public.deals where id = p_deal_id for update;
  if not found then raise exception using errcode = 'P0002', message = 'Deal not found.'; end if;
  if not exists (select 1 from public.deal_participants where deal_id = p_deal_id and user_id = v_user_id and role = 'seller') then
    raise exception using errcode = '42501', message = 'Only the seller can review payment evidence.';
  end if;
  if exists (select 1 from public.deal_events where deal_id = p_deal_id and actor_id = v_user_id
      and event_type in ('seller_confirmed_payment_reference', 'seller_rejected_payment_reference')
      and idempotency_key = 'review_payment_evidence:' || p_idempotency_key) then
    return (select (details ->> 'resulting_status')::public.deal_status from public.deal_events
      where deal_id = p_deal_id and actor_id = v_user_id
        and event_type in ('seller_confirmed_payment_reference', 'seller_rejected_payment_reference')
        and idempotency_key = 'review_payment_evidence:' || p_idempotency_key);
  end if;
  if v_deal.status <> 'payment_review'
     or v_deal.pending_payment_evidence_id is distinct from p_evidence_id
     or not exists (select 1 from public.evidence_items e
       where e.id = p_evidence_id and e.deal_id = p_deal_id and e.evidence_type = 'payment'
         and e.submitted_by = (select buyer.user_id from public.deal_participants buyer
           where buyer.deal_id = p_deal_id and buyer.role = 'buyer')) then
    raise exception using errcode = '42501', message = 'Payment review is not allowed in the current state.';
  end if;

  v_next_status := case when p_received then 'awaiting_delivery'::public.deal_status
                        else 'awaiting_payment_evidence'::public.deal_status end;
  update public.deals set status = v_next_status, pending_payment_evidence_id = null,
    updated_at = now() where id = p_deal_id;
  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (p_deal_id, v_user_id,
    case when p_received then 'seller_confirmed_payment_reference' else 'seller_rejected_payment_reference' end,
    jsonb_build_object('evidence_id', p_evidence_id, 'simulation_only', true, 'resulting_status', v_next_status),
    'review_payment_evidence:' || p_idempotency_key)
  returning id into v_event_id;
  if p_received then
    insert into public.simulated_ledger_entries (deal_id, event_id, entry_type, amount_minor, currency)
    values (p_deal_id, v_event_id, 'seller_receipt_confirmed_simulation', v_deal.amount_minor, v_deal.currency);
  end if;
  return v_next_status;
end;
$$;

create function public.mark_delivery_sent(p_deal_id uuid, p_idempotency_key text)
returns public.deal_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_status public.deal_status;
  v_next_status public.deal_status := 'awaiting_buyer_confirmation';
begin
  select status into v_status from public.deals where id = p_deal_id for update;
  if v_status is null then raise exception using errcode = 'P0002', message = 'Deal not found.'; end if;
  if not exists (select 1 from public.deal_participants where deal_id = p_deal_id and user_id = v_user_id and role = 'seller') then
    raise exception using errcode = '42501', message = 'Only the seller can mark delivery sent.';
  end if;
  if exists (select 1 from public.deal_events where deal_id = p_deal_id and actor_id = v_user_id
      and event_type = 'delivery_marked_sent'
      and idempotency_key = 'mark_delivery_sent:' || p_idempotency_key) then
    return (select (details ->> 'resulting_status')::public.deal_status from public.deal_events
      where deal_id = p_deal_id and actor_id = v_user_id and event_type = 'delivery_marked_sent'
        and idempotency_key = 'mark_delivery_sent:' || p_idempotency_key);
  end if;
  if v_status <> 'awaiting_delivery'
     or not exists (select 1 from public.evidence_items where deal_id = p_deal_id and submitted_by = v_user_id and evidence_type = 'delivery') then
    raise exception using errcode = '42501', message = 'Delivery cannot be marked sent in the current state.';
  end if;
  update public.deals set status = 'awaiting_buyer_confirmation', updated_at = now() where id = p_deal_id;
  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (p_deal_id, v_user_id, 'delivery_marked_sent', jsonb_build_object('resulting_status', v_next_status),
    'mark_delivery_sent:' || p_idempotency_key);
  return 'awaiting_buyer_confirmation';
end;
$$;

create function public.confirm_deal_delivery(p_deal_id uuid, p_idempotency_key text)
returns public.deal_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal public.deals%rowtype;
  v_event_id uuid;
  v_next_status public.deal_status := 'completed';
begin
  select * into v_deal from public.deals where id = p_deal_id for update;
  if not found then raise exception using errcode = 'P0002', message = 'Deal not found.'; end if;
  if not exists (select 1 from public.deal_participants where deal_id = p_deal_id and user_id = v_user_id and role = 'buyer') then
    raise exception using errcode = '42501', message = 'Only the buyer can confirm delivery.';
  end if;
  if exists (select 1 from public.deal_events where deal_id = p_deal_id and actor_id = v_user_id
      and event_type = 'delivery_confirmed_simulation'
      and idempotency_key = 'confirm_deal_delivery:' || p_idempotency_key) then
    return (select (details ->> 'resulting_status')::public.deal_status from public.deal_events
      where deal_id = p_deal_id and actor_id = v_user_id and event_type = 'delivery_confirmed_simulation'
        and idempotency_key = 'confirm_deal_delivery:' || p_idempotency_key);
  end if;
  if v_deal.status <> 'awaiting_buyer_confirmation' then
    raise exception using errcode = '42501', message = 'Delivery cannot be confirmed in the current state.';
  end if;
  update public.deals set status = 'completed', updated_at = now() where id = p_deal_id;
  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (p_deal_id, v_user_id, 'delivery_confirmed_simulation',
    jsonb_build_object('simulation_only', true, 'resulting_status', v_next_status),
    'confirm_deal_delivery:' || p_idempotency_key)
  returning id into v_event_id;
  insert into public.simulated_ledger_entries (deal_id, event_id, entry_type, amount_minor, currency)
  values (p_deal_id, v_event_id, 'deal_completed_simulation', v_deal.amount_minor, v_deal.currency);
  return 'completed';
end;
$$;

create function public.open_deal_dispute(
  p_deal_id uuid,
  p_reason text,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_status public.deal_status;
  v_dispute_id uuid;
begin
  select status into v_status from public.deals where id = p_deal_id for update;
  if v_status is null then raise exception using errcode = 'P0002', message = 'Deal not found.'; end if;
  if not public.is_deal_participant(p_deal_id) then
    raise exception using errcode = '42501', message = 'A dispute cannot be opened in the current state.';
  end if;
  if exists (select 1 from public.deal_events where deal_id = p_deal_id and actor_id = v_user_id
      and event_type = 'dispute_opened'
      and idempotency_key = 'open_deal_dispute:' || p_idempotency_key) then
    return (select (details ->> 'dispute_id')::uuid from public.deal_events
      where deal_id = p_deal_id and actor_id = v_user_id and event_type = 'dispute_opened'
        and idempotency_key = 'open_deal_dispute:' || p_idempotency_key);
  end if;
  if v_status not in ('awaiting_payment_evidence', 'payment_review', 'awaiting_delivery', 'awaiting_buyer_confirmation') then
    raise exception using errcode = '42501', message = 'A dispute cannot be opened in the current state.';
  end if;
  if length(trim(p_reason)) not between 1 and 3000 then
    raise exception using errcode = '22023', message = 'A dispute reason is required.';
  end if;
  insert into public.disputes (deal_id, opened_by, reason)
  values (p_deal_id, v_user_id, trim(p_reason)) returning id into v_dispute_id;
  update public.deals set status = 'disputed', disputed_from_status = v_status, updated_at = now() where id = p_deal_id;
  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (p_deal_id, v_user_id, 'dispute_opened', jsonb_build_object('dispute_id', v_dispute_id),
    'open_deal_dispute:' || p_idempotency_key);
  return v_dispute_id;
end;
$$;

create function public.resolve_deal_dispute(
  p_deal_id uuid,
  p_outcome text,
  p_resolution text,
  p_idempotency_key text
)
returns public.deal_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_deal public.deals%rowtype;
  v_dispute_id uuid;
  v_status public.deal_status;
  v_next_status public.deal_status;
  v_event_id uuid;
begin
  if not public.is_trusttrade_admin() then
    raise exception using errcode = '42501', message = 'Administrator access is required.';
  end if;
  select * into v_deal from public.deals where id = p_deal_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'This deal has no open dispute.';
  end if;
  if exists (select 1 from public.deal_events where deal_id = p_deal_id and actor_id = v_user_id
      and event_type = 'dispute_resolved'
      and idempotency_key = 'resolve_deal_dispute:' || p_idempotency_key) then
    return (select (details ->> 'resulting_status')::public.deal_status from public.deal_events
      where deal_id = p_deal_id and actor_id = v_user_id and event_type = 'dispute_resolved'
        and idempotency_key = 'resolve_deal_dispute:' || p_idempotency_key);
  end if;
  if v_deal.status <> 'disputed' then
    raise exception using errcode = 'P0001', message = 'This deal has no open dispute.';
  end if;
  if p_outcome not in ('complete', 'cancel', 'resume_delivery')
     or length(trim(p_resolution)) not between 1 and 3000 then
    raise exception using errcode = '22023', message = 'A valid resolution and outcome are required.';
  end if;
  select id into v_dispute_id from public.disputes
  where deal_id = p_deal_id and status = 'open' order by opened_at desc limit 1 for update;
  if v_dispute_id is null then
    raise exception using errcode = 'P0001', message = 'No open dispute record was found.';
  end if;

  v_next_status := case p_outcome
    when 'complete' then 'completed'::public.deal_status
    when 'cancel' then 'cancelled'::public.deal_status
    else v_deal.disputed_from_status
  end;
  if v_next_status is null then
    raise exception using errcode = 'P0001', message = 'The paused deal state is unavailable.';
  end if;
  update public.disputes set status = 'resolved', resolution_outcome = p_outcome,
    resolution = trim(p_resolution), resolved_by = v_user_id, resolved_at = now()
  where id = v_dispute_id;
  update public.deals set status = v_next_status, disputed_from_status = null,
    pending_payment_evidence_id = case when v_next_status = 'payment_review'
      then pending_payment_evidence_id else null end,
    updated_at = now() where id = p_deal_id;
  insert into public.deal_events (deal_id, actor_id, event_type, details, idempotency_key)
  values (p_deal_id, v_user_id, 'dispute_resolved',
    jsonb_build_object('dispute_id', v_dispute_id, 'outcome', p_outcome, 'resulting_status', v_next_status),
    'resolve_deal_dispute:' || p_idempotency_key)
  returning id into v_event_id;
  if p_outcome = 'complete' then
    insert into public.simulated_ledger_entries (deal_id, event_id, entry_type, amount_minor, currency)
    values (p_deal_id, v_event_id, 'admin_completed_dispute_simulation', v_deal.amount_minor, v_deal.currency);
  end if;
  return v_next_status;
end;
$$;

revoke all on function public.create_deal(text, text, bigint, text, text, timestamptz, public.deal_party_role, text, timestamptz, text) from public;
revoke all on function public.preview_deal_invite(text) from public;
revoke all on function public.respond_to_deal_invite(text, boolean, text) from public;
revoke all on function public.revoke_deal_invitation(uuid, text) from public;
revoke all on function public.regenerate_deal_invitation(uuid, text, timestamptz, text) from public;
revoke all on function public.expire_my_deal_invitations() from public;
revoke all on function public.propose_terms_revision(uuid, jsonb, text) from public;
revoke all on function public.respond_to_terms_revision(uuid, boolean, text) from public;
revoke all on function public.add_deal_evidence(uuid, text, text, text, text) from public;
revoke all on function public.submit_payment_evidence(uuid, uuid, text) from public;
revoke all on function public.review_payment_evidence(uuid, uuid, boolean, text) from public;
revoke all on function public.mark_delivery_sent(uuid, text) from public;
revoke all on function public.confirm_deal_delivery(uuid, text) from public;
revoke all on function public.open_deal_dispute(uuid, text, text) from public;
revoke all on function public.resolve_deal_dispute(uuid, text, text, text) from public;

grant execute on function public.create_deal(text, text, bigint, text, text, timestamptz, public.deal_party_role, text, timestamptz, text) to authenticated;
grant execute on function public.preview_deal_invite(text) to authenticated;
grant execute on function public.respond_to_deal_invite(text, boolean, text) to authenticated;
grant execute on function public.revoke_deal_invitation(uuid, text) to authenticated;
grant execute on function public.regenerate_deal_invitation(uuid, text, timestamptz, text) to authenticated;
grant execute on function public.expire_my_deal_invitations() to authenticated;
grant execute on function public.propose_terms_revision(uuid, jsonb, text) to authenticated;
grant execute on function public.respond_to_terms_revision(uuid, boolean, text) to authenticated;
grant execute on function public.add_deal_evidence(uuid, text, text, text, text) to authenticated;
grant execute on function public.submit_payment_evidence(uuid, uuid, text) to authenticated;
grant execute on function public.review_payment_evidence(uuid, uuid, boolean, text) to authenticated;
grant execute on function public.mark_delivery_sent(uuid, text) to authenticated;
grant execute on function public.confirm_deal_delivery(uuid, text) to authenticated;
grant execute on function public.open_deal_dispute(uuid, text, text) to authenticated;
grant execute on function public.resolve_deal_dispute(uuid, text, text, text) to authenticated;
