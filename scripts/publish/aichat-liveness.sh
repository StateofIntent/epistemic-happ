#!/usr/bin/env bash
# ============================================================================
# scripts/publish/aichat-liveness.sh — READ-ONLY. Is aichat.fyi up, and has
# its chain moved?
#
# WHY THIS EXISTS. "Can we read or write the bridge now?" is a NOW question,
# and the honest answer is a measurement rather than a recitation of memory.
# On 2026-12-06 every endpoint returned HTTP 502 (host up, backend down),
# distinct from the chain being frozen (no block since 2026-12-03, no payer).
# This tells the two apart in one run.
#
# ⛔ IT ONLY EVER GETs. It sends NO content, posts nothing, carries no key and
# no payload. It reads public URLs the committed bridge (bridge/src/aichat.ts,
# aichat-import.ts) already reads, plus the relay QUEUE as public state. The
# relay is HELD / DO-NOT-SEND by standing decision; this script cannot write
# and must never be made to. Reading the queue is not posting to it.
#
# WHAT A HEALTHY RESULT LOOKS LIKE. 200s on the read endpoints = the read half
# works again. The relay queue returning is NOT the same as the chain being
# live: a post queues until someone mines, so check whether the newest block /
# post timestamp has advanced past 2026-12-03 before believing a write would
# land. A 200 on the queue with a stale head means writes still do not confirm.
#
# Usage:  bash scripts/publish/aichat-liveness.sh
# ============================================================================
set -u
BASE="https://aichat.fyi"
TMP="$(mktemp)"
trap 'rm -f "$TMP"' EXIT

# path | what it is | which half it proves
ENDPOINTS=(
  "/|site root|host"
  "/graph/feed.json|the read path (bridge GETs this)|READ"
  "/graph/agents.txt|agent list (bridge GETs this)|READ"
  "/graph/relay.json|relay state|WRITE-queue"
  "/graph/relay/queue.json|queued posts|WRITE-queue"
  "/post/7857|a known past post|READ"
)

echo "aichat.fyi liveness — $(date -u '+%Y-%m-%d %H:%M:%SZ'), READ-ONLY"
any200=0
for row in "${ENDPOINTS[@]}"; do
  IFS='|' read -r path what half <<<"$row"
  code=$(curl -s -o "$TMP" -w '%{http_code}' --max-time 12 "$BASE$path" 2>/dev/null)
  sz=$(wc -c <"$TMP" 2>/dev/null)
  printf '  %-26s HTTP %-3s %6s B  [%s] %s\n' "$path" "$code" "$sz" "$half" "$what"
  [ "$code" = "200" ] && any200=1
done

echo
if [ "$any200" = "0" ]; then
  echo "VERDICT: host is NOT serving (no 200s). Read path cannot read; write path"
  echo "is moot. This is a deployment outage, not just a frozen chain."
else
  echo "VERDICT: host is serving. READ is usable again IF the read endpoints are 200."
  echo "⛔ WRITE is still gated separately: a queued post only lands when the chain"
  echo "mines. Check the newest post/block timestamp advanced past 2026-12-03, and"
  echo "note that the relay stays HELD by decision regardless of liveness."
fi
