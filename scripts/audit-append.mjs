#!/usr/bin/env node
// Harness item: audit log.
// Appends one entry to the audit log kept on the `audit-log` branch
// (checked out at $AUDIT_DIR). Entries are hash-chained: each one stores the
// SHA-256 of the previous entry, so editing or deleting history is detectable
// with `node scripts/audit-query.mjs --verify`.
//
// Entry = who (actor + agent), what (action, outcome, details), when (UTC),
// the ticket it served, plus run URL, commit and cost.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const env = process.env;
const dir = env.AUDIT_DIR ?? 'audit-log';
const now = new Date();
const month = now.toISOString().slice(0, 7);
const sha256 = (s) => createHash('sha256').update(s).digest('hex');

for (const sub of ['audit', 'costs', 'tools']) mkdirSync(join(dir, sub), { recursive: true });

const logFile = join(dir, 'audit', `${month}.jsonl`);
const chainFile = join(dir, 'audit', 'HEAD');
const prevHash = existsSync(chainFile) ? readFileSync(chainFile, 'utf8').trim() : 'genesis';

let toolCalls = 0;
let toolsPath = null;
if (env.AUDIT_TOOLS_FILE && existsSync(env.AUDIT_TOOLS_FILE)) {
  toolCalls = readFileSync(env.AUDIT_TOOLS_FILE, 'utf8').split('\n').filter(Boolean).length;
  toolsPath = `tools/${env.GITHUB_RUN_ID}-${env.GITHUB_RUN_ATTEMPT ?? 1}-${env.AUDIT_AGENT}.jsonl`;
  copyFileSync(env.AUDIT_TOOLS_FILE, join(dir, toolsPath));
}

const cost = Number(env.AUDIT_COST_USD || 0);
const ticketNum = Number(String(env.AUDIT_TICKET ?? '').replace('#', ''));
const entry = {
  when: now.toISOString(),
  who: { actor: env.AUDIT_ACTOR || env.GITHUB_ACTOR, agent: env.AUDIT_AGENT || 'human' },
  what: { action: env.AUDIT_ACTION, outcome: env.AUDIT_OUTCOME || 'unknown', details: env.AUDIT_DETAILS || '' },
  decision: env.AUDIT_DECISION || null,
  ticket: ticketNum > 0 ? ticketNum : null,
  pr: Number(env.AUDIT_PR) > 0 ? Number(env.AUDIT_PR) : null,
  commit: env.AUDIT_SHA || env.GITHUB_SHA,
  run: `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`,
  workflow: env.GITHUB_WORKFLOW,
  cost_usd: cost,
  tool_calls: toolCalls,
  tools_log: toolsPath,
  prev: prevHash,
};
const hash = sha256(prevHash + JSON.stringify(entry));
appendFileSync(logFile, JSON.stringify({ ...entry, hash }) + '\n');
writeFileSync(chainFile, hash + '\n');

if (cost > 0) {
  appendFileSync(
    join(dir, 'costs', `${month}.jsonl`),
    JSON.stringify({ when: entry.when, agent: entry.who.agent, ticket: entry.ticket, cost_usd: cost, run: entry.run }) + '\n',
  );
}
console.log(`audit: ${entry.who.agent} ${entry.what.action} ${entry.what.outcome} ticket=${entry.ticket ?? '-'} cost=$${cost.toFixed(4)}`);
