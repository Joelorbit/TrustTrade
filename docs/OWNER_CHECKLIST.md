# Owner checklist (TT-01)

The repository work for TT-01 is finished: both migrations, the owner-only migration workflow, CI, branch protection, setup docs, and the team task board are in Git. The steps below need the repository owner's own Supabase, GitHub, and hosting accounts, so nobody else (and no code change) can do them. Do them in order and tick each box in [issue #1](https://github.com/Joelorbit/TrustTrade/issues/1) as you go.

Keep these three values private. Never paste them into Git, `.env.local`, a PR, an issue, a screenshot, or a chat:

- the Supabase **database password**;
- the Supabase **access token** (`sbp_...`);
- any Supabase **secret** or `service_role` key (this app never needs one).

## Part A: Create the database (before merging PR #8)

PR #8 adds a workflow that applies the migrations as soon as it reaches `main`. Set up its credentials first, or its first run will fail.

- [ ] **1. Create the Supabase project.** Go to [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**. Use the Free plan, name it `trusttrade-demo`, pick the region closest to the team, and generate a strong database password. Save the password in your password manager.
- [ ] **2. Copy the project ref.** It is the 20 lowercase letters/numbers in the project URL: `supabase.com/dashboard/project/<project-ref>`. It is also under **Project Settings → General → Project ID**.
- [ ] **3. Create an access token.** Open [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens) → **Generate new token**, name it `trusttrade-github-actions`, and copy it once.
- [ ] **4. Add the values to GitHub.** In the repository, open **Settings → Secrets and variables → Actions**:
  - **Variables** tab → **New repository variable**: `SUPABASE_PROJECT_REF` = the project ref from step 2.
  - **Secrets** tab → **New repository secret**: `SUPABASE_ACCESS_TOKEN` = the token from step 3.
  - **Secrets** tab → **New repository secret**: `SUPABASE_DB_PASSWORD` = the password from step 1.
- [ ] **5. Merge PR #8.** Then open **Actions → Supabase migrations** and wait for a green run. If it fails, the red step names the missing or wrong value; fix it, then use **Run workflow** on `main`.
- [ ] **6. Check the database.** In Supabase **Table Editor**, confirm `deals`, `deal_events`, `evidence_items`, and `simulated_ledger_entries` exist. In **Storage**, confirm the `deal-evidence` bucket is **Private**.

Do not run the migration files by hand in the SQL Editor. The workflow keeps the migration history correct.

## Part B: Turn on sign-in and test the finished half

- [ ] **7. Configure Auth.** In Supabase **Authentication**:
  - **Sign In / Providers → Email**: enabled.
  - **URL Configuration → Site URL**: `http://localhost:3000`.
  - **URL Configuration → Redirect URLs**: add `http://localhost:3000/**`. The pattern also allows the `?next=` part that sign-up and password-reset links add after `/auth/callback`.
  - Recommended for the class demo: turn **Confirm email** off. The free built-in email service sends only a few emails per hour, so eight people signing up would hit the limit. Turn it back on before any real use.
- [ ] **8. Run the app on your computer.** Copy `.env.example` to `.env.local` and fill in the **Project URL** and the **publishable key** (`sb_publishable_...`) from the project's **Connect** dialog or **Project Settings → API Keys**. Then run `npm ci` and `npm run dev`.
- [ ] **9. Smoke-test the foundation.** At `http://localhost:3000`: sign up, sign out, sign in, open **My deals**, create a deal, and copy its private link.
- [ ] **10. Make yourself the demo administrator.** Find your user ID under **Authentication → Users**, then run this in the **SQL Editor** with your ID. Sign out and in again afterwards.

  ```sql
  update auth.users
  set raw_app_meta_data = jsonb_set(coalesce(raw_app_meta_data, '{}'::jsonb), '{role}', '"admin"'::jsonb, true)
  where id = 'YOUR-AUTH-USER-ID';
  ```

## Part C: Hand the other half to the team

- [ ] **11. Merge the team handoff PR** (`chore/tt-01-team-handoff`) after PR #8. It moves the unfinished features into tasks TT-02 to TT-08. Afterwards the deal page, invitation page, and dispute queue show "🚧 In progress" panels where each teammate's feature goes; that is expected.
- [ ] **12. Invite every member.** **Settings → Collaborators → Add people**. Five members are already invited; add members 7 and 8 if the team has eight people. Each person must accept the email invitation before GitHub lets you assign them.
- [ ] **13. Give developers database access.** Either invite them to the Supabase project with the **Developer** role, or post the Project URL and publishable key in the team chat. The publishable key is designed to be shared with the app and the team; the password, token, and secret keys from the top of this page are not.
- [ ] **14. Update the GitHub issues.** Install the GitHub CLI once (`sudo dnf install gh`, or the release binary from https://cli.github.com), sign in (`gh auth login`), then run this from the repository root. Put the GitHub usernames of members 7 and 8 in place of the examples, or leave those variables out until they join:

  ```bash
  TT07_OWNER=member7-username TT08_OWNER=member8-username ./scripts/sync-issues.sh
  ```

  The script copies each `docs/tasks/TT-0N.md` file into its issue, creates issues for TT-07 and TT-08 if they do not exist, and assigns everyone who has accepted their invitation. Run it again whenever you edit a task file or someone new accepts.

- [ ] **15. Send the team the start message** (paste into your group chat):

  > Hi team! Half of TrustTrade is done: accounts, database, CI, create-a-deal, and the dashboard. Each of you now owns one feature. Open https://github.com/Joelorbit/TrustTrade/blob/main/docs/TEAM_TASKS.md, find your name, and follow your task file step by step. First do "First-time setup" in that page. Work on your own branch and open a pull request when you are done; CI must be green and I review every PR. Ask in this chat if you are stuck for more than 30 minutes.

## Part D: While the team works

- [ ] **16. Review each pull request.** Check that CI is green, the PR follows its task file, and UI changes include screenshots. Approve, then merge. Suggested merge order: TT-03, TT-04, and TT-05 any time; TT-06 before the delivery part of TT-07 and the dispute-evidence part of TT-08; TT-02 CSS fixes last so they apply to the finished screens.
- [ ] **17. Keep the board honest.** When a task merges, change its row in `README.md` → **Progress** and `docs/TEAM_TASKS.md` to ✅ Done.

## Part E: Release the demo (after all tasks merge)

- [ ] **18. Deploy.** Vercel is already connected to this repository: it builds every push and shows a **Vercel** check on commits and PRs. In the [Vercel dashboard](https://vercel.com/dashboard), open the project → **Settings → Environment Variables** and add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL` (the production address, such as `https://YOUR-DEMO-ADDRESS`). Then redeploy `main`, because these values are built into the app. In Supabase **URL Configuration**, set the Site URL to that address and add `https://YOUR-DEMO-ADDRESS/**` to the Redirect URLs. Vercel's free Hobby plan is for non-commercial use, which fits a class demo.
- [ ] **19. Run the full smoke test** with two synthetic accounts: create → accept → payment reference → seller statement → delivery evidence → buyer confirmation. Then run one dispute and resolve it as the administrator.
- [ ] **20. Tag the release.** On GitHub, **Releases → Draft a new release**, tag `v1.0.0-demo`, and list what each member delivered. Close issue #1.
