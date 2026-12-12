# Team delivery board

GitHub Issues #1–#6 are created from this board. Keep each issue's state and assignee current, link pull requests back to it, and update this page when ownership or sequencing changes. Only the repository owner merges to `main` after review and CI.

All six issues belong to the [TrustTrade MVP milestone](https://github.com/Joelorbit/TrustTrade/milestone/1). GitHub labels `status: ready` and `status: blocked` mirror the current starting states below.

**Status key:** `READY` = can be started; `BLOCKED` = dependency incomplete; `IN PROGRESS` = active; `REVIEW` = PR open; `DONE` = acceptance criteria met and merged.

The starter foundation is pushed first. The following work is the remaining 60–70% of the MVP, broken into separate PRs so each person owns a clear result.

GitHub assigned #1 to the repository owner and #6 to Surafel. Assignments for BeteLhem, Ermias, Frehiwet, and Lidet are named in their issues but GitHub did not accept the assignments while those collaborator invitations are pending. Once each person accepts the repository invitation, assign them to the matching issue (#2–#5).

## Owner — project coordination and environment

**Task TT-01 · Own project setup, Supabase environment, and release tracking**

**GitHub:** [Issue #1](https://github.com/Joelorbit/TrustTrade/issues/1) · **GitHub assignee:** `@Joelorbit`

**Status:** READY · **Depends on:** foundation on `main`

**Purpose:** make the shared project usable by all developers without leaking credentials.

Steps:

1. Create one Supabase free project and apply the checked-in migration using its SQL editor or the Supabase CLI.
2. Confirm email/password sign-in settings and project URL/publishable key; each developer stores local values only in ignored `.env.local`.
3. Confirm the README setup steps work for a new teammate. Never commit keys, screenshots of dashboard secrets, or real buyer/payment data.
4. Protect `main` where GitHub settings allow; require CI and one teammate review for feature PRs.
5. Keep issues #1–#6 and their dependencies/status current; assign issues #2–#5 after the pending collaborator invitations are accepted.
6. After MVP acceptance, deploy the demo using a free plan that fits the project's use and terms; document pause/backup limitations.

Done when: every teammate can run the app; DB migration is applied to the shared demo project; secrets remain out of Git; each feature issue is assigned to its intended owner; release/demo steps are documented.

## BeteLhem — UI/UX

**Task TT-02 · Finalize the buyer, seller, and dispute user flows and UI system**

**GitHub:** [Issue #2](https://github.com/Joelorbit/TrustTrade/issues/2) · **Intended owner:** `@BeteLhem401`

**Status:** READY · **Depends on:** foundation on `main`

**Purpose:** own the product experience and give developers approved screen behavior before they integrate features.

Steps:

1. Review the pushed landing page and agree with the owner on tone, key labels, and mobile-first priorities.
2. Deliver a short flow/wireframe for: create deal, invited party reviews terms, payment reference and seller response, delivery confirmation, and dispute/resolution.
3. Define reusable type, color, spacing, button, form, status, and error-state guidance using the existing visual direction or a revision.
4. Include loading, empty, invalid, expired-link, permission-denied, and mobile states; make the simulation/no-real-money wording visible at payment points.
5. Open a PR for the agreed UI foundations and/or attach wireframes to the issue. Review the feature PR screens against the approved flow.

Done when: buyer and seller flows and reusable UI guidance are approved by the owner and developers; UI work is responsive, keyboard-usable, and has no misleading real-escrow/payment language.

## Ermias-Mulugeta (`@ermi-mu`) — authentication and access

**Task TT-03 · Add account flows, user profiles, and server-checked permissions**

**GitHub:** [Issue #3](https://github.com/Joelorbit/TrustTrade/issues/3) · **Intended owner:** `@ermi-mu`

**Status:** BLOCKED · **Depends on:** TT-01 Supabase project; coordinate with TT-02 labels

**Purpose:** let each participant sign in and ensure private deal data is only shown to authorized users.

Steps:

1. Implement sign-up, sign-in, sign-out, and useful error/loading states with the cookie-aware Supabase helpers already in the starter.
2. Verify sessions server-side with Supabase's current claims API; do not trust client-only session state for private data.
3. Define participant authorization helpers that load the deal membership from the database. Keep admin authority out of user-editable profile fields.
4. Add protected routes and RLS policies/RPC rules for the agreed read/write paths; review the initial migration before changing it.
5. Add tests for anonymous access, unrelated users, buyer/seller access, and administrator-only actions.

Done when: account flows work against the shared schema; server checks and RLS deny cross-deal access; a participant can read only their own deals; relevant checks pass in CI.

## FrehiwetZ — deal state and simulated ledger

**Task TT-04 · Implement transactional deal commands and idempotent simulated journal**

**GitHub:** [Issue #4](https://github.com/Joelorbit/TrustTrade/issues/4) · **Intended owner:** `@FrehiwetZ`

**Status:** BLOCKED · **Depends on:** TT-01 schema; use the lifecycle domain module in the starter

**Purpose:** make the agreement/status record concurrency-safe and auditable.

Steps:

1. Add create, publish, accept/decline, payment-reference review, delivery, cancellation, and expiry commands on the server.
2. Use the pure transition rules; load participant identities from trusted DB rows and enforce the correct actor for each command.
3. Save deal status, immutable event, and related simulation-only ledger entry atomically. Add a unique idempotency key for each mutating request.
4. Prevent silent edits to accepted terms; create a new version and require both parties to accept it.
5. Add integration tests for invalid transitions, repeated requests, and simultaneous payment confirmation attempts.

Done when: all supported transitions are enforced on the server; retries cannot create duplicate effective journal entries; failures roll back the whole command; ledger/history clearly say simulation-only.

## Lidet Admassu (`@lA12-coder`) — deal screens and invitations

**Task TT-05 · Connect the responsive deal creation, invitation, and deal-history screens**

**GitHub:** [Issue #5](https://github.com/Joelorbit/TrustTrade/issues/5) · **Intended owner:** `@lA12-coder`

**Status:** BLOCKED · **Depends on:** TT-02 approved flows; coordinate APIs/commands with TT-03 and TT-04

**Purpose:** turn the design and server commands into the buyer/seller deal journey.

Steps:

1. Build the create-deal form with validated terms, amount/currency, delivery details, and optional deadline.
2. Show a review step before publishing terms; display the exact accepted terms version afterward.
3. Build private invitation landing/redeem screens with clear expired, revoked, and already-accepted states. Do not reveal deal details from an unverified URL alone.
4. Build deal list/detail/timeline using real server data and status labels from the shared domain types.
5. Add accessible field errors, empty/loading/error states, responsive layouts, and focused UI tests.

Done when: a signed-in creator can prepare and share a deal; the invited user can securely review/accept or decline; both see the same current status/history; no path exposes unrelated deals.

## Surafel Tesfaye (`@Surafel13`) — evidence and disputes

**Task TT-06 · Add private evidence, receipt confirmation, and dispute handling**

**GitHub:** [Issue #6](https://github.com/Joelorbit/TrustTrade/issues/6) · **GitHub assignee:** `@Surafel13`

**Status:** BLOCKED · **Depends on:** TT-03 auth/authorization and TT-04 server commands; use TT-02 flows

**Purpose:** record payment/delivery proof and give both parties a controlled issue-resolution path.

Steps:

1. Add evidence metadata and private object-storage upload/download rules for allowed file types and size limits.
2. Let the buyer attach a payment reference/evidence; let the seller record whether they received payment. Phrase this as seller confirmation, not TrustTrade verification of bank funds.
3. Let the seller record delivery and the buyer confirm receipt or open a dispute.
4. Build an administrator queue and resolution record with reason, actor, and timestamp. Admin permission must come from trusted server configuration/claims.
5. Add tests for unauthorized file access, invalid file types/sizes, dispute creation/resolution, and status/history behavior.

Done when: only deal participants and authorized administrators can access evidence; dispute outcome is recorded; the full flow is clear on mobile; no real funds or payment credentials are collected.

## Shared review sequence

1. Each owner opens a focused branch and links their GitHub Issue in the PR.
2. The PR lists acceptance criteria, how it was checked, screenshots for UI, and DB/security impact.
3. A teammate other than the author reviews it. Ask the owner to review cross-feature boundaries, not every line.
4. CI must pass: `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.
5. Resolve comments, merge only after review, and update the task status. If a dependency blocks work, record the blocker and move to an independent task.
