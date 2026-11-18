#!/usr/bin/env node
// Read the audit log from the `audit-log` branch.
//   node scripts/audit-query.mjs --ticket 12     every entry for ticket #12
//   node scripts/audit-query.mjs --humans        only human actions and decisions
//   node scripts/audit-query.mjs --costs         spend per month
//   node scripts/audit-query.mjs --verify        check the hash chain
// Run `git fetch origin audit-log` first (or set AUDIT_REF).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
const ref = process.env.AUDIT_REF ?? 'origin/audit-log';
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const val = (n) => args[args.indexOf(n) + 1];
const jsonl = (path) => git('show', `${ref}:${path}`).split('\n').filter(Boolean).map((l) => JSON.parse(l));
const list = (dir) => git('ls-tree', '--name-only', `${ref}:${dir}`).split('\n').filter((f) => f.endsWith('.jsonl')).sort();

const entries = list('audit').flatMap((f) => jsonl(`audit/${f}`));

if (flag('--verify')) {
  let prev = 'genesis';
  for (const [i, e] of entries.entries()) {
    const { hash, ...rest } = e;
    const expect = createHash('sha256').update(prev + JSON.stringify(rest)).digest('hex');
    if (e.prev !== prev || hash !== expect) {
      console.error(`audit chain BROKEN at entry ${i} (${e.when})`);
      process.exit(1);
    }
    prev = hash;
  }
  console.log(`audit chain OK: ${entries.length} entries`);
  process.exit(0);
}

if (flag('--costs')) {
  for (const f of list('costs')) {
    const total = jsonl(`costs/${f}`).reduce((s, c) => s + c.cost_usd, 0);
    console.log(`${f.replace('.jsonl', '')}  $${total.toFixed(2)}`);
  }
  process.exit(0);
}

let rows = entries;
if (flag('--ticket')) rows = rows.filter((e) => String(e.ticket) === String(val('--ticket')).replace('#', ''));
if (flag('--humans')) rows = rows.filter((e) => e.who.agent === 'human');
for (const e of rows) {
  console.log(
    [
      e.when,
      `${e.who.agent}/${e.who.actor}`.padEnd(36),
      String(e.what.action).padEnd(22),
      String(e.what.outcome).padEnd(9),
      e.ticket ? `#${e.ticket}` : '-',
      e.decision ? `[decision: ${e.decision}]` : '',
      e.cost_usd ? `$${e.cost_usd.toFixed(3)}` : '',
      e.what.details,
    ].join('  '),
  );
}
