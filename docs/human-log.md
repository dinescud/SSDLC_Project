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
| 2026-11-29 ~16:38 | dinescud | Merged dry-run PR #1 (human-log update) after `ci` and `agent-review` were green | setup | |
| 2026-11-29 16:40 | dinescud | Approved the production deploy of `a57695b` (dry run of the human gate) | D1 | |
| 2026-11-29 | dinescud | Asked Claude to skip deploys for docs-only merges, and merged that PR | setup | |
| | dinescud | Added Stef Vanessa (`stefvanessa`) as a collaborator and re-ran the bootstrap script so she is a named deploy approver | setup | |
| | dinescud | Ran the kill switch drill (`scripts/kill-switch.sh`) and resumed the factory, narrated by Stef | kill | |
| 2026-11-30 11:26 | stefvanessa | Opened the M1 first ticket #3 "Public room catalogue: GET /rooms" | backlog | #3 |
| 2026-11-30 11:32 | stefvanessa | Approved the production deploy of the M1 ticket (PR #4, commit `984eaf8`) | D1 | #3 |
| 2026-11-30 | dinescud | Reported that the Deploy run failed after the merge. Claude found a bug in the harness (the smoke test exited on its first `curl` timeout, because GitHub runs steps with `bash -e`) and fixed it in a harness PR. No code in PR #4 was touched. | setup (intervention) | #3 |
| | dinescud | Temporarily set the `protect-main` ruleset to Disabled to merge harness PR #2 (the reviewer agent on `main` rejected every harness change, even from people; PR #2 fixes that), then set it back to Active | setup (override) | |
| | dinescud | Closed incident #5 (opened by the watch workflow for that false failure) as not planned | other | #5 |
| | stefvanessa | Approved the re-deploy of `main` after the harness fix | D1 | #3 |
