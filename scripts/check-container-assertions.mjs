#!/usr/bin/env node
// ============================================================================
// scripts/check-container-assertions.mjs — open-work 1.48.
//
// THE DEFECT THIS GENERALISES, MEASURED 2026-12-12 (row 1.47). Two probes in
// `trust-lenses.mjs` asserted that THE LENS BANNER names the depth it was
// aimed with, by matching `/N hops?/` against
// `locator('[data-testid="lens-banner"]').innerText()`. But
// `lens-depth-widened` is a CHILD of that banner and names the depth itself
// ("than “2 hops” suggests"), so both probes were satisfied by the child —
// which a THIRD probe already asserts. Deleting the depth from the banner's
// own sentence reddened NOTHING. A probe that cannot fail while its neighbour
// passes is not a probe.
//
// `innerText` on a container returns the whole SUBTREE. So any assertion that
// reads a container and matches a phrase is really asserting "this phrase
// appears SOMEWHERE under here", which is a weaker claim than the probe's own
// label almost always makes.
//
// WHAT THIS REPORTS, AND WHY IT IS A REPORT RATHER THAN A GATE. It pairs the
// UI's containment graph against each harness's assertions and names every
// case where a harness reads a container's `innerText` while ALSO referring to
// a descendant of that container by its own testid. That is the exact shape of
// the 1.47 defect. ⛔ IT IS NOT PROOF OF VACUITY: a container assertion can be
// legitimate (the phrase may genuinely belong to the container's own text, and
// several here do). Deciding needs the phrase, and the phrase is a regex in a
// harness and a template literal in the UI — 8.121's rule is that a width
// measured before it is chosen beats a clever matcher, so this names
// candidates and refuses to rank them.
//
// ⛔⛔ A PHRASE-LEVEL VERSION WAS BUILT AND ABANDONED, AND THE REASON IS THE
// POINT. The obvious refinement is to decide vacuity rather than report it:
// pull the phrase a probe matches, count how many elements in the subtree
// could render it, and flag only when there are TWO OR MORE homes — which is
// what made 1.47 vacuous. It was written, and it reported ZERO at-risk cases
// across the whole tree, INCLUDING on the 1.47 shape itself.
//
// The reason is interpolation. The harness matches `/2 hops/`; the UI renders
// `within ${depth} hop${depth === 1 ? '' : 's'}`. No literal comparison
// between those two strings can succeed, so the refinement's zero was an
// ARTEFACT OF ITS OWN BLINDNESS rather than a statement about the tree — the
// exact shape of the defect it was built to find. Resolving it needs template
// evaluation, which is a real static-analysis problem and not worth guessing
// at. ⛔ SO THIS REPORTS STRUCTURE AND REFUSES TO RANK: five candidates for a
// person to read, which is what 1.47 needed and never had.
//
// ⛔ IT CANNOT SEE: containment built through a framework, a testid assigned
// from a variable, or text injected from zome data rather than a literal.
// Named rather than silently skipped — see the UNPLACEABLE section it prints.
// ============================================================================
import { readFileSync, readdirSync } from 'node:fs';

const UI = new URL('../mobile-ui/src/', import.meta.url).pathname;
const HARNESS_DIR = new URL('../scripts/live-verify/', import.meta.url).pathname;

/** Split a source file into top-level function bodies, so a variable named
 *  `text` in one function is never confused with `text` in another. */
function functionsOf(src) {
  const out = [];
  const re = /^(?:export\s+)?(?:async\s+)?function\s+(\w+)/gm;
  const starts = [...src.matchAll(re)].map((m) => ({ name: m[1], at: m.index }));
  for (let i = 0; i < starts.length; i++) {
    const end = i + 1 < starts.length ? starts[i + 1].at : src.length;
    out.push({ name: starts[i].name, body: src.slice(starts[i].at, end) });
  }
  return out;
}

