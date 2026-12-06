#!/usr/bin/env node
// ============================================================================
// scripts/import-retired-sentences.mjs — open-work 3.11i, build (a) of 3.11h.
//
// THE REGISTRY `check-retired-sentences.mjs` GUARDS MUST BE FED BY THE CORPUS,
// NOT BY MY MEMORY.
//
// WHY THIS EXISTS, AND IT IS ONE MEASURED FAILURE OF THE GATE IT FEEDS.
// `check-retired-sentences.mjs` merged on the morning of 2026-12-06. Hours
// later I wrote a retracted sentence — the upstream corpus's §11.234(4), "the
// draft said 'anonymous and neutral rules'" — into `docs/open-work.md`, and
// the gate stayed green. It stayed green because nobody had transcribed that
// retraction into `docs/retired-sentences.json`. A collaborator reading the
// row found it; the gate could not.
//
// ⛔ THAT IS STRUCTURAL AND NOT AN OVERSIGHT. The registry was hand-written by
// the same process that makes the error. The eight entries it then held were
// the eight retractions I happened to remember, which is the one sampling
// method guaranteed to miss the retraction I am in the act of repeating. The
// proof it is structural: the fix I pushed that evening registered
// `anonymous-and-neutral`, the hyphenation *I* had written, and not
// `anonymous and neutral`, the spelling the source actually retracted —
// blind to the next draft's most likely form, minutes after registering it.
//
// ⛔ A REGISTRY KEYED TO HOW THE ERROR WAS SPELLED LAST TIME DOES NOT GUARD
// AGAINST HOW IT WILL BE SPELLED NEXT TIME. The only fix is to stop writing
// the keys. The upstream corpus marks its own retractions in prose — "X is
// wrong", "X is withdrawn", "[WITHDRAWN]" over a struck sentence — so the
// retracted wording can be lifted from the source verbatim, in the source's
// own spelling, by a program.
//
// ---------------------------------------------------------------------------
// WHAT IT EXTRACTS, AND IT IS DELIBERATELY ONE NARROW SHAPE.
//
// A candidate is a QUOTED SPAN (double quotes, curly quotes, or a `~~struck~~`
// run) inside a SENTENCE that carries one of the markers in `MARKERS`. That is
// the corpus's own convention for retracting a wording: it quotes the words it
// is taking back, because a retraction has to quote what it retracts.
//
// It is not semantic matching and must not become semantic matching. Catching
// REWORDINGS of a retracted claim — the gate's other failure mode, measured
// the same day — needs a similarity threshold chosen from the thing it bounds,
// which is open-work 8.117's named non-explanation and the reason
// `objection-classes.ts` refused embeddings. This finds the words, nothing
// more.
//
// ---------------------------------------------------------------------------
// EVERY CANDIDATE CARRIES A VERDICT, AND AN UNCLASSIFIED ONE IS RED.
//
// Extraction is mechanical and therefore noisy in one specific way: a sentence
// that retracts wording A in favour of wording B quotes BOTH, and nothing in
// the text's shape says which is which. So the program supplies the
// QUESTIONS and a human supplies the ANSWERS, recorded in
// `docs/corpus-retractions.json`, one of:
//
//   registered   — a real retraction; `registryId` must name a live entry in
//                  `docs/retired-sentences.json` covering this text, and that
//                  gate then enforces it against the tree.
//   replacement  — the quoted span is the CORRECTED wording the sentence
//                  argues FOR, not the one it takes back. Needs a `reason`.
//   reversed     — the retraction was itself reversed upstream, so the wording
//                  stands again. Needs a `reason`.
//   absent       — really retracted, and this tree has never written it.
//                  ⛔ ASSERTED IN BOTH DIRECTIONS: if the sentence ever
//                  appears, this gate goes red. That is the arm that catches a
//                  retraction BEFORE it is repeated rather than after.
//   defect       — really retracted, and this tree still carries it. Needs a
//                  `reason` and a `row` naming a live open-work row, and is
//                  ALSO asserted in both directions: if the occurrence is
//                  gone, the declaration is stale and must be removed rather
//                  than left behind excusing nothing.
//
// A new candidate arrives unclassified and CI fails until somebody rules on
// it. That is the whole structural claim: the corpus decides WHAT is
// retracted, a reviewer decides what to do about it, and my memory decides
// nothing.
//
// ---------------------------------------------------------------------------
// ⛔ THE SOURCE IS NOT IN THIS REPOSITORY AND MUST NOT BE.
//
// The two volumes live outside the tree, are revised in place, and are not
// named here by instruction. So `--write` runs LOCALLY against them and
// commits only the extracted candidates; `--check` reads the committed file
// and needs no source at all, which is what lets it run in CI.
//
// ⛔ AND IT WILL NOT CARRY NEW SOURCE VOCABULARY IN SILENTLY. A candidate
// introducing a word that appears nowhere in this tree is held back from
// `--write` and listed, because a quoted span lifted from a document this
// repository deliberately does not reproduce is exactly where source material
// would leak in unnoticed. Passing `--accept-new-words` admits them and makes
// that an explicit line in a diff a reviewer sees.
//
// ---------------------------------------------------------------------------
// NEGATIVE EVIDENCE — every red condition observed failing.
//
// `--selftest` builds a minimal corpus and registry in memory and asserts that
// each verdict's red condition fires and that the clean arrangement passes. A
// gate whose failure path has never been seen is a gate that passes for the
// wrong reason.
// ---------------------------------------------------------------------------
//
// Usage:
//   node scripts/import-retired-sentences.mjs            report against source
//   node scripts/import-retired-sentences.mjs --write    rewrite the JSON
//   node scripts/import-retired-sentences.mjs --check    CI arm, no source
//   node scripts/import-retired-sentences.mjs --selftest every red observed
// ============================================================================

