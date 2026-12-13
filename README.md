# TrustTrade

**A simple, auditable way to agree on and track informal transactions in Ethiopia.**

TrustTrade is a web platform for buyers and sellers to record agreed terms, payment evidence, delivery confirmation, and disputes. A deal can start on TrustTrade or through a conversation on Telegram, Facebook, or direct contact; a private deal link brings both parties to the same recorded agreement.

> **MVP boundary:** TrustTrade records transaction events and uses a simulated escrow ledger for learning and demonstration. It does not hold, receive, or transfer real money. Payment-provider integrations are future work and require separate security, operational, and applicable Ethiopian regulatory review.

This README is the shared project plan. The implementation uses TypeScript, Next.js, and a free Supabase PostgreSQL project. See [the architecture baseline](docs/ARCHITECTURE.md), [shared Supabase setup guide](docs/SUPABASE_SETUP.md), and [team delivery board](docs/TEAM_TASKS.md) for code boundaries, environment setup, and named assignments.

## Stack and local setup

- Next.js App Router, React, and TypeScript.
- Supabase PostgreSQL, Auth, and private Storage.
- Tailwind CSS, Biome, Reviewdog, Vitest, and GitHub Actions CI.
- The marketing page and domain tests run without cloud credentials. Sign-in, deals, storage, and the dispute queue need the shared Supabase project configured locally.

Requirements: Node.js 20.9 or newer and npm.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. GitHub Actions checks lint, TypeScript, domain tests, a production build, and database migrations/authorization against PostgreSQL. On same-repository PRs, Reviewdog posts Biome findings on changed lines; fork PRs still run CI but skip posting comments.

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

GitHub Actions also applies both migrations to a disposable PostgreSQL database and runs the RLS/transaction checks in `supabase/tests/transaction_commands.sql`. To run that integration script locally, point `TRUSTTRADE_TEST_DATABASE_URL` at a disposable Supabase database that already has both migrations applied, then run `npm run test:db`. The script rolls back its test accounts and rows when it finishes.

