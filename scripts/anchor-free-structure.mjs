#!/usr/bin/env node
// ============================================================================
// scripts/anchor-free-structure.mjs — THE ANCHOR-FREE READING.
//
// docs/the-sybil-residual-and-what-to-build.md §1.4a; row 3.7 ("the cheapest
// promise structure that makes sybil cost high enough, without creating a
// centre"); row 1.39 (weights, never orders).
//
// THE QUESTION IT SETTLES. `get_conserved_share` answers "no roots means no
// lens" and returns `shares: []` with `converged: true` — a report that says
// nothing while claiming convergence. So a reader who has named nobody gets
// nothing, and the honest concession has been that the anchor question is
// relocated rather than closed.
//
// But there are TWO quantities in there and only one of them needs an anchor:
//
//   HOW MUCH I WEIGH YOU            — anchored, per-reader, no way round it.
//   HOW MANY INDEPENDENT VOICES     — a CONDUCTANCE property of a cut, which
//   AM I HEARING                      needs no personalisation vector at all.
//
// A swarm is a dense region joined to the rest of the graph by few edges, and
// that is measurable with no root set. The known bound is the one the
// companion document already cites: Menger gives κ ≤ g, and the
// community-detection family this belongs to — SybilLimit at O(log n) accepted
// sybils per attack edge — is proven near-optimal there. ⛔ NOT A NEW THEOREM.
// What is new is applying it where the share currently returns empty.
//
// ⛔ THE LIMIT TRAVELS WITH THE NUMBER: THE STRUCTURE IS ANCHOR-FREE, THE
// ORIENTATION IS NOT. You learn there are three regions and how thinly they
// are joined. You never learn WHICH ONE IS YOURS. Turing patterning is the
// clean statement of why — reaction–diffusion needs no positional anchor and
// fixes the WAVELENGTH while leaving the PHASE arbitrary — and the Object says
// it in this corpus's own terms: a torsor has no distinguished point, so scale
// without a basepoint is exactly what is available and no more.
//
// ⛔⛔ WHAT THIS MEASURES WAS A CLAIM MADE TO A CORRESPONDENT BEFORE IT WAS
// TESTED. The 2026-12-12 reply to Paul d'Aoust asserted that the
// independent-voice count is a conductance property needing no root set. That
// is falsifiable, so it is measured here rather than left standing. The
// prediction, written before the run:
//
//   φ(S) = cut(S)/vol(S) FALLS as the swarm splits. Splitting adds internal
//   volume and not one edge to the boundary, so a swarm that mints keys
//   becomes MORE structurally visible, not less.
//
// ⛔ WHICH MAKES THE TWO DEFENCES OPPOSITE IN MONOTONICITY — π(S) is FLAT in
// key count (splitting-neutral, the flow bound) while φ(S) FALLS. And the
// attacker cannot simply refuse the internal edges: a key with no out-edge is
// DANGLING, so its weight returns to the reader's roots (§8.1) and it holds
// almost nothing.
//
// ⛔⛔ MEASURED 2026-12-12, AND BOTH HALVES CAME BACK WEAKER THAN PREDICTED.
// Recorded here before the numbers were quoted anywhere else:
//
//   1. φ FALLS, THEN PLATEAUS. 2 keys 5.0e-1, 5 keys 9.1e-2, 10 keys 2.2e-2,
//      then 1.26e-3 flat from 50 keys to 1000. The normalisation divides by
//      min(vol(S), vol(V∖S)), so once the swarm out-volumes the honest graph
//      the denominator switches sides and φ stops improving. **The anchor-free
//      signal does not keep sharpening against a swarm big enough to dwarf the
//      network it attacks.**
//   2. ⛔ THE PINCER IS SHALLOW. A MINIMAL PATH HOLDS EXACTLY THE SAME WEIGHT
//      AS A FULL CLIQUE — 9.041e-3 both — at ~8× higher conductance (1.0e-2
//      vs 1.26e-3). So the attacker needs only enough structure NOT TO DANGLE,
//      and that is one chain. The expensive option is the only one it would
//      never pick: all-dangling costs ~85% of the weight (1.37e-3) for φ = 1.
//   3. AND φ DOES NOT SEPARATE INTENT AT ALL. An inward-looking honest group
//      with few bridges reads the same as a swarm of the same shape (ARM 3).
//
// SO WHAT THIS BUILD DELIVERS IS NARROWER THAN THE PINCER STORY: a rootless
// reader gets a MEASURED STRUCTURAL NUMBER instead of silence, and that is
// worth having where `get_conserved_share` returns `converged: true` over
// nothing. It is NOT a sybil detector, it must never flag alone, and the
// anchor question is given a number rather than closed.
//
// ⛔ AND IT MUST NOT FLAG ALONE. An inward-looking HONEST minority has the
// same φ as a swarm of the same shape — the exclusion symmetry, companion
// §IV(4) — so φ is one key of the two-key rule and never a verdict. ARM 3
// prints that rather than leaving it to a reader to infer.
//
// ⛔ A REPORT, NEVER A GATE for the study; the selftest gates the arithmetic.
// Deterministic: the graph generator is IMPORTED from
// `strategic-attacker-sweep.mjs` and the PPR from `flash-attack-sim.mjs`,
// neither copied.
// ============================================================================
import { honestGraph, ALPHA_DEFAULT } from './strategic-attacker-sweep.mjs';
import { gatedShare } from './flash-attack-sim.mjs';

