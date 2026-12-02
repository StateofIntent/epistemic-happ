#!/usr/bin/env node
// ============================================================================
// scripts/n4l-decay.mjs — read-time dormancy over the N4L biology notes, and
// the distillation that falls out of it.
//
// WHAT THIS IS. An immune-clearance pass rather than a delete: nothing is
// removed from any `.n4l` file, ever. A note that stops being used is marked
// DORMANT at read time and left out of the distilled set, and the full record
// stays where it was. The after-image is git — `scripts/ecm-to-n4l.mjs` is
// regenerated per revision, so the diff already carries what changed and when.
//
// WHY READ-TIME AND NOT WRITE-TIME. This is the architecture the protocol next
// door already settled on and it is not a style choice. `get_effective_conductance`
// computes decay when read and writes nothing, because Invariant 6 means
// nothing written can be taken back; and open-work row 3.8 researched exactly
// this question — can structural atrophy be a read-layer property — and
// concluded that a positive result is *reader-local dormancy, not removal*.
//
// ---------------------------------------------------------------------------
// WHY IT IS COUNT-DRIVEN AND NOT RATE-DRIVEN, which is the whole design
// ---------------------------------------------------------------------------
//
// The obvious implementation is a half-life: weight *= exp(-t/tau), drop below
// a cutoff. That is refused here, and the reason comes from the source being
// distilled.
//
//   Row 8.65: individuation never licenses a magnitude. A decay threshold IS a
//   magnitude, so it cannot be derived from the structure and must be declared.
//
//   Row 8.61: a COUNT is comparable between readers; a WEIGHT is not. A
//   tuned half-life therefore makes the distilled set reader-relative — two
//   readers with different taus distil different theories and neither is
//   canonical.
//
//   And the ECM source's own result is that biology protects counts, not
//   magnitudes. Applying its finding to the tool that reads it: drive the
//   filter by counts.
//
// So the two signals are both exact integers:
//
//   REINFORCEMENT  how many other notes cite this one (in-degree in the N4L
//                  graph). Citation is use; use is reinforcement.
//   PERSISTENCE    in how many committed revisions of its file the note has
//                  appeared. A note that has only ever existed in one revision
//                  has not yet had the chance to be cited, so it is exempt.
//
// A note is dormant when REINFORCEMENT < DECAY_MIN_CITES and PERSISTENCE >=
// DECAY_MIN_REVISIONS. No rate, no tuning constant with units, and both
// thresholds declared below and overridable so the report can be exercised.
//
// THE REPORT MUST BE ABLE TO FIRE. Row 8.60's lesson: a report that always says
// "dormant: 0" is green-equivalent noise. This one starts non-zero by
// construction — the ECM source has 158 sections nothing cites — and `--selftest`
// asserts monotonicity in both directions rather than asserting a fixed number.
//
//   node scripts/n4l-decay.mjs                 report + write the distillation
//   node scripts/n4l-decay.mjs --dry           report only
//   node scripts/n4l-decay.mjs --selftest      prove the filter can fire
//   DECAY_MIN_CITES=2 DECAY_MIN_REVISIONS=1 node scripts/n4l-decay.mjs
// ---------------------------------------------------------------------------

import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const FILES = [
  'n4l/specmap-findings.n4l',
  'n4l/specmap-synthesis.n4l',
  'n4l/ecm-findings.n4l',
  'n4l/ecm-synthesis.n4l',
];
const OUT = 'n4l/biology-distillation.n4l';

/** Declared, not derived — see the header. A note needs at least this many
 *  citations to stay awake. 1 means "something, anything, uses this". */
const MIN_CITES = Number(process.env.DECAY_MIN_CITES ?? 1);
/** A note must have survived this many committed revisions before dormancy can
 *  apply, so a newly added note is never cleared before it could be cited. */
const MIN_REVISIONS = Number(process.env.DECAY_MIN_REVISIONS ?? 2);
/** Band edges for the distilled file. ALSO DECLARED MAGNITUDES, and saying so
 *  matters: nothing in the structure derives them, so they are stated here in
 *  one place and nowhere else, overridable, and never tuned to make the output
 *  a pleasing length. */
const LOAD_BEARING = Number(process.env.DECAY_LOAD_BEARING ?? 10);
const REINFORCED = Number(process.env.DECAY_REINFORCED ?? 3);

const sh = (c) => execSync(c, { encoding: 'utf8', maxBuffer: 1 << 28 });

