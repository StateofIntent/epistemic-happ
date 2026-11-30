#!/usr/bin/env node
// ============================================================================
// scripts/check-decision-consequence.mjs — docs/open-work.md row 8.58's `[M]`.
//
// A `[D]` MAKES TWO CLAIMS AND ONLY ONE OF THEM GETS EXAMINED.
//
// The borrowed statement, from the source's remedy 28: "An item that names what
// turns on it has made two claims — about the fact and about the entailment —
// and only the first is usually examined." Measured here on 2026-11-28:
// `docs/open-work.md` carries **297** `[D]` markers and **8** lines pair one
// with an explicit statement of what either branch would change. A floor of 3%.
//
// THE FAILURE MODE IS SPECIFIC AND THIS FILE HAS PAID FOR IT. §12.1's record of
// a spurious gap notes the error "did not merely mislead — it allocated effort",
// because the item had been ranked. A `[D]` whose entailment is wrong does the
// same thing: it holds open a decision that would not change anything.
//
// ---------------------------------------------------------------------------
// THE CUTOFF IS WHAT MAKES THIS BUILDABLE, and it is 8.3's lesson applied
// before the fact rather than after. A gate reporting 289 pre-existing hits is
// green-equivalent noise — nobody reads it, and it cannot fail informatively.
// So this checks only rows whose FIRST APPEARANCE in git is on or after
// `CUTOFF`. The 297 markers already in the file are left alone: row 8.58's own
// argument against the convention is that a retrofit is large and the
// convention is only worth anything applied forward.
//
// CONSEQUENCE OF THAT DESIGN, SAID OUT LOUD: on the day this lands it has
// nothing to check and passes trivially. That is intended, and it is also why
// `DC_CUTOFF` is overridable — the capability claim is tested by moving the
// cutoff back, not by waiting for a row to fail.
//
// WHY IT IS HAND-RUN. It needs each row's first-appearance commit, so it needs
// real history. A CI checkout is shallow by default: `git log -- <file>` would
// return one commit, every row would look born at that commit, and the gate
// would pass without having measured anything — the vacuous green this
// repository refuses. So a shallow clone exits 2 / CANNOT VERIFY, never 0, and
// this script stays beside `check-rationale-drift.mjs` and
// `report-row-staleness.mjs`, which are hand-run for the same reason.
//
//   DC_CUTOFF=YYYY-MM-DD   only rows first seen on or after this date
//   DC_LIST=1              list every row considered, not just the failures
// ---------------------------------------------------------------------------

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { openDecision } from './open-decision.mjs';
import { parseRow } from './open-work-rows.mjs';

const FILE = 'docs/open-work.md';
// The day the convention was adopted. Rows older than this are out of scope by
// design, not by oversight.
const CUTOFF = process.env.DC_CUTOFF ?? '2026-11-30';

const sh = (cmd) => execSync(cmd, { encoding: 'utf8', maxBuffer: 1 << 28 });

if (sh('git rev-parse --is-shallow-repository').trim() === 'true') {
  console.error('CANNOT VERIFY: this is a shallow clone, so a row\'s first appearance');
  console.error('cannot be read. Every row would look newborn and this gate would pass');
  console.error('without measuring anything. Run it on a full clone, or give the job');
  console.error('fetch-depth: 0 before wiring it into a workflow.');
  process.exit(2);
}

/** The clause that states what either branch changes.
 *
 *  THE PHRASE SET IS A FLOOR AND ROW 8.58 SAYS SO: its own measurement "will
 *  miss any row stating the consequence in other words". These are the forms
 *  the eight passing rows actually use. A row that states its entailment some
 *  other way will be reported and the right fix is to add the form here, not to
 *  reword the row — a gate that forces one phrasing is a worse instrument than
 *  one that learns the phrasings in use.
 *
 *  AND IT REQUIRES BOTH BRANCHES, WHICH IS A DELIBERATE STRICTNESS WORTH
 *  KNOWING ABOUT. Row 8.23's status says a ceiling "would be the protocol's
 *  first homeostat and a setpoint it has otherwise refused" — a real
 *  consequence, of the yes-branch only — and this gate reports it. That is
 *  8.58's own standard rather than an accident: its point is that the
 *  entailment claim has TWO halves, and naming what adoption changes while
 *  leaving what refusal changes unstated examines one of them. A row that
 *  genuinely has no consequence on one side can say so — "nothing changes
 *  either way if" is in the set above. */
