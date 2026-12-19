# One-time setup

About 30 minutes. Each step names the harness item it serves. Record every step in
`docs/human-log.md` as decision `setup`. These are not one of the three run-time decisions.

## 0. Prerequisites

- `gh` (GitHub CLI) logged in as a repository **admin**: `gh auth login`
- Node.js 22 (`nvm use` reads `.nvmrc`)
- **Repository visibility.** Rulesets and environment required reviewers work on **public** repos on
  every plan. On a **private** repo they need a paid plan (GitHub Pro is free with the Student
  Developer Pack, for repos you own). The simplest option is to keep the repo public: there are no
  secrets in it, and gitleaks makes sure of that.

## 1. Create `main` from this branch

The repository starts empty. Make this setup the first commit of `main`, before the ruleset makes
direct pushes impossible:

```bash
git fetch origin claude/project-setup-environment-pvle4o
git push origin FETCH_HEAD:refs/heads/main
gh repo edit --default-branch main
```

## 2. The factory bot GitHub App (least privilege)

Agents never use a personal token. The pipeline acts as a GitHub App whose installation tokens
expire after an hour and can do only this:

GitHub → Settings → Developer settings → GitHub Apps → **New GitHub App**

| Field | Value |
|---|---|
| Name | `bookly-factory-bot` (it must be unique on GitHub; add your team name) |
| Homepage URL | the repo URL |
| Webhook | **uncheck Active** |
| Repository permissions | **Contents: Read and write**, **Issues: Read and write**, **Pull requests: Read and write**, Metadata: Read-only (automatic) |
| Everything else | **No access**. In particular *Workflows*, *Administration*, *Secrets*, *Actions*, *Environments*, *Commit statuses*, *Deployments* |
| Where can it be installed | Only on this account |

Then **Generate a private key** (it downloads a `.pem` file), and **Install App**, choosing
*Only select repositories* and this repo.

What this buys you:
- it **cannot push to `main`**: the ruleset has no bypass actors;
- it **cannot edit workflows** (no *Workflows* permission), so an agent cannot weaken CI;
- it **cannot set the `agent-review` status** (no *Commit statuses* permission), so an agent cannot approve itself;
- it **cannot read secrets** or approve deployments.

## 3. Claude credentials: use your subscription, $0 extra

**Option A (recommended): your Claude Pro or Max subscription.** On your computer, with Claude Code installed
(`npm install -g @anthropic-ai/claude-code`), run:

```bash
claude setup-token
```

It opens a browser to log in, then prints a long-lived token (`sk-ant-oat...`). It goes into the
`CLAUDE_CODE_OAUTH_TOKEN` secret in step 6. Nothing is billed per use: agent runs count against your
plan's usage limits, the same as using Claude Code yourself.
- The plan's usage limits are the hard ceiling, in place of a spend limit. If a limit is hit, the agent run fails
  cleanly, the ticket gets `agent:failed`, and the dispatcher retries it later.
- Models: Sonnet works on every plan. Opus for the reviewer needs a plan that includes it
  (`gh variable set REVIEWER_MODEL --body claude-opus-5-5`).
- Treat the token like a password: anyone holding it can use your subscription. To revoke it, log out of that
  session in your claude.ai settings, then create a new one.

**Option B: a pay-per-use API key.** console.anthropic.com → **Workspaces → Create** `factory` → **Limits**:
monthly spend limit = `MONTHLY_BUDGET_USD` → **API keys → Create key** in that workspace. Store it as
`ANTHROPIC_API_KEY`. If both secrets are set, the subscription token is used.

## 4. Render (production)

1. render.com → **New → Blueprint** → connect this repo → it reads `render.yaml` (web service `bookly`, free plan, auto-deploy **off**).
2. Service → **Settings → Deploy Hook** → copy the URL. Anyone holding it can deploy, so it goes only into the
   `production` environment (step 6).
3. Note the service URL (`https://bookly-xxxx.onrender.com`).

## 5. Run the bootstrap script

```bash
scripts/setup/bootstrap-github.sh <your-github-login> [<teammate-login> ...]
```

The logins you pass become the **named required reviewers** of the `production` environment: the
human gate. The script sets:
- squash-only merges, auto-merge, delete merged branches;
- default `GITHUB_TOKEN` **read-only**, and Actions may not approve PRs;
- secret scanning and push protection (where your plan allows it);
- rulesets: `main` (PR required, required checks `ci` and `agent-review`, no force-push or delete, **no bypass**), and `audit-log` (no force-push or delete);
- the `production` environment: required reviewers, `main` only;
- the labels the agents use, and the factory variables (`FACTORY_ENABLED`, `MONTHLY_BUDGET_USD`, `RUN_BUDGET_USD`, models, CLI version);
- the orphan `audit-log` branch.

