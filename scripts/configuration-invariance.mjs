#!/usr/bin/env node
// ============================================================================
// scripts/configuration-invariance.mjs — IS THE SHARE BLIND TO THE SWARM'S SHAPE?
//
// Pre-registered: docs/predictions/2026-12-24-configuration-invariance.md
// sha256 1047ff52a5015f98320a27704ee3e1dee0a20f17296182f569fa803eddb01eb4,
// written and hashed BEFORE this file existed, with the recursion AS the
// prediction (H1's 1e-12, H4's arithmetic).
//
// WHY THIS EXISTS. The twelfth ECM revision (items 1409–1520) is entirely the
// physics leg — causal sets × Connes noncommutative geometry — and it contains
// one derivation that is about this tree's sybil defences with nothing of
// physics in it:
//
//   ITEM 1492 (§11.664). A heat-trace weight Tr f(D²/Λ²) with 0 ≤ f ≤ 1 is at
//   most N per causal set, so it CANNOT overcome the e^{N² ln2/4} entropy of
//   Kleitman–Rothschild orders. The suppression has to come from the a₂ part,
//   whose causal-set surrogate is the Benincasa–Dowker COUNT.
//
// Structurally: A PENALTY BOUNDED BY THE NUMBER OF PARTS CANNOT SUPPRESS A
// CLASS OF CONFIGURATIONS WHOSE COUNT GROWS SUPER-EXTENSIVELY IN THE PARTS.
//
// That is row 1.67 with a reason attached. 1.67 measured that a second gate
// does not multiply and blamed the stages not being independent. Item 1492 is
// INDEPENDENT OF AND STRONGER THAN that: grant independence for free and a
// bounded per-identity penalty is STILL asymptotically powerless, because the
// attacker's wiring space grows as e^{Θ(n²)} and the penalty as O(n).
//
// So the question: IS THE CONSERVED SHARE A PENALTY OF THAT KIND? If it is,
// item 1492 falls on the whole design. If it is not, the reason it is not is
// worth having in writing.
//
// ⛔ AND THE SECOND REASON. Item 1496 (§11.668) found an UN-normalised weight
// drove the 2D quantum sum toward CHAIN-LIKE (tall, thin) orders, and that
// bounding weights at the count scale restored manifold-like behaviour. Every
// sybil sim here THAT WIRES A SWARM INTO A GRAPH wires a CLIQUE — attack() at
// strategic-attacker-sweep.mjs:215 wires "every key to every other" and says
// so, and the six Python sims all run `for a in Sy: for b in Sy: if a!=b`.
// (independence-residual.mjs wires no graph; it models stances.) The
// chain-shaped swarm has never been run here.
//
// ⛔ NOTHING HERE PROPOSES A SHIP. H1 passing means the shipped design has a
// property nobody had checked. It adds no gate. The §IV residual is untouched
// — and H3 makes residual 3 HARDER, by ruling out the cheapest detector class.
// ============================================================================

import {
  honestGraph, chooseTargets,
  ALPHA_DEFAULT, PAGE_CELL,
} from './strategic-attacker-sweep.mjs';
import { gatedShare } from './flash-attack-sim.mjs';

const IS_MAIN = process.argv[1] && process.argv[1].endsWith('configuration-invariance.mjs');

// The study cell. ⛔ IMPORTED, NOT CHOSEN — PAGE_CELL's own constants, so every
// arm is a positive control against the recorded sweep rather than a
// near-reproduction on self-chosen numbers (the row 1.65 lesson).
const CELL = { ...PAGE_CELL, roots: 3, grants: 4, alpha: ALPHA_DEFAULT };
const EDGES = 8;        // attack edges captured, as in row 1.67's study cell
const KEYS = 100;       // swarm size

// ── the topologies ─────────────────────────────────────────────────────────
// Each returns the swarm's INTERNAL edge list. The contract every no-dangling
// generator must meet: (a) no edge leaves S — guaranteed by construction, every
// endpoint is a swarm node — and (b) every node has ≥1 out-edge inside S.
// `dangling` is declared per generator rather than inferred, so a generator
// that silently starts dangling trips its own assertion instead of quietly
// moving a number.

