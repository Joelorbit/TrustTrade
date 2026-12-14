# Team guide: how to do your task

The app is built. Each member has **one small task with 2 steps**. This page explains, from the very beginning, how to do it and hand it in.

## Who does what

| Task                    | Who                       | Your 2 steps                                          | Your branch                   | Your pull request                                      | Status |
| ----------------------- | ------------------------- | ----------------------------------------------------- | ----------------------------- | ------------------------------------------------------ | ------ |
| [TT-02](tasks/TT-02.md) | `@BeteLhem401` (BeteLhem) | Flow diagrams and a UI review (browser only, no code) | `feat/tt-02-ui-review`        | [#13](https://github.com/Joelorbit/TrustTrade/pull/13) | ⏳     |
| [TT-03](tasks/TT-03.md) | `@ermi-mu` (Ermias)       | Profile and password links, session tests             | `feat/tt-03-profile-password` | [#14](https://github.com/Joelorbit/TrustTrade/pull/14) | ⏳     |
| [TT-04](tasks/TT-04.md) | `@FrehiwetZ` (Frehiwet)   | Timeline date format, presentation tests              | `feat/tt-04-deal-history`     | [#15](https://github.com/Joelorbit/TrustTrade/pull/15) | ⏳     |
| [TT-05](tasks/TT-05.md) | `@lA12-coder` (Lidet)     | Invitation expiry date, invite tests                  | `feat/tt-05-invitations`      | [#16](https://github.com/Joelorbit/TrustTrade/pull/16) | ⏳     |
| [TT-06](tasks/TT-06.md) | `@Surafel13` (Surafel)    | File size check on the evidence form                  | `feat/tt-06-payment-evidence` | [#17](https://github.com/Joelorbit/TrustTrade/pull/17) | ⏳     |
| [TT-07](tasks/TT-07.md) | `@robarikita`             | Terms history, deadline countdown                     | `feat/tt-07-delivery-terms`   | [#18](https://github.com/Joelorbit/TrustTrade/pull/18) | ⏳     |
| [TT-08](tasks/TT-08.md) | `@Itspomy`                | Dispute history on the deal page                      | `feat/tt-08-disputes`         | [#19](https://github.com/Joelorbit/TrustTrade/pull/19) | ⏳     |

⏳ To do · 👀 Ready for review · ✅ Done (merged)

Your task is also your GitHub issue: open [**Issues**](https://github.com/Joelorbit/TrustTrade/issues) and click the one assigned to you. It has the same text as your task file, with copy-paste code.

Every task changes **only its own files**, so nobody's work can clash with anybody else's. Everyone can start today; no task waits for another.

## The whole flow in one picture

```mermaid
flowchart LR
    A["1 · Open your issue"] --> B["2 · Switch to your branch"]
    B --> C["3 · Do the 2 steps"]
    C --> D["4 · Push"]
    D --> E{"5 · AI review<br/>(3 to 5 min)"}
    E -- "🔴 asks for a fix" --> C
    E -- "✅ approved" --> F["6 · Click Ready for review"]
    F --> G["7 · The lead merges it"]
```

You do steps 1 to 6. The lead does step 7. That's all.

## Words you will see

| Word                  | Meaning                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| **Branch**            | Your own copy of the code to work in. Yours already exists (see the table).                       |
| **Commit**            | A saved snapshot of your changes, with a short message.                                           |
| **Push**              | Send your commits from your computer to GitHub.                                                   |
| **Pull request (PR)** | The GitHub page where your work is checked and then merged. Yours is already open as a **draft**. |
| **Checks**            | Automatic tests GitHub runs on every push. Green ✓ means pass; red ✗ means something to fix.      |
| **AI review**         | An automatic reviewer that reads every push and comments on your pull request.                    |
| **Ready for review**  | The button that tells the lead "I'm done, please merge".                                          |
| **Merge**             | The lead copies your branch into `main`, the real app. Only the lead can merge.                   |

## One-time setup

**TT-02 (BeteLhem): skip this section.** Your task is done in the browser only.

Everyone else, about 15 minutes:

1. **Accept the invitation** to the repository: check your email, or open [github.com/notifications](https://github.com/notifications).
2. **Install** [Node.js](https://nodejs.org/) (the LTS version), [Git](https://git-scm.com/downloads), and [VS Code](https://code.visualstudio.com/).
3. **Tell Git who you are.** Use the email of your GitHub account, so your work counts as yours:

   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "you@example.com"
   git config --global pull.rebase false
   ```

4. **Download the project.** In a terminal, in the folder where you keep projects:

   ```bash
   git clone https://github.com/Joelorbit/TrustTrade.git
   cd TrustTrade
   npm ci
   ```

5. **Connect it to the database.** Copy the file `.env.example` to a new file named `.env.local`, and paste in the two values the lead posts in the team chat. Never share or commit `.env.local`.
6. **Run it:**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` and sign up. To act as both buyer and seller, make a second account in a private browser window. Made-up emails are fine; no email is sent. Press `Ctrl+C` in the terminal to stop the app.

## Doing your task

Open your task file (or your issue) and follow it from the top. Each one has the same four parts:

1. **Before you start:** copy-paste commands that put you on your branch.
2. **Step 1 and Step 2:** what to change, with the code to paste.
3. **Check your work:** four commands that must pass, and what to look at in the app.
4. **Hand it in:** three commands to push, then the **Ready for review** button.

### Reading the AI review

After each push, open your pull request and wait 3 to 5 minutes.

- At the top, a **📝 Walkthrough** comment summarises your change and ticks off your task's requirements.
- On the **Files changed** tab, the reviewer comments on exact lines:
  - 🔴 **Blocker**: you must fix it before the lead can merge;
  - 🟡 **Suggestion** and ⚪ **Nit**: optional.
- Many comments have a **Commit suggestion** button that makes the fix for you. If you use it, run `git pull` on your computer before you change anything else.
- Don't understand a comment? Reply to it with `/ask` and your question, for example `/ask what should I change here?`

### Handing in

When every check at the bottom of your pull request is green ✓ and there are no 🔴 blockers, click **Ready for review**. You're done. The lead reads it, merges it, and your issue closes by itself.

## If something goes wrong

| What you see                                             | What to do                                                                                                                                                                                                                                                |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git push` says **rejected** or **fetch first**          | Run `git pull`, then `git push` again.                                                                                                                                                                                                                    |
| `git push` asks for a password                           | On Windows, a browser window opens: sign in to GitHub. On Mac or Linux, paste a token instead of your password: GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token**, tick `repo`. |
| `git pull` opens a text editor                           | Save and close it. In the terminal editor (Vim), type `:wq` and press Enter.                                                                                                                                                                              |
| Git says **CONFLICT**                                    | Stop and comment on your issue; the lead will help.                                                                                                                                                                                                       |
| `git switch` says the branch doesn't exist               | Run `git fetch`, then `git switch` again.                                                                                                                                                                                                                 |
| `npm run lint` fails                                     | Run `npm run format`, then `npm run lint` again. If it still fails, read the file and line it names.                                                                                                                                                      |
| `npm` or `node` is "not found"                           | Install Node.js, then close and reopen the terminal.                                                                                                                                                                                                      |
| The app can't connect, or sign-in fails on your computer | Check `.env.local`: the two values from the lead, with no spaces or quotes around them.                                                                                                                                                                   |
| A check on the pull request has a red ✗                  | Click **Details** next to it and read the error. Fix it, then commit and push again.                                                                                                                                                                      |

Stuck for more than 30 minutes? Comment on your issue with what you ran and the exact error. The lead gets a notification.

## Team rules

- Change only the files your task names.
- Commit from your own GitHub account, so your work shows under **Insights → Contributors**.
- Never commit passwords, keys, `.env.local`, or real people's data.
- Keep the "simulated / no real money" wording on every payment screen.

## For the lead

When someone clicks **Ready for review**, GitHub notifies `@Joelorbit`. All open pull requests are on the [pull requests page](https://github.com/Joelorbit/TrustTrade/pulls).

1. Open the pull request. Check that every check is green ✓ and the AI review says **✅ Approved**. Look at the screenshots, or try it.
2. To ask for a change, write a comment. The member pushes again, and the AI reviews again.
3. To merge: at the bottom, tick **Merge without waiting for requirements to be met (bypass rules)**, click **Merge pull request**, then **Confirm merge**, then **Delete branch**. Only the lead sees the tick box.
4. The issue closes by itself. Change that task's Status to ✅ in this table and in the README.

The lead's own changes work the same way: push a branch, open a pull request, wait for the AI review, and merge it the same way.
