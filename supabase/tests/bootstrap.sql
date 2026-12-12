-- Minimal Supabase auth/storage schema used by the CI database integration job.
-- The real application uses the corresponding schemas provided by Supabase.
create role anon;
create role authenticated;

create schema auth;
create table auth.users (
	id uuid primary key,
	aud text,
	role text,
	email text,
	encrypted_password text,
	email_confirmed_at timestamptz,
	raw_app_meta_data jsonb not null default '{}'::jsonb,
	raw_user_meta_data jsonb not null default '{}'::jsonb,
	created_at timestamptz,
	updated_at timestamptz
);
create function auth.uid()
returns uuid
language sql
stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.jwt()
returns jsonb
language sql
stable
as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb) $$;

create schema storage;
create table storage.buckets (
	id text primary key,
	name text not null,
	public boolean not null default false,
	file_size_limit bigint,
	allowed_mime_types text[]
);
create table storage.objects (
	bucket_id text not null,
	name text not null,
	primary key (bucket_id, name)
);
alter table storage.objects enable row level security;

grant usage on schema public, auth, storage to anon, authenticated;
grant execute on function auth.uid() to public;
grant execute on function auth.jwt() to public;