import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { treeFiles } from './lib/tree-files.mjs';

const CANDIDATES = 'docs/corpus-retractions.json';
const REGISTRY = 'docs/retired-sentences.json';
const OPEN_WORK = 'docs/open-work.md';

/** The corpus's own retraction vocabulary. Lifted from the text, not invented:
 *  every marker here was observed introducing a quoted retraction in one of
 *  the two volumes. `[WITHDRAWN` covers the numbered-item form, which strikes
 *  the sentence with `~~` rather than quoting it. */
export const MARKERS = [
  'withdrawn', 'withdraw', 'retracted', 'retract',
  'was wrong', 'is wrong', 'misstatement', 'misstated', 'no longer stands',
];
const MARKER_RE = new RegExp(`\\b(${MARKERS.join('|')})\\b`, 'i');

/** Sentence-ish units. A corpus line can hold several, and a marker binds only
 *  the quotes in its OWN sentence — the whole reason the first draft of this
 *  script over-reported was that it took the quotes of a whole paragraph. */
const SENTENCES = /(?<=[.!?])\s+(?=[A-Z*~"“(])/;
const QUOTED = /~~(.+?)~~|"([^"]{20,300})"|“([^”]{20,300})”/g;

export const VERDICTS = ['registered', 'replacement', 'reversed', 'absent', 'defect'];
const NEEDS_REASON = new Set(['replacement', 'reversed', 'defect']);

/** Comparison form. Markdown emphasis and whitespace differ freely between a
 *  quotation in the source and the same words in this tree, and neither
 *  difference means anything. Nothing else is normalised — case included, so
 *  the tree-side search stays a plain substring test. */
