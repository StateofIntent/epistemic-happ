#!/usr/bin/env bash
# ============================================================================
# scripts/inject-and-watch.sh — run a mutation test that PROVES IT LANDED.
#
# WHY THIS EXISTS. Row 8.105 names one defect wearing two colours: an
# instrument returning the expected signal from the wrong source. Both faces
# were committed in this repository on 2026-12-02, hours apart, by me:
#
#   a RED from the wrong source   — injected copies of a gate lived in the
#     scratchpad, could not resolve their imports, and exited 1 on
#     ERR_MODULE_NOT_FOUND before reaching a single assertion. Reported as
#     "the gate fires".
#   a GREEN from the wrong source — `sed` inserted a SECOND `fails:` key into
#     the same object literal, where the later key wins, so the table never
#     changed and the gate correctly saw nothing wrong. Reported as "the gate
#     does not fire on this", which was a statement about sed and not about
#     the gate.
#
# THE RULE, in the form that covers both: a test whose outcome can be
# determined by something other than the thing under test is untested until
# the mutation itself has been verified. An injection must prove it landed
# before its result means anything.
#
# WHAT THIS ENFORCES, in order, and it refuses rather than warns:
#   1. the target file is tracked and the working tree is clean for it, so the
#      restore at the end is exact
#   2. the mutation CHANGED THE FILE — a no-op sed is the green-from-nowhere
#      case and is rejected before the command runs
#   3. the file still parses — a syntax error is the red-from-nowhere case
#   4. only then is the command run, and its OWN exit code reported, never a
#      pipeline's
#   5. the file is restored from git and the clean run re-checked, so a failed
#      restore cannot be mistaken for a passing tree
#
# Usage:
#   scripts/inject-and-watch.sh <file> <sed-expression> <command...>
#
# Example — watch the conjunction-miss gate fire, targeting a line not a pattern:
#   scripts/inject-and-watch.sh scripts/the-object-model.mjs \
#     '3112s/fails: \[2\],/fails: [3],/' node scripts/the-object-model.mjs
# ============================================================================
set -u
file="${1:-}"; expr="${2:-}"; shift 2 || true
if [ -z "$file" ] || [ -z "$expr" ] || [ $# -eq 0 ]; then
  echo "usage: $0 <file> <sed-expression> <command...>" >&2; exit 64
fi

fail() { echo "REFUSED: $*" >&2; exit 65; }

git ls-files --error-unmatch "$file" >/dev/null 2>&1 || fail "$file is not tracked by git, so it cannot be restored exactly"
[ -z "$(git status --porcelain -- "$file")" ] || fail "$file has uncommitted changes; commit or stash them so the restore is exact"

before=$(sha256sum "$file" | cut -d' ' -f1)

# THE CLEAN RUN HAPPENS FIRST, because its output is the baseline the mutated run
# must differ from. Running it only at the end — as the first version did — proves
# the restore worked and says nothing about whether the mutation was observable.
clean_out=$(mktemp); mutated_out=$(mktemp)
trap 'rm -f "$clean_out" "$mutated_out"' EXIT
"$@" > "$clean_out" 2>&1
clean_status=$?
echo "CLEAN BASELINE captured, exit $clean_status, $(wc -l < "$clean_out") lines"

sed -i "$expr" "$file" || { git checkout -- "$file"; fail "sed failed"; }
after=$(sha256sum "$file" | cut -d' ' -f1)

if [ "$before" = "$after" ]; then
  git checkout -- "$file"
  fail "THE MUTATION DID NOT LAND — $file is byte-identical after the sed.
  Whatever the command would have printed is a statement about the sed, not
  about the gate. This is the duplicate-key case: check the expression matches
  something, and prefer an address (line number) over a pattern."
fi

# A syntax error is the OTHER wrong source: the command would exit non-zero
# without ever evaluating an assertion.
case "$file" in
  *.mjs|*.js) node --check "$file" >/dev/null 2>&1 || { git checkout -- "$file"; fail "the mutation left $file unparseable, so a non-zero exit would mean nothing"; } ;;
esac

echo "MUTATION LANDED IN THE FILE: $before -> $after"

# AND THAT IS NOT ENOUGH, WHICH THE FIRST VERSION OF THIS SCRIPT GOT WRONG. A
# changed file is the weaker test: the duplicate-key injection that started all
# this DID change the file — it added a second `fails:` key — and changed nothing
# the program observes, because the later key wins. So a file-hash check would
# have passed it.
#
# THE OBSERVABLE TEST IS THE COMMAND'S OWN OUTPUT. If the mutated run prints
# exactly what the clean run printed, the mutation is INERT however many bytes it
# moved, and whatever the exit code says is a statement about something else.
# This needs the clean output first, so the clean run happens BEFORE the
# mutation rather than only after it.
echo "RUNNING: $*"
"$@" > "$mutated_out" 2>&1
status=$?
cat "$mutated_out"
echo "EXIT (the command's own, not a pipeline's): $status"

if cmp -s "$clean_out" "$mutated_out"; then
  git checkout -- "$file"
  rm -f "$clean_out" "$mutated_out"
  fail "THE MUTATION IS INERT — the file changed but the command's output is
  byte-identical to the clean run. This is the duplicate-key case: the bytes
  moved and nothing under test did, so the exit code above is a statement about
  something other than the gate. Change the value the program READS, not merely
  the text near it."
fi
echo "OUTPUT DIFFERS FROM THE CLEAN RUN, so the mutation reached the program:"
diff "$clean_out" "$mutated_out" | head -8 | sed 's/^/    /'

git checkout -- "$file" || fail "could not restore $file — the tree is dirty and the clean run below is meaningless"
restored=$(sha256sum "$file" | cut -d' ' -f1)
[ "$restored" = "$before" ] || fail "restore did not reproduce the original hash"
echo "RESTORED: $restored"

echo "RE-RUN ON THE RESTORED TREE, which must reproduce the baseline exactly:"
"$@" > "$mutated_out" 2>&1
echo "  exit $? (baseline was $clean_status)"
cmp -s "$clean_out" "$mutated_out" && echo "  output identical to the baseline — the tree is as it was" \
  || fail "the restored tree does not reproduce the baseline output; something else moved during the run"