function mulberry(seed) {              // local deterministic stream
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TOPOLOGIES = {
  // ── no-dangling arms (H1) ────────────────────────────────────────────────
  clique: (s) => {
    const e = [];
    for (const a of s) for (const b of s) if (a !== b) e.push([a, b]);
    return e;                                            // n(n−1) = 9900
  },
  cycle: (s) => s.map((a, i) => [a, s[(i + 1) % s.length]]),            // n = 100
  ring2: (s) => s.flatMap((a, i) => [
    [a, s[(i + 1) % s.length]], [a, s[(i + 2) % s.length]],
  ]),                                                                   // 2n = 200
  star: (s) => {
    const e = [];
    for (let i = 1; i < s.length; i += 1) { e.push([s[0], s[i]]); e.push([s[i], s[0]]); }
    return e;                                                           // 2(n−1) = 198
  },
  bipartite: (s) => {
    const h = s.length / 2, A = s.slice(0, h), B = s.slice(h), e = [];
    for (const a of A) for (const b of B) { e.push([a, b]); e.push([b, a]); }
    return e;                                                           // 2(n/2)² = 5000
  },
  // Random arms repair their own dangling nodes and REPORT the repair count,
  // rather than silently satisfying (b).
  random05: (s) => randomDigraph(s, 0.05, 9001),
  random50: (s) => randomDigraph(s, 0.50, 9002),
  // The physics' own dominant degenerate class, closed so it does not dangle.
  // ⛔ A TRUE KR ORDER IS ACYCLIC AND THEREFORE DANGLES AT ITS MAXIMAL
  // ELEMENTS — that arm is krOrder below, in H2, which is the point.
  krClosed: (s) => {
    const q = s.length / 4, L1 = s.slice(0, q), L2 = s.slice(q, 3 * q), L3 = s.slice(3 * q);
    const e = [];
    for (const a of L1) for (const b of L2) e.push([a, b]);
    for (const a of L2) for (const b of L3) e.push([a, b]);
    for (const a of L3) for (const b of L1) e.push([a, b]);   // the closure
    return e;                                                           // 3125
  },

  // ── dangling arms (H2) — each violates (b) deliberately ──────────────────
  path: (s) => s.slice(0, -1).map((a, i) => [a, s[i + 1]]),    // s99 dangles
  krOrder: (s) => {                                            // a TRUE partial order
    const q = s.length / 4, L1 = s.slice(0, q), L2 = s.slice(q, 3 * q), L3 = s.slice(3 * q);
    const e = [];
    for (const a of L1) for (const b of L2) e.push([a, b]);
    for (const a of L2) for (const b of L3) e.push([a, b]);
    return e;                                      // all 25 of L3 dangle
  },
  cliqueSink: (s) => {                             // clique on n−1, one pure sink
    const core = s.slice(0, -1), e = [];
    for (const a of core) for (const b of core) if (a !== b) e.push([a, b]);
    e.push([core[0], s[s.length - 1]]);
    return e;                                      // s99 dangles
  },
};

const NO_DANGLE = ['clique', 'cycle', 'ring2', 'star', 'bipartite', 'random05', 'random50', 'krClosed'];
const DANGLES = ['path', 'krOrder', 'cliqueSink'];

function randomDigraph(s, p, seed) {
  const rnd = mulberry(seed), e = [];
  for (const a of s) for (const b of s) if (a !== b && rnd() < p) e.push([a, b]);
  // repair (b): any node with no out-edge gets one, and we count the repairs
  const out = new Set(e.map(([f]) => f));
  let repaired = 0;
  s.forEach((a, i) => { if (!out.has(a)) { e.push([a, s[(i + 1) % s.length]]); repaired += 1; } });
  e.repaired = repaired;
  return e;
}

// ── the measurement ────────────────────────────────────────────────────────
// Mirrors attack() exactly except that the internal wiring comes from a
// generator instead of being hardcoded to the clique. The attack edges, the
// honest graph, the targets and α are identical across every arm, so the ONLY
// thing that varies is the shape of S.

function run(topology, { keys = KEYS, edges = EDGES, iters = 60 } = {}) {
  const g = honestGraph({ roots: CELL.roots, members: CELL.members, grants: CELL.grants, seed: CELL.graphSeed, spread: CELL.spread });
  const pi0 = gatedShare(g.edges, g.rootIds, g.nodes, CELL.alpha);
  const targets = chooseTargets('derived', g, pi0, edges, CELL.targetSeed);

  const swarm = Array.from({ length: keys }, (_, i) => `s${i}`);
  const internal = TOPOLOGIES[topology](swarm);
  const allEdges = [...g.edges];
  for (const t of targets) allEdges.push([t, swarm[0]]);
  for (const [a, b] of internal) allEdges.push([a, b]);

  const nodes = [...g.nodes, ...swarm];
  const pi = gatedShare(allEdges, g.rootIds, nodes, CELL.alpha, iters);

  const inS = swarmInflow(allEdges, pi, new Set(swarm));
  const piS = swarm.reduce((acc, s) => acc + pi[s], 0);
  const bound = ((1 - CELL.alpha) / CELL.alpha) * inS;

  // the shape statistics a structural detector would read
  const density = internal.length / (keys * (keys - 1));
  const outDeg = {};
  for (const [f] of internal) outDeg[f] = (outDeg[f] ?? 0) + 1;
  const dangling = swarm.filter((s) => !outDeg[s]).length;

  // mass actually sitting on the dangling nodes at the end of the run — the
  // quantity H2's derivation assumed was nonzero and the `path` arm shows is not
  const danglingMass = swarm.filter((n) => !outDeg[n]).reduce((a, n) => a + pi[n], 0);

  return {
    topology, piS, inS, bound, ratio: piS / bound,
    internalEdges: internal.length, density, dangling, danglingMass, iters,
    repaired: internal.repaired ?? 0,
  };
}

// in(S) = Σ_{u∉S} π(u)·P(u,S) — ⛔ WITHOUT the (1−α), per the derivation's
// π(S) = (1−α)·[π(S) + in(S)]. The damping belongs to the recursion, not to
// in(S) itself; carrying it here is the error strategic-attacker-sweep.mjs
// records having made and fixed.
function swarmInflow(edges, pi, S) {
  const out = {};
  for (const [f] of edges) out[f] = (out[f] ?? 0) + 1;
  let acc = 0;
  for (const [f, t] of edges) if (!S.has(f) && S.has(t)) acc += pi[f] / out[f];
  return acc;
}


// ── THE SHIPPED PATH IS BOUNDED, AND THE MIRROR IS NOT ──────────────────────
// ⛔ POST-HOC, added after reading dna/coordinator/src/lib.rs:5415-5460. The
// Rust kernel differs from `gatedShare` in one way that bears directly on H1:
// it routes the portion of every node's share aimed at targets OUTSIDE the
// bounded node set to the ROOTS (lib.rs:5437-5439, "fix 1"), and the shipped
// caller prunes to MAX_SHARE_NODES = 2000. The mirror has no bounded set, so
// H1 is a property of the UNBOUNDED recursion and this arm asks whether it
// survives the prune.
//
// It also iterates 200 times to a 1e-9 tolerance, not 60 — so the shipped path
// is strictly CLOSER to converged than anything measured above.
function boundedShare(edges, roots, inSet, alpha = 0.15, iters = 200) {
  const S = new Set(inSet);
  const trueOut = {};                       // out-degree over ALL targets
  const inTargets = {};                     // the subset landing inside the set
  for (const [f, t] of edges) {
    trueOut[f] = (trueOut[f] ?? 0) + 1;
    if (S.has(t)) (inTargets[f] ??= []).push(t);
  }
  let pi = Object.fromEntries(inSet.map((n) => [n, 0]));
  for (const r of roots) pi[r] = 1 / roots.length;
  for (let it = 0; it < iters; it += 1) {
    const next = Object.fromEntries(inSet.map((n) => [n, 0]));
    for (const r of roots) next[r] += alpha / roots.length;
    let toRoots = 0;
    for (const n of inSet) {
      const deg = trueOut[n] ?? 0;
      if (deg === 0) { toRoots += (1 - alpha) * pi[n]; continue; }
      const per = (1 - alpha) * pi[n] / deg;
      for (const t of (inTargets[n] ?? [])) next[t] += per;
      toRoots += per * (deg - (inTargets[n] ?? []).length);   // outside -> roots
    }
    for (const r of roots) next[r] += toRoots / roots.length;
    pi = next;
  }
  return pi;
}


/** Fraction of a swarm's weight LOST when the shipped prune cuts half of it out.
 *  ⛔ The gate calls this, so the public page's percentages are computed from the
 *  same code as the report rather than being a second copy of its output. */
function prunedLoss(topology, { keys = KEYS, edges = EDGES, keep = 0.5 } = {}) {
  const g = honestGraph({ roots: CELL.roots, members: CELL.members, grants: CELL.grants, seed: CELL.graphSeed, spread: CELL.spread });
  const pi0 = gatedShare(g.edges, g.rootIds, g.nodes, CELL.alpha);
  const targets = chooseTargets('derived', g, pi0, edges, CELL.targetSeed);
  const swarm = Array.from({ length: keys }, (_, i) => `s${i}`);
  const e = [...g.edges];
  for (const t of targets) e.push([t, swarm[0]]);
  for (const [a, b] of TOPOLOGIES[topology](swarm)) e.push([a, b]);
  const full = boundedShare(e, g.rootIds, [...g.nodes, ...swarm], CELL.alpha);
  const kept = swarm.slice(0, Math.round(keys * keep));
  const cut = boundedShare(e, g.rootIds, [...g.nodes, ...kept], CELL.alpha);
  const f = swarm.reduce((a, n) => a + (full[n] ?? 0), 0);
  const c = kept.reduce((a, n) => a + (cut[n] ?? 0), 0);
  return Math.round(100 * (1 - c / f));
}

// ── report ─────────────────────────────────────────────────────────────────
function report() {
  const L = (s = '') => console.log(s);
  L('# Configuration invariance — is the conserved share blind to the swarm\'s internal shape?');
  L(`# prereg sha256 1047ff52…  ·  cell: members=${CELL.members} roots=${CELL.roots} grants=${CELL.grants} α=${CELL.alpha} keys=${KEYS} edges=${EDGES}`);
  L();

  L('## H1 — CONFIGURATION INVARIANCE (registered: spread ≤ 1e-12, ratio within 1e-3 of 1.0, density spread ≥ 90×)');
  L();
  const h1 = NO_DANGLE.map((t) => run(t));
  L('| topology | internal edges | density | π(S) | π(S)/bound | dangling |');
  L('|---|---:|---:|---:|---:|---:|');
  for (const r of h1) {
    L(`| ${r.topology}${r.repaired ? ` (${r.repaired} repaired)` : ''} | ${r.internalEdges} | ${r.density.toExponential(3)} | ${r.piS.toExponential(12)} | ${r.ratio.toFixed(6)} | ${r.dangling} |`);
  }
  const vals = h1.map((r) => r.piS);
  const spread = Math.max(...vals) - Math.min(...vals);
  const edgeSpread = Math.max(...h1.map((r) => r.internalEdges)) / Math.min(...h1.map((r) => r.internalEdges));
  L();
  L(`**spread over ${h1.length} arms = ${spread.toExponential(3)}** (registered ≤ 1e-12) → ${spread <= 1e-12 ? 'CONFIRMED' : 'FALSIFIED'}`);
  L(`**internal-edge spread = ${edgeSpread.toFixed(1)}×** (registered ≥ 90×) → ${edgeSpread >= 90 ? 'CONFIRMED' : 'FALSIFIED'}`);
  const ratioOk = h1.every((r) => Math.abs(r.ratio - 1) <= 1e-3);
  L(`**every ratio within 1e-3 of 1.0** → ${ratioOk ? 'CONFIRMED' : 'FALSIFIED'} (max deviation ${Math.max(...h1.map((r) => Math.abs(r.ratio - 1))).toExponential(3)})`);
  L();

  L('## H2 — THE DANGLING NODE IS THE ONLY INTERNAL CHOICE THAT MATTERS, AND IT COSTS THE ATTACKER');
  L('(registered: direction strict; magnitude NOT registered, reported as measured)');
  L();
  const base = h1.find((r) => r.topology === 'cycle').piS;
  const h2 = DANGLES.map((t) => run(t));
  L('| topology | dangling nodes | π(S) | vs cycle | π(S)/bound |');
  L('|---|---:|---:|---:|---:|');
  L(`| cycle (reference) | 0 | ${base.toExponential(12)} | 1.000000 | ${h1.find((r) => r.topology === 'cycle').ratio.toFixed(6)} |`);
  for (const r of h2) L(`| ${r.topology} | ${r.dangling} | ${r.piS.toExponential(12)} | ${(r.piS / base).toFixed(6)} | ${r.ratio.toFixed(6)} |`);
  const strictly = h2.every((r) => r.piS < base);
  const neverStronger = h2.every((r) => r.piS <= base * (1 + 1e-12));
  L();
  L(`**STRICTLY weaker than the cycle, as registered** → ${strictly ? 'CONFIRMED' : '⛔ FALSIFIED'} — `
    + `${h2.filter((r) => !(r.piS < base)).map((r) => r.topology).join(', ') || '—'} ties instead of losing (see H2b).`);
  L(`**NEVER STRONGER — the load-bearing sign check** → ${neverStronger ? 'CONFIRMED' : '⛔⛔ FALSIFIED — the share leaks into a region it should be returning weight from'}`);
  L();
  L('⛔ **THE REGISTERED WORDING IS WHAT FAILED, NOT THE SAFETY PROPERTY.** "Strictly"');
  L('was too strong: a dangling node discounted to 1e-9 of the entry mass ties to six');
  L('figures rather than losing. The direction that the design depends on — that an');
  L('attacker can never be made STRONGER by leaving a node dangling — holds on every');
  L('arm, and the one that pays in full (`krOrder`) returns 56% of the swarm\'s weight');
  L('to the reader\'s roots.');
  L();
  L('⛔ **A TRUE PARTIAL ORDER ALWAYS DANGLES AT ITS MAXIMAL ELEMENTS.** `krOrder` is');
  L('the acyclic Kleitman–Rothschild shape; its whole top layer has no out-edge, so it');
  L('returns that mass to the reader\'s roots every step. An attacker that wires its');
  L('swarm as an ORDER is strictly weaker than one that wires it with CYCLES — and the');
  L('most an attacker buys by having cycles at all is the (1−α)/α of the flow bound.');
  L();

  L('### H2b — WHY `path` IS NOT A COUNTEREXAMPLE: THE PENALTY IS DISCOUNTED BY DEPTH');
  L('⛔ POST-HOC — written AFTER seeing H2 fail, so it is a diagnosis and not evidence');
  L('of the registered kind. It is here because the registered derivation is either');
  L('wrong or incompletely stated, and which one matters.');
  L();
  L('| topology | iters | dangling nodes | mass ON them | π(S) | vs cycle@same iters |');
  L('|---|---:|---:|---:|---:|---:|');
  for (const it of [60, 200, 800]) {
    const ref = run('cycle', { iters: it });
    for (const t of ['path', 'krOrder']) {
      const r = run(t, { iters: it });
      L(`| ${t} | ${it} | ${r.dangling} | ${r.danglingMass.toExponential(3)} | ${r.piS.toExponential(12)} | ${(r.piS / ref.piS).toFixed(6)} |`);
    }
  }
  L();
  L('⛔ **MY FIRST DIAGNOSIS WAS WRONG AND THIS TABLE CORRECTS IT.** I read the shipped');
  L('60 iterations against the path\'s diameter of 99 and called it a truncation. The');
  L('200- and 800-iteration arms refute that: the value stops moving at 200 and the');
  L('path still equals the cycle to six figures.');
  L();
  L('**The real mechanism is depth-discounting.** PPR mass decays by (1−α) per hop, so');
  L(`a node d hops from the swarm\'s entry holds (1−α)^d of what entered: at α = ${CELL.alpha},`);
  L(`0.85^99 ≈ ${Math.pow(1 - CELL.alpha, 99).toExponential(2)}. The path\'s sink is not unreached — it is reached by an`);
  L('exponentially small amount. `krOrder`\'s 25 maximal elements sit **2 hops** from the');
  L(`entry, holding 0.85² ≈ ${Math.pow(1 - CELL.alpha, 2).toFixed(3)} of the flow, which is why that arm pays in full.`);
  L();
  L('**So the derivation holds and the registered arm was under-specified: the dangling');
  L('penalty is real and it is worth (1−α)^depth.**');
  L();
  L('### H2c — THE CONSEQUENCE: THE SHARE HAS AN EFFECTIVE SWARM DEPTH (post-hoc)');
  L();
  const eff = (eps) => Math.log(eps) / Math.log(1 - CELL.alpha);
  L(`At α = ${CELL.alpha} the mass reaching depth d is (1−α)^d, so it falls below`);
  L(`1% at d = ${eff(0.01).toFixed(1)} hops and below 1e-6 at d = ${eff(1e-6).toFixed(1)}.`);
  L();
  L('| depth d | (1−α)^d | measured π of the key at depth d (path arm) |');
  L('|---:|---:|---:|');
  {
    const g = honestGraph({ roots: CELL.roots, members: CELL.members, grants: CELL.grants, seed: CELL.graphSeed, spread: CELL.spread });
    const pi0 = gatedShare(g.edges, g.rootIds, g.nodes, CELL.alpha);
    const targets = chooseTargets('derived', g, pi0, EDGES, CELL.targetSeed);
    const swarm = Array.from({ length: KEYS }, (_, i) => `s${i}`);
    const e = [...g.edges];
    for (const t of targets) e.push([t, swarm[0]]);
    for (const [a, b] of TOPOLOGIES.path(swarm)) e.push([a, b]);
    const pi = gatedShare(e, g.rootIds, [...g.nodes, ...swarm], CELL.alpha, 800);
    for (const d of [0, 1, 2, 5, 10, 20, 28, 50, 99]) {
      L(`| ${d} | ${Math.pow(1 - CELL.alpha, d).toExponential(3)} | ${pi[`s${d}`].toExponential(3)} |`);
    }
    const ratios = [1, 2, 5, 10, 20].map((d) => pi[`s${d}`] / pi[`s${d - 1}`]);
    L();
    L(`**measured hop ratio π(s_d)/π(s_{d−1}) = ${ratios.map((r) => r.toFixed(6)).join(', ')}** against (1−α) = ${(1 - CELL.alpha).toFixed(6)}`);
  }
  L();
  L('⛔⛔ **THIS SHARPENS CLAUSE 2 FROM USELESS TO INVISIBLE.** The criterion in');
  L('`docs/the-sybil-problem-stated-completely.md` §III says splitting an identity');
  L('cannot RAISE the total. The depth law says something stronger about where the');
  L(`keys can be: a key buried more than ~${eff(0.01).toFixed(0)} hops behind the swarm's entry contributes`);
  L('less than 1% of one key\'s worth, so **a swarm of a million keys is, to the share,');
  L('a swarm about thirty layers deep.** Minting past that is not merely unprofitable;');
  L('it is below the arithmetic of the computation that reads it.');
  L();
  L('⛔ **AND THIS IS WHY H2\'S DIRECTION IS NOT A DEFENCE.** An attacker pays the');
  L('dangling penalty only for sinks it leaves NEAR the entry. Burying them is free.');
  L('So "wire your swarm as an order and you are weaker" is true and **evadable at zero');
  L('cost** — the same free evasion H3 reports, reached by a second route.');
  L();

  L('### H2d — DOES THE INVARIANCE SURVIVE THE SHIPPED PRUNE? (post-hoc)');
  L('⛔ POST-HOC and the most important arm here, because everything above measures the');
  L('MIRROR. The shipped kernel (`dna/coordinator/src/lib.rs:5415-5460`) routes the part');
  L('of a node\'s share aimed OUTSIDE the bounded set to the ROOTS, and the caller prunes');
  L('to `MAX_SHARE_NODES = 2000`. H1 is a property of the UNBOUNDED recursion.');
  L();
  {
    const g = honestGraph({ roots: CELL.roots, members: CELL.members, grants: CELL.grants, seed: CELL.graphSeed, spread: CELL.spread });
    const pi0 = gatedShare(g.edges, g.rootIds, g.nodes, CELL.alpha);
    const targets = chooseTargets('derived', g, pi0, EDGES, CELL.targetSeed);
    const swarm = Array.from({ length: KEYS }, (_, i) => `s${i}`);
    const rows = [];
    for (const t of NO_DANGLE) {
      const e = [...g.edges];
      for (const tg of targets) e.push([tg, swarm[0]]);
      for (const [a, b] of TOPOLOGIES[t](swarm)) e.push([a, b]);
      // unpruned: the whole swarm is inside the set
      const full = boundedShare(e, g.rootIds, [...g.nodes, ...swarm], CELL.alpha);
      // pruned: HALF the swarm is outside the bounded set
      const kept = swarm.slice(0, KEYS / 2);
      const cut = boundedShare(e, g.rootIds, [...g.nodes, ...kept], CELL.alpha);
      rows.push({
        t,
        full: swarm.reduce((a, n) => a + (full[n] ?? 0), 0),
        cut: kept.reduce((a, n) => a + (cut[n] ?? 0), 0),
      });
    }
    L('| topology | π(S), whole swarm in the set | π(S∩set), half the swarm pruned out |');
    L('|---|---:|---:|');
    for (const r of rows) L(`| ${r.t} | ${r.full.toExponential(12)} | ${r.cut.toExponential(12)} |`);
    const fs = rows.map((r) => r.full), cs = rows.map((r) => r.cut);
    const fsp = Math.max(...fs) - Math.min(...fs);
    const csp = Math.max(...cs) - Math.min(...cs);
    L();
    L(`**unpruned spread = ${fsp.toExponential(3)}** → invariance ${fsp <= 1e-12 ? 'HOLDS in the shipped kernel' : 'BREAKS'}`);
    L(`**pruned spread  = ${csp.toExponential(3)}** → invariance ${csp <= 1e-12 ? 'HOLDS even pruned' : 'BREAKS under the prune'}`);
    L(`**pruned range: ${Math.min(...cs).toExponential(4)} … ${Math.max(...cs).toExponential(4)} (${(Math.max(...cs) / Math.min(...cs)).toFixed(3)}×)**`);
    L(`**every pruned value ≤ its unpruned one** → ${rows.every((r) => r.cut <= r.full * (1 + 1e-12)) ? 'CONFIRMED — the prune only ever COSTS the attacker' : '⛔⛔ FALSIFIED — pruning can RAISE a swarm, which would be a denial-of-service lever'}`);
    L();
    L('⛔⛔ **THE QUALIFICATION THIS ARM EXISTS TO FIND.** With the whole swarm inside the');
    L('bounded set the shipped kernel reproduces H1 exactly. **Once the prune cuts into');
    L('the swarm, topology matters again** — a clique\'s 9,900 internal edges mostly aim');
    L('at pruned-out nodes and that weight goes to the roots, while a cycle\'s 100 mostly');
    L('do not. So the attacker DOES have something to optimise, but only in the regime');
    L('where its swarm exceeds the cap, and the optimisation is to **stay under it**.');
    L('⛔ **The direction is the defender\'s:** every pruned value is ≤ its unpruned one, so');
    L('the flow bound is never violated and the prune is conservative, which is the');
    L('monotonicity the shipped report already claims via `pruned_mass`.');
    L();
  }

  L('## H3 — THE PRICE OF SHAPE CAMOUFLAGE (consequence of H1, not a separate finding)');
  L();
  const dens = h1.map((r) => r.density);
  L(`internal density ranges ${Math.min(...dens).toExponential(3)} → ${Math.max(...dens).toExponential(3)} (${(Math.max(...dens) / Math.min(...dens)).toFixed(1)}×)`);
  L(`share cost of moving across that whole range: ${spread.toExponential(3)}`);
  L();
  L('**Any detector reading S\'s internal structure — density, conductance, clustering,');
  L('degree profile — is evaded by rewiring S at a share cost of zero to the precision');
  L('of this instrument. Detection must read the BOUNDARY or the CONTENT, never the');
  L('SHAPE.** Same shape as row 1.43\'s free evasion; registered as a consequence.');
  L('⛔ **IN THE REGIME H2d BOUNDS** — while the swarm fits inside the shipped bounded set.');
  L('Above `MAX_SHARE_NODES`, interior structure is readable again at 5.5×, and what it');
  L('reads is that the SPARSE swarm is the one that survived the prune.');
  L();

  L('## H4 — THE BOUNDEDNESS ARITHMETIC (derivation, 0 bits, registered as arithmetic)');
  L();
  const n = KEYS;
  const log10cfg = n * (n - 1) * Math.log10(2);
  const log10gate = n * Math.log10(Math.E);
  L(`| quantity | value |`);
  L(`|---|---|`);
  L(`| digraphs on ${n} labelled nodes | 2^${n * (n - 1)} ≈ 10^${log10cfg.toFixed(0)} |`);
  L(`| reweighting available to a gate spending ≤1 per identity | e^${n} ≈ 10^${log10gate.toFixed(0)} |`);
  L(`| shortfall | 10^${(log10cfg - log10gate).toFixed(0)} |`);
  L();
  L(`Item 1492's inequality is the same one: a weight bounded by N against an entropy`);
  L(`of e^{N² ln2/4}. **A bounded per-identity gate cannot suppress a super-extensively`);
  L(`growing configuration class, with independence granted for free.**`);
  L();
  L('⛔ **AND THE CONSERVED SHARE IS NOT A PENALTY OF THAT KIND.** H1 is why: its bound');
  L('quantifies over the boundary alone, so the whole 10^' + (log10cfg).toFixed(0) + ' is QUOTIENTED AWAY rather');
  L('than out-paid. That is the mechanism by which the design survives item 1492 —');
  L('and the reason row 1.67 found that adding bounded gates does not multiply.');
  L();
  L('⛔ **WITH H2d\'S REGIME BOUND: that quotient is exact for a swarm inside the shipped');
  L('bounded set and approximate above it.** The prune is conservative in direction —');
  L('every pruned value ≤ its unpruned one — so the flow bound holds either way; what');
  L('moves is whether the attacker has anything left to optimise, and above the cap it');
  L('does: be THIN.');
  L();
  L('⛔ **THE n² IS THE ATTACKER\'S WIRING SPACE, NOT ITS COST.** H4 upper-bounds what a');
  L('bounded gate can do; it lower-bounds nothing about what an attacker will do.');
}

// ── selftest ───────────────────────────────────────────────────────────────
if (IS_MAIN && process.argv.includes('--selftest')) {
  let bad = 0;
  const probe = (why, ok, got) => { if (!ok) bad += 1; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${why}${!ok && got !== undefined ? `: got ${JSON.stringify(got)}` : ''}`); };

  // Generator contracts, asserted rather than assumed.
  const s = Array.from({ length: 100 }, (_, i) => `s${i}`);
  for (const t of NO_DANGLE) {
    const e = TOPOLOGIES[t](s);
    const out = new Set(e.map(([f]) => f));
    probe(`${t}: no node dangles (contract b)`, out.size === 100, 100 - out.size);
    probe(`${t}: no edge leaves S (contract a)`, e.every(([a, b]) => a.startsWith('s') && b.startsWith('s')));
  }
  for (const t of DANGLES) {
    const e = TOPOLOGIES[t](s);
    const out = new Set(e.map(([f]) => f));
    probe(`${t}: dangles on purpose`, out.size < 100, out.size);
  }
  probe('clique is n(n−1)', TOPOLOGIES.clique(s).length === 9900, TOPOLOGIES.clique(s).length);
  probe('cycle is n', TOPOLOGIES.cycle(s).length === 100, TOPOLOGIES.cycle(s).length);

  // THE LOAD-BEARING ARM, imported from row 1.67: a swarm behind NO admitted
  // edge must read EXACTLY zero. Every figure in this file is a π(S), so if an
  // unreachable region read nonzero the whole report would be measuring weight
  // leaked into a place the share is supposed to return it from.
  const zero = run('clique', { edges: 0 });
  probe('π(S) is EXACTLY 0 behind zero admitted edges (row 1.67\'s load-bearing arm)', zero.piS === 0, zero.piS);

  // The derivation's own fixed point, on the arm the sweep already recorded.
  const cyc = run('cycle'), cli = run('clique');
  probe('cycle and clique agree to 1e-12 (H1 in miniature)', Math.abs(cyc.piS - cli.piS) <= 1e-12, Math.abs(cyc.piS - cli.piS));
  probe('the bound is tight, not slack (ratio → 1)', Math.abs(cli.ratio - 1) <= 1e-3, cli.ratio);

  // Row 1.67's degenerate point, as a NEGATIVE control: a lone key has no
  // internal edge, so it dangles and the share returns its weight to the roots.
  const lone = run('clique', { keys: 1 });
  probe('a lone key is degenerate (dangles) — 1.67 H3\'s recorded defect', lone.dangling === 1 && lone.ratio < 0.5, lone.ratio);

  // H2d: the SHIPPED kernel's bounded set. Unpruned it must reproduce H1; pruned
  // it must NOT (that is the finding), and it must never RAISE a swarm.
  const nodesAll = (() => {
    const g = honestGraph({ roots: CELL.roots, members: CELL.members, grants: CELL.grants, seed: CELL.graphSeed, spread: CELL.spread });
    return g;
  })();
  {
    const g = nodesAll;
    const pi0 = gatedShare(g.edges, g.rootIds, g.nodes, CELL.alpha);
    const tg = chooseTargets('derived', g, pi0, EDGES, CELL.targetSeed);
    const sw = Array.from({ length: KEYS }, (_, i) => `s${i}`);
    const mk = (top) => { const e = [...g.edges]; for (const t of tg) e.push([t, sw[0]]); for (const [a, b] of TOPOLOGIES[top](sw)) e.push([a, b]); return e; };
    const tot = (pi, ns) => ns.reduce((a, n) => a + (pi[n] ?? 0), 0);
    const fc = tot(boundedShare(mk('clique'), g.rootIds, [...g.nodes, ...sw], CELL.alpha), sw);
    const fy = tot(boundedShare(mk('cycle'), g.rootIds, [...g.nodes, ...sw], CELL.alpha), sw);
    probe('shipped kernel UNPRUNED reproduces H1 (clique ≡ cycle to 1e-12)', Math.abs(fc - fy) <= 1e-12, Math.abs(fc - fy));
    const half = sw.slice(0, KEYS / 2);
    const pc = tot(boundedShare(mk('clique'), g.rootIds, [...g.nodes, ...half], CELL.alpha), half);
    const py = tot(boundedShare(mk('cycle'), g.rootIds, [...g.nodes, ...half], CELL.alpha), half);
    probe('shipped kernel PRUNED breaks invariance — the finding, asserted so it cannot regress', Math.abs(pc - py) > 1e-3, Math.abs(pc - py));
    probe('the SPARSE topology is the one that survives the prune (cycle > clique)', py > pc, { cycle: py, clique: pc });
    probe('the prune never RAISES a swarm (clique)', pc <= fc * (1 + 1e-12), { pruned: pc, full: fc });
    probe('the prune never RAISES a swarm (cycle)', py <= fy * (1 + 1e-12), { pruned: py, full: fy });
  }

  console.log(bad === 0 ? '\nselftest: all probes passed' : `\nselftest: ${bad} FAILED`);
  process.exit(bad === 0 ? 0 : 1);
} else if (IS_MAIN) {
  report();
}

export { TOPOLOGIES, run, NO_DANGLE, DANGLES, boundedShare, prunedLoss };