## 6. Secrets: you type them; they never go in a file

```bash
gh secret set CLAUDE_CODE_OAUTH_TOKEN                             # paste the token from `claude setup-token`
gh secret set FACTORY_APP_ID                                      # the App ID shown on the app page
gh secret set FACTORY_APP_PRIVATE_KEY < ~/Downloads/bookly-factory-bot.*.private-key.pem
gh variable set FACTORY_BOT_LOGIN --body 'bookly-factory-bot[bot]'           # <app-slug>[bot]: only its revision requests are trusted
gh secret set RENDER_DEPLOY_HOOK_URL --env production             # environment secret: only the deploy job can read it
gh variable set PRODUCTION_URL --body https://bookly-xxxx.onrender.com
```

Then delete the downloaded `.pem` file.

## 7. Check that it works

1. **Protected branch.** `git push origin HEAD:main` from any change must be **rejected**.
2. **Secret scanner.** Open a PR from a scratch branch that adds a fake `sk_test_` key to a file (40+ characters): `ci` must go **red** at *Secret scan*. Close the PR and delete the branch.
3. **Kill switch.** `scripts/kill-switch.sh "drill"`, then `scripts/resume-factory.sh "drill over"`.
4. **The first ticket.** Follow "M1 first ticket" in `docs/product/VISION.md`.

## 8. Product phase: database, sessions and Stripe (about 20 minutes, before the first accounts wish)

The agents build accounts, bookings and payments; they need three things only a person can create. Values go
into **Render's Environment tab** (production only), never into GitHub or a file. Tests never use them: CI and the
agent job have their own throwaway PostgreSQL.

1. **Database (Neon, free, does not expire).** neon.tech → sign up with GitHub → **New project** `bookly`, region
   *AWS Europe (Frankfurt)* → **Connection string** (pooled), it ends in `?sslmode=require`.
   Render → `bookly` → **Environment** → add `DATABASE_URL` = that string.
2. **Session secret.** On your computer: `openssl rand -hex 32`. Render → Environment → add `SESSION_SECRET`.
3. **Stripe (test mode only, free).** dashboard.stripe.com → sign up → stay in **Test mode** →
   **Developers → API keys** → *Secret key* (`sk_test_...`). Render → Environment → add `STRIPE_SECRET_KEY`.
   The webhook secret (`whsec_...`) comes later: when the payments ticket is merged, add a webhook endpoint in
   Stripe for the URL the agent's PR names, and put its signing secret in `STRIPE_WEBHOOK_SECRET`.

In Render choose **Save only** (not "save and deploy"): the next approved deploy picks the values up. Record each
step in the human log as `setup`.

## If you ever have to override the branch rules

Normally you never need to: a person's harness PR is reviewed by the reviewer agent like any other, and merges
when `ci` and `agent-review` are green. An override is only for a broken harness that cannot review its own fix.

**Do not set `protect-main` to Disabled.** With no rules at all, every other open PR that has auto-merge switched
on merges itself at once, unreviewed (this happened to PR #8 on 19 Dec). Instead:

1. Settings → Rules → Rulesets → `protect-main` → **Bypass list → Add bypass → Repository admin** → Save.
2. On the PR, tick **"Merge without waiting for requirements to be met (bypass rules)"** → merge.
3. Remove the bypass entry again → Save.

Only your own merge bypasses the rules; auto-merges keep waiting for their checks. Record it in the human log as
`setup (override)`, with the reason.

## Where each setting lives (for the video)

| Setting | Where |
|---|---|
| Ruleset `protect-main` | Repo → Settings → Rules → Rulesets |
| Human gate | Repo → Settings → Environments → production |
| Read-only token | Repo → Settings → Actions → General → Workflow permissions |
| App permissions | Settings → Developer settings → GitHub Apps → bookly-factory-bot → Permissions |
| Variables / secrets | Repo → Settings → Secrets and variables → Actions |
| Production app secrets | Render → bookly → Environment (`DATABASE_URL`, `SESSION_SECRET`, `STRIPE_*`) |
| Usage limit | claude.ai → Settings → Usage (subscription), or Anthropic Console → Limits (API key) |
