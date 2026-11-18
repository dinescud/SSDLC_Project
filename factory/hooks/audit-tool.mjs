#!/usr/bin/env node
// Claude Code PostToolUse hook: records every tool call an agent makes.
// Writes one JSON line per call to $FACTORY_AUDIT_FILE. The workflow uploads
// the file and the audit job copies it into the audit-log branch.
// Only the tool name and its target are kept (never file contents), and
// anything that looks like a credential is redacted.
import { appendFileSync } from 'node:fs';

const REDACTIONS = [
  [/sk-ant-[A-Za-z0-9_-]+/g, '[REDACTED]'],
  [/(sk|rk)_(test|live)_[A-Za-z0-9]+/g, '[REDACTED]'],
  [/gh[pousr]_[A-Za-z0-9]{20,}/g, '[REDACTED]'],
  [/github_pat_[A-Za-z0-9_]{20,}/g, '[REDACTED]'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(-----END [A-Z ]*PRIVATE KEY-----|$)/g, '[REDACTED]'],
  [/(api[_-]?key|token|secret|password)(\s*[=:]\s*)\S+/gi, '$1$2[REDACTED]'],
];
const redact = (s) => REDACTIONS.reduce((acc, [re, by]) => acc.replace(re, by), String(s));

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  try {
    const ev = JSON.parse(raw || '{}');
    const input = ev.tool_input ?? {};
    const target = input.file_path ?? input.command ?? input.pattern ?? input.path ?? input.url ?? '';
    const line = {
      ts: new Date().toISOString(),
      agent: process.env.FACTORY_AGENT ?? 'unknown',
      ticket: process.env.FACTORY_TICKET ?? null,
      tool: ev.tool_name,
      target: redact(target).slice(0, 300),
    };
    appendFileSync(process.env.FACTORY_AUDIT_FILE ?? 'agent-tools.jsonl', JSON.stringify(line) + '\n');
  } catch {
    // An audit failure must never crash the agent; the job-level audit entry still records the run.
  }
});