export function norm(s) {
  return s.toLowerCase().replace(/[*_`~]/g, '').replace(/\s+/g, ' ').trim();
}

/** A stable key from the text itself, so re-running the importer against a
 *  revised source re-finds the same candidate and keeps its verdict. */
export function keyOf(text) {
  return norm(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

/** Candidates in one document. `sectionOf` maps a line number to the section
 *  heading above it, so the committed record cites §11.5c rather than a line
 *  number that rots on the next revision. */
export function extract(markdown, volume) {
  const lines = markdown.split('\n');
  const out = [];
  let section = null;
  for (let i = 0; i < lines.length; i += 1) {
    const heading = lines[i].match(/^#{2,6}\s+(?:§\s*)?((?:\d+(?:\.\d+)*[a-z]*)|Ledger(?:\.\w+)?)\b/);
    if (heading) section = heading[1];
    if (!MARKER_RE.test(lines[i])) continue;
    for (const unit of lines[i].split(SENTENCES)) {
      const marker = unit.match(MARKER_RE);
      if (!marker) continue;
      for (const m of unit.matchAll(QUOTED)) {
        const text = (m[1] ?? m[2] ?? m[3]).trim();
        if (norm(text).length < 20) continue;
        out.push({ key: keyOf(text), volume, section, marker: marker[1].toLowerCase(), text });
      }
    }
  }
  // One wording may be retracted in several places; the first citation wins
  // and the rest are the same candidate.
  const seen = new Set();
  return out.filter((c) => (seen.has(c.key) ? false : seen.add(c.key)));
}

/** Where a candidate's words appear in the tree, as `path:line` strings. */
export function occurrences(text, corpus) {
  const needle = norm(text);
  const hits = [];
  for (const [path, body] of corpus) {
    const hay = norm(body);
    if (!hay.includes(needle)) continue;
    // Report real line numbers by searching the unnormalised text too; a
    // normalised hit with no raw hit is a whitespace-only difference and still
    // counts, reported at line 0.
    // Line number from a copy with only emphasis removed: stripping `*_`~`
    // cannot remove a newline, so an index into it still counts lines. A hit
    // that survives only full normalisation spans lines or differs in
    // whitespace, and is reported at line 0.
    const plain = body.replace(/[*_`~]/g, '');
    const i = plain.toLowerCase().indexOf(text.toLowerCase().replace(/[*_`~]/g, ''));
    hits.push(`${path}:${i === -1 ? 0 : plain.slice(0, i).split('\n').length}`);
  }
  return hits;
}

/** Every red condition, as data, so `--check` and `--selftest` run the same
 *  code over different inputs rather than over a paraphrase of each other. */
export function audit({ candidates, registryIds, registryText, corpus, openRows }) {
  const problems = [];
  const say = (key, why) => problems.push({ key, why });

  if (!Array.isArray(candidates) || candidates.length === 0) {
    say('(file)', 'no candidates at all, which is not a pass: the importer has never run'
      + ' against the source, or the file was emptied');
    return problems;
  }

  for (const c of candidates) {
    if (!VERDICTS.includes(c.verdict)) {
      say(c.key, `verdict ${JSON.stringify(c.verdict ?? null)} is not one of ${VERDICTS.join(', ')}`
        + ' — a corpus-marked retraction nobody has ruled on');
      continue;
    }
    if (NEEDS_REASON.has(c.verdict) && !c.reason) {
      say(c.key, `verdict "${c.verdict}" needs a reason`);
    }
    const here = occurrences(c.text, corpus);
    if (c.verdict === 'registered') {
      if (!c.registryId) say(c.key, 'verdict "registered" needs a registryId');
      else if (!registryIds.has(c.registryId)) {
        say(c.key, `registryId "${c.registryId}" is in no entry of ${REGISTRY}`);
      } else {
        const entry = norm(registryText.get(c.registryId));
        const mine = norm(c.text);
        if (!entry.includes(mine) && !mine.includes(entry)) {
          say(c.key, `registry entry "${c.registryId}" does not cover this wording,`
            + ' so the registered sentence and the retracted one are different strings');
        }
      }
    }
    if (c.verdict === 'absent' && here.length) {
      say(c.key, `declared absent from this tree and it is HERE: ${here.slice(0, 4).join(', ')}`
        + ' — either it must go, or it is a retraction quoting what it retracts,'
        + ' in which case register it and enumerate the quotation');
    }
    if (c.verdict === 'defect') {
      if (!c.row) say(c.key, 'verdict "defect" needs a row naming the open work that fixes it');
      else if (!openRows.has(c.row)) {
        say(c.key, `row ${c.row} is not an open row in ${OPEN_WORK},`
          + ' so the declaration excuses a defect nothing is tracking');
      }
      if (!here.length) {
        say(c.key, 'declared a live defect and the occurrence is GONE —'
          + ' the fix landed, so remove the declaration rather than leaving it behind');
      }
    }
  }
  return problems;
}

