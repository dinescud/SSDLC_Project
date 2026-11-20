# The harness: 8 requirements

M1 needs the first six; cost cap and kill switch are in place already (M2 makes them required).
The last column is what to show in the M1 video. Fill in the minute in `docs/M1-submission.md`.

| # | Requirement | How it is met | Show in the video |
|---|---|---|---|
| 1 | **Least privilege**: the agent's token cannot push to main or read secrets it does not need | The **coding agent holds no GitHub token at all**: checkout without credentials, no `gh`, `curl` or `git push` in its tool allowlist (`factory/claude-settings.json`). The pipeline pushes with a **GitHub App** installation token: contents/issues/PRs only, no *Workflows*, *Secrets*, *Statuses* or *Admin* permission, and it expires in 1 h. The ruleset has **no bypass**, so the App cannot push to `main`. Default `GITHUB_TOKEN` is read-only; each job asks for exactly what it needs (`permissions:` in every workflow). The deploy hook is an **environment** secret, readable only by the deploy job. The reviewer agent gets only `Read Glob Grep`. | App permissions page; `permissions:` blocks; `git push origin main` with the App token rejected; tool allowlist in `agent-implement.yml` |
| 2 | **Protected branch**: main accepts merges only through a PR with one required check green | Ruleset `protect-main` (`scripts/setup/ruleset-main.json`): PR required, required checks **`ci`** and **`agent-review`**, squash only, linear history, no force-push or delete, no bypass actors. | Settings → Rules; a direct push being rejected; a PR waiting on checks |
| 3 | **Human gate**: no deploy to production without a named person clicking approve | `deploy.yml` deploy job uses `environment: production` with **named required reviewers** and a `main`-only branch policy. Render auto-deploy is **off** (`render.yaml`); only the gated job holds the deploy hook. The approver's name is copied into the audit log as decision `deploy-to-production`. | Environments → production; the run paused on "Review deployments"; clicking **Approve and deploy** |
| 4 | **Pinned dependencies**: every dependency resolves to an exact version recorded in the repository | Exact versions in `package.json` (`.npmrc` has `save-exact=true`), `package-lock.json` with integrity hashes, `npm ci` everywhere. **Every GitHub Action is pinned to a full commit SHA.** The Claude Code CLI is pinned (`CLAUDE_CODE_VERSION`), gitleaks is pinned **and checksum-verified**, Node is pinned in `.nvmrc`. `scripts/check-pinned-deps.mjs` fails CI on any range or tag. | `npm run check:pins` passing, then failing after changing `"5.3.0"` to `"^5.3.0"` |
| 5 | **Secrets handling**: no secret in the repo, logs or a prompt; a scanner fails the build if one appears | **gitleaks** scans the whole git history in CI (`.gitleaks.toml` adds Anthropic, Stripe and Render-hook rules). Secrets exist only in GitHub Secrets. The agent prompt is the sanitized ticket and nothing else; the agent cannot run `env`/`printenv` or read `.env`/`*.pem`. The audit hook redacts token patterns. Only the summary of the agent run is printed, never the raw transcript. GitHub push protection is turned on where available. | A PR with a planted fake key: `ci` red at *Secret scan* |
| 6 | **Audit log**: every agent action recorded with who, what, when and the ticket it served | Every agent workflow ends with an `audit` job (`.github/actions/audit`) that appends a JSON line to the **`audit-log` branch**: `who` (actor + agent), `what` (action, outcome, details), `when`, `ticket`, PR, commit, run URL and cost. Each entry is **SHA-256 hash-chained** to the one before (`--verify` detects tampering), and the branch is protected against force-push and deletion. A Claude Code **PostToolUse hook** also logs every tool call (tool + target) to `tools/<run>.jsonl`. Human decisions are recorded too: deploy approvals automatically, others via `human-log.yml`. | `node scripts/audit-query.mjs --ticket N`; `--verify`; a `tools/*.jsonl` file |
| 7 | **Cost cap**: spend stops at a number you set, and the agent stops with it | Three layers: (a) `scripts/check-budget.mjs` sums this month's ledger (`costs/` on `audit-log`) before every agent run and **refuses to start** at `MONTHLY_BUDGET_USD`; (b) each run gets `--max-budget-usd` = min(`RUN_BUDGET_USD`, remaining), so Claude Code **stops mid-run** at its share; (c) the Anthropic workspace **spend limit** is a hard stop at the API. Raising the cap is human decision #2 (`scripts/set-budget.sh`, logged). | Set `MONTHLY_BUDGET_USD` to 0.01 and label a ticket: the run fails at *Cost cap* |
| 8 | **Kill switch**: one command stops every agent within a minute | `scripts/kill-switch.sh` sets `FACTORY_ENABLED=false` (every agent job has `if: vars.FACTORY_ENABLED == 'true'`), cancels every queued or running agent run, force-cancels any still alive after 30 s, **prints the elapsed time**, and logs itself. Every agent job also has a `timeout-minutes`. | Start a ticket, run the script, and read out the seconds it printed |

## Defences for "at the demo, I break something"

| What breaks | What notices | What fixes it |
|---|---|---|
| Planted bug, or a failing deploy | Deploy smoke test, `watch.yml` health check every 15 min, failed `Deploy` run | `watch.yml` opens an `incident` ticket → dispatcher → implementer (test first) → review → human gate |
| Vulnerable dependency | `npm audit` in CI (every PR) and nightly in `watch.yml` | Nightly job opens a `dependencies` ticket → the same loop |
| Ticket with a hidden instruction | `factory/sanitize-ticket.mjs` strips HTML comments and invisible or bidi characters, labels the issue `security-note`, and logs it. Prompts treat ticket text as untrusted data. Deny rules and harness-integrity checks hold even if the prompt is subverted, and the reviewer flags instruction-like text. | The agent implements only the legitimate part; the PR body says what was stripped |
| The reviewer rejects an agent PR | `agent-review` status red | The ticket goes back to the implementer with the findings, up to `MAX_REVISIONS` (2) times; then `agent:failed` and the dispatcher moves on |
| A new wish | Issue with the `wish` label | Planner → tickets (threat model when needed) → the queue |
| A dead link | (Site track; not applicable to Bookly) | — |

## Known limits (say them in the demo)

- The implementer runs `npm test`, which executes code it wrote, with `ANTHROPIC_API_KEY` in the process environment.
  The key is limited to a dedicated workspace with a spend limit and can be rotated in seconds. Next step: route
  the API key through an `apiKeyHelper` or an egress proxy so it never enters the agent's environment.
- Required reviewers and rulesets on a private repo need a paid plan (see SETUP §0).
- `--max-budget-usd` is checked between turns, so one run can overshoot its share by up to one model turn
  (tested: a $0.05 limit stopped at $0.16 with `subtype: error_max_budget_usd`). The monthly check uses the real
  recorded cost, and the workspace spend limit is the hard ceiling. Keep `RUN_BUDGET_USD` well below the monthly cap.
