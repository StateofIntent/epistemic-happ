#!/usr/bin/env bash
# ============================================================================
# sstorytime/bundle.sh — concatenate several N4L files into one for ingestion.
#
# WHY THIS EXISTS, MEASURED AGAINST THE REAL BINARY. N4L aliases are
# FILE-SCOPED. A `$alias.N` reference resolves only against an alias defined in
# the same file — not across files passed in one invocation, and not across
# files sharing a chapter. Both were tested:
#
#   two files, reference in a continuation line  -> aborts
#   two files, reference in a head line          -> aborts
#   one file containing both                     -> clean
#
# So a split pair like n4l/ecm-findings.n4l (generated) plus
# n4l/ecm-synthesis.n4l (hand-written, referencing it) cannot be ingested as
# two files however they are chaptered. The split is kept because it is what
# makes the two diff independently — regenerate the findings, diff that file
# alone, and answer to it in the other. Ingestion gets one file; humans keep two.
#
# The first file's `- chapter` line is kept and every later one is dropped, so
# the bundle declares exactly one chapter: N4L is fatal on a declaration before
# any chapter, and a repeated chapter line restarts it.
#
# Usage:
#   sstorytime/bundle.sh out.n4l first.n4l second.n4l [...]
#   sstorytime/ingest.sh out.n4l --wipe
# ============================================================================
set -euo pipefail

[ $# -ge 2 ] || { echo "usage: $0 <out.n4l> <in.n4l> [more.n4l ...]" >&2; exit 1; }
OUT="$1"; shift

{
  echo "# BUNDLED by sstorytime/bundle.sh from: $*"
  echo "# N4L aliases are file-scoped, so cross-referencing files must be"
  echo "# concatenated before ingestion. Edit the sources, never this file."
  echo ""
  first=1
  for f in "$@"; do
    [ -f "$f" ] || { echo "ERROR: not found: $f" >&2; exit 1; }
    echo "# ---- from $f"
    if [ "$first" = 1 ]; then
      cat "$f"
      first=0
    else
      # Drop this file's own chapter declaration; the bundle has one already.
      grep -v '^- [a-z ]*$' "$f"
    fi
    echo ""
  done
} > "$OUT"

echo "[bundle] wrote $OUT ($(wc -l < "$OUT") lines, $(grep -c '^- ' "$OUT") chapter declaration)"
