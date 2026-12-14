# Team task board

TrustTrade is about half built. The team lead built the foundation (TT-01): accounts, the full database with its security rules and deal commands, automated checks, the dashboard, and **Create a deal**. Each other member now owns one feature (TT-02 to TT-08). Every task has a step-by-step file in `docs/tasks/`; its GitHub issue holds the same text.

In the app, a dashed **🚧 In progress · TT-0N** box marks where each unfinished feature goes. Replace your box with your feature.

**Status key:** ⏳ To do · 🔨 In progress · 👀 In review (PR open) · ✅ Done (merged, CI green, AI review approved)

## Progress

| Task                         | Owner                     | What you build                                        | Can start                          | Status                                    |
| ---------------------------- | ------------------------- | ----------------------------------------------------- | ---------------------------------- | ----------------------------------------- |
| [TT-01](tasks/TT-01.md) · #1 | `@Joelorbit` (lead)       | Foundation, shared database, coordination, release    | —                                  | ✅ Code done · ⏳ owner setup and release |
| [TT-02](tasks/TT-02.md) · #2 | `@BeteLhem401` (BeteLhem) | User flows, wireframes, UI review, CSS clean-up       | Now                                | ⏳                                        |
| [TT-03](tasks/TT-03.md) · #3 | `@ermi-mu` (Ermias)       | Profile page, password reset, session tests           | Now                                | ⏳                                        |
| [TT-04](tasks/TT-04.md) · #4 | `@FrehiwetZ` (Frehiwet)   | Deal timeline, evidence list, simulated ledger        | Now                                | ⏳                                        |
| [TT-05](tasks/TT-05.md) · #5 | `@lA12-coder` (Lidet)     | Invitation review, accept/decline, new link, revoke   | Now                                | ⏳                                        |
| [TT-06](tasks/TT-06.md) · #6 | `@Surafel13` (Surafel)    | Payment reference, private file upload, seller review | Now (browser test after TT-05)     | ⏳                                        |
| [TT-07](tasks/TT-07.md)      | robarikita                | Terms changes, delivery proof, buyer confirmation     | Now (delivery part after TT-06)    | ⏳                                        |
| [TT-08](tasks/TT-08.md)      | Itspomy                   | Disputes, admin queue, admin resolution               | Now (dispute evidence after TT-06) | ⏳                                        |

If the team has fewer than eight people, the lead reassigns TT-07 and TT-08. Update the Status column (and the README's **Progress** table) when a task changes state.

## First-time setup (everyone, about 15 minutes)

1. Accept the GitHub repository invitation (check your email or [github.com/notifications](https://github.com/notifications)).
2. Install [Node.js](https://nodejs.org/) 20.9 or newer (the current LTS is fine), [Git](https://git-scm.com/), and a code editor such as VS Code.
3. Download the project and install its packages:

   ```bash
   git clone https://github.com/Joelorbit/TrustTrade.git
   cd TrustTrade
   npm ci
   ```

4. Copy `.env.example` to a new file named `.env.local` and fill in the two Supabase values the lead posts in the team chat. Never commit `.env.local`; Git already ignores it.
5. Run `npm run dev`, open `http://localhost:3000`, and sign up. Make a second account in a private/incognito window so you can test as both buyer and seller. Use test data only, never real payment details.

## How to do your task

1. Get the latest code: `git checkout main` then `git pull`.
2. Switch to your branch. The lead already made it, with a draft pull request linked to your issue (#13 to #19): `git switch feat/tt-0N-short-name` (the name is in your task file).
3. Follow your task file step by step. Commit after each step that works:

   ```bash
   git add -A
   git commit -m "feat: add the invitation accept form (#5)"
   ```

4. Before you push, run all checks. Use `npm run format` to fix formatting.

   ```bash
   npm run lint && npm run typecheck && npm test && npm run build
   ```

5. Push with `git push`. Your commits appear in your draft pull request and the checks run. When your task's "Done when" boxes are ticked and the checks are green, add screenshots for screen changes and click **Ready for review**, then **Enable auto-merge** (merge commit). The PR merges by itself once the checks and the AI review pass.
6. Wait for the green checks. The AI review comments on the exact lines it wants changed; fix them, commit, and push again on the same branch. Every push is reviewed again.
7. If `main` changed while you worked, update your branch with `git pull origin main`, fix any conflicts, and push.

Stuck for more than 30 minutes? Ask in the team chat or comment on your issue, with the error message and what you tried.

## Team rules

- Change only the files your task names, plus small changes they need. Ask the lead before changing anyone else's area, the database migrations, or `.github/`.
- Commit your own work from your own GitHub account, so your contribution shows under **Insights → Contributors**.
- Never commit passwords, keys, `.env.local`, or real people's data.
- Keep the "simulated / no real money" wording on every payment screen.
- Every change that saves data goes through a server action that checks the user (`requireUser` or `requireAdmin`) and calls one database function. Hiding a button is not security.
- Remove your 🚧 box when your feature replaces it.

## Review and merge

1. Each PR links its issue and lists how it was checked, with screenshots for UI changes.
2. GitHub Actions runs lint, typecheck, unit tests, the production build, and the database integration tests. Reviewdog comments on lint findings in changed lines; fix or explain them.
3. The `ai-review` check reviews every push with Google Gemini. It approves the PR, or requests changes and fails when it finds a blocking problem. The lead merges an approved PR; the lead's own PRs merge by themselves once approved. The review rules are in `.github/code-review.md`. Ask the lead in the PR when you disagree with a finding.
4. After a merge, the lead marks the task ✅ here and in the README, and closes the issue.