// --- read the notes ---------------------------------------------------------
/** @type {Map<string,{alias:string,claim:string,file:string,context:string,cites:Set<string>}>} */
const notes = new Map();
for (const file of FILES) {
  let context = '(none)';
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const ctx = line.match(/^:: (.+) ::$/);
    if (ctx) { context = ctx[1]; continue; }
    const head = line.match(/^@(\w+) "([^"]*)"/);
    if (head) {
      notes.set(head[1], {
        alias: head[1], claim: head[2], file, context,
        cites: new Set(), citeWeight: new Map(),
      });
      continue;
    }
  }
}

// Edges: every $alias.N appearing in RELATION position. In-string references
// inside evidence notes are prose and are not uses — N4L does not resolve them
// either, which is how that distinction was established.
const inDeg = new Map([...notes.keys()].map((k) => [k, 0]));
let subject = null;
for (const file of FILES) {
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const head = line.match(/^@(\w+) "[^"]*" \([a-z ]+\) (?:\$(\w+)\.\d+)?/);
    if (head) { subject = head[1]; if (head[2]) addEdge(subject, head[2]); continue; }
    const edge = line.match(/^\$(\w+)\.\d+ \([a-z ]+\) \$(\w+)\.\d+$/);
    if (edge) { addEdge(edge[1], edge[2]); continue; }
    const cont = line.match(/^     " +\([a-z ]+\) \$(\w+)\.\d+$/);
    if (cont && subject) addEdge(subject, cont[1]);
  }
}
// The source's own conclusion sentences, and the one typed spine it carries.
// Both are read, never written: the story below is composed from these, so no
// sentence in the distillation is authored here.
const concludes = new Map();
const narrows = new Map();   // alias -> Set(alias) along (narrows to)
{
  let subj = null;
  for (const file of FILES) {
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const head = line.match(/^@(\w+) "/);
      if (head) { subj = head[1]; }
      const con = line.match(/\(concludes\) "(.*)"\s*$/);
      if (con && subj && !concludes.has(subj)) concludes.set(subj, con[1]);
      const nar = line.match(/^\$(\w+)\.\d+ \(narrows to\) \$(\w+)\.\d+$/);
      if (nar) {
        if (!narrows.has(nar[1])) narrows.set(nar[1], new Set());
        narrows.get(nar[1]).add(nar[2]);
      }
    }
  }
}

function addEdge(from, to) {
  if (!notes.has(to)) return;
  const n = notes.get(from);
  if (n) { n.cites.add(to); n.citeWeight.set(to, (n.citeWeight.get(to) ?? 0) + 1); }
  inDeg.set(to, (inDeg.get(to) ?? 0) + 1);      // raw in-degree, kept for comparison
}

// --- persistence, from git ---------------------------------------------------
// THIS IS WHY THE DISTILLATION GOES STALE WITH NO FILE CHANGING, measured
// 2026-12-02 and recorded as docs/open-work.md row 8.96.
//
// Persistence counts COMMITS, so it grows when the repository's history grows
// and not only when a note is edited. A note below MIN_REVISIONS is awake BY
// EXEMPTION — "exempt until it has had the chance to be cited" — and as commits
// accumulate that exemption LAPSES, at which point the note must start earning
// its place by citation. So the surviving set SHRINKS over time with the content
// untouched.
//
// MEASURED, three ways in one pass: the committed artefact carried 597 of 885
// notes; regenerating at HEAD with a clean working tree gave 584 of 885 and a
// 219-line diff; regenerating with that day's analysis added gave 593 of 886,
// the new citations re-supporting nine of the thirteen that had dropped. The
// selftest's revisions arm prints the same clock from the other side: 9 notes
// awake-only-by-exemption at the 2026-12-01 refresh, 1 the next day.
//
// AND THE OBVIOUS GATE IS IMPOSSIBLE, WHICH IS THE PART TO READ BEFORE BUILDING
// ONE. A check that regenerates this file and fails on a diff cannot ever pass:
// the regenerated file has to be committed, that commit is a new revision of an
// input, and the next regeneration therefore differs again. THIS ARTEFACT IS NOT
// A FIXED POINT OF ITS OWN GENERATOR ACROSS A COMMIT BOUNDARY. The live choices
// are to state the dependency wherever a figure is quoted, or to count
// persistence in something commit-independent — a date, a declared revision
// marker, or the note's own content hash across revisions.
//
// THE OTHER THREE PASSES DO NOT HAVE THIS PROPERTY, so it is one file's defect
// and not the corpus's: `ecm-to-n4l.mjs` regenerates byte-identical at HEAD and
// `ecm-object-layer.mjs` produces no diff. Only this pass reads git.
//
/** In how many committed revisions of its own file has this alias appeared?
 *  Exact, and an integer, which is the point — and see above for what the
 *  integer is exact ABOUT, which is the repository and not the note. */
