# TrustTrade

**A simple, auditable way to agree on and track informal transactions in Ethiopia.**

TrustTrade is a web platform for buyers and sellers to record agreed terms, payment evidence, delivery confirmation, and disputes. A deal can start on TrustTrade or through a conversation on Telegram, Facebook, or direct contact; a private deal link brings both parties to the same recorded agreement.

> **MVP boundary:** TrustTrade records transaction events and uses a simulated escrow ledger for learning and demonstration. It does not hold, receive, or transfer real money. Payment-provider integrations are future work and require separate security, operational, and applicable Ethiopian regulatory review.

This README is the shared project plan. The initial implementation uses TypeScript, Next.js, and a free Supabase PostgreSQL project. See [the architecture baseline](docs/ARCHITECTURE.md) and [team delivery board](docs/TEAM_TASKS.md) for code boundaries and named assignments.

## Stack and local setup

- Next.js App Router, React, and TypeScript.
- Supabase PostgreSQL, Auth, and private Storage for the planned MVP.
- Tailwind CSS, Biome, Vitest, and GitHub Actions CI.
- Local development runs without cloud credentials. Add Supabase only when working on authenticated data features.

Requirements: Node.js 20.9 or newer and npm.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. Quality checks:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

To connect a Supabase project, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Apply the migration in `supabase/migrations/` using the Supabase SQL editor. Never add a service-role key to the browser or commit `.env.local`.

