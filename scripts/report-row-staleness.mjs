#!/usr/bin/env node
// ============================================================================
// scripts/report-row-staleness.mjs — docs/open-work.md row 8.42's `[M]`.
//
// A ROW THAT GROWS WHILE ITS MARKER SHAPE NEVER MOVES IS ACCUMULATING, NOT
// PROGRESSING, AND NOTHING MEASURED THAT.
//
// WHY, IN THE ROW'S OWN TERMS. 8.42 borrows a source's closing audit: it counted
// "49 falsifiable items and no stopping rule". The same absence is here — §8
// gained eight rows in a single day and no row, document or script records
// whether that accumulation is the section working or the section asking the
// wrong kind of question. This report supplies the measurement that question
// needs and deliberately stops there: **it measures accumulation; it does not
// decide when to stop.** That half is 8.42's `[D]` and belongs to a human.
//
// WHAT A "STATUS SIGNATURE" IS, and it is narrower than the row's text. It is
// `statusSignature()` from `check-rationale-drift.mjs`, reused by import exactly
// as 8.42 asks: the set of `D`/`M`/`X` markers in the owner column plus whether
// anything in it is struck through. So the signature answers "did this row's
// PRIORITY move", not "did anybody edit it". A row whose prose doubles while its
// signature holds is the shape this looks for — the growth column makes that
// literal rather than implied.
//
// THE SIBLING AND THE DIRECTION. `check-rationale-drift.mjs` walks oldest-first
// and asks whether a REASON was removed while the priority survived it. This
// walks newest-first and asks how long a priority has stood. Same
// `git log --no-merges` spine — and that flag is load-bearing for the same
// reason it is there: a merge commit re-reports every change from the other
// side, so a signature change already seen would be seen again.
//
// A REPORT, NOT A GATE — ALWAYS EXITS ZERO, and that is not caution. There is no
// correct number of revisions for a row to hold its shape. 4.1 has waited on
// three answers from outside this repository since October and its stillness is
// honest; a §8 row still carrying `[D]` after twenty revisions may be the same
// or may be forgotten, and no threshold can tell those apart. Printing the
// distribution lets a reader see which, which is the most a script can do here.
//
//   RS_N=<n>      only list rows whose signature has held for N+ revisions
//   RS_TOP=<n>    how many rows to list (default 20)
// ---------------------------------------------------------------------------

import { execSync } from 'node:child_process';
import { parseRow, statusSignature } from './open-work-rows.mjs';

const FILE = 'docs/open-work.md';
const N = Number(process.env.RS_N ?? 1);
const TOP = Number(process.env.RS_TOP ?? 20);

const sh = (cmd) => execSync(cmd, { encoding: 'utf8', maxBuffer: 1 << 28 });

// Newest first. --no-merges for the sibling's reason, stated in the header.
const shas = sh(`git log --format=%H --no-merges -- ${FILE}`).trim().split('\n').filter(Boolean);
if (shas.length < 2) {
  console.error(`CANNOT RUN: ${shas.length} revision(s) of ${FILE} in history — nothing to compare.`);
  process.exit(2);
}

// Every date in ONE call. A date-per-row lookup was the first version and it
// made this unrunnable: ~200 rows against ~150 revisions is up to 30,000 git
// subprocesses, and it did not finish in two minutes.
const dates = new Map(
  sh(`git log --format='%H %ad' --date=short --no-merges -- ${FILE}`).trim().split('\n')
    .map((l) => l.trim().split(/\s+/)).filter((p) => p.length === 2),
);
const dateOf = (sha) => dates.get(sha) ?? '?';

/** Rows of the file at a revision, cached by BLOB id so that walking adjacent
 *  commits that did not touch the file re-reads nothing. The sibling's cache,
 *  for the sibling's reason. */
const blobCache = new Map();
function rowsAt(rev) {
  let oid;
  try {
    oid = sh(`git rev-parse ${rev}:${FILE} 2>/dev/null`).trim();
  } catch {
    return null;
  }
  if (blobCache.has(oid)) return blobCache.get(oid);
  const rows = new Map();
  for (const line of sh(`git cat-file blob ${oid}`).split('\n')) {
    const row = parseRow(line);
    if (row) rows.set(row.id, row);
  }
  blobCache.set(oid, rows);
  return rows;
}

const tip = rowsAt(shas[0]);
if (!tip) {
  console.error(`CANNOT RUN: ${FILE} is absent at ${shas[0]}.`);
  process.exit(2);
}