const persistence = new Map([...notes.keys()].map((k) => [k, 0]));
for (const file of FILES) {
  let revs = [];
  try {
    revs = sh(`git log --format=%H --no-merges -- ${file}`).trim().split('\n').filter(Boolean);
  } catch { revs = []; }
  for (const rev of revs) {
    let blob = '';
    try { blob = sh(`git show ${rev}:${file} 2>/dev/null`); } catch { continue; }
    for (const m of blob.matchAll(/^@(\w+) "/gm)) {
      if (persistence.has(m[1])) persistence.set(m[1], persistence.get(m[1]) + 1);
    }
  }
}
// The working tree counts as the current revision.
for (const k of notes.keys()) persistence.set(k, (persistence.get(k) ?? 0) + 1);

// --- the dormancy decision, iterated to a fixed point -----------------------
// CLEARANCE PROPAGATES, and this is the correction that makes the whole thing
// work. The first version counted every citation, awake or not, which meant a
// note could only ever be cleared for having no citations at all — dormancy
// could never reach the load-bearing band, and the band was a second independent
// filter sitting above a mechanism that touched nothing. Measured: the derived
// story was 27 notes at MIN_CITES=1, 3 and 8 alike. A filter whose output does
// not move is decoration.
//
// So support from a cleared note is withdrawn: in-degree counts only edges whose
// SOURCE is still awake. That is what clearance means — the removed thing stops
// vouching for what it pointed at — and it is still pure counting, so nothing
// here acquires a magnitude. Iterate until the awake set stops changing. The
// set shrinks monotonically and is finite, so this terminates.
let awakeSet = new Set(notes.keys());
const liveDeg = new Map();
let passes = 0;
for (;;) {
  passes += 1;
  for (const k of notes.keys()) liveDeg.set(k, 0);
  for (const [from, n] of notes) {
    if (!awakeSet.has(from)) continue;          // a cleared note vouches for nothing
    for (const to of n.cites) liveDeg.set(to, (liveDeg.get(to) ?? 0) + n.citeWeight.get(to));
  }
  const next = new Set();
  for (const k of notes.keys()) {
    const revs = persistence.get(k) ?? 1;
    if (revs < MIN_REVISIONS || (liveDeg.get(k) ?? 0) >= MIN_CITES) next.add(k);
  }
  if (next.size === awakeSet.size) break;
  awakeSet = next;
  if (passes > 1000) break;                      // cannot happen; a guard, not a policy
}

const verdict = (alias) => {
  const cites = liveDeg.get(alias) ?? 0;
  const revs = persistence.get(alias) ?? 1;
  if (revs < MIN_REVISIONS) return { state: 'awake', why: `only ${revs} revision(s) — exempt until it has had the chance to be cited` };
  if (cites < MIN_CITES) return { state: 'dormant', why: `cited ${cites} time(s) by awake notes across ${revs} revisions, below ${MIN_CITES}` };
  return { state: 'awake', why: `cited ${cites} time(s) by awake notes` };
};

const rows = [...notes.values()].map((n) => ({
  ...n,
  cited: liveDeg.get(n.alias) ?? 0,
  raw: inDeg.get(n.alias) ?? 0,
  revs: persistence.get(n.alias) ?? 1,
  ...verdict(n.alias),
}));
const dormant = rows.filter((r) => r.state === 'dormant');
const awake = rows.filter((r) => r.state === 'awake');

if (process.argv.includes('--selftest')) {
  // CAPABILITY, PROVEN BY MONOTONICITY AND BY EXERCISING BOTH ARMS, rather than
  // by asserting a fixed number — so the test survives the corpus changing
  // underneath it, and so neither arm can quietly become decoration.
  let ok = true;
  const say = (pass, msg) => { ok = ok && pass; console.log(`  ${pass ? 'ok  ' : 'FAIL'}  ${msg}`); };

  // Arm 1: the citation threshold. Must empty at 0, fire at 1, saturate upward.
  const at = (c) => rows.filter((r) => (persistence.get(r.alias) ?? 1) >= MIN_REVISIONS
    && (liveDeg.get(r.alias) ?? 0) < c).length;
  const zero = at(0); const one = at(1); const high = at(9999);
  // SATURATION IS A PROPERTY OF THE CITATION THRESHOLD AND MUST BE COMPARED
  // AGAINST THE POPULATION THE THRESHOLD CAN REACH, which is the notes that
  // clear MIN_REVISIONS and not every note in the corpus. `at()` applies BOTH
  // arms' filters, so comparing its value to `rows.length` asserted something
  // arm 1 does not test — that no note is exempt — and that held only while
  // the corpus was static. The first refresh that added sections broke it:
  // 881 notes, 841 reachable, the 40 new ones one revision old. Per-measure,
  // the same repair `the-object-model.mjs` needed when one readability verdict
  // was keyed on one of two complementary measures.
  const reachable = rows.filter((r) => (persistence.get(r.alias) ?? 1) >= MIN_REVISIONS).length;
  console.log(`citation arm: dormant at 0 = ${zero}, at 1 = ${one}, at 9999 = ${high} `
    + `(of ${reachable} reachable, ${rows.length} total — ${rows.length - reachable} exempt on revisions)`);
  say(zero === 0, 'threshold 0 clears nothing — no note is dormant for being cited fewer than zero times');
  say(one > 0, `threshold 1 fires on ${one} notes — the report is not vacuously empty`);
  // `reachable > 0` is not decoration: `high === reachable` is 0 === 0 on an
  // empty population, so without it the saturation arm passes on a corpus the
  // revisions filter has emptied. Watched both ways at DECAY_MIN_REVISIONS=99.
  say(reachable > 0 && high === reachable,
    `an unreachable threshold clears every reachable note — the arm saturates (${high} of ${reachable})`);

  // Arm 2: the revisions exemption. IT FIRED ON NOTHING UNTIL THE 2026-12-01
  // CORPUS REFRESH — every committed note cleared MIN_REVISIONS=2 while all
  // four files had exactly two commits — and an arm that cannot be observed
  // firing is the exact failure row 8.60 named. It now fires on the sections a
  // refresh adds, which is why the count is printed rather than asserted: it
  // is a property of how recently the source was revised, not of the filter.
  // The synthetic probe below stays, so the arm is exercised even on a corpus
  // that happens to produce no new notes.
  const exempted = rows.filter((r) => r.state === 'awake' && r.cited < MIN_CITES).length;
  console.log(`revisions arm: ${exempted} note(s) in this corpus are awake only by exemption`);
  const probe = '__selftest_probe__';
  notes.set(probe, { alias: probe, claim: 'probe', file: '(synthetic)', context: '(synthetic)', cites: new Set() });
  inDeg.set(probe, 0);
  liveDeg.set(probe, 0);
  persistence.set(probe, 1);
  const young = verdict(probe);
  persistence.set(probe, Math.max(MIN_REVISIONS, 2));
  const old = verdict(probe);
  notes.delete(probe); inDeg.delete(probe); liveDeg.delete(probe); persistence.delete(probe);
  say(young.state === 'awake', `an uncited note at 1 revision is exempt, not dormant (${young.why})`);
  say(old.state === 'dormant', `the same note at ${Math.max(MIN_REVISIONS, 2)} revisions goes dormant (${old.why})`);

  console.log('');
  console.log(ok
    ? 'OK — both arms were observed firing and not firing. The report is capable of being wrong.'
    : 'FAILED — an arm could not be made to fire, so its output is not evidence of anything.');
  process.exit(ok ? 0 : 1);
}

// --- report -----------------------------------------------------------------
console.log(`${rows.length} notes across ${FILES.length} files. Thresholds: `
  + `MIN_CITES=${MIN_CITES}, MIN_REVISIONS=${MIN_REVISIONS} (declared, not derived).`);
console.log(`  awake ${awake.length}   dormant ${dormant.length}`);
console.log('');
const byFile = new Map();
for (const d of dormant) byFile.set(d.file, (byFile.get(d.file) ?? 0) + 1);
console.log('DORMANT BY FILE');
for (const [f, n] of byFile) console.log(`  ${n.toString().padStart(4)}  ${f}`);
console.log(`  fixed point reached in ${passes} pass(es) of propagated clearance`);
// RAW VS LIVE, stated because the generated findings files carry a `(fan in)`
// annotation that is the RAW count, and the two must not be confused. The gap
// IS the propagation: it is how much support came from notes that are themselves
// unsupported.
const rawTotal = rows.reduce((a, r) => a + r.raw, 0);
const liveTotal = rows.reduce((a, r) => a + r.cited, 0);
console.log(`  citations: ${rawTotal} raw, ${liveTotal} from awake notes `
  + `(${(100 * (1 - liveTotal / rawTotal)).toFixed(1)}% of support came from cleared notes)`);
console.log('');
// THE CORE CURVE. How large is the self-supporting set as the bar rises? This is
// the measurement the mechanism exists to produce, and it is all integers.
console.log('THE SELF-SUPPORTING CORE as the bar rises (each row a fixed point)');
for (const c of [1, 2, 3, 4, 5]) {
  let set = new Set(notes.keys());
  for (let i = 0; i < 1000; i += 1) {
    const deg = new Map([...notes.keys()].map((k) => [k, 0]));
    for (const [from, n] of notes) {
      if (!set.has(from)) continue;
      for (const to of n.cites) deg.set(to, (deg.get(to) ?? 0) + n.citeWeight.get(to));
    }
    const next = new Set([...notes.keys()].filter((k) =>
      (persistence.get(k) ?? 1) < MIN_REVISIONS || (deg.get(k) ?? 0) >= c));
    if (next.size === set.size) break;
    set = next;
  }
  console.log(`  MIN_CITES=${c}  ->  ${String(set.size).padStart(4)} notes self-supporting`);
}
console.log('  A core that empties quickly is a corpus whose support is mostly from leaves:');
console.log('  evidence notes that cite upward and are cited by nothing in turn.');

console.log('');
const pHist = new Map();
for (const r of rows) pHist.set(r.revs, (pHist.get(r.revs) ?? 0) + 1);
console.log('PERSISTENCE — revisions each note has appeared in, the second exact count');
for (const k of [...pHist.keys()].sort((a, b) => a - b)) {
  const mark = k < MIN_REVISIONS ? '  (exempt from dormancy)' : '';
  console.log(`  ${String(pHist.get(k)).padStart(4)} notes at ${k} revision(s)${mark}`);
}
if (![...pHist.keys()].some((k) => k < MIN_REVISIONS)) {
  console.log('  NOTE: nothing is currently exempt, so the revisions arm is firing on nothing');
  console.log('  here. --selftest exercises it directly rather than assuming it works.');
}
console.log('');
console.log('THE MOST REINFORCED NOTES — the spine the distillation keeps');
for (const r of [...awake].sort((a, b) => b.cited - a.cited).slice(0, 12)) {
  console.log(`  ${String(r.cited).padStart(3)}x  ${r.claim.slice(0, 88)}`);
}
console.log('');
console.log('NOTHING IS DELETED. Dormant notes stay in their files; this pass decides');
console.log('only what the distillation carries. The after-image is the git diff of the');
console.log('generated findings files, which is why they are generated.');

// --- the distillation ------------------------------------------------------
// THIS IS THE PART THAT MAKES THE FILTER NON-DECORATIVE. If the story stayed
// hand-written, purification would change nothing about the output and the whole
// decay mechanism would be ornament. So every sentence below is the SOURCE'S OWN
// `(concludes)` text, the membership is the decay verdict, and the ordering is
// the source's own `(narrows to)` spine where it has one. Nothing is authored here.
if (!process.argv.includes('--dry')) {
  // Ordering. `(narrows to)` is a refinement DAG, so a topological rank is the
  // document's own claim about what comes before what. MEASURED: only
  // specmap-findings carries that spine (107 edges); the ECM corpus carries none,
  // so for those notes the rank is undefined and reinforcement orders them. That
  // asymmetry is reported rather than smoothed over, because it is a real
  // structural difference between the two sources.
  const rank = new Map();
  const depthOf = (a, seen = new Set()) => {
    if (rank.has(a)) return rank.get(a);
    if (seen.has(a)) return 0;               // a cycle contributes no ordering
    seen.add(a);
    const parents = [...narrows.entries()].filter(([, t]) => t.has(a)).map(([f]) => f);
    const d = parents.length === 0 ? 0 : 1 + Math.max(...parents.map((pp) => depthOf(pp, seen)));
    rank.set(a, d);
    return d;
  };
  for (const a of notes.keys()) if (narrows.has(a) || [...narrows.values()].some((t) => t.has(a))) depthOf(a);
  const spined = awake.filter((r) => rank.has(r.alias)).length;

  const banded = (c) => (c >= LOAD_BEARING ? 'load bearing' : c >= REINFORCED ? 'reinforced' : 'standing');
  const ranked = [...awake].sort((a, b) =>
    (rank.has(a.alias) ? 0 : 1) - (rank.has(b.alias) ? 0 : 1)
    || (rank.get(a.alias) ?? 0) - (rank.get(b.alias) ?? 0)
    || b.cited - a.cited
    || a.alias.localeCompare(b.alias));

  const out = [];
  out.push('# GENERATED by scripts/n4l-decay.mjs — do not hand-edit, regenerate.');
  out.push('#');
  out.push('# THE SURVIVING SPINE. Notes still reinforced by citation, ordered by the');
  out.push("# source's own (narrows to) refinement where it has one and by reinforcement");
  out.push('# where it does not. Dormant notes are NOT deleted anywhere — they are absent');
  out.push('# from this file only, and reappear the moment something cites them again.');
  out.push('#');
  out.push(`# ${awake.length} of ${rows.length} notes survived at MIN_CITES=${MIN_CITES}, MIN_REVISIONS=${MIN_REVISIONS}.`);
  out.push(`# ${spined} of them sit on the (narrows to) spine; the rest have no declared refinement order.`);
  out.push('#');
  out.push('# Raise MIN_CITES and this file shortens, and the story at the end shortens');
  out.push('# with it. That is the test of whether the filtration does anything.');
  out.push('');
  out.push('- biology distilled');
  out.push('');
  let last = null;
  for (const r of ranked) {
    const band = banded(r.cited);
    if (band !== last) { out.push(`:: ${band} ::`); out.push(''); last = band; }
    out.push(`@dist_${r.alias} "${r.claim}" (measured as) "cited ${r.cited}x over ${r.revs} revisions"`);
    out.push(`     "                (at locus) "${r.context}"`);
    // `at refinement depth`, NOT `at scale level` — a fix. This wrote into the
    // biology ladder's own field, and measured it split that field 116 real
    // scale levels to 51 refinement depths, so a query over scale returned
    // both. The Object keys off `at scale level`, which made the collision
    // load-bearing rather than merely untidy.
    if (rank.has(r.alias)) out.push(`     "                (at refinement depth) "${rank.get(r.alias)}"`);
    out.push('');
  }

  // The derived story: the load-bearing band's own conclusion sentences, in the
  // order above. Composition is selection and ordering only.
  const story = ranked.filter((r) => r.cited >= LOAD_BEARING && concludes.has(r.alias));
  out.push(':: the story that survived ::');
  out.push('');
  const onSpine = story.filter((r) => rank.has(r.alias)).length;
  out.push(`# ${story.length} load-bearing notes (>= ${LOAD_BEARING} citations) carry a conclusion`);
  out.push('# sentence. These are those sentences, verbatim from the source — selection and');
  out.push('# ordering are the only composition; no sentence here is authored by the generator.');
  // State the ordering that ACTUALLY applies rather than the one that was intended:
  // if none of the survivors sit on the (narrows to) spine, saying "spine order"
  // would be false, and a generated file asserting its own provenance has to be right.
  out.push(onSpine === story.length
    ? '# Ordered by the source\'s own (narrows to) refinement depth.'
    : onSpine === 0
      ? '# Ordered by reinforcement alone: NONE of these notes sits on the (narrows to)'
      + ' spine,\n#   because that spine exists only in the specification-map corpus.'
      : `# Ordered by refinement depth for ${onSpine} of them and by reinforcement for the rest.`);
  out.push('# This replaces the hand-written account: it changes when the survivors change.');
  out.push('');
  for (const r of story) {
    out.push(`@story_${r.alias} "${r.claim}" (concludes) "${concludes.get(r.alias)}"`);
    out.push('');
  }
  writeFileSync(OUT, `${out.join('\n')}\n`);
  console.log('');
  console.log(`Wrote ${OUT} — ${awake.length} surviving notes, ${spined} on the (narrows to) spine,`);
  console.log(`${story.length} load-bearing notes composing the derived story.`);
  if (story.length === 0) console.log('  The story is EMPTY, which is a result, not a crash: nothing cleared the band.');
}
