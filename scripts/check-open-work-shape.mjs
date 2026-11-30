// ============================================================================
// scripts/check-open-work-shape.mjs — EVERY ROW OF `docs/open-work.md` MUST BE
// REACHABLE BY THE TOOLS BUILT OVER IT.
//
// WHY IT EXISTS. `parseRow` in `scripts/open-work-rows.mjs` returns null for a
// row with fewer than four pipe-separated fields — correctly, because the
// status column is read as `parts[parts.length - 2]` and on a three-field row
// that is the ITEM text, so a looser parser would report prose as a marker.
// The guard is right. The SILENCE is the defect: a row it rejects is skipped,
// and every tool built on it — `check-decision-consequence.mjs`,
// `check-rationale-drift.mjs`, `report-row-staleness.mjs` — then reports a
// count it could parse as though it were the file's row count.
//
// MEASURED 2026-12-01, which is why this exists: the file carried 208 row
// lines and 200 of them were visible. The eight invisible ones were 1.19,
// 7.40, 8.6, 8.18, 8.22, 8.24, 8.25 and 8.29.
//
// TWO INDEPENDENT PARSERS BOTH LANDED ON 200, which is what makes this a
// property of the FILE rather than a quirk of one script.
// `scripts/open-work-rows.mjs` rejects a row with fewer than four fields;
// `check-row-status.mjs` was written separately, guards on `parts.length < 3`
// after dropping the id, and additionally requires the line to END in a pipe
// (row 1.19 does not). Different code, same blind spot, same printed figure:
//
//   report-row-staleness.mjs   "docs/open-work.md: 200 rows at the tip"
//   check-row-status.mjs       "docs/open-work.md: 200 rows, every closed row
//                               declares it in its status or owner column."
//
// THE SECOND SENTENCE IS THE REASON THIS IS GATED RATHER THAN NOTED. It is a
// UNIVERSAL claim — *every* closed row — scoped without saying so to the 200
// rows its parser could reach. Eight rows are exempt from it and the output
// reads as though none are. That is this repository's recurring error (an
// absence claim scoped to a search, stated over the whole corpus) arriving in
// a gate's own success message.
//
// THE ONE THAT MAKES IT WORTH GATING IS 7.40. The 2026-11-30 session concluded
// that 7.40 escaped `check-row-status.mjs` "because that row names no file at
// all". That was true and it was not the reason: the row is a three-field row,
// so it is invisible to the parser the gates share. A row can be unreachable
// in a way no string match reaches, and the count printed above it hides that.
//
// AND ROW 8.6 IS THE LIVE COST. It carries a `[D]` ("D on whether it becomes a
// standing rule") that `check-decision-consequence.mjs` cannot see, so row
// 8.58's convention is unenforceable there — a second and larger blind spot
// than the row-birth cutoff that gate already documents.
//
// ONE ANOMALY DELIBERATELY LEFT ALONE. Row 6.28 contains a doubled pipe,
// `...safe to delegate || **the [D]...`, where neither pipe is a valid `' | '`
// delimiter. The row parses correctly as four fields — the `||` is content
// inside a cell — so it is NOT a reachability defect and this gate stays green
// on it. It is not repaired because splitting it would make the row FIVE fields
// and shift which cell `parseRow` reads as the status. Whether a Markdown
// renderer shows it as an extra empty column is UNVERIFIED here and is a
// different question from the one this gate asks.
//
// WHAT THIS DOES NOT DO. It does not relax `parseRow`, and it must not: the
// four-column shape is what makes the status column addressable. It asserts
// the FILE conforms, so a malformed row is a red at the moment it is written
// rather than a silent omission discovered by arithmetic months later.
// ============================================================================

import { readFileSync } from 'node:fs';

// THE LIKELY CAUSE, NAMED SO THE RED IS ACTIONABLE. Every unreachable row found
// on 2026-12-01 was a DROPPED SPACE and not a missing column: the pipe was
// there, written `it.|` instead of `it. |`, and `parseRow` splits on `' | '`.
// Six rows carried the identical preceding text, so one copied template
// propagated the same typo.
//
// A pipe inside a code span is CONTENT and must never be reported: row 7.40
// legitimately contains `BASELINE REGIME: FAST|SLOW` and row 1.19 a grep
// alternation `assess\|publish_discourse`. The detector therefore requires the
// pipe to be followed by a space and a cell-opening marker, which is what a
// real delimiter looks like in this file.
// NOTE THE LOOKBEHIND: `(?<=[^ ])` and NOT `(?<! )`. The negative form also
// succeeds at position 0, where there is no preceding character at all, so it
// matched a row's own LEADING delimiter on any table whose first cell is bold
// (`| **Resource met...`). That never bit this file, whose rows open `| <id> |`,
// but it made the detector unusable anywhere else and it reported 71 phantom
// hits in README.md on first use. Found 2026-12-01 by pointing it at the other
// pipe tables in the repository — a detector matching its own corpus, which is
// a recurring class here rather than an accident.
const DROPPED_SPACE = /(?<=[^ ])\|(?= (?:\*\*|~~))/g;

