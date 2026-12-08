#!/usr/bin/env node
// ============================================================================
// scripts/ecm-to-n4l.mjs — the ECM morphogenesis synthesis as N4L, GENERATED.
//
// THE SOURCE IS 544,000 WORDS AND 19,505 LINES, so it cannot be transcribed by
// hand or read whole into anyone's head. It is also heavily structured, and the
// structure is what carries the findings:
//
//   1,163 headings, 685 with a parseable section id (11.19a, 2.4b, Ledger.0)
//   5,074 § cross-references, 4,867 resolving to a real heading
//   941 item references, 287 remedy references, 22 conclusion references
//
// SO THE HEADINGS ARE THE FINDINGS. The document states each result in its own
// heading — "11.19 The coordination cap's constant, measured — and a fourth
// anchor" — and then supports it with figures and a blockquote consequence.
// This parses that, not the prose: the heading is the claim, the first
// blockquote is the consequence, and the § references are the graph.
//
// WHY GENERATED. The source is revised IN PLACE — a withdrawn claim came back
// in the next revision, which is recorded in this repo's own notes — so any
// hand-written summary of it is stale the moment the file is touched.
// Regenerating and diffing shows which sections arrived, which changed their
// claim, and which lost or gained citations. That diff is the unit of
// iteration for n4l/ecm-synthesis.n4l.
//
//   node scripts/ecm-to-n4l.mjs [path] > n4l/ecm-findings.n4l
//
// WHAT IS DELIBERATELY NOT CARRIED. Tables, figures, equations and the body
// prose. They are the evidence for the headings, not additional findings, and
// including them would make the output longer than the source without making it
// more navigable. The blockquote consequence is carried because it is where the
// document says what a section CHANGES.
//
// Vocabulary: n4l/arrows-biology.sst — which must be MERGED into the six stock
// arrow files, not placed beside them. A seventh file is silently never read.
// ---------------------------------------------------------------------------

import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// --- THE SOURCE IS TWO VOLUMES, AND THEY NUMBER THEIR HEADINGS DIFFERENTLY ---
//
// Volume I closed to new findings on 2026-12-02 at 619,825 words; Volume II
// opened the same day and CONTINUES VOLUME I'S NUMBERING — next section
// §11.209, next item 568. So the two files are one corpus and must be
// generated into one graph: MEASURED 2026-12-04, Volume II carries 251 section
// references, 104 distinct, and 23 of those distinct targets live in Volume I.
// Generated separately, those 23 dangle.
//
// THE CONVENTIONS DIFFER IN TWO WAYS THAT EACH BREAK A NAIVE JOIN, and both
// were measured rather than guessed:
//
//   1. VOLUME II PREFIXES ITS IDS WITH `§` — `### §11.209  THE NINTH …`.
//      `idOf` anchors at the start of the title, so a `§` defeats it. Measured
//      on the unmodified parser: Volume II gave **7 ids out of 96 headings and
//      ZERO citation edges**, and exited 0. Every finding section §11.209-§11.230
//      and all 61 of their subsections were dropped by a clean run. That is item
//      592's hazard in a new costume — not an absent source this time but a
//      present one the parser could not see into.
//
//   2. VOLUME II'S `## 0.` … `## 6.` ARE DOCUMENT FURNITURE, NOT CHAPTERS.
//      "4. Conventions carried forward" is not §4. Volume I's 36 `## N.`
//      headings ARE its chapters. Those 7 furniture headings claim ids 0-6 and
//      collide head-on with Volume I's §1-§12 — and the collision check is
//      fatal by design, so an untreated join aborts instead of merging.
//
// Hence `markerRequired`: in Volume II an id counts only when the document
// marked it with `§`. This is per-volume because the CONVENTION is per-volume,
// which is a fact about the corpus and not a workaround.
const SOURCES = process.argv.length > 2
  ? process.argv.slice(2).map((path, i) => ({ path, volume: `${i + 1}`, markerRequired: i > 0 }))
  : [
    // Resolved from $HOME rather than hardcoded: the sources live outside the
    // repository (they are the author's, not this project's), the literal path
    // embedded a username in a PUBLIC repo for no benefit, and `homedir()` makes
    // the script run for anyone who has the two files in the same place.
    { path: join(homedir(), 'Projects/ecm-morphogenesis-synthesis.md'), volume: 'I', markerRequired: false },
    { path: join(homedir(), 'Projects/ecm-synthesis-volume-II.md'), volume: 'II', markerRequired: true },
  ];

