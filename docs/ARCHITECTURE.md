# TrustTrade architecture and delivery design

This document describes the current MVP design, its security boundaries, and the decisions that keep the project small enough for the team to operate. The implementation is a TypeScript modular monolith: one Next.js application, one Supabase PostgreSQL project, and no separate service layer.

## Product boundary

TrustTrade records what two people agreed to, what evidence they submitted, what each party reported, and how a dispute was resolved. A deal may begin in the app or in an external conversation; the app's private invitation link records the agreement in one place.

The MVP does **not** receive, hold, transfer, or verify money. A seller's payment response is a statement about the buyer's reference, and the ledger is a simulation-only audit journal. Do not describe this product as a regulated escrow service or imply that a bank or wallet balance was checked. Payment-provider integration is a separate future project that needs legal, security, and operational review.

## Design goals and decisions

| Decision                                       | Why it fits this MVP                                                                                                                                                                       | Tradeoff and revisit point                                                                                                                                                                                                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js modular monolith                       | One TypeScript codebase is easy for a small team to run, review, and deploy.                                                                                                               | UI, server actions, and domain code ship together. Split services only when separate scaling or ownership becomes a real need.                                                                                                                                                        |
| Supabase PostgreSQL, Auth, and private Storage | One managed free project provides the database and account/file primitives without operating servers.                                                                                      | The demo project can pause when inactive and has limited backup/recovery options. Use synthetic data and export anything important.                                                                                                                                                   |
| Server actions plus PostgreSQL RPC commands    | Forms stay simple while each sensitive state change can be authorized and committed in one database transaction.                                                                           | Business rules appear in both TypeScript and SQL. Keep the SQL functions as the final authority and test both boundaries.                                                                                                                                                             |
| RLS plus server-side role checks               | A missed UI check cannot grant access to another deal.                                                                                                                                     | Policies and security-definer functions require careful review whenever tables or actions change.                                                                                                                                                                                     |
| Simulated ledger, no payment integration       | The team can demonstrate a complete agreement and dispute lifecycle without handling money.                                                                                                | The ledger is not proof of payment and does not settle funds. Keep that wording visible in every payment flow.                                                                                                                                                                        |
| Private link plus required sign-in             | Buyers and sellers can share an invitation from Telegram, Facebook, or direct contact while deal details remain private.                                                                   | Users need an account, and leaked links must be revocable and short-lived. Store only a hash of each invitation token.                                                                                                                                                                |
| Reviewdog annotations and an AI review gate    | Static lint findings appear on changed lines; [`Joelorbit/code-review`](https://github.com/Joelorbit/code-review) reviews every PR with Google Gemini and approves it or requests changes. | Needs a free `GEMINI_API_KEY` repository secret; the free tier limits reviews per day. An automated reviewer can be wrong, so the lead still reads migrations and security-sensitive changes. Reviewdog runs in a separate read-only boundary from dependency installation and build. |

## System context

```mermaid
flowchart LR
    Person[Buyer, seller, or admin] --> Browser[Browser]
    Browser --> Next[Next.js pages and server actions]
    Next --> Auth[Supabase Auth: verified user claims]
    Next --> DB[Supabase PostgreSQL: RLS and RPC commands]
    Next --> Files[Private Supabase Storage: deal evidence]
    DB --> Audit[Deal events and simulated ledger]
    Git[GitHub pull request] --> CI[GitHub Actions: build, tests, database checks]
    CI --> Review[Reviewdog: changed-line lint comments]
```

The browser receives only the Supabase publishable key. App secrets and service-role keys are not part of this design. Database migrations are applied from committed files by the owner-only GitHub Actions workflow; runtime requests use the signed-in user's session and database policies.

## Application boundaries

| Area                         | Responsibility                                                                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/app/`                   | Route composition, page metadata, layouts, loading/error/not-found states, and the auth callback. Pages call feature queries and render feature UI.                                                                |
| `src/features/auth/`         | Sign-up and sign-in forms and their user-visible feedback.                                                                                                                                                         |
| `src/features/deals/domain/` | Pure lifecycle rules, invitation token helpers, status labels, and display formatting. No browser input is trusted as an authorization decision.                                                                   |
| `src/features/deals/data/`   | Typed reads for the current user's deals, one deal's detail/history, and the admin dispute queue.                                                                                                                  |
| `src/features/deals/server/` | Server actions (`actions.ts`): parse form input, require verified claims, invoke an authorized RPC, then revalidate or redirect. Shared input checks live in `validation.ts`, which is not a server-action module. |
| `src/features/deals/ui/`     | Reusable forms, idempotency fields, link controls, action feedback, and `PlannedFeature`, which marks a screen area a team task is still building.                                                                 |
| `src/lib/auth/`              | Verified Supabase claims, participant-independent admin checks, and safe local redirect validation.                                                                                                                |
| `src/lib/supabase/`          | Browser/server Supabase clients, cookie refresh middleware, and generated TypeScript database types.                                                                                                               |
| `supabase/migrations/`       | Ordered database schema, policies, storage setup, and transaction commands.                                                                                                                                        |
| `supabase/tests/`            | Disposable PostgreSQL bootstrap plus lifecycle, authorization, privacy, and retry integration checks.                                                                                                              |

### Route map

| Route                                    | Access and purpose                                                                                                                                                                                                                                            |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                      | Public explanation of the demo and its no-real-money boundary.                                                                                                                                                                                                |
| `/sign-in`, `/sign-up`, `/auth/callback` | Email/password account flow and verified-session callback.                                                                                                                                                                                                    |
| `/dashboard`                             | Signed-in user's participating deals and invitation expiry cleanup.                                                                                                                                                                                           |
| `/deals/new`                             | Signed-in user prepares and previews terms before creating a deal.                                                                                                                                                                                            |
| `/invites/[token]`                       | Opaque invitation entry. Anonymous users see only a sign-in prompt; a signed-in invitee can review terms and accept or decline. **Status:** placeholder; review and accept/decline are TT-05.                                                                 |
| `/deals/[id]`                            | Participant deal detail, current terms/history, status timeline, evidence, and allowed actions. Admins may inspect deals for dispute handling. **Status:** access checks and agreed terms done; history panels are TT-04 and step actions are TT-05 to TT-08. |
| `/admin/disputes`                        | Admin-only open-dispute queue and resolution controls. **Status:** admin check done; queue and resolution are TT-08.                                                                                                                                          |

## Request and authorization flow

```mermaid
sequenceDiagram
    actor User
    participant UI as Next.js page/form
    participant Action as Server action
    participant Auth as Supabase Auth
    participant RPC as PostgreSQL RPC
    participant DB as RLS-protected tables
    User->>UI: Submit a deal action
    UI->>Action: Form data + idempotency key
    Action->>Auth: Verify the session claims
    Auth-->>Action: User ID and trusted app metadata
    Action->>RPC: Call one typed command with actor session
    RPC->>DB: Check participant/role and lock the deal row
    RPC->>DB: Write state, audit event, and optional ledger row
    DB-->>RPC: Commit or reject the whole transaction
    RPC-->>Action: New state or safe error
    Action-->>UI: Revalidate/redirect with user-facing feedback
```

Each private request follows these rules:

1. A server action validates field shape and size, then requires a verified Supabase session. Admin actions require `app_metadata.role = admin`; ordinary profile metadata cannot grant that role.
2. The server action calls a narrow RPC. It never accepts a browser-supplied participant role, creator flag, or admin flag as proof of permission.
3. The RPC derives the actor from `auth.uid()`, loads the trusted participant row, checks the requested action against the current state, and writes related rows atomically.
4. RLS is still enabled for table reads and storage access. The UI hides unavailable actions for clarity, but database authorization is the security boundary.
5. User-visible errors stay generic. Do not log credentials, raw invitation tokens, file contents, or private deal terms.

## Data model and invariants

The first migration creates the base schema; the second adds the transaction commands, pending state, private storage bucket, and administrative access. Apply `202612130001_initial_schema.sql` before `202612130002_transaction_commands.sql`.

| Table                      | Purpose and invariant                                                                                                                                                                                                      |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profiles`                 | Minimal display profile tied to one Supabase Auth user. Admin authority is not stored in editable profile fields.                                                                                                          |
| `deals`                    | Current display terms, parties' workflow status, invitation hash/expiry, current agreement version, and pending payment/terms/dispute state. Amounts are integer minor units plus an ISO-style three-letter currency code. |
| `deal_participants`        | One buyer and one seller per deal; creator flag and accepted terms version are database-controlled.                                                                                                                        |
| `deal_terms_versions`      | Proposed/accepted snapshots that app commands treat as append-only. A revision pauses an eligible deal until the other participant accepts or rejects it.                                                                  |
| `deal_events`              | Actor, event type, timestamp, structured details, and a unique per-deal command key for the audit timeline and retry handling.                                                                                             |
| `simulated_ledger_entries` | Simulation-only journal row linked to one event. No row represents money held or transferred by TrustTrade.                                                                                                                |
| `evidence_items`           | Evidence metadata and private object path. Uploaded bytes are kept in Storage, never a public URL.                                                                                                                         |
| `disputes`                 | Reason, open/resolved state, administrator outcome, rationale, resolver, and timestamps.                                                                                                                                   |
| `idempotency_requests`     | Actor/operation/request key and resulting deal ID for stable deal-creation retries.                                                                                                                                        |

### Deal lifecycle

Creating a deal publishes its first proposed version and starts at `awaiting_acceptance`; `draft` is retained for the domain model and cancellation rules. The table lists the normal path and principal actor for each transition.

| Current state                 | Authorized action                             | Result                                              |
| ----------------------------- | --------------------------------------------- | --------------------------------------------------- |
| `draft`                       | Creator cancels or publishes                  | `cancelled` or `awaiting_acceptance`                |
| `awaiting_acceptance`         | Invitee accepts or declines                   | `awaiting_payment_evidence` or `cancelled`          |
| `awaiting_acceptance`         | Invitation expires or creator revokes it      | `expired` or `cancelled`                            |
| `awaiting_payment_evidence`   | Buyer submits a payment reference/evidence    | `payment_review`                                    |
| `payment_review`              | Seller says received or rejects the reference | `awaiting_delivery` or `awaiting_payment_evidence`  |
| `awaiting_delivery`           | Seller records dispatch/handover              | `awaiting_buyer_confirmation`                       |
| `awaiting_buyer_confirmation` | Buyer confirms receipt                        | `completed`                                         |
| Eligible active state         | Either participant opens a dispute            | `disputed`                                          |
| `disputed`                    | Admin completes, cancels, or resumes          | `completed`, `cancelled`, or the exact paused state |

Only a signed-in user holding a valid invitation token can accept/decline; the token is a bearer secret and should be shared only with the intended other party. Tokens are random, stored as hashes, excluded from referrers, and expire after seven days by default; creators can revoke or replace a pending invitation. Expiry is enforced by the command/query path and recorded when cleanup runs; there is no scheduled worker in the MVP.

Terms can be revised only before payment evidence is submitted. The proposal creates a new immutable version, pauses the deal, records the proposer's acceptance, and waits for the other party. Acceptance updates the current display terms and both parties' accepted version. Rejection preserves history and restores the prior status and accepted version.

## Transaction, retry, and evidence design

### Atomic state changes

Database commands such as `create_deal`, `respond_to_deal_invite`, `submit_payment_evidence`, `review_payment_evidence`, `mark_delivery_sent`, `confirm_deal_delivery`, `open_deal_dispute`, and `resolve_deal_dispute` are PostgreSQL functions with a restricted `search_path` and explicit execute grants. A command that changes deal state locks the deal row with `FOR UPDATE`, validates the actor and current state, writes the state/event/ledger together, and commits once. A rejected command rolls back all of its writes.

The buyer's currently submitted payment evidence ID is stored on the deal. The seller can review only that exact item. Rejecting evidence clears the pending pointer so a later reference cannot be confused with stale evidence. Confirming the seller's receipt statement appends one simulation-only ledger entry; buyer delivery confirmation and admin completion may append their own distinct simulation event/entry. None of these functions call a bank or payment provider.

### Idempotency and concurrency

- A mutating form carries a stable request key across retries. Keys are scoped by actor and operation; deal events also have a unique per-deal key.
- Repeating the same successful request returns its recorded result rather than applying the transition or ledger entry twice.
- Competing updates serialize on the deal-row lock. A second, conflicting command sees the new state and is rejected; an identical retry sees the existing event/result.
- CI integration tests exercise representative lifecycle operations, authorization, RLS, and sequential idempotent retries. The transaction design uses row locks and unique keys; a true multi-session concurrency regression is still a release-hardening task for TT-01.

### Private evidence

The `deal-evidence` bucket is private, allows JPEG/PNG/WebP/PDF up to 5 MB, and uses paths shaped as `<deal-id>/<uploader-id>/<request-key>.<extension>`. An upload is permitted only for a participant writing under their own deal folder; reads are restricted to deal participants and authorized admins. The server checks extension/MIME/signature before upload, then creates evidence metadata and an audit event through the RPC. The app uses short-lived signed links when a file must be viewed.

## Trust and access matrix

| Actor                                                | Read deal details/history                                | Create/update deal state                                     | Read evidence files                   | Resolve dispute                       |
| ---------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------- | ------------------------------------- |
| Anonymous visitor                                    | No. May reach the invitation sign-in prompt only.        | No                                                           | No                                    | No                                    |
| Buyer/seller who participates in a deal              | Only their own participating deals                       | Only the role-specific commands allowed at the current state | Only their deal evidence              | No                                    |
| Trusted administrator                                | Dispute queue and deal context needed to review disputes | Admin dispute-resolution command only                        | Evidence attached to the dispute/deal | Yes, with recorded outcome and reason |
| Browser using publishable key without a user session | No private rows under RLS                                | No direct table writes                                       | No                                    | No                                    |

RLS policies protect table reads and Storage objects. Direct writes to deal, participant, terms, event, ledger, evidence-metadata, and dispute tables stay closed; the only narrow client writes are profile display-name updates and private evidence uploads. State changes go through security-definer RPCs that check `auth.uid()` and trusted database relationships. The application never needs a service-role key. Grant the admin claim only to a trusted project owner through `auth.users.raw_app_meta_data`, then have the admin sign out and back in to refresh claims.

## Failure handling and privacy

- Invalid fields receive inline form feedback before an RPC call. Database constraints and command validation independently reject invalid or out-of-order requests.
- A duplicate submission keeps its idempotency key and safely returns the previous result. A new intentional action receives a new key.
- A missing, expired, revoked, or already-used invitation shows a generic unavailable state without revealing deal terms.
- A failed file upload does not create a public link; the user can retry using the same operation key. Evidence access continues to depend on RLS and the private bucket policy.
- Private routes render on demand and are not shared through a public static cache. Invitation pages set `no-referrer` metadata so the token is not sent as a referrer to other sites.
- Demo accounts and files must be synthetic. Do not collect national IDs, bank credentials, or real buyer/payment evidence.

## Development, CI, and release flow

### Local setup

1. Install Node.js 20.9+ and run `npm ci`.
2. Copy `.env.example` to ignored `.env.local` and set the project URL, publishable key, and site URL. Each developer stores their own values locally.
3. The owner-only migration workflow applies both committed migrations; an authorized owner enables email/password Auth and adds the exact callback URL.
4. Run `npm run dev`; use synthetic accounts and a second user to exercise an invitation.

See [the Supabase setup runbook](SUPABASE_SETUP.md) for the dashboard steps and administrator setup. The shared hosted Supabase project is not configured by a repository change alone.

### Pull requests and automated review

- Use one issue branch and one focused PR. The PR describes behavior, migration/security impact, verification, and screenshots for UI changes.
- GitHub Actions runs disposable PostgreSQL migration/authorization tests and a Node quality job (Biome, high-severity npm audit, typecheck, unit tests, and production build). Biome's report goes to a separate Reviewdog job so annotation failures cannot fail quality and the comment token is never available to dependency or build scripts.
- Reviewdog consumes Biome's open-source diagnostics and posts inline comments for findings on changed lines in same-repository PRs. It uses the workflow token only for that comment step; fork PRs still run CI but skip comment posting. No model key or paid review service is configured.
- The `main` branch accepts changes only through pull requests that pass the `database`, `quality`, and `ai-review` checks. `ai-review` runs on every push: it fails on any blocking finding and approves otherwise, reading the rules in this document and the team board from `main` so a PR cannot rewrite them. Members enable auto-merge, so a PR merges as soon as all three checks pass. `.github/CODEOWNERS` asks `@Joelorbit` to look at workflow and policy changes. Force-pushes and deleting `main` are blocked.

### Release checklist

1. Create the shared Supabase demo project, add the repository deploy credentials, and let the owner-only workflow apply both migrations.
2. Verify email confirmation, sign-in, invite callback, and each developer's local setup.
3. Walk the buyer/seller path and a separate dispute/admin-resolution path with synthetic data.
4. Confirm the `database`, `quality`, and `ai-review` checks are green before merge.
5. Choose a demo host only after checking its current free-plan terms; set production callback/site URLs and keep keys in the host's secret settings.
6. Record migration date, demo owner, backup/export plan, and known pause/availability limits. Keep real payments and provider integrations out of this release.

## Current state and next review points

This document describes the target MVP design. The database layer is complete: every table, policy, storage rule, and command above is in the migrations and covered by the integration tests. The application layer is about half built: auth, the dashboard, and deal creation are done, and the remaining screens and their server actions are assigned as TT-02 to TT-08 on [the team task board](TEAM_TASKS.md). Until each task lands, its screen area shows a `PlannedFeature` placeholder. The owner still needs to create the hosted project, configure its GitHub deploy credentials and Auth redirects, and verify the configured app ([owner checklist](OWNER_CHECKLIST.md)).

Before any real payment integration, add a separately reviewed provider integration, security threat model, operational runbook, monitoring/alerting, data retention/backup policy, and review of applicable Ethiopian requirements. Those needs are intentionally outside the demo MVP.
