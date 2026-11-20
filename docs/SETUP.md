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

## 3. Anthropic API key (cost cap backstop)

console.anthropic.com → **Workspaces → Create workspace** `factory`, then:
- **Limits → set a monthly spend limit** for the workspace, equal to `MONTHLY_BUDGET_USD` (default $20). This is
  the hard backstop: even if every other check failed, the API stops at this number.
- **API keys → Create key** *in that workspace*. Use it only for the factory.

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
gh secret set ANTHROPIC_API_KEY                                   # paste the key at the prompt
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

## Where each setting lives (for the video)

| Setting | Where |
|---|---|
| Ruleset `protect-main` | Repo → Settings → Rules → Rulesets |
| Human gate | Repo → Settings → Environments → production |
| Read-only token | Repo → Settings → Actions → General → Workflow permissions |
| App permissions | Settings → Developer settings → GitHub Apps → bookly-factory-bot → Permissions |
| Variables / secrets | Repo → Settings → Secrets and variables → Actions |
| Spend limit | Anthropic Console → Workspaces → factory → Limits |
