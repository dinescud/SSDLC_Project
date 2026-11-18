#!/usr/bin/env bash
# Harness item: kill switch.
# One command stops every agent:
#   1. sets FACTORY_ENABLED=false, so no new agent job starts (every agent job
#      has `if: vars.FACTORY_ENABLED == 'true'`);
#   2. cancels every queued or running agent workflow run, and force-cancels
#      any that are still alive after 30 s;
#   3. prints how long it took and records the action in the audit log.
# Usage: scripts/kill-switch.sh ["reason"]       (needs gh, logged in as a repo admin)
# Undo:  scripts/resume-factory.sh
set -euo pipefail

REPO="${REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
REASON="${1:-manual stop}"
AGENT_WORKFLOWS=(agent-plan.yml agent-implement.yml agent-review.yml agent-dispatch.yml watch.yml)
start=$(date +%s)

echo "[kill-switch] $(date -u +%FT%TZ) disabling the factory on $REPO"
gh variable set FACTORY_ENABLED --body false --repo "$REPO"

active_runs() {
  for wf in "${AGENT_WORKFLOWS[@]}"; do
    for st in queued in_progress waiting pending requested; do
      gh run list --repo "$REPO" --workflow "$wf" --status "$st" --limit 100 \
        --json databaseId -q '.[].databaseId' 2>/dev/null || true
    done
  done | sort -u
}

while :; do
  ids="$(active_runs)"
  [ -z "$ids" ] && break
  now=$(( $(date +%s) - start ))
  for id in $ids; do
    if [ "$now" -lt 30 ]; then
      gh run cancel "$id" --repo "$REPO" >/dev/null 2>&1 || true
    else
      gh api -X POST "repos/$REPO/actions/runs/$id/force-cancel" >/dev/null 2>&1 || true
    fi
    echo "[kill-switch] +${now}s cancelling run $id"
  done
  if [ "$now" -gt 120 ]; then
    echo "[kill-switch] runs still alive after 120 s: $ids" >&2
    exit 1
  fi
  sleep 3
done

elapsed=$(( $(date +%s) - start ))
echo "[kill-switch] all agents stopped in ${elapsed} s. FACTORY_ENABLED=false."

gh workflow run human-log.yml --repo "$REPO" \
  -f decision=kill-switch \
  -f action="Kill switch: all agents stopped in ${elapsed}s. Reason: ${REASON}" >/dev/null 2>&1 \
  || echo "[kill-switch] note: could not record in the audit log (human-log workflow); add it to docs/human-log.md"
