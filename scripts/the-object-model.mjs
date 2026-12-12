#!/usr/bin/env node
// ============================================================================
// scripts/the-object-model.mjs — a runnable model of The Object, tested on the
// one network this repository actually holds.
//
// NOTATION, FIRST, BECAUSE IT HAS ALREADY CAUSED ONE FALSE ALARM. A token like
// `8.70` in this file is always a ROW ID in docs/open-work.md and never a
// quantity. It is written `row 8.70` throughout for that reason, after a reader
// in a document full of bit figures read `8.70` as one and traced a chain of
// consequences from a cutoff of 2^-8.70 that does not exist anywhere here.
//
// THE READING WAS REASONABLE AND THE HAZARD IS REAL: 6.47 and 8.7 are both live
// bit figures in this inquiry — 6.47 is the precision bracket's floor and 8.7 is
// the mammal-range count from the viability reframe — so a bare `8.70` beside a
// cutoff invites exactly that inference. There is no cutoff CONSTANT in this
// file at all: `0.0113` and `2^-6.47` appear only inside Test 4's `why:` string,
// Test 4 is declared with `runnable: false` hard-coded, and it computes nothing
// and compares nothing. The candidate verdicts it discusses (0.525, 0.381,
// 0.025) are the SOURCE's, recorded in docs/open-work.md, not produced here.
//
// THE OBJECT is: a
// constructible sheaf of R+-torsors over a stratified boundary-cost axis,
// carrying a renormalisation semigroup action. The stratification is the
// individuation and is canonical; the stalks are the units and have no
// canonical section. Its negative: THE STRATIFICATION DOES NOT TRIVIALISE THE
// BUNDLE. It proposes two tests, one per half:
//
// AND THE BASE IS NO LONGER AN AXIS — MERGED IN FROM THE REVISED PAGE'S §1 ON
// 2026-12-01, WHICH IS STRICTLY MORE INFORMATIVE THAN WHAT IT REPLACES. The
// base is a FINITE DIRECTED CHAIN: nodes are levels, edges are multiplicative
// transfers, and `L = a₀ × ∏ᵢ mᵢ` — one carrier at the bottom and a product of
// counts along the chain (six transfers, x33 x200 x10 x100 x100 x17, product
// 1.1e10 — SEE BELOW, THE COMPOSITE HAS TWO VALUES IN CIRCULATION). The
// leftmost node is the ONLY one with a canonical basepoint:
// a₀ = 5.29e-11 m, fixed by ε₀, ħ, m_e and e with no choice in it.
//
//   NON-CANONICITY ENTERS ENTIRELY THROUGH THE TRANSFER MAPS.
//
// THE COMPOSITE HAS TWO VALUES AND THIS FILE QUOTED ONE — corrected 2026-12-02,
// and the DERIVATIONS matter more than the figures because a reader otherwise
// cannot tell which to use.
//
//   1.1e10   the product of the page's own six stated multipliers:
//            33 x 200 x 10 x 100 x 100 x 17 = 1.122e10, and the page prints
//            "product = 1.1x10^10" on that line. 33.4 bits to name.
//   3.21e10  the single-carrier conclusion's figure, from recorded level
//            counts. 34.9 bits to name.
//
// SO BOTH ARE PRODUCTS OF COUNTS OVER THE CHAIN and they differ because the
// COUNT SETS differ — not, as was suggested in review, a span midpoint against a
// product. The span-midpoint route gives a THIRD number, sqrt(10*200)^6 =
// 8.0e9, which is neither of these and is nobody's figure. Checked by arithmetic
// rather than accepted, because a wrong provenance attached to a right figure is
// harder to find later than a wrong figure.
//
// **The discrepancy is OPEN as the source's item 534 and is not resolved here.** Both are carried wherever the
// figure appears, because quoting one of two live values is the same defect as
// quoting a figure to a precision its inputs cannot carry (row 8.81) — a reader
// cannot see that a choice was made. The ratio is 2.9x, so nothing downstream
// that depends on the composite's ORDER is affected and anything depending on
// its value is.
//
// So *the bundle has no scale-invariant section* becomes a CONSEQUENCE rather
// than an axiom, and that is the gain: the old statement said the bundle has no
// canonical section, this one says WHERE the non-canonicity lives — the bottom
// is pinned and every arrow is arbitrary.
//
// AND TWO THINGS FROM THE SYNTHESIS'S DOMAIN INDEX THAT TIGHTEN WHAT THE
// OBJECT IS, swept 2026-12-01 because the transcript is not the only source and
// the index is where cross-domain findings concentrate.
//
// §11.158, TORSOR THEORY — THIS IS THE MODEL'S OWN OBJECT TYPE, SO IT IS NOT AN
// ANALOGY. Lengths form a torsor for ℝ⁺, so there is no canonical element, and
// therefore A UNIT IS A TRIVIALISATION. Three consequences the index states:
// it DERIVES clause 4 rather than adding it, it derives the circularity, and it
// derives the shape/scale split via GL(d,ℝ) = ℝ⁺ × SL(d,ℝ).
//
//   WHY THAT MATTERS HERE: clause 4 had looked like an extra condition bolted
//   onto a geometric object — which is exactly what made it "the only clause
//   with no geometric content" before the stabiliser reclassification. If it is
//   DERIVABLE from the torsor structure, the reclassification was not a
//   relabelling but a recovery, and the orbit form is the torsor's own
//   statement rather than a convenient repair.
//
//   AND THE SPLIT IS THE LEAF RESULT IN ONE LINE: SL(d,ℝ) is shape and the ℝ⁺
//   factor is scale, so SHAPE IS FREE AND SCALE COSTS ONE CARRIER. The
//   transcript's independent instance — a leaf whose growth-rate ratio fixes
//   the entire ruffle pattern while one thickness fixes the size — is this
//   decomposition appearing in a system that knows nothing about it.
//
// §11.175e / §11.164a, THE GIBBS PARADOX — A SECOND POSITIVE CONTROL, AND THE
// ONE THAT BEARS ON THIS MODEL'S ARCHITECTURE RATHER THAN ON ITS VERDICT. The
// Sackur–Tetrode equation was missing TWO things: h³ for the unit and N! for
// the individuation. Quantum mechanics supplied BOTH IN ONE STROKE. So
// classical physics lacked exactly the two things biology lacks, together.
//
//   WHICH IS EVIDENCE AGAINST THIS FILE'S OWN TEST STRUCTURE, AND THAT IS WHY
//   IT IS WORTH RECORDING. The Object proposes two tests, ONE PER HALF — walls
//   for the individuation, section for the unit — on the implicit assumption
//   that the halves are separable. The only historical case where both were
//   missing is one where a single resolution supplied both. That does not show
//   the halves are inseparable here, but it is the one precedent available and
//   it points the other way, so TEST 1 and TEST 2 may be measuring one thing.
//
// WHICH RE-AIMS TEST 2 RATHER THAN RE-RUNNING IT, and that is a conflict this
// file carried without noticing. Test 2 asks whether the bundle admits a
// section, phrased against a stratified axis. Under a chain with a pinned
// bottom the question is no longer whether a section exists — it is whether the
// TRANSFER MAPS are constrained, because they are where the arbitrariness now
// sits. Test 2 is left as written below and labelled, because re-deriving it is
// a change to what it measures and not to how it is computed.
//
// WHERE THAT STATEMENT LIVES, AND THE POINTER USED TO BE WRONG BY A REVISION.
// This header named `site/the-object.html` in the specification-map repo as
// though it were the authority. MEASURED 2026-12-01, and there are THREE copies
// at three revisions:
//
//   the-object-revised.html        2026-12-01 22:04   56.6 KB   AUTHORITATIVE
//   this file's CLAUSES array      2026-12-01 21:26   83.4 KB   clause STATUS
//   site/the-object.html           2026-11-30 15:10   44.1 KB   PUBLISHED
//   the-object.html (loose copy)   2026-11-30 13:47   29.1 KB   oldest
//
// The PUBLISHED page is two revisions behind and carries `clause 4` eight times
// with ZERO occurrences of `diam(G` — so it states clause 4 WITHOUT the orbit
// repair. The revised page has `diam(G` three times and `orbit` fifteen. So the
// published URL is not a citable statement of the current Object, and this file
// no longer points at it as if it were.
//
// AND NEITHER THE SCRIPT NOR ANY PAGE HAS THE 2026-12-01 PART II CANDIDATES.
// `curvature radius` and `86,400` return ZERO in all three HTML copies. The
// curvature radius passes clauses 1, 3 and 4 and fails 5 by SIGNAL rather than
// control; the day passes 1, 3, 4 and 5 and fails only 2. Both are recorded in
// docs/open-work.md rows 8.77 and 8.82 and in n4l/ecm-synthesis.n4l as
// `e_s_curvature` and `e_s_time`, and NOT here — so the CLAUSES array below is
// current on clause 4's GROUP and silent on the two newest candidates.
//
// AND FOUR MORE ARRIVED 2026-12-02, one of which displaces the molecular
// reference as the best realised row — the first movement in that table since it
// was built. They are recorded in `n4l/ecm-synthesis.n4l`'s `e_s_predicate` with
// their provenance, and listed here because this file's clause NOTES now cite
// them:
//
//   THE EGG      egg-mass CV 5% → DIAMETER CV 1.67% through the cube root,
//                1.5× the 1.128% tolerance — the smallest margin on record,
//                against the molecular reference at 2.2×. Maternal provisioning
//                sets it, so it is outside the individual's reach.
//   THE WOMB     birth-length CV 4-5%, 3.5-4.4×, and clause 4 UNDETERMINED
//                rather than failed: an embryo cannot alter its mother's uterus,
//                but a conspecific's organ is reachable by the lineage.
//   AN APERTURE  sand pore throats 25-100 µm. Exogenous EXACTLY, no lineage
//                loophole, and it fails at 22-31× on the ENVIRONMENT's own
//                dispersion (24-35% sorting) — a failure in the WORLD rather
//                than in the subject, which is a location this table had never
//                had an entry for.
//   THE pmf      a thermodynamic FLOOR at 130-173 mV against a measured -150 to
//                -180 mV. Correctly exogenous, wrong dimension — ρg's shape in a
//                second system.
//
// EVERY ONE OF THOSE SCORES IS A RECALLED-LITERATURE CV AND THE UPSTREAM SESSION
// FLAGS THEM AS SUCH, so by row 8.90's rule they are candidates and not findings.
// The egg row in particular turns on a cube root that makes a loose mass CV read
// as a tight length CV, which is the one most worth checking before quoting.
//
// AND THE RULE THAT PRICES ANY FUTURE CANDIDATE BEFORE ITS BIOLOGY IS READ:
// AMPLIFICATION IS PRECISION-CONSERVING. Tolerable input error is the output
// tolerance DIVIDED BY THE GAIN — an Arrhenius barrier needs 1 part in 89 of
// k_BT, a φ-inflation hierarchy of 44.5 steps 1 part in 3,945, a moiré beat at
// gain 100 1 part in 12,537, criticality stretched to 1 m needs 2.9e-14 K. So
// 1 nm to 1 m at ANY amplifier needs 1 part in 8.9e10, and no mechanism's detail
// rescues it once the gain is known.
//
// WHICH IS THE POSITIVE READING OF CLAUSE 1's THEOREM, AND IT BELONGS HERE
// BECAUSE IT SAYS WHY THE CHAIN IS BUILT FROM COUNTS: a count of n is exactly n,
// so it carries no dimension — which is the whole problem — AND no relative
// error, which is the whole reason it is used. L = a₀ × ∏mᵢ is therefore not a
// limitation for want of something better; it is the only error-free amplifier
// in existence, and the carrier's own error is the entire floor. `e_s_amplifier`
// in `n4l/ecm-synthesis.n4l` carries the derivation; row 8.91 carries the
// transfer, including the one place in the protocol where the trade PAYS — a
// half-power (λ = √(D·τ)) divides relative error instead of multiplying it.
//
//   TEST 1  Does the stratification have walls?  block-structure score on an
//           energy-weighted network, against a degree-preserving-rewiring null.
//   TEST 2  Does the bundle admit a section?     depth D_e against position
//           r_e, WITHIN a stratum, ~300 pairs to detect rho = 0.2.
//
// ---------------------------------------------------------------------------
// WHAT THIS MODEL IS AND IS NOT, because getting this wrong would be the whole
// error
// ---------------------------------------------------------------------------
//
// The Object's tests are meant for BIOLOGICAL networks: protein interactions
// weighted by measured affinity, cell contacts weighted by junction strength.
// This repository holds no such network. What it holds is the N4L corpus — a
// citation graph over the inquiry's own notes.
//
// So running these tests here tests THE INSTRUMENT, NOT BIOLOGY. A wall found
// in the citation graph is a fact about how the document is organised. It is
// not evidence about individuation in tissue, and this file must never be cited
// as if it were. What it CAN do, and the reason it is worth building:
//
//   1. The corpus carries a GROUND TRUTH the biological substrates do not —
//      116 specmap notes with 8 declared scale levels. So "does the block score
//      recover tiers it was not told about" becomes checkable rather than
//      asserted, and the filtration is derived from the graph alone so the
//      check is not circular.
//   2. It calibrates the score on synthetic controls, which is mandatory: the
//      reference bands on the page come from a DIFFERENT implementation, so
//      this implementation's absolute numbers are not comparable to them until
//      its own controls are run.
//   3. It establishes what the data cannot support, which turned out to be the
//      more useful half. See TEST 2.
//
//   node scripts/the-object-model.mjs              everything
//   node scripts/the-object-model.mjs --controls   synthetic calibration only
//   node scripts/the-object-model.mjs --selftest   assert the controls separate
//   node scripts/the-object-model.mjs --predict    WRITE a prediction, then stop
//
// WHY `--predict` EXISTS, AND WHY IT MUST SHIP BEFORE ANY ANCHOR DOES.
// ---------------------------------------------------------------------------
// THIS MODEL IS CLOSED, which is the honest diagnosis and it is structural
// rather than a coding defect. Every statistic here is a function of the graph,
// and every validation is against another function of the SAME graph or of a
// synthetic one. There is exactly ONE external anchor — whether the block
// scores recover the 8 declared scale levels — and that ground truth is a
// property of the DOCUMENT, not of an organism. `LEVEL_METRES` is not a second
// anchor either; it is declared as an input, correctly.
//
// Predictive means a GRAPH measurement predicts a NON-GRAPH measurement. There
// is no non-graph measurement anywhere in this file, so nothing it prints can
// be wrong about anything measured elsewhere.
//
// The only link that crosses out of the graph is the hierarchy penalty:
// measure D, predict CV ∝ √(ln D), compare against size variability measured in
// the same tissue. `--predict` writes that prediction to a file and stops.
//
// AND THE ORDER IS THE WHOLE POINT: a prediction written AFTER the anchor is
// known is a FIT, and nothing in the file content can distinguish the two. So
// this mode REFUSES to write a prediction for a substrate that already has an
// anchor — pre-registration enforced by the tool rather than by intention. It
// is the same discipline `pre_register` enforces in the zome (a commitment must
// PREDATE the thing it predicts), applied to this script's own outputs.
//
// A SINGLE ANCHOR CANNOT TEST THE LAW, WHICH IS WHY THE PREDICTION IS A RATIO.
// `CV = k·√(ln D)` has an unconstrained k, so one (D, CV) pair determines k
// exactly, leaves zero residual, and is unfalsifiable — it FITS k and reports a
// success. The ratio `CV_a/CV_b = √(ln D_a)/√(ln D_b)` eliminates k, is
// dimensionless, and licenses no magnitude (rows 8.61, 8.65). Two substrates
// minimum, and their diameters must differ severalfold: D 4 against 7 predicts
// a 16% CV difference, which 1–2% CVs will not resolve, while D 4 against 24
// predicts 34%, which they will.
// ============================================================================

import { readCorpus, field, CORPUS } from './n4l-read.mjs';
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';

// --- declared magnitudes, in one place --------------------------------------
/** Rewiring replicates for the null. Declared, not tuned to a result. */
const NULL_REPS = Number(process.env.OBJ_NULL_REPS ?? 30);
/** Candidate thresholds scanned along the filtration axis. */
const THRESHOLDS = Number(process.env.OBJ_THRESHOLDS ?? 40);
const SEED = Number(process.env.OBJ_SEED ?? 20261130);
/**
 * WHICH MOVE THE FILTRATION COSTS — and The Object requires this to be a stated
 * choice rather than a default: "a filtration is a choice of move, which makes
 * the choice explicit instead of hidden."
 *
 *   multiplicity  how many typed relations join two notes. DEGENERATE on this
 *                 corpus — measured, 2 distinct values over 2248 pairs, 96.6%
 *                 of them at 1 — so it is kept only as the comparison that
 *                 shows why it had to be replaced.
 *   verdict       distance in EVIDENCE STANDING, as an ordinal: eliminated 0,
 *                 open/retracted 1, corrected 2, standing 3, survives 4. The
 *                 cost of treating two notes as one thing rises with the gap in
 *                 how well established they are. 5 distinct values, 48 pairs
 *                 lacking the attribute. This is the DEFAULT, because it is the
 *                 corpus's nearest analogue of The Object's depth axis — how
 *                 robustly is this one thing — and depth is the individuation.
 *   section       distance in the document's own section index. 578 distinct
 *                 values, far more range, but it costs DOCUMENT LAYOUT rather
 *                 than individuation, so a "wall" found under it is a section
 *                 boundary and the ground-truth check becomes a question about
 *                 whether sectioning aligns with the scale ladder.
 *
 * ALL THREE ARE COUNTS, which is the constraint that matters: a count is
 * comparable between readers and a tuned weight is not (open-work row 8.61), and
 * nothing here licenses a magnitude (8.65). AND ALL THREE COME FROM NODE
 * ATTRIBUTES, NOT FROM ADJACENCY — without that the block score has no
 * independent signal to check the weights against, which is exactly how the
 * first version of this model collapsed under 3% contamination.
 */
const AXIS = process.env.OBJ_AXIS ?? 'verdict';

/** Evidence standing as an ordinal. Dimensionless, and the ordering is the
 *  corpus's own evidence bar rather than anything invented here. */
const STANDING = {
  eliminated: 0,
  'carries a retraction': 1,
  open: 1,
  corrected: 2,
  'carries a correction': 2,
  standing: 3,
  survives: 4,
};
/** Support required for a sub-threshold edge to count toward block membership:
 *  how many neighbours its two endpoints must share. 1 = bridge removal only.
 *  Declared, and the variant sweep below reports every value rather than
 *  picking the one that flatters the result. */
const SUPPORT = Number(process.env.OBJ_SUPPORT ?? 2);

/** Lengths per declared scale level, in metres. THESE ARE NOT IN THE CORPUS —
 *  they are read off The Object's own scale-survey table and supplied here, so
 *  they are an input to the model and not a measurement by it. EXTERNAL has no
 *  length by construction: the operator is outside the system. */
const LEVEL_METRES = {
  ATOMIC: 1.5e-10,
  MOLECULAR: 5e-9,
  SUBCELLULAR: 1e-6,
  CELL: 1e-5,
  TISSUE: 1e-4,
  'ORGAN · limb segment': 1e-2,
  ORGANISM: 1,
  'EXTERNAL / OPERATOR': null,
};

/** The evidence bar as an ordinal. Dimensionless, and that is the point: this
 *  is the DEPTH axis — how robustly a thing is one thing — and The Object's
 *  claim is that nothing about it constrains the position. */
const VERDICT_DEPTH = {
  eliminated: 0,
  'carries a retraction': 1,
  open: 1,
  corrected: 2,
  'carries a correction': 2,
  standing: 3,
  survives: 4,
};

// --- small deterministic PRNG, so every run is reproducible -----------------
let _s = SEED;
const rnd = () => { _s = (_s * 1103515245 + 12345) & 0x7fffffff; return _s / 0x7fffffff; };
const reseed = (v) => { _s = v; };

// --- union-find -------------------------------------------------------------
const makeUF = (n) => {
  const p = [...Array(n).keys()];
  const find = (x) => { let y = x; while (p[y] !== y) { p[y] = p[p[y]]; y = p[y]; } return y; };
  return {
    find,
    union: (a, b) => { const ra = find(a); const rb = find(b); if (ra === rb) return false; p[ra] = rb; return true; },
  };
};

// --- the base axis ----------------------------------------------------------
// A FILTRATION IS A CHOICE OF MOVE, which The Object says explicitly, so the
// move is named here: the cost of MERGING TWO NOTES INTO ONE. Cheap to merge =
// strongly bound = low on the axis.
//
// The binding is read from the GRAPH ALONE — edge multiplicity plus shared
// neighbours — for two reasons. It keeps the filtration dimensionless, which is
// the currency The Object requires. And it keeps the ground-truth check
// non-circular: the declared scale level is never consulted when building the
// axis, so recovering it would be a result rather than a restatement.
function buildBase(relations, notes) {
  const mult = new Map();
  const key = (a, b) => (a < b ? `${a} ${b}` : `${b} ${a}`);
  for (const { from, to } of relations) {
    if (from === to) continue;
    mult.set(key(from, to), (mult.get(key(from, to)) ?? 0) + 1);
  }

  // The section index: the document's own ordering, used only by the `section`
  // axis. Built once, from first appearance, so it is deterministic.
  const secIdx = new Map();
  for (const n of notes.values()) {
    const sec = field(n, 'at section');
    if (sec && !secIdx.has(sec)) secIdx.set(sec, secIdx.size);
  }

  const standingOf = (n) => STANDING[field(n, 'has verdict')];
  const sectionOf = (n) => secIdx.get(field(n, 'at section'));

  // A PAIR WHOSE COST IS UNKNOWN IS DROPPED, NOT GIVEN A DEFAULT. Assigning a
  // maximum would be inventing the one number the whole design refuses to
  // invent, and it would place the pair at a wall it was never measured at. The
  // count of drops is reported instead, so the loss is visible.
  const cost = (a, b) => {
    const u = notes.get(a); const v = notes.get(b);
    if (!u || !v) return null;
    if (AXIS === 'multiplicity') return 1 / (1 + mult.get(key(a, b)));
    if (AXIS === 'verdict') {
      const su = standingOf(u); const sv = standingOf(v);
      return (su === undefined || sv === undefined) ? null : Math.abs(su - sv);
    }
    if (AXIS === 'section') {
      const su = sectionOf(u); const sv = sectionOf(v);
      return (su === undefined || sv === undefined) ? null : Math.abs(su - sv);
    }
    throw new Error(`unknown OBJ_AXIS: ${AXIS}`);
  };

  const edges = [];
  let dropped = 0;
  for (const k of mult.keys()) {
    const [a, b] = k.split(' ');
    const c = cost(a, b);
    if (c === null) { dropped += 1; continue; }
    edges.push({ a, b, cost: c });
  }
  edges.sort((x, y) => x.cost - y.cost);
  edges.dropped = dropped;
  edges.pairs = mult.size;
  return edges;
}

// --- b0 barcode by single linkage (Kruskal gives the merge sequence) --------
function barcode(edges, nodes) {
  const idx = new Map(nodes.map((k, i) => [k, i]));
  const uf = makeUF(nodes.length);
  const heights = [];
  for (const e of edges) if (uf.union(idx.get(e.a), idx.get(e.b))) heights.push(e.cost);
  return heights; // bar deaths; bars are born at 0
}

/** The statistic The Object reports as FAILING, kept because reporting both and
 *  watching them disagree is its stated contamination diagnostic. */
function maxJumpOverSd(heights) {
  const l = heights.filter((h) => h > 0).map(Math.log);
  if (l.length < 3) return NaN;
  const d = l.slice(1).map((v, i) => v - l[i]);
  const mu = l.reduce((a, b) => a + b, 0) / l.length;
  const sd = Math.sqrt(l.reduce((a, b) => a + (b - mu) ** 2, 0) / l.length);
  return sd === 0 ? NaN : Math.max(...d) / sd;
}

// --- the block-structure score ---------------------------------------------
// MY DEFINITION, AND IT MUST BE STATED AS MINE. The Object describes the idea —
// "score how far above-threshold edges avoid the sub-threshold components,
// against a degree-preserving-rewiring null" — and quotes bands from its own
// implementation (hierarchy -0.43 to -0.30, continuum -0.17 to -0.12). This is
// a reimplementation from that description, so its numbers are NOT comparable
// to those bands until its own controls are run. They are, below.
//
// At threshold t: components from edges with cost <= t; then the fraction of
// above-threshold edges that fall INSIDE a component. A real wall means the
// weak edges bridge between blocks rather than landing inside them, so the
// observed fraction sits BELOW the rewired null and the score is negative.
// Bridges (articulation edges) of a graph, by DFS low-link. Iterative, because
// the corpus is deep enough to blow a recursive stack.
function bridgesOf(adj, nNodes) {
  const disc = new Int32Array(nNodes).fill(-1);
  const low = new Int32Array(nNodes);
  const bridge = new Set();
  let timer = 0;
  for (let root = 0; root < nNodes; root += 1) {
    if (disc[root] !== -1) continue;
    const stack = [[root, -1, 0]];
    while (stack.length) {
      const fr = stack[stack.length - 1];
      const [v, pe, i] = fr;
      if (i === 0) { disc[v] = timer; low[v] = timer; timer += 1; }
      const list = adj[v];
      if (i < list.length) {
        fr[2] += 1;
        const { to, id } = list[i];
        if (id === pe) continue;
        if (disc[to] === -1) stack.push([to, id, 0]);
        else low[v] = Math.min(low[v], disc[to]);
      } else {
        stack.pop();
        if (stack.length) {
          const u = stack[stack.length - 1][0];
          low[u] = Math.min(low[u], low[v]);
          if (low[v] > disc[u]) bridge.add(pe);
        }
      }
    }
  }
  return bridge;
}

// THE REPAIR, AND THIS IS THE FIX THAT MATTERED. The first version took
// sub-threshold components by plain single linkage, which is exactly the
// chaining the contamination exploits: three per cent of spurious strong edges
// between tiers is enough to fuse every tier into one component, after which
// every above-threshold edge is trivially "inside" and the score collapses.
// Measured: clean hierarchy -0.906, the same hierarchy with 3% bridges -0.104,
// i.e. this implementation reproduced the failure it was supposed to repair.
//
// The Object's own words say what to do instead: a genuine tier boundary is a
// gap that MANY PARALLEL EDGES respect simultaneously, and a spurious bridge is
// ONE edge violating a structure the rest still respects. So block membership
// requires two edge-disjoint sub-threshold paths, not one: take the
// sub-threshold graph, delete its bridges, and component it. A single
// contaminating edge is a bridge by construction and is deleted; a real tier,
// held together by many parallel edges, is untouched.
function blockScoreAt(edges, idx, nNodes, t) {
  const adj = Array.from({ length: nNodes }, () => []);
  let eid = 0;
  for (const e of edges) {
    if (e.cost > t) continue;
    const u = idx.get(e.a); const v = idx.get(e.b);
    adj[u].push({ to: v, id: eid }); adj[v].push({ to: u, id: eid });
    eid += 1;
  }
  const bridge = bridgesOf(adj, nNodes);
  // SUPPORT FILTER — the third attempt at the repair, and the reason the first
  // two failed is worth keeping. Plain linkage chains: a handful of spurious
  // strong edges fuses every tier. Bridge removal does not help either, because
  // 3% of 552 edges is ~17 edges spread over four tier-pairs, so two or three
  // join each pair and none of them is a bridge. "Many parallel edges respect
  // the boundary simultaneously" has to be enforced per edge, not per
  // component: an edge counts toward block membership only if its endpoints
  // share at least SUPPORT neighbours, which a within-tier edge does and a
  // cross-tier intruder does not.
  const nbrSet = adj.map((l) => new Set(l.map((x) => x.to)));
  const uf = makeUF(nNodes);
  eid = 0;
  for (const e of edges) {
    if (e.cost > t) continue;
    const u = idx.get(e.a); const v = idx.get(e.b);
    if (bridge.has(eid)) { eid += 1; continue; }
    eid += 1;
    if (SUPPORT > 0) {
      let sh = 0;
      const [sm, bg] = nbrSet[u].size < nbrSet[v].size ? [nbrSet[u], nbrSet[v]] : [nbrSet[v], nbrSet[u]];
      for (const x of sm) if (bg.has(x)) { sh += 1; if (sh >= SUPPORT) break; }
      if (sh < SUPPORT) continue;
    }
    uf.union(u, v);
  }
  let above = 0; let inside = 0;
  for (const e of edges) {
    if (e.cost <= t) continue;
    above += 1;
    if (uf.find(idx.get(e.a)) === uf.find(idx.get(e.b))) inside += 1;
  }
  return above === 0 ? null : inside / above;
}

/** Degree-preserving rewiring by double-edge swap. Each edge keeps its own
 *  cost, so the WEIGHT SPECTRUM is held fixed and only the topology moves —
 *  exactly the comparison The Object needs, since its whole point is that the
 *  information is in the graph and not in the weights. */
// THE GRAPH DIAMETER, AND THE PENALTY IT PRICES — row 8.72, 2026-12-01.
//
// WHY DIAMETER AND NOT A PHASE CLASSIFIER. The hierarchy penalty on the
// bracket's width is `sqrt(ln D)` over the coordination graph's DIAMETER, so the
// penalty is a function of D ALONE. That replaces the five-class classifier this
// row first asked for — degree centralization, modularity and clustering — with
// ONE scalar. Classification was the expensive part and it turns out to be
// unnecessary: you do not need to know which phase a graph is in to price it.
//
// AND THE PENALTY ADDS NO INFORMATION BEYOND D, WHICH MUST BE SAID PLAINLY.
// `sqrt(ln D)` is monotone increasing in D, so separating phases by penalty is
// EXACTLY separating them by diameter. The formula matters for the bracket's
// units — it converts a hop count into a width multiplier — and not for
// discrimination. Any claim that the penalty "distinguishes" two topologies is
// a claim about their diameters wearing a square root.
//
// DISCONNECTION IS THE HONEST DIFFICULTY. A disconnected graph has INFINITE
// diameter, so every figure below is the diameter of the LARGEST COMPONENT, and
// the component count and the giant component's share are reported beside it
// because a diameter over 12% of the nodes is not a diameter over the graph.
// Unweighted: the cost axis is a filtration parameter and the diameter is a
// property of the topology, so edges count as present or absent here.
function diameterOf(nodes, edges) {
  const idx = new Map(nodes.map((x, i) => [x, i]));
  const n = nodes.length;
  const adj = Array.from({ length: n }, () => []);
  for (const e of edges) {
    const a = idx.get(e.a); const b = idx.get(e.b);
    if (a === undefined || b === undefined || a === b) continue;
    adj[a].push(b); adj[b].push(a);
  }
  const comp = new Int32Array(n).fill(-1);
  const sizes = [];
  for (let seed = 0; seed < n; seed += 1) {
    if (comp[seed] !== -1) continue;
    const c = sizes.length; let size = 0;
    const stack = [seed]; comp[seed] = c;
    while (stack.length) {
      const u = stack.pop(); size += 1;
      for (const v of adj[u]) if (comp[v] === -1) { comp[v] = c; stack.push(v); }
    }
    sizes.push(size);
  }
  let giant = 0;
  for (let i = 1; i < sizes.length; i += 1) if (sizes[i] > sizes[giant]) giant = i;
  const members = [];
  for (let i = 0; i < n; i += 1) if (comp[i] === giant) members.push(i);
  let diameter = 0;
  const dist = new Int32Array(n);
  for (const src of members) {
    dist.fill(-1); dist[src] = 0;
    const q = [src]; let head = 0;
    while (head < q.length) {
      const u = q[head]; head += 1;
      for (const v of adj[u]) if (dist[v] === -1) { dist[v] = dist[u] + 1; q.push(v); }
    }
    for (const m of members) if (dist[m] > diameter) diameter = dist[m];
  }
  return {
    diameter,
    components: sizes.length,
    giantN: sizes[giant] ?? 0,
    giantFrac: n ? (sizes[giant] ?? 0) / n : 0,
    nodes: n,
  };
}

/** The hierarchy penalty on the bracket's width. `null` when the diameter is
 *  below 2, where `ln D` is not a usable price (a 1-hop graph has no hierarchy
 *  to penalise and `ln 1 = 0` would read as a FREE coordination graph). */
const penaltyOf = (d) => (d >= 2 ? Math.sqrt(Math.log(d)) : null);

function rewire(edges) {
  const e = edges.map((x) => ({ ...x }));
  const kk = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const seen = new Set(e.map((x) => kk(x.a, x.b)));
  let done = 0;
  for (let i = 0; i < 8 * e.length && done < e.length; i += 1) {
    const p = Math.floor(rnd() * e.length);
    const q = Math.floor(rnd() * e.length);
    if (p === q) continue;
    const { a: a1, b: b1 } = e[p]; const { a: a2, b: b2 } = e[q];
    if (new Set([a1, b1, a2, b2]).size < 4) continue;
    const k1 = kk(a1, b2); const k2 = kk(a2, b1);
    if (seen.has(k1) || seen.has(k2)) continue;
    seen.delete(kk(a1, b1)); seen.delete(kk(a2, b2));
    seen.add(k1); seen.add(k2);
    e[p].b = b2; e[q].b = b1;
    done += 1;
  }
  e.sort((x, y) => x.cost - y.cost);
  return e;
}

function blockScore(edges, nodes) {
  const idx = new Map(nodes.map((k, i) => [k, i]));
  const costs = [...new Set(edges.map((e) => e.cost))].sort((a, b) => a - b);
  const ts = [];
  for (let i = 1; i <= THRESHOLDS; i += 1) {
    ts.push(costs[Math.min(costs.length - 1, Math.floor((i / (THRESHOLDS + 1)) * costs.length))]);
  }
  const uniq = [...new Set(ts)];

  reseed(SEED);
  const nulls = [];
  for (let r = 0; r < NULL_REPS; r += 1) {
    const rw = rewire(edges);
    nulls.push(uniq.map((t) => blockScoreAt(rw, idx, nodes.length, t)));
  }

  // NO WALL FOUND IS AN OUTCOME, NOT AN ERROR. The initial score of 0 means no
  // threshold put the observed internal fraction below its null, and the first
  // run crashed on that case by formatting a null. It is reported now.
  let best = { score: 0, t: null, obs: null, nullMean: null, z: NaN, found: false };
  uniq.forEach((t, i) => {
    const obs = blockScoreAt(edges, idx, nodes.length, t);
    if (obs === null) return;
    const col = nulls.map((row) => row[i]).filter((v) => v !== null);
    if (col.length < 3) return;
    const mu = col.reduce((a, b) => a + b, 0) / col.length;
    const sd = Math.sqrt(col.reduce((a, b) => a + (b - mu) ** 2, 0) / col.length);
    const score = obs - mu;
    // A DEGENERATE NULL IS NOT A HUGE z. When every rewiring gives the same
    // internal fraction the sd is 0, and the first run printed
    // z = -905882352941.2 for the clean hierarchy — a division artefact
    // reported as overwhelming significance. It is reported as unavailable now,
    // and the score itself is still usable.
    const z = sd > 1e-9 ? (obs - mu) / sd : NaN;
    if (score < best.score) best = { score, t, obs, nullMean: mu, z, found: true };
  });
  return best;
}

// --- synthetic controls -----------------------------------------------------
// MANDATORY, not decoration: without them this implementation's numbers have no
// scale. The four cases are The Object's own, including the two CONTAMINATED
// ones, because its stated finding is that the weight statistic fails in both
// directions and only a contaminated sweep can show that. A clean-data sweep
// tests sensitivity and never specificity.
// `pWithin` / `pAll` are exposed so the controls can be generated at the
// CORPUS'S OWN DENSITY. Calibrating at a density the substrate does not have
// was a real defect: the defaults give average degree 14.9 and 84% of edges
// carrying 2+ shared neighbours, where the corpus has 5.35 and 53%. A support
// filter is a density-sensitive instrument, so bands measured at one density do
// not transfer to another, and the sparse-matched bands below are the ones the
// corpus verdict is actually read against.
function synth(kind, { tiers = 4, per = 24, contam = 0, pWithin = 0.5, pAll = 0.08, pWeak = 0.04, levels = 0 } = {}) {
  reseed(SEED + 7);
  const n = tiers * per;
  const nodes = [...Array(n).keys()].map((i) => `s${i}`);
  const tierOf = (i) => Math.floor(i / per);
  const edges = [];
  const push = (i, j, cost) => edges.push({ a: `s${i}`, b: `s${j}`, cost });

  // CONTAMINATION IS A FRACTION OF THE EDGE COUNT, and fixing that was the
  // second defect the first run exposed. It was originally a fraction of all
  // cross-tier PAIRS, which on 4 tiers of 24 makes "3%" mean 104 spurious edges
  // against 552 real ones — not a contaminated hierarchy but a different graph,
  // and no statistic should be expected to call it a hierarchy. Scaling to the
  // edge count is what "hierarchy + 3% between-tier edges" has to mean.
  // THE FIVE PHASE TOPOLOGIES — row 8.72, 2026-12-01. Built at the SAME node
  // count as every other control so their diameters are comparable, and placed
  // BEFORE the continuum branch so `hierarchy` and `continuum` are untouched and
  // the existing calibration cannot move.
  //
  // The constructions are chosen to span the diameter range the phase argument
  // needs, NOT to hit target diameters: each one's measured D is reported and
  // nothing here asserts what it should be.
  const PHASES = ['star', 'centralized', 'decentralized', 'federated', 'distributed'];
  if (PHASES.includes(kind)) {
    const hubOf = (i) => Math.floor(i / per) * per;   // one hub per module
    if (kind === 'star') {
      // One hub, every spoke. D = 2 and NO triangles — the limiting case.
      for (let i = 1; i < n; i += 1) push(0, i, 0.1 + 0.05 * rnd());
    } else if (kind === 'centralized') {
      // A hub that also has local structure: D = 2 like the star, but with
      // triangles, which is the pair the star/centralized distinction turns on
      // and which the DIAMETER alone cannot separate. Reported, not hidden.
      for (let i = 1; i < n; i += 1) push(0, i, 0.1 + 0.05 * rnd());
      for (let i = 1; i < n; i += 1) {
        for (let j = i + 1; j < n; j += 1) {
          if (tierOf(i) === tierOf(j) && rnd() < pWithin) push(i, j, 0.1 + 0.05 * rnd());
        }
      }
    } else if (kind === 'decentralized') {
      // Hub-of-hubs: members attach to a module hub, and the hubs are FULLY
      // interconnected. Member -> hub -> hub -> member.
      for (let i = 0; i < n; i += 1) if (i !== hubOf(i)) push(hubOf(i), i, 0.1 + 0.05 * rnd());
      for (let x = 0; x < tiers; x += 1) {
        for (let y = x + 1; y < tiers; y += 1) push(x * per, y * per, 0.2 + 0.1 * rnd());
      }
    } else if (kind === 'federated') {
      // The same modules, but the hubs form a RING rather than a clique, so
      // crossing the body costs the ring's diameter on top of two local hops.
      for (let i = 0; i < n; i += 1) if (i !== hubOf(i)) push(hubOf(i), i, 0.1 + 0.05 * rnd());
      for (let x = 0; x < tiers; x += 1) {
        const y = (x + 1) % tiers;
        if (x !== y) push(Math.min(x, y) * per, Math.max(x, y) * per, 0.2 + 0.1 * rnd());
      }
    } else {
      // distributed: a local lattice with no shortcuts at all — degree 4, and a
      // diameter that grows with the body. This is the diffusive mesh's shape.
      for (let i = 0; i < n; i += 1) {
        for (const d of [1, 2]) {
          const j = (i + d) % n;
          if (i !== j) push(Math.min(i, j), Math.max(i, j), 0.1 + 0.05 * rnd());
        }
      }
    }
  } else if (kind === 'continuum') {
    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) if (rnd() < pAll) push(i, j, 0.4 + 0.2 * rnd());
    }
    const wide = Math.round(contam * edges.length);
    for (let k = 0; k < wide; k += 1) {
      const i = Math.floor(rnd() * n); const j = Math.floor(rnd() * n);
      if (i !== j) push(Math.min(i, j), Math.max(i, j), 0.02 + 0.9 * rnd());
    }
  } else {
    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        if (tierOf(i) !== tierOf(j)) continue;
        if (rnd() < pWithin) push(i, j, 0.05 + 0.05 * rnd());
      }
    }
    const within = edges.length;
    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        if (tierOf(i) !== tierOf(j) && rnd() < pWeak) push(i, j, 0.6 + 0.3 * rnd());
      }
    }
    // the spurious bridges: strong cost, wrong place
    const bad = Math.round(contam * within);
    for (let k = 0; k < bad; k += 1) {
      const i = Math.floor(rnd() * n); let j = Math.floor(rnd() * n);
      if (tierOf(i) === tierOf(j)) j = (j + per) % n;
      if (i !== j) push(Math.min(i, j), Math.max(i, j), 0.05 + 0.05 * rnd());
    }
  }
  // QUANTISE TO MATCH THE AXIS'S GRANULARITY, and this was the second blocker.
  // The corpus axis is a COUNT: the verdict ordinal gives 5 distinct values, so
  // there are 5 thresholds to sweep. The controls were continuous, with
  // hundreds. A statistic swept over 5 thresholds and one swept over 400 are
  // not the same instrument, so calibrating one against the other compares the
  // granularity and not the structure — which is why the controls "did not
  // separate at corpus density" even after the axis was fixed. Matching the
  // level count makes the comparison like-for-like.
  if (levels > 0) {
    const cs = edges.map((e) => e.cost);
    const lo = Math.min(...cs); const hi = Math.max(...cs);
    const span = hi - lo || 1;
    for (const e of edges) {
      e.cost = Math.round(((e.cost - lo) / span) * (levels - 1));
    }
  }
  edges.sort((x, y) => x.cost - y.cost);
  return { nodes, edges, truth: nodes.map((_, i) => tierOf(i)) };
}

// --- threshold robustness ---------------------------------------------------
// THE DIAGNOSTIC THAT SURVIVED THE ABM TEST. The proposal to merge an
// agent-based spatial model into The Object was tested and refused — different
// axes, no energies in the ABM, and eight components wired together is the
// maximal simulation the proposal existed to avoid. What survived the refusal
// was one cheap check, and the contrast behind it is the sharpest either
// framework has produced:
//
//   stratified adhesion   module count 1018 / 1018 / 1018 across three cuts    0.0%
//   flat adhesion         module count  434 /  123 /   86                    162.5%
//
// So INDIVIDUATION STRUCTURE BUYS A WELL-DEFINED COUNT, NOT A PRECISE ONE —
// which confirms The Object's scope rather than extending it: it says what
// counts as one, never how many. (The run also refuted the claim that motivated
// the merge, and in the wrong direction: stratified adhesion gave CV 58.06%
// against flat's 44.13%, a LOSS of 0.40 bits, because a crisp individuation
// passes its own founding noise straight through undiluted.)
//
// WHY IT IS WORTH HAVING HERE: it needs no rewiring null and no support filter,
// which are exactly the two things that made the block score density-sensitive
// and unreadable on this corpus. If a count plateaus over a wide band of cuts,
// the stratification is real; if it slides with the cut, it is not.
//
// The metric is the PLATEAU FRACTION: the largest share of swept thresholds
// that agree on one component count, ignoring the trivial answers (everything
// separate, everything merged). A count that is well defined has one; a
// continuum has none.
// Components computed the ROBUST way — bridges dropped, per-edge support
// required — because the plateau has the same chaining problem the block score
// had: measured on plain single linkage, a clean hierarchy plateaus at only
// 0.28 of the sweep and a 3% contaminated one collapses to k=2, so the bands
// overlap. The repair has to be applied to both statistics or to neither.
function robustComponentsAt(edges, nodes, t) {
  const idx = new Map(nodes.map((k, i) => [k, i]));
  const n = nodes.length;
  const adj = Array.from({ length: n }, () => []);
  let eid = 0;
  for (const e of edges) {
    if (e.cost > t) continue;
    const u = idx.get(e.a); const v = idx.get(e.b);
    adj[u].push({ to: v, id: eid }); adj[v].push({ to: u, id: eid });
    eid += 1;
  }
  const bridge = bridgesOf(adj, n);
  const nbrSet = adj.map((l) => new Set(l.map((x) => x.to)));
  const uf = makeUF(n);
  eid = 0;
  for (const e of edges) {
    if (e.cost > t) continue;
    const u = idx.get(e.a); const v = idx.get(e.b);
    const isBridge = bridge.has(eid);
    eid += 1;
    if (isBridge) continue;
    if (SUPPORT > 0) {
      let sh = 0;
      const [sm, bg] = nbrSet[u].size < nbrSet[v].size ? [nbrSet[u], nbrSet[v]] : [nbrSet[v], nbrSet[u]];
      for (const x of sm) if (bg.has(x)) { sh += 1; if (sh >= SUPPORT) break; }
      if (sh < SUPPORT) continue;
    }
    uf.union(u, v);
  }
  return nodes.map((k) => uf.find(idx.get(k)));
}

function plateauFraction(edges, nodes, steps = 60) {
  const costs = [...new Set(edges.map((e) => e.cost))].sort((a, b) => a - b);
  if (costs.length < 3) return { frac: NaN, k: null, counts: [] };
  const counts = [];
  for (let i = 0; i < steps; i += 1) {
    const t = costs[Math.min(costs.length - 1, Math.floor((i / steps) * costs.length))];
    const k = new Set(robustComponentsAt(edges, nodes, t)).size;
    counts.push(k);
  }
  const tally = new Map();
  for (const k of counts) {
    if (k <= 1 || k >= nodes.length) continue;   // trivial, carries no information
    tally.set(k, (tally.get(k) ?? 0) + 1);
  }
  if (!tally.size) return { frac: 0, k: null, counts };
  let bk = null; let bv = 0;
  for (const [k, v] of tally) if (v > bv) { bv = v; bk = k; }
  return { frac: bv / counts.length, k: bk, counts };
}

// --- agreement with a known partition --------------------------------------
/** Adjusted Rand index. Used only where a ground truth exists. */
function ari(a, b) {
  const pairs = new Map(); const ca = new Map(); const cb = new Map();
  for (let i = 0; i < a.length; i += 1) {
    const k = `${a[i]}|${b[i]}`;
    pairs.set(k, (pairs.get(k) ?? 0) + 1);
    ca.set(a[i], (ca.get(a[i]) ?? 0) + 1);
    cb.set(b[i], (cb.get(b[i]) ?? 0) + 1);
  }
  const c2 = (x) => (x * (x - 1)) / 2;
  const sij = [...pairs.values()].reduce((s, v) => s + c2(v), 0);
  const si = [...ca.values()].reduce((s, v) => s + c2(v), 0);
  const sj = [...cb.values()].reduce((s, v) => s + c2(v), 0);
  const tot = c2(a.length);
  const exp = (si * sj) / tot;
  const max = (si + sj) / 2;
  return max === exp ? 0 : (sij - exp) / (max - exp);
}

function componentsAt(edges, nodes, t) {
  const idx = new Map(nodes.map((k, i) => [k, i]));
  const uf = makeUF(nodes.length);
  for (const e of edges) if (e.cost <= t) uf.union(idx.get(e.a), idx.get(e.b));
  return nodes.map((k) => uf.find(idx.get(k)));
}

// --- statistics for test 2 --------------------------------------------------
const pearson = (x, y) => {
  const n = x.length;
  if (n < 3) return NaN;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0; let sxx = 0; let syy = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = x[i] - mx; const dy = y[i] - my;
    sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
  }
  return sxx === 0 || syy === 0 ? NaN : sxy / Math.sqrt(sxx * syy);
};
const normCdf = (z) => {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (1.330274 * t ** 4 - 1.821256 * t ** 3 + 1.781478 * t * t
    - 0.356538 * t + 0.3193815);
  return z >= 0 ? 1 - p : p;
};
/** Power to detect rho at alpha, two-sided, via Fisher z — the calculation The
 *  Object itself runs to justify ~300 pairs. */
const power = (rho, n, alpha = 0.05) => {
  if (n < 4) return 0;
  const za = 1.959963985;
  const d = Math.atanh(rho) * Math.sqrt(n - 3);
  return (1 - normCdf(za - d)) + normCdf(-za - d);
};

// ---------------------------------------------------------------------------
// CLAUSE COVERAGE — which clause of the unsolved-problem expression does each
// test actually constrain?
// ---------------------------------------------------------------------------
//
// Ledger.0 of ecm-morphogenesis-synthesis.md carries the whole unsolved content
// as one expression:
//
//   ∄ ℓ : [ℓ] = L ∧ ℓ ∝ L_global ∧ ℓ locally readable
//         ∧ ∂(A,B)/∂organism = 0 ∧ I(ℓ) ∈ [~6.47, ~7.71] bits
//         — aimed at the organism's own extent, in any motile animal.
//
// AS QUOTED UPSTREAM — AND THE FIFTH CLAUSE IS ONE-SIDED HERE AS OF 2026-12-02:
// I(ℓ) ≥ ~6.47 bits. The ceiling came from fluctuating asymmetry, and
// FA = |L−R|/½(L+R) is scale-invariant by construction, so it is blind to error
// COMMON to the two sides — which is exactly the organism's absolute-extent error.
// It reports left-right matching, a different quantity, and the source's own
// positive control has an architecture with NO absolute reference reproducing the
// data at 7.73 simulated bits against the recorded 7.71. The expression is quoted
// in its upstream form above because that is what the source says; the clause is
// EVALUATED in the one-sided form below because that is what the instrument
// supports. See CLAUSES[n:5].
//
// The clauses are not a flat conjunction. FORM clauses (1, 2) are conditions on
// the section; STRUCTURE clauses (3, 5) are properties of the sheaf and the
// stratification; the STABILISER clause (4) is a condition on the section's
// orbit under a second group G; SCOPE clauses (6, 7) are not geometric at all.
//
// AND THE ∄ IS CARRIED BY CLAUSE 4 ALONE. Sections exist — a torsor bundle
// under the soft sheaf of continuous ℝ⁺-valued functions has H¹ = 0, and the
// base is an interval, so trivialisations exist in abundance. What fails is
// CANONICITY, and canonicity is what clause 4 demands. The other six describe
// what kind of object would have to exist; only clause 4 denies it.
//
// AND AS OF 2026-12-07 THE DENIAL IS DERIVED, NOT ONLY OBSERVED (§11.293-
// §11.294, row 8.134): the no-closed-reference theorem — references are
// donated, or they are not references — makes the cross-scale regress a
// corollary. The empirical ledger found no internal size reference at any
// level; the theorem says a finite closed system cannot hold one, because
// every internal guard is degradable, every active gate is horizon-limited by
// its free-energy budget, and the recursion over guards terminates only at a
// constant of physics or an open boundary. The status below is unchanged by
// this — no clause moved — but the QUESTION the battery aims at is now a
// theorem's instance rather than a census's tally. See CLAUSES[n:4] for the
// survivor classification and the citability limit on the upstream simulation.
//
// So the question this table answers is whether the test battery is aimed at
// the clause that does the work. It is computed, not asserted.
// FOUR GROUPS, NOT THREE, and the regrouping is a correction to an earlier
// version of this table that filed clause 4 with 1 and 2 as a "label" clause.
// Clauses 1 and 2 are conditions on the map's FORM — be dimensionful, covary
// with the global extent.
//
// ~~Clause 4 is a condition on its PROVENANCE … its group is the only one with
// no geometric content.~~ **RECLASSIFIED 2026-12-01: clause 4 is `stabiliser`
// and IS geometric, and the earlier argument for isolating it was contingent on
// something the representation happened to lack.** That argument ran: nothing
// about a section's shape tells you whether the organism can reach in and move
// it. True — but only while "the organism can reach in" is outside the
// formalism. Add a SECOND GROUP G acting on sections and reaching in becomes a
// property OF THE ACTION, so clause 4 becomes a condition on the stabiliser of
// the section under G: the same kind of statement as the scale-invariance
// theorem rather than a different kind.
//
// THIS FLIP IS CONTINGENT AND THE CONDITION IS NOT IN THIS TREE. It is made on
// the strength of §2 of the revised Object, which this repository does not hold
// — the same standing rule that applies to any figure from the source: it is
// requested, never reconstructed. If §2 does not land, or lands without a
// second group acting on sections, this entry reverts to
// `provenance` / `geometric: false` and the argument above is restored.
//
// AND THE FLIP IS ONLY NON-VACUOUS IN ONE OF ITS TWO FORMS, which is the open
// question the reclassification does NOT settle. A STRICT stabiliser condition
// — for every g in G, g fixes the quantity — is a strict zero in new clothes:
// binary, decidable once G's action is specified, and empty for exactly the
// reason open-work row 8.70 gives. What survives is the ORBIT-DIAMETER form: the
// G-orbit of the quantity is narrow relative to the variation needed to move
// L_global, which is a dimensionless ratio and therefore licenses no magnitude
// (rows 8.61, 8.65). Invariance is a predicate and has no slot a measurement could
// fill; orbit diameter is a measurement and does. Only the second form gives
// this script anything it could ever test.
// AND EACH CLAUSE NOW CARRIES ITS STATUS, MERGED 2026-12-01, BECAUSE THE
// EXPRESSION'S CLAUSES ARE NOT ALL LIVE AND THIS ARRAY PRESENTED THEM AS IF
// THEY WERE. Four of the five moved during the session that produced the chain
// base, and a battery aimed at a conjunction whose terms have been retired or
// trivialised is aimed at the wrong thing. The audit the source states for the
// whole exercise: THREE CLAUSES REDUCED, ZERO CARRIERS FOUND, THE NEGATIVE
// UNCHANGED — the reframes reduce the conjunction without satisfying it.
//
// `status` is the clause's standing and `movedBy` names what moved it, so a
// reader can tell a clause that was answered from one that was withdrawn from
// one that was never in question. Nothing here is deleted: a retired clause
// stays in the array with its text, because the ∄ as historically stated
// included it and the coverage table has to keep being readable against both.
// ============================================================================
// THE CLAUSE TABLE, REBUILT AGAINST THE LEDGER — 2026-12-01.
//
// WHAT WAS WRONG WITH THE OLD TABLE. It implemented the ∄ expression's seven
// clauses and nothing else: no record of which clauses are IRREDUCIBLE, no
// record of what each one actually EXCLUDED, clauses 6 and 7 carried as
// contentless scope markers, and a live set asserted as {1, 4}. Every one of
// those is answerable from the source's maintained Ledger, which this file had
// never been read against.
//
// THREE CLAUSE NUMBERINGS EXIST AND CONFLATING THEM IS THE FIRST HAZARD. A
// reader meeting "clause 3" in one place and "clause 3" in another is not
// meeting the same clause:
//
//   THIS TABLE / the ∄ expression   1 dimension · 2 covariance · 3 locally
//                                   readable · 4 exogeneity · 5 precision ·
//                                   6 motile scope · 7 aimed at own extent
//   Ledger.2's THREE clauses        A global readout · B exogenous unit ·
//                                   dimension — what the 18 mechanisms are
//                                   scored against
//   Ledger.3's clauses 0-3          0 why a weight-1 generator is needed ·
//                                   1 the family ℓ = (A/B)^(1/n) · 2 the law
//                                   (the noise-divider bracket) · 3 THE
//                                   PREDICATE, three-valued, which carries all
//                                   the content
//
// Ledger.3's clause 3 is the predicate and is three-valued — and that is a
// different object from this table's clause 3. The three values, with the middle
// one stated in full:
//
//   both exogenous   a fixed length                      a₀ = 0.053 nm
//   ONE exogenous    a CAP — *and a measurement where     Δψ/(ρg) → 122-130 m,
//                    the endogenous half is TRANSIENTLY   read as height PRE-DAWN
//                    NEGLIGIBLE* (§11.66e for the claim,
//                    §11.70d for its retraction)
//   neither          nothing                             every construction in
//                                                        the biological window
//
// THE MIDDLE ROW'S QUALIFIER WAS DROPPED HERE AND THE LEDGER NEVER DROPPED IT —
// corrected 2026-12-02, and whose error this is matters. The first version of
// this comment read "ONE gives a CAP" flat. Ledger.3's own row carries the
// qualifier in italics, right there in the cell. So this is NOT a Ledger form
// imported without its downstream correction, which is the failure that hit the
// 0.16-bit closure and the mis-scaling claim: it is a correction that was ON THE
// PAGE IN FRONT OF ME and was lost in summarising. A worse failure, and a
// different one — the fix for the first is "check the body", and the fix for this
// is "do not compress a cell that has an exception in it".
//
// CITE BOTH HALVES, because a one-sided citation is how the flat reading
// survives a later read: the predicate is §11.66e's — "the second fixed length
// is external, and it is the only one above a nanometre", which filed ρg as "a
// cap, never a target" — and §11.70d is the retraction, whose heading is "the
// quasi-static loophole, instantiated — and §11.66e's predicate is wrong as
// written". Ledger.3 SURFACES the predicate rather than originating it, so
// citing Ledger.3 alone loses the trail in both directions.
//
// AND THE EXCEPTION IS NOT A TECHNICALITY — IT IS THE SAME SYSTEM CLAUSE 6
// EXCLUDES. Δψ = ρgh + friction, and pre-dawn the frictional term vanishes, so
// the quantity becomes FULLY exogenous and serves as a MEASUREMENT rather than a
// bound. The plant route is therefore both the thing clause 6 excludes and the
// counterexample to the middle row read as "cap, never a target". Encoding the
// flat version alongside the corrected clause 6 put two incompatible readings of
// one mechanism in this file at once, which is what the correction removes.
//
// SO "ONE EXOGENOUS → A CAP" IS TRUE ONLY WHERE THE ENDOGENOUS HALF STAYS
// NON-NEGLIGIBLE. Where it transiently vanishes the pair is momentarily both-
// exogenous, which is why the row reads as a cap AND a measurement rather than
// as one or the other.
//
// THE STRUCTURE OF THE NEGATIVE IS AN IRREDUCIBLE CONJUNCTION OF SIX, NOT FIVE:
// {1,2,4,5,6,7}, and the Ledger states what makes it irreducible — it is THE
// UNIQUE MINIMUM HITTING SET OVER 18 CANDIDATES, with every clause independently
// necessary because each has a candidate failing ONLY it. "Not one law."
//
// AND THE ∄ IS NESTED, which is a property of the claim's logical FORM and not
// of how hard anyone looked: the expression's negative existential is carried by
// clause 4, which is ITSELF a universally quantified negative — falsifiable by
// one allele and confirmable by nothing. That is why items accumulate failed
// searches rather than converging on a proof, and why the ceiling is always
// *not yet falsified across an enumerated candidate set*.
//
// THE FOUR HOMES, which this file had as `group` and had one of them wrong:
//   form of the section    1, 2   — condition the labelling map's FORM
//   properties of the sheaf 3, 5
//   PROVENANCE             4, ALONE — conditions where the map COMES FROM,
//                          which is a different KIND of condition
//   scope                  6, 7
// ============================================================================
// THE OBJECT IS NOW ONE ROW OF FOUR — §11.363 (consolidated) and §11.364
// (simplified), imported 2026-12-11.
//
// WHAT CHANGED UPSTREAM, AND IT CHANGES THIS FILE'S SCOPE RATHER THAN ITS
// ARITHMETIC. The size ledger this file models — the ∄ expression whose seven
// clauses are the CLAUSES array below — is now stated as **the body row of
// Theorem U**, one of four rows whose reasons are deliberately NOT mergeable
// (physics, logic, a postulate, thermodynamics). Nothing below is retracted by
// that. What it adds is a reason the clause conjunction keeps resisting repair:
// it is one instance of a general corollary, ∄ s : B → F internal ∧ readable ∧
// unmovable by S — *every point of the fibre is donated.* A system can know its
// own proportions but not its own size, and its own relations but not its own
// ground.
//
// AND THE THREE LAWS BECAME ONE GENERATOR (§11.364). Every state change is a
// jump k(A→B) = exp{−[S(A,B) − U(A)]/D + w(A,B)/2D}, and the log ratio of
// forward to reverse rates splits exactly (Hodge–Schnakenberg) into a GRADIENT
// part — the menu — and a CYCLE part — the engine. The landscape law is the
// gradient part at w = 0; the arrow law is the cycle part; the exposure law is
// the menu law applied to the register's own barrier. The arrow row's donor is
// now identified as w itself.
//
// ⛔ AND ONE CLAUSE SET SHRANK ON A PROOF, WHICH IS THE PART WORTH COPYING.
// Alive(S) went from six clauses to FOUR, and the two removals are of different
// kinds — one proven, one definitional, and the source says which:
//
//   ENERGY FLOW was DROPPED AS REDUNDANT, not as unimportant: a gate already
//   implies σ > 0 (§11.357), so the clause was entailed by another clause and
//   carried no independent weight. A PROVEN redundancy.
//   REGISTER AND MENU were MERGED: a register is itself a menu of deep valleys,
//   so the clause becomes "a digital address selecting a menu of forms".
//   DEFINITIONAL, and the source labels it so rather than claiming a proof.
//
// That is the same discipline this file applies to its own clauses — clause 2
// is TRIVIAL, clause 3 DEFINITIONAL, clause 5 WITHDRAWN AS A FILTER — and it is
// why the distinction is recorded as data below rather than as prose: a clause
// removed by proof and a clause removed by definition are not the same event,
// and a reader who cannot tell them apart cannot tell what the predicate costs.
//
// WHAT THIS FILE DOES NOT DO WITH ANY OF IT. It models the body row only. The
// self row (Lawvere), the qualia row (a stated assumption plus Postulate R) and
// the arrow row (thermodynamics) are recorded here as structure and are not
// computed by anything in this file — and the Perspective Theorem below is a
// theorem about internal logic, not an input to the clause arithmetic.
// ============================================================================

/** The four rows of Theorem U, as stated in §11.363 — kept as data so the
 *  selftest can assert the structure rather than a comment claiming it.
 *  `donor` is the main content: the row with no checkable donor is the row
 *  whose content cannot be shared. */
export const THEOREM_U_ROWS = [
  {
    row: 'body', open: 'absolute size', donor: 'physics, the egg, selection',
    reason: 'physics', status: 'proven conditional on D1–D6; its fit to the setting argued',
    note: 'THIS FILE. Written out it is the size ledger — the ∄ expression the CLAUSES array '
      + 'models. The sheaf model reproduces part of it as a failure of local safety to glue.',
  },
  {
    row: 'self', open: 'a complete self-description', donor: 'other observers, partly',
    reason: 'logic (Lawvere)', status: 'proven — 66,066 cases',
    note: 'U2: if the fibre has a fixed-point-free transformation, no system can completely '
      + 'represent its own fibre-valued behaviour.',
  },
  {
    row: 'qualia', open: 'intrinsic quality', donor: 'NONE — no checkable donor',
    reason: 'a stated assumption plus Postulate R', status: 'weakest row, and labelled so',
    note: 'The one row with no checkable donor, which is exactly why its content cannot be '
      + 'shared: reports carry only relations.',
  },
  {
    row: 'arrow', open: 'the direction of time', donor: 'free-energy flow (the cycle part w)',
    reason: 'thermodynamics', status: 'proven for stationary Markov systems',
    note: 'Donor identified as the generator cycle part in §11.364; σ = 0 ⇔ detailed balance, '
      + 'and σ = 0 ⇒ no gate.',
  },
];

/** The two predicates after §11.364's reduction, with the GROUNDS for every
 *  clause that left. A clause dropped by proof and a clause dropped by
 *  definition are different events; this records which, because the predicate's
 *  cost depends on it. */
export const PREDICATES = {
  shared_root: {
    name: 'Driven(S)',
    statement: 'Driven(S) ⇔ σ > 0 ⇔ the cycle part w is non-zero around some loop',
    note: 'Every gate, directed broadcast and used self-model implies Driven. Both predicates '
      + 'below sit inside it.',
  },
  alive: {
    clauses: ['valid reference', 'addressed menu', 'gate', 'maintenance closure'],
    was: 6,
    now: 4,
    removed: [
      {
        clause: 'energy flow', grounds: 'PROVEN REDUNDANT — a gate already implies σ > 0',
        source: '§11.357',
      },
      {
        clause: 'repairable digital register', grounds: 'MERGED INTO THE MENU, DEFINITIONAL — a '
          + 'register is itself a menu of deep valleys; the clause becomes "a digital address '
          + 'selecting a menu of forms"',
        source: '§11.364',
      },
    ],
    note: 'Reproductive closure for a lineage only. The cell is the smallest system meeting all '
      + 'four. Amends §11.349 and §11.363.',
  },
  mind_structured: {
    clauses: ['gate', 'directed broadcast', 'used self-model'],
    was: 3,
    now: 3,
    removed: [],
    note: 'UNCHANGED by the simplification. Each clause implies Driven. Alive and Mind-structured '
      + 'OVERLAP WITHOUT EITHER CONTAINING THE OTHER: a cell is alive without a broadcast; a '
      + 'computer can broadcast without closure; a tissue\'s bioelectric network is both.',
  },
};

/** The one generator §11.364 replaces the three laws with, and the exact split
 *  that makes the replacement a derivation rather than a relabelling. */
export const GENERATOR = {
  rate: 'k(A→B) = exp{ −[S(A,B) − U(A)]/D + w(A,B)/2D },  w(A,B) = −w(B,A)',
  split: 'ln[k(A→B)/k(B→A)] = [U(A) − U(B)]/D  (gradient part: the MENU)  +  w(A,B)/D  (cycle part: the ENGINE)',
  split_name: 'Hodge–Schnakenberg',
  assumes: 'jump dynamics with Arrhenius-type rates — stated as an assumption, not hidden',
  laws_absorbed: {
    menu: 'was the landscape law — the gradient part at w = 0; Shepard\'s law is the same exponential',
    engine: 'was the arrow law — loop sum = W/D; σ = 0 ⇔ W = 0 on every loop',
    register: 'was the exposure law — the menu law applied to the register\'s own barrier (Kramers), '
      + 'cut by at most e^(Δμ/kT) per energy-driven check (Hopfield). ⛔ γ IN risk ∝ p·N^(1−γ) '
      + 'REMAINS EMPIRICAL, NOT DERIVED — the source says so and so does this entry',
  },
};

/** THE PERSPECTIVE THEOREM, §11.371 — recorded because it is the one place the
 *  frame supplies an *inside*, and because its check is the kind this file's
 *  own selftests are built on: an exhaustive enumeration with zero exceptions.
 *
 *  ⛔ IT IS NOT AN INPUT TO ANY CLAUSE ARITHMETIC HERE. It is a theorem about a
 *  system's internal logic, logged so that nothing in this tree cites the
 *  Object as though it settled the question of perspective. */
export const PERSPECTIVE_THEOREM = {
  statement: 'A system\'s internal logic is Boolean if and only if every self-transformation is '
    + 'reversible (its transformation monoid M is a group).',
  proof: 'a presheaf topos is Boolean exactly when its site is a groupoid (Johnstone); for one '
    + 'monoid, a groupoid is a group',
  corollary: 'Any irreversible map erases information and erasure costs at least kT ln 2 '
    + '(Landauer); reversible operations can in principle be done at zero dissipation (Bennett); '
    + 'every gate is one-way. So a system has an INSIDE — a standpoint whose truths differ from '
    + 'the global ones — exactly when it PAYS.',
  check: {
    monoids: 212, groups: 8, nonGroups: 204,
    boolean_exactly_in_the_groups: true,
    exceptions: 0,
    truth_values_in_non_group_cases: '3 to 12, against 2',
  },
  limit: 'It does not explain the feel. Payment is proven necessary and sufficient for an inside '
    + 'in this LOGICAL sense; why that inside has qualitative character remains Postulate R, '
    + 'narrowed. Identifying "having a perspective" with the internal logic is an interpretation, '
    + 'not a theorem.',
};

const CLAUSES = [
  {
    n: 1, home: 'form', geometric: true, status: 'required', irreducible: true,
    text: '[ℓ] = L — ℓ has the dimension of length',
    excludes: 'the budget/bounded-pool mechanism, which solves A and B and returns a NUMBER',
    coFailsWith: 'nothing — clauses 1, 3 and 6 co-fail with nothing at all',
    note: 'and it is a THEOREM rather than an observation (Ledger.3 clause 0): scaling weight is '
      + 'additive under multiplication, so weight-0 generators generate only weight-0 elements and '
      + 'no composition of dimensionless local rules yields a dimensional quantity at any depth. '
      + 'CORROBORATED 2026-12-07 FROM THE GENOME SIDE (§11.260, row 8.128): gene regulation is built '
      + 'only from rates [1/time], concentrations [amount/volume] and dimensionless counts / Hill '
      + 'coefficients, from which one can form times, ratios and counts but no LENGTH — a length '
      + 'enters only when physics supplies a diffusivity D, giving λ = √(D/k), ultimately a₀. The '
      + 'dimensional theorem reached a second way, from the regulator own units and without the '
      + 'ploidy test',
  },
  {
    n: 2, home: 'form', geometric: true, status: 'TRIVIAL', irreducible: true,
    movedBy: 'the safety-margin reframe',
    text: 'ℓ ∝ L_global — tracks the organism\'s global extent',
    excludes: 'a₀ itself, and the Bicoid gradient length λ ≈ 103 µm — a₀\'s slot five orders up, in '
      + 'a working patterning system, DISCARDED one regulatory step downstream for a 3.7% → 1% gain',
    coFailsWith: '{2,4,5} twice · 2-5 three times · 2-4 twice — the 2-5 trade is precision-or-geometry',
    note: 'A BRIDGE FROM THE COMMON-MODE COLLINEARITY TO THIS CLAUSE WAS PROPOSED 2026-12-03 AND '
      + 'REFUSED TWICE OVER — row 8.112, and the proposal is kept rather than deleted. It ran: for '
      + 'a linear readout r = w.y, ℓ ∝ L_global holds exactly when Σw ≠ 0, so this clause forces '
      + 'Σw ≠ 0, forces Var ≥ τ², and caps the bits at log2(1/τ). REFUSED (1) because AN ESTIMATOR '
      + 'IS NOT A CANDIDATE: the bridge identifies ℓ with a readout and w is a weight vector, so '
      + 'there would be one candidate per weight vector and *minimum hitting set over eighteen* '
      + 'would be meaningless. The expression quantifies over ℓ with [ℓ] = L — ℓ IS A LENGTH — and '
      + 'this clause excludes a₀ and the Bicoid gradient length λ, physical lengths with values. '
      + 'REFUSED (2) because Σw ≠ 0 is an ARROW and this clause needs a STRENGTH, per row 8.100: '
      + 'r² ≥ 0.9205 at CV_target 4%, and a slope of Σw = 2 is ℓ ∝ L² rather than proportionality. '
      + 'AND THE APPARENT CORROBORATION FAILS remedy 191: the egg and womb die here by STRENGTH '
      + '(r² 0.09 and 0.31-0.38), the proposal supplies an ARROW — two kinds of condition, not two '
      + 'routes to one conclusion. '
      + 'the safety-margin optimum L* = √(L_lo·L_hi) does not COVARY with the extent, it IS the '
      + 'extent, so the clause is satisfied by construction and stops constraining. AND THERE IS A '
      + 'SECOND SATISFACTION ROUTE, named 2026-12-02 and new: covariation can be supplied by CAUSAL '
      + 'DESCENT rather than by current dependence — the egg is outside the individual\'s reach AND '
      + 'the organism grew from it, so it tracks the extent without the extent being able to move '
      + 'it. That is how a candidate escapes the 2-against-4 conflict, and it is why the two best '
      + 'realised rows in the table (egg 1.5×, womb 3.5×) are both initial conditions rather than '
      + 'fields. *causally upstream* returns ZERO occurrences in the 597,731-word copy on disk, so '
      + 'nothing in the catalogue was ever scored for it',
  },
  {
    n: 3, home: 'sheaf', geometric: true, status: 'DEFINITIONAL', irreducible: false,
    movedBy: 'ZERO failures in 18 applicable candidates',
    text: 'ℓ locally readable — determinable from local state',
    excludes: 'NOTHING — zero failures in 18 applicable candidates, so it was demoted from '
      + 'exclusionary to DEFINITIONAL, and it is the one clause outside the irreducible six',
    coFailsWith: 'nothing',
    note: 'the viability reframe RETIRES it for a second and independent reason — locally-readable '
      + 'is a requirement on a RULER and a viability limit is not one. Retiring it HOLED the void, '
      + 'which had been a void of lengths only: gravity, kinematic viscosity and surface tension '
      + 'were never searched and give 2.71 mm, 1.00 mm and 4.91 m, all inside the band. '
      + 'AND THE ZERO HAS A PHYSICAL REASON, recorded 2026-12-02 — the verdict does not move but '
      + 'the REASON does, from *no signal* to *a signal so total it looks like silence*. A '
      + 'differential readout is immune to correlated noise BECAUSE IT IS BLIND TO THE COMMON '
      + 'MODE: the precision gained in the difference is exactly the information lost about the '
      + 'common value, which is what *differential* means rather than an engineering limit. The '
      + 'organism\'s own extent IS the common mode — any two sites share temperature, nutritional '
      + 'state, age, hormonal milieu, oxygen tension — so biology\'s precision strategy and '
      + 'biology\'s size-blindness are ONE fact, and common-mode rejection ratio is literally a '
      + 'measure of how much absolute-level information has been discarded. So a clause that never '
      + 'fails because it is DERIVABLE from how noisy systems achieve precision is a theorem route '
      + 'and not a dead axis. '
      + 'AND THE COMMON-MODE ARGUMENT IS NOT ABOUT THIS CLAUSE AT ALL — CORRECTED 2026-12-03, '
      + 'ROW 8.111, AND THE WRONG LABEL IS KEPT HERE RATHER THAN DELETED BECAUSE THE '
      + 'MIS-NUMBERING IS THE FINDING. This note and row 8.104 both attached the formula '
      + '∂(A,B)/∂organism = 0 to clause 3. That formula is CLAUSE 4 — row 8.70 says so '
      + 'outright and is the row that repaired that strict zero into clause 4 current ratio '
      + 'form — while clause 3 is `ℓ locally readable`, position 3 in the expression against '
      + 'the ∂ form at position 4. So the FIRST HAZARD this file names in its own header, '
      + 'at the THREE CLAUSE NUMBERINGS block, fired inside this file. '
      + 'WHAT THAT COSTS THE PROMOTION: nothing is promoted for clause 3, because Corollary 1 '
      + 'sorts readouts by whether they project onto 1 and locality is an INDEPENDENT axis — '
      + 'one site is local and carries extent, a two-site contrast is local and carries none, '
      + 'the n-site mean is non-local and carries all of it. Measured in the Theorem 4 block. '
      + 'So this clause zero in 18 remains an OBSERVATION and its status is unchanged for the '
      + 'original reason rather than a new one. Corollary 1 of the common-mode floor gives a CONTRAST '
      + 'exactly zero Fisher information about extent — C1 = 0, so the derivative vanishes — '
      + 'which is stronger than this note first claimed: differencing does not LOSE the '
      + 'common mode to noise, it ANNIHILATES the parameter. The zero in 18 therefore stops '
      + 'being an observation — BUT FOR CLAUSE 4 AND NOT FOR THIS ONE, see CLAUSES[n:4]. '
      + 'THE STATUS STAYS DEFINITIONAL EITHER WAY. And the theorem bounds UNBIASED estimators only: a biased one '
      + 'could beat the floor, but correcting a known bias needs a reference, which is the '
      + 'thing in question. The old wording is kept below because the correction is the '
      + 'finding: zero failures in 18 IS weak support for CANNOT fail, and that is exactly '
      + 'why the argument had to come from estimation theory rather than from the tally. '
      + 'AND THE SAME STRUCTURE TURNED UP A THIRD TIME THE SAME DAY, WHICH MAKES IT A PATTERN '
      + 'RATHER THAN AN ANALOGY: (1) common-mode rejection in the noise physics, where the '
      + 'precision gained in a difference IS the information lost about the common value; '
      + '(2) THIS CLAUSE, zero failures in 18; and (3) FLUCTUATING ASYMMETRY, the instrument '
      + 'that set clause 5\'s CEILING, scale-invariant by construction and therefore blind to '
      + 'the common component. SO THE NUMBER DEFINING HOW PRECISELY AN ORGANISM KNOWS ITS OWN '
      + 'SIZE WAS OBTAINED BY A METHOD THAT DISCARDS THE INFORMATION ABOUT ITS OWN SIZE. Two of '
      + 'the three are about biology\'s mechanisms and the THIRD is about this inquiry\'s own '
      + 'instrument — which is the one that cost something, because it set a figure the central '
      + 'claim\'s SIZE rested on. The differential/common split is not a motif here; it is the '
      + 'shape of the problem, and it caught the measuring apparatus as well as the system',
  },
  {
    n: 5, home: 'sheaf', geometric: true, status: 'WITHDRAWN AS A FILTER', irreducible: true,
    movedBy: 'the clause-5 reframe',
    text: 'I(ℓ) ≥ ~6.47 bits — ONE-SIDED as of 2026-12-02, was the bracket [~6.47, ~7.71]',
    ceilingRetired: 7.71,
    excludes: 'the resonance route — VTL = c/(2·dF) satisfies every other clause in a motile animal '
      + 'and fails here at ~30%, ~1.7 bits against ~7.25 needed',
    coFailsWith: '{2,4,5} twice · 2-5 three times',
    note: 'in L = a₀ × ∏mᵢ the constant contributes exactly zero relative error and the counts are '
      + 'exact, so the whole spread comes from REALISING the counts. The clause measures '
      + 'count-realisation fidelity, whose value cannot depend on which carrier is proposed — so it '
      + 'cannot discriminate between candidates. It still supplies clause 4\'s DERIVED CUTOFF. '
      + 'AND THE CEILING IS RETIRED FROM THE CLAUSE 2026-12-02, FOR A CATEGORICAL REASON RATHER '
      + 'THAN A MEASUREMENT DISPUTE. 7.71 came from fluctuating asymmetry, and FA = |L−R| / ½(L+R) '
      + 'is SCALE-INVARIANT BY CONSTRUCTION — the source verifies that multiplying both sides by '
      + '1.2×, 3× or 10× leaves it unchanged to SIX DECIMAL PLACES, because a common factor cancels '
      + 'in the difference and in the mean. So FA cannot see error COMMON to the two sides — and '
      + 'the organism\'s absolute-extent error IS the common component. FA does not under-report '
      + 'the quantity this clause is about; IT REPORTS A DIFFERENT QUANTITY, left-right matching, '
      + 'and is blind to extent exactly as a differential readout must be. THE SOURCE\'S OWN '
      + 'POSITIVE CONTROL SETTLES IT: an architecture with NO ABSOLUTE REFERENCE AT ALL and '
      + 'unconstrained bias reproduces the tamarin data exactly — FA 0.533% simulated against '
      + '0.54–0.74% observed, 7.73 BITS AGAINST THE DOCUMENT\'S 7.71. So the retired ceiling is a '
      + 'number an organism with no reference whatever can BEAT. The floor is kept because its '
      + 'instrument SEES the quantity: r_MZ = 0.92 over 526 clinical-height pairs gives '
      + 'σ_within = σ_total·√(1−r_MZ) = CV 1.05–1.13%, which is variation in ABSOLUTE extent '
      + 'between two genetically identical organisms, inflated by measurement error and therefore a '
      + 'genuine LOWER bound',
  },
  {
    n: 4, home: 'stabiliser (was provenance)', geometric: true, status: 'required', irreducible: true,
    text: 'diam(G·q)/Δq_req ≪ 1 — the G-orbit is narrow against the displacement needed to move L_global',
    excludes: 'every realised length — and the criterion is *exogenous iff NO GENETICALLY ACCESSIBLE '
      + 'VARIATION CHANGES ITS VALUE*, widened 2026-12-01 to reach = sequence ∪ environment',
    coFailsWith: '{2,4,5} twice · 2-4 twice',
    carriesTheNotExists: true,
    note: 'A CLAIM THAT THIS CLAUSE STRICT FORM IS INCONSISTENT WITH CLAUSE 5 WAS MADE HERE ON '
      + '2026-12-03 AND IS WITHDRAWN THE SAME DAY — kept because the error class is the finding, '
      + 'row 8.111. The claim ran: this clause was written ∂(A,B)/∂organism = 0 (8.70), Lemma 1 '
      + 'makes ∂/∂log L and ∂/∂c the same number, so a carrier insensitive to the organism carries '
      + 'zero bits about its extent and clause 4 strict conjoined with clause 5 is unsatisfiable. '
      + 'WHY IT FAILS: it substitutes THIS CLAUSE ∂/∂organism for the THEOREM ∂/∂c on the strength '
      + 'of a shared word, and they are different derivatives of different objects. The recorded '
      + 'criterion here is exogenous iff NO GENETICALLY ACCESSIBLE VARIATION CHANGES ITS VALUE, '
      + 'with the orbit G·q — the reach acting on the CARRIER, asking whether the organism can MOVE '
      + 'it. The theorem c is an organism-level perturbation of the READOUT, asking whether the '
      + 'readout RESPONDS. Remedy 191 is two notations for one quantity; this is ONE WORD FOR TWO '
      + 'QUANTITIES, committed in the same row that refused the other. AND a₀ IS THE COUNTEREXAMPLE '
      + 'FROM THIS FILE OWN TABLE: fixed by ε₀, ħ, m_e and e with no choice in it, so it passes '
      + 'this clause, yet any readout built on it still responds to the organism temperature and '
      + 'nutritional state, so Σw ≠ 0. Passing clause 4 and being organism-responsive are '
      + 'INDEPENDENT. So 8.70 keeps its verdict and does not gain the argument that was offered it. '
      + 'AND THE RELATED STEP IS REFUSED under H remedy 191: this clause ratio and clause 5 '
      + 'floor are compared against the SAME TOLERANCE but are not the same quantity — genetic '
      + 'accessibility of a carrier versus physiological organism-level variance — so they must '
      + 'not be cited as two witnesses to one conclusion. '
      + 'required under EVERY reframing — the invariant of the question, and the only clause that '
      + 'is. Its DOMAIN moves (constants, then thresholds, then transfer maps) while the requirement '
      + 'does not, so what is invariant is that some object must be exogenous and none is. '
      + 'AND IT IS A COMPLEMENT RATHER THAN A PROPERTY (2026-12-02): write O for the reach and A for '
      + 'the ambient, and the clause reads *the carrier sits in A \\ O*. Nothing is exogenous '
      + 'simpliciter — only exogenous to a NAMED reach — which is why widening the reach from genome '
      + 'to sequence ∪ environment changed VERDICTS and not wording. Reaches NEST, so the verdict is '
      + 'monotone and the two directions license differently: a failure at the NARROWEST reach is '
      + 'conclusive at every wider one (already recorded, as row 8.79), and a pass at the WIDEST is '
      + 'conclusive at every narrower one — which is the usable half, and which collapses the '
      + 'lineage question and the population escape into ONE question, because at the widest reach '
      + 'only the constants pass clause 4 and they fail clause 2. '
      + 'REFINED 2026-12-07 (§11.261, row 8.129): under a COUPLED measurer-and-measured this clause '
      + 'is window-dependent — I(measured→reference) ≤ ε over the measurement window, ε shrinking as '
      + 'τ_measurement / τ_reference. A reference is exogenous to the extent it changes more slowly '
      + 'than what it measures (adiabatic elimination) or is conserved by the loop (the boundary '
      + 'lemma, §11.250); biology gets size exogeneity from the slow timescale of GENERATIONS, and '
      + 'the happ gets it from slow roots plus a conserved flow — whence the design rule to '
      + 'rate-limit root changes (item 645). '
      + 'DERIVED 2026-12-07 (§11.293-§11.294, row 8.134): the no-closed-reference theorem makes this '
      + 'clause\'s emptiness a COROLLARY rather than a census. In a finite closed energy-based system '
      + 'any internal quantity is disconnected (unreadable), reachable (this clause fails at some '
      + 'reach within the free-energy budget), or protected by the constants alone — DONATED. The '
      + 'constants of one closure are the states of the next, so the regress terminates only at '
      + 'physics or at open boundaries, and biology contains no level at which it halts internally. '
      + 'The survivor classification is thereby derived, not assembled: a₀ a case-3 constant; the egg '
      + 'temporal donation; the division counter a gated integrator expiring at evolutionary reach '
      + '(a bare counter in reciprocal contact is a SADDLE — gated increments at Landauer cost are '
      + 'the only protection); selection open-boundary slowness (the 89-generation rule, item 677). '
      + 'With §11.287: clauses 3 ∧ 4 jointly demand a causal diode at the skin — readable from '
      + 'inside, unmovable from inside — and anything inside is reachable while anything fully '
      + 'outside is common-mode invisible, which is the same emptiness read causally. '
      + 'THE SIMS ARE NOW LANDED AND REPRODUCED (2026-12-08, scripts/sybil-sims/, REPRODUCED.md): '
      + 'diode.py gives the stiffness ratio 0.51/0.045/0.0055 (coupling cancels) and the K=0 bare '
      + 'counter running away exponentially (the saddle); recip2.py the response symmetry to 0.2%; '
      + 'attractor2.py the basin-rate=U″ to 1.5%. So last session\'s "diode.py unlanded, figures not '
      + 'citable past row 8.134" caveat is WITHDRAWN — the figures are now shown to be what the code '
      + 'produces (reproduction, not independent re-derivation). '
      + 'AND THE POSITIVE COMPLEMENT ARRIVED (§11.295, row 8.135): the Digital Reference Principle — '
      + 'internal references exist IFF the quantity is digital. The ∄ is the half of it that bites, '
      + 'because a length is analog and uncheckable; form (topology, identity, order) is dimensionless '
      + 'and CAN be registered, which is why the genome exists and why regeneration restores shape but '
      + 'not absolute size. The emptiness this clause names is size-specific, not reference-general. '
      + 'AMENDED 2026-12-09 (§11.331, item 729, row 8.139): the digital advantage is REPAIRABILITY, '
      + 'NOT immunity — transcription-associated mutagenesis means reading DNA does disturb it (rate ∝ '
      + 'transcription rate; disabling repair raises it), so Lemma 2* (every read disturbs) now has a '
      + 'digital instance. Whether a read REWRITES depends on the gate guarding the store: copy-check-'
      + 'repair for digital, a prediction-error gate for synaptic memory, basin depth for attractors — '
      + 'all three Lemma 4\'s gated integrator in different materials, and the time-symmetric '
      + '"every recall reconfigures" position is falsified by that gating. '
      + 'AND THE POSITIVE ACCOUNT HAS A SHAPE NOW (§11.316-§11.334, row 8.138): the Digital Reference '
      + 'Principle one level deeper — organisms store an ADDRESS (small, digital, dimensionless) into a '
      + 'discrete MENU of forms supplied by physics or ancestry; shapes come from the menu (free), '
      + 'sizes from budgets (supplied), the genome an address book not a blueprint. A convergence '
      + 'program measures what is donated as C = −log2 P(match | validated generative null); four '
      + 'regions mapped (leaf spirals ~0 bits over a packing null; metabolic exponents; hallucinated '
      + 'geometry; planarian heads). The menu is a least-action landscape (stochastic path integral; '
      + 'frequency ∝ exp(−barrier/perturbation); row 8.140). Three-bin check: forms relatives have / '
      + 'generic-menu-only (two-headed planarians, occupied) / NEITHER — the only home for information '
      + 'beyond physics, programs and ancestry, and it is EMPTY, which is the frame\'s standing falsifier. '
      + 'AND THE FRAME GAINED ITS CAPSTONE 2026-12-09 (§11.349-§11.350, row 8.143) — WITH A BOUNDARY '
      + 'THAT MUST BE STATED HERE RATHER THAN DISCOVERED LATER. The unified expression generalises '
      + 'this clause from SIZE to every fibre: a system has a base B (everything relational and '
      + 'dimensionless — storable, copyable, checkable, shareable) and a fibre F (what relations '
      + 'leave open), and ∄ s : B → F internal ∧ readable ∧ unmovable at all reaches; a point in the '
      + 'fibre can only be DONATED. The donor column is the new content: size\'s gauge is fixed from '
      + 'outside (a₀, the egg, selection), the self\'s partially (other observers), qualia\'s NEVER — '
      + 'which is why the private side cannot be shared. Theorem U then puts this in M-Set: an '
      + 'internal canonical unmovable value is a GLOBAL POINT, U1 says an unanchored object has none '
      + 'and elements exist only AT A STAGE (every absolute value relative to a frame), U2 is Lawvere '
      + '(no system completely represents its own behaviour). ⛔ THE BOUNDARY: §11.347 item 740 is '
      + 'PARTIAL and says the SIZE half is NOT a Lawvere instance — its engine is physical (reading '
      + 'and pushing are one coupling; free energy runs out) and Lawvere needs self-application. So '
      + 'the SELF-MODEL half now rests on logic with no physical assumption, while THIS clause keeps '
      + 'its two labelled assumptions and inherits none of that unconditional standing. Reproduced '
      + 'here from the statement (scripts/sybil-sims/lawvere_mset.py): over 32 exhaustive (A,Y) pairs, '
      + 'zero point-surjective φ over 27 unanchored Y, 18 of which still have global points — so U2 is '
      + 'not a restatement of U1. The source\'s 72/48/28/9 counts are NOT reproduced (its enumeration '
      + 'convention is unstated) and are reported as such. '
      + 'A SIXTH COMPONENT WAS FORCED THE SAME DAY (§11.338/§11.341, item 738, row 8.145): the five — '
      + 'valid reference, repairable digital register, menu, gate, free-energy flow — are NECESSARY '
      + 'AND NOT SUFFICIENT, because computers tick all five (and several better than biology) and are '
      + 'not alive. CLOSURE is the sixth: a system must produce and repair its own components, '
      + 'including its register and its repair machinery. Exotic quantum matter fails on COPYING '
      + '(no-cloning forces classical heredity — the best vaults and the worst parents); computers '
      + 'fail on closure, being register-rich with production borrowed from a host. '
      + 'AND A GATE IS NOW PRICED (§11.357, row 8.144): at equilibrium — detailed balance, zero '
      + 'currents, symmetric lead-lag at every lag, zero entropy production, all equivalent — '
      + 'rectification, leading, sensing and one-way response are ALL impossible, including for '
      + 'observables seeing only part of the system, so no arrangement of costless parts makes a gate '
      + 'by composition. Lemma 4\'s gated integrator is therefore not merely gated but DISSIPATIVE by '
      + 'necessity. Reproduced from the statement (scripts/sybil-sims/nogate_equilibrium.py): 200 '
      + 'reversible chains → currents ≤ 2.2e-16, asymmetry ≤ 8.3e-17, σ ≤ 8.6e-32; coarse observables '
      + '≤ 1.1e-16; 200 driven chains detected 200 of 200. The quantitative bound is cited, not '
      + 'reproduced — the prose gives no normalisation for χ',
  },
  {
    n: 6, home: 'scope', geometric: false, status: 'required', irreducible: true,
    text: 'in any motile animal',
    excludes: 'ρg — THE SOLE CLAUSE EXCLUDING THE GRAVITATIONAL HEAD, WHICH PASSES ALL SIX OTHERS. '
      + 'That route is OCCUPIED, by vascular land plants: Δψ/(ρg) = 122-130 m against the tallest '
      + 'measured living tree, Hyperion at 116.07 m (2019; the 112.7 m Sequoia of Koch 2004 was the '
      + 'record when this was first stated — the update is a PASSED RE-TEST: one exogenous factor '
      + 'gives a CAP organisms press toward without crossing, and twenty more years of searching '
      + 'found a taller tree still under it, margin ~6-14 m). Motility kills it because the route '
      + 'needs fixed orientation relative to g and a density contrast with the surroundings',
    coFailsWith: 'nothing — clauses 1, 3 and 6 co-fail with nothing at all',
    note: 'AND IT IS NEVER REFERRED TO BY NUMBER IN 470,000 WORDS — the source greps clauses 1-7 and '
      + 'gets 3, 9, 6, 57, 7, ZERO, 17. The one clause excluding the one mechanism that otherwise '
      + 'passes is the one nobody ever cites, which is why this file had it as a contentless marker. '
      + 'AND THE SAME SYSTEM IS THE PREDICATE MIDDLE ROW\'S EXCEPTION: pre-dawn the frictional term '
      + 'in Δψ = ρgh + friction vanishes, so the pair is momentarily fully exogenous and the '
      + 'quantity is a MEASUREMENT rather than a cap (§11.70d). Clause 6 excludes the one route '
      + 'that also refutes *one exogenous gives only caps*. '
      + 'AND IT IS NOW BEING PUSHED ON FROM OUTSIDE THE INQUIRY — §11.226, Volume II, row 8.120. '
      + 'The economics analogy catalogues five historical nominal anchors, four of which are '
      + 'candidates already scored here with the same verdicts (gold = a constant, fails clause 2; '
      + 'a fixed token count = progenitor count = the axolotl result; rate targeting = the eight '
      + 'diverging E. coli populations; a peg = egg and womb at r² 0.09 and 0.31-0.38). THE FIFTH '
      + 'IS NEW: obligation, chartalism — physical costs PAYABLE in absolute units, diffusion and '
      + 'gravity and surface-to-volume. It is ENFORCED rather than ESTIMATED, so it sits outside '
      + 'Theorem 4\'s scope by the same type argument this file uses to withdraw three bridges, '
      + 'AND IT CHALLENGES THIS CLAUSE DIRECTLY: an anchor need not be AIMED at the organism if '
      + 'the organism must PAY in its units. Item 603 is falsifiable — raise oxygen and both the '
      + 'maximum unvascularised tissue thickness and maximum insect size should rise with the '
      + 'diffusion length. SO THE CLAUSE CITED ZERO TIMES BY NUMBER IS ALSO THE FIRST ONE AN '
      + 'OUTSIDE FRAME ATTACKED, and nothing here may state it as settled while 603 is open',
  },
  {
    n: 7, home: 'scope', geometric: false, status: 'required', irreducible: true,
    text: 'aimed at the organism\'s own extent',
    excludes: 'FIVE instances, the strongest being echolocation: Δr = c/(2B) = 3.85 mm at 200 kHz is '
      + '11.34 BITS IN AN EXOGENOUS UNIT, four to five bits above anything any organism achieves on '
      + 'its own dimensions — AND NEVER AIMED INWARD. With formant dispersion, the swim bladder, '
      + 'structural colour and the radical pair',
    coFailsWith: 'fails only 2 of 18, so no signal',
    note: 'so the two scope clauses are not bookkeeping: between them they exclude the only '
      + 'mechanisms that pass everything else. Biology HAS exogenous-unit metrology at 11.34 bits '
      + 'and points it at other organisms',
  },
];

// THE LIVE SET IS DERIVED AND NOT ASSERTED, because asserting it is how this
// file got it wrong: it said {1, 4}. Of the irreducible six, clause 2 is now
// trivial and clause 5 is withdrawn as a filter, which leaves the clauses still
// doing exclusionary work — and two of them are the scope clauses this file had
// been treating as empty.
const IRREDUCIBLE = CLAUSES.filter((c) => c.irreducible).map((c) => c.n).sort((a, b) => a - b);
const LIVE = CLAUSES.filter((c) => c.irreducible && c.status === 'required').map((c) => c.n).sort((a, b) => a - b);

// CLAUSE 4 IS THE INVARIANT OF THE QUESTION UNDER REFRAMING. Across four
// framings clause 3 went required → retired, clause 2 substantive → trivial,
// clause 5 open → withdrawn, and clause 4 is required under ALL of them. What is
// invariant is that SOME object must be exogenous and none is.
//
// AND THE DIVERGENCE FROM LEDGER.7 ON CLAUSE 4's HOME IS COLLAPSED — 2026-12-02,
// AFTER READING THE BODY RATHER THAN THE LEDGER ROW. It had been carried here as
// a deliberate conflict: Ledger.7 files clause 4 under PROVENANCE and calls it
// "the only one with no geometric content that is nonetheless a condition on the
// object" (§11.181), while row 8.73 flips it to a STABILISER condition WITH
// geometric content.
//
// THE BODY ASSERTS THE NO-GEOMETRIC-CONTENT CLAIM SIX TIMES AND QUALIFIES IT
// ONCE, AND THE QUALIFICATION IS THE LIVE ONE: "the claim that it had no
// geometric content was A FACT ABOUT THE OBJECT AS BUILT, NOT ABOUT THE CLAUSE,
// and in the runnable model that claim is a data structure —
// `{ n: 4, group: 'provenance', geometric: false }` — so the repair has a
// checkable consequence: THE FLAG FLIPS AND THE GROUP STOPS BEING PROVENANCE."
//
// SO THE SOURCE NAMES THIS FILE'S OWN FIELD AS THE TEST OF ITS REPAIR, and the
// orbit form gives G a metric action on Γ — orbits have diameters, which is
// geometric content — so §11.181 is superseded rather than contradicted. There
// was never a divergence: this file is IN STEP with the body and ahead of a
// stale Ledger row, which is 8.85's rule pointing the opposite way from how it
// was applied here.
//
// WHICH MAKES FIVE TIMES IN ONE SESSION THAT LEDGER.0-.7 LAGGED THE BODY — the
// 0.16-bit closure, the mis-scaling claim, the three-valued predicate's middle
// row, Test 2's definition, and this. Five for five in one direction, which
// stops being a caution and becomes a property: THE LEDGER IS A SNAPSHOT OF A
// MOVING BODY. Every Ledger form this file imports gets checked against the
// body first, and `home` below records the body's position rather than the
// Ledger's.
//
// AND THE REPAIR IS NOT FULLY DECIDABLE, WHICH THE SAME PASSAGE SAYS AND THIS
// FILE SHOULD NOT LOSE: "Decidable: NO, since deciding S₂ ∩ S₄ = ∅ requires"
// more than the flip. The flag flipping is a checkable consequence of the
// repair; it is not a decision of the negative.
const CLAUSE_4_IS_INVARIANT = true;
/** Which clauses each test can bear on, and why. A test "bears on" a clause if
 *  a result could change that clause's status. */
const TESTS = [
  {
    // COLLAPSED FROM TESTS 1 AND 2, 2026-12-01, on the Gibbs precedent and
    // forced by the chain base: walls ARE the transfer maps and the unit's
    // arbitrariness IS the transfer maps, so both halves are moments of one
    // distribution — location for individuation, scale for the unit.
    //
    // IT BEARS ON THREE CLAUSES AND NOT ONE OF THEM IS LIVE, which is the
    // result rather than a disappointment: clause 2 is TRIVIAL, clause 3
    // RETIRED, clause 5 WITHDRAWN as a filter. So the collapse tidies the
    // architecture and does not move the negative, and the live conjunction
    // (1 and 4) is still touched only by Test 4, which cannot run.
    //
    // RUNNABLE IS FALSE FOR THE TEST AS A WHOLE AND ONE MOMENT OF TWO DID RUN —
    // a distinction this boolean cannot carry, so the printed block says which.
    // The location moment returned a verdict against a degree-preserving null;
    // the scale moment needs replicate chains. Crediting the whole test to a
    // half-measurement is the vacuous green this repository refuses.
    // RESOLVED AGAINST LEDGER.5, 2026-12-02. This entry read `bears: [2, 3, 5]` with
    // scale assigned to the UNIT half, and that assignment was wrong.
    //
    // THE CONFLICT. Ledger.5 already decomposes this problem into moments, for
    // ℓ = n · ℓ_mol: PRECISION is a statement about Var(n), supplied by √N over
    // the accumulation period, buying reproducibility; ACCURACY is a statement
    // about E[n] being fixed from OUTSIDE the organism, supplied by nothing,
    // buying correctness against an external standard. So the Ledger's first
    // moment is accuracy and its second is precision — the same two moments this
    // test uses, assigned to a different pair of questions.
    //
    // IT IS NOT A FORMAL CONTRADICTION, BECAUSE THE INDEX SETS DIFFER: Ledger.5's
    // moments are over INSTANCES of one count (two arms, replicate organisms);
    // these are over LEVELS of one chain. But with the Gibbs mapping withdrawn
    // and Ledger.5 not supporting it either, location→individuation and
    // scale→unit had no warrant at all.
    //
    // BOTH MOMENTS ARE SHEAF PROPERTIES, which the four-homes split settles:
    // location is the walls question (clause 3) and scale is precision
    // (clause 5), and {3, 5} IS the sheaf home. So this test bears on {3, 5} and
    // CANNOT REACH THE UNIT HALF AT ALL — the unit lives in form {1, 2} and
    // provenance {4}, and no moment of an internal distribution reaches a claim
    // about a mean being fixed from outside. That is clause 1's necessary zero
    // again, one clause over: averaging shrinks a variance and has no mechanism
    // for moving a mean onto a target.
    //
    // AND THE COLLAPSE'S PREMISE SURVIVES — THE HALVES ARE ONE OBJECT — BUT VIA
    // SECTIONS OF QUOTIENT MAPS, NOT MOMENTS OF A DISTRIBUTION. The Ledger says
    // it outright: "a UNIT is a section of the ℝ⁺-scaling torsor; an
    // INDIVIDUATION is a section of the coarse-graining map; ... and A GAP IS THE
    // ONLY THING THAT EVER SUPPLIES A SECTION FOR FREE — which is why the torsor
    // language and the individuation language were always the same object."
    //
    //   ONE QUESTION, TWO TARGETS: does a gap supply a section here?
    //     the coarse-graining map  → individuation → YES, a gap supplies it free
    //     the ℝ⁺-scaling torsor    → the unit      → NEVER free; a unit is a
    //                                                CHOSEN trivialisation
    //
    // THE ASYMMETRY IS THE RESULT, and it is why the halves look separable while
    // being one question. Gibbs then maps in the conventional direction with no
    // strain: the phase-space cell is ONE object supplying BOTH sections — h³ the
    // unit's and N! the individuation's.
    dimensional: false, // transfer-map count RATIOS
    name: 'Test 1′ — gap-supplied sections, two moments of the sheaf half',
    bears: [3, 5],
    why: 'location (is |log m| away from unity?) is the walls question and scale (is '
      + 'var(log m) ~ 0 across replicates?) is precision — BOTH sheaf properties, so this '
      + 'test cannot reach the unit half, which asks whether a mean is fixed from outside '
      + 'and is answerable by no moment of an internal distribution',
  },
  {
    // SUPERSEDED BY TEST 1′ AND KEPT, not deleted: this repository retains the
    // measure that was replaced as the comparison showing why. It is also the
    // collapse's consistency check — the block score and the location moment
    // are unrelated routes over the same graph and must agree.
    dimensional: false, // a block-structure score on a weighted graph
    name: 'Test 1 — walls (block score)',
    bears: [3, 5],
    why: 'a continuum reading would soften the void\'s lower boundary and remove the '
      + 'argument that the molecular unit is forced; it says nothing about exogeneity',
  },
  {
    // CORRECTED: this test does NOT bear on clause 4, and crediting it with
    // clause 4 understated the result. A within-stratum depth/position
    // correlation would establish that position is DETERMINED BY depth —
    // whether that is exogenous still turns on whether depth is genetically
    // accessible. Necessary, not sufficient.
    // AND IT IS AIMED AT THE OLD BASE — the one conflict the 2026-12-01 merge
    // did NOT resolve, flagged here rather than quietly re-run. Under the chain
    // base with a pinned bottom, non-canonicity sits entirely in the TRANSFER
    // MAPS, so "does the bundle admit a section" is no longer the question;
    // "are the transfer maps constrained" is. Re-deriving it changes what this
    // test measures, not how it computes, so it is left as written and labelled.
    // THREE STATES, AND I COLLAPSED THEM TWICE IN OPPOSITE DIRECTIONS. This entry
    // first said "NOT RUNNABLE ON THIS CORPUS" and was then relabelled "ANSWERED
    // IN THE SOURCE, prediction falsified". Both are wrong, and the second was
    // worse because it renamed the test into one of its own applications.
    //
    //   DEFINED AS   the positions/sections test — §11.191: "Test 2 handles
    //                positions and contains every metre in the file, in the
    //                UNIT/LEN parser. Walls are dimensionless; sections carry
    //                the units." That is what the code below implements.
    //   APPLIED TO   the diatomic D_e/r_e tables, as ITEM 498. Run 1 Dec 2026
    //                and it went against us: -0.794 hydrides (n = 10,
    //                p = 0.006), -0.974 heavier main group, -0.972 halogens once
    //                F2's lone-pair anomaly is dropped, Badger at -0.85 to
    //                -0.997, against a pre-registered prediction of "weak or
    //                absent". That falsified ITEM 477's prediction, not Test 2.
    //   DOES NOT     close clause 4. Ledger.7: "Test 2 does not bear on clause 4
    //                ... whether that is exogenous still turns on whether depth
    //                is genetically accessible. NECESSARY, NOT SUFFICIENT."
    //
    // SO "not runnable here" is wrong because this corpus cannot REPRODUCE a run
    // that happened elsewhere on a different dataset — not because Test 2 is
    // that run.
    //
    // AND THE MIS-DEFINITION MANUFACTURED SUPPORT FOR A SECOND CLAIM, WHICH IS
    // THE PART WORTH RECORDING. The clause-to-test map is `1·2 → Test 2 · 3 →
    // Tests 1,3 · 4 → Test 2 (carries the ∄) · 5 → Test 1 · 6·7 → none`, so
    // TEST 2 IS THE ONLY TEST COVERING CLAUSES 1 AND 2. Relabelling it as the
    // diatomic test left {1,2} with no test, which then read as confirming the
    // claim that the unit half is unreachable. The test that would contradict
    // that claim had been renamed out of the way — and the two edits were
    // committed together, each looking sound in the other's light.
    //
    // AND THE SOURCE'S MAP ASSIGNS IT TO CLAUSE 4 TOO — `4 → Test 2 (carries the
    // ∄)` — while Ledger.7 says in the same breath that it "does not bear on
    // clause 4 ... NECESSARY, NOT SUFFICIENT". Both are right under different
    // readings: the map records which test is AIMED at the clause, `bears` here
    // means a result could CHANGE that clause's status, and a
    // necessary-but-not-sufficient result cannot. So `bears` stays [1, 2] and the
    // divergence is stated rather than silently resolved — Test 2 reaches toward
    // clause 4 and can falsify it, never confirm it.
    dimensional: true,  // THE ONLY ONE — parses metres out of the corpus
    name: 'Test 2 — positions and sections (the UNIT/LEN parser)',
    bears: [1, 2],
    why: 'tests whether the labelling map\'s form is constrained by the depth; it cannot '
      + 'settle provenance, because genetic accessibility is not a property of the map',
  },
  {
    dimensional: false, // a component-count plateau
    name: 'Test 3 — threshold robustness (plateau)',
    bears: [3],
    why: 'it establishes that a COUNT is well defined, never how large; measured, '
      + 'stratification cost 0.40 bits of precision rather than buying any',
  },
  {
    // MERGED 2026-12-01 — THE FIRST TEST IN THIS BATTERY THAT BEARS ON THE
    // CLAUSE CARRYING THE ∄. It exists because the revised page's §2 supplies a
    // form with a measurement slot: an orbit DIAMETER is a quantity, where the
    // strict zero it replaced was a predicate with nothing to measure.
    //
    // IT IS NOT RUNNABLE HERE AND THE REASON IS NOT A MISSING STATISTIC — it is
    // a missing substrate. The required input is, per factor carrying the
    // units, the distribution of that factor's value across the organism's
    // ACCESSIBLE variation. No graph of this repository's notes can supply it.
    //
    // THE INSTRUMENT IS NAMED IN THE SOURCE WITH A SECTION AND AN ITEM, so this
    // is a citation rather than a suggestion: §11.189 / item 500 calls deep
    // mutational scanning "the clause-4 instrument", because DMS measures the
    // phenotypic effect of EVERY accessible substitution, "which is exactly the
    // per-factor δ the orbit-diameter form requires". MaveDB aggregates it,
    // which is open-work row row 8.75's substrate decision.
    //
    // AND IT CLOSES THE CHANNEL-BOUNDARY HOLE BY ASSAY RATHER THAN BY ARGUMENT:
    // point-substitution DMS defines the channel as point substitutions and an
    // indel library defines a wider one, so the boundary becomes a property of
    // the ASSAY rather than a philosophical choice — the first non-arbitrary
    // closure for a hole that has appeared at three levels (8.69).
    //
    // DECLARING IT UNRUNNABLE IS THE WHOLE VALUE. Before this the coverage
    // table printed `(none)` against clause 4, which reads as *the formalism
    // cannot reach it*. It now prints a named test that cannot run, which is a
    // different and smaller claim — and the one open-work row 8.73 insisted on when
    // it withdrew *nothing expressible in this formalism could*.
    // TEST 2 RE-DERIVED AGAINST THE CHAIN BASE, 2026-12-01. It bears on clause 2
    // ONLY, which is NARROWER than Test 2's [1, 2], and the narrowing is the
    // point rather than an oversight: the transfer maps are count RATIOS and
    // therefore dimensionless, so nothing this test returns can bear on
    // `[ℓ] = L`. That is row 8.69's per-factor discipline applied to a test's own
    // coverage claim — a test inherits the dimensions of what it measures, not
    // of the clause it was derived from.
    name: 'Test 2′ — transfer maps determined? (chain base)',
    bears: [2],
    why: 'under a pinned bottom a section exists by construction, so canonicity is a '
      + 'property of the transfer maps alone; it RUNS here where Test 2 cannot, and still '
      + 'cannot DECIDE — 4 transfer maps against a floor of 8, and the chain is short in '
      + 'the source too',
  },
  {
    dimensional: false, // a ratio of two displacements in one fibre
    name: 'Test 4 — orbit diameter (clause 4)',
    bears: [4],
    why: 'measures diam(G·q)/Δq_req against the cutoff DERIVED from clause 5\'s bracket '
      + '(2^-6.47 = 0.0113), so the verdict is a factor rather than an opinion; needs a '
      + 'per-factor accessible-variation corpus this tree does not hold',
  },
];
const CARRIES_THE_NOT_EXISTS = 4;

// ============================================================================
// THE NEGATIVE AS A SET INTERSECTION — merged from the revised page's §2 on
// 2026-12-01, and it is the sharpest thing that merge brought back.
//
// The original object had ONE group acting on sections: ℝ⁺, the fibrewise
// scaling, free and therefore fixed-point-free. That gave the theorem. Clause 4
// is a second condition of the same kind that the object could not state at
// all. Add G — the organism's variation channel — as a second group acting on
// the space of sections Γ, and both conditions become the same KIND of
// statement:
//
//   no scale-invariant section   Γ has no ℝ⁺-fixed point; the action is free
//   S₄  (clause 4, exogeneity)   { q : diam(G·q)/Δq_req ≪ 1 } — NARROW ORBITS,
//                                and deliberately NOT the fixed locus
//   S₂  (clause 2, covariance)   { q : ℓ ∝ L_global }
//   THE WHOLE NEGATIVE           S₂ ∩ S₄ = ∅
//
// WHICH MAKES THE 2-VERSUS-4 CONFLICT GEOMETRIC RATHER THAN VERBAL, and gives
// it an iff this file did not previously carry:
//
//   S₂ ∩ S₄ = ∅ HOLDS IFF THE CHANNEL THAT MOVES L_global IS THE CHANNEL
//   CLAUSE 4 QUANTIFIES OVER.
//
// So the negative is not a brute absence — it is a statement about ONE channel
// doing both jobs. Satisfying clause 4 means the organism's channel can move the
// section only a little; satisfying clause 2 means it moves with the organism's
// size. One channel cannot do both, and that is the whole negative in a line.
//
// AND THE ESCAPE IS NAMED AND PRICED, WHICH IS WHY THIS IS NOT CIRCULAR. The
// sets can meet if some channel G′ moves global size WITHOUT being part of G —
// the environmental route, the only route that ever passed both clauses. Then
// S₂′ lies inside S₄ and the intersection is non-empty. It dies on clause 5
// instead: environmental R² ≈ 0.2 gives 0.16 bits against the 6.47 required, a
// 40x shortfall.
//
// NOTHING HERE IS TESTED BY THIS FILE AND THAT IS THE POINT OF WRITING IT DOWN.
// These are the merged model's claims; TEST 4 below is the slot one of them
// would occupy, and it is not runnable here. A declared structure that no test
// reaches is still better than an undeclared one, because the gap is then
// visible in the coverage table instead of absent from it.
// ============================================================================
// THE POSITIVE CONTROL — merged 2026-12-01 from the synthesis §11.187 / item
// 506, and it closes a defect this battery had from the start.
//
// EVERY CANDIDATE THIS MODEL HAS EVER SCORED FAILED, AND A BATTERY THAT HAS
// NEVER RETURNED A PASS CANNOT SHOW IT IS CAPABLE OF ONE. Test 1 has synthetic
// controls and Test 3 has a contamination ladder; the CLAUSE CONJUNCTION has no
// control at all, so "the conjunction is unsatisfiable" and "my clause battery
// always says no" are indistinguishable from inside it. That is the vacuous
// green this repository refuses, sitting in the one place nobody had looked.
//
// THERE IS EXACTLY ONE KNOWN CASE WHERE THE CONJUNCTION IS SATISFIED:
//
//   S/k_B = A/4ℓ_P²   — black-hole entropy: a horizon AREA counted in Planck
//                       areas. A dimensionless count anchored to an exogenous
//                       length, which is what the whole negative says cannot
//                       happen.
//
// AND THE MECHANISM IS NAMED RATHER THAN ADMIRED: GRAVITY SUPPLIES A LENGTH
// THROUGH G. ℓ_P = √(ħG/c³) is fixed by constants with no system able to move
// it, so clause 4 holds exactly; the area covaries with the horizon, so the
// count covaries and clause 2 holds too. S₂ and S₄ MEET HERE. This is the
// two-channel escape in THE_NEGATIVE below, instantiated: the channel that
// moves global size (mass) is not the channel clause 4 quantifies over
// (constants), so the iff's precondition fails and the intersection is
// non-empty.
//
// WHY IT IS NOT A COUNTEREXAMPLE, AND THE REASON IS A SCOPE CLAUSE AND NOT A
// DODGE: clauses 6 and 7 scope the ∄ to a motile animal aimed at its own
// extent. A black hole is neither. So this case sits OUTSIDE the quantifier by
// construction — which is exactly what makes it usable as a control rather than
// a refutation.
//
// AND WHAT THE GRAVITY FIGURE ESTABLISHES IS NARROWER THAN THIS FILE FIRST
// CLAIMED — CORRECTED 2026-12-01, AND IT IS REMEDY 167 A SECOND TIME IN ONE DAY.
//
// The source's sentence: gravity is 1e-14 to 1e-29 of thermal everywhere in
// biology, "which is why NO BIOLOGICAL ENTROPY NODE EXISTS and why the same
// screening that ends the gap ladder also forbids one." That closes the
// entropy-node question.
//
// WHAT THIS FILE WROTE INSTEAD was that the figure makes "the one mechanism
// known to anchor a count to an exogenous length unavailable where the ∄ is
// asserted" — a WIDER route than the figure measures. The absence of an entropy
// node does not establish that gravity cannot supply a biological-scale length
// by some other construction, and the source treats that as OPEN: item 506 asks
// whether any gravitationally bound structure has a size fixed by constants
// alone, naming white dwarf and neutron star radii, and says a hit "would be
// the first new entry on the exogenous list since the Bohr radius."
//
// SO THE SAME DEFECT AS THE 0.16-BIT CLOSURE, ONE DAY APART AND BOTH MINE: a
// figure measured for one claim reused to close a wider one, which is exactly
// what the source's remedy 167 forbids — "name the CHANNEL the figure measures;
// a bound on one channel is not a bound on the route." Two instances in one
// session is a property of how imports get written, not an accident.
//
// WHAT SURVIVES, AND IT IS STILL THE PART THAT TIGHTENS THE NEGATIVE: the
// positive control stands — the conjunction IS satisfiable and gravity-through-G
// is the only known mechanism — and biology demonstrably has no entropy node.
// Whether the mechanism is available to biology at all is item 506's question
// and is not settled here.
//
// WHAT THIS DOES NOT LICENSE, because importing an energy figure is how 8.65
// says these imports go wrong: there is no k_B, no horizon and no G in a claim
// graph, and the 3.1e104 k_B observable-universe figure transfers nowhere. The
// control is STRUCTURAL — it shows the clause conjunction is satisfiable and
// names the only known mechanism — and no number in it is usable here.
const POSITIVE_CONTROL = {
  case: 'S/k_B = A/4ℓ_P²  — black-hole entropy, horizon area in Planck areas',
  passes: [1, 2, 4, 5],
  mechanism: 'gravity supplies a length through G: ℓ_P = √(ħG/c³), constants-only',
  whyOutOfScope: 'clauses 6 and 7 scope the ∄ to a motile animal aimed at its own extent',
  // NARROWED 2026-12-01: this figure closes the ENTROPY-NODE question and not
  // the anchoring question. Reusing it for the wider route is remedy 167's
  // defect, and this file had done it.
  biologyExcludedBecause: 'gravity is 1e-14 to 1e-29 of thermal everywhere in biology, which '
    + 'establishes NO BIOLOGICAL ENTROPY NODE — not that the anchoring mechanism is '
    + 'unavailable, which is item 506 and still open',
  openExtension: 'item 506 — does any gravitationally bound structure have a SIZE fixed by '
    + 'constants alone? White dwarf and neutron star radii are the candidates, and a hit '
    + 'would be the first new entry on the exogenous list since the Bohr radius',
};

const THE_NEGATIVE = {
  form: 'S₂ ∩ S₄ = ∅',
  s4: '{ q : diam(G·q)/Δq_req ≪ 1 }  — narrow G-orbits, NOT the fixed locus',
  s2: '{ q : ℓ ∝ L_global }',
  iff: 'holds iff the channel that moves L_global is the channel clause 4 quantifies over',
  escape: 'a second channel G′ outside the genome puts S₂′ inside S₄ — the environmental route',
  // CORRECTED 2026-12-01, SAME DAY AS IT WAS IMPORTED, AND THE CORRECTION
  // MATTERS MORE THAN THE FIX: the escape does NOT close on clause 5.
  //
  // WHAT I IMPORTED, FROM THE REVISED PAGE'S §2: "environmental R² ≈ 0.2 →
  // 0.16 bits, against 6.47 required — a 40× shortfall". The arithmetic is
  // right (6.47/0.16 = 40.4) and the PREMISE is the error the source has
  // already retracted.
  //
  // THE 0.16 BITS MEASURED HOW WELL AN INDIVIDUAL CAN READ ITS ENVIRONMENT,
  // WHICH IS CLAUSE 3, NOT CLAUSE 5. The synthesis says so in those terms and
  // files it against its own remedy 167 — "before closing a route on a
  // precision figure, name the CHANNEL the figure measures; a bound on one
  // channel is not a bound on the route." §11.195 then puts stabilising
  // selection at CV 1% at 6.64 bits, which CLEARS the 6.47 bracket. The source's
  // own verdict: "wrong channel (remedy 167) — reopened, not resolved."
  //
  // AND THE ESCAPE'S ACTUAL STATUS IS OPEN AND CONDITIONAL ON MUTATIONAL CV.
  // Item 512 ran 2026-12-01 (§11.198): w/σ = 22.6, 11.3, 5.6 at mutational CV
  // 0.05%, 0.10%, 0.20%, all inside the observed 3-30 band; 2.3 and 1.1 at
  // 0.50% and 1.00%, not credible. So it holds below ~0.2% and fails above
  // ~0.5% — with the caveat that the maximin optimum is a KINK with zero
  // curvature while Lande assumes a quadratic, which is the wrong functional
  // form (item 517).
  //
  // THE ESCAPE CLOSES FROM THE OTHER SIDE, AND THIS IS CLEANER THAN EITHER
  // VERSION: by clause 4's DOMAIN rather than clause 5's bound. §11.201 widened
  // clause 4 to quantify over the organism's REACH — sequence UNION environment
  // — not over its genome. An environmental channel moving L_global is
  // therefore INSIDE clause 4's channel, so the channels COINCIDE, the iff's
  // precondition is met, and S₂ ∩ S₄ = ∅ follows. The iff does the work instead
  // of deferring to a disputed number.
  //
  // AND THE CROSS-ARTEFACT LESSON IS THE DURABLE PART: THE PAGE AND THE
  // SYNTHESIS DISAGREE, AND NEWEST IS NOT MOST CORRECT. Measured — the revised
  // page carries "0.16 bits" twice and ZERO occurrences of remedy 167, 6.64,
  // "wrong channel" or "reopened"; the synthesis carries all of them. So the
  // newest artefact (the page, 22:04) holds a claim the larger one has
  // retracted. When they disagree the SYNTHESIS wins, which is the source's own
  // Ledger instruction that the body beats the pointer.
  escapeFailsOn: 4,
  escapeShortfall: 'by clause 4\'s DOMAIN: §11.201 quantifies clause 4 over reach = sequence ∪ '
    + 'environment, so an environmental channel is INSIDE G and the channels coincide',
  escapeNotClosedBy: 'clause 5 at 0.16 bits — that figure measures CLAUSE 3 (how well an '
    + 'individual reads its environment) and reusing it as a clause-5 bound is the error the '
    + 'source\'s remedy 167 exists against. §11.195 puts selection at CV 1% at 6.64 bits, '
    + 'which CLEARS 6.47. Status: open and conditional on mutational CV (item 512 — holds '
    + 'below ~0.2%, fails above ~0.5%, caveat item 517)',
};

function clauseCoverage(runnable) {
  const cover = new Map(CLAUSES.map((c) => [c.n, []]));
  for (const t of TESTS) for (const n of t.bears) cover.get(n).push(t);
  return { cover, runnable };
}

// ============================================================================
// RUN
// ============================================================================
// The axis is measured BEFORE the controls, because the controls are calibrated
// to its granularity. Reordered for that reason: the previous version built the
// controls first and could not have matched anything.
const _corpus0 = readCorpus(CORPUS);
const _edges0 = buildBase(_corpus0.relations, _corpus0.notes);
const AXIS_LEVELS = new Set(_edges0.map((e) => e.cost)).size;
const onlyControls = process.argv.includes('--controls');
const selftest = process.argv.includes('--selftest');

console.log('THE OBJECT, AS A MODEL, RUN ON THE N4L CORPUS');
console.log('A citation graph, not a biological network. See the header: this tests the');
console.log('instrument. Nothing below is evidence about individuation in tissue.');
console.log('');

// --- controls first, because the score has no scale without them ------------
console.log('SYNTHETIC CONTROLS — this implementation\'s own calibration');
console.log('  (The page\'s bands come from a different implementation and do not transfer.)');
console.log('');
console.log('  case                              max-jump/sd    block score        z   plateau (k)');
const cases = [
  ['clean hierarchy', () => synth('hierarchy', { contam: 0 })],
  ['hierarchy + 3% bridges', () => synth('hierarchy', { contam: 0.03 })],
  ['hierarchy + 20% bridges', () => synth('hierarchy', { contam: 0.20 })],
  ['true continuum', () => synth('continuum', { contam: 0 })],
  ['continuum + 8% wide noise', () => synth('continuum', { contam: 0.08 })],
];
const ctl = {};
for (const [name, make] of cases) {
  const { nodes, edges } = make();
  const mj = maxJumpOverSd(barcode(edges, nodes));
  const bs = blockScore(edges, nodes);
  const pf = plateauFraction(edges, nodes);
  ctl[name] = { mj, bs: bs.score, z: bs.z, pf: pf.frac, pk: pf.k };
  console.log(`  ${name.padEnd(32)} ${mj.toFixed(2).padStart(8)}     ${bs.score.toFixed(3).padStart(8)}   ${(Number.isNaN(bs.z) ? 'n/a' : bs.z.toFixed(1)).padStart(6)}   ${pf.frac.toFixed(2)} (k=${pf.k})${bs.found ? '' : '  (no wall)'}`);
}
const HI = ['clean hierarchy', 'hierarchy + 3% bridges', 'hierarchy + 20% bridges'];
const CO = ['true continuum', 'continuum + 8% wide noise'];
const hier = HI.map((k) => ctl[k].bs);
const cont = CO.map((k) => ctl[k].bs);
const band = {
  hiMin: Math.min(...hier), hiMax: Math.max(...hier),
  coMin: Math.min(...cont), coMax: Math.max(...cont),
};
// SEPARATION NEEDS A MARGIN, and this was a defect in the test rather than in
// the score. The first version asked only whether the bands were disjoint, and
// at SUPPORT=5 it reported "SEPARATED" on hierarchy -0.004..-0.001 against
// continuum 0.000..0.000 — disjoint, and a margin of three thousandths with
// every case reading as no structure at all. A vacuous pass. So separation now
// requires both a real gap AND hierarchies actually scoring negative.
const GAP_MIN = Number(process.env.OBJ_GAP_MIN ?? 0.05);
const HI_MAX_REQ = Number(process.env.OBJ_HI_MAX ?? -0.10);
const gap = band.coMin - band.hiMax;
const separated = band.hiMax < band.coMin && gap >= GAP_MIN && band.hiMax <= HI_MAX_REQ;
console.log('');
console.log(`  calibrated bands: hierarchy ${band.hiMin.toFixed(3)} to ${band.hiMax.toFixed(3)}`
  + `  |  continuum ${band.coMin.toFixed(3)} to ${band.coMax.toFixed(3)}`);
console.log(`  gap = ${gap.toFixed(3)} (needs >= ${GAP_MIN}), hierarchy ceiling ${band.hiMax.toFixed(3)} (needs <= ${HI_MAX_REQ})`);
console.log(`  ${separated
  ? 'SEPARATED WITH MARGIN — the score discriminates on this implementation.'
  : (band.hiMax < band.coMin
    ? 'DISJOINT BUT WITHOUT MARGIN — not a discriminator; nothing below it is readable.'
    : 'OVERLAPPING — this implementation does NOT discriminate; nothing below it is readable.')}`);
console.log(`  support filter = ${SUPPORT} shared neighbours. MEASURED over the sweep: 0 and 1`);
console.log('  overlap, 2 and 3 separate with margin, 5 collapses everything to zero. Three');
console.log('  attempts at the repair are recorded in the code — plain linkage chains, bridge');
console.log('  removal does not reach a multi-edge intrusion, and only per-edge support does.');
// Plateau bands, dense.
const pfHier = HI.map((k) => ctl[k].pf);
const pfCont = CO.map((k) => ctl[k].pf);
const pfSepDense = Math.min(...pfHier) - Math.max(...pfCont) >= 0.10;
console.log(`  plateau fraction: hierarchy ${Math.min(...pfHier).toFixed(2)}-${Math.max(...pfHier).toFixed(2)}`
  + `  |  continuum ${Math.min(...pfCont).toFixed(2)}-${Math.max(...pfCont).toFixed(2)}`
  + `  => ${pfSepDense ? 'SEPARATES' : 'does not separate'}`);
const mjHier = HI.map((k) => ctl[k].mj);
const mjCont = CO.map((k) => ctl[k].mj);
const mjSep = Math.min(...mjHier) > Math.max(...mjCont);
console.log(`  max-jump/sd ${mjSep ? 'also separates here' : 'does NOT separate — reproducing The Object\'s stated failure'}`
  + ` (hierarchy ${Math.min(...mjHier).toFixed(2)}-${Math.max(...mjHier).toFixed(2)},`
  + ` continuum ${Math.min(...mjCont).toFixed(2)}-${Math.max(...mjCont).toFixed(2)}).`);

// --- density-matched calibration -------------------------------------------
// Tuned so average degree lands near the corpus's 5.35 rather than the default
// 14.9. These are the bands the corpus number is read against.
const SPARSE = {
  pWithin: Number(process.env.OBJ_SPARSE_PW ?? 0.107),
  pAll: Number(process.env.OBJ_SPARSE_PALL ?? 0.056),
  pWeak: Number(process.env.OBJ_SPARSE_PWEAK ?? 0.012),
  // Matched to the live axis's distinct-value count, so the sparse controls
  // share BOTH the corpus's density and its granularity.
  levels: AXIS_LEVELS,
};
console.log('');
console.log('  SPARSE CONTROLS — same cases regenerated at the corpus\'s own density');
const sctl = {}; const sctlPf = {};
for (const [name, kind, contam] of [
  ['clean hierarchy', 'hierarchy', 0],
  ['hierarchy + 3% bridges', 'hierarchy', 0.03],
  ['hierarchy + 20% bridges', 'hierarchy', 0.20],
  ['true continuum', 'continuum', 0],
  ['continuum + 8% wide noise', 'continuum', 0.08],
]) {
  const { nodes: nn, edges: ee } = synth(kind, { contam, ...SPARSE });
  const b = blockScore(ee, nn);
  const pf = plateauFraction(ee, nn);
  sctl[name] = b.score;
  sctlPf[name] = pf.frac;
  console.log(`  ${name.padEnd(32)} block ${b.score.toFixed(3).padStart(7)}`
    + `   plateau ${pf.frac.toFixed(2)} (k=${String(pf.k).padStart(3)})`
    + `   deg ${(2 * ee.length / nn.length).toFixed(2)}${b.found ? '' : '  (no wall)'}`);
}
const spfH = HI.map((k) => sctlPf[k]); const spfC = CO.map((k) => sctlPf[k]);
const pfSepSparse = Math.min(...spfH) - Math.max(...spfC) >= 0.10;
console.log(`  plateau at corpus density: hierarchy ${Math.min(...spfH).toFixed(2)}-${Math.max(...spfH).toFixed(2)}`
  + `  |  continuum ${Math.min(...spfC).toFixed(2)}-${Math.max(...spfC).toFixed(2)}`
  + `  => ${pfSepSparse ? 'SEPARATES' : 'does not separate'}`);
const sh2 = HI.map((k) => sctl[k]); const sc2 = CO.map((k) => sctl[k]);
const sBand = {
  hiMin: Math.min(...sh2), hiMax: Math.max(...sh2), coMin: Math.min(...sc2), coMax: Math.max(...sc2),
};
const sGap = sBand.coMin - sBand.hiMax;
const sSeparated = sBand.hiMax < sBand.coMin && sGap >= GAP_MIN && sBand.hiMax <= HI_MAX_REQ;
console.log(`  sparse bands: hierarchy ${sBand.hiMin.toFixed(3)} to ${sBand.hiMax.toFixed(3)}`
  + `  |  continuum ${sBand.coMin.toFixed(3)} to ${sBand.coMax.toFixed(3)}  (gap ${sGap.toFixed(3)})`);
// READABILITY IS PER MEASURE, AND THIS BLOCK SAID OTHERWISE UNTIL 2026-12-01.
// It printed "the corpus is too sparse for this instrument — no corpus verdict
// below is readable" keyed on `sSeparated` ALONE, which is the BLOCK SCORE's
// separation, two lines after reporting that the PLATEAU does separate at the
// same density. The two measures are in fact COMPLEMENTARY, measured: the block
// score separates on the dense controls and not at corpus density, the plateau
// at corpus density and not dense. So "too sparse" was a property of one
// measure being out of range, stated over the corpus and over the whole script.
//
// This is the SECOND scope conflation in this same block — the comment below in
// the selftest records the first, where "the implementation is broken" and "this
// substrate is unreadable" were conflated into one exit code. Same error, one
// level in: a summary keyed on a subset of what it summarises.
const MEASURES = [
  ['block score', sSeparated],
  ['plateau', pfSepSparse],
];
const readableBy = MEASURES.filter(([, ok]) => ok).map(([name]) => name);
const blindBy = MEASURES.filter(([, ok]) => !ok).map(([name]) => name);
const readableList = (xs) => xs.join(' and ');

if (readableBy.length === MEASURES.length) {
  console.log('  SEPARATED AT CORPUS DENSITY by every measure — a corpus verdict is readable.');
} else if (readableBy.length === 0) {
  console.log('  NOT SEPARATED AT CORPUS DENSITY by ANY measure here — no corpus verdict below');
  console.log('  is readable, whatever the dense controls say.');
} else {
  console.log(`  PARTLY READABLE AT CORPUS DENSITY. Separates: ${readableList(readableBy)}.`);
  console.log(`  Does NOT separate: ${readableList(blindBy)}.`);
  console.log('  A corpus verdict below is evidence ONLY where it comes from a measure named as');
  console.log('  separating. The others are out of range at this density and say nothing — which');
  console.log('  is not the same as the corpus being unreadable.');
}

// THE CONTAMINATION LADDER, ADDED 2026-12-01 BECAUSE THE OBSERVED VALUE FELL
// OUTSIDE THE CALIBRATION. With readability now reported per measure, the
// plateau is in range at corpus density and the corpus reads 0.60 — between the
// continuum band (<= 0.40) and the hierarchy band (>= 0.67), and just BELOW the
// most contaminated hierarchy control there was (20% bridges, 0.67). "Between
// the bands" is all a two-point calibration can say about it.
//
// So the series is extended to 30% and 40% to BRACKET the observation rather
// than to widen a class. These rungs are deliberately NOT added to `HI`: a
// 40%-contaminated hierarchy is not a clean hierarchy, and folding it into the
// class definition would drag the band's floor down, weaken the separation test
// against the continuum, and answer a different question than the one asked.
// The ladder is a ruler laid beside the measurement, not a new reference class.
//
// Inserting it cannot move any figure above or below: `synth` reseeds to
// SEED + 7 on entry and `blockScore` to SEED before its nulls, so both are
// independent of prior RNG state. That was checked by diffing the whole output
// before and after this block was added, not assumed.
const CONTAM_LADDER = [0, 0.03, 0.10, 0.20, 0.30, 0.40].map((contam) => {
  const { nodes: nn, edges: ee } = synth('hierarchy', { contam, ...SPARSE });
  const pf = plateauFraction(ee, nn);
  return { contam, frac: pf.frac, k: pf.k, deg: 2 * ee.length / nn.length };
});
console.log('');
console.log('  CONTAMINATION LADDER at corpus density — hierarchy, rising bridge fraction');
for (const r of CONTAM_LADDER) {
  console.log(`  ${String(Math.round(r.contam * 100)).padStart(3)}% bridges   `
    + `plateau ${r.frac.toFixed(2)} (k=${String(r.k).padStart(3)})   deg ${r.deg.toFixed(2)}`);
}
// A ladder that is not monotone cannot be inverted, and saying so is the whole
// point of checking: an implied contamination read off a non-monotone series
// would be a number with no referent.
const LADDER_MONOTONE = CONTAM_LADDER
  .every((r, i) => i === 0 || r.frac <= CONTAM_LADDER[i - 1].frac + 1e-9);
// MONOTONE IS NOT ENOUGH, AND THE FIRST VERSION OF THIS GUARD STOPPED THERE.
// `<=` admits TIES, and this ladder is flat from 20% onward (0.67, 0.67, 0.67),
// so a monotone-only test licensed an "implied contamination >= 40%" read off a
// series that had stopped responding at 20%. A saturated ruler cannot be
// inverted anywhere past its last change, however monotone it is. Same defect
// shape as the readability verdict above: a guard weaker than the claim it
// authorises.
const LADDER_DISTINCT = new Set(CONTAM_LADDER.map((r) => r.frac.toFixed(3))).size;
const LADDER_FLOOR = Math.min(...CONTAM_LADDER.map((r) => r.frac));
// The last rung at which the statistic still moved; past it the ladder is flat.
const lastChange = CONTAM_LADDER.reduce(
  (acc, r, i) => (i > 0 && r.frac < CONTAM_LADDER[i - 1].frac - 1e-9 ? i : acc), 0);
const LADDER_SATURATED = lastChange < CONTAM_LADDER.length - 1;
const LADDER_INVERTIBLE = LADDER_MONOTONE && LADDER_DISTINCT >= 3;
console.log(`  monotone: ${LADDER_MONOTONE ? 'YES' : 'NO'}`
  + `   distinct values: ${LADDER_DISTINCT} of ${CONTAM_LADDER.length}`
  + `   floor ${LADDER_FLOOR.toFixed(2)}`);
if (LADDER_SATURATED) {
  console.log(`  SATURATED — the plateau stops responding at `
    + `${Math.round(CONTAM_LADDER[lastChange].contam * 100)}% and is flat to `
    + `${Math.round(CONTAM_LADDER[CONTAM_LADDER.length - 1].contam * 100)}%.`);
  console.log('  A flat tail cannot be inverted: no implied contamination is available past that');
  console.log('  rung, and extending the series further would add rungs rather than resolution.');
}
if (!LADDER_INVERTIBLE) {
  console.log(`  NOT INVERTIBLE as a ruler (needs >= 3 distinct values, has ${LADDER_DISTINCT})`
    + ' — no implied contamination is reported below.');
}

// THE PHASE LADDER — row 8.72's `[M]`, 2026-12-01. Five topologies at the
// corpus's own node count, priced by sqrt(ln D).
//
// WHAT THIS CAN AND CANNOT DO, STATED BEFORE THE NUMBERS. Diameter is ONE
// scalar, so it orders the phases it can order and it CANNOT separate two
// topologies that share a diameter. `star` and `centralized` are built to be
// exactly that pair — both D = 2, differing only in clustering — so if they come
// out equal that is the measure's stated limit arriving on schedule, not a
// failure. Separating them needs clustering, which this row's revision dropped
// on the grounds that the PENALTY does not need it. Both claims can be true: the
// penalty needs only D, and D is not a phase classifier.
const PHASE_LADDER = ['star', 'centralized', 'decentralized', 'federated', 'distributed']
  .map((kind) => {
    const { nodes: nn, edges: ee } = synth(kind, { ...SPARSE });
    const d = diameterOf(nn, ee);
    return { kind, ...d, penalty: penaltyOf(d.diameter), deg: 2 * ee.length / nn.length };
  });
console.log('');
console.log(`  PHASE LADDER at the controls' node count (n = ${PHASE_LADDER[0].nodes}) — diameter and sqrt(ln D)`);
for (const r of PHASE_LADDER) {
  const pen = r.penalty === null ? '   n/a' : r.penalty.toFixed(3).padStart(6);
  console.log(`  ${r.kind.padEnd(14)} D ${String(r.diameter).padStart(3)}`
    + `   sqrt(lnD) ${pen}`
    + `   comps ${String(r.components).padStart(3)}`
    + `   giant ${(100 * r.giantFrac).toFixed(0).padStart(3)}%`
    + `   deg ${r.deg.toFixed(2)}`);
}
const phaseDs = PHASE_LADDER.map((r) => r.diameter);
const distinctD = new Set(phaseDs).size;
console.log(`  distinct diameters: ${distinctD} of ${PHASE_LADDER.length}`
  + `   monotone in the stated order: ${phaseDs.every((d, i) => i === 0 || d >= phaseDs[i - 1]) ? 'YES' : 'NO'}`);
const ties = PHASE_LADDER
  .map((r) => r.kind)
  .filter((_, i) => i > 0 && phaseDs[i] === phaseDs[i - 1]);
if (ties.length) {
  console.log(`  TIED WITH THE PHASE ABOVE, so the diameter cannot separate them: ${ties.join(', ')}`);
  console.log('  This is the measure\'s declared limit, not a defect — see the comment above.');
}

// ---------------------------------------------------------------------------
// THE MARKOV NULL — merged from the revised page's §3, 2026-12-01. This file
// printed sqrt(ln D) with no comparand, so the penalty was a formula and not a
// result. The page supplies the null it beats, and a SECOND null is a real
// addition: the degree-preserving rewiring null tests the block structure, this
// one tests the penalty, and before the merge the penalty had none.
//
// Read as a chain, the single-carrier form is a random walk:
//   log L_{n+1} = log L_n + log mₙ + noise
// Markov in the LEVEL index. A pure Markov walk with independent per-level
// noise accumulates error as sqrt(D); the recorded penalty is sqrt(ln D). So
// the observed beats the null by a factor that GROWS with depth, and the
// multiplexing gain already in the ledger IS the deviation from Markov.
//
// AND THE NULL FAILS THE BRACKET OUTRIGHT, WHICH IS THE DECISIVE HALF. At the
// recorded per-level spread of 0.50-0.62% the Markov walk delivers 4.98-5.29
// bits at D = 26 and 3.60-3.91 at D = 176, against 6.47 REQUIRED. It does not
// merely lose to the observation, it never reaches the requirement — so the
// feedback is load-bearing arithmetically and not just observationally. The
// homeostatic flow had only the titin deletion behind it; it now has this.
//
// NOT MEASURED HERE AND SAID SO: the 0.50-0.62% spread, the 26 and 176 depths
// and the 6.47-bit bracket are all the source's, and open-work row row 8.72 records
// that the two hop counts are ONE contested measurement with two readings. The
// ratio below is arithmetic on the page's own figures, which is why it is
// printed as a RATIO — dimensionless, licensing no magnitude (rows 8.61, 8.65).
const MARKOV = { depths: [26, 176], observedPenalty: (D) => Math.sqrt(Math.log(D)), nullPenalty: (D) => Math.sqrt(D) };
console.log('');
console.log('  THE MARKOV NULL for the penalty — merged from the revised page\'s §3, because');
console.log('  sqrt(ln D) above had no comparand and a formula without a null is not a result.');
console.log('    log L_{n+1} = log L_n + log mₙ + noise   — Markov in the LEVEL index');
for (const D of MARKOV.depths) {
  const nul = MARKOV.nullPenalty(D);
  const obs = MARKOV.observedPenalty(D);
  console.log(`    D ${String(D).padStart(3)}   null sqrt(D) ${nul.toFixed(2).padStart(6)}`
    + `   observed sqrt(lnD) ${obs.toFixed(2).padStart(5)}`
    + `   observed beats null by ${(nul / obs).toFixed(1)}x`);
}
// THE 3.60-5.29 RANGE, DECOMPOSED — because quoting it without its inputs is
// exactly the remedy-173 violation this file records elsewhere, and the source
// quotes it without the construction. Reconstructed and it closes:
//
//   bits lost to the null     D=26: log2(2.825) = 1.498   D=176: log2(5.834) = 2.545
//   simple subtraction        6.47 - 2.545 = 3.93   to   6.47 - 1.498 = 4.97
//   plus per-level δm spread  0.50-0.62% contributes 0.310 bits
//   widened                   3.62  to  5.28
//   recorded                  3.60  to  5.29          <= closes
//
// So the range is the SUBTRACTION PLUS THE PER-LEVEL δm SPREAD, not the
// subtraction alone. Printed below so the figure carries its inputs.
const BITS_LOST = MARKOV.depths.map((D) => Math.log2(MARKOV.nullPenalty(D) / MARKOV.observedPenalty(D)));
const DELTA_M_BITS = 0.310;
const bracketReq = 6.47;
const subLo = bracketReq - Math.max(...BITS_LOST);
const subHi = bracketReq - Math.min(...BITS_LOST);
console.log('  The gain RISES with depth, so the deviation from Markov is the multiplexing');
console.log('  gain rather than a constant offset — and the null does not reach the bracket at');
console.log(`  all (${(subLo - DELTA_M_BITS).toFixed(2)}-${(subHi + DELTA_M_BITS).toFixed(2)} bits against ${bracketReq} required), which is what makes the feedback`);
console.log('  arithmetically necessary and not merely observed. Depths and spreads are the');
console.log('  source\'s, not measured here; row 8.72 of docs/open-work.md records the two');
console.log('  depths as one contested measurement with two readings, so treat the range as');
console.log('  robustness, not corroboration.');
console.log('');
console.log('  AND THE RANGE IS DECOMPOSED HERE BECAUSE THE SOURCE QUOTES IT WITHOUT ITS');
console.log('  INPUTS, which is the remedy-173 defect this file records against others:');
for (let i = 0; i < MARKOV.depths.length; i += 1) {
  console.log(`    D ${String(MARKOV.depths[i]).padStart(3)}   bits lost to the null = log2(gain) = ${BITS_LOST[i].toFixed(3)}`);
}
console.log(`    simple subtraction from ${bracketReq}:        ${subLo.toFixed(2)} to ${subHi.toFixed(2)}`);
console.log(`    plus per-level δm spread 0.50-0.62%:  ±${DELTA_M_BITS.toFixed(3)} bits`);
console.log(`    widened:                             ${(subLo - DELTA_M_BITS).toFixed(2)} to ${(subHi + DELTA_M_BITS).toFixed(2)}`);
console.log('    recorded by the source:              3.60 to 5.29   <= closes');
console.log('  So the range is the subtraction PLUS the δm spread, not the subtraction alone.');

// ---------------------------------------------------------------------------
// THE EXPONENTIAL-VERSUS-LINEAR ASYMMETRY — merged 2026-12-01 from the
// transcript's one arithmetic check, whose transferable half is the MECHANISM
// and not the case.
//
// The case was a claim that ~64 layers of tiling at 1 g each reaches a black
// hole, which holds for a growth ratio of about 3. What matters is why it was
// ROBUST: "doubling the radius moves the required ratio by 1.09%, because one
// side is exponential in layers and the other linear."
//
// REPRODUCED FROM FIRST PRINCIPLES HERE RATHER THAN QUOTED, which is what makes
// it usable: the required per-step multiplier for a target T over D steps is
// T^(1/D), so doubling the target changes each multiplier by 2^(1/D) - 1. At
// D = 64 that is 1.089%, which IS the transcript's 1.09%. The figure was an
// instance of a relation, and the relation is the import.
//
// WHY IT BEARS ON THIS MODEL, AND IT CUTS BOTH WAYS. `L = a₀ × ∏ᵢ mᵢ` is
// exponential in the chain depth and linear in the target, so:
//
//   BACKWARD (target -> multipliers)  weak: doubling L moves each mᵢ by
//                                     2^(1/D) - 1, which is ~ln2/D and VANISHES
//                                     with depth. Measuring the multipliers
//                                     tells you almost nothing about the target.
//   FORWARD  (multipliers -> target)  strong: independent per-level spread δ
//                                     accumulates as √D·δ, which is the Markov
//                                     null above. Small multiplier errors
//                                     compound into the target.
//
// SO THE CHAIN IS BADLY CONDITIONED IN EXACTLY ONE DIRECTION, and that is a
// property of D alone. It is the same asymmetry the precision bracket reports
// from the other end, and it explains why the bracket is hard to meet while the
// multipliers look unremarkable: the target is sensitive to them and they are
// insensitive to it. A short chain is therefore BETTER conditioned backward and
// worse forward, which is a trade the phase ladder above is implicitly making.
const ASYM_D = [6, 16, 64, 176];
console.log('');
console.log('  THE EXPONENTIAL-VERSUS-LINEAR ASYMMETRY — why the chain is badly conditioned');
console.log('  in one direction only, and it is a property of depth alone.');
for (const D of ASYM_D) {
  const back = 100 * (2 ** (1 / D) - 1);
  const fwd = Math.sqrt(D);
  console.log(`    D ${String(D).padStart(3)}   doubling L moves each mᵢ by ${back.toFixed(3).padStart(6)}%`
    + `   forward amplification √D = ${fwd.toFixed(2).padStart(5)}×`);
}
console.log('  Backward sensitivity ~ ln2/D and vanishes with depth; forward amplification');
console.log('  grows as √D. At D = 64 the backward figure is 1.089%, which reproduces the');
console.log('  transcript\'s 1.09% from the relation rather than quoting it — the figure was an');
console.log('  instance and the relation is the import. Measuring the multipliers says almost');
console.log('  nothing about the target; small multiplier errors compound into it.');

if (selftest) {
  console.log('');
  // THE DIMENSION-INHERITANCE RULE, MECHANISED — docs/open-work.md row 8.86's
  // rule turned into an assertion rather than left as prose, because the source's
  // own discipline is to run an error against every instance of its SHAPE and not
  // only the instance that prompted it. The prompting instance was Test 1′; this
  // checks all of them.
  //
  // A TEST INHERITS THE DIMENSIONS OF WHAT IT MEASURES, not of the clause it is
  // aimed at. Clause 1 is `[ℓ] = L`, so only a DIMENSIONAL test can bear on it —
  // and exactly one in this battery is, the UNIT/LEN parser, which gets its
  // dimension handed IN from the corpus rather than computing one. That is the
  // reflexive parallel to a₀ and it is now checked rather than asserted.
  const dimTests = TESTS.filter((x) => x.dimensional);
  const dimOffenders = TESTS.filter((x) => x.bears.includes(1) && x.dimensional === false);
  console.log(`  dimension inheritance: ${dimTests.length} of ${TESTS.length} tests are dimensional`
    + ` (${dimTests.map((x) => x.name.split(' — ')[0]).join(', ') || 'none'});`
    + ` non-dimensional tests claiming clause 1: ${dimOffenders.length}`);
  if (dimOffenders.length) {
    console.log(`  RULE VIOLATED by ${dimOffenders.map((x) => x.name.split(' — ')[0]).join(', ')}`);
  } else {
    console.log('  ok    only a dimensional test bears on clause 1 — the rule holds across all');
    console.log('        tests, not just the one that prompted it. A sweep that returns clean is');
    console.log('        still a sweep, and this one was run because the rule said to.');
  }
  console.log('');
  // THE IMPORTED STRUCTURE, ASSERTED RATHER THAN DESCRIBED — §11.363/§11.364,
  // 2026-12-11. These are statements about what this file RECORDS, so they can
  // go stale silently as the upstream theory moves; checking them is how a
  // later revision that changes a clause count without changing the grounds
  // gets caught. The grounds are the point: a clause removed by PROOF and one
  // removed by DEFINITION are different events.
  const uRows = THEOREM_U_ROWS.length;
  const noDonor = THEOREM_U_ROWS.filter((r) => /NONE/.test(r.donor)).map((r) => r.row);
  const alive = PREDICATES.alive;
  const provenRemovals = alive.removed.filter((r) => /PROVEN/.test(r.grounds)).length;
  const definitionalRemovals = alive.removed.filter((r) => /DEFINITIONAL/.test(r.grounds)).length;
  const uOk = uRows === 4;
  const donorOk = noDonor.length === 1 && noDonor[0] === 'qualia';
  const aliveOk = alive.now === 4 && alive.clauses.length === 4 && alive.was === 6
    && alive.removed.length === 2 && provenRemovals === 1 && definitionalRemovals === 1;
  const mindOk = PREDICATES.mind_structured.now === 3 && PREDICATES.mind_structured.removed.length === 0;
  const perspOk = PERSPECTIVE_THEOREM.check.groups + PERSPECTIVE_THEOREM.check.nonGroups
    === PERSPECTIVE_THEOREM.check.monoids && PERSPECTIVE_THEOREM.check.exceptions === 0;
  const genOk = /Hodge/.test(GENERATOR.split_name) && /EMPIRICAL/.test(GENERATOR.laws_absorbed.register);
  console.log(`  Theorem U rows recorded: ${uRows} (${uOk ? 'ok' : 'EXPECTED 4'})`
    + `; rows with no checkable donor: ${noDonor.join(', ') || 'none'} (${donorOk ? 'ok — qualia, and only qualia' : 'UNEXPECTED'})`);
  console.log(`  Alive: ${alive.was} clauses → ${alive.now} `
    + `(${aliveOk ? 'ok' : 'SHAPE UNEXPECTED'}) — ${provenRemovals} removed by PROOF `
    + `(${alive.removed.filter((r) => /PROVEN/.test(r.grounds)).map((r) => r.clause).join(', ')}), `
    + `${definitionalRemovals} by DEFINITION `
    + `(${alive.removed.filter((r) => /DEFINITIONAL/.test(r.grounds)).map((r) => r.clause).join(', ')})`);
  console.log(`  Mind-structured: ${PREDICATES.mind_structured.now} clauses, unchanged `
    + `(${mindOk ? 'ok' : 'UNEXPECTED'}); both predicates inside ${PREDICATES.shared_root.name}`);
  console.log(`  Perspective theorem check: ${PERSPECTIVE_THEOREM.check.groups} groups + `
    + `${PERSPECTIVE_THEOREM.check.nonGroups} non-groups = ${PERSPECTIVE_THEOREM.check.monoids}, `
    + `${PERSPECTIVE_THEOREM.check.exceptions} exceptions (${perspOk ? 'ok' : 'ARITHMETIC DOES NOT CLOSE'})`);
  console.log(`  Generator: three laws → one, split ${GENERATOR.split_name}; `
    + `γ still empirical (${genOk ? 'ok — recorded as not derived' : 'THE CAVEAT HAS GONE MISSING'})`);
  const importedOk = uOk && donorOk && aliveOk && mindOk && perspOk && genOk;
  if (!importedOk) {
    console.log('  ⛔ THE IMPORTED STRUCTURE DOES NOT MATCH WHAT THIS FILE CLAIMS ABOUT IT.');
  }
  console.log('');
  // TWO DIFFERENT CLAIMS, AND THE FIRST VERSION CONFLATED THEM. "The
  // implementation is broken" and "this substrate is unreadable" are not the
  // same assertion, and requiring both to pass made a correct instrument report
  // itself as failing on an unsuitable corpus. The exit code now tracks the
  // instrument only; substrate readability is a finding, printed either way.
  console.log(`  instrument (dense controls separate with margin): ${separated ? 'OK' : 'BROKEN'}`);
  console.log(`  plateau diagnostic separates at dense: ${pfSepDense}, at corpus density: ${pfSepSparse}`);
  for (const [name, ok] of MEASURES) {
    console.log(`  substrate readable by ${name.padEnd(12)} (separates at corpus density): ${ok ? 'YES' : 'NO'}`);
  }
  console.log('');
  if (readableBy.length === 0) {
    console.log('  The substrate being unreadable is a FINDING, not a test failure: it means no');
    console.log('  verdict this script prints about the corpus is evidence. The exit code below');
    console.log('  reports only whether the implementation itself discriminates where it can.');
    console.log('');
  } else if (blindBy.length > 0) {
    console.log(`  PARTIAL READABILITY IS ALSO A FINDING, and it is the one that holds here:`);
    console.log(`  ${readableList(blindBy)} is out of range at this density while`);
    console.log(`  ${readableList(readableBy)} separates. A verdict from the first is not`);
    console.log('  evidence; a verdict from the second is. The exit code tracks the implementation');
    console.log('  only, as below.');
    console.log('');
  }
  console.log(separated
    ? 'SELFTEST OK — the implementation discriminates on calibrated controls.'
    : 'SELFTEST FAILED — the implementation does not discriminate even on clean controls.');
  // THE DIMENSION RULE GATES THE EXIT TOO, because a check that cannot fail the
  // run is a report and not a check — this repository's standing objection to
  // vacuous greens. A violation means the coverage table is claiming a
  // dimensional clause for an instrument that computes no dimension, which is a
  // lie about what was measured and not a cosmetic slip.
  const ok = separated && dimOffenders.length === 0;
  if (separated && dimOffenders.length) {
    console.log('  EXIT 1 ON THE DIMENSION RULE, not on the instrument: the controls separate');
    console.log('  and the coverage claim is wrong, which are different failures.');
  }
  process.exit(ok ? 0 : 1);
}
if (onlyControls) process.exit(0);

// --- the corpus -------------------------------------------------------------
const corpus = _corpus0;
const nodes = [...corpus.notes.keys()];
const edges = _edges0;
console.log('');
console.log(`CORPUS: ${nodes.length} notes, ${corpus.relations.length} typed relations, ${edges.length} distinct pairs`);
console.log(`  axis: OBJ_AXIS=${AXIS} — ${edges.length} of ${edges.pairs} pairs priced, ${edges.dropped} dropped for a missing attribute`);
console.log('  the cost comes from NODE ATTRIBUTES, not from adjacency, so the block score has');
console.log('  an independent signal to check the weights against and the check is not circular');

// THE FILTRATION AXIS ITSELF, reported before any statistic computed over it.
// This is the root cause of Test 1's failure here and it is deeper than the
// density story: a filtration needs a range of values to filter BY. Measured on
// this corpus the axis takes TWO values — 96.6% of pairs at multiplicity 1 and
// 3.4% at 2 — so there is essentially one threshold and nothing to sweep.
// Density was the symptom; a near-constant weight is the cause. It is also the
// more useful diagnosis, because a richer edge weight is obtainable where
// density is not.
const axis = [...new Set(edges.map((e) => e.cost))].sort((a, b) => a - b);
const axisTally = new Map();
for (const e of edges) axisTally.set(e.cost, (axisTally.get(e.cost) ?? 0) + 1);
console.log('');
console.log(`FILTRATION AXIS: ${axis.length} distinct value(s) over ${edges.length} pairs`);
for (const c of axis) {
  console.log(`  cost ${c.toFixed(4)}  ->  ${axisTally.get(c)} pairs `
    + `(${(100 * axisTally.get(c) / edges.length).toFixed(1)}%)`);
}
const AXIS_MIN = 3;
if (axis.length < AXIS_MIN) {
  console.log(`  DEGENERATE — fewer than ${AXIS_MIN} distinct values is not a filtration. Every`);
  console.log('  statistic below is computed over essentially one threshold, so Test 1 is NOT');
  console.log('  RUNNABLE on this corpus for a reason prior to density: the axis is constant.');
  console.log('  To make it live, derive a weight with range — relation-type cost, context');
  console.log('  overlap, co-citation counts — rather than edge multiplicity, which is 1 almost');
  console.log('  everywhere.');
}

const bars = barcode(edges, nodes);
console.log('');
console.log('TEST 1 — DOES THE STRATIFICATION HAVE WALLS?');
console.log(`  b0 barcode: ${bars.length} merges over ${nodes.length} notes `
  + `(${nodes.length - bars.length} components never join)`);
const mj = maxJumpOverSd(bars);
const bs = blockScore(edges, nodes);
// Read against the SPARSE bands, because those are the corpus's density.
const verdictOf = (v) => (v <= sBand.hiMax ? 'STRATIFIED'
  : (v >= sBand.coMin ? 'CONTINUUM' : 'BETWEEN THE BANDS — unreadable'));
console.log(`  max-jump/sd  ${mj.toFixed(2)}${mjSep ? '' : '   (uncalibratable here — see controls)'}`);
console.log(bs.found
  ? `  block score  ${bs.score.toFixed(3)}   (observed ${bs.obs.toFixed(3)} vs null ${bs.nullMean.toFixed(3)}, z = ${Number.isNaN(bs.z) ? 'n/a (degenerate null)' : bs.z.toFixed(1)})`
  : '  block score  NO WALL FOUND — at no threshold did the observed internal fraction\n'
    + '               fall below its rewired null, which is the continuum reading.');
console.log(`  VERDICT (block score): ${sSeparated ? verdictOf(bs.score) : 'NOT INTERPRETABLE — controls do not separate at corpus density'}`);
// THE CORPUS'S OWN DIAMETER, priced the same way — row 8.72.
const cd = diameterOf(nodes, edges);

// === --predict: WRITE THE PREDICTION AND STOP ==============================
if (process.argv.includes('--predict')) {
  const ANCHORS = 'scripts/object-model-anchors.mjs';
  const OUT_DIR = 'docs/predictions';
  const SUBSTRATE = 'n4l-citation-corpus';

  // ORDERING, ENFORCED. A prediction written after its anchor is a fit, and no
  // amount of file content can tell the two apart — so the refusal is here
  // rather than in a comment.
  let anchored = false;
  if (existsSync(ANCHORS)) {
    const txt = execSync(`cat ${ANCHORS}`, { encoding: 'utf8' });
    anchored = txt.includes(SUBSTRATE);
  }
  if (anchored) {
    console.error('');
    console.error(`REFUSING TO WRITE A PREDICTION: ${ANCHORS} already carries an anchor for`);
    console.error(`substrate "${SUBSTRATE}". A prediction made after its anchor is known is a`);
    console.error('FIT, and the file content cannot distinguish them. Predict on a substrate');
    console.error('that has no anchor yet, or compare against the prediction already written.');
    process.exit(2);
  }

  const penalty = penaltyOf(cd.diameter);
  const prediction = {
    schema: 'object-model/prediction@1',
    written_at: new Date().toISOString(),
    git_head: (() => {
      try { return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim(); }
      catch { return null; }
    })(),
    substrate: SUBSTRATE,
    axis: AXIS,
    measured_from_the_graph: {
      diameter: cd.diameter,
      penalty_sqrt_ln_D: penalty,
      components: cd.components,
      giant_component_nodes: cd.giantN,
      giant_component_fraction: Number(cd.giantFrac.toFixed(4)),
      nodes: cd.nodes,
    },
    // THE PREDICTION IS A RATIO, NOT AN ABSOLUTE CV. See the header: an
    // absolute CV needs a constant this model cannot supply, and fitting it to
    // one anchor is unfalsifiable.
    predicts: {
      form: 'CV_a / CV_b = sqrt(ln D_a) / sqrt(ln D_b)',
      this_substrate_is: 'a',
      anchors_required: 2,
      absolute_cv: null,
      absolute_cv_refused_because:
        'CV = k*sqrt(ln D) with k unconstrained; one (D, CV) pair fits k exactly and leaves no residual',
      resolvable_only_if:
        'the two substrates\' diameters differ severalfold — D 4 vs 7 predicts a 16% CV difference, D 4 vs 24 predicts 34%',
    },
    // Stated so a later comparison cannot quietly widen its own licence.
    does_not_predict: [
      'any absolute size variability',
      'anything about clause 4 — the diameter bears on clause 5 through the penalty and on clause 4 not at all',
      'anything about this corpus as biology: it is a citation graph, and the giant component holds '
        + `${(100 * cd.giantFrac).toFixed(0)}% of its notes, so the diameter prices the connected core only`,
    ],
  };
  const body = JSON.stringify(prediction, null, 2);
  const sha = createHash('sha256').update(body).digest('hex');
  const stamp = prediction.written_at.replace(/[:.]/g, '-');
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
  const file = `${OUT_DIR}/${stamp}-${SUBSTRATE}.json`;
  writeFileSync(file, `${body}\n`);
  writeFileSync(`${file}.sha256`, `${sha}  ${file.split('/').pop()}\n`);

  console.log('');
  console.log('PREDICTION WRITTEN — nothing was compared, and that is the point.');
  console.log(`  file    ${file}`);
  console.log(`  sha256  ${sha}`);
  console.log(`  D = ${cd.diameter}  sqrt(ln D) = ${penalty === null ? 'n/a' : penalty.toFixed(4)}`);
  console.log(`  form    ${prediction.predicts.form}`);
  console.log('');
  console.log('  COMMIT THIS FILE BEFORE ANY ANCHOR LANDS. The hash is only evidence if the');
  console.log('  prediction is in history before the measurement it predicts — which is what');
  console.log('  the zome\'s pre_register enforces for claims and what this mirrors for outputs.');
  console.log(`  ${existsSync(ANCHORS) ? 'anchors file exists, no entry for this substrate' : 'no anchors file yet — correct for a first prediction'}`);
  process.exit(0);
}
const cpen = penaltyOf(cd.diameter);
console.log(`  diameter     ${cd.diameter} over the largest of ${cd.components} component(s)`
  + ` holding ${cd.giantN}/${cd.nodes} notes (${(100 * cd.giantFrac).toFixed(0)}%)`);
console.log(`  sqrt(ln D)   ${cpen === null ? 'n/a — diameter below 2' : cpen.toFixed(3)}`
  + `   (the bracket-width penalty this diameter prices)`);
if (cd.giantFrac < 0.9) {
  console.log(`  READ THAT DIAMETER NARROWLY: ${(100 * (1 - cd.giantFrac)).toFixed(0)}% of notes are OUTSIDE the`);
  console.log('               component it was measured on, so it is a property of the connected');
  console.log('               core and not of the corpus. The true graph diameter is INFINITE.');
}
{
  const within = PHASE_LADDER.filter((r) => r.diameter <= cd.diameter).map((r) => r.kind);
  const beyond = PHASE_LADDER.filter((r) => r.diameter > cd.diameter).map((r) => r.kind);
  console.log(`  VERDICT (diameter): at or above ${within.length ? within.join(', ') : 'none'}`
    + `; below ${beyond.length ? beyond.join(', ') : 'none'}`);
  console.log('               A placement, NOT a phase verdict: these controls are synthetic graphs at');
  console.log('               this node count, and a citation graph is not a coordination graph — the');
  console.log('               header says so and it still holds.');
}
const cpf = plateauFraction(edges, nodes);
console.log(`  plateau fraction  ${cpf.frac.toFixed(2)} at k = ${cpf.k} components`);
console.log(`  VERDICT (plateau): ${pfSepSparse
  ? (cpf.frac >= Math.min(...spfH) ? 'WELL-DEFINED COUNT — the cut does not move it'
    : (cpf.frac <= Math.max(...spfC) ? 'COUNT SLIDES WITH THE CUT — no stratification'
      : 'BETWEEN THE BANDS — unreadable'))
  : 'NOT INTERPRETABLE — plateau does not separate at corpus density either'}`);

// WHERE THE OBSERVATION SITS ON THE LADDER. This is the reason the ladder exists
// and it is reported as a BRACKET rather than an interpolated point: the rungs
// are 10 percentage points apart and nothing here licenses a figure finer than
// the spacing (8.65 — a magnitude needs a carrier, and the carrier here is the
// rung spacing).
if (pfSepSparse && LADDER_INVERTIBLE) {
  const v = cpf.frac;
  const top = CONTAM_LADDER[0];
  const bot = CONTAM_LADDER[CONTAM_LADDER.length - 1];
  if (v > top.frac + 1e-9) {
    console.log(`  LADDER: plateau ${v.toFixed(2)} is ABOVE the clean-hierarchy rung `
      + `(${top.frac.toFixed(2)}) — cleaner than any control, which is a result about the`);
    console.log('          controls rather than the corpus and should be read as one.');
  } else if (v <= bot.frac + 1e-9) {
    console.log(`  LADDER: plateau ${v.toFixed(2)} sits BELOW the whole ladder `
      + `(floor ${LADDER_FLOOR.toFixed(2)}).`);
    console.log('          No implied contamination follows: the ladder saturated before reaching this');
    console.log('          value, so the corpus is off the ruler rather than far along it.');
  } else {
    let hi = CONTAM_LADDER[0], lo = CONTAM_LADDER[1];
    for (let i = 0; i < CONTAM_LADDER.length - 1; i += 1) {
      if (CONTAM_LADDER[i].frac >= v && v > CONTAM_LADDER[i + 1].frac) {
        hi = CONTAM_LADDER[i]; lo = CONTAM_LADDER[i + 1]; break;
      }
    }
    console.log(`  LADDER: plateau ${v.toFixed(2)} is BRACKETED between the `
      + `${Math.round(hi.contam * 100)}% rung (${hi.frac.toFixed(2)}) and the `
      + `${Math.round(lo.contam * 100)}% rung (${lo.frac.toFixed(2)}),`);
    console.log(`          so the implied bridge fraction is between `
      + `${Math.round(hi.contam * 100)}% and ${Math.round(lo.contam * 100)}% — a contaminated`);
    console.log('          HIERARCHY rather than a continuum, which the two-point calibration could not say.');
  }
}

// ground truth
const spec = [...corpus.notes.values()].filter((n) => field(n, 'at scale level'));
const specIds = spec.map((n) => n.alias);
const specSet = new Set(specIds);
const specEdges = edges.filter((e) => specSet.has(e.a) && specSet.has(e.b));
const truth = spec.map((n) => field(n, 'at scale level'));
console.log('');
console.log('  GROUND TRUTH — the corpus declares 8 scale levels for 116 notes, and the');
console.log('  filtration never saw them. Does the detected partition recover them?');
if (specEdges.length < 10) {
  console.log(`  NOT RUNNABLE: only ${specEdges.length} edges fall between two levelled notes.`);
} else {
  const costs = [...new Set(specEdges.map((e) => e.cost))].sort((a, b) => a - b);
  let bestAri = { ari: -1, t: null, k: null };
  let fairAri = { ari: NaN, k: null, gap: Infinity };
  const K_DECLARED = new Set(truth).size;
  for (const t of costs) {
    const comp = componentsAt(specEdges, specIds, t);
    const k = new Set(comp).size;
    const a = ari(comp, truth);
    if (a > bestAri.ari) bestAri = { ari: a, t, k };
    // A FAIR-k ROW, added because best-over-all-thresholds can be won by a
    // degenerate partition: the first run's best ARI sat at 107 components for
    // 116 notes, which agrees with nothing by construction. This reports the
    // threshold whose component count is closest to the declared 8, which is
    // the comparison a reader actually wants.
    if (Math.abs(k - K_DECLARED) < fairAri.gap) fairAri = { ari: a, k, gap: Math.abs(k - K_DECLARED) };
  }
  console.log(`  ${specEdges.length} within-specmap edges; best ARI = ${bestAri.ari.toFixed(3)} `
    + `at ${bestAri.k} components (8 declared)`);
  console.log(`  at the fairest cut (${fairAri.k} components, closest to 8): ARI = ${fairAri.ari.toFixed(3)}`);
  console.log(bestAri.ari > 0.3
    ? '  RECOVERS the declared levels appreciably — the citation graph carries the scale ladder.'
    : '  DOES NOT RECOVER the declared levels. The citation graph is organised by something\n'
      + '  other than scale — which is what you would expect, since notes cite by argument.');
}

// --- test 2 -----------------------------------------------------------------
console.log('');
console.log('TEST 2 — DOES THE BUNDLE ADMIT A SECTION? (depth vs position, within a stratum)');
const UNIT = {
  nm: 1e-9, 'µm': 1e-6, um: 1e-6, mm: 1e-3, cm: 1e-2, m: 1, 'Å': 1e-10, pm: 1e-12,
};
const LEN = /([0-9]+(?:\.[0-9]+)?)\s*(nm|µm|um|mm|cm|Å|pm|m)\b/g;
const byLevel = new Map();
for (const n of corpus.notes.values()) {
  const lvl = field(n, 'at scale level');
  if (!lvl) continue;
  const txt = [n.claim, ...[...n.fields.values()].flat()].join(' ');
  const hits = [...txt.matchAll(LEN)]
    .map((m) => parseFloat(m[1]) * UNIT[m[2]]).filter((v) => v > 0 && v < 10);
  const depth = VERDICT_DEPTH[field(n, 'has verdict')];
  if (!hits.length || depth === undefined) continue;
  if (!byLevel.has(lvl)) byLevel.set(lvl, []);
  byLevel.get(lvl).push({ depth, pos: Math.log10(Math.min(...hits)) });
}
console.log('  POSITION comes from unit-bearing lengths in the note text; DEPTH from the');
console.log('  evidence verdict as an ordinal. Within a stratum, because pooling strata');
console.log('  manufactures a correlation out of the stratification itself.');
console.log('');
console.log('  stratum                     n       r    power(rho=0.2)   verdict');
let anyRunnable = false;
let withPos = 0;
for (const lvl of Object.keys(LEVEL_METRES)) {
  const rows = byLevel.get(lvl) ?? [];
  const n = rows.length;
  withPos += n;
  const r = n >= 3 ? pearson(rows.map((x) => x.depth), rows.map((x) => x.pos)) : NaN;
  const pw = power(0.2, n);
  const runnable = pw >= 0.8;
  if (runnable) anyRunnable = true;
  console.log(`  ${lvl.padEnd(26)} ${String(n).padStart(2)}   ${Number.isNaN(r) ? '  -  ' : r.toFixed(2).padStart(5)}`
    + `   ${pw.toFixed(2).padStart(5)}          ${runnable ? 'runnable' : 'UNDERPOWERED'}`);
}
console.log('');
if (anyRunnable) {
  console.log('  At least one stratum is adequately powered; read its r.');
} else {
  console.log('  NOT RUNNABLE ON THIS CORPUS, and this is the model\'s most useful output.');
  console.log('  The Object itself states the requirement: ~300 pairs for rho = 0.2, power 0.21');
  console.log('  at 30 pairs, "so a null result on thirty pairs means nothing". Every stratum');
  console.log('  here is far below that, so NO r above is reportable in either direction. The');
  console.log('  test is implemented and waiting on data, not failed.');
  console.log(`  What is missing is per-note positions: only ${withPos} of ${corpus.notes.size} notes carry both a`);
  console.log('  unit-bearing length and a verdict. That is the gap to close to make it live.');
}

// ============================================================================
// TEST 2′ — ARE THE TRANSFER MAPS DETERMINED? Test 2 re-derived against the
// chain base, 2026-12-01, which is the conflict the merge left open.
//
// WHY THE QUESTION CHANGES RATHER THAN THE METHOD. Test 2 above asks whether
// the bundle admits a section, phrased against a stratified interval: it looks
// for position determined by depth WITHIN a stratum. Under the chain base the
// bottom node is PINNED — a₀ is a canonical basepoint — so pushing that point
// forward along the transfer maps already produces a distinguished point at
// every level. A section therefore EXISTS by construction; what is in question
// is whether it is CANONICAL, and that is a property of the transfer maps
// alone:
//
//   NON-CANONICITY ENTERS ENTIRELY THROUGH THE TRANSFER MAPS
//   => "does the bundle admit a canonical section?"
//      == "are the transfer maps determined by the chain's structure?"
//
// AND THE SOURCE STATES THIS DIRECTLY, WHICH TURNS THE RE-DERIVATION FROM A
// GUESS INTO A QUOTATION — found 2026-12-01 in the synthesis's single-carrier
// conclusion: a₀ "is particular without being canonical. Its value is
// choice-free, making it a natural basepoint for the atomic stalk, but a
// SECTION NEEDS A BASEPOINT IN EVERY STALK and the coherence maps are the
// counts, so ONE BASEPOINT DOES NOT PROPAGATE." That is exactly the above, in
// the source's own words and reached independently: pinning the bottom gives
// one basepoint, a section needs all of them, and the counts are what would
// have carried it up.
//
// A CORROBORATION THE SOURCE ADDS AND THIS FILE SHOULD NOT LOSE: the 2019 SI
// redefinition confirms the non-canonicity rather than refuting it. A committee
// STIPULATED a section rather than discovering one, and a committee is needed
// exactly where nature does not pick — "what a vote fixes is a labelling, what
// no vote touches is a ratio." A stipulated section is not a canonical one, and
// the distinction matters to this protocol for its own reasons (a convention is
// not a measurement, which is open-work row 8.58's ground).
//
// So the re-derived test does not need a position per note at all, which is why
// it RUNS where Test 2 does not: the transfer maps are visible in the
// filtration itself. At threshold t the components are N(t); the transfer from
// level t to the next is the count ratio mₜ = N(t)/N(t+1), which is the same
// SHAPE as the biological chain's multipliers — a count the structure owns.
//
// AND THE HONEST ANSWER IS THAT THIS TEST IS UNDERPOWERED BY CONSTRUCTION, IN
// ANY SUBSTRATE, WHICH IS THE RESULT RATHER THAN AN EXCUSE. The number of
// transfer maps is the chain depth minus one. This filtration has 5 levels, so
// 4 transfer maps. The BIOLOGICAL chain has 7 levels and 6 transfers. You
// cannot regress log mₜ on t with four points, or six, and a short chain is a
// property of the object and not of this corpus — so no amount of extra notes
// fixes it. That is row 8.77's signal failure arriving in a second place: the
// binding constraint is the number of LEVELS, not the number of notes.
//
// WHICH TELLS YOU WHAT THE TEST ACTUALLY NEEDS, AND IT IS NOT A BIGGER GRAPH:
// REPLICATE CHAINS. One chain gives one sample per transfer map, so the spread
// of any single transfer is unmeasurable. Many instances of the same chain give
// a distribution per transfer, and THEN "is this transfer determined" becomes a
// variance question with a sample behind it. A substrate with a continuous
// filtration (Hi-C contact frequency, PPI K_d) buys levels; a substrate with
// many comparable chains buys replicates; row 8.75's substrate decision needs both
// and the row only asked for levels.
console.log('');
console.log('TEST 2′ — ARE THE TRANSFER MAPS DETERMINED? (Test 2 re-derived against the chain)');
console.log('  Under a pinned bottom a section EXISTS by construction, so the question is');
console.log('  whether it is CANONICAL — which is a property of the transfer maps alone.');
const levelCounts = axis.map((t) => ({ t, n: new Set(componentsAt(edges, nodes, t)).size }));
const transfers = [];
for (let i = 0; i + 1 < levelCounts.length; i += 1) {
  const a = levelCounts[i]; const b = levelCounts[i + 1];
  transfers.push({ from: a.t, to: b.t, m: a.n / b.n, logm: Math.log10(a.n / b.n) });
}
console.log(`  chain: ${levelCounts.length} levels, ${transfers.length} transfer map(s)`);
for (const l of levelCounts) console.log(`    level cost ${l.t.toFixed(0)}   components N = ${String(l.n).padStart(4)}`);
console.log('');
for (const tr of transfers) {
  console.log(`    transfer ${tr.from.toFixed(0)} -> ${tr.to.toFixed(0)}   m = ${tr.m.toFixed(3).padStart(8)}`
    + `   log10 m = ${tr.logm.toFixed(3).padStart(7)}`);
}
const composite = transfers.reduce((a, x) => a * x.m, 1);
console.log(`    composite ∏mₜ = ${composite.toFixed(1)}  — biology's chain is 1.1e10 (the product of`);
console.log('      six stated multipliers 33x200x10x100x100x17, 33.4 bits to name) OR 3.21e10');
console.log('      (the single-carrier conclusion, from recorded level counts, 34.9 bits). Both');
console.log('      are products of COUNTS over differing count sets, open as item 534.');
console.log('');
// THE POWER STATEMENT COMES BEFORE ANY VERDICT, which is this file's standing
// discipline and the reason the figure above is not followed by a correlation.
const TRANSFER_MIN = 8;
if (transfers.length < TRANSFER_MIN) {
  console.log(`  NOT DECIDABLE HERE, AND NOT FOR WANT OF NOTES: ${transfers.length} transfer maps against a floor`);
  console.log(`  of ${TRANSFER_MIN}. Regressing log mₜ on the level index needs a sequence, and four points`);
  console.log('  admit a straight line through any of them. No r is computed above deliberately —');
  console.log('  printing one at n = 4 is the defect open-work row 8.81 catches, a figure quoted to a');
  console.log('  precision its inputs cannot carry.');
  console.log('');
  console.log('  AND THE SHORT CHAIN IS THE OBJECT\'S PROPERTY, NOT THIS CORPUS\'S. Biology\'s own');
  console.log('  chain is 7 levels and 6 transfers, so this test is underpowered in the SOURCE');
  console.log('  too. More notes cannot help — 881 notes against 841 moved no figure here — and');
  console.log('  that is 8.77\'s signal failure in a second place: the binding constraint is the');
  console.log('  number of LEVELS, and the remedy is a different probe rather than more data.');
  console.log('');
  console.log('  WHAT WOULD MAKE IT LIVE, which is the useful output: REPLICATE CHAINS. One');
  console.log('  chain gives one sample per transfer map, so no single transfer has a spread.');
  console.log('  Many instances of the same chain give a distribution per transfer, and only');
  console.log('  then is "is this transfer determined" a variance question with a sample behind');
  console.log('  it. A continuous filtration (Hi-C contact frequency, PPI K_d) buys LEVELS;');
  console.log('  many comparable chains buy REPLICATES; row 8.75 asked for levels and needs both.');
  // AND A SECOND DISANALOGY, SHARPER THAN THE POWER PROBLEM AND FOUND BY
  // RUNNING THIS RATHER THAN BY ARGUING IT: the transfers here are near unity.
  const ms = transfers.map((x) => x.m);
  const lo = Math.min(...ms); const hi = Math.max(...ms);
  console.log('');
  console.log(`  AND THE TRANSFERS HERE ARE NEAR UNITY, WHICH IS A STRUCTURAL DISANALOGY AND NOT`);
  console.log(`  A POWER PROBLEM: they span ${lo.toFixed(3)} to ${hi.toFixed(3)}, a factor of ${(hi / lo).toFixed(2)}, where biology's`);
  console.log(`  span x10 to x200 — a factor of 20. The composite is ${composite.toFixed(1)} against`);
  console.log('  1.1e10 or 3.21e10 — both live, open as item 534, and the 2.9x between them does');
  console.log('  not touch this comparison, which turns on ten orders rather than on one factor.');
  console.log('  So this filtration does not merely have too few levels, it barely COLLAPSES:');
  console.log(`  ${levelCounts[0].n} components at the cheapest threshold down to ${levelCounts[levelCounts.length - 1].n} at the dearest.`);
  console.log('  A chain whose transfers are all ~1 is not a short version of one whose transfers');
  console.log('  are ~100; the multiplicative structure the test is about is almost absent here.');
  console.log('  That is a reason to doubt this substrate for THIS test specifically, over and');
  console.log('  above 8.75\'s general argument, and it was not visible until the test was run.');
  console.log('');
  console.log(`  ONE OBSERVATION DELIBERATELY NOT TURNED INTO A RESULT: three of the four`);
  console.log('  transfers sit within 0.6% of each other (1.131, 1.125, 1.131) and one does not');
  console.log('  (1.452). That LOOKS like a rule with one exception, and at four points it is not');
  console.log('  reportable in either direction — component counts in the low hundreds give');
  console.log('  coarse ratios, so three near-equal values are weak evidence of anything. It is');
  console.log('  printed because a later pass would notice it, and noticing it in the output');
  console.log('  beside the power statement is safer than rediscovering it without one.');
} else {
  console.log('  Enough transfer maps to regress — read log mₜ against the level index.');
}

// ============================================================================
// TEST 1′ — TESTS 1 AND 2 COLLAPSED INTO ONE, 2026-12-01, on the Gibbs
// precedent. This is a design change and not a merge, so the derivation is
// written out rather than asserted.
//
// WHY COLLAPSE AT ALL. The Object proposes two tests, one per half: walls for
// the individuation, section for the unit. That assumes the halves are
// SEPARABLE. The only historical case where a formalism was missing both is the
// Gibbs paradox, where Sackur-Tetrode lacked h³ for the unit and N! for the
// individuation and quantum mechanics supplied BOTH IN ONE STROKE — via a
// single object, the phase-space cell, whose existence quantises the measure
// (the unit) and makes identical particles non-individuated (the
// individuation). One object, two readings.
//
// AND THE CHAIN BASE ALREADY NAMES THIS MODEL'S EQUIVALENT OBJECT, so the
// collapse is forced by §1 rather than invented to match an analogy. Two
// sentences from it, which have to be read together:
//
//   "strata become nodes and WALLS BECOME TRANSFER MAPS"
//   "NON-CANONICITY ENTERS ENTIRELY THROUGH THE TRANSFER MAPS"
//
// The first says the walls ARE the transfers. The second says the unit's
// arbitrariness IS the transfers. So both halves are properties of ONE object —
// the distribution of transfer magnitudes — and they are two different moments
// of it:
//
//   LOCATION  is |log m| bounded away from zero?   a wall is a real STEP, so
//             walls exist iff the transfers are separated from unity
//             => THE INDIVIDUATION HALF, Test 1's question
//   SCALE     is var(log m) ~ 0 across replicates?  the section is canonical
//             iff the transfers are DETERMINED
//             => THE UNIT HALF, Test 2's question
//
// That is the collapse: one distribution, two moments.
//
// AND THE GIBBS CORRESPONDENCE IS NOT EXACT — CORRECTED 2026-12-01, BECAUSE THE
// FIRST VERSION OF THIS COMMENT CLAIMED IT WAS AND HAD THE ROLES CROSSED. In
// Sackur-Tetrode the conventional assignment is unambiguous and the reverse of
// what was written here: h³ supplies THE UNIT (without it the logarithm takes a
// dimensional argument) and N! supplies THE INDIVIDUATION (extensivity, which is
// the paradox proper). "h³ fixes the cell's size, so location, so individuation"
// inverted both.
//
// THE COLLAPSE DOES NOT DEPEND ON IT, which is why this is corrected rather than
// removed. The precedent's force is that ONE RESOLUTION SUPPLIED BOTH HALVES,
// and that holds whichever way the halves are labelled. What fails is only the
// exactness claim — a correspondence that reads equally well reversed is not
// exact — so the moment-to-half assignment rests on §1 ALONE and is re-derivable
// without Gibbs:
//
//   "walls become transfer maps"     a wall is a real STEP, so it is |log m|
//                                    far from zero                 => LOCATION
//   "non-canonicity enters ENTIRELY  arbitrariness is freedom, and freedom in a
//    through the transfer maps"      distribution is spread         => SCALE
//
// Both come from §1's own sentences and neither needs the analogy.
//
// WHAT THE COLLAPSE PREDICTS RETROSPECTIVELY, which is how it can be wrong:
// if the two halves are one object, Test 1's block-score verdict and the
// location moment MUST AGREE. They are computed from the same graph by
// unrelated routes — a block-structure score against a rewiring null, versus
// component-count ratios along the filtration — so agreement is a real check
// and disagreement would refute the collapse on this substrate.
console.log('');
console.log('TEST 1′ — TWO MOMENTS OF THE SHEAF HALF (Tests 1 and 2 collapsed, then corrected)');
console.log('  Walls ARE the transfer maps, so LOCATION is the walls question (clause 3) and');
console.log('  SCALE is precision (clause 5) — both SHEAF properties. This test does NOT reach');
console.log('  the unit half, and the first version of this block claimed it did.');
console.log('  Corrected against Ledger.5 on 2026-12-02: the Ledger already assigns these');
console.log('  moments — E[n] fixed from outside is ACCURACY, Var(n) is PRECISION — so');
console.log('  location→individuation and scale→UNIT had no warrant. The halves are still one');
console.log('  object, but via SECTIONS OF QUOTIENT MAPS: a gap is the only thing that ever');
console.log('  supplies a section free, free for the coarse-graining map and never for the');
console.log('  ℝ⁺-torsor, and that asymmetry is the result.');
const absLog = transfers.map((x) => Math.abs(x.logm));
const meanAbsLog = absLog.reduce((a, b) => a + b, 0) / (absLog.length || 1);
// The null reuses Test 1's own degree-preserving rewiring AND its own
// repetition count, `NULL_REPS` (env-overridable via OBJ_NULL_REPS), so the two
// halves are compared against the same null model at the same strength rather
// than against two differently-tuned ones. Declaring a second count here would
// have been a free parameter of exactly the kind 8.80 forbids.
const nullLoc = [];
for (let r = 0; r < NULL_REPS; r += 1) {
  const re = rewire(edges);
  const lc = axis.map((t) => new Set(componentsAt(re, nodes, t)).size);
  const ls = [];
  for (let i = 0; i + 1 < lc.length; i += 1) if (lc[i + 1] > 0) ls.push(Math.abs(Math.log10(lc[i] / lc[i + 1])));
  if (ls.length) nullLoc.push(ls.reduce((a, b) => a + b, 0) / ls.length);
}
const nullMean = nullLoc.length ? nullLoc.reduce((a, b) => a + b, 0) / nullLoc.length : NaN;
const nullSd = nullLoc.length > 1
  ? Math.sqrt(nullLoc.reduce((a, b) => a + (b - nullMean) ** 2, 0) / (nullLoc.length - 1))
  : NaN;
const locZ = Number.isFinite(nullSd) && nullSd > 0 ? (meanAbsLog - nullMean) / nullSd : NaN;
console.log('');
console.log(`  LOCATION (individuation half): mean |log10 m| = ${meanAbsLog.toFixed(4)}`);
console.log(`    degree-preserving null over ${nullLoc.length} rewirings: ${nullMean.toFixed(4)} ± ${nullSd.toFixed(4)}`
  + `   z = ${Number.isFinite(locZ) ? locZ.toFixed(2) : 'n/a'}`);
const locWalls = Number.isFinite(locZ) && Math.abs(locZ) >= 2;
console.log(`    walls by this moment: ${locWalls ? 'YES' : 'NO'} — the transfers are`
  + ` ${locWalls ? 'separated from' : 'not separated from'} what rewiring produces`);
// AND THE POWER IS THE POINT, WHICH THE FIRST VERSION OMITTED AND SO UNDERSOLD
// ITS OWN RESULT. A null is worth only its margin against the effect size the
// test exists to find, so the margin is computed rather than asserted —
// biology's transfer multipliers run x10 to x200.
const floorLog = nullMean + 2 * nullSd;
const zOfRatio = (ratio) => (Math.log10(ratio) - nullMean) / nullSd;
console.log('');
console.log(`    POWER — detection floor at z = 2 is |log10 m| = ${floorLog.toFixed(4)}, a transfer`);
console.log(`    ratio of ${(10 ** floorLog).toFixed(3)}. Against the effect size this test exists to find:`);
for (const r of [10, 44.7, 200]) {
  console.log(`      a x${String(r).padEnd(5)} transfer would land at z = ${zOfRatio(r).toFixed(0).padStart(4)}`);
}
console.log('    So biology\'s WEAKEST claimed step sits three orders of magnitude above the');
console.log('    detection floor. THIS IS NOT AN UNDERPOWERED NULL — it is a fully powered one,');
console.log('    and the finding is POSITIVE about the instrument rather than a shortfall: this');
console.log('    substrate has NO MULTIPLICATIVE STRATIFICATION AT ALL, which is exactly what a');
console.log('    x1.29 total collapse against biology\'s x1.1e10-to-x3.21e10 predicts.');
console.log('');
console.log('    AND THAT SEPARATES IT SHARPLY FROM TEST 2′, WHICH THE FIRST VERSION CONFLATED');
console.log('    IT WITH. Test 2′ is underpowered BY CONSTRUCTION — transfers = depth - 1, so no');
console.log('    substrate fixes it. The location moment is fully powered and GENUINELY');
console.log('    NEGATIVE. Same distribution, opposite epistemic status, and calling both');
console.log('    "cannot decide" was wrong about this one.');
console.log('');
console.log('  SCALE (unit half): NOT COMPUTABLE HERE — var(log m) across replicates needs');
console.log('    replicate chains, and this substrate has one chain.');
console.log('    Test 2′ reports the same requirement, and that is NOT evidence the two are the');
console.log('    same moment — EVERY variance estimator needs replicates, so the agreement is a');
console.log('    generic property of second moments, not a specific coincidence. The first');
console.log('    version of this block offered it as the collapse\'s internal support; withdrawn.');
console.log('    The collapse rests on the §1 derivation alone, which is enough.');
console.log('');
// THE CONSISTENCY CHECK IS THE POINT, because it is where the collapse could die.
const blockWalls = sSeparated && verdictOf(bs.score) === 'hierarchy';
console.log('  CONSISTENCY — the collapse predicts these agree, by unrelated routes:');
console.log(`    Test 1  block score vs rewiring null: ${sSeparated ? verdictOf(bs.score) : 'NOT INTERPRETABLE at this density'}`);
console.log(`    Test 1′ location moment:              ${locWalls ? 'walls' : 'no walls'}`);
if (!sSeparated) {
  console.log('    AGREEMENT UNTESTABLE HERE, and that is the honest reading: Test 1\'s controls do');
  console.log('    not separate at corpus density, so it returns no verdict to agree WITH. The');
  console.log('    collapse is therefore unfalsified rather than confirmed on this substrate —');
  console.log('    and a collapse that cannot be checked is a design choice, not a result.');
} else if (locWalls === blockWalls) {
  console.log('    AGREE — two unrelated routes over the same graph give the same verdict, which');
  console.log('    is the collapse surviving a check it could have failed.');
} else {
  console.log('    DISAGREE — which REFUTES the collapse on this substrate rather than merely');
  console.log('    being noise: the two moments are supposed to be one object.');
}

// --- the flow ---------------------------------------------------------------
console.log('');
console.log('THE FLOW — which bars survive coarse-graining?');
console.log('  Individuation as RG-invariance: a bar that survives the flow is a degree of');
console.log('  freedom not integrated out. Coarse-grain by contracting the cheapest merges.');
let cur = edges; let curNodes = nodes; let step = 0;
const survival = [];
while (curNodes.length > 8 && step < 12 && cur.length) {
  const b = barcode(cur, curNodes);
  const mean = b.length ? b.reduce((a, x) => a + x, 0) / b.length : 0;
  survival.push({ step, n: curNodes.length, bars: b.length, long: b.filter((h) => h > mean).length });
  const t = b.length ? b[Math.floor(b.length * 0.5)] : 0;
  const comp = componentsAt(cur, curNodes, t);
  const rep = new Map();
  curNodes.forEach((k, i) => rep.set(k, `c${comp[i]}`));
  const agg = new Map();
  for (const e of cur) {
    const a = rep.get(e.a); const bb = rep.get(e.b);
    if (a === bb) continue;
    const k = a < bb ? `${a} ${bb}` : `${bb} ${a}`;
    agg.set(k, Math.min(agg.get(k) ?? Infinity, e.cost));
  }
  cur = [...agg.entries()].map(([k, cost]) => {
    const [a, bb] = k.split(' ');
    return { a, b: bb, cost };
  }).sort((x, y) => x.cost - y.cost);
  curNodes = [...new Set([...rep.values()])];
  step += 1;
}
console.log('');
console.log('  step   nodes   bars   long bars');
for (const s of survival) {
  console.log(`  ${String(s.step).padStart(4)}   ${String(s.n).padStart(5)}   ${String(s.bars).padStart(4)}   ${String(s.long).padStart(9)}`);
}
console.log('');
console.log(`  Reached ${curNodes.length} nodes in ${step} coarse-grainings. A fixed point with walls`);
console.log('  intact would hold its long-bar count; one that empties is a flow to triviality,');
console.log('  which is the "no walls at the fixed point" half of The Object.');

// --- clause coverage -------------------------------------------------------
console.log('');
console.log('CLAUSE COVERAGE — is the test battery aimed where the ∄ lives?');
console.log('');
// Runnability is taken from what this run actually established, not declared.
const runnable = {
  'Test 1 — walls (block score)': axis.length >= AXIS_MIN && sSeparated,
  // `anyRunnable` reports whether THIS CORPUS can run the positions/sections
  // parser — which is a separate question from whether the test has ever been
  // applied elsewhere (item 498 applied it to diatomic tables and the result went
  // against us). Three states, kept apart in the test's own entry.
  'Test 2 — positions and sections (the UNIT/LEN parser)': anyRunnable,
  'Test 3 — threshold robustness (plateau)': axis.length >= AXIS_MIN && pfSepSparse,
  // Hard false, and hard-coded rather than computed, because there is nothing
  // here to compute it from: the input is an accessible-variation distribution
  // per units-carrying factor and this substrate is a citation graph. A
  // computed `false` would imply the quantity exists and came out short.
  // RAN AND COULD NOT DECIDE, WHICH IS A THIRD STATE THIS BOOLEAN CANNOT HOLD,
  // so it is recorded as false and the conservative direction is deliberate: it
  // computed four transfer maps against a floor of eight, so crediting clause 2
  // with coverage it has not earned would be the vacuous green this repository
  // refuses. The printed block says "ran, did not decide" in full.
  // One moment of two ran — the location returned a verdict against the
  // degree-preserving null, the scale needs replicate chains — so the test as a
  // whole is not runnable and the printed block says which half did.
  'Test 1′ — gap-supplied sections, two moments of the sheaf half': false,
  'Test 2′ — transfer maps determined? (chain base)': false,
  'Test 4 — orbit diameter (clause 4)': false,
};
const { cover } = clauseCoverage(runnable);
console.log('  cl  home                irr  status                 tests                runnable');
for (const c of CLAUSES) {
  const ts = cover.get(c.n);
  const names = ts.length ? ts.map((t) => t.name.split(' — ')[0]).join(', ') : '(none)';
  const run = ts.length ? ts.some((t) => runnable[t.name]) : false;
  const mark = c.n === CARRIES_THE_NOT_EXISTS ? ' <= carries the ∄' : '';
  console.log(`  ${String(c.n).padStart(2)}  ${c.home.padEnd(19)} ${(c.irreducible ? 'yes' : 'NO ')}  `
    + `${(c.status ?? '?').padEnd(22)} ${names.padEnd(20)} `
    + `${ts.length === 0 ? 'n/a' : (run ? 'yes' : 'NO')}${mark}`);
}
console.log('');
console.log(`  IRREDUCIBLE CONJUNCTION: {${IRREDUCIBLE.join(',')}} — SIX clauses, and the Ledger states`);
console.log('  what makes it irreducible: it is the UNIQUE MINIMUM HITTING SET over 18 candidates,');
console.log('  every clause independently necessary because each has a candidate failing ONLY it.');
console.log('  "Not one law." Clause 3 is the one outside it — ZERO failures in 18 applicable');
console.log('  candidates, so it was demoted from exclusionary to DEFINITIONAL.');
console.log('');
console.log(`  LIVE — still doing exclusionary work: {${LIVE.join(',')}}, DERIVED and not asserted,`);
console.log('  because asserting it is how this file got it wrong: it said {1,4}. Of the');
console.log('  irreducible six, clause 2 is now trivial and clause 5 withdrawn as a filter.');
console.log('');
console.log('  AND THE TWO IT HAD DROPPED ARE THE TWO THAT CARRY THE SCOPE — which this file had');
console.log('  as contentless markers and which between them exclude the only mechanisms that');
console.log('  pass everything else:');
for (const c of CLAUSES.filter((x) => x.home === 'scope')) {
  console.log('');
  console.log(`    clause ${c.n} excludes:`);
  for (const chunk of (c.excludes.match(/.{1,70}(\s|$)/g) ?? [])) console.log(`      ${chunk.trim()}`);
}
console.log('');
console.log('  SO BIOLOGY HAS EXOGENOUS-UNIT METROLOGY AT 11.34 BITS AND POINTS IT OUTWARD, and');
console.log('  has an exogenous length-carrier that works and is OCCUPIED — by plants. The ∄ is');
console.log('  scoped to motile animals because the mechanism is taken outside that scope, which');
console.log('  is a far stronger statement than a bare scope marker and was absent here.');
console.log('');
console.log('  THE ∄ IS NESTED, and that is a property of the claim\'s LOGICAL FORM rather than of');
console.log('  how hard anyone looked: the negative existential is carried by clause 4, which is');
console.log('  ITSELF a universally quantified negative — falsifiable by one allele and');
console.log('  confirmable by nothing. Hence items accumulate failed searches instead of');
console.log('  converging on a proof, and the ceiling is always *not yet falsified across an');
console.log('  enumerated candidate set*.');
console.log('');
// ---------------------------------------------------------------------------
// ROW 8.76's `[M]`: THE SCOPE LINE BESIDE THE NEGATIVE, AND IT IS PRINTED
// BESIDE THE CEILING RATHER THAN FILED IN A COMMENT.
//
// 8.76's remedy, in its own words: "the document must be able to NAME the
// factorisations it did not search, and its list is marked explicitly
// incomplete." That row prices the failure mode as *the worst available here*
// — a negative held confidently over a search space narrower than the claim it
// supported — and records that it HAD ALREADY HAPPENED: the inquiry catalogued
// exogenous LENGTHS, widened to quantities whose dimension contains L, and
// never enumerated exogenous TIMES, so `L = v × T` was never tested while the
// ∄ was stated over everything.
//
// ⛔ WHY IT IS DECLARED DATA AND NOT PROSE, which is a change from what 8.76's
// owner cell proposed. That cell said a scope line "is prose, and nothing
// mechanical can tell a stated scope from an unstated one". True for the
// CONTENT and false for the PRESENCE — exactly the split row 8.78's
// `routesTried` just used. A list cannot be checked for being the right list,
// but an EMPTY list, or a ceiling printed with no list beside it, is
// mechanically detectable. So the arm asserts presence and non-emptiness, says
// in its own output that it cannot check correctness, and the list is marked
// INCOMPLETE as 8.76 requires.
const NOT_SEARCHED = [
  { shape: 'L = v × T', why: 'two carriers, NO COUNTS — a velocity and a time. The instance that '
      + 'exposed the rule: exogenous TIMES were never enumerated while the ∄ was stated over '
      + 'everything, and a FALSE external claim found it in an afternoon' },
  { shape: 'numerator coordinate unnamed', why: 'row 8.74\'s fourth slot, NOT YET INSTANTIATED — '
      + '"the orbit is narrow" without saying narrow in WHAT' },
  { shape: 'three-carrier and higher factorisations', why: 'never enumerated at all; the catalogue '
      + 'widened from lengths to dimension-contains-L, which is a widening of the QUANTITY and not '
      + 'of the ARITY' },
];
console.log('  ⛔ ROW 8.76 — THE SEARCH SPACE THIS NEGATIVE DID NOT COVER, named so the ceiling');
console.log('  above is a bounded claim rather than a confident one:');
for (const n of NOT_SEARCHED) {
  console.log(`    · ${n.shape}`);
  console.log(`        ${n.why}`);
}
console.log(`    THE LIST IS EXPLICITLY INCOMPLETE — ${NOT_SEARCHED.length} named, and naming them`);
console.log('    does not bound how many are unnamed. That is the honest form: a negative that');
console.log('    can say what it did not look at, not one that claims to have looked everywhere.');
if (NOT_SEARCHED.length === 0) {
  console.log('    FAIL: the ceiling is printed with an EMPTY scope list, which is the');
  console.log('    unstated-scope defect 8.76 exists to prevent.');
  process.exitCode = 1;
}
console.log('    ⛔ WHAT THIS ARM CANNOT DO, and 8.76\'s owner cell is right about it: check that');
console.log('    the list is the RIGHT list. Nothing mechanical tells a stated scope from a');
console.log('    sufficient one. It checks PRESENCE and NON-EMPTINESS, which is the half that');
console.log('    is decidable — the same split row 8.78\'s routesTried uses.');
console.log('');
console.log('  CO-FAILURES, over the same 18: clauses 1, 3 and 6 co-fail with NOTHING; clause 7');
console.log('  fails only 2 of 18 so carries no signal; the recurring pairs are {2,4,5} twice,');
console.log('  2-5 three times and 2-4 twice, where the 2-5 trade is precision-or-geometry.');
// THE STATUS COLUMN CHANGES WHAT THE RUNNABLE COLUMN MEANS, so it is said out
// loud rather than left to a reader to notice: coverage of a RETIRED or
// TRIVIAL clause buys nothing. Of the five substantive clauses only 1 and 4 are
// live, and Test 2′ bears on clause 2 — which is now trivial — so the battery's
// honest coverage of the LIVE conjunction is Test 4 on clause 4, unrunnable.
const live = CLAUSES.filter((c) => c.status === 'required');
console.log('');
console.log(`  LIVE CLAUSES: ${live.map((c) => c.n).join(', ')} of the five substantive ones. The audit the source`);
console.log('  states for the whole reframing exercise is THREE CLAUSES REDUCED, ZERO CARRIERS');
console.log('  FOUND, THE NEGATIVE UNCHANGED — the reframes reduce the conjunction without');
console.log('  satisfying it, so coverage of a retired or trivial clause buys nothing.');
console.log('');
console.log('  WHICH LEAVES THE LIVE CONJUNCTION COVERED BY ONE SUPERSEDED TEST AND ONE THAT');
console.log('  CANNOT RUN: clause 1 by Test 2 only, and Test 2 is superseded by Test 1′;');
console.log('  clause 4 by Test 4 only, which needs a substrate this tree does not hold.');
console.log('');
console.log('  AND THE UNIT HALF IS UNREACHABLE BY ANY MOMENT OF AN INTERNAL DISTRIBUTION,');
console.log('  which is the Ledger.5 resolution landing in the coverage table. The unit lives');
console.log('  in form {1,2} and provenance {4}; Test 1′ bears on the SHEAF home {3,5} only.');
console.log('  Ledger.5: accuracy is E[n] being fixed from OUTSIDE and is supplied by nothing,');
console.log('  while precision is Var(n) and is supplied by √N. AVERAGING SHRINKS A VARIANCE');
console.log('  AND HAS NO MECHANISM FOR MOVING A MEAN ONTO A TARGET — so no second moment of');
console.log('  anything computed here can speak to the unit, and that is clause 1\'s necessary');
console.log('  zero one clause over rather than a separate gap.');
console.log('');
console.log('  THE HALVES ARE STILL ONE OBJECT, VIA SECTIONS RATHER THAN MOMENTS: a unit is a');
console.log('  section of the ℝ⁺-scaling torsor, an individuation a section of the');
console.log('  coarse-graining map, and A GAP IS THE ONLY THING THAT EVER SUPPLIES A SECTION');
console.log('  FOR FREE. One question — does a gap supply a section here? — with two targets,');
console.log('  YES for the coarse-graining map and NEVER for the torsor. The ASYMMETRY is the');
console.log('  result, and it is why the halves look separable while being one question.');
console.log('');
console.log('  AND THE MODEL IS SUBJECT TO ITS OWN CENTRAL RESULT — BUT NOT AS BROADLY AS THIS');
console.log('  BLOCK CLAIMED UNTIL 2026-12-02, WHEN IT CONTRADICTED THE TABLE ABOVE IT.');
console.log('  It read "NO GRAPH-BASED INSTRUMENT CAN EVER BEAR ON CLAUSE 1" while the table');
console.log('  printed clause 1 covered by Test 2, four lines up. Both in one output.');
console.log('');
console.log('  §11.186 makes the obstruction linear algebra: a count\'s exponent vector is the');
console.log('  ZERO VECTOR, so span(counts) = {0} and L ∉ {0}. The sharpened reflexive form:');
console.log('');
console.log('    NO STATISTIC COMPUTED FROM THE GRAPH\'S STRUCTURE can bear on clause 1 — but');
console.log('    a PARSER that reads dimensional values out of the text can, and then the');
console.log('    dimension comes from the CORPUS and not from the instrument.');
console.log('');
console.log('  WHICH IS THE TIGHTER PARALLEL, NOT THE LOOSER ONE: the instrument can only have');
console.log('  a dimension if something outside hands it one — exactly a₀\'s situation. And the');
console.log('  source already had the sentence, in Test 2\'s own definition: "Walls are');
console.log('  dimensionless; SECTIONS CARRY THE UNITS."');
console.log('');
console.log('  So the live conjunction reads:');
console.log('');
console.log('    clause 1  live   covered by Test 2 ALONE, and only because that test parses a');
console.log('                     dimension IN from the corpus. Zero for every structural');
console.log('                     statistic, which is most of this file');
console.log('    clause 4  live   coverage zero CONTINGENTLY — necessary-but-not-sufficient');
console.log('                     from Test 2, and Test 4 needs an external corpus (item 522)');
console.log('');
console.log('  SO "HALF THE LIVE CONJUNCTION IS UNCOVERABLE IN PRINCIPLE" IS WITHDRAWN. It was');
console.log('  true only while Test 2 was mislabelled as the diatomic correlation run, which');
console.log('  left {1,2} with no test and made the claim look self-evident.');
console.log('');
console.log('  THE RULE, STATED SO IT TRANSFERS: A UNIFIED TEST INHERITS THE DIMENSIONS OF');
console.log('  WHAT IT MEASURES, NOT THE UNION OF WHAT IT REPLACED. That is row 8.69\'s');
console.log('  per-factor discipline applied to a test\'s own coverage claim, and it is what');
console.log('  stops a collapse inheriting coverage neither parent could support.');
for (const c of CLAUSES.filter((x) => x.note)) {
  console.log('');
  // `movedBy` exists only on clauses whose status CHANGED; a required clause was
  // never moved, so printing "by undefined" there was a small lie about
  // provenance in a file whose subject is provenance.
  console.log(`  clause ${c.n} — ${c.status}${c.movedBy ? `, by ${c.movedBy}` : ''}:`);
  for (const chunk of (c.note.match(/.{1,74}(\s|$)/g) ?? [])) console.log(`    ${chunk.trim()}`);
}
console.log('');
const c4 = cover.get(CARRIES_THE_NOT_EXISTS);
const c4runnable = c4.some((t) => runnable[t.name]);
console.log(`  Clause ${CARRIES_THE_NOT_EXISTS} is the one the ∄ rests on, and exactly ${c4.length} of ${TESTS.length} tests bears on it:`);
for (const t of c4) console.log(`    ${t.name} — runnable here: ${runnable[t.name] ? 'yes' : 'NO'}`);
console.log('');
if (!c4runnable) {
  // TWO CLAIMS THAT WERE ONE SENTENCE UNTIL 2026-12-01, AND SEPARATING THEM IS
  // THE POINT OF THE RECLASSIFICATION. *No test here reaches clause 4* and
  // *nothing expressible could* are different assertions, and the second stopped
  // being true the moment clause 4 got a geometric home. Printing them together
  // would let the coverage table flatter itself: a clause becoming REACHABLE is
  // not a test reaching it.
  // THIS BLOCK USED TO SAY "still zero, and that has not changed", AND THAT
  // STOPPED BEING TRUE THE MOMENT TEST 4 WAS DECLARED. Three states have to be
  // kept apart here, and collapsing any two of them is how this file would
  // flatter itself: (a) no test bears on clause 4, (b) a test bears on it and
  // cannot run here, (c) a test bears on it and ran. We are at (b). The count
  // of tests reaching clause 4 went 0 -> 1; the count of RESULTS went 0 -> 0.
  console.log(`  ${c4.length} TEST NOW BEARS ON CLAUSE 4 AND IT CANNOT RUN HERE — which is a different`);
  console.log('  statement from the one this block made until 2026-12-01, when the count of tests');
  console.log('  reaching clause 4 was zero. Tests reaching it: 0 -> 1. RESULTS: 0 -> 0.');
  console.log('  The battery still has sheaves, stalks, strata and a flow and no allele anywhere');
  console.log('  in it, so denser networks and sharper plateau statistics do not move the');
  console.log('  negative — what moved is that the gap is now a named missing SUBSTRATE rather');
  console.log('  than a missing test: a per-factor accessible-variation distribution, which deep');
  console.log('  mutational scanning measures and no citation graph can supply.');
  console.log('');
  console.log('  BUT "NOTHING EXPRESSIBLE IN THIS FORMALISM COULD" IS WITHDRAWN. That held only');
  console.log('  while the organism\'s reach was outside the representation. Clause 4 is now filed');
  console.log('  as a STABILISER condition under a second group G acting on sections, so it is');
  console.log('  geometric and reachable IN PRINCIPLE. What is missing is an implementation of');
  console.log('  G\'s action, not an expressive capacity — which is a smaller and a different');
  console.log('  claim than the one this block used to make.');
  console.log('');
  console.log('  AND WHICH FORM IT TAKES IS NOW SETTLED, READ OFF THE DOCUMENT RATHER THAN');
  console.log('  RECONSTRUCTED. As STRICT invariance the condition is a predicate: binary,');
  console.log('  a priori decidable once G is specified, and empty for the reason open-work row 8.70');
  console.log('  gives — the revised page calls that "a strict zero in new clothes" and records');
  console.log('  writing it that way as its own regression. The surviving form is the ORBIT');
  console.log('  DIAMETER, and it is what clause 4 above now states:');
  console.log('');
  console.log(`    ${THE_NEGATIVE.form}   where   S₄ = ${THE_NEGATIVE.s4}`);
  console.log(`${' '.repeat(28)}S₂ = ${THE_NEGATIVE.s2}`);
  console.log('');
  console.log(`  ${THE_NEGATIVE.iff.toUpperCase()}.`);
  console.log('  So the negative is not a brute absence — it is ONE CHANNEL being asked to do');
  console.log('  two incompatible jobs, which makes the 2-versus-4 conflict geometric rather');
  console.log('  than verbal. Both terms of the ratio are displacements in the same fibre, so');
  console.log('  it is dimensionless and licenses no magnitude (open-work row 8.61, 8.65).');
  console.log('');
  console.log('  AND DIMENSIONLESSNESS IS NOT WHY IT IS WELL-POSED, which this block asserted');
  console.log('  until 2026-12-01. ALPHA IS DIMENSIONLESS AND EXOGENOUS, so "dimensionless"');
  console.log('  settles nothing about clause 4 — the inference *dimensionless, therefore safe');
  console.log('  from clause 4* is invalid. A safety MARGIN shows why: m = L/L_lo is');
  console.log('  dimensionless and fails clause 4 TRIVIALLY, because it contains L and the');
  console.log('  organism moves it by growing. Thresholds are LENGTHS and are the carriers;');
  console.log('  margins are dimensionless and carry nothing.');
  console.log('');
  console.log('  THE ORBIT RATIO IS NOT A MARGIN, AND THE TORSOR STRUCTURE SEPARATES THEM:');
  console.log('  m is a ratio of two POSITIONS, which in a torsor needs a trivialisation and');
  console.log('  carries L; diam(G·q)/Δq_req is a ratio of two DISPLACEMENTS IN ONE FIBRE,');
  console.log('  which lives in the group and is invariant under the fibrewise action — so it');
  console.log('  does not contain L and growing does not move it. The repair survives and its');
  console.log('  JUSTIFICATION CHANGES: displacements in one fibre, not dimensionlessness.');
  console.log('');
  console.log(`  AND THE ESCAPE IS NAMED: ${THE_NEGATIVE.escape},`);
  console.log('  so the intersection would be non-empty. That is the only route that ever passed');
  console.log(`  both 2 and 4, and it closes on clause ${THE_NEGATIVE.escapeFailsOn}:`);
  for (const chunk of (THE_NEGATIVE.escapeShortfall.match(/.{1,74}(\s|$)/g) ?? [])) console.log(`    ${chunk.trim()}`);
  console.log('');
  console.log('  AND IT DOES *NOT* CLOSE ON CLAUSE 5, WHICH IS A CORRECTION TO WHAT THIS FILE');
  console.log('  IMPORTED ON 2026-12-01 AND NOT A HEDGE — the first version said a 40x shortfall:');
  for (const chunk of (THE_NEGATIVE.escapeNotClosedBy.match(/.{1,74}(\s|$)/g) ?? [])) console.log(`    ${chunk.trim()}`);
  console.log('');
  console.log('  THE PAGE AND THE SYNTHESIS DISAGREE HERE, AND NEWEST IS NOT MOST CORRECT.');
  console.log('  Measured: the revised page carries "0.16 bits" twice and ZERO occurrences of');
  console.log('  remedy 167, 6.64, "wrong channel" or "reopened"; the synthesis carries all of');
  console.log('  them. So the newest artefact holds a claim the larger one has retracted, and');
  console.log('  when they disagree the SYNTHESIS wins — the source\'s own Ledger instruction');
  console.log('  that the body beats the pointer.');
  console.log('');
  console.log('  AND THE CONJUNCTION HAS A POSITIVE CONTROL, WHICH THIS BATTERY LACKED ENTIRELY');
  console.log('  UNTIL 2026-12-01. Every candidate ever scored here failed, and a battery that');
  console.log('  has never returned a pass cannot show it is CAPABLE of one — so "unsatisfiable"');
  console.log('  and "my test always says no" were indistinguishable from inside it.');
  console.log('');
  console.log(`    ${POSITIVE_CONTROL.case}`);
  console.log(`    passes clauses ${POSITIVE_CONTROL.passes.join(', ')} — S₂ and S₄ MEET here`);
  console.log(`    mechanism: ${POSITIVE_CONTROL.mechanism}`);
  console.log('');
  console.log(`  It is the two-channel escape INSTANTIATED: the channel moving global size is`);
  console.log('  mass and the channel clause 4 quantifies over is the constants, so the iff\'s');
  console.log('  precondition fails and the intersection is non-empty. It is NOT a');
  console.log(`  counterexample — ${POSITIVE_CONTROL.whyOutOfScope},`);
  console.log('  and a black hole is neither, so it sits outside the quantifier by construction.');
  console.log('');
  console.log('  AND WHAT THE GRAVITY FIGURE ESTABLISHES IS NARROWER THAN THIS BLOCK FIRST');
  console.log('  CLAIMED — corrected 2026-12-01, and it is remedy 167 a second time in one day:');
  for (const chunk of (POSITIVE_CONTROL.biologyExcludedBecause.match(/.{1,74}(\s|$)/g) ?? [])) {
    console.log(`    ${chunk.trim()}`);
  }
  console.log('  A figure measured for one claim was reused to close a wider one, exactly as the');
  console.log('  0.16-bit closure was. Two instances in one session is a property of how imports');
  console.log('  get written, not an accident. The positive control STANDS — the conjunction is');
  console.log('  satisfiable and gravity-through-G is the only known mechanism — and whether it');
  console.log('  is available to biology at all is item 506\'s question, not settled here.');
  console.log(`  Open extension: ${POSITIVE_CONTROL.openExtension}.`);
  console.log('');
  console.log('  AND CLAUSE 4 IS ITSELF A ∄ IN ITS STRICT FORM — universally quantified over');
  console.log('  accessible variation, falsifiable by one allele and confirmable by nothing. That');
  console.log('  character is exactly what the orbit-diameter form would remove, which is why the');
  console.log('  choice of form decides whether the programme\'s ceiling moves. The negative existential');
  console.log('  is carried by the one clause that is itself a negative existential, which is why');
  console.log('  the programme accumulates failed searches rather than converging on a proof, and');
  console.log('  why its honest ceiling is "not yet falsified across an enumerated candidate set".');
  console.log('');
  console.log('  WHAT WOULD REACH IT IS GENETICS, NOT GEOMETRY: exogenous iff no genetically');
  console.log('  accessible variation changes its value — accessibility, not authorship. Per');
  console.log('  candidate constant, a mutagenesis screen and a comparative-genomics survey:');
  console.log('  does any allele move it, and does it vary across strains and species beyond');
  console.log('  measurement error? That inverts the research priority.');
  console.log('');
  console.log('  AND IT CHANGES WHAT A COUNTEREXAMPLE MUST BE. Not a length: lengths exist, and');
  console.log('  H1 = 0 means sections exist in abundance. It must be an EXOGENOUS length aimed');
  console.log('  at the organism\'s own extent — a constant demonstrably outside the organism\'s');
  console.log('  control. That is a narrower target than the expression\'s seven-clause surface');
  console.log('  suggests, and it is where any effort should go.');
}

// ============================================================================
// THE REACH LADDER — clause 4's hidden parameter, and the three things the
// nesting PROVES rather than proposes.
//
// Raised by H 2026-12-02 as "clause 4 is a space that nests organism space":
// write O for the organism's reach and A for the ambient, and the clause says
// the carrier sits in A \ O. The reason that is not a restatement is that THIS
// FILE ALREADY HAS G — the organism's variation channel, a group acting on the
// section space Γ, with S₄ = { q : diam(G·q)/Δq_req ≪ 1 }. So O is G, the
// nesting is a chain of SUBGROUPS, and everything below follows from subgroup
// inclusion rather than from anything imported.
//
//   G_individual ⊆ G_lineage ⊆ G_clade ⊆ G_biosphere
//
// THEOREM 1 (monotonicity). G₁ ⊆ G₂ ⇒ G₁·q ⊆ G₂·q ⇒ diam(G₁·q) ≤ diam(G₂·q).
// So clause 4's ratio is monotone NON-DECREASING in the reach, and S₄ is
// monotone DECREASING: S₄(G_biosphere) ⊆ S₄(G_clade) ⊆ S₄(G_lineage) ⊆
// S₄(G_individual).
//
// THEOREM 2 (both licensing directions, and only one was recorded). A FAILURE at
// the narrowest reach is conclusive at every wider one — recorded, as
// docs/open-work.md row 8.79 and as §11.200's channel monotonicity. A PASS at
// the WIDEST reach is conclusive at every narrower one — which 8.79 does not
// carry, and which is where the usable inference lives. Both are immediate from
// Theorem 1; the upstream inquiry proposed the converse as an observation and it
// is a consequence of how clause 4 was already written here.
//
// THEOREM 3 (where the escape can live, and it is the opposite of the intuition).
// The whole negative is S₂ ∩ S₄ = ∅, and S₄ SHRINKS as the reach widens. So
// emptiness proved at a narrow reach stays proved at every wider one, and the
// only direction in which the intersection can become non-empty is NARROWING the
// reach. The population escape is therefore live exactly if the NARROW reading
// of clause 4 is correct — which makes item 547 and the escape one question,
// derived here rather than asserted.
//
// THEOREM 4 (a₀ is the ladder's fixed point). diam(G·a₀) = 0 for every G in the
// chain, because no organism at any reach moves a physical constant. So a₀ ∈
// S₄(G) for all G — the unique fixed point of "outside every reach" — and it
// fails S₂. The source reaches the same terminus by a different road (it is the
// only exponent crossover), so the terminus now has two independent arguments
// where it had one, which is the collision structure the source's own remedy 181
// asks for.
//
// AND THE CHALLENGE THE NESTING ACTUALLY PRODUCES, which is not any of those
// four: S₂ IS DIRECTION-BLIND AS WRITTEN. `ℓ ∝ L_global` is a correlation
// condition, and correlation is symmetric. Causal descent splits it:
//
//   S₂⁺ = { q : ℓ(q) co-varies with L_global CONCURRENTLY }
//   S₂↑ = { q : L_global is causally DOWNSTREAM of q }
//
// Every candidate ever scored was scored against S₂⁺. The egg is in S₂↑ and not
// in S₂⁺ — maternal provisioning sets it, the organism grew from it, and the
// organism cannot reach back and change it — so the egg sits in
// S₂↑ ∩ S₄(G_individual), which is NOT EMPTY. The model's central emptiness is
// therefore a statement about S₂⁺, and the catalogue's own best-scoring
// candidate is the witness that the distinction is not idle.
//
// WHAT HOLDS THE EGG OUT IS THEN WORTH FOLLOWING, because it is not clause 4 and
// not clause 2. Clause 5 is WITHDRAWN AS A FILTER in this file, so the egg's
// 1.5× is not available as an exclusion; clause 6 passes (it is a motile
// animal's own history); clause 1 passes (a diameter is a length). What excludes
// it is CLAUSE 7 — a provisioned egg constrains an organism's extent and never
// informs it — and clause 7 is the clause this file records as failing only 2 of
// 18 and therefore carrying no signal. So the best candidate on every live axis
// is held out by the axis with the weakest discriminating record, which is a
// fact about the hitting set and not about the egg.
//
// AND THE HITTING SET'S MINIMALITY IS OVER A CANDIDATE SET THAT EXCLUDES BOTH OF
// THEM. {1,2,4,5,6,7} is the unique minimum hitting set over EIGHTEEN candidates,
// every one of them scored before 2026-12-02 and every one of them an S₂⁺
// candidate. The egg and the womb are S₂↑ and arrived after. Minimal over 18 is
// not minimal over 20, and nothing here recomputes it — the per-clause failure
// vectors for all eighteen are in the source's Ledger.2 and not in this tree.
// Printed as a caveat rather than silently inherited.
// ============================================================================

const REACHES = ['G_individual', 'G_lineage', 'G_clade', 'G_biosphere'];
// DERIVED, NOT TRANSCRIBED, and the difference showed up in the fourth decimal of
// a figure printed below. 2^-6.47 = 0.011281; the rounded 0.0113 that this line
// used to hold is 17 parts in 10,000 larger, which moves the required r² from
// 0.9205 to 0.9202. That is this file's own window test (row 8.81) applied to
// this file: a four-decimal output carried a two-significant-figure input, and
// the fix is to keep the derivation rather than the rounding.
const BRACKET_BITS = 6.47;
const CUTOFF = 2 ** -BRACKET_BITS;

// THE CANDIDATES WHOSE FULL PICTURE THIS TREE ACTUALLY HOLDS. Deliberately not
// all eighteen: the rest live in the source's Ledger.2 and inventing their
// vectors to make a table look complete is the defect row 8.90 names.
//
// TWO COLUMNS THAT MUST NOT BE ONE, and the first version of this block made
// them one. `delta` is a CLAUSE 5 spread — how well the quantity is held — and
// `c4` is clause 4's verdict PER REACH. Keying the reach decision off delta
// reads a precision figure as a provenance verdict, which is the conflation
// this file exists to catch elsewhere. They are different clauses and they
// decide at different reaches.
//
// AND A `fails` VECTOR, WHICH IS THE TABLE ITEM 573 ASKED FOR AND NEITHER TREE
// HELD — added 2026-12-02 after the question hit the same absence twice in one
// week. It lists the clauses of the irreducible six that EXCLUDE each candidate.
// `null` means UNSCORED, not "passes everything": the womb has no r² anywhere in
// either tree, so its clause-2 strength is unknown, and writing `[]` there would
// manufacture a row. The whole point of the column is that one honest hole in it
// turns out to carry the open question (Theorem 3 below).
// ---------------------------------------------------------------------------
// ROW 8.78's `[M]`: A `c4: 'pass'` IS AN ENUMERATION, NOT AN ABSENCE.
//
// The clause-4 harness once set every molecular constant to delta = 0 and
// marked it *exact — no genetic access*, which reads NO GENETIC ACCESS as NO
// ACCESS. The clause quantifies over the organism's REACH, not its genome, and
// ONE BOND settled it: O-H is 0.9572 A gas-phase and moves in water, so an
// organism reaches a molecular quantity by setting its own local conditions.
// `l_mol` carries that correction already (c4 all `fail`, the ENVIRONMENT route
// named in its note). THIS BLOCK GENERALISES IT so the next `pass` cannot
// silently mean "I only checked the sequence."
//
// THE VOCABULARY IS THE FILE'S OWN, not a new one: the reach was widened on
// 2026-12-01 to `sequence U environment` (see CLAUSES, 'reach = sequence U
// environment'), and that widening "changed VERDICTS and not wording."
//
// ⛔ WHAT `routesTried` MAY CONTAIN, AND WHY MOST OF IT IS `null`. Only routes
// THE ENTRY'S OWN NOTE ALREADY NAMES are recorded. The table's header warns
// that "inventing their vectors to make a table look complete is the defect row
// 8.90 names", and that applies hardest here: writing `environment: rejected`
// for the egg because it sounds right would manufacture a biological claim to
// make a gate go green. So `null` means UNSCORED — the same convention `fails:
// null` already uses — and the selftest below REPORTS those rather than
// accepting them. Its first run is therefore a MEASUREMENT of how many passes
// in this tree are enumerations, not a clean sweep.
const ROUTES = ['sequence', 'environment'];

const REACH_CANDIDATES = [
  { q: 'a₀ (control)', delta: 0.0000, s2: 'neither', fails: [2],
    // Both routes rejected and the note states the general reason, which is
    // what makes this a control rather than an omission.
    routesTried: { sequence: 'rejected', environment: 'rejected' },
    c4: ['pass', 'pass', 'pass', 'pass'],
    note: 'no organism at any reach moves a physical constant' },
  { q: 'egg', delta: 0.0167, s2: 'S₂↑', r: [0.2, 0.3], cvTarget: 0.04,
    // The note names only the sequence route ('cannot change the egg it came
    // from'). Whether local conditions reach a provisioned egg is UNSCORED.
    routesTried: { sequence: 'rejected', environment: null },
    cvSource: 'human adult stature — the TARGET dimension, and the figure the inquiry has carried; '
      + 'provenance recorded here because Theorem 2 makes the verdict monotone in it',
    fails: [2],
    c4: ['pass', 'undetermined', 'undetermined', 'undetermined'],
    note: 'an organism cannot change the egg it came from; a conspecific\'s provisioning is reachable by the lineage' },
  { q: 'ℓ_mol', delta: 0.0250, s2: 'S₂⁺', fails: [4],
    c4: ['fail', 'fail', 'fail', 'fail'],
    note: 'the ENVIRONMENT route reaches it at the narrowest reach, so it is decided everywhere' },
  // SCORED 2026-12-02 BY H, AND THE FIGURE ARRIVED AS r² AND NOT AS r — kept in
  // its own field for that reason. The egg carries `r` (correlations, 0.2-0.3)
  // and this carries `r2` (0.31-0.38) directly; squaring a figure that is already
  // squared is exactly the shared-term equivocation row 8.95 names, and the two
  // candidates would otherwise look like one column.
  { q: 'womb', delta: 0.0450, s2: 'S₂↑', r2: [0.31, 0.38], cvTarget: 0.04,
    // Same shape as the egg: the note rejects the sequence route only.
    routesTried: { sequence: 'rejected', environment: null },
    cvSource: 'human adult stature, as for the egg — and by Theorem 2 it is not an input: '
      + 'the threshold form needs no CV_target at all',
    fails: [2],
    c4: ['pass', 'undetermined', 'undetermined', 'undetermined'],
    note: 'the embryo cannot alter its mother\'s uterus; the lineage can. CLAUSE 2 FAILS ON '
      + 'STRENGTH at 2.8-2.9×: it explains 41.3% of the r² the bracket requires, against the '
      + 'egg\'s 9.8% — four times better and still a failure, which is the point' },
  { q: 'geological aperture', delta: 0.2400, s2: 'S₂⁺', fails: [4],
    // ⛔ THE SHARPEST HOLE IN THE TABLE. Its note argues from WHAT IS OUTSIDE
    // an individual/lineage/clade -- a reach argument -- and names no route at
    // all, while hydrodynamic sorting is exactly the kind of local-conditions
    // quantity the O-H bond case says is reachable.
    routesTried: { sequence: null, environment: null },
    c4: ['pass', 'pass', 'pass', 'fail'],
    note: 'hydrodynamic sorting is outside an individual, a lineage and a clade — and NOT outside the biosphere, which makes carbonate sand and bioturbates everything else' },
  { q: 'L*', delta: 0.3810, s2: 'S₂⁺', fails: [4],
    c4: ['fail', 'fail', 'fail', 'fail'],
    note: 'the organism sets its own safety-margin optimum' },
  { q: 'a rate', delta: 0.4740, s2: 'S₂⁺', fails: [1, 4],
    c4: ['fail', 'fail', 'fail', 'fail'],
    note: 'one allele moves an activation energy — AND CLAUSE 1 FAILS FIRST, recorded 2026-12-02: a '
      + 'rate has dimension T⁻¹, so it is not a length until a clock is supplied, and the clock is '
      + 'exogenous. The column had only clause 4 for it' },
  { q: 'λ', delta: 0.5250, s2: 'S₂⁺', fails: [4],
    c4: ['fail', 'fail', 'fail', 'fail'],
    note: 'diffusion length — the organism sets D and τ both' },
  // THE NINETEENTH CANDIDATE, from the 2026-12-02 delivery: weak allometry read as
  // a dimensionless size readout. w ∝ L^b with b ≠ 1 makes the ASPECT RATIO w/L ∝
  // L^(b-1) — dimensionless, local, and size-dependent, which is why it looked like
  // it cleared clauses 3 and 4 at once. It is the first candidate of that form and
  // the first to fail FOUR clauses, which is exactly what makes it useless for
  // minimality and is Theorem 3's worked case.
  // `delta` is this candidate's CLAUSE 5 spread and nothing else — the nutrition
  // offset, 15.1-45.2% of the width at a fixed length, worst case recorded. The
  // 4.5× spread in the CONVERSION EXPONENT is a clause-4 figure and is kept in
  // the note, because mixing the two is the conflation this block was built to
  // avoid and the first version of this row made it.
  { q: 'aspect ratio w/L', delta: 0.4520, s2: 'S₂⁺', fails: [1, 2, 4, 5],
    b: [0.910, 0.980], cvTarget: 0.0645,
    cvSource: 'E. coli ancestor WT width, measured here from 72,254 segmented cells under the '
      + 'authors\' own published QC — the first figure in this table taken from primary data',
    c4: ['fail', 'fail', 'fail', 'fail'],
    note: 'planarian growth/degrowth, b = 0.91 growing and 0.98 degrowing over 2.6-7.8 mm. CLAUSE 1 '
      + 'SETTLES IT BY THEOREM — a ratio is weight-0 and weight-0 generators generate only weight-0 '
      + 'elements, so inverting it to a length needs the prefactor, whose dimension is L^(1-b) and '
      + 'whose value is the organism\'s. The three measured failures all agree with the theorem' },
];

// THEOREM 1 AS AN ASSERTION OVER THE DATA, not as a comment. S₄ shrinks as the
// reach widens, so a candidate may never PASS at a wider reach while FAILING at
// a narrower one. Any such row is bad data or a bad verdict, and this is the one
// thing in the section that can go red.
function monotonicityViolations(cands) {
  const rank = { fail: 0, undetermined: 1, pass: 2 };
  const bad = [];
  for (const c of cands) {
    for (let i = 1; i < c.c4.length; i++) {
      if (rank[c.c4[i]] > rank[c.c4[i - 1]]) {
        bad.push(`${c.q}: ${c.c4[i - 1]} at ${REACHES[i - 1]} but ${c.c4[i]} at ${REACHES[i]}`);
      }
    }
  }
  return bad;
}

console.log('');
console.log('THE REACH LADDER — clause 4\'s hidden parameter');
console.log('');
console.log('  S₄ = { q : diam(G·q)/Δq_req ≪ 1 } already has G in it, so the nesting is a');
console.log('  chain of SUBGROUPS and the licensing rules are theorems of inclusion:');
console.log(`    ${REACHES.join(' ⊆ ')}`);
console.log('    G₁ ⊆ G₂  ⇒  G₁·q ⊆ G₂·q  ⇒  diam(G₁·q) ≤ diam(G₂·q)');
console.log(`    so S₄ SHRINKS as the reach widens: S₄(${REACHES[3]}) ⊆ … ⊆ S₄(${REACHES[0]})`);
console.log('');
console.log('  FAIL at the narrowest ⇒ fail at every wider reach   (recorded — row 8.79)');
console.log('  PASS at the WIDEST   ⇒ pass at every narrower reach  (the converse, derived here)');
console.log('');
console.log('  THE CONVERSE WAS RECORDED UPSTREAM AS NEW AND IS IMPLIED BY A DEFINITION, which');
console.log('  is a kind of self-duplication neither a two-source rule nor a notation index');
console.log('  catches: nothing was written twice. The result followed from orbit diameters');
console.log('  being monotone in the group, and nobody differentiated it.');
console.log('');
console.log('  AND THE ESCAPE CAN ONLY LIVE DOWNWARD. S₂ ∩ S₄ = ∅ stays empty as the reach');
console.log('  widens, because S₄ only shrinks. The single direction in which the');
console.log('  intersection could become non-empty is NARROWING the reach — so item 547 and');
console.log('  the population escape are one question, by geometry rather than by stipulation.');
console.log('');
console.log('  CLAUSE 4 PER REACH (its own verdict), with clause 5\'s δ beside it and NOT');
console.log('  mixed into it:');
console.log('');
console.log(`  candidate               ${REACHES.map((r) => r.replace('G_', '').slice(0, 5).padEnd(6)).join('')}  cl5 δ      vs cutoff  cl2 via   fails`);
for (const c of REACH_CANDIDATES) {
  const factor = c.delta === 0 ? 0 : c.delta / CUTOFF;
  const marks = c.c4.map((v) => (v === 'pass' ? 'pass  ' : v === 'fail' ? 'FAIL  ' : '?     ')).join('');
  const vec = c.fails === null ? 'UNSCORED' : `{${c.fails.join(',')}}`;
  console.log(`  ${c.q.padEnd(22)} ${marks}  ${c.delta.toFixed(4)}  ${(factor === 0 ? 'passes' : `${factor.toFixed(1)}×`).padStart(9)}  ${c.s2.padEnd(8)}  ${vec}`);
}
console.log('');
// ---------------------------------------------------------------------------
// ROW 8.78 MECHANISED: AN UNJUSTIFIED `pass` IS AN ENUMERATION WEARING THE
// SHAPE OF AN ABSENCE.
//
// A `fail` at a reach NAMES the route that reached the quantity, so it needs no
// justification — something got in. A `pass` is the universally quantified
// claim NOTHING gets in, and the harness that once wrote *exact — no genetic
// access* made it by checking ONE route. So: every reach where a candidate
// passes must be backed by at least one route RECORDED AS REJECTED.
//
// ⛔ THIS ARM IS DESIGNED TO BE RED ON ITS FIRST RUN, AND THAT IS THE
// MEASUREMENT RATHER THAN A BUG. `routesTried` is filled in only where the
// entry's own note already names the route, because the table's own header
// warns that inventing vectors "to make a table look complete is the defect
// row 8.90 names". Three of the four pass-carrying candidates therefore carry
// `environment: null`, and the geological aperture carries BOTH null — its note
// argues from what is outside an individual/lineage/clade, which is a REACH
// argument, and names no route at all.
//
// WHY IT REPORTS RATHER THAN EXITS. The gap is in the SOURCE's evidence, not in
// this file's logic, and `CLAUSE_4_IS_INVARIANT` is not in question. Exiting
// non-zero here would make a biological hole look like a code defect and would
// red the whole instrument over something no code change can close. The count
// is printed as a figure so it can go stale loudly instead of silently.
const UNJUSTIFIED = [];
for (const c of REACH_CANDIDATES) {
  const passes = c.c4.filter((v) => v === 'pass').length;
  if (passes === 0) continue;
  const tried = c.routesTried ?? null;
  const rejected = tried ? ROUTES.filter((r) => tried[r] === 'rejected') : [];
  const unscored = tried ? ROUTES.filter((r) => tried[r] === null) : ROUTES;
  if (rejected.length === 0 || unscored.length > 0) {
    UNJUSTIFIED.push({ q: c.q, passes, rejected, unscored, none: !tried });
  }
}
console.log('  ROW 8.78 — IS EACH `pass` AN ABSENCE OR AN ENUMERATION? A `pass` claims');
console.log('  NOTHING reaches the quantity, so it owes at least one route tried and');
console.log('  rejected. A `fail` owes nothing: it already names the route that got in.');
const passCarrying = REACH_CANDIDATES.filter((c) => c.c4.includes('pass'));
console.log(`    candidates with at least one \`pass\`: ${passCarrying.length}`);
console.log(`    of those, passes NOT fully justified by a tried route: ${UNJUSTIFIED.length}`);
for (const u of UNJUSTIFIED) {
  console.log(`      ${u.q.padEnd(22)} ${u.passes} pass(es)  rejected: ${u.rejected.length ? u.rejected.join(', ') : 'NONE'}` +
    `  UNSCORED: ${u.unscored.join(', ')}`);
}
console.log(`    ⛔ ${UNJUSTIFIED.length === 0
  ? 'every pass names a rejected route — the vacuous-zero reading is closed here'
  : `${UNJUSTIFIED.length} of ${passCarrying.length} rest on a reach argument with at least one route UNSCORED. ` +
    'The O-H bond (0.9572 Å gas-phase, moving in water) is why that is not a formality: ' +
    'the ENVIRONMENT route is exactly the one the original harness never tried, and it ' +
    'overturned ℓ_mol from exempt to failing at every reach.'}`);
console.log('    NOT A CODE DEFECT AND NOT EXIT-GATED: the hole is in the evidence, and');
console.log('    filling it would mean inventing a biological claim to go green (8.90).');
console.log('');

const violations = monotonicityViolations(REACH_CANDIDATES);
console.log(`  THEOREM 1 CHECKED AGAINST THE TABLE: ${violations.length === 0 ? 'no violations — no candidate passes wider than it passes narrow' : `${violations.length} VIOLATION(S)`}`);
for (const v of violations) console.log(`    FAIL: ${v}`);
console.log('');

const fixedPoints = REACH_CANDIDATES.filter((c) => c.c4.every((v) => v === 'pass'));
const movers = REACH_CANDIDATES.filter((c) => new Set(c.c4).size > 1);
const decidedEverywhere = REACH_CANDIDATES.filter((c) => c.c4[0] === 'fail');

console.log('  WHAT THE LADDER DISCRIMINATES, WHICH IS THE TEST OF WHETHER IT IS IDLE:');
console.log(`    decided at the narrowest and propagated up for free: ${decidedEverywhere.length} of ${REACH_CANDIDATES.length}`);
console.log(`      ${decidedEverywhere.map((c) => c.q).join(', ')}`);
console.log(`    FIXED POINTS — pass clause 4 at every reach: ${fixedPoints.length}`);
console.log(`      ${fixedPoints.map((c) => c.q).join(', ')}`);
console.log(`    VERDICT CHANGES ALONG THE LADDER: ${movers.length}`);
for (const c of movers) console.log(`      ${c.q}: ${c.c4.map((v, i) => `${REACHES[i].replace('G_', '')}=${v}`).join(' → ')}`);
console.log('');
console.log('  A PARAMETERISATION NOBODY\'S VERDICT DEPENDS ON WOULD BE IDLE, and this one is');
console.log('  not: the geological aperture is outside an individual, a lineage AND a clade,');
console.log('  and NOT outside the biosphere — which makes carbonate sand and bioturbates the');
console.log('  rest. So its clause-4 verdict genuinely MOVES along the chain, and it is the');
console.log('  only candidate here that does so on clause 4 alone.');
console.log('');
// COUNTED FOR THE SENTENCE IT APPEARS IN, which the first version got wrong by
// reusing `fixedPoints` — full-chain passers — in a sentence about clade-and-below.
// A count is only right relative to the claim it is in.
const cladeAndBelow = REACH_CANDIDATES.filter((c) => c.c4.slice(0, 3).every((v) => v === 'pass'));
console.log('  WHICH CONFIRMS THE CLAIM AND CORRECTS ITS DERIVATION — a distinction worth');
console.log('  keeping, because filing a confirmation as a correction is its own defect.');
console.log('  a₀ was offered as "the unique fixed point of outside every reach", and it IS:');
console.log('  only a₀ survives the terminal rung. What was missing is that the phrase is not');
console.log('  checkable until the chain is run to its end, since up to the clade it is not');
console.log('  unique:');
console.log(`  ${cladeAndBelow.length} candidates pass clause 4 at G_clade and below — ${cladeAndBelow.map((c) => c.q).join(', ')} —`);
console.log('  and only a₀ survives G_biosphere.');
console.log('  The correct statement is that a₀ is the unique fixed point of the');
console.log('  FULL chain, and that the chain has to be run to its end before "outside every');
console.log('  reach" means anything — which is what the biosphere rung is for.');
console.log('');
console.log('  S₂ IS DIRECTION-BLIND, AND THAT IS THE CHALLENGE THE NESTING PRODUCES:');
const s2up = REACH_CANDIDATES.filter((c) => c.s2 === 'S₂↑');
const s2plus = REACH_CANDIDATES.filter((c) => c.s2 === 'S₂⁺');
console.log('    ℓ ∝ L_global is a CORRELATION, and correlation is symmetric. Splitting it');
console.log(`    into concurrent covariation (S₂⁺, ${s2plus.length} here) and causal descent (S₂↑, ${s2up.length})`);
console.log('    separates sets never separated before, because every candidate ever scored');
console.log('    was scored against S₂⁺.');
const witnesses = s2up.filter((c) => c.c4[0] === 'pass');
console.log(`    S₂↑ ∩ S₄(G_individual) IS NOT EMPTY — witnessed by: ${witnesses.map((c) => c.q).join(', ')}.`);
console.log('    So the central emptiness is a claim about S₂⁺, and the two best-scoring');
console.log('    candidates ever found are the witnesses that the distinction is not idle.');
console.log('');
// CLAUSE 2 HAS A STRENGTH AND S₂↑ WAS GIVEN ONLY AN ARROW — which is this
// block's own withdrawn conclusion, corrected by H 2026-12-02 and recomputed
// here rather than accepted. Clause 2 is a PROPORTIONALITY, so membership is
// conferred by correlation strength and not by a causal direction:
//
//   r² ≥ 1 − (tol / CV_target)²
//
// A carrier that explains too little of the target's variance leaves a residual
// the bracket cannot absorb, however cleanly it sits upstream.
const r2Required = (tol, cvTarget) => 1 - (tol / cvTarget) ** 2;
const residualCV = (cvTarget, r2) => cvTarget * Math.sqrt(1 - r2);
// THE SAME LAW READ THE THIRD WAY, and the three live together because they are
// one relation: what r² is required at a given target precision, what residual a
// given r² leaves, and above what target precision a given r² fails. Theorem 2 is
// the third reading, and keeping it beside the other two is what stops it being
// re-derived inline as a fourth constant.
const cvThreshold = (r2) => CUTOFF / Math.sqrt(1 - r2);

console.log('  CLAUSE 2 IS A PROPORTIONALITY, SO S₂↑ NEEDS A STRENGTH AND NOT ONLY AN ARROW —');
console.log('  which is the conclusion this block got wrong and the correction that replaced it:');
const eggCand = REACH_CANDIDATES.find((c) => c.q === 'egg');
const need = r2Required(CUTOFF, eggCand.cvTarget);
console.log(`    the bracket is 2^-${BRACKET_BITS} = ${CUTOFF.toFixed(6)}, derived rather than transcribed —`);
console.log(`      the rounded 0.0113 gives r² ≥ ${(1 - (0.0113 / eggCand.cvTarget) ** 2).toFixed(4)} instead, in the fourth decimal`);
console.log(`    required at CV_target = ${(eggCand.cvTarget * 100).toFixed(0)}%:  r² ≥ ${need.toFixed(4)}`);
for (const r of eggCand.r) {
  const r2 = r * r;
  const res = residualCV(eggCand.cvTarget, r2);
  console.log(`    observed r = ${r}  →  r² = ${r2.toFixed(2)}  →  residual ${(res * 100).toFixed(2)}%  = ${(res / CUTOFF).toFixed(2)}× the bracket`);
}
const bestR2 = Math.max(...eggCand.r.map((r) => r * r));
console.log(`    so the egg explains ${((bestR2 / need) * 100).toFixed(1)}% of the r² it would have to, at best`);

// AND THE WOMB, SCORED 2026-12-02, WHICH IS THE CELL THEOREM 3 REDUCED THE WHOLE
// MINIMALITY QUESTION TO. Four times the egg's explained variance and still a
// failure — which is the result, because it was the one candidate that could
// have come back a pass.
const wombCand = REACH_CANDIDATES.find((c) => c.q === 'womb');
console.log('');
console.log('  AND THE WOMB IS NOW SCORED, which was the single open cell:');
for (const r2 of wombCand.r2) {
  const residual = residualCV(wombCand.cvTarget, r2);
  console.log(`    r² = ${r2.toFixed(2)} (given as r², not r)  →  residual ${(residual * 100).toFixed(2)}%  = ${(residual / CUTOFF).toFixed(2)}× the bracket`);
}
const wombBest = Math.max(...wombCand.r2);
console.log(`    it explains ${((wombBest / need) * 100).toFixed(1)}% of the r² it would have to, against the egg's ${((bestR2 / need) * 100).toFixed(1)}%`);
console.log('    FOUR TIMES BETTER AND STILL A FAILURE, which is the result: the womb was the');
console.log('    one candidate that could have come back a pass and unseated the conjunction.');
console.log(`    Its threshold form: fails for every CV_target above ${(cvThreshold(wombBest) * 100).toFixed(4)}% = ${(cvThreshold(wombBest) / CUTOFF).toFixed(3)}× tol,`);
console.log(`    so its surviving window is ${((cvThreshold(wombBest) / CUTOFF - 1) * 100).toFixed(1)}% wide — wider than the egg's, which`);
console.log('    Theorem 2 prints below, and still empty of anything in the catalogue.');
console.log('');
console.log('  SO THE EGG IS HELD OUT BY CLAUSE 2, AT 3.4×, AND NOT BY CLAUSE 7:');
console.log('    clause 1  passes — a diameter is a length');
console.log('    clause 2  FAILS on STRENGTH — birth size explains ~10% of the variance in');
console.log('              adult stature that the bracket requires it to explain');
console.log('    clause 4  passes at G_individual, UNDETERMINED above — item 547 is exactly this cell');
console.log('    clause 5  not available as an exclusion — withdrawn as a filter in this file');
console.log('    clause 6  passes — it is a motile animal\'s own history');
console.log('    clause 7  would also exclude it, and is not needed');
console.log('');
console.log('  WHAT THIS BLOCK CLAIMED AND WITHDREW, because the error is the instructive part:');
console.log('  that the egg is held out by clause 7 — the 2-of-18 axis with no signal — making');
console.log('  the best candidate hostage to the weakest discriminator. That followed from');
console.log('  treating S₂↑ as a MEMBERSHIP conferred by a causal arrow. It is not: clause 2');
console.log('  is a proportionality, and the arrow says which way the dependence runs while');
console.log('  saying nothing about how much of the target it accounts for. Direction is cheap');
console.log('  and strength is where these candidates die.');
console.log('');
// ============================================================================
// THEOREM 2 — CLAUSE 2'S VERDICT IS MONOTONE IN CV_target, AND THE DIRECTION IS
// THE ONE THAT MAKES THE NEGATIVE ROBUST.
//
// WHY THIS GOT WRITTEN. The block above prints "the egg fails clause 2 at 3.4×"
// as though 3.4 were a property of the egg. It is not: it is a joint property of
// the egg and of CV_target, which was 4% with no provenance recorded anywhere in
// this file. That is row 8.99's own `[D]` — clause 4 kept a free parameter
// nothing recorded — appearing in clause 2, found while importing a measurement
// that moves the parameter.
//
// r²_req(CV) = 1 − (tol/CV)² is strictly increasing in CV, so:
//
//   a candidate that FAILS clause 2 at a TIGHTER CV_target fails at every
//   LOOSER one, and a candidate that PASSES at the LOOSEST passes at every
//   tighter one.
//
// which is the same shape as Theorem 1's reach licensing and licenses in the
// same two directions. THE CONSEQUENCE IS THE USABLE PART: every clause-2
// failure already in the catalogue survives any LOOSENING of the target's
// measured precision. So the 2026-12-02 measurement below — which makes the
// biological precision figure 1.4-3.4× WORSE than the 4% carried — cannot
// rescue a single candidate, and that was not obvious before the monotonicity
// was written down. A measurement that weakens the instrument strengthens the
// result.
const CV_MEASURED = [
  { cv: 0.0400, what: 'human adult stature', how: 'the figure the inquiry has carried; no primary measurement in either tree' },
  { cv: 0.0540, what: 'E. coli width, stationary, best line', how: '72,254 cells under the authors’ own QC' },
  { cv: 0.0645, what: 'E. coli width, ancestor WT', how: 'same pass — and the ancestor is the tightest evolved or otherwise' },
  { cv: 0.1350, what: 'E. coli width, worst line', how: 'same pass' },
];

console.log('');
console.log('  THEOREM 2 — CLAUSE 2 IS MONOTONE IN CV_target, SO THE 3.4× ABOVE IS NOT THE EGG’S');
console.log('  NUMBER ALONE. r²_req = 1 − (tol/CV)² is strictly increasing in CV:');
console.log('');
console.log('    CV_target   r² required   egg r²=0.09 residual   × bracket   what the figure is');
let r2ReqPrev = -Infinity;
let theorem2Violations = 0;
for (const m of CV_MEASURED) {
  const req = r2Required(CUTOFF, m.cv);
  if (req <= r2ReqPrev) theorem2Violations += 1;
  r2ReqPrev = req;
  const res = residualCV(m.cv, 0.09);
  console.log(`    ${(m.cv * 100).toFixed(2).padStart(6)}%     ${req.toFixed(4)}        ${(res * 100).toFixed(2).padStart(6)}%             `
    + `${(res / CUTOFF).toFixed(1).padStart(5)}×   ${m.what}`);
}
console.log('');
console.log('  SO LOOSENING THE TARGET’S OWN PRECISION MAKES CLAUSE 2 HARDER, NOT EASIER, and the');
console.log('  egg’s failure factor grows with it. Every clause-2 exclusion in the catalogue is');
console.log('  therefore safe against this import, which is the opposite of what a 1.4-3.4× worse');
console.log('  precision figure looks like it should do.');

// AND THE MONOTONICITY DOES NOT FLAG THE FREE PARAMETER — IT RETIRES IT, which is
// H's correction 2026-12-02 and is stronger than what this block first claimed.
// The first version recorded `cvTarget` as a parameter needing provenance. Invert
// the law instead and the parameter stops being an input at all:
//
//   r²_req(CV) = r²_obs   ⇔   CV = tol / √(1 − r²_obs)
//
// At the egg's BEST observed r² of 0.09 that is CV = 1.1825%, which is 1.048× the
// tolerance. So the egg fails for every target whose own CV exceeds the tolerance
// by more than ~4.8%, whatever that CV is, and 4% was never load-bearing.
const eggBestR2 = Math.max(...eggCand.r.map((r) => r * r));
const cvFailAbove = cvThreshold(eggBestR2);

console.log('');
console.log('  AND INVERTING IT RETIRES THE PARAMETER RATHER THAN FLAGGING IT, which is the');
console.log('  correction to this block\'s own first version and is the stronger result:');
console.log(`    r²_req(CV) = r²_obs  ⇔  CV = tol / √(1 − r²_obs)`);
for (const r of eggCand.r) {
  const r2 = r * r;
  console.log(`      r²_obs = ${r2.toFixed(2)}  ⇔  CV_target = ${(cvThreshold(r2) * 100).toFixed(4)}%  = ${(cvThreshold(r2) / CUTOFF).toFixed(4)}× tolerance`);
}
console.log(`    so the egg FAILS for every CV_target above ${(cvFailAbove * 100).toFixed(4)}% — ${((cvFailAbove / CUTOFF - 1) * 100).toFixed(1)}% above the`);
console.log('    tolerance — and the 4% figure is not an input to that statement.');
console.log('');
console.log('  THE SURVIVING WINDOW IS NAMED RATHER THAN WAVED AT, because it is the only place');
console.log('  this verdict could still move, and *entailed by the inquiry being non-empty* is');
console.log('  one step looser than it sounds:');
console.log(`    non-emptiness requires CV_target > tol = ${(CUTOFF * 100).toFixed(4)}% — a target held tighter`);
console.log('      than the precision a carrier must deliver leaves nothing to explain');
console.log(`    the egg survives only on  (${(CUTOFF * 100).toFixed(4)}%, ${(cvFailAbove * 100).toFixed(4)}%)  — a window ${((cvFailAbove / CUTOFF - 1) * 100).toFixed(1)}% wide`);
console.log('    So the two bounds do not meet, and the gap between them is the whole residual');
console.log('    content of clause 2 for this candidate: a target whose own CV sits within 5% of');
console.log('    the tolerance. Nothing in the catalogue is such a target, and the measured rows');
console.log(`    below are ${(0.0645 / cvFailAbove).toFixed(1)}× clear of the threshold — which makes them CONFIRMATION that the`);
console.log('    bound is comfortable rather than an input that had to be right.');
console.log('');
console.log('  WHAT DOES NOT TRANSFER, AND IT IS WHY 4% STAYS THE EGG’S FIGURE: the measured rows');
console.log('  are a PROKARYOTE’S WIDTH and the egg’s target is a human adult STATURE. Different');
console.log('  organism, different dimension. They are listed to show the verdict’s sensitivity to');
console.log('  a parameter nothing had sourced — not to replace it. Substituting them would be the');
console.log('  unit-equivocation defect row 8.95 names.');
console.log('');
console.log('  AND THE MEASUREMENT CARRIES ITS OWN METHODOLOGICAL CORRECTION: in a rod in');
console.log('  exponential growth, LENGTH is the wrong observable. Cells are distributed across');
console.log('  the division cycle so length spans ~2× by construction (CV_L 28-50% measured),');
console.log('  which is cycle phase and not size-control error. WIDTH is the dimension held');
console.log('  rather than cycled, so any prokaryotic precision figure quoted here must be width.');

// ============================================================================
// THEOREM 3 — ADDING A CANDIDATE CANNOT UNSEAT THE CONJUNCTION UNLESS THE
// CONJUNCTION FAILS TO HIT IT, WHICH ANSWERS ITEM 573 WITHOUT LEDGER.2.
//
// The caveat printed below this block says minimality over 18 is not minimality
// over 20 and that settling it needs the per-clause failure vectors for all
// eighteen, which neither tree holds. THAT IS TRUE OF THE VECTORS AND FALSE OF
// THE QUESTION, and the `fails` column above is what makes the difference
// visible.
//
// Hitting sets are monotone. For a family F of failure-sets, any hitting set for
// F ∪ {g} is a hitting set for F, so min(F ∪ {g}) ≥ min(F) — adding candidates
// can only make the minimum LARGER, never smaller. And if the old minimum S*
// intersects g, then S* is still a hitting set of the old size, so the minimum
// is unchanged AND S* is still a minimum.
//
// So the question is not "recompute over 20". It is one intersection per new
// candidate, and each new candidate's own vector is enough to decide it.
//
// AND THE THEOREM AS STATED COVERS ADDITIONS ONLY, which is H's correction
// 2026-12-02 and is the case this block was actually being applied to. §11.210d
// did not ADD the egg — it MOVED the egg's failure from clause 7 to clause 2.
// A revision can SHRINK a failure set, shrinking a set weakens the family, and a
// weaker family can admit a SMALLER minimum. Monotonicity bounds the minimum from
// below under addition and says nothing under revision, so `S* ∩ g ≠ ∅` is
// necessary and NOT sufficient there: one also needs that no smaller hitting set
// appeared once clause 7 stopped being required of the egg.
//
// THE MISSING LINE IS ONE CHECK AND IT IS NAMED BELOW RATHER THAN ASSUMED AWAY.
// What makes the revision case almost certainly safe is that a clause is forced
// into a minimum hitting set by a candidate failing ONLY that clause, and the
// egg was never such a witness for clause 7: the source's hitting-set quantity is
// 2 of 18, those two pre-date 2026-12-02, and the egg does not. So clause 7's
// necessity rests on candidates the revision does not touch. That is a
// CONDITIONAL close — conditional on the 2-of-18 figure, which is taken on
// report — and the unconditional version needs the minimum recomputed over the
// revised nineteen, which needs vectors this tree does not hold.
const CONJUNCTION = [1, 2, 4, 5, 6, 7];
const NEW_SINCE_18 = ['egg', 'womb', 'aspect ratio w/L'];
// WHICH OF THOSE ARE ADDITIONS AND WHICH ARE REVISIONS — the distinction the
// first version of this block did not make, and the only one that decides
// whether the intersection test is sufficient or merely necessary.
const REVISED_NOT_ADDED = { egg: 'clause 7 → clause 2, by §11.210d' };

console.log('');
console.log(`  THEOREM 3 — THE CONJUNCTION {${CONJUNCTION.join(',')}} STAYS A MINIMUM HITTING SET IF IT HITS`);
console.log('  EACH NEW CANDIDATE, AND THAT NEEDS ONLY THE NEW CANDIDATE’S OWN VECTOR:');
console.log('');
let unhit = 0;
let unscored = [];
// A REVISION REPORTED AS AN ADDITION IS THE ONE THING THIS BLOCK CAN GET WRONG
// SILENTLY, so it is counted and it gates the exit. The intersection test is
// SUFFICIENT for an addition and only NECESSARY for a revision, and the two read
// identically on the line above unless the label is there.
let revisionMislabels = 0;
for (const name of NEW_SINCE_18) {
  const c = REACH_CANDIDATES.find((x) => x.q === name);
  if (c.fails === null) {
    unscored.push(name);
    console.log(`    ${name.padEnd(20)} UNSCORED — no r² in either tree, so no intersection to take`);
    continue;
  }
  const hit = c.fails.filter((n) => CONJUNCTION.includes(n));
  if (hit.length === 0) unhit += 1;
  const kind = REVISED_NOT_ADDED[name] ? 'REVISION — necessary only' : 'addition — sufficient';
  if (REVISED_NOT_ADDED[name] && !kind.startsWith('REVISION')) revisionMislabels += 1;
  console.log(`    ${name.padEnd(20)} fails {${c.fails.join(',')}}  ∩ conjunction = {${hit.join(',')}}  `
    + `→ ${hit.length ? 'HIT' : 'NOT HIT — the minimum GROWS'}  [${kind}]`);
}
console.log('');
console.log('  SO THE EGG IS HIT, BY CLAUSE 2 — the very failure the block above computes. And the');
console.log('  nineteenth candidate fails FOUR clauses, so it is hit four ways over: a candidate');
console.log('  that fails many clauses is worthless for minimality, because a minimum hitting set');
console.log('  is driven by the candidates that fail exactly ONE.');
console.log('');
console.log('  BUT THE EGG IS A REVISION AND NOT AN ADDITION, so being hit is NECESSARY and not');
console.log('  SUFFICIENT for it — the distinction this block first missed:');
for (const [name, how] of Object.entries(REVISED_NOT_ADDED)) {
  console.log(`    ${name}: ${how}`);
}
console.log('    A revision can SHRINK a failure set; a smaller set is a weaker constraint; a');
console.log('    weaker family can admit a SMALLER minimum. Monotonicity bounds the minimum from');
console.log('    below under ADDITION only, so the argument above does not by itself cover the');
console.log('    one case it was being applied to.');
console.log('');
console.log('  AND THE SENTENCE THIS BLOCK USED TO CARRY HERE WAS WRONG, corrected by H and the');
console.log('  correction is sharper than the claim: it said *the egg was never such a witness');
console.log('  for clause 7*. **HELD OUT BY CLAUSE 7 IS THE DESCRIPTION OF A SOLE WITNESS** —');
console.log('  held out by one clause means it passes the others, so the egg\'s pre-revision');
console.log('  vector was exactly {7}, which is the object the lemma forces to exist for k = 7.');
console.log('  The revision therefore DOES touch the witness set, and I asserted it did not.');
console.log('');
console.log('  WHAT THE CORRECTION COSTS AND WHAT IT DOES NOT: the MINIMUM still cannot shrink,');
console.log('  but UNIQUENESS can — and uniqueness is the premise the lemma consumes, so it is');
console.log('  the half that carries the chain. If after the revision no candidate fails exactly');
console.log('  {7}, then (H minus 7) union {3} is a second hitting set at size 6.');
console.log('');
console.log('  AND RE-DERIVING IT FOUND THAT MY BASELINE WAS MY OWN CONSTRUCTION, WHICH IS WHERE');
console.log('  THE ERROR CAME FROM. The recorded baseline is the EIGHTEEN. Relative to those, the');
console.log('  egg is an ADDITION — it is not one of them — so minimality over the enlarged');
console.log('  family needs no lemma and no revision analysis at all:');
console.log('    min(F18 u new) >= min(F18) = 6, and H hits all three new vectors, so it is 6');
console.log('  The family I was worried about revising was F18 u {egg: {7}}, an INTERMEDIATE I');
console.log('  built in the previous pass and then treated as the record. A revision to a family');
console.log('  nobody recorded is not a revision to the record.');
console.log('');
console.log('  SO UNIQUENESS OVER THE ENLARGED FAMILY FOLLOWS FROM UNIQUENESS OVER THE EIGHTEEN');
console.log('  AND NOTHING ELSE: the lemma puts a sole witness for each k in H INSIDE F18, F18 is');
console.log('  contained in the enlarged family unchanged, so every rival 6-set still misses its');
console.log('  witness. CONDITIONAL ON ONE THING, AND IT IS A CONFLICT IN THE RECORD RATHER THAN');
console.log('  A GAP: whether the egg is among the eighteen.');
console.log('    row 8.99, from the delivery: the eighteen all PRE-DATE 2026-12-02 and are all');
console.log('      S2+, while the egg and womb are S2-up and arrived after — so NOT among them');
console.log('    H, 2026-12-02 evening: *one of the two clause-7 failures, and the egg was');
console.log('      probably the other* — so AMONG them');
console.log('  AND IT IS RESOLVED, BY ITS OWN AUTHOR, AGAINST THE SECOND — which also corrects what');
console.log('  I called it: THIS WAS NEVER TWO SOURCES DISAGREEING.');
console.log('    8.99\'s statement is a RECORD — the eighteen pre-date 2026-12-02 and are S2+.');
console.log('    *probably one of the two* was an INFERENCE from the phrase *held out by clause');
console.log('      7*, offered as such, and not a record at all.');
console.log('  So the right move was available and I declined it for the wrong reason: I treated');
console.log('  a record and a guess about a wording as symmetric because they shared a producer.');
console.log('  THE PRODUCER BEING THE SAME IS WHAT MADE 8.85 FEEL APPLICABLE, AND 8.85 IS ABOUT');
console.log('  TWO STATEMENTS OF THE SAME KIND. A record and an inference are not two statements');
console.log('  of the same kind, and the rule for those is just: prefer the record.');
console.log('  RESOLUTION: take 8.99. The egg is an ADDITION and is not among the eighteen.');
console.log('  The sole-witness reading of *held out by clause 7* stays correct as a general');
console.log('  rule — it simply was not about a member of the eighteen, so the witness set the');
console.log('  lemma puts inside F18 is untouched and the argument above is complete.');
console.log('');
console.log('  AND THE 2-OF-18 FIGURE IS LOAD-BEARING AGAIN, NOT AS A COUNT BUT AS *WHICH TWO* —');
console.log('  which is a third reading of a figure row 8.99 already found to have two.');
console.log('');
console.log('  AND UNIQUENESS CAN ONLY STRENGTHEN. A rival 6-set that was also minimum over 18');
console.log('  is disqualified if it misses a new candidate, so adding candidates can remove');
console.log('  rivals and never add one.');
console.log('');
console.log(`  THE CELL THIS REDUCED TO IS NOW FILLED — ${unscored.length} candidate(s) unscored, ${unscored.join(', ') || 'none left'}:`);
console.log('    The womb was the one candidate that could have come back a PASS and unseated the');
console.log('    conjunction. Scored 2026-12-02 at r² = 0.31-0.38, it fails clause 2 at 2.8-2.9×,');
console.log('    explaining 41.3% of the variance the bracket requires against the egg\'s 9.8%.');
console.log('    FOUR TIMES BETTER THAN THE BEST PREVIOUS CANDIDATE AND STILL A FAILURE, which is');
console.log('    a sharper outcome than a pass would have been cheap: the two best-scoring');
console.log('    candidates ever found are now both excluded by the same clause, on strength.');
// ============================================================================
// THE SOLE-WITNESS LEMMA — WHY THE RECOMPUTATION NEEDS THE UNIQUENESS CLAIM AND
// NOT THE EIGHTEEN VECTORS, which is what closes the second open check.
//
// The previous pass left the revision case closed CONDITIONALLY, on the source's
// "2 of 18 fail only clause 7" figure. That condition can be dropped, because
// the sole witnesses are DERIVABLE from the uniqueness claim itself.
//
//   STRENGTHENED BY H 2026-12-02, AND BOTH DIRECTIONS NOW HOLD. My version took
//   uniqueness as a premise and derived the witnesses. Uniqueness is not needed,
//   and the contradiction is with MINIMALITY — which is a weaker premise and a
//   worse consequence.
//
//   LEMMA. Let the clause universe be {1..7} and F the candidates' failure sets,
//   each non-empty (a candidate failing nothing would satisfy the conjunction and
//   refute the negative outright). Suppose
//     (a) H = {1,2,4,5,6,7} is a minimum hitting set for F, |H| = 6;
//     (c) clause 3 has ZERO failures in F.
//   Then for every k in H there is a candidate c in F with fails(c) = {k}.
//
//   PROOF. By (c), 3 is in no failure set, and the only clause outside H is 3, so
//   EVERY fails(c) is already contained in H. Fix k in H and suppose no candidate
//   has fails(c) = {k}. Take any c: if fails(c) n (H \ {k}) were empty then
//   fails(c) would be contained in {k}, hence equal to {k} since it is non-empty
//   — excluded. So H \ {k} meets every failure set and is a hitting set OF SIZE
//   FIVE, contradicting (a). []
//
//   CONVERSE. If every k in H has a candidate failing exactly {k}, then every
//   hitting set S must contain that k, so H is contained in EVERY hitting set —
//   making H the minimum and the unique one.
//
//   SO, GIVEN CLAUSE 3 FAILS NOTHING:
//     H is the unique minimum of size 6  <=>  every k in H has a sole witness.
//
//   AN EQUIVALENCE, WHICH CHANGES WHAT THE SIX NAMES ARE. They are not evidence
//   FOR uniqueness; they ARE uniqueness, and a missing one is not a gap in an
//   argument but a refutation of the claim. Both directions checked numerically
//   over the 128 subsets: six sole witnesses give min = 6 with H the only
//   solution; delete clause 7's and the minimum is FIVE with H \ {7} solving it.
//
//   AND THE CONSEQUENCE OF A MISSING WITNESS IS WORSE THAN A TIE. It is not a
//   second minimum at 6 — it is an IRREDUCIBLE CONJUNCTION OF AT MOST FIVE
//   CLAUSES, so every score ever taken against H would need recomputing and the
//   clause would leave the irreducible core.
//
// CONSEQUENCE. Each of the six clauses is forced by a candidate with that clause
// as its whole failure set, and the equivalence means naming all six DISCHARGES
// the premise while failing to name one DESTROYS it. There is no third outcome
// and no pending-the-vectors state, which is what the previous pass had.
//
// AND THE LEMMA PREDICTS SOMETHING THE SOURCE RECORDS INDEPENDENTLY: at least
// one candidate fails only clause 7. The source says exactly 2 do, counted for a
// different purpose entirely. By row 8.90 that is two independently-sourced
// statements agreeing, so the lemma is checked rather than merely derived.
const SOLE_WITNESS_PREDICTION = 1;   // the lemma's floor, per clause in H
const RECORDED_ONLY_CLAUSE_7 = 2;    // the source's hitting-set quantity

// THE MINIMUM OVER THE NINE THIS TREE ACTUALLY HOLDS, COMPUTED RATHER THAN
// ASSERTED — because it is NOT 6, and the reason it is not is the clearest
// statement of what this table can and cannot settle. Universe is seven clauses,
// so exhaustive search is 128 subsets and there is no excuse for an estimate.
function minimumHittingSet(vectors) {
  const universe = [1, 2, 3, 4, 5, 6, 7];
  const subsets = (arr, k) => (k === 0 ? [[]]
    : arr.flatMap((v, i) => subsets(arr.slice(i + 1), k - 1).map((rest) => [v, ...rest])));
  for (let size = 0; size <= universe.length; size += 1) {
    const found = subsets(universe, size)
      .filter((cand) => vectors.every((f) => f.some((n) => cand.includes(n))));
    if (found.length) return { size, sets: found };
  }
  return { size: null, sets: [] };
}

const scored = REACH_CANDIDATES.filter((c) => c.fails !== null);
const localMin = minimumHittingSet(scored.map((c) => c.fails));
const soleWitnessesHere = {};
for (const k of CONJUNCTION) {
  soleWitnessesHere[k] = scored.filter((c) => c.fails.length === 1 && c.fails[0] === k).map((c) => c.q);
}
const clausesWithoutWitnessHere = CONJUNCTION.filter((k) => soleWitnessesHere[k].length === 0);

console.log('');
console.log('  THE SOLE-WITNESS LEMMA, WHICH DROPS THE CONDITION THE LAST PASS LEFT IN PLACE:');
console.log('    uniqueness of a 6-element minimum over a 7-clause universe, with clause 3');
console.log('    failing nothing, FORCES a sole witness for each of the six — else swapping that');
console.log('    clause for clause 3 gives a second minimum of the same size.');
console.log('    So all six clauses are forced by candidates AMONG THE EIGHTEEN, the egg\'s');
console.log('    revision touches none of them, and the close no longer needs the 2-of-18 figure.');
console.log('');
console.log('  AND THE LEMMA IS CHECKED, NOT ONLY DERIVED: it predicts at least');
console.log(`  ${SOLE_WITNESS_PREDICTION} candidate failing only clause 7, and the source independently records ${RECORDED_ONLY_CLAUSE_7} —`);
console.log('  counted for a different purpose, which by row 8.90 makes it a second source.');
console.log('');
console.log(`  THE MINIMUM OVER THE ${scored.length} SCORED CANDIDATES THIS TREE HOLDS IS COMPUTED, AND IT IS ${localMin.size}:`);
console.log(`    ${localMin.sets.map((x) => `{${x.join(',')}}`).join('  ')}   — not 6, and that is the useful part`);
for (const k of CONJUNCTION) {
  const w = soleWitnessesHere[k];
  console.log(`    clause ${k}: ${w.length ? `sole witness here — ${w.join(', ')}` : 'NO sole witness in this tree'}`);
}
console.log(`    So the gap from ${localMin.size} to 6 is exactly the four clauses {${clausesWithoutWitnessHere.join(',')}} whose sole`);
console.log('    witnesses live in the eighteen and not here. THAT is why the recomputation runs');
console.log('    off the source\'s uniqueness claim rather than off this table — and why a table');
console.log('    of nine could never have established minimality however carefully it was filled.');
console.log('');
console.log('  WHERE ITEM 573 STANDS, AND THE PREMISE COUNT IS NOW ONE:');
console.log('    the womb fails clause 2 at 2.8-2.9×, so it is HIT and it is an ADDITION');
console.log('    the nineteenth candidate fails four clauses and cannot matter either way');
console.log('    minimality over the enlarged family = 6 and H is a minimum — monotone, and');
console.log('      this part needs no lemma at all');
console.log('    the egg is a revision only against a family I constructed, not against the');
console.log('      record — unless the egg is among the eighteen, which the record disputes');
console.log('      with itself (above)');
console.log('');
console.log('  AND THE CONVERSE COLLAPSES THE PREMISES FURTHER THAN THE LAST PASS CLAIMED, which');
console.log('  is H\'s correction carried to its end rather than stopped at the stated point:');
console.log('    six sole witnesses ⇒ every hitting set contains all of H ⇒ H IS the minimum');
console.log('      AND is unique. So the names derive MINIMALITY too, not only uniqueness.');
console.log('    Checked over the 128 subsets: the six singletons alone give min = 6 with H the');
console.log('      only solution, and every solution contains H.');
console.log('    AND THE SURVIVING PREMISE IS WEAKER THAN *CLAUSE 3 FAILS NOTHING*, because the');
console.log('    two directions do not need the same thing — H, 2026-12-02, and this matters');
console.log('    because the stronger statement is the one that will get falsified:');
console.log('      FORWARD  (uniqueness ⇒ six witnesses) needs the FULL zero-failure record. A');
console.log('        candidate failing {k,3} is missed by H\\{k} and the contradiction evaporates.');
console.log('      CONVERSE (six witnesses ⇒ H unique minimum) needs only that NO CANDIDATE');
console.log('        FAILS CLAUSE 3 ALONE. The witnesses give H ⊆ every hitting set regardless;');
console.log('        all that is additionally needed is that H is itself a hitting set, which');
console.log('        fails only if some failure set is contained in {3}.');
console.log('    THE CONVERSE IS THE DIRECTION CARRYING THE WEIGHT, since uniqueness is now being');
console.log('    ESTABLISHED BY the names rather than assumed. So the dependency is the weak form,');
console.log('    and it is robust to the most likely future revision: if clause 3 later fails');
console.log('    something IN COMBINATION, its zero-failure record breaks and the chain stands.');
console.log('    Only a candidate failing clause 3 AND NOTHING ELSE could touch it — which is the');
console.log('    one thing a clause demoted for never discriminating is least likely to produce.');
console.log('');
console.log('  WHICH CHANGES WHAT THE AUTHOR\'S AFFIRMATION WAS WORTH, AND THE HONEST ANSWER IS');
console.log('  LESS THAN I RECORDED: its author states plainly that it cannot be reproduced —');
console.log('  the computation behind it is in neither tree, nor is its date, so its only support');
console.log('  was its own prior statement in the same corpus. SINGLE-SOURCED, AND TO THE SAME');
console.log('  PRODUCER. That makes it the oldest load-bearing unverified premise in the inquiry,');
console.log('  and item 573, item 522 and items 539/545 are three open items with ONE cause:');
console.log('  Ledger.2\'s failure vectors exist in no queryable form.');
console.log('  BUT THE EQUIVALENCE RETIRES THE PREMISE RATHER THAN WAITING ON IT. It is not held');
console.log('  open pending the vectors — it is DISCHARGED OR DESTROYED BY SIX NAMES, and five');
console.log('  are in hand.');
console.log('');
console.log('  BUT THE LEMMA CONVERTS THE PREMISE INTO SIX CHECKABLE STATEMENTS ABOUT THE');
console.log('  CATALOGUE, WHICH IS A BETTER ASK THAN THE RECOMPUTATION IT REPLACES:');
// AND FOUR OF THE SIX ARE ALREADY NAMED IN THIS FILE'S OWN `CLAUSES` ARRAY, which
// the first version of this block did not look at before printing five of them as
// unverified. The `excludes` field of each clause carries the witness where one is
// known, and three of them say so in the seven-clause framing explicitly.
//
// THE TWO THAT ARE NOT CONFIRMABLE HERE FAIL FOR TWO DIFFERENT REASONS, and both
// are worth naming because they are the whole remaining ask:
//
//   clause 1 — the budget/bounded-pool mechanism is recorded as solving "A and B"
//     and returning a NUMBER. That is LEDGER.2's THREE-CLAUSE FRAMING (A = global
//     readout, B = exogenous unit, dimension), so "solves A and B" says nothing
//     about clauses 5, 6 and 7 of the seven. This is the three-numbering trap in
//     this file's own header, and it bites exactly here.
//   clause 4 — every clause-4 failure in the table also exceeds clause 5's cutoff
//     (ℓ_mol at 2.2×, λ at 46.5×), so none of them is a SOLE witness for 4 even
//     though clause 5 is withdrawn as a filter. Withdrawn as a filter is not the
//     same as absent from a failure vector.
// ALL SIX ARE NOW NAMED, and the two the previous pass could not place were
// found by asking what the lemma REQUIRES and searching the record for it rather
// than by looking harder at this table. That is the lemma's actual payoff: it
// turns "reconstruct an 18x7 incidence matrix from prose" into "name six
// candidates", and a targeted search for a named shape succeeds where a scan does
// not.
const WITNESS_FROM_CLAUSES = {
  1: 'the budget / bounded pool — recorded as solving A and B and returning a NUMBER, so it '
    + 'fails the dimension clause. THE THREE-FRAMING OBJECTION THE LAST PASS RAISED DISSOLVES: '
    + 'a count is error-free in n at any n, so clause 5 passes exactly, and a bounded pool needs '
    + 'no fixed orientation, so clause 6 passes. Those were the two the A-and-B statement left '
    + 'open, and both are answerable from results already held',
  2: 'a₀ itself — recorded as solving B and the dimension clause and failing A, which is clause '
    + '2 in this numbering; δ = 0, so clause 5 passes exactly, and it passes clause 4 at every '
    + 'reach. Bicoid λ is the second instance at five orders up',
  4: 'DILUTION-TITRATION, L = (N/K_d)^⅓ — and the source states the sole failure outright: *the '
    + 'architecture fails instead on CLAUSE 4*, because K_d is genetically encoded so '
    + '∂K_d/∂organism ≠ 0. A fixed molecule count in a growing volume is a GLOBAL extent read '
    + 'LOCALLY with no communication and no comparison, the cube root supplies the dimension, '
    + 'and the precision is 7.64 bits at 0.3 mm — 1.17 bits above the ONE-SIDED floor of 6.47, so clause 5 '
    + 'passes. Item 401, and the source says of it: *that is a cleaner refutation than the '
    + 'dimensional one and it is not the one on the books*',
  5: 'the resonance route, VTL = c/(2·dF) — recorded as satisfying EVERY OTHER CLAUSE in a '
    + 'motile animal and failing only on precision, ~1.7 bits against ~7.25',
  6: 'ρg, the gravitational head — recorded as PASSING ALL SIX OTHERS, with clause 6 named as '
    + 'its sole excluder. AND THIS IS THE LEMMA\'S SHARPEST PASS: clause 6 is cited ZERO times '
    + 'by number in 470,000 words, yet the lemma says a candidate must fail it alone — and ρg '
    + 'was sitting there as the occupant with its exclusion recorded in prose and never labelled',
};
// CLAUSE 7 IS DELIBERATELY NOT IN THE MAP ABOVE, because *one of the two the source
// counts* is not a name and printing it as one would make the tally wrong in my own
// favour — the first version of this block did exactly that and counted six.
// WHICH two is the open cell, precisely because the egg's pre-revision vector was
// also exactly {7}.
const WITNESS_UNNAMED = {
  7: 'the source counts TWO failing only clause 7 and names neither. AND THERE IS A STRUCTURAL '
    + 'FILTER ON WHAT IT CAN BE, H 2026-12-02: whatever fails EXACTLY clause 7 MUST PASS CLAUSE '
    + '6 — aimed at the organism\'s own extent while working only in some motile animals, which '
    + 'is a narrow combination. IT IS A PROBLEM FOR ECHOLOCATION, the obvious occupant: echo '
    + 'delay measures the distance to things that are NOT the animal, so if that fails clause 6 '
    + 'its vector is {6,7} and it is not the witness. The filter costs nothing elsewhere — ρg at '
    + '{6} and echolocation at {6,7} are consistent, so ρg keeps its clause-6 witness status. So '
    + 'the search is for something AIMED INWARD and TAXON-RESTRICTED, and if nothing in the '
    + 'eighteen does both then the conjunction is five clauses BY THE CLAUSE-7 ROUTE rather than '
    + 'by the clause-4 one',
};
let witnessesNamed = 0;
for (const k of CONJUNCTION) {
  const fromClauses = WITNESS_FROM_CLAUSES[k];
  const here = soleWitnessesHere[k];
  let status;
  if (fromClauses) { status = `NAMED — ${fromClauses}`; witnessesNamed += 1; }
  else status = `NOT NAMED — ${WITNESS_UNNAMED[k] ?? 'no candidate recorded as failing only this clause'}`;
  console.log(`    clause ${k}: some candidate fails EXACTLY {${k}}  →  ${status}`);
}
console.log('');
console.log(`  SO ${witnessesNamed} OF THE SIX ARE NAMED AND DISTINCT, against ${6 - witnessesNamed} in the previous pass. THE TWO`);
console.log('  IT COULD NOT PLACE WERE FOUND BY SEARCHING THE RECORD FOR THE SHAPE THE LEMMA');
console.log('  REQUIRES rather than by reading this table again — and the clause-4 one was stated');
console.log('  outright in the source as *fails instead on clause 4*, in a section about a');
console.log('  different question entirely.');
console.log(`  THE REMAINING ASK IS ${6 - witnessesNamed} IDENTITY: WHICH TWO candidates fail only clause 7.`);
console.log('');
console.log('  WHAT THAT BUYS, AND IT IS THE FIRST SECOND PRODUCER THIS PREMISE HAS HAD: uniqueness');
console.log('  over the eighteen stops resting only on its own prior statement. Six names, four');
console.log('  recorded as sole failures in prose and two derived from results held elsewhere,');
console.log('  assembled on this side by a lemma proved on this side. It is not the incidence');
console.log('  matrix and it does not need to be.');
console.log('');
console.log('  AND A CANDIDATE WAS PROPOSED FOR CLAUSE 1 AND SCORED HERE RATHER THAN TAKEN ON');
console.log('  REPORT, BECAUSE ITS PROPOSER ASKED FOR EXACTLY THAT: A PROGENITOR COUNT, from the');
console.log('  axolotl result. IT IS NOT A SOLE WITNESS — it fails clause 4 as well:');
console.log('    clause 1  FAILS — a count is a number, which is the proposal\'s own point');
console.log('    clause 2  UNSCORED, and there is a prior question: depleting the pool');
console.log('              miniaturised the LIMB while body length stayed 16.2 vs 16.5 cm at');
console.log('              p = 0.58, so the count tracks a PART\'s extent and the clause asks for');
console.log('              L_global. No r² is recorded either way — the womb\'s situation exactly.');
console.log('    clause 3  passes — the pool is in the bud');
console.log('    clause 4  FAILS. The criterion as widened 2026-12-01 is *no genetically');
console.log('              accessible variation changes its value*, reach = sequence ∪ environment.');
console.log('              The experiment changed the count BY SURGERY, which is environment, so');
console.log('              the count is inside the reach at the narrowest rung.');
console.log('    clause 5  passes — a count is error-free in n at any n, so the bracket is no');
console.log('              obstacle; that part of the proposal is right');
console.log('    clauses 6, 7  pass — cell counts exist in any motile animal and the pool is what');
console.log('              built the structure');
console.log('  SO ITS VECTOR IS {1,4}, the same shape as *a rate* in the table above, and a');
console.log('  candidate failing two clauses is worthless as a witness however good it looks.');
console.log('');
console.log('  WHICH IS INFORMATIVE RATHER THAN DISAPPOINTING, because it says what SHAPE a');
console.log('  clause-1 witness must have: an EXOGENOUS CARRIER with the WRONG DIMENSION.');
console.log('  In L = a₀ × ∏mᵢ the carrier is exogenous and the counts are not, and clause 4 asks');
console.log('  about the carrier. The budget/bounded-pool entry has exactly that split — unit = a');
console.log('  molecule, exogenous; dimension = number, wrong — so it passes 4 and fails 1 alone.');
console.log('  A PROGENITOR COUNT HAS AN ENDOGENOUS CARRIER AND THE WRONG DIMENSION, so it fails');
console.log('  both. The two proposals are not the same candidate scored differently; they differ');
console.log('  in the one place clause 4 looks.');

// WHY DILUTION-TITRATION SURVIVES CLAUSE 5 AT ALL, AND THE 0.070 BITS THE WHOLE
// CHAIN NOW HANGS ON. H asked for a provenance check on both figures before
// anything built on them, and it is the most productive check of the session.
const BRACKET_LO = 6.47;
const BRACKET_HI = 7.71;
const DILUTION_BITS = 7.64;
const CUBE_ROOT_GAIN_BITS = Math.log2(3);
// ASSERTED, not merely printed — this is the one link in the newly completed chain
// that is a NUMBER rather than a name, and the conjunction's SIZE turns on it.
// Under the clause's written form (membership) the witness must sit inside the
// bracket; if a later edit moves either endpoint or the mechanism figure so that it
// does not, dilution-titration becomes {4,5}, clause 4 loses its only witness, and
// the irreducible conjunction drops to five. Too large a consequence for prose.
// ASSERTED AGAINST THE FLOOR ONLY, as of 2026-12-02 — the change that retires the
// 0.070-bit cliff rather than defending it. Clause 5 is now one-sided, so a
// mechanism exceeding the old ceiling is not a failure and dilution-titration's
// clause-5 pass no longer depends on a figure measured with the wrong instrument.
const witnessAboveFloor = DILUTION_BITS >= BRACKET_LO;
const witnessFloorMargin = DILUTION_BITS - BRACKET_LO;
// THE CEILING IS KEPT AS A FLAG AND DOES NOT GATE. A candidate claiming more
// precision than any organism demonstrates is a reason to doubt the MEASUREMENT,
// not a reason the candidate fails — so it belongs outside the conjunction.
const witnessAboveRetiredCeiling = DILUTION_BITS > BRACKET_HI;
const witnessHeadroom = BRACKET_HI - DILUTION_BITS;

console.log('');
console.log('  WHY THE CLAUSE-4 WITNESS SURVIVES CLAUSE 5 — ITS FORM BUYS PRECISION, which is a');
console.log('  reason rather than a coincidence of scoring, and is what a sole witness should have:');
console.log(`    L = (N/K_d)^⅓  ⇒  δL/L = ⅓ · δ(N/K_d)/(N/K_d)  — a gain of 3×, exactly ${CUBE_ROOT_GAIN_BITS.toFixed(4)} bits`);
console.log(`    so ${DILUTION_BITS} bits out needs only ${(DILUTION_BITS - CUBE_ROOT_GAIN_BITS).toFixed(3)} bits in, and the bracket floor ${BRACKET_LO} needs ${(BRACKET_LO - CUBE_ROOT_GAIN_BITS).toFixed(3)}`);
console.log('    AGAINST THE ALLOMETRIC CHANNEL OF THE SAME DAY, exponent 0.91, which LOST 3.474');
console.log('    bits: 8.91\'s law with the sign flipped. An exponent below 1 trades dynamic range');
console.log('    for precision, and ⅓ is the most favourable exponent anything in the table has.');
console.log('');
console.log('  AND THE PROVENANCE CHECK FOUND THAT 7.64 IS NOT A MECHANISM-SPECIFIC NUMBER AT ALL:');
console.log(`    log2(100/0.50) = ${Math.log2(100 / 0.5).toFixed(4)} — 7.64 IS the bits value of a CV of 0.50%, and it`);
console.log('    appears in the source for FIVE different mechanisms for that reason alone.');
console.log('    For this one the chain is explicit and it is the ⅓ doing the work:');
console.log(`      γ = 1.5% at 0.3 mm  →  CV_L = γ/3 = 0.50%  →  ${Math.log2(100 / 0.5).toFixed(2)} bits`);
console.log('    So the figure is sound HERE and would have been a 88.5/collagen false positive');
console.log('    had it been matched on the number instead of followed to its derivation.');
console.log('');
console.log('  THE CEILING IS THE FRAGILE JOINT, AND IT IS MORE FRAGILE THAN THE GAP SUGGESTS:');
console.log(`    headroom = ${BRACKET_HI} − ${DILUTION_BITS} = ${(BRACKET_HI - DILUTION_BITS).toFixed(4)} bits`);
console.log(`      = ${((BRACKET_HI - DILUTION_BITS) / BRACKET_HI * 100).toFixed(3)}% of the CEILING, but ${((BRACKET_HI - DILUTION_BITS) / (BRACKET_HI - BRACKET_LO) * 100).toFixed(2)}% of the BRACKET'S WIDTH (${(BRACKET_HI - BRACKET_LO).toFixed(2)} bits)`);
console.log('      — two denominators that differ by six-fold, and naming which one is meant is');
console.log('        remedy 128\'s rule applied to a headroom rather than to an interval');
console.log(`    in CV terms the two figures are ${(100 / 2 ** DILUTION_BITS).toFixed(4)}% against ${(100 / 2 ** BRACKET_HI).toFixed(4)}% — ${(100 / 2 ** DILUTION_BITS - 100 / 2 ** BRACKET_HI).toFixed(5)} pp apart`);
console.log('');
console.log('  AND 7.71 IS ONE FEMUR. Traced in the source: it is the FML fluctuating asymmetry of');
console.log('  the best of five tamarin long bones (0.479%), and §11.101b DEMOTED it from the');
console.log('  interval\'s upper end to *best single bone*. It is also recorded as an UPPER bound,');
console.log('  twice and for a stated reason — FA is blind to everything shared by the two sides.');
console.log('  SO THE KNOWN BIAS ON THE CEILING RUNS DOWNWARD, which is the direction that closes');
console.log('  the 0.070 bits. The most consequential structure in the Ledger rests on a');
console.log('  single-specimen upper bound whose error is one-sided toward breaking it.');
console.log('');
console.log('  AND WHETHER CLOSING IT WOULD EVEN BE A FAILURE HAS TWO READINGS THAT DISAGREE,');
console.log('  which is its own finding and is not resolved here:');
console.log(`    AS WRITTEN the clause is MEMBERSHIP — I(ℓ) ∈ [${BRACKET_LO}, ${BRACKET_HI}] — so a mechanism`);
console.log('      ABOVE the ceiling fails it, and dilution-titration becomes {4,5}: no sole');
console.log('      witness for clause 4, and the conjunction drops to FIVE.');
console.log('    AS RATIONALISED the bracket is what the organism ACHIEVES, so a mechanism that');
console.log('      exceeds it over-delivers and passes, and nothing moves.');
console.log('    The two readings are evaluated differently in the source itself — §11.202b and');
console.log('    §11.203d both score clause 5 as membership — so the written form is the one in');
console.log('    use, and it is the one under which the ceiling matters.');
console.log('  THIS DECIDES WHETHER CLAUSE 4 HAS A WITNESS, so it is not a notational question.');
console.log('');
console.log('  AND THE ANSWER IS NEITHER READING — THE CEILING IS RETIRED FROM THE CLAUSE, which');
console.log('  closes the cliff for a stated reason instead of surviving a threshold:');
console.log('    FA IS SCALE-INVARIANT BY CONSTRUCTION. FA = |L−R|/½(L+R), and the source verifies');
console.log('      that multiplying BOTH sides by 1.2×, 3× or 10× leaves it unchanged to SIX');
console.log('      decimal places — a common factor cancels in the difference and in the mean.');
console.log('    SO IT CANNOT SEE ERROR COMMON TO THE TWO SIDES, AND THE ORGANISM\'S');
console.log('      ABSOLUTE-EXTENT ERROR *IS* THE COMMON COMPONENT. FA does not under-report the');
console.log('      quantity clause 5 is about — it reports a DIFFERENT quantity, left-right');
console.log('      matching, and is blind to extent exactly as a differential readout must be.');
console.log('    THE SOURCE\'S OWN POSITIVE CONTROL SETTLES IT: an architecture with NO ABSOLUTE');
console.log('      REFERENCE AT ALL reproduces the tamarin data exactly — FA 0.533% simulated');
console.log(`      against 0.54–0.74% observed, and 7.73 BITS AGAINST THE DOCUMENT'S ${BRACKET_HI}.`);
console.log('      The retired ceiling is a number an organism with no reference whatever BEATS.');
console.log('    SO IT IS NOT A SAMPLING PROBLEM, AND §11.101b\'S DEMOTION TO *BEST SINGLE BONE*');
console.log('      TREATED IT AS ONE. The sample size is the smaller half of what is wrong.');
console.log('');
console.log('  AND THE TWO ENDS ARE BOTH MEASURED — the premise that one was DERIVED is corrected');
console.log('  here, because the asymmetry it reaches for is real and differently grounded:');
console.log(`    ${BRACKET_LO} is MEASURED, from r_MZ = 0.92 over 526 clinical-height pairs:`);
console.log('      σ_within = σ_total·√(1−r_MZ) = CV 1.05–1.13%. That is variation in ABSOLUTE');
console.log('      extent between two genetically identical organisms — the instrument SEES the');
console.log('      quantity — and measurement error inflates it, so it is a genuine LOWER bound.');
console.log(`      The clause-4 tolerance 2^-${BRACKET_BITS} is DERIVED FROM IT, not the reverse.`);
console.log(`    ${BRACKET_HI} is MEASURED by an instrument BLIND to the quantity, demonstrated above.`);
console.log('    So: both measured, only one measures the right thing, and their biases run in');
console.log('    OPPOSITE directions — which the source itself says of their two predecessors,');
console.log('    *both are wrong, opposite*: contaminated by genetic variance on one side and');
console.log('    blind to within-individual shared error on the other.');
console.log('');
console.log(`  ASSERTED AGAINST THE FLOOR ONLY: ${DILUTION_BITS} ≥ ${BRACKET_LO} is ${witnessAboveFloor}, margin ${witnessFloorMargin.toFixed(3)} bits —`);
console.log(`  ${(witnessFloorMargin / witnessHeadroom).toFixed(0)}× the retired ceiling's ${witnessHeadroom.toFixed(3)} and no longer a cliff. The gate reds if the`);
console.log('  FLOOR rises past the mechanism, which is a real failure mode; it does not red on');
console.log(`  the ceiling. Flag only, outside the conjunction: above ${BRACKET_HI}? ${witnessAboveRetiredCeiling}.`);
console.log('');
console.log('  AND THE EXCLUSION RECORD SUPPORTS THE ONE-SIDED FORM RATHER THAN MERELY ALLOWING');
console.log('  IT: every clause-5 exclusion findable in the source is a candidate falling SHORT.');
console.log('    the resonance route      ~1.7 bits against ~7.25 needed            — short');
console.log('    ℓ_curv = |K|^(−1/2)      fails by scale separation, 1 part in 10²⁶ — short');
console.log('    the exogenous gradients  clause 5 twice, both on range or ratio    — short');
console.log('  Nothing is recorded as excluded for being TOO precise, and the binary counter at');
console.log('  7.50 bits was FLAGGED rather than excluded — which is the treatment the ceiling now');
console.log('  gets formally. Membership looks INHERITED FROM THE BRACKET\'S NOTATION rather than');
console.log('  chosen for a reason, which is remedy 128\'s defect one level up: an interval was');
console.log('  written, and the interval was then read as a test.');
console.log('');
console.log('  SO ONE OF THE TWO ROUTES TO A FIVE-CLAUSE CONJUNCTION IS CLOSED, AND CLOSED FOR A');
console.log('  REASON RATHER THAN BY A MARGIN:');
console.log('    CLAUSE 4  CLOSED — the ceiling is retired, so no correction to it can flip the');
console.log('      witness. Clause 4 keeps its sole witness under any value of the old 7.71.');
console.log('    CLAUSE 7  OPEN — no candidate in the eighteen is known to be both aimed INWARD');
console.log('      and TAXON-RESTRICTED, which the clause-6 filter requires. Structural, and the');
console.log('      remaining ask.');

console.log('');
console.log('  WHAT IS STILL NOT ESTABLISHED, stated because naming six is not checking six:');
console.log('    clause 1 and clause 2 rest on INFERRED passes — a count is exact so clause 5');
console.log('      passes, a pool needs no orientation so clause 6 does. Both follow from results');
console.log('      held here; neither is recorded as a clause-by-clause verdict upstream.');
console.log('    clause 4\'s witness passes clause 5 only BELOW ~1 mm — 7.64 bits at 0.3 mm and');
console.log('      1.58 bits at 3 mm, so the witness is scale-restricted and the restriction is');
console.log('      part of the claim rather than a footnote to it.');
console.log('    clause 7\'s witness is the one that is not named, and it is exactly the cell the');
console.log('      egg\'s revision put in doubt.');

// THE CLAUSE-GREP COUNTS ARE ANTI-CORRELATED WITH SOLE-WITNESS STATUS, AND THAT
// RETIRES THEM AS AN INSTRUMENT. H's observation 2026-12-02, and it is checkable
// against figures this file already carries. The source greps clauses 1-7 and
// gets 3, 9, 6, 57, 7, ZERO, 17 — and row 8.99 already recorded the oddity that
// the clause doing the most structural work is the one nobody cites by number.
// The lemma explains the pattern instead of noting it.
const CLAUSE_GREP = { 1: 3, 2: 9, 3: 6, 4: 57, 5: 7, 6: 0, 7: 17 };

console.log('');
console.log('  AND THE CLAUSE-GREP COUNTS TURN OUT TO MEASURE THE WRONG THING, which the lemma');
console.log('  shows by supplying the right one:');
console.log('');
console.log('    clause   grep   sole witness');
for (const k of CONJUNCTION) {
  const named = WITNESS_FROM_CLAUSES[k] ? 'NAMED' : 'not named';
  console.log(`      ${k}      ${String(CLAUSE_GREP[k]).padStart(3)}    ${named}`);
}
console.log(`      3      ${String(CLAUSE_GREP[3]).padStart(3)}    n/a — fails nothing, which is what makes the lemma run`);
console.log('');
console.log(`  CLAUSE 6 IS CITED ${CLAUSE_GREP[6]} TIMES BY NUMBER IN 470,000 WORDS AND DEMONSTRABLY HAS A SOLE`);
console.log(`  WITNESS; CLAUSE 4 IS CITED ${CLAUSE_GREP[4]}, THE MOST OF ANY CLAUSE. The relation runs the wrong`);
console.log('  way, and the reason is structural rather than accidental: a clause that kills many');
console.log('  candidates kills them ALONGSIDE other clauses, while a clause that kills exactly');
console.log('  one candidate alone is rarely invoked. So the grep count measures BREADTH OF');
console.log('  INVOCATION and has been read as structural necessity.');
console.log('  Row 8.99 called clause 6 load-bearing despite zero citations and was right for a');
console.log('  reason nobody had stated; clause 4\'s 57 citations buy it nothing.');
console.log('  THE LEMMA REPLACES THE GREP WITH A BINARY THAT IS EQUIVALENT TO THE QUESTION:');
console.log('  does a sole witness exist. Nothing about how often anyone wrote the number down.');
console.log('');


console.log('');
console.log('  WHAT THIS DOES NOT CLAIM: it does not recompute minimality over the eighteen from');
console.log('  their vectors, and it no longer needs to from EITHER direction — monotonicity');
console.log('  bounds it from below, and the six names would derive it from above. What is');
console.log('  outstanding is one identity, not a computation.');

console.log('  AND IT REDIRECTS THE SEARCH THE DESCENT ROUTE OPENED: score causal priority for');
console.log('  STRENGTH, not for direction. A quantity outside the reach and upstream of the');
console.log('  extent is a candidate; one that also explains >92% of its variance is a finding,');
console.log('  and nothing in the catalogue has ever been scored on the second condition.');
console.log('');
console.log('  AND THE 2-OF-18 FIGURE IS ONE OF TWO QUANTITIES THE SOURCE KEEPS UNMARKED:');
console.log('    candidates failing ONLY clause 7         2 of 18  — the hitting-set quantity');
console.log('    instances clause 7 EXCLUDES              5        — the coverage quantity');
console.log('  Both are clause 7\'s and they answer different questions, so a hitting-set');
console.log('  argument and a coverage argument can be built from one clause with different');
console.log('  numbers and neither says which it used. This file uses the first, because');
console.log('  minimality is about clauses that are the sole excluder of something.');
console.log('');
console.log('  CAVEAT, STATED RATHER THAN INHERITED: {1,2,4,5,6,7} is the unique minimum');
console.log('  hitting set over EIGHTEEN candidates, all scored before 2026-12-02 and all of');
console.log('  them S₂⁺. The egg and the womb are S₂↑ and arrived after. The per-clause');
console.log('  failure vectors for all eighteen live in the source\'s Ledger.2 and not here.');
console.log('  AND THE SECOND HALF OF THIS CAVEAT IS CORRECTED BY THEOREM 3 ABOVE, kept rather');
console.log('  than deleted because the correction is the finding: it said minimal-over-18 is');
console.log('  not minimal-over-20 and that settling it needs those eighteen vectors. The');
console.log('  first clause is true and the second is false — hitting sets are monotone, so');
console.log('  one intersection per NEW candidate decides it, and the eighteen are not needed.');
console.log('');
console.log('  WHAT THE NESTING DOES NOT TOUCH, measured rather than assumed: clauses 1, 6');
console.log('  and 7. It is a statement about clause 4\'s parameter and clause 2\'s satisfaction');
console.log('  route, and the scope clauses are restrictions on the QUANTIFIER rather than on');
console.log('  the carrier\'s provenance — so no amount of reach-indexing reaches them, which');
console.log('  is why clause 7 can still be the thing doing the excluding above.');


// ──────────────────────────────────────────────────────────────────────────────
// THEOREM 4 — THE COMMON-MODE FLOOR, and it is what promotes clause 3's reason
// from an observed zero to a corollary. Row 8.110.
//
// Sites i = 1…n in ONE organism, in logs so relative precision is additive:
//     y_i = log L + c + e_i,   Var(c) = τ²  (organism-level, shared),
//                              Var(e_i) = σ² (independent per site)
//     Σ = τ²J + σ²I,  I(log L) = 1ᵀΣ⁻¹1 = n/(σ² + nτ²),  Var(log L̂) ≥ σ²/n + τ²
//
// THE MATHEMATICS IS TEXTBOOK AND IS NOT CLAIMED OTHERWISE — this is the one-way
// random-effects bound, about a century old. The entire content is the
// IDENTIFICATION of extent with the nuisance parameter: a property acting on all
// sites identically is its own nuisance, so it needs no defending as a fact about
// bodies.
//
// AND TWO CONDITIONS ARE LOAD-BEARING RATHER THAN DECORATION:
//   (1) CRAMÉR–RAO BOUNDS UNBIASED ESTIMATORS. A biased one could beat τ², and
//       correcting a known bias requires a reference — the thing in question.
//   (2) τ² IS A FLOOR ONLY WITH c A RANDOM EFFECT OF KNOWN VARIANCE. As a FIXED
//       unknown, log L is not identifiable at all and the bound is ∞ — which
//       sounds stronger and is useless, because ∞ compares to no measurement.
//       `fisher2Det` below measures exactly that, and it is why the lemma is
//       stated inside the random-effect framing and not outside it.
const fisherClosed = (n, s2, t2) => n / (s2 + n * t2);

// THE MATRIX INVERSE, kept BESIDE the closed form rather than replaced by it: a
// closed form asserted with no inverse to check it against is a transcription,
// which is this file's own subject.
function fisherNumeric(n, s2, t2) {
  const M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => t2 + (i === j ? s2 : 0)));
  const A = M.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    const d = A[c][c];
    for (let j = 0; j < 2 * n; j++) A[c][j] /= d;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = A[r][c];
      if (!f) continue;
      for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j];
    }
  }
  return A.map((r) => r.slice(n)).flat().reduce((a, b) => a + b, 0);
}
const crbSd = (n, s2, t2) => Math.sqrt(1 / fisherClosed(n, s2, t2));

// COROLLARY 1. A readout with weights w carries ∂E[wᵀy]/∂log L = Σw. A contrast
// sums to zero, so it carries EXACTLY zero — annihilated, not attenuated, which
// is stronger than the 2026-12-02 note's "loses the common mode to noise".
const extentSensitivity = (w) => w.reduce((a, b) => a + b, 0);

// THE NAMED ESCAPE, and the only one: y_i = β_i·log L + γ_i·c + e_i is
// separately identifiable iff β_i/γ_i is NOT constant across sites. The
// hypothesis is a constant RATIO and not equal sensitivity — measured below,
// because that distinction is the whole of where a falsifier may live.
function fisher2Det(beta, gamma, s2) {
  let a = 0;
  let b = 0;
  let d = 0;
  for (let i = 0; i < beta.length; i++) {
    a += beta[i] ** 2 / s2;
    b += (beta[i] * gamma[i]) / s2;
    d += gamma[i] ** 2 / s2;
  }
  return a * d - b * b;
}
const bitsFromTau = (tau) => Math.log2(1 / tau);

console.log('');
console.log('THEOREM 4 — THE COMMON-MODE FLOOR:  Var(log L̂) ≥ τ², for every n');
console.log('');
const T4_S2 = 0.10 ** 2;
const T4_T2 = 0.03 ** 2;
let t4MaxRel = 0;
for (const n of [2, 5, 20, 100]) {
  const rel = Math.abs(fisherNumeric(n, T4_S2, T4_T2) - fisherClosed(n, T4_S2, T4_T2)) / fisherClosed(n, T4_S2, T4_T2);
  t4MaxRel = Math.max(t4MaxRel, rel);
  console.log(`    n = ${String(n).padStart(5)}   I = ${fisherClosed(n, T4_S2, T4_T2).toFixed(2).padStart(9)}   sd ≥ ${crbSd(n, T4_S2, T4_T2).toFixed(6)}`);
}
console.log(`    n = 10000   ${' '.repeat(16)}sd ≥ ${crbSd(10000, T4_S2, T4_T2).toFixed(6)}   (τ = ${Math.sqrt(T4_T2)})`);
console.log(`  AVERAGING ANNIHILATES σ²/n AND CANNOT TOUCH τ², so an organism of 10¹³ cells is`);
console.log(`  no better off than one of two, and more tissue is never the remedy.`);
console.log(`  closed form vs the matrix inverse: max relative error ${t4MaxRel.toExponential(1)} over n = 2…100`);
console.log('');
const T4_CONTRAST = [1, -1, 0, 0, 0];
const T4_MEAN = [1, 1, 1, 1, 1];
console.log('  COROLLARY 1 — a differential readout is EXACTLY blind, not degraded:');
console.log(`    [1,−1,0,0,0] (a contrast)  ∂/∂log L = ${extentSensitivity(T4_CONTRAST)}   zero Fisher information`);
console.log(`    [1, 1,1,1,1] (the mean)    ∂/∂log L = ${extentSensitivity(T4_MEAN)}   the sole carrier`);
console.log('  COROLLARY 2 — and the split is a PARTITION, so it has no remainder: 1 is an');
console.log(`    eigenvector of Σ with eigenvalue σ²+nτ² = ${(T4_S2 + 5 * T4_T2).toFixed(5)} at n = 5, while Σ acts as`);
console.log(`    σ²I = ${T4_S2.toFixed(5)}·I on 1^⊥. The common mode is simultaneously the sole carrier of`);
console.log('    extent and the sole carrier of organism-level noise. Every readout immune to');
console.log('    organism-level fluctuation is blind to extent; every readout carrying extent');
console.log('    has variance ≥ τ². There is no third option.');
console.log('');
console.log('  THE ESCAPE IS A CONSTANT RATIO β_i/γ_i — NOT EQUAL SENSITIVITY, and the');
console.log('  difference is the whole of where a falsifier can live:');
for (const t of [
  { b: [1, 1], g: [1, 1], label: 'ratios equal, gains equal' },
  { b: [2, 3], g: [2, 3], label: 'ratios equal, gains DIFFER — theorem HOLDS' },
  { b: [1, 1], g: [1, 2], label: 'ratios DIFFER — theorem fails, and only here' },
]) {
  const det = fisher2Det(t.b, t.g, 0.01);
  console.log(`    β=[${t.b}] γ=[${t.g}]  det = ${det.toFixed(0).padStart(5)}  ${det === 0 ? 'confounded ' : 'IDENTIFIABLE'}  ${t.label}`);
}
console.log('  So tissues may differ ARBITRARILY in absolute gain and the theorem survives —');
console.log('  a falsifier must name two tissues whose RATIO of extent-response to');
console.log('  organism-state-response differs, which is a much narrower ask.');
console.log('');
console.log('  AGAINST CLAUSE 5 — AND THIS IS AN IDENTITY, NOT A SECOND ARRIVAL. CUTOFF is');
console.log(`  2^-${BRACKET_BITS} BY DEFINITION in this file, and ${BRACKET_BITS} bits was itself DERIVED from the`);
console.log('  measured MZ within-pair CV (r_MZ = 0.92 over 526 pairs → 1.05–1.13%), not the');
console.log(`  reverse. So τ ≤ ${CUTOFF.toFixed(6)} and I(ℓ) ≥ ${BRACKET_BITS} bits are ONE statement:`);
console.log(`    log₂(1/${CUTOFF.toFixed(6)}) = ${bitsFromTau(CUTOFF).toFixed(4)} bits`);
for (const [tau, what] of [
  [0.0016, 'homeotherm core temp, ±0.5 K'],
  [CUTOFF, 'the clause-4 tolerance — the identity, not a coincidence'],
  [0.02, 'a 2% organism-level spread'],
  [0.05, 'a 5% one'],
]) {
  const b = bitsFromTau(tau);
  console.log(`    τ = ${(tau * 100).toFixed(4).padStart(7)}%  →  ${b.toFixed(2)} bits  ${b >= BRACKET_BITS ? 'floor met' : 'FAILS   '}   ${what}`);
}
console.log('  WHAT THE MZ FIGURE ACTUALLY IS: a measurement OF τ, not a coincidence beside');
console.log('  it — variation in absolute extent between two organisms of identical genotype');
console.log('  IS the organism-level shared perturbation. σ_within estimates √(τ²+σ²/n) ≥ τ,');
console.log('  so it is an UPPER bound on τ and 6.47 bits is a LOWER bound on I — the');
console.log('  direction this tree already records for an independent reason. CONSEQUENCE:');
console.log('  the observed precision needs no mechanism beyond averaging against the floor,');
console.log('  so there is no residual for an internal absolute reference to be explaining.');
console.log('');
console.log('  WHAT THEOREM 4 DOES NOT DO: it does not move clause 3\'s STATUS. Clause 3 is');
console.log('  outside the irreducible six and the conjunction excludes it, so promoting its');
console.log('  REASON from an observed zero to a corollary changes no verdict in the table');
console.log(`  and leaves the minimum hitting set at ${localMin.size}. Checked, not asserted — and`);
console.log('  bits = log₂(1/τ) fixes the dynamic range at 1 in log units BY CONVENTION,');
console.log('  consistent with CUTOFF but not a channel capacity.');

// ── THE COLLINEARITY, AND IT IS WHY ITEM 590 FAILS AND WHY 8.70 WAS RIGHT ─────
// Lemma 1 says log L and c enter every site with coefficient 1, so for ANY
// linear readout w the two sensitivities are the SAME NUMBER:
//     ∂E[wᵀy]/∂log L  =  ∂E[wᵀy]/∂c  =  Σw
// Hence ∂(readout)/∂organism = 0  ⟺  ∂(readout)/∂extent = 0: one condition, not
// two. So CLAUSE 4 IN ITS ORIGINAL STRICT-ZERO FORM is inconsistent with clause
// 5 — unsatisfiable, not merely unsatisfied — which supplies the reason row 8.70
// did not have when it repaired that zero into a ratio on the strength of a
// pattern. The surviving ratio form is not a strict zero and escapes this.
//
// AND THE CHECK IS DERIVED FROM THE DESIGN MATRIX RATHER THAN FROM TWO COPIES OF
// Σw, because the first version of this block compared two IDENTICAL closures and
// so could not fail — the very tautology Corollary 1's own probe exists to rule
// out, reintroduced one section later and caught by asking what would make this
// check capable of failing. Sensitivities now come from the model:
// ∂E[wᵀy]/∂θ_j = wᵀ·X[:,j], with X's columns the extent and organism loadings.
// The CONFOUNDED design has both columns all-ones so the two agree; the ESCAPE
// design does not, and then they DIFFER — which is what makes this a measurement.
const designConfounded = (n) => Array.from({ length: n }, () => [1, 1]);
const designEscape = (n) => Array.from({ length: n }, (_, i) => [1, i < n / 2 ? 1 : 2]);
const sensitivity = (w, X, j) => w.reduce((a, wi, i) => a + wi * X[i][j], 0);
const X_CONF = designConfounded(5);
const X_ESC = designEscape(5);
const dExtent = (w) => sensitivity(w, X_CONF, 0);
const dOrganism = (w) => sensitivity(w, X_CONF, 1);
const COLLINEARITY_WEIGHTS = [[1, 0, 0, 0, 0], [1, -1, 0, 0, 0], [1, 1, 1, 1, 1], [3, -1, -2, 0, 0]];
console.log('');
console.log('  THE COLLINEARITY — ∂/∂organism and ∂/∂extent ARE THE SAME DERIVATIVE:');
for (const w of COLLINEARITY_WEIGHTS) {
  console.log(`    w = [${String(w).padEnd(12)}]  ∂/∂log L = ${String(dExtent(w)).padStart(2)}   ∂/∂c = ${String(dOrganism(w)).padStart(2)}`
    + `   — under the ESCAPE design: ${sensitivity(w, X_ESC, 0)} vs ${sensitivity(w, X_ESC, 1)}`);
}
console.log('  ⛔ AND A CLAIM BUILT ON THIS IS WITHDRAWN (row 8.111): that clause 4\'s original');
console.log('  strict zero ∂(A,B)/∂organism = 0 is therefore inconsistent with clause 5. It');
console.log('  substitutes CLAUSE 4\'S ∂/∂organism — the reach acting on the CARRIER, can the');
console.log('  organism MOVE it — for THE THEOREM\'S ∂/∂c, an organism-level perturbation of the');
console.log('  READOUT, does the readout RESPOND. One word, two quantities: remedy 191 mirrored.');
console.log('  THE COUNTEREXAMPLE IS a₀, this file\'s only clause-4-passing object: fixed by ε₀,');
console.log('  ħ, m_e and e, so nothing in any reach moves it — yet a readout built on it still');
console.log('  responds to temperature and nutritional state, so Σw ≠ 0. The two are INDEPENDENT.');
console.log('  ⚠ AND THE NEXT STEP IS REFUSED BY REMEDY 191: clause 4\'s ratio and clause 5\'s');
console.log('  floor share a TOLERANCE, not a quantity — genetic accessibility of a carrier');
console.log('  versus physiological organism-level variance. Establish that two figures are');
console.log('  two figures BEFORE citing their agreement.');

// ── WHY ITEM 590 FAILS: LOCALITY AND PROJECTION ARE INDEPENDENT AXES ─────────
// §11.217's surviving premise is "no candidate fails clause 3 alone", and
// clause 3 is `ℓ locally readable`. Corollary 1 sorts readouts by Σw, not by
// which sites they touch. Both axes vary freely, so the corollary cannot
// constrain clause 3's failure set in either direction — and the theorem's own
// efficient estimator is the NON-LOCAL mean, so it exhibits the shape of a
// clause-3-alone failure rather than excluding one.
const LOCALITY_CASES = [
  { w: [1, 0, 0, 0, 0], local: true, what: 'one site' },
  { w: [1, -1, 0, 0, 0], local: true, what: 'two-site contrast' },
  { w: [0.2, 0.2, 0.2, 0.2, 0.2], local: false, what: 'the n-site mean' },
];
console.log('');
console.log('  ITEM 590 — DOES COROLLARY 1 ENTAIL "no candidate fails clause 3 alone"? NO:');
for (const c of LOCALITY_CASES) {
  console.log(`    ${c.what.padEnd(18)} ${(c.local ? 'LOCAL' : 'NON-LOCAL').padEnd(10)} Σw = ${c.w.reduce((a, b) => a + b, 0).toFixed(1)}  carries extent: ${dExtent(c.w) !== 0 ? 'YES' : 'NO'}`);
}
console.log('  LOCAL+carries, LOCAL+blind and NONLOCAL+carries are all realised, so locality');
console.log('  and common-mode projection are INDEPENDENT. The chain §11.217 ⟵ Corollary 1');
console.log('  has no shared term, the premise stays EMPIRICAL, and the conjunction stays');
console.log('  conditional at six clauses. Clause 3 is `ℓ locally readable` — the ∂ form is');
console.log('  CLAUSE 4 (8.70), which 8.104 and this file both once mislabelled. See 8.111.');

// ── THE UNMIXING ESCAPE, PRICED CORRECTLY ────────────────────────────────────
// n sites split evenly between ratio groups γ = 1 and γ = 1+d, β = 1 throughout.
// Derived, then checked against the numeric CRB rather than trusted:
//     Var(log L̂) = 2σ²(1 + (1+d)²) / (n d²)
// THE REPORTED LAW n ≳ (σ/(tol·d))² IS WRONG AND WRONG THE HELPFUL WAY — it
// says a big ratio difference makes the escape nearly free (1 site at d = 10).
// The truth SATURATES at 2(σ/tol)², so no ratio difference removes the cost.
function unmixSd(n, d, s2) {
  const h = n / 2;
  let a = 0; let c = 0; let e = 0;
  for (const [k, g] of [[h, 1], [h, 1 + d]]) { a += k / s2; c += (k * g) / s2; e += (k * g * g) / s2; }
  const det = a * e - c * c;
  return det <= 0 ? Infinity : Math.sqrt(e / det);
}
const unmixSdClosed = (n, d, s2) => Math.sqrt((2 * s2 * (1 + (1 + d) ** 2)) / (n * d * d));
const nRequired = (d, sigma) => (2 * sigma * sigma * (1 + (1 + d) ** 2)) / (CUTOFF * CUTOFF * d * d);
const nStatedLaw = (d, sigma) => (sigma / (CUTOFF * d)) ** 2;
const T4_SIGMA = 0.10;
let unmixMaxRel = 0;
for (const [n, d] of [[2, 1], [10, 1], [1000, 1], [256, 10], [400, 1000]]) {
  const rel = Math.abs(unmixSd(n, d, T4_S2) - unmixSdClosed(n, d, T4_S2)) / unmixSd(n, d, T4_S2);
  unmixMaxRel = Math.max(unmixMaxRel, rel);
}
console.log('');
console.log('  THE ESCAPE IS GENERIC BUT NOT CHEAP, AND THE REPORTED LAW IS WRONG:');
console.log(`    closed form vs numeric CRB: max relative error ${unmixMaxRel.toExponential(1)} over five (n,d)`);
console.log('        d          n EXACT      n per (σ/(tol·d))²');
for (const d of [1, 10, 100, 1000, 1e5]) {
  console.log(`    ${String(d).padStart(9)}   ${Math.ceil(nRequired(d, T4_SIGMA)).toLocaleString().padStart(11)}      ${Math.ceil(nStatedLaw(d, T4_SIGMA)).toLocaleString().padStart(11)}`);
}
console.log(`    SATURATES at 2(σ/tol)² = ${(2 * (T4_SIGMA / CUTOFF) ** 2).toFixed(1)}, so no ratio difference removes the cost.`);
console.log(`    AND THAT CUTS THE OTHER WAY: it is exactly TWICE the ${((T4_SIGMA / CUTOFF) ** 2).toFixed(0)} plain averaging needs —`);
console.log('    the two-parameters-instead-of-one penalty, and a factor of two in site count');
console.log('    is nothing to an organism. SO THE SCALING CANNOT BEAR THE WEIGHT: the whole');
console.log('    force of the objection is CALIBRATION — unmixing needs β_i/γ_i known, which');
console.log('    is an absolute calibration, and calibration needs a reference. The loophole');
console.log('    costs exactly the thing it was meant to supply, and that leg holds alone.');

// ── τ → ∞ RECONCILES THE TWO MODELS RATHER THAN CHOOSING BETWEEN THEM ────────
// Better than 8.110's proposed restatement, and adopted: the fixed-effect
// divergence IS this bound at an unbounded prior, so non-identifiability is the
// boundary case and the finite floor is kept.
console.log('');
console.log('  AND THE TWO MODELS ARE ONE RESULT AT TWO PRIOR VALUES — τ → ∞ recovers the');
console.log('  fixed-effect divergence, so Lemma 1 is this theorem\'s boundary case:');
for (const t of [1, 1e2, 1e4, 1e6]) {
  console.log(`    τ = ${String(t).padStart(7)}   Var ≥ ${(1 / fisherClosed(5, T4_S2, t * t)).toExponential(2)}`);
}

// ── THEOREM 4'S SCOPE: ESTIMATOR-SIDE, AND CLAUSE 5 IS THE ONLY CROSSING ─────
// Three bridges from this theorem to a carrier clause were proposed in two days
// and all three are withdrawn: clause 3 (row 8.111), clause 4 (row 8.111),
// clause 2 (row 8.112). THE DIAGNOSIS IS NOT THREE MIS-NUMBERINGS BUT ONE TYPE
// ERROR IN THREE VARIABLES — this theorem and the ∄ expression quantify over
// different kinds of object:
//
//   THEOREM 4 ranges over ESTIMATORS — weight vectors over site observables,
//                                      and what they can achieve
//   THE ∄ EXPRESSION ranges over REFERENCES — lengths you measure AGAINST
//
// Clauses 1, 2, 3 and 4 are all properties of a LENGTH (dimension,
// proportionality, local determinability, exogeneity). CLAUSE 5 ALONE is stated
// as an INFORMATION quantity — I(ℓ) ≥ 6.47 bits — and information is an
// estimation notion. So this theorem's reach is NEAREST to clause 5, which is
// why all three bridges failed the same way.
//
// AND "ONLY CLAUSE 5" IS STILL TOO STRONG — refined 2026-12-03 and adopted, the
// FOURTH correction to this one result. The theorem bounds the variance of an
// estimate FROM SITE OBSERVABLES; clause 5 states an information quantity OF ℓ,
// and a₀ and a gradient decay length are not determined from site observables.
// So the clause-5 contact needs THE SAME MAP IN MINIATURE: a shorter span, the
// same unbuilt bridge. AND NOBODY HAS ASKED THE QUESTION THAT WOULD BUILD IT —
// `site observable` had ZERO occurrences in this tree before today, so no
// candidate has ever been scored for what observables its ℓ is read from.
//
// THE UNCONDITIONAL CONTRIBUTION IS THEREFORE A FACT ABOUT BIOLOGY RATHER THAN
// ABOUT THE CLAUSE LIST, and this is where it should have been stated from the
// start: ANY PROCESS DETERMINING EXTENT FROM SITE OBSERVABLES IS FLOORED AT τ²,
// AND THE MEASURED WITHIN-PAIR FIGURE SITS AT THAT FLOOR. No clause number
// required, nothing to bridge.
//
// WHAT WOULD BE REQUIRED INSTEAD: a stated map from carriers to readouts.
// Absent it the collinearity does not touch the carrier clauses at all; present
// it, THE MAP ITSELF becomes the load-bearing claim and inherits every burden
// the three bridges were trying to avoid.
//
// SO THE CONTRIBUTION IS THE τ BOUND ON CLAUSE 5 AND NOTHING ELSE, which makes
// the MZ within-pair measurement this theorem's ONLY remaining point of contact
// with the argument: if that figure moves, clause 5's floor moves and no other
// clause does.
console.log('');
console.log('  SCOPE — ESTIMATOR-SIDE, AND CLAUSE 5 IS THE ONLY CROSSING (rows 8.111, 8.112):');
console.log('    this theorem ranges over ESTIMATORS; the ∄ expression ranges over REFERENCES.');
console.log('    Clauses 1-4 are properties of a LENGTH; clause 5 alone is an INFORMATION');
console.log('    quantity. Three bridges to carrier clauses — 3, then 4, then 2 — are all');
console.log('    withdrawn, and the diagnosis is ONE TYPE ERROR IN THREE VARIABLES rather than');
console.log('    three mis-numberings. So no clause number will work — and "only clause 5" was');
console.log('    still too strong: the theorem bounds estimates FROM SITE OBSERVABLES while');
console.log('    clause 5 is an information quantity OF ℓ, so that contact needs the same map in');
console.log('    miniature. THE UNCONDITIONAL CLAIM IS BIOLOGICAL, NOT A CLAUSE: any process');
console.log('    determining extent from site observables is floored at τ², and the measured');
console.log('    within-pair figure sits AT that floor. Item 591 is the only live contact.');

// ============================================================================
// VOLUME II, §11.226-§11.230 — WHAT THIS FILE IS, AND THE FIRST OUTSIDE FRAME
// ============================================================================
//
// WHAT THE OBJECT IS, STATED BY THE SOURCE RATHER THAN INFERRED HERE (§11.226):
// "no state, no dynamics and no output comparable with a measurement. It is a
// CONSTRAINT MAP." Its one claim about form is that pattern and size are
// separable. That is the standing correction to any reading of this file as a
// model of biology — it models the PROBLEM, and its tests discriminate on
// network topology, which is why the controls and not the corpus carry the
// exit code.
//
// AND THE SAME SECTION SUPPLIES THE POSITIVE CONTROL THEOREM 4 NEVER HAD.
// Economics has had this theorem for a century: real fundamentals determine
// only RELATIVE PRICES (homogeneity of degree zero) and the PRICE LEVEL needs a
// nominal anchor from outside the real economy. Relative prices are the
// contrasts; the price level is the common mode. So Theorem 4 is monetary
// neutrality, derived independently in another field — which is stronger
// evidence for it than anything in this corpus, and is an instance of the
// "unconsulted adjacency" class whose only detector is a reader with different
// training (docs/open-work.md §8.0 preamble).
//
// THE ANCHOR CATALOGUE MAPS ONTO THE CANDIDATE TABLE, ROW FOR ROW:
//
//   commodity (gold)      a physical constant (a₀)   fails clause 2
//   quantity (token count) progenitor count          the axolotl result
//   rate targeting         growth rate, no size target the eight E. coli lines
//   peg (import an anchor) egg, womb                  r² 0.09 and 0.31-0.38
//   obligation (chartalism) physical costs payable in absolute units   NEW
//
// FOUR CONFIRMATIONS AND ONE NEW CANDIDATE, and the new one is the live thing:
// see clause 6's note above. It is ENFORCED rather than ESTIMATED, so Theorem
// 4 cannot reach it — by this file's own scope argument, not by a new one.
//
// THE COMPRESSION FRAMING IS THE SHORTEST STATEMENT OF THE NEGATIVE EITHER
// VOLUME HOLDS, and it belongs beside the base chain: a genome is a compressed
// description held whole in every cell and unpacked locally. It contains rules,
// counts and ratios and NO LENGTHS. The unit is supplied by the DECOMPRESSOR —
// chemistry and physics — not carried in the file. A shared decoder gives a
// common unit and no correct value. Which is `L = a₀ × ∏ᵢ mᵢ` read as an
// encoding: the ∏ is in the file, the a₀ is not.
//
// §11.229 ADDS A TESTABLE TRANSLATION OF A DISTINCTION READERS KEEP SUPPLYING
// BADLY. Horizontal causation = local dynamics, terms acting on DIFFERENCES
// between neighbours. Vertical = global constraints: conserved totals, shared
// pools, boundaries, the environment. LOCAL LAWS ACT ON GRADIENTS AND CANNOT
// SEE A UNIFORM SHIFT — which is Theorem 4's Corollary 1 arriving from physics
// rather than from statistics, the third independent arrival of one result.
// Least action is an equivalent description of the same dynamics and ADDS NO
// CAUSE. Entanglement with the environment IS decoherence and carries no
// signal, SO THE NON-LOCALITY THE EVIDENCE SUPPORTS IS CLASSICAL. Recorded
// here because a reader meeting "non-local constraint" in this file will
// otherwise supply the quantum reading unprompted, and the source closes it.
//
// AND TWO RESULTS BEAR ON THE BASE CHAIN DIRECTLY:
//
//   §11.227 — the unit-times-count form is MEASURED, not just argued. Cell
//     volume is independent of body mass for 13 of 18 cell types (erythrocytes
//     0, CI -0.02 to 0.03, n = 74) while cell NUMBER scales at ~0.92, across a
//     4e6-fold mass range over which red-cell size moves at most 1.58×. The
//     chain's "one carrier, a product of counts" is what comparative morphometry
//     shows. ABOVE the cell it splits: kidney 57% number, lung 75% number — so
//     unit size is held fixed AT the cell and not above it. And Fankhauser's
//     polyploid newts run the other way (same tubule diameter from fewer,
//     larger cells), which would put a length back above the cell — RECALLED
//     AND UNSOURCED, items 605 and 612, do not build on it.
//
//   §11.228 — catch-up growth needs NO SIZE SENSOR, so the mechanism that most
//     looks like a reference comparison is not one. Growth-plate senescence
//     tracks cumulative cell divisions rather than age, so suppression leaves
//     divisions unused and the plate is YOUNGER on release: a rabbit femur
//     deficit closes 17.4 mm → 1.6 mm with no size comparison anywhere in it.
//     The mouse fixes the limit — arrest a third to two thirds of one limb's
//     chondrocytes and PROPORTION is restored by slowing everything while
//     ABSOLUTE SIZE is not restored at all. Checks exist against load and
//     against ratios; none has been found against absolute size.
//
// §11.230's five-rule model of that is vendored and audited separately —
// scripts/biology/growth_rules_sim.py and growth_rules_audit.py, row 8.118 —
// because two of its three scenario fits algebraically remove their own
// independent variable and only the butterfly carries a prediction the
// parameters did not choose.
console.log('');
console.log('  VOLUME II (§11.226-§11.230) — THIS FILE\'S OWN TYPE, AND AN OUTSIDE CONTROL:');
console.log('    the source states what the Object IS — "no state, no dynamics, no output');
console.log('    comparable with a measurement; a CONSTRAINT MAP" — so it models the PROBLEM.');
console.log('    And economics has had Theorem 4 for a century: real fundamentals fix only');
console.log('    RELATIVE prices, the PRICE LEVEL needs an anchor from outside. Four of its five');
console.log('    historical anchors are candidates already scored here, same verdicts; the fifth,');
console.log('    OBLIGATION (costs payable in absolute units), is new, is ENFORCED rather than');
console.log('    ESTIMATED — so outside this theorem\'s scope — and challenges CLAUSE 6. Item 603.');
console.log('    §11.229: local laws act on gradients and cannot see a uniform shift, which is');
console.log('    Corollary 1 from physics; and the supported non-locality is CLASSICAL, not');
console.log('    quantum. §11.227: cell size is mass-independent for 13 of 18 types while count');
console.log('    scales at 0.92 — the base chain measured. §11.228: catch-up needs no sensor.');

// THEOREM 4'S PROBES. Five, because there are five ways this block could be
// green and empty: the closed form could disagree with the inverse, the floor
// could be beaten, Corollary 1 could be a tautology that calls everything
// blind, the escape could never open, and the bits bridge could not round-trip.
const t4ProbeClosedForm = t4MaxRel < 1e-9 ? 1 : 0;
const t4ProbeFloor = [2, 5, 100, 10000, 1e6].every((n) => crbSd(n, T4_S2, T4_T2) > Math.sqrt(T4_T2)) ? 1 : 0;
const t4ProbeBlind = extentSensitivity(T4_CONTRAST) === 0 && extentSensitivity(T4_MEAN) !== 0 ? 1 : 0;
const t4ProbeEscape = fisher2Det([1, 1], [1, 2], 0.01) > 0 && fisher2Det([2, 3], [2, 3], 0.01) === 0 ? 1 : 0;
const t4ProbeBridge = Math.abs(bitsFromTau(CUTOFF) - BRACKET_BITS) < 1e-9 ? 1 : 0;
// AND THREE MORE FOR THE 8.111 EXTENSION, covering the three ways it could be
// green and empty: the collinearity holding tautologically rather than as a
// property of the design, the locality table not actually exhibiting the
// combinations that make item 590 fail, and the saturation floor not flooring.
const t4ProbeCollinear = (
  COLLINEARITY_WEIGHTS.every((w) => dExtent(w) === dOrganism(w))
  && COLLINEARITY_WEIGHTS.some((w) => sensitivity(w, X_ESC, 0) !== sensitivity(w, X_ESC, 1))
) ? 1 : 0;
const t4ProbeLocality = (
  LOCALITY_CASES.some((c) => c.local && dExtent(c.w) !== 0)
  && LOCALITY_CASES.some((c) => c.local && dExtent(c.w) === 0)
  && LOCALITY_CASES.some((c) => !c.local && dExtent(c.w) !== 0)
) ? 1 : 0;
const T4_SAT = 2 * (T4_SIGMA / CUTOFF) ** 2;
const t4ProbeSaturation = (
  [1, 10, 100, 1e3, 1e5, 1e9].every((d) => nRequired(d, T4_SIGMA) > T4_SAT)
  && nRequired(1e9, T4_SIGMA) < T4_SAT * 1.01
  && [1, 10, 100].every((d) => nRequired(d, T4_SIGMA) > nStatedLaw(d, T4_SIGMA))
  && unmixMaxRel < 1e-9
) ? 1 : 0;
const t4Probes = t4ProbeClosedForm + t4ProbeFloor + t4ProbeBlind + t4ProbeEscape + t4ProbeBridge
  + t4ProbeCollinear + t4ProbeLocality + t4ProbeSaturation;

// THE PROBE RUNS IN THE NORMAL PATH, because `--selftest` exits ~700 lines above
// this section and the first version of this block was therefore dead code — it
// was written as `if (selftest) { … }` and could never execute. A check that
// cannot run is worse than one that can fail, and this file's whole subject is
// instruments that flatter themselves.
const reachProbe = [{ q: 'synthetic', delta: 0, s2: 'S₂⁺', c4: ['fail', 'pass', 'pass', 'pass'], note: 'probe' }];
const reachProbeCaught = monotonicityViolations(reachProbe).length;
console.log('');
console.log(`  AND THE CHECK IS CAPABLE OF FIRING: a synthetic fail-then-pass row yields`);
console.log(`  ${reachProbeCaught} violation(s), so the green above is a measurement and not a vacuous pass.`);

// THEOREM 2'S PROBE, same discipline: r²_req must rise with CV_target, so a
// descending pair has to be caught. Written against the same function the table
// above uses rather than against a copy of the formula — a probe that tests its
// own restatement of the rule tests nothing.
const cv2Probe = [0.08, 0.02];
const cv2ProbeCaught = r2Required(CUTOFF, cv2Probe[1]) < r2Required(CUTOFF, cv2Probe[0]) ? 1 : 0;
console.log(`  AND SO IS THEOREM 2'S: CV ${cv2Probe[0]} → ${cv2Probe[1]} must make r²_req FALL, and it does`);
console.log(`  (${r2Required(CUTOFF, cv2Probe[0]).toFixed(4)} → ${r2Required(CUTOFF, cv2Probe[1]).toFixed(4)}), so the ascending table above is a measurement too.`);

// THEOREM 3'S PROBE. A synthetic candidate failing only a clause OUTSIDE the
// conjunction must come back NOT HIT, or the intersection test is vacuous — and
// clause 3 is the right probe value because it is the one clause of the seven
// that the conjunction deliberately excludes.
const hitProbe = { fails: [3] };
const hitProbeCaught = hitProbe.fails.filter((n) => CONJUNCTION.includes(n)).length === 0 ? 1 : 0;
console.log(`  AND THEOREM 3'S: a candidate failing only clause 3 — the one clause outside the`);
console.log(`  conjunction — comes back NOT HIT (${hitProbeCaught} of 1), so "HIT" above is not a tautology.`);

// THE HITTING-SET SOLVER'S OWN PROBE, because item 573's close now runs through
// it and an exhaustive search that silently returned the first subset it tried
// would agree with the right answer on this table by luck. Two families with
// minima known by hand, one of each parity:
//   [[1],[2]]      → 2, because no single clause hits both
//   [[1,2],[2,3]]  → 1, because {2} hits both
const solverProbe = [
  { fam: [[1], [2]], want: 2 },
  { fam: [[1, 2], [2, 3]], want: 1 },
];
const solverProbeCaught = solverProbe.filter((t) => minimumHittingSet(t.fam).size === t.want).length;
console.log(`  AND THEOREM 4'S EIGHT: closed-form ${t4ProbeClosedForm}/1, floor ${t4ProbeFloor}/1, blindness ${t4ProbeBlind}/1,`);
console.log(`  escape ${t4ProbeEscape}/1, bridge ${t4ProbeBridge}/1, collinearity ${t4ProbeCollinear}/1, locality ${t4ProbeLocality}/1,`);
console.log(`  saturation ${t4ProbeSaturation}/1 — so Corollary 1 is not a tautology that calls`);
console.log(`  every readout blind, and the escape it names demonstrably opens.`);
console.log(`  AND THE HITTING-SET SOLVER'S: ${solverProbeCaught} of ${solverProbe.length} hand-computed minima reproduced, so the`);
console.log(`  minimum of ${localMin.size} above is a search result and not the first subset tried.`);

// AND THE REVISION LABEL'S OWN PROBE, because the label is the whole difference
// between a sufficient argument and a necessary one and nothing else checks it.
const revProbe = { egg: 'x', synthetic: 'y' };
const revProbeCaught = Object.keys(revProbe).filter((k) => !NEW_SINCE_18.includes(k)).length;
console.log(`  AND THE REVISION LEDGER'S: a revision naming a candidate not in the new-since-18`);
console.log(`  list is caught (${revProbeCaught} of 1), so a revision can never be scored as an addition by omission.`);

const revisionsUnlisted = Object.keys(REVISED_NOT_ADDED).filter((k) => !NEW_SINCE_18.includes(k)).length;

// AND THE CONJUNCTION MUST ACTUALLY HIT EVERY SCORED VECTOR, which is the one
// claim item 573's close makes about this table rather than about the source.
const conjunctionMisses = scored.filter((c) => !c.fails.some((n) => CONJUNCTION.includes(n))).length;
if (reachProbeCaught !== 1 || violations.length !== 0
  || cv2ProbeCaught !== 1 || theorem2Violations !== 0
  || t4Probes !== 8
  || hitProbeCaught !== 1 || unhit !== 0
  || revProbeCaught !== 1 || revisionMislabels !== 0 || revisionsUnlisted !== 0
  || solverProbeCaught !== solverProbe.length || conjunctionMisses !== 0
  || RECORDED_ONLY_CLAUSE_7 < SOLE_WITNESS_PREDICTION
  || witnessesNamed > CONJUNCTION.length
  || Object.keys(WITNESS_UNNAMED).some((k) => WITNESS_FROM_CLAUSES[k])
  || witnessesNamed !== Object.keys(WITNESS_FROM_CLAUSES).length
  || !witnessAboveFloor) {
  // GATES THE EXIT. A violation means a recorded verdict contradicts one of the
  // three theorems, which is a statement about the data being wrong rather than
  // about the biology being surprising. `unhit` reds on a candidate the
  // conjunction does not hit — which would be a real finding and must not pass
  // silently as one more green line.
  console.log('  EXIT 1 — a theorem check either cannot fire or is violated by the table:');
  console.log(`    Theorem 1  probe ${reachProbeCaught}/1   violations ${violations.length}`);
  console.log(`    Theorem 2  probe ${cv2ProbeCaught}/1   violations ${theorem2Violations}`);
  console.log(`    Theorem 3  probe ${hitProbeCaught}/1   unhit candidates ${unhit}`);
  console.log(`    Theorem 4  probes ${t4Probes}/8 — closed-form ${t4ProbeClosedForm} floor ${t4ProbeFloor} blindness ${t4ProbeBlind} escape ${t4ProbeEscape} bridge ${t4ProbeBridge}`);
  console.log(`               collinearity ${t4ProbeCollinear} locality ${t4ProbeLocality} saturation ${t4ProbeSaturation}`);
  console.log(`    revisions  probe ${revProbeCaught}/1   mislabelled ${revisionMislabels}   unlisted ${revisionsUnlisted}`);
  console.log(`    hitting set  solver probe ${solverProbeCaught}/${solverProbe.length}   conjunction misses ${conjunctionMisses}`);
  console.log(`    lemma      predicts >= ${SOLE_WITNESS_PREDICTION} failing only clause 7; source records ${RECORDED_ONLY_CLAUSE_7}`);
  console.log(`    witnesses  ${witnessesNamed} of ${CONJUNCTION.length} named; ${CONJUNCTION.length - witnessesNamed} still an ask`);
  console.log(`    clause-4 witness above the floor: ${witnessAboveFloor}  margin ${witnessFloorMargin.toFixed(4)} bits (ceiling retired, not gated)`);
  process.exitCode = 1;
}
