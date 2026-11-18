#!/usr/bin/env bash
# Turns the factory back on after scripts/kill-switch.sh.
# Usage: scripts/resume-factory.sh ["reason"]
set -euo pipefail
REPO="${REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
REASON="${1:-resume}"
gh variable set FACTORY_ENABLED --body true --repo "$REPO"
echo "FACTORY_ENABLED=true on $REPO"
gh workflow run human-log.yml --repo "$REPO" -f decision=other -f action="Factory resumed. Reason: ${REASON}" >/dev/null 2>&1 || true