/** Containment edges parent-testid -> child-testid, plus each function's root. */
function containment(files) {
  const edges = [];                 // [parentTestid, childTestid, where]
  const fnRoot = new Map();         // function name -> testid of what it returns
  const scoped = [];                // { fn, varToTestid, appends }
  for (const { path, src } of files) {
    for (const fn of functionsOf(src)) {
      const varToTestid = new Map();
      for (const m of fn.body.matchAll(/(\w+)\.dataset\.testid\s*=\s*'([^']+)'/g)) {
        varToTestid.set(m[1], m[2]);
      }
      const appends = [...fn.body.matchAll(/(\w+)\.appendChild\(\s*(\w+)(\s*\()?/g)]
        .map((m) => ({ parent: m[1], child: m[2], isCall: Boolean(m[3]) }));
      // What this function returns, so a cross-function append can be linked.
      const ret = /return\s+(\w+);/.exec(fn.body);
      if (ret && varToTestid.has(ret[1])) fnRoot.set(fn.name, varToTestid.get(ret[1]));
      scoped.push({ fn: fn.name, path, varToTestid, appends });
    }
  }
  for (const s of scoped) {
    for (const a of s.appends) {
      const p = s.varToTestid.get(a.parent);
      if (!p) continue;
      // `x.appendChild(renderFoo(...))` links x to renderFoo's root element.
      const c = a.isCall ? fnRoot.get(a.child) : s.varToTestid.get(a.child);
      if (c && c !== p) edges.push([p, c, `${s.path}:${s.fn}`]);
    }
  }
  return { edges, fnRoot };
}

/** Transitive descendants of a testid. */
function descendants(edges, root) {
  const byParent = new Map();
  for (const [p, c] of edges) {
    if (!byParent.has(p)) byParent.set(p, []);
    byParent.get(p).push(c);
  }
  const seen = new Set();
  const queue = [...(byParent.get(root) ?? [])];
  while (queue.length) {
    const t = queue.shift();
    if (seen.has(t)) continue;
    seen.add(t);
    for (const c of byParent.get(t) ?? []) queue.push(c);
  }
  return seen;
}

/** The whole analysis, over supplied sources, so `--selftest` can prove it
 *  catches the 1.47 shape on a fixture instead of only reporting 0 on a tree
 *  that has already been repaired. A checker that has never been seen to flag
 *  anything is the vacuous green this repository refuses. */
export function analyse(uiFiles, harnessFiles) {
const { edges } = containment(uiFiles);
// Every testid the UI source assigns anywhere, so a leaf can be told from an
// element this parser simply never found.
const assigned = new Set();
for (const { src } of uiFiles) {
  for (const m of src.matchAll(/\.dataset\.testid\s*=\s*'([^']+)'/g)) assigned.add(m[1]);
}

// The literal text assigned to each testid'd element: the lines following a
// `dataset.testid` assignment up to the next blank line or append, which is
// where this codebase consistently puts `textContent = ...`.
const textOf = new Map();
for (const { src } of uiFiles) {
  for (const m of src.matchAll(/(\w+)\.dataset\.testid\s*=\s*'([^']+)'/g)) {
    const v = m[1], id = m[2];
    const after = src.slice(m.index, m.index + 1600);
    const assigns = [...after.matchAll(new RegExp(`${v}\\.(?:textContent|innerHTML)\\s*=([\\s\\S]*?);`, 'g'))];
    const body = assigns.map((a) => a[1]).join(' ');
    textOf.set(id, (textOf.get(id) ?? '') + ' ' + body);
  }
}

/** The literal PHRASE FRAGMENTS a harness matches against the variable holding
 *  `testid`'s innerText.
 *
 *  ⛔ CONTIGUOUS RUNS, NOT WORDS, AND THE FIRST VERSION GOT THIS WRONG. It
 *  split each regex into single words, so `/trust lens is applied/` yielded
 *  "trust", "lens", "not", "the" — generic words that appear all over a
 *  subtree, and it flagged four false positives on `trust-lenses.mjs` alone.
 *  The 1.47 defect was about the PHRASE `/2 hops/`, whose literal run " hops"
 *  genuinely had two homes. So: split the regex at metacharacters, keep the
 *  literal runs, and drop runs under five characters as matching too much. */
function assertionStems(src, testid) {
  const re = new RegExp(`const\\s+(\\w+)\\s*=\\s*await[^\\n]*data-testid="${testid}"[^\\n]*innerText\\(\\)`);
  const m = re.exec(src);
  if (!m) return [];
  const v = m[1];
  const stems = new Set();
  // Literal runs: split at regex metacharacters and character-class escapes,
  // keep what is left, and require five characters so a run cannot be a
  // connective that appears in every sibling.
  const runs = (body) => body
    .split(/\\[sdwSDWbB]|\\\\|[\[\](){}|^$*+?.]/)
    .map((x) => x.trim().toLowerCase())
    .filter((x) => x.length >= 5);
  for (const u of src.matchAll(new RegExp(`/([^/\\n]+)/[a-z]*\\.test\\(\\s*${v}\\s*\\)`, 'g'))) {
    for (const r of runs(u[1])) stems.add(r);
  }
  for (const u of src.matchAll(new RegExp(`${v}\\.includes\\('([^']+)'\\)`, 'g'))) {
    for (const r of runs(u[1])) stems.add(r);
  }
  return [...stems];
}

let flagged = 0, containerReads = 0, leaves = 0;
const unresolved = [];
const rows = [];

for (const { name: h, src } of harnessFiles) {
  // Testids this harness reads as innerText — the container-read shape.
  const read = new Set();
  for (const m of src.matchAll(/data-testid="([a-z0-9-]+)"\][^\n]*?innerText\(\)/g)) read.add(m[1]);
  // Every testid this harness mentions at all.
  const mentioned = new Set([...src.matchAll(/data-testid="([a-z0-9-]+)"/g)].map((m) => m[1]));
  for (const t of read) {
    containerReads += 1;
    const kids = descendants(edges, t);
    if (kids.size === 0) {
      // ⛔ TWO VERY DIFFERENT CASES, AND THE FIRST VERSION OF THIS SCRIPT
      // CONFLATED THEM AND REPORTED 61 "UNRESOLVED". An element with no
      // children is a LEAF, and reading a leaf's innerText is exactly right —
      // there is no subtree to be satisfied by. Only an element this parser
      // never saw assigned a testid at all is genuinely unplaceable, and that
      // is the one worth naming.
      if (assigned.has(t)) leaves += 1;
      else unresolved.push(`${h}: ${t}`);
      continue;
    }
    const overlap = [...kids].filter((k) => mentioned.has(k));
    if (overlap.length === 0) continue;
    flagged += 1;
    rows.push({ h, t, overlap, kids: kids.size, stems: assertionStems(src, t) });
  }
}

  return { rows, flagged, containerReads, leaves, unresolved, harnessCount: harnessFiles.length };
}

