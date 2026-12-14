# Team delivery board

GitHub Issues #1–#6 are created from this board. Keep each issue's state and assignee current, link pull requests back to it, and update this page when ownership or sequencing changes. Only the repository owner merges to `main` after review and CI.

All six issues belong to the [TrustTrade MVP milestone](https://github.com/Joelorbit/TrustTrade/milestone/1). GitHub labels `status: ready` and `status: blocked` mirror the current starting states below.

**Status key:** `READY` = can be started; `BLOCKED` = dependency incomplete; `IN PROGRESS` = active; `REVIEW` = PR open; `DONE` = acceptance criteria met and merged.

The repository now includes the complete core MVP implementation and database integration checks. The GitHub issues remain open for the named teammates to review their area, run it against the shared Supabase project, add missing tests/fixes, and submit focused PRs. Do not close an issue or count a feature as team-approved until its owner has checked the acceptance criteria and CI is green.

GitHub assigned #1 to the repository owner, #3 to Ermias, and #6 to Surafel. Issues #2, #4, and #5 are marked `status: ready`; their intended owners BeteLhem, Frehiwet, and Lidet still have pending repository invitations, so GitHub cannot assign them yet. Assign each issue after its invitation is accepted. The app screens and backend code are ready for review; the shared hosted project is still required for a full UI smoke run.

## Owner — project coordination and environment

**Task TT-01 · Own project setup, Supabase environment, and release tracking**

**GitHub:** [Issue #1](https://github.com/Joelorbit/TrustTrade/issues/1) · **GitHub assignee:** `@Joelorbit`

**Status:** IN PROGRESS · **Depends on:** foundation on `main`

**Repo preparation delivered:** both ordered migrations, `.env.example`, a validated Supabase CLI config, and an owner-only automatic migration workflow are in the repository. Creating the hosted project, storing its deployment credentials in GitHub, configuring Auth redirects, and granting teammate access still require owner account access.

**Purpose:** make the shared project usable by all developers without leaking credentials.

The remaining account-only steps, in order, are in the [owner checklist](OWNER_CHECKLIST.md).

Steps:

1. Create one new Supabase free project and configure the `SUPABASE_PROJECT_REF` repository variable and `SUPABASE_ACCESS_TOKEN` / `SUPABASE_DB_PASSWORD` Actions secrets before merging the workflow, as described in the [setup runbook](SUPABASE_SETUP.md). The owner-only workflow then applies migrations in order; do not run them manually in SQL Editor.
2. Confirm email/password sign-in settings and project URL/publishable key; each developer stores local values only in ignored `.env.local`.
3. Confirm the README setup steps work for a new teammate. Never commit keys, screenshots of dashboard secrets, or real buyer/payment data.
4. [x] Protect `main` with `database`, `quality`, and `owner-review` checks. Teammate PRs automatically request `@Joelorbit` and need approval on the latest commit; the owner's own PR passes without a reviewer. CODEOWNERS protects workflow/policy files, and an owner-only ruleset allows updates to `main` through PRs only.
5. Keep issues #1–#6 and their dependencies/status current; assign #2, #4, and #5 after the pending collaborator invitations are accepted. #3 is assigned to Ermias.
6. After MVP acceptance, deploy the demo using a free plan that fits the project's use and terms; document pause/backup limitations.

Done when: every teammate can run the app; DB migration is applied to the shared demo project; secrets remain out of Git; each feature issue is assigned to its intended owner; release/demo steps are documented.

## BeteLhem — UI/UX

**Task TT-02 · Finalize the buyer, seller, and dispute user flows and UI system**

**GitHub:** [Issue #2](https://github.com/Joelorbit/TrustTrade/issues/2) · **Intended owner:** `@BeteLhem401`

**GitHub status:** BACKLOG · `status: ready` · **Depends on:** foundation on `main`

**Purpose:** own the product experience and give developers approved screen behavior before they integrate features.

Steps:

1. Review the current landing page and authenticated screens; agree with the owner on tone, key labels, and mobile-first priorities.
2. Deliver or annotate the flow/wireframe for create/review, invitation acceptance, payment reference and seller response, delivery, and dispute/resolution.
3. Review the type, color, spacing, button, form, status, and error-state guidance already in `src/app/globals.css`; submit refinements in a focused PR.
4. Check loading, empty, invalid, expired-link, permission-denied, and narrow-screen states. Confirm simulation/no-real-money wording is clear at payment points.
5. Review the implemented screens with keyboard and mobile viewport; attach findings or screenshots to the issue and open a PR for fixes.

Done when: buyer and seller flows and reusable UI guidance are approved by the owner and developers; UI work is responsive, keyboard-usable, and has no misleading real-escrow/payment language.

## Ermias-Mulugeta (`@ermi-mu`) — authentication and access

**Task TT-03 · Add account flows, user profiles, and server-checked permissions**

**GitHub:** [Issue #3](https://github.com/Joelorbit/TrustTrade/issues/3) · **Intended owner:** `@ermi-mu`

**GitHub:** assigned to `@ermi-mu` · **Status:** BACKLOG · `status: ready` · **Live test dependency:** TT-01 owner configures the shared project and deploy credentials; migrations then apply through GitHub Actions.

**Purpose:** let each participant sign in and ensure private deal data is only shown to authorized users.

Steps:

1. Review sign-up, sign-in, sign-out, and invite continuation after email confirmation against a shared Supabase project.
2. Inspect verified server claims and protected routes; confirm user-editable profile fields cannot grant admin access.
3. Review participant checks and both migration files; test that unrelated users cannot read deal data or invoke another participant's commands.
4. Verify the admin claim setup in `docs/SUPABASE_SETUP.md` and confirm non-admins cannot enter the dispute queue or resolve disputes.
5. Add or fix tests for auth errors, invite continuation, RLS boundaries, and administrator-only actions in a focused PR.

Done when: account flows work against the shared schema; server checks and RLS deny cross-deal access; a participant can read only their own deals; relevant checks pass in CI.

## FrehiwetZ — deal state and simulated ledger

**Task TT-04 · Implement transactional deal commands and idempotent simulated journal**

**GitHub:** [Issue #4](https://github.com/Joelorbit/TrustTrade/issues/4) · **Intended owner:** `@FrehiwetZ`

**GitHub status:** BACKLOG · `status: ready` · **Live test dependency:** TT-01 owner configures the shared project and deploy credentials; migrations then apply through GitHub Actions.

**Purpose:** make the agreement/status record concurrency-safe and auditable.

Steps:

1. Review `transaction_commands.sql` for valid state transitions, actor checks, transaction atomicity, and stable idempotent retries.
2. Walk through accepted/rejected payment evidence, delivery, invite expiry, term revisions, and each dispute outcome using the database integration test.
3. Check that each ledger row points to one audit event and that administrator completion records its simulation entry.
4. Check row locking and unique constraints for duplicate/simultaneous commands; add a regression test for any issue found.
5. Submit small fixes or additional tests in a PR and document any intentionally unsupported transition.

Done when: all supported transitions are enforced on the server; retries cannot create duplicate effective journal entries; failures roll back the whole command; ledger/history clearly say simulation-only.

## Lidet Admassu (`@lA12-coder`) — deal screens and invitations

**Task TT-05 · Connect the responsive deal creation, invitation, and deal-history screens**

**GitHub:** [Issue #5](https://github.com/Joelorbit/TrustTrade/issues/5) · **Intended owner:** `@lA12-coder`

**GitHub status:** BACKLOG · `status: ready` · **Intended owner:** assignment is pending repository invitation acceptance. Review the implemented screens alongside TT-02 design feedback.

**Purpose:** turn the design and server commands into the buyer/seller deal journey.

Steps:

1. Review the create-deal validation and pre-share terms review, including amount parsing, deadline, and mobile layout.
2. Test invitation review, acceptance/decline, expiry, revoked/reissued links, and sign-in/sign-up continuation.
3. Check the deal list, details, timeline, accepted term versions, status labels, and evidence/ledger displays with server data.
4. Inspect responsive layouts and keyboard/focus behavior; fix any accessibility issue found.
5. Add focused UI coverage or manual screenshots to the issue and submit fixes in a PR.

Done when: a signed-in creator can prepare and share a deal; the invited user can securely review/accept or decline; both see the same current status/history; no path exposes unrelated deals.

## Surafel Tesfaye (`@Surafel13`) — evidence and disputes

**Task TT-06 · Add private evidence, receipt confirmation, and dispute handling**

**GitHub:** [Issue #6](https://github.com/Joelorbit/TrustTrade/issues/6) · **GitHub assignee:** `@Surafel13`

**GitHub status:** TODO · `status: ready` · **Live test dependency:** TT-01 owner configures the shared project and deploy credentials; migrations then apply through GitHub Actions.

**Purpose:** record payment/delivery proof and give both parties a controlled issue-resolution path.

Steps:

1. Review the private bucket policies, 5 MB limit, MIME allowlist, server-side file signatures, signed URLs, and cleanup behavior.
2. Walk through buyer payment references, seller confirmation/rejection, seller delivery evidence, and buyer confirmation.
3. Test participant dispute evidence, admin queue access, each resolution result, and the resumed status.
4. Confirm user-facing wording describes a seller statement and simulated journal, never TrustTrade verification or money movement.
5. Add tests or focused fixes for unauthorized upload/download/delete, invalid files, and dispute edge cases.

Done when: only deal participants and authorized administrators can access evidence; dispute outcome is recorded; the full flow is clear on mobile; no real funds or payment credentials are collected.

## Shared review sequence

1. Each owner opens a focused branch and links their GitHub Issue in the PR.
2. The PR lists acceptance criteria, how it was checked, screenshots for UI, and DB/security impact.
3. Reviewdog posts Biome findings on changed lines for same-repository PRs. Fix or explain those findings; they do not replace the repository owner's review.
4. The repository owner reviews every teammate PR for behavior, permissions, edge cases, and acceptance criteria. GitHub automatically requests the owner and the `owner-review` check requires approval on the latest commit. Owner-authored PRs need no reviewer.
5. CI must pass: `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`, plus the database integration job.
6. Resolve comments, merge only after review, and update the task status. If a dependency blocks work, record the blocker and move to an independent task.
