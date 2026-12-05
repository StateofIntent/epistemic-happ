#!/usr/bin/env node
// ============================================================================
// scripts/check-defect-items.mjs — open-work 1.39.
//
// A DEFECT DECLARED IN A RESEARCH DOCUMENT MUST NAME THE ITEM THAT TRACKS IT.
//
// WHY THIS EXISTS, AND IT IS ONE MEASURED CASE RATHER THAN A CLASS SOMEBODY
// IMAGINED. `docs/sybil-cost-and-the-root-set.md` §3 is headed "Three defects
// found while costing it" and holds §3.1, §3.2 and §3.3. Row 3.7 cites "items
// 1.12, 1.13, 1.14". Three declared, three cited — and the MAPPING is wrong:
//
//   §3.1  min_attestations is not enforced      -> 1.12   named in its own text
//   §3.2  attestation is created by criticism   -> 1.13   named nowhere
//   §3.3  one critique promotes a sybil         -> NOTHING
//   --                                             1.14   maps to no section
//
// §3.3 therefore had no item, no gate and no owner for two months, and a fresh
// review re-derived it and reported it as new (row 1.39). **A COUNT CHECK
// PASSES THIS.** Three defects, three items, and the one that matters is
// missing. So this gate checks the MAPPING, which is the thing that failed,
// and the count only as a second arm.
//
// WHY THE TRIGGER IS THIS NARROW, AND THE WIDTH WAS MEASURED FIRST. Row 8.121
// recorded the opposite mistake: a bare `both`/`neither` trigger was proposed
// because "it would have flagged this sentence", and measurement showed it
// would also flag 1,562 others. The narrow form was the one that worked. So
// the width here was counted before it was chosen — headings in `docs/*.md`
// that DECLARE A COUNT OF DEFECTS:
//
//   defects   1       <- docs/sybil-cost-and-the-root-set.md:117, the real one
//   findings  1       <- inside open-work.md itself, which is excluded below
//   problems  0    issues  0    gaps  0
//
// One hit. A heading that declares a count of defects is a promise about a
// set, and this checks the promise. It does NOT hunt defect-shaped prose:
// that is the 1,562 shape, and there is no version of it worth shipping.
//
// WHY open-work.md IS EXCLUDED. It is the item list. A heading there does not
// point at an item; it IS one. Including it would demand that rows cite
// themselves.
//
// WHAT THIS CANNOT DO, said plainly because the gate reads as broader than it
// is. It cannot tell whether the item a section names is the RIGHT item — only
// that one is named and that it exists as a row. The §3.2 -> 1.13 mapping
// below was read by a person; nothing mechanical could have derived it. And it
// cannot see a defect that was never given a subsection under a declaring
// heading, which is why the count arm is here at all.
//
// ---------------------------------------------------------------------------
// NEGATIVE EVIDENCE — this gate has been watched failing, on the real tree.
//
// Its first run, before any fix, exited 1 and named exactly two sections:
//
//   docs/sybil-cost-and-the-root-set.md §3.2 names no item
//   docs/sybil-cost-and-the-root-set.md §3.3 names no item
//
// which is the live defect this file was written for plus its neighbour. The
// fix was to name 1.13 and 1.39 in those two sections. `--selftest` then
// injects each arm separately, so a later refactor that silences one arm is
// caught without needing the tree to be broken again.
// ---------------------------------------------------------------------------
//
// Usage:
//   node scripts/check-defect-items.mjs              audit docs/, exit 1 on any
//   node scripts/check-defect-items.mjs --selftest   every arm observed firing
// ============================================================================

import { readFileSync, readdirSync } from 'node:fs';
import { parseRow } from './open-work-rows.mjs';

const ITEM_LIST = 'docs/open-work.md';
const DOC_DIR = 'docs';

const COUNTS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};

