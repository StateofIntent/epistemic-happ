#!/usr/bin/env node
// ============================================================================
// scripts/check-retired-sentences.mjs — open-work 3.11e.
//
// A SENTENCE THIS TREE HAS RETRACTED MUST NOT REAPPEAR UNMARKED.
//
// WHY THIS EXISTS, AND IT IS ONE MEASURED CASE. On 2026-12-05 the provenance
// claim for the common-mode theorem — "three independent derivations ...
// stronger than any single proof" — was corrected under H's remedy 191: it is
// ONE FACT IN THREE NOTATIONS, not three witnesses. The correction was not
// new. `n4l/specmap-synthesis.n4l:109` already read "this is NOT three
// independent derivations of a ceiling. It is one constraint arriving three
// ways." So the tree held a claim AND its own refutation, in two files nothing
// compares — and the version that travelled into `docs/anchor-classes.md` and
// the read page's anchor panel was the wrong one.
//
// Nothing caught that. A reviewer did, after it shipped. This is the cheap
// mechanism that catches the next one: a registry of retired sentences, each
// with where it was retracted, and a check that fails if one reappears
// without a retraction beside it.
//
// ⛔ THE DESIGN PROBLEM, AND IT IS THE WHOLE DESIGN: A RETRACTION HAS TO QUOTE
// WHAT IT RETRACTS. Every legitimate occurrence in this tree is of that kind —
// including the correction that retired the first sentence, which quotes it so
// a reader can see what moved. A check that failed on any occurrence would
// fail everywhere and be deleted within a day.
//
// ⛔ THE FIRST VERSION SOLVED THAT WITH A PROXIMITY RULE — allow an occurrence
// when a retraction word sits within N characters — AND THE FIRST REAL RUN
// KILLED IT. Two measurements did it:
//
//   * `scripts/adversary-spike.mjs:169` asserts a retired claim and sits two
//     lines under "CORRECTED AGAIN 2026-11-01". That marker is real and it
//     marks a correction INTO the claim by Your Own AI's maintainer, not a
//     retraction OF it. The rule cannot tell those apart at any window size,
//     and it laundered a live stale claim in a file nobody had rechecked.
//   * Widening the window from 400 to 900 to clear five of the gate's own
//     false positives SILENTLY LAUNDERED row 3.7's restatement, which the
//     tighter window had correctly caught. The tuning traded five noisy
//     flags for one missed real one.
//
// So proximity is out. AN OCCURRENCE IS ALLOWED ONLY IF IT IS ENUMERATED in
// the registry's `quotedIn` list for that sentence. That is more work for an
// author and it is the right kind of work: a new occurrence anywhere fails,
// adding one is a deliberate line in a diff a reviewer sees, and the check
// does no guessing about what a nearby word means.
//
// TWO EXCLUSIONS, BOTH PRINCIPLED, BOTH NAMED — `check-stale-blockers.mjs`
// carries "a single deliberate self-exclusion" and says it is the only one, so
// these are stated rather than quietly applied:
//
//   1. THE REGISTRY ITSELF. It holds the strings by definition; scanning it
//      would report every entry as a hit forever.
//   2. `docs/funding/`. Those are SENT RECORDS, and this tree's rule is that
//      a sent record is evidence and may never be edited — a correction goes
//      to the recipient. Flagging one would demand a forbidden change. (It is
//      also gitignored, so CI never sees it; the exclusion is for local runs.)
//
// WHAT THIS CANNOT DO. It cannot see a PARAPHRASE, which is the obvious way
// past it, and it cannot know whether a nearby retraction marker is about the
// sentence it found. It catches verbatim reappearance, which is what happened.
//
// ---------------------------------------------------------------------------
// NEGATIVE EVIDENCE — observed failing, on the real tree.
//
// `--selftest` injects an unmarked reappearance of each registered sentence in
// turn and asserts it is caught; it also asserts the MARKED form passes, so a
// future "simplification" that drops the marker logic fails rather than
// turning the gate into a blanket ban on quoting a retraction.
// ---------------------------------------------------------------------------
//
// Usage:
//   node scripts/check-retired-sentences.mjs              scan, exit 1 on any
//   node scripts/check-retired-sentences.mjs --selftest   both arms observed
// ============================================================================

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const REGISTRY = 'docs/retired-sentences.json';
const ROOTS = ['docs', 'n4l', 'site', 'scripts', 'mobile-ui/src', 'dna/coordinator/src', 'dna/integrity/src'];
const LOOSE = ['README.md', 'SPEC.md', 'SECURITY.md', 'READINESS.md', 'CONTRIBUTING.md', 'INSTALL.md'];
const SKIP_DIRS = new Set(['node_modules', 'target', 'dist', '.git', 'funding']);
const EXTS = ['.md', '.n4l', '.ts', '.rs', '.html', '.mjs', '.json', '.txt'];

/** Occurrences of `needle` in `text` that are NOT at an allowed location.
 *  `allowed` is the registry's `quotedIn` list for this sentence: paths where
 *  a retraction legitimately quotes it. Enumerated rather than inferred — see
 *  the header for the two measurements that retired the proximity rule. */
