# Human log

Every action a person took on the factory, and which of the three decisions it was.
The authoritative copy is the audit log (`node scripts/audit-query.mjs --humans`): deploy approvals
are recorded there automatically, and `gh workflow run human-log.yml` records the rest. This file
is the readable summary for the M1 page and the demo. Only people edit it.

Decisions: **D1** deploy to production · **D2** spend above the cap · **D3** destructive change to data ·
**setup** one-time harness setup (not a run-time decision) · **kill** kill switch or resume ·
**backlog** product-owner input (a wish or a ticket)

| When (UTC) | Who | What | Decision | Ticket |
|---|---|---|---|---|
| 2026-11-27 | dinescud | Approved Claude pushing the setup commits to `main` (repo was empty, before the branch rules existed) | setup | |
| 2026-11-27 | dinescud | Switched the default branch to `main` | setup | |
| 2026-11-29 | dinescud | Approved Claude pushing the subscription-token change to `main` (before the branch rules existed) | setup | |
| 2026-11-29 | dinescud | Installed the GitHub CLI and logged in | setup | |
| 2026-11-29 | dinescud | Created the GitHub App `bookly-factory-bot` (App ID 5979791) with contents, issues and PR permissions only, installed on this repo only | setup | |
| 2026-11-29 | dinescud | Created a Claude subscription token (`claude setup-token`) and stored it as the `CLAUDE_CODE_OAUTH_TOKEN` secret | setup | |
| 2026-11-29 | dinescud | Created the Render service `bookly` from `render.yaml` (auto-deploy off) | setup | |
| 2026-11-29 | dinescud | Ran `scripts/setup/bootstrap-github.sh dinescud` (branch rules, `production` environment, labels, variables, `audit-log` branch) | setup | |
| 2026-11-29 | dinescud | Set the bot secrets, the `RENDER_DEPLOY_HOOK_URL` environment secret and `PRODUCTION_URL` | setup | |
| | | Merged the dry-run harness PR (human-log update) | setup | |
| | | Opened the M1 first ticket "Public room catalogue" | backlog | |
| | | Approved the production deploy | D1 | |
