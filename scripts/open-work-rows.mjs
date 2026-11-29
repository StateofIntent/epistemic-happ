// ============================================================================
// scripts/open-work-rows.mjs — reading a row of docs/open-work.md, shared.
//
// WHY IT EXISTS. Row 8.42 asks for a staleness report that "reuses
// `check-rationale-drift.mjs`'s parent-walk and marker parser WHOLESALE". Two
// copies of a marker parser is how `check-load-bearing.mjs` and
// `check-stale-blockers.mjs` came to disagree about what an open `[D]` is while
// one of them documented the other's rule as its own — a defect that cost row
// 8.3 an `[M]` and this file a shared `open-decision.mjs`. So the reuse is an
// import rather than a second copy.
//
// THE TWO FUNCTIONS BELOW ARE MOVED VERBATIM from check-rationale-drift.mjs,
// with their comments, and that is deliberate: a behaviour-preserving move can
// be proved by diffing that script's output against itself, and it was — byte
// for byte. Rewriting them while moving them would have made the same claim
// unprovable.
//
// WHAT IS NOT MOVED. The parent-walk itself stays in each caller. The drift
// report walks oldest-first accumulating removal events; the staleness report
// walks newest-first asking how long a signature has held. Same `git log
// --no-merges` spine, opposite directions, and a shared walker would have to be
// parameterised into something longer than either.

/** A row of the canonical tables: id, the justification prose, and the owner
 *  column. Returns null for a line that is not a row of the expected shape. */
export function parseRow(line) {
  if (!/^\| \d+\.\d+[a-z]? \|/.test(line)) return null;
  const inner = line.replace(/^\| /, '').replace(/ \|\s*$/, '');
  const parts = inner.split(' | ');
  if (parts.length < 4) return null;           // malformed or a different shape
  return {
    id: parts[0].trim(),
    justification: parts.slice(1, -2).join(' | '),
    status: parts[parts.length - 2],
  };
}

/** The marker shape, which is what "priority did not move" means here. */
export function statusSignature(status) {
  const markers = [];
  for (const m of ['D', 'M', 'X']) {
    if (new RegExp(`(\\[|\\*\\*)${m}(\\]|\\*\\*)|^\\s*${m}\\s*$|\\b${m}\\b(?=\\s*—)`).test(status)) markers.push(m);
  }
  return `${markers.sort().join('')}|struck=${status.includes('~~')}`;
}