The Supabase free plan currently includes a 500 MB database and 1 GB storage, and pauses projects after a week of inactivity. It has no automatic backups; use synthetic demo data and export anything important. Verify current limits before deployment in [Supabase pricing](https://supabase.com/pricing).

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
4. **Payment review** — payment is marked verified or rejected by the authorized reviewer; this is a recorded verification in the simulated MVP, not proof that TrustTrade received funds.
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
- [ ] Create GitHub issues for the phases and features below; each issue needs an owner, goal, acceptance criteria, dependencies, and verification notes.
- [ ] Record decisions and open questions in issues or a short decision log; avoid building unagreed extras.

### 2. Discover and design

- [ ] Map buyer, seller, and administrator journeys, including decline, cancellation, expiry, and dispute paths.
- [ ] Agree on terminology, required deal fields, status transitions, and who may perform each action.
- [ ] Sketch the key screens: create deal, review/accept terms, deal timeline, add evidence, confirm delivery, dispute, and admin resolution.
- [ ] Review flows with the team before implementation; include mobile layouts, keyboard use, readable contrast, and clear error messages.
- [ ] Define a minimal data model and API boundaries; document decisions that affect multiple contributors.

### 3. Establish the foundation

- [x] Scaffold the chosen app and add local setup and environment-variable documentation.
- [x] Set up lint, typecheck, build checks, starter lifecycle tests, and a CI workflow.
- [ ] Establish authentication and server-side authorization for buyer, seller, and administrator actions.
- [x] Add a safe demo landing page with clearly labeled synthetic sample content.
- [ ] Agree on migration, error handling, logging, and secret-management conventions.

### 4. Build the deal flow

- [ ] Implement deal creation, validation, private invitation link, and terms review.
- [ ] Store accepted terms and any later proposed revisions with clear version history and party acceptance.
- [ ] Implement allowed status transitions and a transaction timeline with actor and timestamp.
- [ ] Make links revocable/expirable and avoid exposing personal details in the URL or page preview.
- [ ] Add buyer/seller screens with responsive and accessible interaction states.

### 5. Add verification and resolution

- [ ] Add payment evidence and review states, with clear simulated-payment language throughout the UI and demo.
- [ ] Add delivery evidence, receipt confirmation, and dispute creation/resolution.
- [ ] Record ledger entries as append-only events; correct mistakes with compensating events rather than editing history.
- [ ] Make payment submissions idempotent and concurrency-safe so retries or simultaneous requests cannot duplicate a ledger effect.
- [ ] Restrict evidence access to the relevant parties and authorized administrators; validate file type/size if uploads are supported.

### 6. Verify, review, and harden

- [ ] Add automated tests alongside features; cover business rules, access controls, and failure cases (see Quality checks).
- [ ] Run the documented format, lint, build, and test commands locally and in CI.
- [ ] Walk through the complete buyer and seller demo, including rejected payment evidence and a dispute.
- [ ] Review privacy, share-link handling, upload validation, authorization, and logs; remove secrets and real user/payment data.
- [ ] Fix high-priority bugs, inspect accessibility and mobile behavior, and record known limitations.

### 7. Release and learn

- [ ] Confirm the release scope, migration/backup approach if applicable, and deployment configuration.
- [ ] Publish setup, demo, and limitations documentation; use only synthetic demo accounts/data.
- [ ] Deploy to the agreed environment and run a short smoke check of sign-in, deal creation, acceptance, evidence, and dispute flows.
- [ ] Tag or otherwise identify the demo release, summarize changes, and capture feedback as prioritized issues.
- [ ] Review what worked and update ownership, roadmap, and risks before the next iteration.

## Team workflow: issues, branches, and pull requests

1. **Plan work in issues.** Each issue states the user problem, expected behavior, acceptance criteria, owner, and how it will be checked. Split work that cannot be reviewed as one small change.
2. **Use a short-lived branch per issue**, for example `feat/42-share-deal` or `fix/57-payment-retry`. Keep `main` in a working, reviewable state.
3. **Open a pull request (PR)** that links the issue and explains what changed, how to verify it, and any migration, API, security, or configuration impact. Include screenshots for UI changes.
4. **Review before merge.** At least one teammate other than the author reviews the PR. Check behavior against acceptance criteria, tests, permissions, edge cases, and clarity. Resolve or discuss comments before merging; avoid self-approval.
5. **Pass repository checks** before merge. Do not commit credentials, private transaction evidence, or real personal data. Keep changes focused and update docs when behavior or setup changes.
6. **Inspect after merge.** Confirm CI remains green, close the issue when its criteria are met, and note follow-up work separately.

### Pull request checklist

- [ ] Linked issue and acceptance criteria are satisfied.
- [ ] Tests cover the change and relevant failure/permission cases.
- [ ] Formatting, lint, build, and tests pass (use the actual project commands once selected).
- [ ] UI changes include screenshots and have been checked on a narrow screen and with keyboard navigation.
- [ ] Data/API/migration changes and security or privacy implications are described.
- [ ] Documentation, environment examples, and demo data are updated where needed.
- [ ] No secrets, real payment credentials, or sensitive personal data are included.
- [ ] A teammate reviewed the PR and CI passed before merge.

## Quality checks

### Automated coverage

- **Unit:** required fields and validation; lifecycle transition rules; agreement version acceptance; ledger arithmetic and append-only behavior.
- **Integration:** buyer/seller/admin permissions; expired or revoked links; evidence access; dispute resolution; database rollback and error cases.
- **Concurrency:** repeated/idempotency-key requests and simultaneous payment-verification attempts produce one effective ledger outcome.
- **End-to-end or manual smoke:** create deal → accept terms → submit/review simulated payment evidence → record delivery → confirm or dispute → inspect history.
- **CI:** run the repository's chosen formatting, lint, type/build, and test checks on every PR. Add dependency/security checks if practical for the selected stack.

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

- **Current phase:** Foundation and feature ownership
- **Next milestone:** Supabase project setup and first feature PRs
- **Implemented:** Responsive demo shell, initial RLS-enabled schema, cookie-aware Supabase helpers, deal lifecycle rules, unit tests, CI, task/PR templates
- **Not implemented yet:** Sign-in screens, database-backed deal creation, invitation redemption, evidence uploads, dispute workflow, live payment integration