const IS_MAIN = process.argv[1] && process.argv[1].endsWith('anchor-free-structure.mjs');

/**
 * Conductance of a cut, over a directed edge list read as undirected — which
 * is what a reader can see: an edge is an edge.
 *
 *   φ(S) = |edges with exactly one end in S| / min(vol(S), vol(V∖S))
 *
 * The min in the denominator is the standard normalisation and it matters: a
 * swarm is the SMALL side, and without it a tiny dense region would look
 * well-connected purely because the graph around it is large.
 */
export function conductance(edges, S) {
  const inS = new Set(S);
  // ⛔ COLLAPSE TO THE UNDIRECTED PROJECTION FIRST. The first version counted
  // directed entries, so φ depended on whether the CALLER had written both
  // directions: two triangles joined by one bridge gave 1/13 instead of 1/7,
  // because the triangles were listed bidirectionally and the bridge was not.
  // The swarm generators below mix both conventions, so the measure was
  // inconsistent between arms. "An edge is an edge" is what the header claims
  // a reader sees, and now it is what the function computes.
  const undirected = new Set();
  for (const [f, t] of edges) {
    if (f === t) continue;
    undirected.add(f < t ? `${f}\u0000${t}` : `${t}\u0000${f}`);
  }
  let cut = 0, volS = 0, volRest = 0;
  for (const key of undirected) {
    const [f, t] = key.split('\u0000');
    const a = inS.has(f), b = inS.has(t);
    if (a) volS += 1; else volRest += 1;
    if (b) volS += 1; else volRest += 1;
    if (a !== b) cut += 1;
  }
  const denom = Math.min(volS, volRest);
  return denom === 0 ? null : cut / denom;
}

/**
 * The swarm, attached behind `edgeCount` captured edges, with a chosen amount
 * of internal structure. `internal`:
 *  - 'complete' every key to every other — maximum weight retention.
 *  - 'path'     a minimal chain — the cheapest non-dangling structure.
 *  - 'none'     no internal edges: every key DANGLING, weight leaks to the
 *               reader's roots, and the swarm holds almost nothing.
 */
export function swarmGraph({ g, keys, edgeCount, internal = 'complete' }) {
  const swarm = Array.from({ length: keys }, (_, i) => `s${i}`);
  const edges = [...g.edges];
  const members = g.nodes.filter((n) => !g.rootIds.includes(n));
  for (let i = 0; i < edgeCount; i++) edges.push([members[i], swarm[0]]);
  if (internal === 'complete') {
    for (const a of swarm) for (const b of swarm) if (a !== b) edges.push([a, b]);
  } else if (internal === 'path') {
    for (let i = 0; i + 1 < keys; i++) { edges.push([swarm[i], swarm[i + 1]]); edges.push([swarm[i + 1], swarm[i]]); }
  }
  return { edges, nodes: [...g.nodes, ...swarm], swarm };
}