/** Byte offsets in `line` where a delimiter pipe appears to have lost its
 *  leading space. Empty for a well-formed row. */
function droppedSpaces(line) {
  return [...line.matchAll(DROPPED_SPACE)].map((m) => m.index);
}

if (process.argv.includes('--selftest')) {
  const cases = [
    ['| 9.1 | item | **M** | nothing |', 0, 'a well-formed row'],
    ['| 9.2 | item.| **M** | nothing |', 1, 'THE REAL SHAPE: a dropped space before the who cell'],
    ['| 9.3 | item ~~x~~| ~~M~~ | nothing |', 1, 'dropped space before a struck cell'],
    ['| 9.4 | regime `FAST|SLOW` here | **M** | nothing |', 0, 'A PIPE IN PROSE IS CONTENT — 7.40 really contains this'],
    ['| 9.5 | `a\\|b` grep alternation | **M** | nothing |', 0, 'an escaped pipe in a code span — 1.19 really contains this'],
    ['| 9.6 | item|notamarker | **M** | nothing |', 0, 'a bare pipe not opening a cell is not a delimiter'],
    ['| **Resource metering** | a row whose FIRST cell is bold | **M** | nothing |', 0,
     'THE LEADING DELIMITER IS NOT A DROPPED ONE — `(?<! )` matched this at position 0'],
  ];
  let bad = 0;
  for (const [line, want, why] of cases) {
    const got = droppedSpaces(line).length;
    const ok = got === want;
    if (!ok) bad++;
    console.log(`  ${ok ? 'PASS' : 'FAIL'}: ${why} -> expected ${want}, got ${got}`);
  }
  console.log(bad === 0
    ? '\nSELFTEST OK — the detector separates a dropped delimiter from a pipe in prose.'
    : `\n${bad} case(s) wrong.`);
  process.exit(bad === 0 ? 0 : 1);
}

const FILE = 'docs/open-work.md';
const ROW = /^\| (\d+\.\d+[a-z]?) \|/;
// The canonical header, and the reason four is the floor rather than a taste.
const CANONICAL = '| # | item | who | blocked on |';

const lines = readFileSync(FILE, 'utf8').split('\n');

const headerSeen = lines.some((l) => l.trim() === CANONICAL);

const rows = [];
for (const [n, line] of lines.entries()) {
  const m = line.match(ROW);
  if (!m) continue;
  const inner = line.replace(/^\| /, '').replace(/ \|\s*$/, '');
  const fields = inner.split(' | ').length;
  rows.push({ id: m[1], line: n + 1, fields, text: line });
}

const unreachable = rows.filter((r) => r.fields < 4);

console.log(`${FILE}: ${rows.length} row lines.`);
const byCount = new Map();
for (const r of rows) byCount.set(r.fields, (byCount.get(r.fields) ?? 0) + 1);
for (const k of [...byCount.keys()].sort((a, b) => a - b)) {
  const note = k < 4 ? '  <-- INVISIBLE to parseRow' : '';
  console.log(`  ${String(byCount.get(k)).padStart(3)} row(s) with ${k} field(s)${note}`);
}
console.log(`  ${rows.length - unreachable.length} reachable, ${unreachable.length} not.`);

if (!headerSeen) {
  console.log('');
  console.log(`WARNING: the canonical header was not found. Expected exactly:`);
  console.log(`  ${CANONICAL}`);
  console.log('If the table shape changed deliberately, change this script WITH it —');
  console.log('a row count that silently drops rows is the thing being prevented.');
}

if (unreachable.length === 0) {
  console.log('');
  console.log('OK — every row has the four columns the shared parser needs, so no row');
  console.log('is skipped by the gates built over this file.');
  process.exit(0);
}

console.log('');
console.log('UNREACHABLE ROWS — present in the file, invisible to every tool over it:');
for (const r of unreachable) {
  const at = droppedSpaces(r.text);
  const cause = at.length
    ? `dropped space before a delimiter at col ${at.map((i) => i + 1).join(', ')}`
    : 'no dropped delimiter found — the columns are genuinely absent';
  console.log(`  ${r.id.padEnd(7)} line ${String(r.line).padStart(5)}  ${r.fields} field(s), needs 4`);
  console.log(`  ${' '.repeat(7)}        ${cause}`);
  for (const i of at) console.log(`  ${' '.repeat(7)}        ...${r.text.slice(Math.max(0, i - 30), i)}[HERE]|${r.text.slice(i + 1, i + 20)}...`);
}
console.log('');
console.log(`The table is "${CANONICAL}". A row with three fields is missing one of`);
console.log('those columns — usually "who", merged into the item cell by a dropped');
console.log('pipe. Add the missing column rather than loosening the parser: the status');
console.log('column is read positionally, and a looser parser reports prose as a marker.');
console.log('');
console.log('This is NOT cosmetic. An unreachable row cannot be checked for a stale');
console.log('status (check-row-status), a dropped rationale (check-rationale-drift), a');
console.log('[D] without its consequence (check-decision-consequence), or staleness');
console.log('(report-row-staleness) — and those tools will keep printing a row count');
console.log('that looks like the file and is not.');
process.exit(1);