/** A heading that declares a count of defects, e.g. "## 3. Three defects found". */
const DECLARING =
  /^(#{2,6})\s+(.*?\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)\s+(?:defects?|findings?|problems?|issues?|gaps?)\b.*)$/i;

/** A numbered subsection heading, e.g. "### 3.2 Attestation is created by criticism". */
const SUBSECTION = /^(#{2,6})\s+(\d+\.\d+[a-z]?)\s+(.*)$/;

/** Any heading, so a declaring section knows where it ends. */
const ANY_HEADING = /^(#{2,6})\s+/;

/** Item ids cited as items: "open-work 1.12", "items 1.12, 1.13 and 1.14", "row 8.3". */
const REF = /\b(?:open-work|items?|rows?)\s+(\d+\.\d+[a-z]?(?:\s*(?:,|and)\s*\d+\.\d+[a-z]?)*)/gi;

function refsIn(text) {
  const out = new Set();
  for (const m of text.matchAll(REF)) {
    for (const id of m[1].match(/\d+\.\d+[a-z]?/g) ?? []) out.add(id);
  }
  return [...out];
}

/**
 * Declaring sections in one document, each with its subsections and their refs.
 * Pure, so --selftest can run it over synthetic text.
 */
export function auditText(text) {
  const lines = text.split('\n');
  const sections = [];
  let open = null;

  const closeOpen = () => { if (open) { sections.push(open); open = null; } };

  for (const line of lines) {
    const heading = line.match(ANY_HEADING);
    const declaring = line.match(DECLARING);

    if (declaring) {
      closeOpen();
      const word = declaring[3].toLowerCase();
      open = {
        heading: declaring[2].trim(),
        level: declaring[1].length,
        declared: COUNTS[word] ?? Number(word),
        subs: [],
      };
      continue;
    }

    if (!open) continue;

    // A heading at or above the declaring level ends the section.
    if (heading && heading[1].length <= open.level) { closeOpen(); continue; }

    const sub = line.match(SUBSECTION);
    if (sub) { open.subs.push({ id: sub[2], title: sub[3].trim(), body: [] }); continue; }
    if (open.subs.length > 0) open.subs.at(-1).body.push(line);
  }
  closeOpen();

  for (const s of sections) for (const sub of s.subs) sub.refs = refsIn(sub.body.join('\n'));
  return sections;
}

/** The three arms, over one document's sections. `rowIds` is a Set of ids that exist. */
export function problemsFor(file, sections, rowIds) {
  const problems = [];
  for (const s of sections) {
    if (s.subs.length !== s.declared) {
      problems.push(`${file} "${s.heading}" declares ${s.declared} but holds ${s.subs.length} numbered subsection(s)`);
    }
    for (const sub of s.subs) {
      if (sub.refs.length === 0) {
        problems.push(`${file} §${sub.id} "${sub.title}" names no item — nothing in the item list tracks it`);
        continue;
      }
      for (const id of sub.refs) {
        if (!rowIds.has(id)) {
          problems.push(`${file} §${sub.id} names item ${id}, which is not a row in ${ITEM_LIST}`);
        }
      }
    }
  }
  return problems;
}

function rowIdsFrom(text) {
  const ids = new Set();
  for (const line of text.split('\n')) {
    const row = parseRow(line);
    if (row) ids.add(row.id);
  }
  return ids;
}

// --------------------------------------------------------------------------
if (process.argv.includes('--selftest')) {
  const rows = new Set(['1.12', '1.13']);
  const cases = [
    ['a section whose subsections each name a live item',
     '## 3. Two defects found\n\n### 3.1 A\n\nrecorded as open-work 1.12.\n\n### 3.2 B\n\nrecorded as open-work 1.13.\n', 0],
    ['ARM B, THE REAL SHAPE: a subsection naming no item',
     '## 3. Two defects found\n\n### 3.1 A\n\nrecorded as open-work 1.12.\n\n### 3.2 B\n\nno item here.\n', 1],
    ['ARM A: the declared count disagrees with the subsections',
     '## 3. Three defects found\n\n### 3.1 A\n\nopen-work 1.12.\n\n### 3.2 B\n\nopen-work 1.13.\n', 1],
    ['ARM C: an item named that is not a row',
     '## 3. One defect found\n\n### 3.1 A\n\nrecorded as open-work 9.99.\n', 1],
    ['THE COUNT-MATCHES TRAP, which is why this gate exists: 3 declared, 3 cited, one unmapped',
     '## 3. Three defects found\n\n### 3.1 A\n\nopen-work 1.12.\n\n### 3.2 B\n\nopen-work 1.13.\n\n### 3.3 C\n\nnothing.\n', 1],
    ['a heading with no declared count is not this gate\'s business',
     '## 3. Defects found while costing it\n\n### 3.1 A\n\nnothing.\n', 0],
    ['a sibling heading at the same level ends the section',
     '## 3. One defect found\n\n### 3.1 A\n\nopen-work 1.12.\n\n## 4. Other\n\n### 4.1 B\n\nnothing.\n', 0],
    ['prose that merely contains the word defect is not a declaration',
     'Three defects were mentioned in passing here.\n\n### 3.1 A\n\nnothing.\n', 0],
  ];
  let bad = 0;
  for (const [why, text, want] of cases) {
    const got = problemsFor('t.md', auditText(text), rows).length;
    const ok = got === want;
    if (!ok) bad += 1;
    console.log(`  ${ok ? 'PASS' : 'FAIL'}: ${why} -> expected ${want}, got ${got}`);
  }
  console.log(bad === 0
    ? '\nSELFTEST OK — all three arms observed firing, and three negative arms observed NOT firing.'
    : `\n${bad} case(s) wrong.`);
  process.exit(bad === 0 ? 0 : 1);
}

const rowIds = rowIdsFrom(readFileSync(ITEM_LIST, 'utf8'));
const files = readdirSync(DOC_DIR)
  .filter((f) => f.endsWith('.md') && `${DOC_DIR}/${f}` !== ITEM_LIST)
  .map((f) => `${DOC_DIR}/${f}`);

let declaring = 0;
let subs = 0;
const problems = [];
for (const file of files) {
  const sections = auditText(readFileSync(file, 'utf8'));
  declaring += sections.length;
  for (const s of sections) subs += s.subs.length;
  problems.push(...problemsFor(file, sections, rowIds));
}

console.log(`${files.length} doc(s) scanned, ${rowIds.size} item ids in ${ITEM_LIST}.`);
console.log(`  ${declaring} heading(s) declare a count of defects, over ${subs} numbered subsection(s).`);

if (declaring === 0) {
  // A zero-section pass is indistinguishable from a working one, which is the
  // vacuous green this repository refuses. Say so rather than printing OK.
  console.log('\nNOTHING TO CHECK — no heading declares a count of defects, so this run'
    + '\nasserts nothing. That is not the same as a pass.');
  process.exit(0);
}

if (problems.length === 0) {
  console.log('\nOK — every declared defect names an item that exists, and every'
    + '\ndeclared count matches the subsections under it.');
  process.exit(0);
}

console.log(`\n${problems.length} problem(s):\n`);
for (const p of problems) console.log(`  ${p}`);
console.log('\nA defect declared in a research document and tracked nowhere is invisible'
  + '\nto anyone reading the item list, which is how that file is read. Name the item'
  + '\nin the section, or open one.');
process.exit(1);
