# M1: one ticket to production. Bookly software factory

**Team:** Deni Dinescu (dinescud) · Stef Vanessa (stefvanessa) · **Video (≤10 min):** <link, open to anyone with the link> ·
**Repo:** https://github.com/dinescud/SSDLC_Project · **Live:** https://bookly-hxu2.onrender.com

## 1. Choices
- **Who does what:** **Deni Dinescu**: harness, CI, agents and one-time setup. **Stef Vanessa**: product owner (ticket and wishes), deploy approver, video and harness demos, human log.
- **Size:** Complex track, a new product. **Bookly**: room booking with accounts, roles (member/admin), personal data and Stripe in test mode.
- **Factory:** GitHub (Issues, Actions, rulesets, environments) · agents run with Claude Code CLI `2.1.327`, headless in Actions:
  planner, dispatcher (rules only), implementer, reviewer (fresh context, read-only), watch. Model `claude-sonnet-5-5` for all. Production on Render.
- **Spend per month:** $0 extra. Agents use the team's existing Claude subscription (`claude setup-token`); GitHub (public repo) and Render (free plan) are free.
  Usage budget `MONTHLY_BUDGET_USD=20` (API-equivalent); the plan's usage limits are the hard ceiling. The M1 dry run used $0.09.

## 2. Harness (how, and the minute in the video)
| Item | How it is done | Min |
|---|---|---|
| Least privilege | The coding agent holds **no GitHub token**: checkout without credentials, tool allowlist without `gh`/`curl`/`git push`. Its patch is pushed from a separate job by a GitHub App (contents, issues, PRs only; no workflows, secrets or statuses permission; 1 h tokens). Default `GITHUB_TOKEN` read-only. | __ |
| Protected branch | Ruleset on `main`: PR required, required checks `ci` + `agent-review`, squash only, no force-push or delete, **no bypass**. A direct `git push origin main` is rejected. | __ |
| Human gate | `production` environment with a named required reviewer; Render auto-deploy off; the deploy hook is an environment secret. The approver's name is written to the audit log. | __ |
| Pinned dependencies | Exact versions + `package-lock.json` with integrity hashes, `npm ci`; every GitHub Action pinned to a commit SHA; CLI and gitleaks pinned (checksum-verified). `check:pins` fails CI on any range. | __ |
| Secrets handling | gitleaks scans the full git history in CI (custom rules for Anthropic, Stripe, Render hook); secrets only in GitHub Secrets; the agent cannot run `env` or read `.env`/`*.pem`; the tool log redacts tokens. | __ |
| Audit log | Every agent run appends who/what/when/ticket/PR/cost to the `audit-log` branch, SHA-256 hash-chained (`audit-query --verify`), plus a log of every tool call. Deploy approvals are logged with the approver's name. | __ |
| Cost cap (M2) | Before each run the monthly ledger is checked against `MONTHLY_BUDGET_USD`; each run gets `--max-budget-usd`; the subscription's usage limits are the hard stop. | __ |
| Kill switch (M2) | `scripts/kill-switch.sh` sets `FACTORY_ENABLED=false` and cancels every agent run: **stopped everything in __ s**. | __ |

## 3. One ticket, end to end
Ticket **#3** "Public room catalogue: GET /rooms" (5 acceptance criteria, opened by Stef, 30 Nov 11:26 UTC) → dispatcher →
implementer agent opened PR **#4** → `ci` green → reviewer agent (fresh context) **requested changes** → the implementer
revised the PR by itself → reviewer approved → auto-merge → **Stef Vanessa approved the deploy at 11:32 UTC** → live at
https://bookly-hxu2.onrender.com/rooms. Agent cost $0.35 (API-equivalent; nothing billed). **Nobody wrote or edited code in that PR.**

**Human intervention:** after the merge, a harness bug in the deploy's smoke test (it gave up on its first timeout while
Render restarted) marked the deploy as failed, and the watch workflow opened incident #5. Deni and Claude fixed the
harness in PR #2; no code in PR #4 was touched. PR #2 itself was blocked by a second harness bug (the reviewer agent
rejected every harness change, even from people), so Deni briefly disabled the branch ruleset to merge it, then re-enabled it.

## 4. Human actions (decision: D1 deploy · D2 spend above cap · D3 destructive data change · setup · backlog)
- **setup (Deni):** created `main` and set it as default; created the GitHub App, the Claude subscription token and the Render
  service; ran `bootstrap-github.sh`; set secrets and variables; added Stef as collaborator and deploy approver; merged harness
  PRs #1 and #2 (for #2, ruleset briefly disabled to merge the reviewer fix).
- **D1:** Deni approved the dry-run deploy of PR #1 (29 Nov, 16:40 UTC). Stef approved the deploy of the M1 ticket
  (PR #4, 30 Nov, 11:32 UTC) and the re-deploy after the harness fix (__:__ UTC).
- **backlog:** Stef opened ticket #3 as product owner (30 Nov, 11:26 UTC).
- **kill switch:** Deni ran the drill (stopped in __ s) and resumed the factory; Stef narrated.
- **other:** Deni closed incident #5 (a false alarm caused by the harness bug).
- **D2, D3:** none.
