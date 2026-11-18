#!/usr/bin/env bash
# Agents build the product, people build the harness. Fails if a change made
# by an agent touches the harness (workflows, agent config, scripts, policies).
#   scripts/check-harness-integrity.sh --worktree      uncommitted changes (used before the agent's push)
#   scripts/check-harness-integrity.sh <base> <head>   a commit range (used in CI on agent/* branches)
set -euo pipefail

PROTECTED='^(\.github/|factory/|scripts/|\.claude/|CLAUDE\.md$|\.npmrc$|\.nvmrc$|\.gitleaks\.toml$|render\.yaml$|eslint\.config\.js$|docs/human-log\.md$)'

if [ "${1:-}" = "--worktree" ]; then
  changed="$(git status --porcelain --untracked-files=all | sed -E 's/^.. //; s/.* -> //')"
else
  changed="$(git diff --name-only "$1" "$2")"
fi

bad="$(printf '%s\n' "$changed" | grep -E "$PROTECTED" || true)"
if [ -n "$bad" ]; then
  echo "::error::Agent change touches harness files (only people may change these):"
  printf '%s\n' "$bad" | sed 's/^/  /'
  exit 1
fi
echo "Harness integrity OK: $(printf '%s\n' "$changed" | grep -c . || true) changed file(s), none in the harness."
