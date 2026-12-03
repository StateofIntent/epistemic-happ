#!/usr/bin/env bash
# =============================================================================
# scripts/share-read-surface.sh — put the read-only page on the public internet
# behind a Cloudflare quick tunnel, with Cloudflare NAMED on the page.
#
# WHY A TUNNEL AND NOT A BOUND PORT. The requirement is that a viewer installs
# NOTHING -- that is the whole reason the browser is the target instead of the
# desktop app this project already ships. A VPN (Tailscale and friends) needs a
# client on every viewer's machine and so fails that requirement outright; row
# 7.47 records the recommendation and its retraction. A tunnel needs software on
# THIS machine only, which is the asymmetry that makes it the right shape.
#
# ⛔ WHAT THIS COSTS, AND IT IS NOT NOTHING. Cloudflare terminates TLS. It can
# therefore see every request: which claims were read, and when. That is one
# more observer than the page would otherwise have, it cannot be verified from a
# browser, and so it is NAMED IN THE PAGE'S OWN FOOTER rather than mentioned
# here. `--tunnel Cloudflare` is what puts it there; the page renders a
# different sentence when no tunnel is declared, so the two cannot drift.
#
# ⛔ THE URL IS RANDOM AND IT DIES WITH THIS PROCESS. A quick tunnel gets a
# fresh *.trycloudflare.com name every start. Anyone holding the old link gets
# nothing. That is a property of the free tier, not a bug, and it is the reason
# this is for showing somebody now rather than for publishing an address.
#
# WHAT STAYS REFUSED, which is the part worth knowing before opening a port to
# the world: the read surface is GET-only, proxies only functions named in
# dna/gateway-read-allowlist.json, and the gateway behind it refuses writes
# independently. Four layers, each measured in row 7.47. Nothing reachable
# through this tunnel can write to the DHT.
#
#   scripts/share-read-surface.sh            # gateway must already be running
# =============================================================================
set -euo pipefail

PORT="${PORT:-8080}"
GATEWAY="${GATEWAY:-8788}"
OPERATOR="${OPERATOR:-Cloudflare}"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

command -v cloudflared >/dev/null || {
  echo "cloudflared is not installed. On Arch:  sudo pacman -Syu cloudflared" >&2
  exit 1
}

# The gateway is a precondition, not something this script starts: it needs the
# conductor's admin socket and has its own four traps documented in
# ~/epi-gateway/start-gateway.sh.
curl -sf --max-time 5 "http://127.0.0.1:$GATEWAY/health" >/dev/null 2>&1 \
  || echo "note: no /health on 127.0.0.1:$GATEWAY — if reads fail, start ~/epi-gateway/start-gateway.sh" >&2

pids="$(ps -eo pid,args | awk '/read-surface\.mjs/ && !/awk/ {print $1}')"
# Never `pkill -f read-surface` here: the pattern matches this script's own
# command line and kills the shell running it. PID list, always.
[ -n "$pids" ] && { echo "stopping the existing read surface ($pids)"; kill $pids 2>/dev/null || true; sleep 1; }

echo "starting the read surface with the operator named on the page ..."
node "$REPO/scripts/read-surface.mjs" --port "$PORT" --gateway "$GATEWAY" --tunnel "$OPERATOR" &
surface=$!
trap 'kill $surface 2>/dev/null || true' EXIT
sleep 2

echo
echo "opening the tunnel. The https://*.trycloudflare.com line below IS the link to share."
echo "Ctrl-C closes it and the link stops working."
echo
exec cloudflared tunnel --url "http://127.0.0.1:$PORT"
