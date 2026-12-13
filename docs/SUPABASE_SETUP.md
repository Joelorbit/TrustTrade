# Shared Supabase setup

This guide is for the repository owner and teammates connecting the TrustTrade MVP to one shared demo database. The repo contains the migrations and app configuration; creating the hosted project and granting people access must be done by someone with permission in the Supabase organization.

The repository owner's step-by-step version of this guide, in the order to do it, is the [owner checklist](OWNER_CHECKLIST.md).

## 1. Create the shared project

Create one Supabase project on the Free plan for development and synthetic demo data. Invite the repository owner and developers to the Supabase organization/project with the least access they need; Developer access is enough for normal project work. Keep one or two trusted owners/admins responsible for project settings and recovery.

Supabase currently lists unlimited team members on Free. The plan includes a 500 MB database and 1 GB of storage, pauses inactive projects after one week, and does not include automatic backups. Treat it as a class/demo environment, use synthetic records, and export anything important. Check [current Supabase pricing](https://supabase.com/pricing) before relying on a limit.

## 2. Configure automatic database migrations

Migrations are applied by the owner-only `Supabase migrations` GitHub Actions workflow. It runs when migration files or the workflow are merged to `main`, and serializes deploys so two runs cannot race. A repository owner can also run it from **Actions → Supabase migrations → Run workflow** on `main` to recover or apply the existing migrations after initial setup.

Add these values under **GitHub → Settings → Secrets and variables → Actions**:

- Repository variable `SUPABASE_PROJECT_REF`: the 20-character project ref shown in the Supabase project URL.
- Repository secret `SUPABASE_ACCESS_TOKEN`: a Supabase personal access token for the project owner. Use a dedicated token for CI and rotate it if it is exposed.
- Repository secret `SUPABASE_DB_PASSWORD`: the database password chosen when creating the project.

Set these values before merging the migration workflow to `main`; its first run then applies the existing migrations automatically. If the workflow is already on `main`, add the values and run it from **Actions → Supabase migrations → Run workflow**.

The workflow is restricted to `@Joelorbit`, reads these credentials only in its deploy job, uses the pinned Supabase CLI, and applies only committed migration files. It does not seed demo records. Do not put these credentials in `.env.local`, `NEXT_PUBLIC_*`, Git, issue comments, or screenshots.

Use a new, empty Supabase project for the first automated deployment. If the migrations have already been run manually in SQL Editor, stop before running the workflow: the remote migration history must be reconciled with the files before `db push` can safely continue. After a successful run, confirm `public.deals`, `public.deal_events`, `public.simulated_ledger_entries`, and `public.evidence_items` exist and that the `deal-evidence` bucket is private. No service-role key is needed by this application.

## 3. Configure Auth redirects

In Authentication settings:

- Enable the Email provider and email/password sign-in.
- Set the local Site URL to `http://localhost:3000`.
- Add `http://localhost:3000/**` as an allowed redirect URL, matching `supabase/config.jsonc`. Email links go to `/auth/callback` with a `?next=` value, and the pattern allows both.
- For a deployed demo, set its Site URL and add `https://YOUR-DEMO-ADDRESS/**` too.

The signup flow sends a confirmation email when confirmations are enabled. Confirm the address before testing invitation acceptance. Supabase's built-in email service sends only a few messages per hour, so for a class demo with synthetic accounts you may turn **Confirm email** off under **Sign In / Providers → Email**; turn it back on before any real use. Do not use real transaction evidence or sensitive personal information in the demo.

## 4. Configure each developer's local app

Each developer copies `.env.example` to `.env.local` and fills in their own local file:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Use the project URL and publishable key shown by Supabase. The publishable key is intended for the app's browser/server client and is safe to include in these public-prefixed variables when RLS is enabled. Never place a service-role/secret key in `.env.local`, `NEXT_PUBLIC_*`, source control, a PR, or a screenshot.

Then run:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`, create a test account, and use a second test account to accept a deal invitation. The README lists the quality checks.

## 5. Grant app administrator access

Administrator permission comes from trusted Supabase `app_metadata`, never from a user-editable profile. A trusted project owner can set it in the SQL Editor for the chosen administrator's Auth user ID:

```sql
update auth.users
set raw_app_meta_data = jsonb_set(
  coalesce(raw_app_meta_data, '{}'::jsonb),
  '{role}',
  '"admin"'::jsonb,
  true
)
where id = 'AUTH_USER_UUID';
```

Replace the example with the intended user's Auth ID. Have that user sign out and back in to refresh their claims. Do not grant this role to ordinary buyers or sellers.

## 6. Finish the owner release checklist

- Confirm each collaborator's GitHub and Supabase invitations are accepted.
- Check each person can run the app with their own `.env.local`.
- [x] Protect `main`; the repository requires passing `database`, `quality`, and `owner-review` checks. Teammate PRs need the repository owner's approval on the latest commit; owner-authored PRs need no reviewer.
- Run the buyer/seller smoke flow with synthetic accounts: create → accept → payment reference → seller statement → delivery evidence → buyer confirmation; then run a separate dispute and administrator-resolution flow.
- Confirm the first `Supabase migrations` workflow run succeeded and record the migration date, project owner, and demo limitations in the release notes. Do not commit project credentials.
- Choose a demo host only after confirming the host's current free-plan terms. Deployment and the live Supabase project are not configured by a code-only change.
