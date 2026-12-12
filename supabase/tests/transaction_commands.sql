-- Run against a disposable Supabase local database after both migrations:
-- psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/transaction_commands.sql
-- All fixtures are rolled back; do not remove the surrounding transaction.
begin;

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'tt-seller@trusttrade.invalid', '', now(), '{}', '{"display_name":"Test Seller"}', now(), now()),
  ('00000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'tt-buyer@trusttrade.invalid', '', now(), '{}', '{"display_name":"Test Buyer"}', now(), now()),
  ('00000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'tt-outsider@trusttrade.invalid', '', now(), '{}', '{"display_name":"Test Outsider"}', now(), now()),
  ('00000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'tt-admin@trusttrade.invalid', '', now(), '{"role":"admin"}', '{"display_name":"Test Admin"}', now(), now());

do $$
declare
  seller_id constant uuid := '00000000-0000-4000-8000-000000000001';
  buyer_id constant uuid := '00000000-0000-4000-8000-000000000002';
  admin_id constant uuid := '00000000-0000-4000-8000-000000000004';
  v_deal_id uuid;
  token text;
  evidence_id uuid;
  old_evidence_id uuid;
  terms jsonb;
begin
  perform set_config('request.jwt.claim.sub', seller_id::text, true);
  perform set_config('request.jwt.claims', '{}', true);
  token := repeat('a', 64);
  v_deal_id := public.create_deal('Main flow', 'Sample item', 850000, 'ETB', 'Meet at a public place', null, 'seller', token, now() + interval '7 days', 'create-key-0000001');
  if public.create_deal('Main flow', 'Sample item', 850000, 'ETB', 'Meet at a public place', null, 'seller', token, now() + interval '7 days', 'create-key-0000001') <> v_deal_id then
    raise exception 'deal creation retry did not return the original deal';
  end if;

  perform set_config('request.jwt.claim.sub', buyer_id::text, true);
  if (select count(*) from public.preview_deal_invite(token)) <> 1 then raise exception 'private invitation preview failed'; end if;
  if public.respond_to_deal_invite(token, true, 'accept-key-00000001') <> v_deal_id then raise exception 'invitation acceptance failed'; end if;
  if public.respond_to_deal_invite(token, true, 'accept-key-00000001') <> v_deal_id then raise exception 'invitation retry was not stable'; end if;
  old_evidence_id := public.add_deal_evidence(v_deal_id, 'payment', null, 'Old payment reference', 'evidence-key-000001');
  if public.add_deal_evidence(v_deal_id, 'payment', null, 'Old payment reference', 'evidence-key-000001') <> old_evidence_id then raise exception 'evidence retry was not stable'; end if;
  if public.submit_payment_evidence(v_deal_id, old_evidence_id, 'submit-key-0000001') <> 'payment_review' then raise exception 'payment submission failed'; end if;
  if public.submit_payment_evidence(v_deal_id, old_evidence_id, 'submit-key-0000001') <> 'payment_review' then raise exception 'payment submission retry was not stable'; end if;

  perform set_config('request.jwt.claim.sub', seller_id::text, true);
  if public.review_payment_evidence(v_deal_id, old_evidence_id, false, 'review-key-00000001') <> 'awaiting_payment_evidence' then raise exception 'seller payment rejection failed'; end if;
  perform set_config('request.jwt.claim.sub', buyer_id::text, true);
  evidence_id := public.add_deal_evidence(v_deal_id, 'payment', null, 'Replacement payment reference', 'evidence-key-000002');
  if public.submit_payment_evidence(v_deal_id, evidence_id, 'submit-key-0000002') <> 'payment_review' then raise exception 'replacement payment submission failed'; end if;
  perform set_config('request.jwt.claim.sub', seller_id::text, true);
  begin
    perform public.review_payment_evidence(v_deal_id, old_evidence_id, true, 'stale-review-key-0001');
    raise exception 'seller could review a stale payment reference';
  exception when insufficient_privilege then null;
  end;
  if public.review_payment_evidence(v_deal_id, evidence_id, true, 'review-key-00000002') <> 'awaiting_delivery' then raise exception 'seller payment review failed'; end if;
  if public.review_payment_evidence(v_deal_id, evidence_id, true, 'review-key-00000002') <> 'awaiting_delivery' then raise exception 'seller review retry was not stable'; end if;
  if (select count(*) from public.simulated_ledger_entries l where l.deal_id = v_deal_id) <> 1 then raise exception 'seller receipt ledger entry missing or duplicated'; end if;
  perform public.add_deal_evidence(v_deal_id, 'delivery', null, 'Handed over', 'delivery-key-0000001');
  if public.mark_delivery_sent(v_deal_id, 'delivery-sent-000001') <> 'awaiting_buyer_confirmation' then raise exception 'delivery send failed'; end if;

  perform set_config('request.jwt.claim.sub', buyer_id::text, true);
  if public.confirm_deal_delivery(v_deal_id, 'confirm-key-00000001') <> 'completed' then raise exception 'deal completion failed'; end if;
  if public.confirm_deal_delivery(v_deal_id, 'confirm-key-00000001') <> 'completed' then raise exception 'completion retry was not stable'; end if;
  if (select count(*) from public.simulated_ledger_entries l where l.deal_id = v_deal_id) <> 2 then raise exception 'completion ledger entry missing or duplicated'; end if;
  if (select count(*) from public.deal_events e where e.deal_id = v_deal_id and e.event_type = 'delivery_confirmed_simulation') <> 1 then raise exception 'completion audit event duplicated'; end if;

  perform set_config('request.jwt.claim.sub', seller_id::text, true);
  token := repeat('b', 64);
  v_deal_id := public.create_deal('Terms before payment', '', 10000, 'ETB', 'Original handover', null, 'seller', token, now() + interval '7 days', 'create-key-0000002');
  perform set_config('request.jwt.claim.sub', buyer_id::text, true);
  perform public.respond_to_deal_invite(token, true, 'accept-key-00000002');
  perform set_config('request.jwt.claim.sub', seller_id::text, true);
  terms := jsonb_build_object('title', 'Updated terms', 'description', 'Updated description', 'amount_minor', 123450, 'currency', 'ETB', 'delivery_terms', 'Updated handover', 'deadline_at', null);
  if public.propose_terms_revision(v_deal_id, terms, 'terms-propose-000001') <> 2 then raise exception 'terms proposal failed'; end if;
  perform set_config('request.jwt.claim.sub', buyer_id::text, true);
  if public.respond_to_terms_revision(v_deal_id, true, 'terms-answer-000001') <> 'awaiting_payment_evidence' then raise exception 'terms acceptance failed'; end if;
  if public.respond_to_terms_revision(v_deal_id, true, 'terms-answer-000001') <> 'awaiting_payment_evidence' then raise exception 'terms acceptance retry failed'; end if;
  if not exists (select 1 from public.deals d where d.id = v_deal_id and d.title = 'Updated terms' and d.description = 'Updated description' and d.amount_minor = 123450 and d.delivery_terms = 'Updated handover' and d.terms_version = 2) then
    raise exception 'accepted terms were not applied to the live deal';
  end if;

  perform set_config('request.jwt.claim.sub', seller_id::text, true);
  token := repeat('c', 64);
  v_deal_id := public.create_deal('Resume dispute', '', 10000, 'ETB', 'Delivery', null, 'seller', token, now() + interval '7 days', 'create-key-0000003');
  perform set_config('request.jwt.claim.sub', buyer_id::text, true);
  perform public.respond_to_deal_invite(token, true, 'accept-key-00000003');
  perform public.open_deal_dispute(v_deal_id, 'Need review', 'dispute-key-00000001');
  perform set_config('request.jwt.claim.sub', admin_id::text, true);
  perform set_config('request.jwt.claims', '{"app_metadata":{"role":"admin"}}', true);
  if public.resolve_deal_dispute(v_deal_id, 'resume_delivery', 'Return to the paused step', 'resolve-key-0000001') <> 'awaiting_payment_evidence' then raise exception 'dispute did not resume its prior state'; end if;
  if (select d.disputed_from_status from public.deals d where d.id = v_deal_id) is not null then raise exception 'resolved dispute did not clear paused state'; end if;

  perform set_config('request.jwt.claim.sub', seller_id::text, true);
  perform set_config('request.jwt.claims', '{}', true);
  token := repeat('d', 64);
  v_deal_id := public.create_deal('Expiry test', '', 10000, 'ETB', 'Delivery', null, 'seller', token, now() + interval '7 days', 'create-key-0000004');
  update public.deals set invite_expires_at = now() - interval '1 second' where id = v_deal_id;
  if public.expire_my_deal_invitations() <> 1 then raise exception 'stale invitation was not expired'; end if;
  if (select d.status from public.deals d where d.id = v_deal_id) <> 'expired' then raise exception 'expired state was not saved'; end if;
  if not exists (select 1 from public.deal_events e where e.deal_id = v_deal_id and e.event_type = 'invitation_expired') then raise exception 'invitation expiry event missing'; end if;

  perform set_config('request.jwt.claim.sub', seller_id::text, true);
  token := repeat('e', 64);
  v_deal_id := public.create_deal('Admin completion', '', 20000, 'ETB', 'Delivery', null, 'seller', token, now() + interval '7 days', 'create-key-0000005');
  perform set_config('request.jwt.claim.sub', buyer_id::text, true);
  perform public.respond_to_deal_invite(token, true, 'accept-key-00000005');
  perform public.open_deal_dispute(v_deal_id, 'Resolve as complete', 'dispute-key-00000002');
  perform set_config('request.jwt.claim.sub', admin_id::text, true);
  perform set_config('request.jwt.claims', '{"app_metadata":{"role":"admin"}}', true);
  if public.resolve_deal_dispute(v_deal_id, 'complete', 'Complete as resolution', 'resolve-key-0000002') <> 'completed' then raise exception 'admin dispute completion failed'; end if;
  if (select count(*) from public.simulated_ledger_entries l where l.deal_id = v_deal_id) <> 1 then raise exception 'admin completion ledger entry missing'; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000002"}', true);
do $$
declare
  v_deal_id uuid;
begin
  select d.id into v_deal_id from public.deals d where d.title = 'Main flow';
  if v_deal_id is null then raise exception 'participant cannot read their deal'; end if;
  insert into storage.objects (bucket_id, name)
  values ('deal-evidence', v_deal_id::text || '/00000000-0000-4000-8000-000000000002/private.pdf');
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000003"}', true);
do $$
begin
  if exists (select 1 from public.deals where title = 'Main flow') then raise exception 'unrelated user can read a deal'; end if;
  if exists (select 1 from storage.objects where name like '%/private.pdf') then raise exception 'unrelated user can read private evidence'; end if;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000004', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","app_metadata":{"role":"admin"}}', true);
do $$
begin
  if not exists (select 1 from public.deals where title = 'Main flow') then raise exception 'trusted administrator cannot read the dispute review data'; end if;
end $$;

reset role;
rollback;