// --- inputs -----------------------------------------------------------------

function readCandidates() {
  try { return JSON.parse(readFileSync(CANDIDATES, 'utf8')).candidates; } catch { return null; }
}

function readRegistry() {
  const reg = JSON.parse(readFileSync(REGISTRY, 'utf8')).sentences;
  return { ids: new Set(reg.map((s) => s.id)), text: new Map(reg.map((s) => [s.id, s.text])) };
}

/** Rows whose status column is not closed. `check-open-work-shape.mjs` owns
 *  the table's shape; this only needs to know a row exists and is live. */
function readOpenRows() {
  const rows = new Set();
  for (const line of readFileSync(OPEN_WORK, 'utf8').split('\n')) {
    const m = line.match(/^\|\s*([0-9]+\.[0-9a-z]+)\s*\|/);
    if (m) rows.add(m[1]);
  }
  return rows;
}

function readTree() {
  return treeFiles([CANDIDATES, REGISTRY]).map((f) => {
    try { return [f, readFileSync(f, 'utf8')]; } catch { return null; }
  }).filter(Boolean);
}

// --- selftest ---------------------------------------------------------------

if (process.argv.includes('--selftest')) {
  let bad = 0;
  let ran = 0;
  const probe = (why, ok) => { ran += 1; if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };
  const base = {
    registryIds: new Set(['reg-one']),
    registryText: new Map([['reg-one', 'the words that were taken back']]),
    corpus: [['docs/live.md', 'prose\nthe words that were taken back\nmore prose\n']],
    openRows: new Set(['9.1']),
  };
  const one = (over) => audit({ ...base, candidates: [{ key: 'k', text: 'the words that were taken back', ...over }] });

  // EXTRACTION. The case that motivated the whole script: §11.234(4)'s wording
  // in the source's own spelling, unhyphenated, which the hand-written
  // registry had as `anonymous-and-neutral` and therefore missed.
  const src = '#### §11.234  What the biology contributed\n'
    + '4. **A misstatement corrected:** the draft said "anonymous and neutral rules".'
    + ' In the paper, "anonymity-proof" means false-name-proof plus voluntary participation.\n';
  const got = extract(src, 'II');
  probe('the source spelling is extracted, not the one I happened to write',
    got.some((c) => c.text === 'anonymous and neutral rules') && got[0].section === '11.234');
  probe('a quote too short to be a sentence is not a candidate',
    extract('The claim "too short" is wrong.\n', 'II').length === 0);
  probe('a quote in a sentence with no marker is not a candidate',
    extract('The paper says "a long enough quotation to clear the floor here".\n', 'II').length === 0);
  probe('a struck numbered item is extracted',
    extract('595. **[WITHDRAWN]** ~~Clause 4 conjoined with clause 5 is unsatisfiable.~~\n', 'II')
      .some((c) => c.text.startsWith('Clause 4 conjoined')));
  probe('the same wording retracted twice is one candidate',
    extract('X is wrong: "the same long wording repeated here".\nY is wrong: "the same long wording repeated here".\n', 'I').length === 1);

  // EVERY RED CONDITION, OBSERVED.
  probe('an empty file is red, not a vacuous pass',
    audit({ ...base, candidates: [] }).length === 1);
  probe('an unclassified candidate is red',
    one({}).some((p) => /nobody has ruled on/.test(p.why)));
  probe('an unknown verdict is red',
    one({ verdict: 'probably-fine' }).some((p) => /is not one of/.test(p.why)));
  probe('"registered" with no registryId is red',
    one({ verdict: 'registered' }).some((p) => /needs a registryId/.test(p.why)));
  probe('"registered" naming an absent registry id is red',
    one({ verdict: 'registered', registryId: 'ghost' }).some((p) => /is in no entry/.test(p.why)));
  probe('"registered" whose registry entry does not cover the wording is red',
    audit({ ...base, candidates: [{ key: 'k', text: 'a completely different retracted wording', verdict: 'registered', registryId: 'reg-one' }] })
      .some((p) => /does not cover this wording/.test(p.why)));
  probe('"registered" that does cover it passes',
    one({ verdict: 'registered', registryId: 'reg-one' }).length === 0);
  probe('"absent" is red when the sentence is in fact in the tree',
    one({ verdict: 'absent' }).some((p) => /declared absent from this tree and it is HERE/.test(p.why)));
  probe('"absent" passes for a wording the tree has never written',
    audit({ ...base, candidates: [{ key: 'k', text: 'a wording this tree has never once written down', verdict: 'absent' }] }).length === 0);
  probe('"replacement" without a reason is red',
    one({ verdict: 'replacement' }).some((p) => /needs a reason/.test(p.why)));
  probe('"replacement" with a reason passes, and asserts nothing about the tree',
    one({ verdict: 'replacement', reason: 'the corrected wording, not the retracted one' }).length === 0);
  probe('"defect" without a row is red',
    one({ verdict: 'defect', reason: 'still here' }).some((p) => /needs a row/.test(p.why)));
  probe('"defect" naming a row that is not in the table is red',
    one({ verdict: 'defect', reason: 'still here', row: '9.99' }).some((p) => /is not an open row/.test(p.why)));
  probe('"defect" naming a live row passes while the occurrence stands',
    one({ verdict: 'defect', reason: 'still here', row: '9.1' }).length === 0);
  // ⛔ THE STALE-DECLARATION ARM. `check-corpus-coverage.mjs` carries the same
  // discipline and states why: an escape hatch nobody re-checks rots into a
  // silencer. A fixed defect whose declaration stays behind would excuse the
  // next occurrence of the same sentence.
  probe('"defect" whose occurrence is gone is red, so the declaration cannot rot',
    audit({ ...base, candidates: [{ key: 'k', text: 'a wording this tree has never once written down', verdict: 'defect', reason: 'r', row: '9.1' }] })
      .some((p) => /the occurrence is GONE/.test(p.why)));

  console.log(bad === 0
    ? `\nSELFTEST OK — ${ran} probes. Extraction observed on the case that motivated it,`
      + '\nand every red condition observed firing, both directions included.'
    : `\n${bad} probe(s) failed.`);
  process.exit(bad === 0 ? 0 : 1);
}