/** A section id the document itself uses: 11.19a, 2.4b, 11.1-0, Ledger.0.
 *
 *  THE SUFFIXES ARE LOAD-BEARING AND A NARROWER PATTERN COLLIDES. A first
 *  version matched `\d+(?:\.\d+)*[a-z]?`, which reads "11.1-0" as "11.1" and
 *  gives two different sections the same alias — silently merging them in the
 *  citation graph. Measured: the narrow pattern produced duplicate ids, this
 *  one produces none over all 1,163 headings, and it also drops 32 false
 *  positives where a heading merely begins with a number. */
const ID_RE = /^(?:(§)\s?)?(Ledger(?:\.\w+)?|\d+(?:\.\d+)*(?:[a-z]+)?(?:-[\w]+)?)[.:]?\s/;
/** Returns {id, marked} — `marked` says the document itself wrote a `§`, which
 *  is what distinguishes a Volume II section from Volume II furniture. */
const idOf = (title) => {
  const m = `${title} `.match(ID_RE);
  return m ? { id: m[2], marked: Boolean(m[1]) } : { id: null, marked: false };
};

/** N4L is line-oriented with positional quoting, so a field cannot contain a
 *  double quote or a newline. Collapsed and substituted, never dropped. */
const n4l = (s, cap = 420) => {
  const t = String(s).replace(/\s+/g, ' ')
    .replace(/[`*_~]/g, '')              // markdown emphasis is not content
    .replace(/"/g, "'")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links to their text
    .trim();
  return t.length > cap ? `${t.slice(0, cap - 1)}…` : t;
};
const alias = (id) => `ecm_${id.replace(/[^\w]/g, '_')}`;
const pad = '     "                ';

// --- selftest ---------------------------------------------------------------
// WHY THIS EXISTS, AND IT IS NOT HYPOTHETICAL. This script had no selftest
// until 2026-12-04 — live-verify.yml's own comment said so — and on that day
// it was pointed at a new volume whose headings prefix their ids with `§`.
// `idOf` anchors at the start of the title, so the marker defeated it: the run
// took 7 ids from 96 headings, built ZERO citation edges, and EXITED 0. Worse,
// the output was byte-identical to the committed file, so the regenerate-and-
// diff discipline this file's header prescribes would have read a silent total
// loss as "nothing moved upstream" (docs/open-work.md row 8.114).
//
// So the floor below is the one assertion that would have caught it, and the
// three arms are the three ways the parser can be wrong about an id:
//
//   1. the marker is not recognised       → `§11.209` yields no id
//   2. the marker is not REQUIRED where it must be → furniture claims ids
//      0-6 and collides with Volume I's 36 chapters, which is fatal by design
//   3. a volume contributes implausibly few ids for its heading count
//
// Arm 3 is the one with a free parameter, and it is set LOW on purpose: a
// floor of 25% of headings would have failed the broken run at 7.3% and passes
// the real corpus at 60% (Volume I) and 81% (Volume II). It is a tripwire for
// total loss, not a quality bar.
//
// AND ONE HONEST LIMIT ON THE PROBES BELOW: THE ORIGINAL BREAK IS NO LONGER
// REPRODUCIBLE BY THIS PARSER, so arm 3's probes compare the recorded fractions
// rather than re-running the failure. With `§` now recognised, Volume II parses
// at 85 of 96 even with `markerRequired` off — the furniture is counted too —
// so no invocation of the fixed code yields 7 of 96 again. 7/96 is historical
// CALIBRATION, not a live trigger. What IS demonstrated on a real run is the
// floor's capability: a file whose headings use a convention the parser does
// not know (ids in brackets, say) gives 0 ids from 23 headings and the real
// path exits 1. Verified 2026-12-04. That is the distinction this repository's
// vacuous-green lesson asks for — the guard was observed firing on a real
// input, just not on the input that motivated it.
const MIN_IDED_FRACTION = 0.25;

if (process.argv.includes('--selftest')) {
  const t = [];
  const probe = (name, got, want) => t.push({ name, ok: got === want, got, want });

  // 1. the `§` marker is recognised, with and without a space
  probe('bare id parses', idOf('11.209  A TITLE').id, '11.209');
  probe('§-marked id parses', idOf('§11.209  A TITLE').id, '11.209');
  probe('§-with-space parses', idOf('§ 11.209  A TITLE').id, '11.209');
  probe('Ledger parses', idOf('Ledger.7  Canonical values').id, 'Ledger.7');
  probe('prose heading yields none', idOf('The standing constraint').id, null);

  // 2. `marked` discriminates, which is what the per-volume rule turns on
  probe('bare is not marked', idOf('4. Conventions carried forward').marked, false);
  probe('§-marked is marked', idOf('§11.230  Three signatures').marked, true);
  // ...so furniture is suppressed exactly when a marker is required
  const furniture = '4. Conventions carried forward';
  probe('furniture kept without the rule', idOf(furniture).id, '4');
  probe('furniture dropped under the rule',
    (idOf(furniture).marked ? idOf(furniture).id : null), null);

  // 3. the id floor fires on the historical break and passes the real corpus
  probe('floor fails the recorded 7-of-96 break', 7 / 96 >= MIN_IDED_FRACTION, false);
  probe('floor passes 78-of-96', 78 / 96 >= MIN_IDED_FRACTION, true);
  probe('floor passes 725-of-1203', 725 / 1203 >= MIN_IDED_FRACTION, true);

  for (const r of t) {
    console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} ${r.name}: ${JSON.stringify(r.got)}`
      + (r.ok ? '' : ` (want ${JSON.stringify(r.want)})`));
  }
  const bad = t.filter((r) => !r.ok);
  console.log('');
  console.log(bad.length
    ? `SELFTEST FAILED — ${bad.length} of ${t.length}`
    : `SELFTEST OK — ${t.length} probes. The marker arms run against the live parser;`
      + ' the floor arms compare recorded fractions, because the fix makes the original'
      + ' break unreproducible. The floor was separately observed exiting 1 on a real file'
      + ' using an unknown heading convention, which is what makes it non-vacuous.');
  process.exit(bad.length ? 1 : 0);
}

