#!/usr/bin/env bash
# Human decision #2: spend above the cap.
# Changes the monthly agent budget and records who did it, and why, in the audit log.
# Usage: scripts/set-budget.sh <usd> "<reason>"
set -euo pipefail
REPO="${REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
NEW="${1:?usage: set-budget.sh <usd> <reason>}"
REASON="${2:?give a reason}"
OLD="$(gh variable get MONTHLY_BUDGET_USD --repo "$REPO" 2>/dev/null || echo unset)"
gh variable set MONTHLY_BUDGET_USD --body "$NEW" --repo "$REPO"
echo "MONTHLY_BUDGET_USD: $OLD -> $NEW"
gh workflow run human-log.yml --repo "$REPO" \
  -f decision=spend-above-cap \
  -f action="Monthly budget changed from \$${OLD} to \$${NEW}. Reason: ${REASON}"
