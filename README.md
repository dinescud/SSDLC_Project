# Bookly: a software factory

SSDLC · UPT 2026/2027 project. **Track: Complex, a new product.**

Agents write, test, review, deploy (behind a human gate), watch and repair **Bookly**, a small
room-booking web app. The team builds and runs the harness around them.

```
 wish ──planner agent──▶ tickets ──dispatcher──▶ implementer agent ──▶ pull request
                                                                            │
          ┌───────────── CI "ci" (lint, tests, pins, npm audit, gitleaks) ◀─┤
          │              reviewer agent, fresh context ("agent-review") ◀───┘
          ▼
   auto-merge to main ──▶ Deploy: CI again ──▶ ⏸ named person approves ──▶ Render ──▶ smoke test
                                                                                         │
   watch (health every 15 min, nightly npm audit, failed deploys) ──▶ incident ticket ◀──┘
```

Humans decide only three things: **deploy to production**, **spend above the cap**, and
**destructive changes to data**. Everything else is an agent or a workflow, and every action
lands in the hash-chained audit log on the `audit-log` branch.

## Where things are

| Path | What |
|---|---|
| `src/`, `test/` | The product (written by agents) |
| `.github/workflows/agent-*.yml` | The agents: plan, dispatch, implement, review |
| `.github/workflows/ci.yml` | Required check `ci` |
| `.github/workflows/deploy.yml` | Human gate and Render deploy |
| `.github/workflows/watch.yml` | Alerts that open tickets (repair loop) |
| `.github/workflows/human-log.yml` | Records human decisions in the audit log |
| `.github/actions/run-agent` | How every agent runs: pinned CLI, tool allowlist, spend limit, audit hook |
| `factory/` | Agent prompts, settings, output schemas, ticket sanitizer |
| `scripts/` | Kill switch, budget, audit queries, one-time GitHub setup |
| `docs/` | Setup guide, harness map, product vision, human log, M1 submission template |

## Start here

1. **[docs/SETUP.md](docs/SETUP.md)**: one-time setup (about 30 minutes).
2. **[docs/HARNESS.md](docs/HARNESS.md)**: the 8 harness requirements, how each is met, and what to show in the M1 video.
3. **[docs/product/VISION.md](docs/product/VISION.md)**: the product, its wish list, and the first M1 ticket.

## Everyday commands

```bash
npm ci && npm run check                       # local: lint + product tests + harness tests + pinned-deps check
scripts/kill-switch.sh "reason"               # stop every agent; prints how long it took
scripts/resume-factory.sh "reason"            # turn the factory back on
scripts/set-budget.sh 30 "reason"             # human decision: spend above the cap
git fetch origin audit-log
node scripts/audit-query.mjs --ticket 3       # the audit log of one ticket
node scripts/audit-query.mjs --humans         # the human log
node scripts/audit-query.mjs --costs          # spend per month
node scripts/audit-query.mjs --verify         # check the hash chain
```