// --- parse the heading tree, one volume at a time ---------------------------
// Bodies are sliced WITHIN a volume. Slicing across the concatenation would
// give the last section of Volume I a body running to the end of Volume II.
const secs = [];
const perVolume = [];
for (const src of SOURCES) {
  const lines = readFileSync(src.path, 'utf8').split('\n');
  const here = [];
  for (let i = 0; i < lines.length; i += 1) {
    const m = lines[i].match(/^(#{1,6}) (.+)$/);
    if (!m) continue;
    const title = m[2].trim();
    const { id, marked } = idOf(title);
    // A CROSS-REFERENCE STUB IS NOT A SECTION. When content is relocated (e.g.
    // §11.312 moved to Part 5A, Theory of Mind), the source keeps the old
    // heading as a pointer — "*moved to …*" — so cross-references still
    // resolve, which means the SAME §id appears twice. The content-bearing
    // copy is authoritative; the stub carries no findings. Null its id so it
    // is neither emitted nor counted as a duplicate collision. Same posture as
    // the furniture skip: a heading with no body of its own is not a section.
    const isMovedStub = /\*?\bmoved to\b/i.test(title);
    here.push({
      line: i, depth: m[1].length, title, volume: src.volume, body: [],
      id: (src.markerRequired && !marked) || isMovedStub ? null : id,
    });
  }
  for (let s = 0; s < here.length; s += 1) {
    const end = s + 1 < here.length ? here[s + 1].line : lines.length;
    here[s].body = lines.slice(here[s].line + 1, end);
  }
  perVolume.push({ ...src, headings: here.length, ided: here.filter((h) => h.id).length });
  secs.push(...here);
}

// THE FLOOR, ON THE REAL PATH AND NOT ONLY IN THE SELFTEST — because the whole
// defect it guards against was a run that exited 0. A volume that contributes
// almost no ids has either changed its heading convention or is being parsed
// with the wrong rule, and in both cases the output is a silent near-total loss
// that a diff reads as "nothing moved upstream". Fatal rather than a warning:
// this script's output is committed, and a warning on stderr is not read.
for (const v of perVolume) {
  if (v.headings === 0) {
    console.error(`FATAL: ${v.path} has no headings at all — wrong file, or not markdown.`);
    process.exit(1);
  }
  const frac = v.ided / v.headings;
  if (frac < MIN_IDED_FRACTION) {
    console.error(`FATAL: volume ${v.volume} yielded ${v.ided} ids from ${v.headings} headings `
      + `(${(100 * frac).toFixed(1)}%), below the ${100 * MIN_IDED_FRACTION}% floor.`);
    console.error(`  ${v.path}`);
    console.error('  Almost nothing parsed. Either the heading convention changed — Volume II'
      + ' prefixes ids with §, which is why `markerRequired` exists — or this volume is being'
      + ' read under the wrong rule. See docs/open-work.md row 8.114.');
    process.exit(1);
  }
}

// Aliases must be unique or the citation graph silently merges sections, so a
// collision is fatal rather than first-wins.
const byId = new Map();
const collisions = [];
for (const s of secs) {
  if (!s.id) continue;
  if (byId.has(s.id)) collisions.push(s.id);
  else byId.set(s.id, s);
}
if (collisions.length) {
  console.error(`FATAL: ${collisions.length} duplicate section id(s): ${collisions.slice(0, 8).join(', ')}`);
  console.error('Two headings would share one N4L alias and their citations would merge.');
  process.exit(1);
}

// --- per-section extraction -------------------------------------------------
for (const s of secs) {
  const text = s.body.join('\n');
  // The consequence: the document's own convention is a blockquote, usually
  // bolded, saying what the section changes.
  const bq = s.body.find((l) => /^>\s*\*\*/.test(l)) ?? s.body.find((l) => /^>\s+\S/.test(l));
  s.consequence = bq ? n4l(bq.replace(/^>\s*/, '')) : '';
  // Cross-references OUT of this section, to ids that actually exist.
  s.cites = [...new Set([...text.matchAll(/§\s?(\d+(?:\.\d+)*[a-z]?)/g)].map((x) => x[1]))]
    .filter((r) => byId.has(r) && r !== s.id);
  s.items = [...new Set([...text.matchAll(/\bitems?\s+(\d+)/gi)].map((x) => x[1]))];
  s.remedies = [...new Set([...text.matchAll(/\bremed(?:y|ies)\s+(\d+)/gi)].map((x) => x[1]))];
  s.conclusions = [...new Set([...text.matchAll(/\bconclusions?\s+(13[a-z]+)/gi)].map((x) => x[1]))];
  // Verdict, by the document's own markers.
  s.retracted = /\bRETRACTED\b/.test(text) || /\bWITHDRAWN\b/.test(text);
  s.corrected = /\bCORRECTED\b|\bAMENDED\b|\bRESTATED\b/.test(text);
}

// citation fan-in, for the synthesis to reason over
const fanIn = new Map();
for (const s of secs) for (const c of s.cites) fanIn.set(c, (fanIn.get(c) ?? 0) + 1);

// --- emit -------------------------------------------------------------------
const out = [];
const named = secs.filter((s) => s.id);
out.push('# GENERATED by scripts/ecm-to-n4l.mjs — do not hand-edit.');
for (const v of perVolume) {
  // `~`-relative, so the generated file does not carry the builder's username.
  out.push(`# Source (volume ${v.volume}): ${v.path.startsWith(homedir()) ? v.path.replace(homedir(), '~') : v.path}`);
  out.push(`#   ${v.headings} headings, ${v.ided} with a section id`
    + `${v.markerRequired ? ' (a § marker required — see the header)' : ''}.`);
}
out.push(`# ${secs.length} headings, ${named.length} with a section id, `
  + `${[...new Set(secs.flatMap((s) => s.cites))].length} distinct cited sections.`);
out.push('# Analysis lives in n4l/ecm-synthesis.n4l, which back-references these');
out.push('# aliases; regenerate and diff when the source is revised in place.');
out.push('');
// ONE CHAPTER SHARED WITH n4l/ecm-synthesis.n4l, because the two are bundled
// into a single file before ingestion and a bundle declares one chapter.
//
// MEASURED, AND A FIRST READING OF THE SAME EXPERIMENT GOT IT WRONG: N4L
// aliases are FILE-scoped. Cross-file $alias references do not resolve however
// the files are chaptered — tested in both reference positions. So the split
// is for humans and diffs only, and sstorytime/bundle.sh concatenates the pair
// for N4L.
out.push('- biology');
out.push('');

/** Chapters: the document's own top-level grouping (§1..§12, Ledger). */
const group = (id) => (id.startsWith('Ledger') ? 'ledger' : id.split('.')[0]);
const groups = [...new Set(named.map((s) => group(s.id)))]
  .sort((a, b) => (a === 'ledger' ? -1 : b === 'ledger' ? 1 : Number(a) - Number(b)));

for (const g of groups) {
  const here = named.filter((s) => group(s.id) === g);
  if (!here.length) continue;
  const label = g === 'ledger' ? 'ledger' : `section ${g}`;
  out.push(`:: ${label} ::`);
  out.push('');
  for (const s of here) {
    // THE HEADING MINUS ITS OWN ID IS THE CLAIM — unless that leaves something
    // N4L cannot read as an item. "Ledger (maintained)" strips to
    // "(maintained)", and a value beginning with a parenthesis is parsed as a
    // RELATION, which the real binary rejects with "No such alias or \" 
    // reference exists to fill in". So a remainder that does not start with an
    // alphanumeric is discarded and the full heading is used, which is more
    // faithful anyway.
    const stripped = n4l(s.title.replace(/^(?:§\s?)?(Ledger(?:\.\w+)?|\d+(?:\.\d+)*(?:[a-z]+)?(?:-[\w]+)?)[.:]?\s*/, ''));
    const claim = /^[A-Za-z0-9]/.test(stripped) ? stripped : (n4l(s.title) || s.id);
    out.push(`@${alias(s.id)} "${claim}" (at section) "${s.id}"`);
    out.push(`${pad}(in volume) "${s.volume}"`);
    if (s.consequence) out.push(`${pad}(concludes) "${s.consequence}"`);
    out.push(`${pad}(has verdict) "${s.retracted ? 'carries a retraction' : s.corrected ? 'carries a correction' : 'standing'}"`);
    const fi = fanIn.get(s.id) ?? 0;
    if (fi >= 10) out.push(`${pad}(fan in) "${fi} sections cite this one"`);
    for (const it of s.items.slice(0, 6)) out.push(`${pad}(mentions item) "${it}"`);
    for (const r of s.remedies.slice(0, 4)) out.push(`${pad}(mentions remedy) "${r}"`);
    for (const c of s.conclusions.slice(0, 3)) out.push(`${pad}(mentions conclusion) "${c}"`);
    out.push('');
  }
}

out.push(':: the citation graph ::');
out.push('');
let edges = 0;
for (const s of named) {
  for (const c of s.cites) {
    const to = byId.get(c);
    if (!to || !to.id) continue;
    out.push(`$${alias(s.id)}.1 (cites) $${alias(to.id)}.1`);
    edges += 1;
  }
}
out.push('');
out.unshift(`# ${edges} citation edges between sections that both carry ids.`);

process.stdout.write(`${out.join('\n')}\n`);
