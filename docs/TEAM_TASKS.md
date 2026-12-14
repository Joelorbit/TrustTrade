# Team task board

TrustTrade is about half built. The lead built the foundation (TT-01): accounts, the full database with its security rules and deal commands, automated checks, the dashboard, and **Create a deal**. Every other member owns one feature (TT-02 to TT-08). Each task has a step-by-step file in `docs/tasks/`, a GitHub issue with the same text, and a ready-made branch with a draft pull request.

In the app, a dashed **🚧 In progress · TT-0N** box marks where each unfinished feature goes. Your feature replaces your box.

**Status key:** ⏳ To do · 🔨 In progress · 👀 Ready for review · ✅ Done (merged)

| Task                    | Owner                     | What you build                                        | Branch and draft PR                 | Status |
| ----------------------- | ------------------------- | ----------------------------------------------------- | ----------------------------------- | ------ |
| [TT-02](tasks/TT-02.md) | `@BeteLhem401` (BeteLhem) | User flows, wireframes, UI review, CSS clean-up       | `feat/tt-02-ui-review` · #13        | ⏳     |
| [TT-03](tasks/TT-03.md) | `@ermi-mu` (Ermias)       | Profile page, password reset, session tests           | `feat/tt-03-profile-password` · #14 | ⏳     |
| [TT-04](tasks/TT-04.md) | `@FrehiwetZ` (Frehiwet)   | Deal timeline, evidence list, simulated ledger        | `feat/tt-04-deal-history` · #15     | ⏳     |
| [TT-05](tasks/TT-05.md) | `@lA12-coder` (Lidet)     | Invitation review, accept/decline, new link, revoke   | `feat/tt-05-invitations` · #16      | ⏳     |
| [TT-06](tasks/TT-06.md) | `@Surafel13` (Surafel)    | Payment reference, private file upload, seller review | `feat/tt-06-payment-evidence` · #17 | ⏳     |
| [TT-07](tasks/TT-07.md) | `@robarikita`             | Terms changes, delivery proof, buyer confirmation     | `feat/tt-07-delivery-terms` · #18   | ⏳     |
| [TT-08](tasks/TT-08.md) | `@Itspomy`                | Disputes, admin queue, admin resolution               | `feat/tt-08-disputes` · #19         | ⏳     |

Everyone can start now. Where a task depends on another, its task file says which part to leave for later.

## First-time setup (about 15 minutes)

1. Accept the GitHub repository invitation (check your email or [github.com/notifications](https://github.com/notifications)).
2. Install [Node.js](https://nodejs.org/) 20.9 or newer, [Git](https://git-scm.com/), and a code editor such as VS Code.
3. Download the project and install its packages:

   ```bash
   git clone https://github.com/Joelorbit/TrustTrade.git
   cd TrustTrade
   npm ci
   ```

4. Copy `.env.example` to `.env.local` and fill in the two Supabase values the lead posts in the team chat. Git ignores `.env.local`; never commit it.
5. Run `npm run dev`, open `http://localhost:3000`, and sign up. Make a second account in a private window so you can test as both buyer and seller. Use test data only.

## How to do your task

1. **Go to your branch:**

   ```bash
   git checkout main && git pull
   git switch feat/tt-0N-your-branch   # from the table above
   ```

2. **Build it step by step** from your task file. Commit after each step that works, and push:

   ```bash
   npm run lint && npm run typecheck && npm test && npm run build
   git add -A
   git commit -m "feat: add the invitation accept form (#5)"
   git push
   ```

3. **Read the AI review.** Every push is reviewed in your draft pull request within a few minutes:
   - a **walkthrough** comment summarises your change and ticks off your task's requirements;
   - **line comments** show problems, often with a **Commit suggestion** button that applies the fix;
   - 🔴 blockers must be fixed; 🟡 suggestions and ⚪ nits are up to you.

   Not sure why it flagged something? Reply to its comment starting with `/ask`, for example `/ask why is this a blocker?`

4. **Ask the lead to merge.** When your task's "Done when" boxes are ticked and the checks are green, add screenshots for screen changes to the pull request and click **Ready for review**.
5. **The lead reads it and merges it.** If the lead asks for changes, push again on the same branch.

If `main` changed while you worked, run `git pull origin main`, fix any conflicts, and push.

Stuck for more than 30 minutes? Ask in the team chat or on your issue, with the error message and what you tried.

## Team rules

- Change only the files your task names, plus small changes they need. Ask the lead before changing anyone else's area, the database migrations, or `.github/`.
- Commit from your own GitHub account, so your work shows under **Insights → Contributors**.
- Never commit passwords, keys, `.env.local`, or real people's data.
- Keep the "simulated / no real money" wording on every payment screen.
- Every change that saves data goes through a server action that checks the user (`requireUser` or `requireAdmin`) and calls one database function. Hiding a button is not security.

## How review works

- On every push, GitHub runs the checks: `quality` (lint, typecheck, unit tests, build), `database` (migrations and security tests), and `ai-review`.
- `ai-review` approves the change, or requests changes when it finds a blocker. Its rules are in [`.github/code-review.md`](../.github/code-review.md) and [`ARCHITECTURE.md`](ARCHITECTURE.md).
- Only the lead merges into `main`, after reading the AI review. The lead's own changes go through the same review.
- After a merge, the lead marks the task ✅ here and in the README and closes the issue.
