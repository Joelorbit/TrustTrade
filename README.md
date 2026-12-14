# TrustTrade

**A simple, auditable way to agree on and track informal transactions in Ethiopia.**

Buyers and sellers record agreed terms, payment evidence, delivery confirmation, and disputes in one place. A deal can start on TrustTrade or in a conversation on Telegram, Facebook, or in person; a private deal link brings both parties to the same recorded agreement.

> **MVP boundary:** TrustTrade records transaction events and uses a simulated escrow ledger for learning and demonstration. It never holds, receives, or moves real money.

## Progress

**Almost complete.** The lead built the app; each member finishes one small task with 2 steps.

| Task                         | Owner               | What                                                          | Status   |
| ---------------------------- | ------------------- | ------------------------------------------------------------- | -------- |
| [TT-01](docs/tasks/TT-01.md) | `@Joelorbit` (lead) | The app: foundation, every deal step, disputes, CI, AI review | ✅ Done  |
| [TT-02](docs/tasks/TT-02.md) | `@BeteLhem401`      | User flow diagrams and a UI review (no code)                  | ⏳ To do |
| [TT-03](docs/tasks/TT-03.md) | `@ermi-mu`          | Profile and password links, session tests                     | ⏳ To do |
| [TT-04](docs/tasks/TT-04.md) | `@FrehiwetZ`        | Timeline date format, presentation tests                      | ⏳ To do |
| [TT-05](docs/tasks/TT-05.md) | `@lA12-coder`       | Invitation expiry date, invite tests                          | ⏳ To do |
| [TT-06](docs/tasks/TT-06.md) | `@Surafel13`        | File size check on the evidence form                          | ⏳ To do |
| [TT-07](docs/tasks/TT-07.md) | `@robarikita`       | Terms history, deadline countdown                             | ⏳ To do |
| [TT-08](docs/tasks/TT-08.md) | `@Itspomy`          | Dispute history on the deal page                              | ⏳ To do |

Two spots on the deal page show a dashed **🚧 In progress · TT-0N** box until TT-07 and TT-08 land.

## Team members: start here

Read **[the team task board](docs/TEAM_TASKS.md)**. It has the 15-minute setup and how to hand in your task. In short:

1. Switch to your branch (it already exists, with a draft pull request).
2. Do the 2 steps in your task file in `docs/tasks/`, and push.
3. The AI reviewer comments on every push. Fix what it flags.
4. Click **Ready for review**. The lead reads it and merges.

## Run it locally

Requirements: Node.js 20.9 or newer and npm.

```bash
npm ci
cp .env.example .env.local   # then add the two Supabase values the lead shares
npm run dev                  # http://localhost:3000
```

Checks (GitHub runs the same ones on every pull request):

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## Stack

- Next.js App Router, React, and TypeScript; Tailwind CSS.
- Supabase PostgreSQL with row-level security, Auth, and private Storage.
- Biome, Vitest, GitHub Actions CI, Reviewdog lint comments, and an AI code reviewer ([`Joelorbit/code-review`](https://github.com/Joelorbit/code-review)).
- Vercel builds every push.

## Documents

| Document                                 | For                                                             |
| ---------------------------------------- | --------------------------------------------------------------- |
| [Team task board](docs/TEAM_TASKS.md)    | Everyone: setup, how to do a task, and how review works.        |
| [Task files](docs/tasks/)                | Each owner: step-by-step instructions for one feature.          |
| [Architecture](docs/ARCHITECTURE.md)     | Design, data model, deal lifecycle, security, and request flow. |
| [Review rules](.github/code-review.md)   | What the AI reviewer blocks, suggests, or ignores.              |
| [Supabase setup](docs/SUPABASE_SETUP.md) | Connecting to the shared database and how migrations deploy.    |

## Ground rules

- Every action that saves data goes through a server action that checks the signed-in user and calls one database function. Hiding a button is not security.
- Never commit passwords, keys, `.env.local`, or real people's data. Use synthetic demo accounts only.
- Every payment screen says the payment is simulated and that no money moves through TrustTrade.
- Out of scope for the MVP: real payments, bank or wallet integration, identity verification, chat, and a marketplace.