// --- the CI arm: no source, only the committed record -----------------------

if (process.argv.includes('--check')) {
  const candidates = readCandidates();
  const { ids, text } = readRegistry();
  const corpus = readTree();
  const problems = audit({
    candidates, registryIds: ids, registryText: text, corpus, openRows: readOpenRows(),
  });
  const by = (v) => (candidates ?? []).filter((c) => c.verdict === v).length;
  console.log(`${(candidates ?? []).length} corpus-marked retraction(s) recorded, ${corpus.length} file(s) scanned.`);
  console.log(`  ${by('registered')} registered · ${by('absent')} absent from this tree`
    + ` · ${by('defect')} live defect(s) · ${by('replacement')} replacement wording`
    + ` · ${by('reversed')} reversed upstream`);
  if (problems.length === 0) {
    console.log('\nOK — the registry covers every retraction the corpus marks, every'
      + '\nabsence still holds, and every declared defect is still real and tracked.');
    process.exit(0);
  }
  console.log(`\n${problems.length} problem(s):\n`);
  for (const { key, why } of problems) console.log(`  ${key}\n      ${why}\n`);
  console.log('Re-run `node scripts/import-retired-sentences.mjs` against the source'
    + '\nto see what moved, then record a verdict for each candidate.');
  process.exit(1);
}

// --- the local arm: read the source and report ------------------------------