// ONE PASS OVER REVISIONS, NOT ONE PER ROW, and the difference is the whole
// difference between a report that runs and one that does not: each revision is
// read once and every still-held row is checked against it, so the git calls
// scale with history rather than with history times rows.
const tipSigs = new Map([...tip].map(([id, row]) => [id, statusSignature(row.status)]));
const active = new Map([...tip].map(([id, row]) => [id, { revisions: 0, last: row }]));
const held = [];

const finalize = (id, state, changeSha, bornHere) => {
  const row = tip.get(id);
  held.push({
    id,
    sig: tipSigs.get(id),
    revisions: state.revisions,
    bornHere,
    since: dateOf(changeSha),
    growth: row.justification.length - state.last.justification.length,
    length: row.justification.length,
  });
};

for (let i = 1; i < shas.length && active.size; i += 1) {
  const rows = rowsAt(shas[i]);
  for (const [id, state] of [...active]) {
    const prev = rows?.get(id);
    if (!prev) { finalize(id, state, shas[i - 1], true); active.delete(id); continue; }
    if (statusSignature(prev.status) !== tipSigs.get(id)) {
      finalize(id, state, shas[i - 1], false); active.delete(id); continue;
    }
    state.revisions += 1;
    state.last = prev;
  }
}
// Anything still active held its shape through the whole history.
for (const [id, state] of active) finalize(id, state, shas[shas.length - 1], true);

held.sort((a, b) => b.revisions - a.revisions || b.growth - a.growth);
const listed = held.filter((h) => h.revisions >= N);

console.log(`${FILE}: ${tip.size} rows at the tip, ${shas.length} non-merge revisions in history.`);
console.log('');
console.log(`  row      signature       revs  since       grew   len`);
for (const h of listed.slice(0, TOP)) {
  console.log(
    `  ${h.id.padEnd(7)}  ${h.sig.padEnd(14)}  ${String(h.revisions).padStart(4)}`
    + `  ${h.since}  ${(h.growth >= 0 ? `+${h.growth}` : String(h.growth)).padStart(6)}`
    + `  ${String(h.length).padStart(5)}${h.bornHere ? '  (since birth)' : ''}`,
  );
}
if (listed.length > TOP) console.log(`  … ${listed.length - TOP} more at ${N}+ revisions (RS_TOP to widen)`);
console.log('');

const revs = held.map((h) => h.revisions).sort((a, b) => a - b);
const median = revs[Math.floor(revs.length / 2)];
const sinceBirth = held.filter((h) => h.bornHere).length;
const grewWhileStill = held.filter((h) => h.revisions >= 1 && h.growth > 0);
const grewChars = grewWhileStill.reduce((n, h) => n + h.growth, 0);
// A SIGNATURE WITH NO MARKER CANNOT MOVE, SO "IT HELD STILL" SAYS NOTHING ABOUT
// IT — and this is not a hypothetical: the two largest accumulators in the file,
// 1.4 and 7.4, are both markerless and both grew by ~3,550 characters across
// every revision of their lives. Counting them beside rows whose `[D]` genuinely
// sat unmoved would be the vacuous-green shape in a report: a number that looks
// like evidence of stalling where there was never a priority to stall.
const markerless = (h) => h.sig.startsWith('|');
const stillGrewNoMarker = grewWhileStill.filter(markerless);

console.log('ACCUMULATION, WHICH IS WHAT THIS MEASURES.');
console.log(`  median revisions a row's signature has held: ${median}`);
console.log(`  rows whose signature has never changed since the row appeared: ${sinceBirth} of ${held.length}`);
console.log(`  rows that GREW while their signature held still: ${grewWhileStill.length}, by ${grewChars.toLocaleString('en-US')} characters`);
console.log(`    of those, ${stillGrewNoMarker.length} carry NO D/M/X marker at all, so "held still" is vacuous for them`);
console.log(`    (${grewWhileStill.length - stillGrewNoMarker.length} grew while a real marker sat unmoved — that is the figure 8.42's question needs)`);
console.log('');
console.log('WHAT THIS DOES NOT SAY, AND 8.42 IS EXPLICIT THAT IT MUST NOT. There is no');
console.log('correct number of revisions for a row to hold its shape. 4.1 has waited on');
console.log('answers from outside this repository since October and its stillness is');
console.log('honest. A markerless row cannot have a priority that failed to move, which');
console.log('is why those are counted separately above rather than folded in. A row that');
console.log('grew by a thousand characters while a real marker sat unmoved may be a');
console.log('question getting sharper, or a question nobody will answer,');
console.log('and the difference is not in the history. The stopping rule is 8.42’s [D].');
