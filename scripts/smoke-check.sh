#!/usr/bin/env bash
# Production smoke check, used by the Watch workflow (every 15 min) and by the
# Deploy workflow (after each deploy).
#   scripts/smoke-check.sh <base-url> [attempts] [seconds-between]
# Checks:
#   - GET /health  -> 200 and {"status":"ok"}
#   - GET /rooms   -> 200 and a non-empty JSON array of rooms with id, name, capacity, paid
#                     (the M1 feature; a public endpoint by design)
# A Render free-plan service can take a minute or more to wake up, so the whole
# set is retried (default: 8 attempts, 30 s apart, about 4 minutes) and only
# fails when every attempt failed. Prints one line per failed check; prints no
# response bodies, so nothing from the server ends up in an incident ticket.
set -uo pipefail

BASE="${1:?usage: smoke-check.sh <base-url> [attempts] [seconds-between]}"
ATTEMPTS="${2:-8}"
PAUSE="${3:-30}"
TMP="$(mktemp -d)"
trap 'rm -rf -- "$TMP"' EXIT

check_once() {
  local failures=() code

  code=$(curl -s -o "$TMP/health.json" -w '%{http_code}' --max-time 20 "$BASE/health")
  if [ "$code" != "200" ]; then
    failures+=("GET /health returned HTTP $code (expected 200)")
  elif [ "$(jq -r '.status // empty' "$TMP/health.json" 2>/dev/null)" != "ok" ]; then
    failures+=("GET /health returned 200 but not {\"status\":\"ok\"}")
  fi

  code=$(curl -s -o "$TMP/rooms.json" -w '%{http_code}' --max-time 20 "$BASE/rooms")
  if [ "$code" != "200" ]; then
    failures+=("GET /rooms returned HTTP $code (expected 200)")
  elif ! jq -e 'type == "array" and length > 0 and all(.[]; (.id|type=="string") and (.name|type=="string") and (.capacity|type=="number") and (.paid|type=="boolean"))' \
        "$TMP/rooms.json" >/dev/null 2>&1; then
    failures+=("GET /rooms returned 200 but not a non-empty array of rooms with id, name, capacity and paid")
  fi

  if [ "${#failures[@]}" -eq 0 ]; then return 0; fi
  printf '%s\n' "${failures[@]}" > "$TMP/failures.txt"
  return 1
}

for i in $(seq 1 "$ATTEMPTS"); do
  if check_once; then
    echo "smoke check passed on attempt $i/$ATTEMPTS: /health and /rooms OK"
    exit 0
  fi
  echo "attempt $i/$ATTEMPTS failed: $(paste -sd ';' "$TMP/failures.txt")" >&2
  [ "$i" -lt "$ATTEMPTS" ] && sleep "$PAUSE"
done

echo "smoke check FAILED after $ATTEMPTS attempts:"
sed 's/^/- /' "$TMP/failures.txt"
exit 1
