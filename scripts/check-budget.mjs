#!/usr/bin/env node
// Harness item: cost cap.
// Sums this month's agent spend from the audit-log branch and compares it with
// MONTHLY_BUDGET_USD. Writes `spent`, `remaining` and `run_budget` to
// $GITHUB_OUTPUT. Exits 1 when the cap is reached, so the agent never starts.
// The per-run budget is passed to Claude Code as --max-budget-usd, so a single
// run also stops when it reaches its share.
// Raising the cap is a human decision ("spend above the cap"): scripts/set-budget.sh.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

const cap = Number(process.env.MONTHLY_BUDGET_USD);
const perRun = Number(process.env.RUN_BUDGET_USD || 2);
if (!Number.isFinite(cap) || cap <= 0) {
  console.error('MONTHLY_BUDGET_USD is not set: refusing to run an agent without a cost cap.');
  process.exit(1);
}

const month = new Date().toISOString().slice(0, 7);
let spent = 0;
try {
  execFileSync('git', ['fetch', '--quiet', '--depth=1', 'origin', 'audit-log'], { stdio: 'ignore' });
  const data = execFileSync('git', ['show', `FETCH_HEAD:costs/${month}.jsonl`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  spent = data
    .split('\n')
    .filter(Boolean)
    .reduce((s, l) => s + (Number(JSON.parse(l).cost_usd) || 0), 0);
} catch {
  // No ledger yet this month: nothing spent.
}

const remaining = Math.max(0, cap - spent);
const runBudget = Math.min(perRun, remaining);
const out = { spent: spent.toFixed(4), remaining: remaining.toFixed(4), run_budget: runBudget.toFixed(2) };
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(out).map(([k, v]) => `${k}=${v}`).join('\n') + '\n');
}
console.log(`cost cap: spent $${out.spent} of $${cap} in ${month}; this run may spend up to $${out.run_budget}`);
if (runBudget < 0.05) {
  console.error('COST CAP REACHED: the agent will not start. Raising MONTHLY_BUDGET_USD is a human decision (scripts/set-budget.sh).');
  process.exit(1);
}