// ---------------------------------------------------------------------------
if (process.argv.includes('--selftest')) {
  // The 1.47 shape, minimally: a banner whose own sentence names the depth AND
  // a child note that also names it, with a probe matching the phrase against
  // the CONTAINER. Deleting the banner's half must leave the probe passing —
  // which is what having two homes means.
  const ui = [{ path: 'fixture.ts', src: `
function renderBanner(policy) {
  const banner = document.createElement('div');
  banner.dataset.testid = 'lens-banner';
  const text = document.createElement('p');
  text.textContent = \`at least 1 attester, within \${depth} hops. \`;
  banner.appendChild(text);
  const widened = document.createElement('p');
  widened.dataset.testid = 'lens-depth-widened';
  widened.textContent = \`wider than \${depth} hops suggests\`;
  banner.appendChild(widened);
  return banner;
}
` }];
  // ⛔ The banner's own sentence must carry the phrase too, and in this
  // codebase that text is assigned to a child <p> with no testid of its own —
  // so the fixture gives the container the text directly, which is the case
  // the real tree reached by giving that <p> `lens-banner-policy`.
  ui[0].src = ui[0].src.replace("const text = document.createElement('p');\n  text.textContent",
    "banner.textContent");
  const harness = [{ name: 'fixture.mjs', src: `
const banner = await page.locator('[data-testid="lens-banner"]').first().innerText();
check('names the depth it was aimed with', /within 2 hops/i.test(banner));
check('the widened note is shown', await page.locator('[data-testid="lens-depth-widened"]').count() === 1);
` }];
  const r = analyse(ui, harness);
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };
  probe('the 1.47 shape is flagged for review', r.rows.length === 1);
  probe('and the flag names the child that could satisfy the container read',
    r.rows.length === 1 && r.rows[0].overlap.includes('lens-depth-widened'));

  // And the control: the SAME harness reading the policy sentence instead of
  // the container must NOT be flagged. Without this arm the checker could be
  // flagging everything.
  const fixedHarness = [{ name: 'fixture.mjs', src: harness[0].src.replace('"lens-banner"', '"lens-banner-policy"') }];
  const r2 = analyse(ui, fixedHarness);
  probe('the repaired form is NOT flagged — the check discriminates',
    r2.rows.length === 0);

  console.log(bad === 0 ? '\nSELFTEST OK — 3 probes.' : `\nSELFTEST FAILED — ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
}

const uiFiles = readdirSync(UI).filter((f) => f.endsWith('.ts'))
  .map((f) => ({ path: `mobile-ui/src/${f}`, src: readFileSync(UI + f, 'utf8') }));
const harnessFiles = readdirSync(HARNESS_DIR).filter((f) => f.endsWith('.mjs'))
  .map((f) => ({ name: f, src: readFileSync(HARNESS_DIR + f, 'utf8') }));
const { rows, flagged, containerReads, leaves, unresolved, harnessCount } = analyse(uiFiles, harnessFiles);

console.log('container assertions — where a probe reads a SUBTREE and names a part of it\n');
console.log(`${containerReads} innerText read(s) across ${harnessCount} harness(es).`);
console.log(`${leaves} read a LEAF element, which is exactly right — no subtree to hide in.`);
console.log(`${flagged} read a CONTAINER while ALSO naming a descendant of it by testid.\n`);
console.log('Each needs a person to ask: could the phrase this probe matches be');
console.log('rendered by the CHILD rather than by the container itself?\n');
for (const r of rows) {
  console.log(`  ${r.h}`);
  console.log(`    reads  [data-testid="${r.t}"].innerText()  — ${r.kids} descendant(s) under it`);
  console.log(`    names  ${r.overlap.map((o) => `"${o}"`).join(', ')}`);
  if (r.stems.length) console.log(`    matches  ${r.stems.map((x) => `"${x}"`).join(', ')}`);
}
if (unresolved.length) {
  console.log(`\nUNPLACEABLE — ${unresolved.length} read(s) of a testid this parser never found assigned:`);
  for (const u of unresolved.slice(0, 12)) console.log(`  ${u}`);
  if (unresolved.length > 12) console.log(`  … and ${unresolved.length - 12} more`);
  console.log('  Named rather than skipped: an element built in a way this parser cannot');
  console.log('  see is exactly where the 1.47 defect could hide again.');
}
console.log('\n⛔ A REPORT, NOT A GATE, and always exits 0. A container read is NOT');
console.log('   automatically vacuous — the phrase may belong to the container\'s own');
console.log('   text, and several of these do. What it cannot be is UNCHECKED: 1.47');
console.log('   was two probes nobody had asked this question of.');
process.exit(0);
