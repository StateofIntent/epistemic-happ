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

const SRC = process.argv[2] ?? '/home/vqd/Projects/ecm-morphogenesis-synthesis.md';
const lines = readFileSync(SRC, 'utf8').split('\n');

/** A section id the document itself uses: 11.19a, 2.4b, 11.1-0, Ledger.0.
 *
 *  THE SUFFIXES ARE LOAD-BEARING AND A NARROWER PATTERN COLLIDES. A first
 *  version matched `\d+(?:\.\d+)*[a-z]?`, which reads "11.1-0" as "11.1" and
 *  gives two different sections the same alias — silently merging them in the
 *  citation graph. Measured: the narrow pattern produced duplicate ids, this
 *  one produces none over all 1,163 headings, and it also drops 32 false
 *  positives where a heading merely begins with a number. */
const idOf = (title) => (`${title} `.match(/^(Ledger(?:\.\w+)?|\d+(?:\.\d+)*(?:[a-z]+)?(?:-[\w]+)?)[.:]?\s/) ?? [])[1] ?? null;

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

// --- parse the heading tree -------------------------------------------------
const secs = [];
for (let i = 0; i < lines.length; i += 1) {
  const m = lines[i].match(/^(#{1,6}) (.+)$/);
  if (!m) continue;
  const title = m[2].trim();
  secs.push({ line: i, depth: m[1].length, title, id: idOf(title), body: [] });
}
// each section's body is everything up to the next heading
for (let s = 0; s < secs.length; s += 1) {
  const end = s + 1 < secs.length ? secs[s + 1].line : lines.length;
  secs[s].body = lines.slice(secs[s].line + 1, end);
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
out.push(`# Source: ${SRC}`);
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
    const stripped = n4l(s.title.replace(/^(Ledger(?:\.\w+)?|\d+(?:\.\d+)*(?:[a-z]+)?(?:-[\w]+)?)[.:]?\s*/, ''));
    const claim = /^[A-Za-z0-9]/.test(stripped) ? stripped : (n4l(s.title) || s.id);
    out.push(`@${alias(s.id)} "${claim}" (at section) "${s.id}"`);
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
