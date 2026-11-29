# M1 submission page (draft, one A4 page; export to PDF)

**Team:** <names> · **Video:** <link, open to anyone with the link> · **Repo:** <link>

## Choices
- **Team and roles:** <name>: harness and CI · <name>: agents and prompts · <name>: product owner, wishes and review of the human log
- **Size:** Complex, a new product: **Bookly**, room booking with accounts, roles, personal data and Stripe test mode.
- **Factory:** GitHub (Actions, Issues, rulesets, environments) · Claude Code CLI `2.1.327`, run headless in Actions ·
  models: `claude-sonnet-5-5` for the implementer, reviewer and planner · production on Render (free plan).
- **Planned spend:** $0 extra. Agents run on the team's existing Claude subscription (`claude setup-token`); GitHub Actions (public repo) and Render (free plan) cost nothing. Usage budget `MONTHLY_BUDGET_USD=20` (API-equivalent), plus the plan's usage limits as the hard ceiling.

## Harness (minute in the video)
| Item | How | Min |
|---|---|---|
| Least privilege | Coding agent has no GitHub token and no network tools; pushes go through a GitHub App token (no workflows, secrets or statuses permission); read-only `GITHUB_TOKEN` | |
| Protected branch | Ruleset: PR required, checks `ci` + `agent-review`, no bypass | |
| Human gate | `production` environment with named required reviewers; Render auto-deploy off | |
| Pinned dependencies | Exact npm versions + lockfile, Actions pinned to SHAs, `check:pins` in CI | |
| Secrets handling | gitleaks in CI over the full history; secrets only in GitHub Secrets | |
| Audit log | Hash-chained JSONL on `audit-log`; who, what, when, ticket, cost; per-tool hook log | |
| Cost cap | Monthly ledger check + `--max-budget-usd` per run + the subscription's usage limits | |
| Kill switch | `scripts/kill-switch.sh`: stopped everything in __ s | |

## One ticket end to end
Ticket #__ "Public room catalogue" → PR #__ by the implementer → `ci` green → reviewer agent approved (fresh context) →
auto-merge → <name> approved the deploy at __:__ → live at <url>/rooms. Cost $__. No one wrote or edited code in the PR.
<If anyone stepped in: where and why.>

## Human actions
<copy from docs/human-log.md: each action and its decision (D1 / D2 / D3 / setup / backlog)>