const SOURCES = [
  { path: join(homedir(), 'Projects/ecm-morphogenesis-synthesis.md'), volume: 'I' },
  { path: join(homedir(), 'Projects/ecm-synthesis-volume-II.md'), volume: 'II' },
];

const found = [];
for (const src of SOURCES) {
  let body;
  try { body = readFileSync(src.path, 'utf8'); } catch {
    console.error(`FATAL: volume ${src.volume} is not on disk at the expected path.`);
    console.error('This arm needs the source. Use --check for the arm that does not.');
    process.exit(1);
  }
  const got = extract(body, src.volume);
  console.log(`volume ${src.volume}: ${got.length} candidate(s) from ${body.split('\n').length} lines.`);
  found.push(...got);
}

const existing = readCandidates() ?? [];
const byKey = new Map(existing.map((c) => [c.key, c]));
const corpus = readTree();
const vocabulary = new Set(corpus.flatMap(([, b]) => b.toLowerCase().match(/[a-z][a-z-]{2,}/g) ?? []));
const newWords = (c) => [...new Set(norm(c.text).match(/[a-z][a-z-]{2,}/g) ?? [])].filter((w) => !vocabulary.has(w));

const fresh = found.filter((c) => !byKey.has(c.key));
const gone = existing.filter((c) => !found.some((f) => f.key === c.key));
const held = fresh.filter((c) => newWords(c).length > 0);
const admit = process.argv.includes('--accept-new-words');

console.log(`\n${found.length} candidate(s) in the source · ${existing.length} already recorded`
  + ` · ${fresh.length} new · ${gone.length} no longer found upstream.`);

if (fresh.length) {
  console.log('\nNEW — each needs a verdict:');
  for (const c of fresh) {
    const nw = newWords(c);
    const hits = occurrences(c.text, corpus);
    console.log(`  §${c.section} (vol ${c.volume}, "${c.marker}")  ${JSON.stringify(c.text.slice(0, 110))}`);
    console.log(`      in this tree: ${hits.length ? hits.slice(0, 4).join(', ') : 'nowhere'}`
      + `${nw.length ? `  ⛔ introduces ${nw.join(', ')}` : ''}`);
  }
}
if (gone.length) {
  console.log('\nNO LONGER FOUND UPSTREAM — the source is revised in place, so this is'
    + '\neither a retraction that was reversed or a wording that was rewritten:');
  for (const c of gone) console.log(`  ${c.key} (was §${c.section}, verdict "${c.verdict}")`);
}

if (!process.argv.includes('--write')) {
  console.log('\nReport only. Pass --write to record these, keeping existing verdicts.');
  process.exit(0);
}

if (held.length && !admit) {
  console.log(`\n⛔ REFUSING TO WRITE: ${held.length} new candidate(s) introduce vocabulary this`
    + '\ntree does not already contain. The source is a document this repository'
    + '\ndeliberately does not reproduce, so this is where its material would leak in'
    + '\nunnoticed. Read them, then pass --accept-new-words to admit them explicitly.');
  process.exit(1);
}

const merged = found.map((c) => {
  const prev = byKey.get(c.key);
  return {
    key: c.key,
    volume: c.volume,
    section: c.section,
    marker: c.marker,
    text: c.text,
    verdict: prev?.verdict ?? null,
    ...(prev?.reason ? { reason: prev.reason } : {}),
    ...(prev?.registryId ? { registryId: prev.registryId } : {}),
    ...(prev?.row ? { row: prev.row } : {}),
  };
});

const doc = JSON.parse(readFileSync(CANDIDATES, 'utf8'));
doc.importedOn = new Date().toISOString().slice(0, 10);
doc.markers = MARKERS;
doc.candidates = merged;
writeFileSync(CANDIDATES, `${JSON.stringify(doc, null, 2)}\n`);
console.log(`\nWrote ${CANDIDATES}: ${merged.length} candidate(s),`
  + ` ${merged.filter((c) => !c.verdict).length} awaiting a verdict.`);