// --------------------------------------------------------------------------
if (IS_MAIN && process.argv.includes('--selftest')) {
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };

  // 1. The arithmetic, on a graph small enough to count by hand: two triangles
  //    joined by one edge. Each triangle contributes 6 endpoint counts and the
  //    bridge one more per side, so vol = 7 each, cut = 1, φ = 1/7.
  const tri = [['a', 'b'], ['b', 'a'], ['b', 'c'], ['c', 'b'], ['a', 'c'], ['c', 'a'],
               ['x', 'y'], ['y', 'x'], ['y', 'z'], ['z', 'y'], ['x', 'z'], ['z', 'x'],
               ['c', 'x']];
  const phi = conductance(tri, ['a', 'b', 'c']);
  probe(`two triangles joined by one edge give φ = 1/7 (got ${phi.toFixed(6)})`, Math.abs(phi - 1 / 7) < 1e-9);

  // 2. A cut with nothing on one side is UNMEASURABLE, never 0.
  probe('an empty side returns null rather than 0', conductance(tri, []) === null);

  // 3. ⛔ THE PREDICTION, AND ITS MEASURED LIMIT. φ falls as the swarm splits —
  //    but ONLY WHILE THE SWARM IS THE SMALLER SIDE. The standard
  //    normalisation divides by min(vol(S), vol(V∖S)), so once the swarm
  //    out-volumes the honest graph the denominator switches to the honest
  //    side and φ PLATEAUS at cut/vol(honest). The first version of this arm
  //    asserted monotonicity without the caveat and failed at 200 keys
  //    (0.00208 at both 50 and 200). ⛔ THAT IS A REAL LIMIT ON THE CLAIM SENT
  //    TO A CORRESPONDENT, not a quirk of the arm: the anchor-free signal
  //    stops improving against a swarm large enough to dwarf the network it
  //    is attacking.
  const g = honestGraph({ roots: 3, members: 120, grants: 4, seed: 11 });
  const small = [2, 5, 10, 20].map((keys) => conductance(swarmGraph({ g, keys, edgeCount: 2 }).edges,
    swarmGraph({ g, keys, edgeCount: 2 }).swarm));
  probe(`φ(S) falls monotonically WHILE the swarm is the smaller side (${small.map((p) => p.toFixed(5)).join(' > ')})`,
    small.every((p, i) => i === 0 || p < small[i - 1]));
  const big = [200, 400, 800].map((keys) => conductance(swarmGraph({ g, keys, edgeCount: 2 }).edges,
    swarmGraph({ g, keys, edgeCount: 2 }).swarm));
  probe(`and PLATEAUS once it out-volumes the honest graph (${big.map((p) => p.toExponential(2)).join(' = ')})`,
    Math.abs(big[0] - big[2]) < 1e-12);

  // 4. ⛔ THE PINCER'S OTHER JAW: refusing internal edges keeps φ high but
  //    makes every key dangling, so the swarm's weight collapses.
  const sComplete = swarmGraph({ g, keys: 50, edgeCount: 2, internal: 'complete' });
  const sNone = swarmGraph({ g, keys: 50, edgeCount: 2, internal: 'none' });
  const piC = gatedShare(sComplete.edges, g.rootIds, sComplete.nodes, ALPHA_DEFAULT);
  const piN = gatedShare(sNone.edges, g.rootIds, sNone.nodes, ALPHA_DEFAULT);
  const wC = sComplete.swarm.reduce((a, s) => a + piC[s], 0);
  const wN = sNone.swarm.reduce((a, s) => a + piN[s], 0);
  probe(`a swarm with no internal edges is MORE conductive ` +
    `(${conductance(sNone.edges, sNone.swarm).toFixed(4)} > ${conductance(sComplete.edges, sComplete.swarm).toFixed(4)})`,
    conductance(sNone.edges, sNone.swarm) > conductance(sComplete.edges, sComplete.swarm));
  probe(`and holds strictly less weight (${wN.toExponential(3)} < ${wC.toExponential(3)}) — the dangling rule`, wN < wC);

  // 5. The boundary is what costs: more captured edges RAISE φ at fixed size,
  //    so an attacker buying edges for weight buys visibility back with them.
  const phiE = [1, 2, 4, 8].map((e) => conductance(swarmGraph({ g, keys: 50, edgeCount: e }).edges,
    swarmGraph({ g, keys: 50, edgeCount: e }).swarm));
  probe(`φ rises with captured edges at fixed swarm size (${phiE.map((p) => p.toFixed(5)).join(' < ')})`,
    phiE.every((p, i) => i === 0 || p > phiE[i - 1]));

  console.log(bad === 0 ? '\nSELFTEST OK — 7 probes.' : `\nSELFTEST FAILED — ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
}

// --------------------------------------------------------------------------
if (IS_MAIN && !process.argv.includes('--selftest')) {
  const g = honestGraph({ roots: 3, members: 200, grants: 4, seed: 21 });
  const pi0 = gatedShare(g.edges, g.rootIds, g.nodes, ALPHA_DEFAULT);
  console.log('anchor-free structure — 200 honest members, 2 captured edges\n');
  console.log('ARM 1 — the two defences have OPPOSITE monotonicity in key count');
  console.log('  keys    π(S) (anchored)     φ(S) (anchor-free)');
  for (const keys of [2, 5, 10, 50, 100, 500, 1000]) {
    const s = swarmGraph({ g, keys, edgeCount: 2 });
    const pi = gatedShare(s.edges, g.rootIds, s.nodes, ALPHA_DEFAULT);
    const w = s.swarm.reduce((a, k) => a + pi[k], 0);
    console.log(`  ${String(keys).padStart(4)}    ${w.toExponential(6)}      ${conductance(s.edges, s.swarm).toExponential(3)}`);
  }
  console.log('  >>> π(S) flat (splitting-neutral); φ(S) falls. Minting buys no weight');
  console.log('      and costs structural concealment. A rootless reader sees the second.');

  console.log('\nARM 2 — the pincer: internal structure is required to hold weight');
  for (const internal of ['none', 'path', 'complete']) {
    const s = swarmGraph({ g, keys: 100, edgeCount: 2, internal });
    const pi = gatedShare(s.edges, g.rootIds, s.nodes, ALPHA_DEFAULT);
    const w = s.swarm.reduce((a, k) => a + pi[k], 0);
    console.log(`  ${internal.padEnd(9)} π(S) ${w.toExponential(3)}   φ(S) ${conductance(s.edges, s.swarm).toExponential(3)}`);
  }
  console.log('  >>> ⛔ THE PINCER IS REAL BUT SHALLOW, AND THIS IS THE HONEST READING.');
  console.log('      A MINIMAL PATH HOLDS THE SAME WEIGHT AS A FULL CLIQUE (9.04e-3 both)');
  console.log('      at ~8x higher φ. So the attacker does not need to be dense — it needs');
  console.log('      exactly enough structure not to dangle, and that costs almost nothing.');
  console.log('      Dangling is the only expensive option (85% of the weight gone).');

  console.log('\nARM 3 — what an HONEST minority looks like: the exclusion symmetry, measured');
  for (const bridges of [1, 2, 4, 8, 16, 32]) {
    const s = swarmGraph({ g, keys: 40, edgeCount: bridges });
    console.log(`  ${String(bridges).padStart(2)} bridge(s)  φ(S) ${conductance(s.edges, s.swarm).toExponential(3)}`);
  }
  console.log('  ⛔ AN INWARD-LOOKING HONEST GROUP HAS THE SAME φ AS A SWARM OF THE SAME');
  console.log('     SHAPE — φ measures structure, not intent. So it MUST NOT FLAG ALONE:');
  console.log('     it is one key of the two-key rule, and the other key (the independence');
  console.log('     residual) a swarm evades for free. Neither is a verdict.');
  console.log(`\n  (honest π total over the unattacked graph: ${Object.values(pi0).reduce((a, x) => a + x, 0).toFixed(9)})`);
  process.exit(0);
}
