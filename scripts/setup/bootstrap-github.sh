#!/usr/bin/env bash
# One-time setup of the GitHub side of the factory. Run it once, as a repository
# admin, from a clone of the repo:  scripts/setup/bootstrap-github.sh <approver-login> [<approver-login> ...]
# It is idempotent: running it again re-applies the same settings.
#
# What it sets (each line maps to a harness item, see docs/HARNESS.md):
#   - repo settings: squash merge only, auto-merge on, delete merged branches  (protected branch)
#   - Actions: default GITHUB_TOKEN read-only, Actions may not approve PRs       (least privilege)
#   - rulesets on main and audit-log                                             (protected branch, audit log)
#   - environment "production" with named required reviewers                     (human gate)
#   - labels the agents use, factory variables                                   (kill switch, cost cap)
#   - the orphan `audit-log` branch                                              (audit log)
#   - secret scanning + push protection where the plan allows it                 (secrets handling)
# Secrets are NOT set here: you type them into `gh secret set` yourself (docs/SETUP.md).
set -euo pipefail

[ $# -ge 1 ] || { echo "usage: $0 <approver-login> [more approvers]" >&2; exit 1; }
REPO="${REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
HERE="$(cd "$(dirname "$0")" && pwd)"
say() { printf '\n\033[1m== %s\033[0m\n' "$*"; }

say "Repository settings ($REPO)"
gh api -X PATCH "repos/$REPO" \
  -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false \
  -F allow_auto_merge=true -F delete_branch_on_merge=true >/dev/null
echo "squash only, auto-merge on, delete branch on merge"

say "Actions: read-only GITHUB_TOKEN by default"
gh api -X PUT "repos/$REPO/actions/permissions/workflow" \
  -f default_workflow_permissions=read -F can_approve_pull_request_reviews=false >/dev/null
echo "default_workflow_permissions=read, can_approve_pull_request_reviews=false"

say "Secret scanning and push protection"
gh api -X PATCH "repos/$REPO" --input - >/dev/null 2>&1 <<'JSON' && echo "enabled" || echo "not available on this plan/visibility (the gitleaks CI step still enforces it)"
{"security_and_analysis":{"secret_scanning":{"status":"enabled"},"secret_scanning_push_protection":{"status":"enabled"}}}
JSON

say "Labels"
label() { gh label create "$1" --color "$2" --description "$3" --repo "$REPO" --force >/dev/null; echo "  $1"; }
label wish               "5319e7" "Product owner wish: the planner agent turns it into tickets"
label ticket             "0e8a16" "A unit of work with acceptance criteria"
label queued             "c5def5" "Ticket waiting for the implementer"
label "agent:implement"  "1d76db" "Dispatcher: the implementer agent picks this up now"
label "agent:in-progress" "fbca04" "An agent is working on it"
label "agent:failed"     "b60205" "The agent could not finish; see the run log"
label needs-threat-model "d93f0b" "Touches auth, roles, personal data or payments"
label incident           "b60205" "Opened by the watch workflow"
label dependencies       "0366d6" "Dependency or CVE update"
label "security-note"    "e99695" "The pipeline found hidden or suspicious instructions"

say "Factory variables"
setvar() { gh variable set "$1" --body "$2" --repo "$REPO"; echo "  $1=$2"; }
setvar FACTORY_ENABLED     "true"
gh variable get MONTHLY_BUDGET_USD --repo "$REPO" >/dev/null 2>&1 || setvar MONTHLY_BUDGET_USD "20"
gh variable get RUN_BUDGET_USD     --repo "$REPO" >/dev/null 2>&1 || setvar RUN_BUDGET_USD "2"
gh variable get IMPLEMENTER_MODEL  --repo "$REPO" >/dev/null 2>&1 || setvar IMPLEMENTER_MODEL "claude-sonnet-5-5"
gh variable get REVIEWER_MODEL     --repo "$REPO" >/dev/null 2>&1 || setvar REVIEWER_MODEL "claude-sonnet-5-5"
gh variable get PLANNER_MODEL      --repo "$REPO" >/dev/null 2>&1 || setvar PLANNER_MODEL "claude-sonnet-5-5"
gh variable get CLAUDE_CODE_VERSION --repo "$REPO" >/dev/null 2>&1 || setvar CLAUDE_CODE_VERSION "2.1.327"
gh variable get MAX_REVISIONS      --repo "$REPO" >/dev/null 2>&1 || setvar MAX_REVISIONS "2"
gh variable get PRODUCTION_URL     --repo "$REPO" >/dev/null 2>&1 || echo "  PRODUCTION_URL not set yet: gh variable set PRODUCTION_URL --body https://<service>.onrender.com"

say "Environment 'production' (human gate)"
reviewers=""
for login in "$@"; do
  id="$(gh api "users/$login" -q .id)"
  reviewers="${reviewers:+$reviewers,}{\"type\":\"User\",\"id\":$id}"
  echo "  required reviewer: $login ($id)"
done
gh api -X PUT "repos/$REPO/environments/production" --input - >/dev/null <<JSON
{"wait_timer":0,"prevent_self_review":false,"can_admins_bypass":false,"reviewers":[${reviewers}],
 "deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}
JSON
gh api -X POST "repos/$REPO/environments/production/deployment-branch-policies" \
  -f name=main -f type=branch >/dev/null 2>&1 || true
echo "  only the main branch may deploy to production; admins cannot bypass the approval"

say "Audit-log branch"
if gh api "repos/$REPO/git/ref/heads/audit-log" >/dev/null 2>&1; then
  echo "  exists"
else
  blob=$(gh api -X POST "repos/$REPO/git/blobs" -f encoding=utf-8 \
    -f content=$'# Audit log\n\nAppend-only, hash-chained log of every agent and human action.\nWritten only by workflows. Read it with `node scripts/audit-query.mjs` on main.\n' -q .sha)
  tree=$(gh api -X POST "repos/$REPO/git/trees" --input - -q .sha <<JSON
{"tree":[{"path":"README.md","mode":"100644","type":"blob","sha":"$blob"}]}
JSON
)
  commit=$(gh api -X POST "repos/$REPO/git/commits" -f message="audit-log: genesis" -f tree="$tree" -q .sha)
  gh api -X POST "repos/$REPO/git/refs" -f ref=refs/heads/audit-log -f sha="$commit" >/dev/null
  echo "  created (orphan, commit $commit)"
fi

say "Rulesets"
apply_ruleset() {
  local file="$1" name
  name=$(node -e "console.log(require('$file').name)")
  local id
  id=$(gh api "repos/$REPO/rulesets" -q ".[] | select(.name==\"$name\") | .id" 2>/dev/null || true)
  if [ -n "$id" ]; then
    gh api -X PUT "repos/$REPO/rulesets/$id" --input "$file" >/dev/null && echo "  updated $name"
  else
    gh api -X POST "repos/$REPO/rulesets" --input "$file" >/dev/null && echo "  created $name"
  fi
}
apply_ruleset "$HERE/ruleset-main.json"
apply_ruleset "$HERE/ruleset-audit-log.json"

say "Still to do by hand (docs/SETUP.md)"
cat <<'TXT'
  1. Create the GitHub App "factory bot" (docs/SETUP.md step 2), install it on this repo only, then:
       gh secret set FACTORY_APP_ID
       gh secret set FACTORY_APP_PRIVATE_KEY < factory-bot.private-key.pem
       gh variable set FACTORY_BOT_LOGIN --body '<app-slug>[bot]'
  2. Claude subscription token (no extra cost; run `claude setup-token` on your computer):
       gh secret set CLAUDE_CODE_OAUTH_TOKEN
     (or, billed per use: gh secret set ANTHROPIC_API_KEY)
  3. Render deploy hook, scoped to the production environment only:
       gh secret set RENDER_DEPLOY_HOOK_URL --env production
       gh variable set PRODUCTION_URL --body https://<service>.onrender.com
TXT