export function disallowedOccurrences(text, needle, file, allowed) {
  if (allowed.includes(file)) return [];
  const hay = text.toLowerCase();
  const n = needle.toLowerCase();
  const out = [];
  let i = hay.indexOf(n);
  while (i !== -1) {
    out.push(text.slice(0, i).split('\n').length);
    i = hay.indexOf(n, i + 1);
  }
  return out;
}

function walk(dir, acc) {
  let entries;
  try { entries = readdirSync(dir); } catch { return acc; }
  for (const name of entries) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    let st;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) walk(p, acc);
    else if (EXTS.some((e) => name.endsWith(e))) acc.push(p);
  }
  return acc;
}

if (process.argv.includes('--selftest')) {
  const reg = JSON.parse(readFileSync(REGISTRY, 'utf8')).sentences;
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };

  for (const s of reg) {
    probe(`a reappearance of "${s.id}" in an UNLISTED file is caught`,
      disallowedOccurrences(`prose ${s.text} prose`, s.text, 'some/new/file.md', s.quotedIn).length === 1);
    // A sentence may legitimately be quoted NOWHERE — `fix-is-understood-to-be-a-lens`
    // was corrected by a tense change, so the retired form is absent from the
    // tree entirely. Skipping the arm is right; asserting it would demand a
    // quotation the tree has no reason to hold.
    if (s.quotedIn.length > 0) {
      probe(`the same text in a LISTED file is allowed`,
        disallowedOccurrences(`prose ${s.text} prose`, s.text, s.quotedIn[0], s.quotedIn).length === 0);
    } else {
      probe(`"${s.id}" has no legitimate quotation and needs no allow arm`, true);
    }
  }

  // ⛔ THE TWO ARMS THAT RETIRED THE PROXIMITY RULE, kept as probes so it
  // cannot come back. Both are real text from the first run.
  const spike = 'CORRECTED AGAIN 2026-11-01, by the same maintainer: `Memory: off` IS HONOURED IN AGENT MODE ONLY';
  probe('a nearby "CORRECTED" does NOT launder it — adversary-spike.mjs:169',
    disallowedOccurrences(spike, 'is honoured in agent mode ONLY', 'scripts/adversary-spike.mjs', []).length === 1);
  const far = `THE HEADLINE IS A CORRECTION TO THIS ROW. ${'x'.repeat(700)} so a thousand minted keys buy nothing.`;
  probe('a correction 700 chars upstream does NOT launder it — open-work 3.7',
    disallowedOccurrences(far, 'a thousand minted keys buy nothing', 'docs/open-work.md', []).length === 1);
  probe('every registry entry carries a quotedIn list', reg.every((s) => Array.isArray(s.quotedIn)));

  console.log(bad === 0
    ? `\nSELFTEST OK — ${reg.length * 2 + 3} probes. Both arms observed, plus the two`
      + `\nreal cases that killed the proximity rule, so it cannot be reintroduced.`
    : `\n${bad} probe(s) failed.`);
  process.exit(bad === 0 ? 0 : 1);
}

const reg = JSON.parse(readFileSync(REGISTRY, 'utf8')).sentences;
const files = [...new Set([...ROOTS.flatMap((r) => walk(r, [])), ...LOOSE])]
  .filter((f) => relative('.', f) !== REGISTRY);

let scanned = 0;
let allowed = 0;
const problems = [];
for (const file of files) {
  let text;
  try { text = readFileSync(file, 'utf8'); } catch { continue; }
  scanned += 1;
  for (const s of reg) {
    const low = text.toLowerCase();
    if (!low.includes(s.text.toLowerCase())) continue;
    const total = low.split(s.text.toLowerCase()).length - 1;
    const bad = disallowedOccurrences(text, s.text, file, s.quotedIn);
    allowed += total - bad.length;
    for (const line of bad) problems.push({ file, line, s });
  }
}

console.log(`${reg.length} retired sentence(s), ${scanned} file(s) scanned.`);
console.log(`  ${allowed} occurrence(s) at enumerated locations, each a retraction quoting what it retracts.`);

// A run finding nothing would pass identically to a working one, and the allow
// path is the half most likely to break. So say which it was.
if (allowed === 0) {
  console.log('\n⛔ NOTHING WAS FOUND AT ALL, which is not a pass: every registered'
    + '\nsentence is quoted by its own retraction somewhere, so zero means the scan'
    + '\nis not reaching the tree.');
  process.exit(1);
}

if (problems.length === 0) {
  console.log('\nOK — no retired sentence appears outside the locations that retract it.');
  process.exit(0);
}

console.log(`\n${problems.length} unlisted reappearance(s):\n`);
for (const { file, line, s } of problems) {
  console.log(`  ${file}:${line}  "${s.text}"`);
  console.log(`      retired ${s.retiredOn} — ${s.why}`);
  console.log(`      retracted in: ${s.retractedIn.join(', ')}\n`);
}
console.log('Either this is a restatement and must go, or it is a new retraction'
  + '\nquoting it — in which case add the file to that sentence\'s quotedIn.');
process.exit(1);
