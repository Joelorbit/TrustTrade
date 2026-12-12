# TrustTrade architecture baseline

This is the starter architecture selected for the first release. Keep the first delivery as one Next.js application and one Supabase PostgreSQL project. Keep domain code in feature modules so the app stays easy to navigate without introducing separate services.

## Stack

- **Web app:** Next.js App Router, React, and TypeScript.
- **Database, authentication, and evidence storage:** Supabase Free project (PostgreSQL, Supabase Auth, and a private Storage bucket).
- **UI:** Tailwind CSS with the TrustTrade palette and responsive layouts. BeteLhem owns the product design review and usability feedback.
- **Testing and CI:** Vitest for domain rules; a PostgreSQL CI job applies migrations and checks database behavior/RLS; Biome for lint/format; GitHub Actions for typecheck and production build.
- **Hosting:** local development plus a shared Supabase project. Select a free web host after the team agrees on a demo target and verifies its current limits.

Supabase currently lists a 500 MB database, 1 GB file storage, 50,000 monthly active users, and unlimited team members on Free. Projects pause after one week of inactivity and do not include automatic backups, so treat this as a class/demo environment, use synthetic data, and export important demo data. Recheck limits before relying on it. See [current Supabase pricing](https://supabase.com/pricing).

## Request and data flow

```text
Browser
  -> Next.js route/page or server action
  -> authenticate session and authorize participant role
  -> feature command (deal, evidence, simulated ledger, or dispute)
  -> PostgreSQL transaction
       validate current state
       write the domain record
       append deal event + simulated ledger entry when applicable
  -> response and updated timeline
```

The browser uses only the Supabase publishable key. Never put a Supabase service-role/secret key in browser code or `NEXT_PUBLIC_*` variables. Database Row Level Security (RLS) remains enabled. Client writes are closed in the starter migration; add narrowly scoped, tested policies or database functions as real commands are implemented.

## Deal lifecycle

`draft -> awaiting_acceptance -> awaiting_payment_evidence -> payment_review -> awaiting_delivery -> awaiting_buyer_confirmation -> completed`

Parties can open a dispute from active states. A trusted administrator records a resolution and can resume the exact state that was paused, cancel, or complete the demo record. Invite expiry is recorded when a creator loads their dashboard or an invite is reviewed. The pure rules live in `src/features/deals/domain/deal-lifecycle.ts`; server code must load the actor's real role and participant relationship before calling them. A browser-supplied role or creator flag is never authorization.

For the MVP, the buyer submits a payment reference and the seller confirms whether they received payment. The audit record describes that party action; TrustTrade does not claim to verify that funds reached an account. The journal is append-only at the application boundary and marked simulation-only. No real funds, bank credentials, or provider integration are in scope.

## Data boundaries

- `profiles` are auth users' minimal display profiles.
- `deals` store current status and display fields; `deal_participants` ties buyer/seller identities to a deal.
- `deal_terms_versions` preserve proposed and accepted agreement snapshots.
- `deal_events` record actor, action, timestamp, and idempotency key.
- `simulated_ledger_entries` link to a deal event and have a database check that requires `simulation_only = true`.
- `evidence_items` store metadata only; uploaded bytes belong in a private storage bucket, not a public URL.
- `disputes` keep reason, outcome, resolver, resolution time, and resolution history.

For an action with multiple writes, use one short PostgreSQL transaction: lock or compare-and-swap the deal row, verify the current state, enforce role checks, write the state/event/ledger entry, and rely on a unique idempotency key to make retries safe. Do not let separate UI requests independently update status and journal rows.

## Current code boundary

The repository now contains email/password auth, verified server claims, RLS-protected queries, private invitation links, versioned terms, deal lifecycle commands, private evidence storage, dispute administration, and the simulation ledger. The shared hosted Supabase project and production/demo host still need owner configuration; see [the setup runbook](SUPABASE_SETUP.md). Do not use real money or evidence in the current MVP.