To connect a Supabase project, follow [the shared Supabase setup guide](docs/SUPABASE_SETUP.md). Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL`. The owner-only GitHub Actions workflow applies committed migrations to the shared demo database. Never add a service-role key to the browser or commit `.env.local`.

The current Supabase Free plan lists a 500 MB database, 1 GB storage, unlimited team members, pauses after one week of inactivity, and no automatic backups. Use synthetic demo data and export anything important. Verify current limits before deployment in [Supabase pricing](https://supabase.com/pricing).

## Project goals

- Help a buyer and seller agree on the item or service, price and currency, delivery method, and deadline.
- Let either party create a deal and share a private link, including when the conversation began outside the platform.
- Record payment and delivery evidence, confirmations, and dispute outcomes in one transaction history.
- Make transaction status and the reason for each change understandable to both parties.
- Keep the first release small enough for the team to build, test, and demonstrate reliably.

## MVP scope

### Included

- Account sign-in and buyer, seller, and administrator permissions.
- Create a deal with parties, description, amount/currency, delivery terms, and optional deadline.
- Private, hard-to-guess deal link; allow the invited party to review and accept or decline the terms.
- Deal status and an event history showing who did what and when.
- Payment evidence submission and review, clearly labeled as simulated/manual in the MVP.
- Delivery evidence and buyer confirmation.
- Dispute opening, evidence and reason capture, and an administrator resolution record.
- Responsive screens for the main buyer and seller journeys, with useful loading, empty, and error states.

### Out of scope for the first release

- Holding or moving funds, automatic payouts, or claims of regulated escrow service.
- Live bank, wallet, or payment-provider integration.
- Identity-document verification, credit scoring, public ratings, chat, or a full marketplace.
- Automated legal decisions or guarantees that a transaction is fraud-proof.

## Transaction flow

Keep the lifecycle explicit and reject transitions that do not make sense. The implementation may refine names, but should preserve these user-visible steps:

1. **Draft** — creator records proposed terms.
2. **Awaiting acceptance** — other party reviews the terms and accepts or declines; accepted terms become the agreement record.
3. **Awaiting payment evidence** — buyer records that payment was made and submits a reference or permitted evidence.
4. **Payment review** — seller records whether they received payment based on the buyer's reference/evidence; TrustTrade records the seller's statement and does not verify external funds.
5. **Awaiting delivery** — seller records dispatch or handover and adds evidence.
6. **Awaiting buyer confirmation** — buyer confirms receipt or opens a dispute.
7. **Completed** — both required confirmations are recorded and the deal is closed.

At appropriate points either party can raise a dispute. An authorized administrator records the outcome and rationale. A draft may be cancelled; accepted deals may be cancelled only under agreed rules and with an audit event. Define expiry behavior for unanswered links. Never silently rewrite accepted terms: changes should create a new version and require both parties to accept it.

## People and ownership

The access list shows these collaborators as **pending invites**. Confirm invitations and agree on issue ownership together; the assignments below are a starting point, not assumptions about each person's skills.

| Person                         | Starting responsibility                                                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository owner (you)         | Product coordination, scope and priority, architecture decisions with the team, issue triage, integration, final review, and release/demo coordination. |
| `@BeteLhem401` (BeteLhem)      | UI/UX lead: user flows, wireframes, visual consistency, responsive behavior, and usability/accessibility review with the team.                          |
| `@ermi-mu` (Ermias-Mulugeta)   | Developer; take feature issues based on team agreement.                                                                                                 |
| `@FrehiwetZ` (FrehiwetZ)       | Developer; take feature issues based on team agreement.                                                                                                 |
| `@lA12-coder` (Lidet Admassu)  | Developer; take feature issues based on team agreement.                                                                                                 |
| `@Surafel13` (Surafel Tesfaye) | Developer; take feature issues based on team agreement.                                                                                                 |

Each issue has one directly responsible owner. Developers can pair or review across areas. The owner should assign work in the issue tracker after the team agrees on capacity and strengths.

## Delivery plan: start to finish

Work in small, demonstrable increments. Close a phase when its checklist is satisfied, and update this plan if scope changes.

### 1. Align and inspect

- [ ] Confirm the MVP boundary, target users, demo goals, and success criteria as a team.
- [ ] Confirm collaborator invitations and agree on availability, communication, and issue ownership.
- [x] Inspect the repository and select a TypeScript Next.js modular monolith with Supabase PostgreSQL for the MVP.
- [x] Create six GitHub issues with intended owner, goal, acceptance criteria, dependencies, and verification notes.
- [x] Record the chosen stack and architecture baseline; track remaining decisions and open work in issues.

### 2. Discover and design

- [x] Map buyer, seller, and administrator journeys, including decline, cancellation, expiry, and dispute paths.
- [x] Define terminology, required deal fields, status transitions, and who may perform each action in the app and migrations.
- [x] Implement responsive baseline screens for deal creation/review, invitation acceptance, timeline, evidence, delivery, disputes, and admin resolution. BeteLhem's design review and any wireframe refinements remain team work.
- [ ] Review flows with the team before implementation; include mobile layouts, keyboard use, readable contrast, and clear error messages.
- [x] Define a minimal data model and API boundaries; document decisions that affect multiple contributors.

### 3. Establish the foundation

- [x] Scaffold the chosen app and add local setup and environment-variable documentation.
- [x] Set up lint, typecheck, build checks, starter lifecycle tests, and a CI workflow.
- [x] Add email/password auth, verified server claims, server-side authorization, RLS, and role-checked database commands.
- [x] Add a safe demo landing page with clearly labeled synthetic sample content.
- [x] Document migration order, generic user-facing error handling, and secret-management conventions. Avoid logging credentials, invite tokens, or evidence contents.

### 4. Build the deal flow

- [x] Implement deal creation, validation, a private invitation link, and a pre-share terms review.
- [x] Store accepted terms and proposed revisions with version history and both-party acceptance.
- [x] Implement allowed status transitions and a transaction timeline with actor and timestamp.
- [x] Make links revocable/expirable and avoid exposing deal terms before sign-in.
- [x] Add buyer/seller screens with responsive layouts and accessible form feedback. Team usability review remains open.

### 5. Add verification and resolution

- [x] Add payment evidence and seller review states, with clear simulated-payment language throughout the UI.
- [x] Add delivery evidence, receipt confirmation, dispute evidence, and administrator resolution.
- [x] Record simulation ledger entries alongside audit events in atomic database commands.
- [x] Make state-changing requests idempotent and serialize deal updates with row locks so duplicate submissions cannot duplicate ledger effects.
- [x] Restrict evidence access to participants and authorized administrators; validate file signatures, type, and size.

### 6. Verify, review, and harden

- [x] Add automated domain and database integration checks for lifecycle behavior, access controls, idempotent retries, evidence privacy, and dispute outcomes.
- [x] Run the documented lint, typecheck, unit test, build, and disposable PostgreSQL migration checks locally; GitHub Actions repeats them on pushes and PRs.
- [ ] Walk through the UI against a configured shared Supabase project with the buyer and seller demo accounts; test rejected payment and dispute screens.
- [x] Review privacy, share-link handling, upload validation, database authorization, and secret handling. No credentials or real buyer/payment data are in the repo.
- [ ] Have BeteLhem and a developer inspect mobile/keyboard behavior and record any follow-up usability issues.

### 7. Release and learn

- [ ] Confirm the actual shared project's migration/backup approach and deployment configuration.
- [x] Publish setup, demo, and limitations documentation; use only synthetic demo accounts/data.
- [ ] Deploy to the agreed environment and run a short smoke check of sign-in, deal creation, acceptance, evidence, and dispute flows.
- [ ] Tag or otherwise identify the demo release, summarize changes, and capture feedback as prioritized issues.
- [ ] Review what worked and update ownership, roadmap, and risks before the next iteration.

## Team workflow: issues, branches, and pull requests

1. **Plan work in issues.** Each issue states the user problem, expected behavior, acceptance criteria, owner, and how it will be checked. Split work that cannot be reviewed as one small change.
2. **Use a short-lived branch per issue**, for example `feat/42-share-deal` or `fix/57-payment-retry`. Keep `main` in a working, reviewable state.
3. **Open a pull request (PR)** that links the issue and explains what changed, how to verify it, and any migration, API, security, or configuration impact. Include screenshots for UI changes.
4. **Review before merge.** Reviewdog posts automated Biome findings on changed lines; fix or discuss them. Teammate PRs automatically request the repository owner, and a required `owner-review` check verifies approval of the latest commit. Owner-authored PRs need no reviewer and still must pass CI. Only the repository owner can merge to `main`.
5. **Pass repository checks** before merge. Do not commit credentials, private transaction evidence, or real personal data. Keep changes focused and update docs when behavior or setup changes.
6. **Inspect after merge.** Confirm CI remains green, close the issue when its criteria are met, and note follow-up work separately.

### Pull request checklist

- [ ] Linked issue and acceptance criteria are satisfied.
- [ ] Tests cover the change and relevant failure/permission cases.
- [ ] Formatting, lint, build, and tests pass (use the actual project commands once selected).
- [ ] Reviewdog findings on changed lines are addressed or explained.
- [ ] UI changes include screenshots and have been checked on a narrow screen and with keyboard navigation.
- [ ] Data/API/migration changes and security or privacy implications are described.
- [ ] Documentation, environment examples, and demo data are updated where needed.
- [ ] No secrets, real payment credentials, or sensitive personal data are included.
- [ ] The repository owner approved the latest commit on a teammate PR and CI passed before merge.

## Quality checks

### Automated coverage

- **Unit:** required fields and validation; lifecycle transition rules; agreement version acceptance; ledger arithmetic and append-only behavior.
- **Database integration:** `supabase/tests/transaction_commands.sql` checks buyer/seller/admin permissions, private evidence policies, invitation expiry, term revisions, idempotent retries, and dispute resolution. CI applies both migrations to disposable PostgreSQL before running it.
- **Concurrency:** database commands lock deal rows and use unique idempotency/event keys. The current integration suite checks sequential retries and duplicate-effect prevention; a multi-session race check remains part of TT-04 review before release.
- **End-to-end or manual smoke:** create deal → accept terms → submit/review simulated payment evidence → record delivery → confirm or dispute → inspect history.
- **CI/review:** GitHub Actions runs lint, typecheck, unit tests, production build, and database integration checks. Reviewdog reports Biome findings on changed lines in same-repository PRs; these comments are guidance, not human approval.

### Acceptance criteria for the MVP

- Both parties can understand the agreed terms and current status without relying on chat history.
- Only an authorized party can accept terms, submit their evidence, confirm receipt, or view private deal details.
- Every meaningful action has an actor, timestamp, and auditable event; accepted agreement versions are preserved.
- Invalid transitions and duplicate payment effects are rejected safely, including when requests are retried or arrive concurrently.
- A dispute can be opened, reviewed by an authorized administrator, and resolved with a recorded reason.
- The app clearly explains that payment verification and the ledger are simulated and that no funds move through TrustTrade.
- A new teammate can follow the setup instructions and complete the documented demo using synthetic data.

## Security, privacy, and operational principles

- Enforce permissions on the server for every private deal action; hiding a button is not authorization.
- Use unguessable invitation tokens, store them safely, support revocation/expiry, and avoid putting sensitive terms in link previews.
- Validate and limit uploads; do not expose evidence through public paths. Collect only information needed for the MVP and set a retention approach before real use.
- Keep secrets in environment/configuration management, never source control. Use synthetic data for development and demonstrations.
- Treat the ledger/history as append-only and protect it with database constraints/transactions appropriate to the selected stack.
- Log security-relevant events without logging passwords, tokens, or sensitive evidence contents.
- Before any real payment integration or public launch, separately assess provider authorization, applicable Ethiopian requirements, data protection, incident response, support, and operational controls with qualified guidance.

## Risks and decisions to track

| Topic                            | Plan                                                                                                                                               |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Real-money expectations          | Label simulation clearly in product copy, demos, and documentation; keep actual payment movement out of the MVP.                                   |
| Disagreement about terms         | Preserve accepted versions and require both parties to accept a change.                                                                            |
| Link leakage                     | Use opaque, revocable, expiring links and require sign-in or an appropriate verification step before revealing deal details.                       |
| Duplicate or conflicting updates | Use server-side transition checks, database transactions/constraints, and idempotent operations.                                                   |
| Scope growth                     | Put marketplace expansion, chat, identity verification, and live payment integrations in a later roadmap; prioritize the complete core flow first. |
| Stack and deployment             | TypeScript/Next.js/Supabase selected for the MVP; choose a free app host after auth and database flows work.                                       |

## After the MVP

Consider provider integration, a fuller marketplace, notifications, richer dispute tooling, and broader localization only after the core flow is tested and the team has reviewed the legal, security, and operational requirements. These are roadmap options, not promises of the MVP.

## Project status

Starter foundation is pushed; feature development follows the [team task board](docs/TEAM_TASKS.md).

- **Current phase:** Core MVP implementation is ready for shared-project setup and teammate review.
- **Next milestone:** Owner creates/configures the shared Supabase project and GitHub deploy credentials; the migration workflow applies the schema, then the team verifies the guided UI smoke flow. The owner's ordered manual steps are in the [owner checklist](docs/OWNER_CHECKLIST.md).
- **Implemented in the repository:** Email/password auth, verified claims, RLS and transactional RPCs, private invitation create/accept/revoke/reissue/expiry, versioned terms, idempotent payment evidence and seller review, private file evidence, delivery confirmation, disputes/admin queue, simulated ledger, responsive screens, unit/database integration tests, and CI.
- **GitHub review controls:** `main` requires `database`, `quality`, and `owner-review`; teammate PRs require owner approval while owner-authored PRs do not. An owner-only ruleset restricts merges to the repository owner. Reviewdog posts open-source static-analysis comments on changed PR lines.
- **Still pending outside the code:** Hosted Supabase project and per-developer `.env.local`, owner review/usability pass, assignments to #2/#4/#5 after their pending collaborator invitations are accepted, and free-host deployment.
- **Out of MVP scope:** Real payment custody, provider integration, and claims of regulated escrow.