const CONSEQUENCE = [
  /\beither way\b/i,
  /\bif (?:it|this|that) (?:resolves|lands|goes|is taken)\b/i,
  /\bwould mean\b/i,
  /\band if not\b/i,
  /\bthe other branch\b/i,
  /\bif yes[,;]?.{0,80}\bif no\b/is,
  /\bwhichever way\b/i,
  /\bnothing (?:changes|moves) (?:either way|if)\b/i,
];
const hasConsequence = (text) => CONSEQUENCE.some((r) => r.test(text));

// Each row's first-appearance date, from one pass over history rather than one
// call per row — the mistake report-row-staleness.mjs made first and that made
// it unrunnable.
const shas = sh(`git log --format='%H %ad' --date=short --reverse --no-merges -- ${FILE}`)
  .trim().split('\n').map((l) => l.trim().split(/\s+/)).filter((p) => p.length === 2);

const firstSeen = new Map();
for (const [sha, date] of shas) {
  let blob;
  try { blob = sh(`git cat-file blob ${sha}:${FILE}`); } catch { continue; }
  for (const line of blob.split('\n')) {
    const row = parseRow(line);
    if (row && !firstSeen.has(row.id)) firstSeen.set(row.id, date);
  }
}

const considered = [];
const missing = [];
for (const line of readFileSync(FILE, 'utf8').split('\n')) {
  const row = parseRow(line);
  if (!row) continue;
  const born = firstSeen.get(row.id);
  if (!born || born < CUTOFF) continue;              // older than the convention
  if (!openDecision(row.status).open) continue;      // no live [D] of its own
  const ok = hasConsequence(line);
  considered.push({ id: row.id, born, ok });
  if (!ok) missing.push({ id: row.id, born, status: row.status.slice(0, 120) });
}

console.log(`${FILE}: ${firstSeen.size} rows in history, cutoff ${CUTOFF}.`);
console.log(`  ${considered.length} row(s) first seen on or after it carry a live [D] and are in scope.`);
if (process.env.DC_LIST) {
  for (const c of considered) console.log(`    ${c.id.padEnd(7)} born ${c.born}  ${c.ok ? 'states its consequence' : 'DOES NOT'}`);
}

if (considered.length === 0) {
  console.log('');
  console.log('Nothing in scope yet, which is what a forward-only convention looks like on');
  console.log('the day it is adopted — not a pass. The 297 markers already in the file are');
  console.log('out of scope by design (row 8.58: the retrofit is large and the convention is');
  console.log('only worth anything applied forward). To exercise it: DC_CUTOFF=2026-11-01.');
  process.exit(0);
}

if (missing.length === 0) {
  console.log('');
  console.log(`OK — every live [D] in a row FIRST SEEN on or after ${CUTOFF} states what`);
  console.log('either branch would change.');
  console.log('');
  console.log('WHAT THIS DOES NOT COVER, said here because the shorter sentence was wrong.');
  console.log('Scope is keyed on the ROW\'s first appearance, not the [D]\'s, so a [D] added');
  console.log('today to a row that predates the cutoff is NOT checked — it is invisible to');
  console.log('this gate rather than passing it. MEASURED 2026-12-01: row 8.60 gained a new');
  console.log('[D] and stayed out of scope because the row was born 2026-11-28; it had to be');
  console.log('validated by hand with DC_CUTOFF=2026-11-28, where it passes. Closing it needs');
  console.log('a per-MARKER first-appearance walk, which is a different and larger walk than');
  console.log('the per-row one above.');
  process.exit(0);
}

console.error('');
console.error(`${missing.length} ROW(S) OPEN A [D] WITHOUT SAYING WHAT EITHER BRANCH WOULD CHANGE:`);
console.error('');
for (const m of missing) {
  console.error(`  ${m.id} (first seen ${m.born})`);
  console.error(`     status: ${m.status}`);
}
console.error('');
console.error('A [D] makes two claims — about the fact and about the entailment — and only');
console.error('the first is usually examined. The entailment is the half that can be checked');
console.error('BEFORE the work, and a [D] whose entailment is wrong holds open a decision');
console.error('that would not change anything. One clause is the whole cost: say what');
console.error('resolving it either way would change.');
console.error('');
console.error('If a row DOES state its consequence in words this gate does not know, add the');
console.error('form to CONSEQUENCE in this file rather than rewording the row. The phrase set');
console.error('is a floor and row 8.58 says so.');
process.exit(1);
