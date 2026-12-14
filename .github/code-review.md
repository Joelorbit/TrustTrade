# TrustTrade review rules

The AI reviewer reads this file from `main` on every pull request. Each rule says whether breaking it blocks the merge.

## Blockers

- **Security boundary.** A server action validates every field's shape and size, then requires a verified Supabase session before it calls the database. Admin actions check `app_metadata.role === "admin"`; `user_metadata` can never grant a role.
- **No trust in the browser.** A server action or RPC never accepts a participant role, creator flag, admin flag, price, or deal status from form data as proof of permission. It derives them from the session and the database.
- **Narrow RPCs only.** State changes go through the existing RPC commands. No new direct `insert`, `update`, or `delete` from the app on deal, participant, terms, event, ledger, evidence, or dispute tables.
- **RLS stays on.** A migration never disables RLS, never adds a `using (true)` policy on private tables, and every new table enables RLS in the same migration. `security definer` functions set `search_path` and check the caller.
- **Migrations are append-only.** Never edit or delete a file already in `supabase/migrations/`; add a new timestamped file instead.
- **Private evidence.** Evidence stays in the private `deal-evidence` bucket. Never create a public URL; use signed URLs with a short expiry. Uploads keep the JPEG/PNG/WebP/PDF types and the 5 MB limit.
- **Secrets.** No keys, passwords, tokens, or `.env` values in code, tests, docs, or logs. Only the Supabase URL and publishable key may reach the browser; the service-role key never does.
- **Broken behaviour.** Code that would not compile, an obviously failing test, an unhandled `error` from a Supabase call, or a removed feature that other pages still link to.
- **Real personal data.** Demo data and test fixtures must be synthetic. No national IDs, bank details, or real payment evidence.
- **Simulated money.** Every screen about payment or the ledger says the payment is simulated and that no money moves through TrustTrade. Removing that wording is a blocker.

## Suggestions (do not block)

- Server-side code lives in `src/features/<area>/` and pages in `src/app/`; follow the existing structure for new files.
- Reuse the helpers in `src/lib/` and the shared validation code instead of writing new ones.
- New behaviour comes with a unit test or an integration test, as described in the task file under `docs/tasks/`.
- User-facing errors are short and do not expose database messages.
- Keep each pull request to one task (`TT-0N`) and reference its issue. Changes to another task's files, the migrations, or `.github/` need a reason in the description.
- Replace the task's `PlannedFeature` (🚧) box when the feature is built.
- Screens work at phone width and with the keyboard, and show clear loading, empty, and error states.

## Nits

- Naming, comments, and formatting that Biome does not already catch.
