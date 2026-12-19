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
| 2026-11-29 16:38 | dinescud | Merged dry-run PR #1 (human-log update) after `ci` and `agent-review` were green | setup | |
| 2026-11-29 16:40 | dinescud | Approved the production deploy of `a57695b` (dry run of the human gate) | D1 | |
| 2026-11-29 | dinescud | Added Stef Vanessa (`stefvanessa`) as a collaborator and re-ran the bootstrap script so she is a named deploy approver | setup | |
| 2026-11-30 11:26 | stefvanessa | Opened the M1 first ticket #3 "Public room catalogue: GET /rooms" | backlog | #3 |
| 2026-11-30 11:32 | stefvanessa | Approved the production deploy of the M1 ticket (PR #4, commit `984eaf8`) | D1 | #3 |
| 2026-11-30 | dinescud | Reported that the Deploy run failed after the merge. Claude found a bug in the harness (the smoke test exited on its first `curl` timeout, because GitHub runs steps with `bash -e`) and fixed it in harness PR #2. No code in PR #4 was touched. | setup (intervention) | #3 |
| 2026-11-29 | dinescud | Asked Claude to skip deploys for docs-only merges (part of harness PR #2) | setup | |
| 2026-11-30 17:29 | dinescud | Temporarily disabled the `protect-main` ruleset to merge harness PR #2 (the reviewer agent rejected every harness change, even from people; PR #2 fixed that), then re-enabled it | setup (override) | |
| 2026-12-01 10:28 | stefvanessa | Approved the re-deploy of `main` after the harness fix | D1 | #3 |
| 2026-12-01 | dinescud, stefvanessa | Submitted M1 (video and one-page PDF) | other | |
| 2026-12-01 21:58 | dinescud | Ran the Watch workflow by hand; its nightly `npm audit` check opened #6 (critical `cross-spawn`). The implementer agent could not fix it (it was not allowed to run `npm audit`/`npm view`). | other | #6 |
| 2026-12-18 | (none) | The factory ran on its own: Watch opened #7 (production 502, a Render free-plan restart) and the implementer opened PR #8. PR #8 got stuck: GitHub had started blocking the reviewer's `pull_request_target` trigger, and a GitHub outage failed CI and two audit jobs. | (no human action) | #7 |
| 2026-12-19 | dinescud | Asked Claude to unblock the factory and prepare the product phase (harness PR #9: reviewer trigger, npm permissions for the implementer, smoke check of `/health` and `/rooms`, audit retry, test database, conventions) | setup | #6, #7 |
| 2026-12-19 ~11:00 | dinescud | Temporarily disabled the `protect-main` ruleset to merge harness PR #9 (it contains the reviewer fix, so nothing could review it), then re-enabled it after the merge | setup (override) | |
| 2026-12-19 11:01 | (none) | **Side effect of that override:** PR #8 (the agent's keep-alive change for #7) had auto-merge on, so it merged itself without a review while the ruleset was off. It went to production with the next approved deploy. Lesson: overrides now use the ruleset's bypass list instead of disabling it (`docs/SETUP.md`). | (no human action) | #7 |
| 2026-12-19 11:12 | stefvanessa | Merged harness PR #9 during the override | setup | |
| 2026-12-19 11:31 | stefvanessa | Re-queued #6 (`agent:failed` -> `queued`) and closed false-alarm incident #5 as not planned | other | #6, #5 |
| 2026-12-19 11:31-11:33 | (none) | The factory fixed #6 by itself: implementer PR #10 (exact `overrides` pin of `cross-spawn` 7.1.2), CI green, reviewer agent approved, auto-merge | (no human action) | #6 |
| 2026-12-19 11:37 | stefvanessa | Approved the production deploy of the #6 fix ("Deploy the cross-spawn fix (#6)"); the smoke check passed for `/health` and `/rooms` | D1 | #6 |
| | dinescud | Unticked "Allow administrators to bypass configured protection rules" on the `production` environment | setup | |
| | dinescud | Kill switch drill (`scripts/kill-switch.sh`), stopped in __ s, then resumed | kill | |
| | dinescud | Cost cap demo: set `MONTHLY_BUDGET_USD` to 0.01, an agent run refused to start, set it back to 20 | D2 (demo) | |
