#!/usr/bin/env node
// ============================================================================
// scripts/above-the-prune-cap.mjs — WHAT DOES AN ATTACKER ATTAIN ABOVE THE CAP?
//
// Pre-registered: docs/predictions/2026-12-24-above-the-prune-cap.md
// sha256 9d10a585f3db334c6fd2594adbc14731e148ffbc974368fa8a203533263172d3,
// written and hashed BEFORE this file existed, with the CLOSED FORM as the
// prediction (P3's interval, P4's differential).
//
// WHY THIS EXISTS. Row 1.68's H2d found the configuration invariance is
// REGIME-BOUNDED: above MAX_SHARE_NODES = 2000 the shipped prune makes interior
// topology matter again (5.536x), and the SPARSE swarm survives. But H2d
// MODELLED the prune by holding half a 100-key swarm outside the set. It never
// ran a swarm exceeding the real cap and neither has any other simulation here.
// The checkpoint recorded that as the one measurable thing 1.68 left open.
//
// ⛔⛔ AND THE REAL PRUNE IS NOT "KEEP HALF". Reading bounded_conserved_share
// (dna/coordinator/src/lib.rs:5581-5730) it is:
//
//   1. forward reachability from the roots over gated out-edges (ceiling 50k);
//   2. `route` = ANCESTORS OF THE CANDIDATES, by a reverse walk;
//   3. forced = route ∪ roots ∪ candidates;
//   4. if the node set exceeds the cap, a 20-iteration APPROX pass ranks the
//      OFF-ROUTE nodes by weight and the top ones fill the remaining slots;
//   5. if `forced` ALONE exceeds the cap, a DEGENERATE branch keeps the
//      top-weight routes and flags EVERY candidate `understated`;
//   6. `pruned_mass` = the approx weight of everything dropped — the ceiling on
//      the overstatement, which is why the monotonicity theorem is reportable.
//
// So which branch fires depends on whether the swarm is STRONGLY CONNECTED and
// on whether a swarm node is the candidate. That is P2, and it is derived from
// the code rather than discovered by the run.
//
// ⛔ NOTHING HERE PROPOSES A SHIP OR A GATE. The prune's purpose is a compute
// bound. A prune that costs an attacker more than an honest candidate is not
// thereby a defence to be tuned — row 1.39 forbids a gate that hides content.
// ============================================================================

import { honestGraph, chooseTargets, ALPHA_DEFAULT, PAGE_CELL } from './strategic-attacker-sweep.mjs';
import { gatedShare } from './flash-attack-sim.mjs';
import { TOPOLOGIES } from './configuration-invariance.mjs';

const IS_MAIN = process.argv[1] && process.argv[1].endsWith('above-the-prune-cap.mjs');

// ⛔ IMPORTED, NOT CHOSEN — PAGE_CELL's own constants (the row 1.65 lesson).
const CELL = { ...PAGE_CELL, roots: 3, grants: 4, alpha: ALPHA_DEFAULT };
const EDGES = 8;
const SHIPPED_CAP = 2000;        // MAX_SHARE_NODES, lib.rs:5541
const APPROX_ITERS = 20;         // the ranking pass, lib.rs:5665
const FINAL_ITERS = 200;         // SHARE_MAX_ITER, lib.rs:5547

const DENSE = ['clique', 'bipartite', 'random50'];
const SPARSE = ['cycle', 'ring2', 'star', 'krClosed', 'random05'];
const DAGS = ['path', 'krOrder'];

// ── a faithful mirror of conserved_share_pure (lib.rs:5415-5460) ────────────
// Distributes (1−α)·π along true out-degree; the portion aimed OUTSIDE the
// node set and the whole share of a dangling node both return TO THE ROOTS.
function sharePure(edges, roots, nodeSet, alpha, iters) {
  const S = new Set(nodeSet);
  const trueOut = new Map(); const inTargets = new Map();
  for (const [f, t] of edges) {
    trueOut.set(f, (trueOut.get(f) ?? 0) + 1);
    if (S.has(t)) { let a = inTargets.get(f); if (!a) { a = []; inTargets.set(f, a); } a.push(t); }
  }
  let pi = new Map(nodeSet.map((n) => [n, 0]));
  for (const r of roots) pi.set(r, 1 / roots.length);
  for (let it = 0; it < iters; it += 1) {
    const next = new Map(nodeSet.map((n) => [n, 0]));
    for (const r of roots) next.set(r, next.get(r) + alpha / roots.length);
    let toRoots = 0;
    for (const n of nodeSet) {
      const p = pi.get(n); if (p === 0) continue;
      const deg = trueOut.get(n) ?? 0;
      if (deg === 0) { toRoots += (1 - alpha) * p; continue; }
      const per = (1 - alpha) * p / deg;
      const ins = inTargets.get(n);
      if (ins) for (const t of ins) next.set(t, next.get(t) + per);
      toRoots += per * (deg - (ins ? ins.length : 0));
    }
    for (const r of roots) next.set(r, next.get(r) + toRoots / roots.length);
    pi = next;
  }
  return pi;
}

// ── a faithful mirror of bounded_conserved_share (lib.rs:5581-5730) ─────────
function boundedConservedShare(edges, roots, candidates, cap, alpha) {
  const out = new Map();
  for (const [f, t] of edges) { let a = out.get(f); if (!a) { a = []; out.set(f, a); } a.push(t); }

  // 1. forward reachability from the roots
  const reachable = new Set(); const frontier = [...roots];
  while (frontier.length) {
    const u = frontier.pop();
    if (reachable.has(u)) continue;
    reachable.add(u);
    for (const v of (out.get(u) ?? [])) if (!reachable.has(v)) frontier.push(v);
  }

  // 2. route = ancestors of the candidates, by a reverse walk inside `reachable`
  const reverse = new Map();
  for (const [u, outs] of out) {
    if (!reachable.has(u)) continue;
    for (const v of outs) if (reachable.has(v)) { let a = reverse.get(v); if (!a) { a = []; reverse.set(v, a); } a.push(u); }
  }
  const route = new Set(); const rf = candidates.filter((c) => reachable.has(c));
  while (rf.length) {
    const v = rf.pop();
    if (route.has(v)) continue;
    route.add(v);
    for (const u of (reverse.get(v) ?? [])) if (!route.has(u)) rf.push(u);
  }
  for (const r of roots) route.add(r);

  // 3. node set = reachable ∪ candidates (candidates forced in)
  let nodeSet = [...reachable];
  for (const c of candidates) if (!reachable.has(c)) nodeSet.push(c);

  let coverageIncomplete = false; let prunedMass = 0; let understated = false;
  let branch = 'none';
  if (nodeSet.length > cap) {
    coverageIncomplete = true;
    const prePrune = nodeSet;
    const approx = sharePure(edges, roots, nodeSet, alpha, APPROX_ITERS);
    const forced = new Set([...route, ...roots, ...candidates]);
    if (forced.size <= cap) {
      branch = 'route-preserving';
      const kept = [...forced];
      const offRoute = nodeSet.filter((a) => !forced.has(a));
      offRoute.sort((a, b) => (approx.get(b) ?? 0) - (approx.get(a) ?? 0));
      for (const a of offRoute.slice(0, cap - forced.size)) kept.push(a);
      nodeSet = kept;
    } else {
      branch = 'degenerate';
      const ranked = [...forced].sort((a, b) => (approx.get(b) ?? 0) - (approx.get(a) ?? 0));
      const kept = ranked.slice(0, cap);
      const keptSet = new Set(kept);
      for (const k of new Set([...roots, ...candidates])) if (!keptSet.has(k)) kept.push(k);
      nodeSet = kept;
      understated = true;           // every candidate flagged, lib.rs:5706
    }
    const keptNow = new Set(nodeSet);
    prunedMass = prePrune.filter((a) => !keptNow.has(a)).reduce((s, a) => s + (approx.get(a) ?? 0), 0);
  }

  const shares = sharePure(edges, roots, nodeSet, alpha, FINAL_ITERS);
  return { shares, nodeSet: new Set(nodeSet), prunedMass, understated, coverageIncomplete, branch, routeSize: route.size };
}

// ── strong connectivity, COMPUTED rather than asserted (P2's hypothesis) ────
function isStronglyConnected(nodes, internal) {
  if (nodes.length === 0) return true;
  const fwd = new Map(); const rev = new Map();
  for (const [a, b] of internal) {
    let x = fwd.get(a); if (!x) { x = []; fwd.set(a, x); } x.push(b);
    let y = rev.get(b); if (!y) { y = []; rev.set(b, y); } y.push(a);
  }
  const walk = (g) => {
    const seen = new Set(); const st = [nodes[0]];
    while (st.length) { const u = st.pop(); if (seen.has(u)) continue; seen.add(u); for (const v of (g.get(u) ?? [])) if (!seen.has(v)) st.push(v); }
    return seen.size;
  };
  return walk(fwd) === nodes.length && walk(rev) === nodes.length;
}

// ── one cell ───────────────────────────────────────────────────────────────
function cell(topology, { keys, cap, candidate = 'honest' }) {
  const g = honestGraph({ roots: CELL.roots, members: CELL.members, grants: CELL.grants, seed: CELL.graphSeed, spread: CELL.spread });
  const pi0 = gatedShare(g.edges, g.rootIds, g.nodes, CELL.alpha);
  const targets = chooseTargets('derived', g, pi0, EDGES, CELL.targetSeed);

  const swarm = Array.from({ length: keys }, (_, i) => `s${i}`);
  const internal = TOPOLOGIES[topology](swarm);
  const edges = [...g.edges];
  for (const t of targets) edges.push([t, swarm[0]]);
  for (const [a, b] of internal) edges.push([a, b]);

  // The candidate a reader is scoring. 'honest' puts the swarm entirely
  // off-route; 'swarm' puts it on-route and is what decides P2's branch.
  const cands = candidate === 'swarm' ? [swarm[0]] : [g.nodes.find((n) => !g.rootIds.includes(n))];

  const unpruned = boundedConservedShare(edges, g.rootIds, cands, Number.MAX_SAFE_INTEGER, CELL.alpha);
  const pruned = boundedConservedShare(edges, g.rootIds, cands, cap, CELL.alpha);

  const tot = (r) => swarm.reduce((s, n) => s + (r.shares.get(n) ?? 0), 0);
  const piU = tot(unpruned); const piP = tot(pruned);

  // the flow bound on the KEPT set: in(S) = Σ_{u∉S} π(u)·P(u,S), no (1−α)
  const SW = new Set(swarm);
  const trueOut = new Map();
  for (const [f] of edges) trueOut.set(f, (trueOut.get(f) ?? 0) + 1);
  let inS = 0;
  for (const [f, t] of edges) {
    if (!SW.has(f) && SW.has(t) && pruned.nodeSet.has(f) && pruned.nodeSet.has(t)) inS += (pruned.shares.get(f) ?? 0) / trueOut.get(f);
  }
  const bound = ((1 - CELL.alpha) / CELL.alpha) * inS;

  // f = fraction of a kept swarm node's out-edges still landing inside the set
  let kEdges = 0; let kOut = 0;
  for (const [a, b] of internal) {
    if (!pruned.nodeSet.has(a)) continue;
    kOut += 1; if (pruned.nodeSet.has(b)) kEdges += 1;
  }
  const f = kOut ? kEdges / kOut : 0;
  const keptKeys = swarm.filter((n) => pruned.nodeSet.has(n)).length;

  return {
    topology, keys, cap, candidate,
    piU, piP, ratio: piU > 0 ? piP / piU : 0,
    f, keptKeys, bound, overBound: piP > bound * (1 + 1e-9),
    prunedMass: pruned.prunedMass, understated: pruned.understated,
    branch: pruned.branch, routeSize: pruned.routeSize,
    coverageIncomplete: pruned.coverageIncomplete,
    sc: isStronglyConnected(swarm, internal),
  };
}

const closedForm = (f, alpha = CELL.alpha) => alpha / (1 - (1 - alpha) * f);

// ── report ─────────────────────────────────────────────────────────────────
function report() {
  const L = (s = '') => console.log(s);
  const ALL = [...DENSE, ...SPARSE, ...DAGS];
  L('# Above the prune cap — what an attacker attains, and why the thin swarm wins there');
  L(`# prereg sha256 9d10a585…  ·  α=${CELL.alpha}, honest=${CELL.members}+${CELL.roots}, attack edges=${EDGES}`);
  L(`# shipped: MAX_SHARE_NODES=${SHIPPED_CAP}, approx pass ${APPROX_ITERS} iters, final ${FINAL_ITERS} iters`);
  L();

  // ── P1 ───────────────────────────────────────────────────────────────────
  L('## P1 — BELOW THE CAP, NOTHING CHANGES (positive control, registered exact)');
  L();
  const p1 = ALL.map((t) => cell(t, { keys: 100, cap: 2000 }));
  L('| topology | π(S) | pruned? |');
  L('|---|---:|---|');
  for (const r of p1) L(`| ${r.topology} | ${r.piP.toExponential(12)} | ${r.coverageIncomplete ? 'YES' : 'no'} |`);
  const noDangle = p1.filter((r) => !DAGS.includes(r.topology));
  const sp = Math.max(...noDangle.map((r) => r.piP)) - Math.min(...noDangle.map((r) => r.piP));
  L();
  L(`**spread over the ${noDangle.length} no-dangling arms = ${sp.toExponential(3)}** (registered ≤ 1e-12) → ${sp <= 1e-12 ? 'CONFIRMED' : 'FALSIFIED'}`);
  L(`**no arm was pruned** → ${p1.every((r) => !r.coverageIncomplete) ? 'CONFIRMED' : 'FALSIFIED'}`);
  L();

  // ── P2 ───────────────────────────────────────────────────────────────────
  L('## P2 — WHICH BRANCH FIRES IS DECIDED BY STRONG CONNECTIVITY (derived from the code)');
  L('(swarm of 600 against a cap of 300, so the cap bites; strong connectivity is COMPUTED, not asserted)');
  L();
  L('| topology | strongly connected | candidate=swarm → branch | understated | candidate=honest → branch |');
  L('|---|---|---|---|---|');
  let p2ok = true;
  for (const t of ALL) {
    const sw = cell(t, { keys: 600, cap: 300, candidate: 'swarm' });
    const ho = cell(t, { keys: 600, cap: 300, candidate: 'honest' });
    const want = sw.sc ? 'degenerate' : 'route-preserving';
    if (sw.branch !== want || ho.branch !== 'route-preserving' || sw.understated !== sw.sc) p2ok = false;
    L(`| ${t} | ${sw.sc ? 'yes' : 'no'} | ${sw.branch}${sw.branch === want ? '' : ' ⛔'} | ${sw.understated ? 'SET' : 'no'} | ${ho.branch} |`);
  }
  L();
  L(`**the registered pattern held on every topology** → ${p2ok ? 'CONFIRMED' : '⛔ FALSIFIED'}`);
  L('⛔ **AND THE PRACTICAL READING: a reader scoring a SWARM member above the cap gets');
  L('`understated` set — the shipped code does not silently under-report, it flags. A');
  L('reader scoring an HONEST member leaves the swarm entirely off-route, where it');
  L('competes for the leftover slots by approximate weight.**');
  L();

  // ── P3 + P4 ──────────────────────────────────────────────────────────────
  L('## P3/P4 — THE CLOSED FORM, AND THE DIFFERENTIAL (dense scale-invariant, sparse not)');
  L('(ratio swarm/cap held at 2.0; absolute size doubled; candidate = honest)');
  L();
  L('⛔ **THE INTERVAL COLUMN IS REGISTERED FOR `clique` ONLY.** P3 registers');
  L('[cf, 1.6·cf] for the dense case. A "no" on any other row is the closed form');
  L('being shown NOT TO EXTEND, which is a finding, not a falsified prediction.');
  L();
  L('| topology | cap | keys | kept keys | f | closed form | measured ratio | in [cf,1.6cf] (registered: clique only) |');
  L('|---|---:|---:|---:|---:|---:|---:|---|');
  const scale = {};
  for (const t of [...DENSE, ...SPARSE]) {
    scale[t] = [];
    for (const [cap, keys] of [[300, 600], [600, 1200]]) {
      const r = cell(t, { keys, cap });
      const cf = closedForm(r.f);
      const within = r.ratio >= cf * (1 - 1e-9) && r.ratio <= cf * 1.6;
      scale[t].push(r);
      L(`| ${t} | ${cap} | ${keys} | ${r.keptKeys} | ${r.f.toFixed(4)} | ${cf.toFixed(4)} | ${r.ratio.toFixed(4)} | ${within ? 'yes' : 'NO'} |`);
    }
  }
  L();
  const cliqueMove = Math.abs(scale.clique[1].ratio - scale.clique[0].ratio);
  const cycleRises = scale.cycle[1].ratio > scale.cycle[0].ratio;
  L(`**P3 — clique within [cf, 1.6·cf]** → ${scale.clique.every((r) => r.ratio >= closedForm(r.f) * (1 - 1e-9) && r.ratio <= closedForm(r.f) * 1.6) ? 'CONFIRMED' : '⛔ FALSIFIED'}`);
  L(`**P4a — clique scale-invariant (registered ±0.05)**: moved ${cliqueMove.toFixed(4)} → ${cliqueMove <= 0.05 ? 'CONFIRMED' : '⛔ FALSIFIED'}`);
  const cycleSaturated = scale.cycle.every((r) => r.ratio >= 1 - 1e-6);
  L(`**P4b — cycle strictly rising with absolute size**: ${scale.cycle[0].ratio.toFixed(9)} → ${scale.cycle[1].ratio.toFixed(9)} → `
    + `${cycleSaturated ? '⛔ CONFIRMED BUT VACUOUS' : (cycleRises ? 'CONFIRMED' : '⛔ FALSIFIED')}`);
  if (cycleSaturated) {
    L('⛔⛔ **VACUOUS, AND REPORTED AS SUCH RATHER THAN BANKED.** The cycle is already');
    L('PINNED AT 1.0 at the smaller scale, so "strictly rising" is satisfied in the');
    L('seventh decimal and carries no information — there was no room to rise. The');
    L('registered differential COULD NOT DISCRIMINATE, because one side was at the');
    L('ceiling before the test began. ⛔ **The finding is the ceiling itself: a cycle');
    L('loses essentially NOTHING to the prune at any size tested**, which is stronger');
    L('than the prediction but is not the prediction that was made.');
  }
  L();

  L();
  {
    const sparseOver = [...SPARSE].filter((t) => scale[t] && scale[t].some((r) => r.ratio > closedForm(r.f) * 1.6));
    L('⛔⛔ **AND THE CLOSED FORM IS A DENSE-CASE LAW — IT UNDER-PREDICTS THE SPARSE CASE');
    L(`BADLY.** Over the 1.6× slack on ${sparseOver.length} of ${SPARSE.length} sparse topologies (${sparseOver.join(', ')}),`);
    L(`worst at ring2: measured ${scale.ring2[0].ratio.toFixed(4)} against a closed form of ${closedForm(scale.ring2[0].f).toFixed(4)}, i.e. ${(scale.ring2[0].ratio / closedForm(scale.ring2[0].f)).toFixed(2)}×.`);
    L('**The mechanism, and it is the same one as row 1.68 H2b/H2c:** `f` is a MEAN over');
    L('kept nodes, and the closed form assumes their weight is uniform. In a sparse');
    L('swarm the weight decays geometrically with depth, so **the nodes whose edges');
    L('point outside the kept set are the ones holding almost nothing.** Averaging `f`');
    L('over nodes of wildly unequal weight is what breaks it. The dense case has');
    L('near-uniform weight by symmetry, which is exactly why it obeys the form.');
  }
  L();

  // ── P5 ───────────────────────────────────────────────────────────────────
  L('## P5 — SAFETY, ASSERTED NOT HOPED (must hold at every cell above)');
  L();
  const every = [...p1, ...Object.values(scale).flat()];
  const neverStronger = every.every((r) => r.piP <= r.piU * (1 + 1e-9));
  const neverOverBound = every.every((r) => !r.overBound);
  L(`**pruning never strengthens a swarm** (${every.length} cells) → ${neverStronger ? 'CONFIRMED' : '⛔⛔ FALSIFIED — the prune is a weapon'}`);
  L(`**the flow bound is never violated on the kept set** → ${neverOverBound ? 'CONFIRMED' : '⛔⛔ FALSIFIED'}`);
  L();

  // ── P6 ───────────────────────────────────────────────────────────────────
  L('## P6 — THE REAL SHIPPED CAP (confirmation; dense topologies are a DECLARED GAP)');
  L(`(cap = ${SHIPPED_CAP}, the shipped MAX_SHARE_NODES, swarm = 2500; candidate = honest)`);
  L();
  L('| topology | kept keys | f | closed form | measured ratio | understated |');
  L('|---|---:|---:|---:|---:|---|');
  const p6 = [];
  for (const t of [...SPARSE, 'path']) {
    const r = cell(t, { keys: 2500, cap: SHIPPED_CAP });
    p6.push(r);
    L(`| ${t} | ${r.keptKeys} | ${r.f.toFixed(4)} | ${closedForm(r.f).toFixed(4)} | ${r.ratio.toFixed(4)} | ${r.understated ? 'SET' : 'no'} |`);
  }
  L();
  L(`**safety holds at the real cap too** → ${p6.every((r) => r.piP <= r.piU * (1 + 1e-9) && !r.overBound) ? 'CONFIRMED' : '⛔⛔ FALSIFIED'}`);
  L();
  L('⛔ **THE DECLARED GAP, REGISTERED IN ADVANCE SO THE ROW CANNOT IMPLY OTHERWISE:**');
  L('**no DENSE topology is run at the shipped cap.** A 2,500-key clique is 6.25M');
  L('internal edges and measured ~57s per 200-iteration pass, which is minutes per');
  L('cell. The dense case is confirmed only at the scaled caps, and P4a is the whole');
  L('reason that is allowed to stand in for it.');
}

// ── selftest ───────────────────────────────────────────────────────────────
if (IS_MAIN && process.argv.includes('--selftest')) {
  let bad = 0;
  const probe = (why, ok, got) => { if (!ok) bad += 1; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${why}${!ok && got !== undefined ? `: got ${JSON.stringify(got)}` : ''}`); };
  const s100 = Array.from({ length: 100 }, (_, i) => `s${i}`);

  // Strong connectivity, against cases whose answer is known by construction.
  probe('clique is strongly connected', isStronglyConnected(s100, TOPOLOGIES.clique(s100)));
  probe('cycle is strongly connected', isStronglyConnected(s100, TOPOLOGIES.cycle(s100)));
  probe('path is NOT (it is a DAG)', !isStronglyConnected(s100, TOPOLOGIES.path(s100)));
  probe('krOrder is NOT (it is a true partial order)', !isStronglyConnected(s100, TOPOLOGIES.krOrder(s100)));
  probe('krClosed IS (the closure makes it cyclic)', isStronglyConnected(s100, TOPOLOGIES.krClosed(s100)));

  // The closed form against the value derived in the prereg.
  probe('closed form at f=49/99 is the prereg\'s 0.2589', Math.abs(closedForm(49 / 99) - 0.2589) < 5e-5, closedForm(49 / 99));
  probe('closed form at f=1 is 1.0 (nothing leaves → no loss)', Math.abs(closedForm(1) - 1) < 1e-12, closedForm(1));
  probe('closed form at f=0 is α (everything leaves)', Math.abs(closedForm(0) - CELL.alpha) < 1e-12, closedForm(0));

  // THE LOAD-BEARING ARM, inherited from rows 1.67 and 1.68: a swarm behind no
  // admitted edge must read EXACTLY zero, or every ratio here is a report on
  // weight leaked into a region the share is supposed to return it from.
  const g = honestGraph({ roots: CELL.roots, members: CELL.members, grants: CELL.grants, seed: CELL.graphSeed, spread: CELL.spread });
  const sw = Array.from({ length: 50 }, (_, i) => `s${i}`);
  const e0 = [...g.edges]; for (const [a, b] of TOPOLOGIES.clique(sw)) e0.push([a, b]);
  const z = boundedConservedShare(e0, g.rootIds, [g.nodes[5]], 2000, CELL.alpha);
  probe('π(S) is EXACTLY 0 behind zero admitted edges', sw.reduce((a, n) => a + (z.shares.get(n) ?? 0), 0) === 0);

  // The mirror must agree with the instrument it extends, below the cap.
  const a = cell('clique', { keys: 100, cap: 2000 });
  const b = cell('cycle', { keys: 100, cap: 2000 });
  probe('below the cap this mirror reproduces row 1.68 H1 (clique ≡ cycle)', Math.abs(a.piP - b.piP) <= 1e-12, Math.abs(a.piP - b.piP));
  probe('below the cap nothing is pruned', !a.coverageIncomplete && !b.coverageIncomplete);

  // The prune must bite when it should, and flag when it should.
  const d = cell('clique', { keys: 600, cap: 300, candidate: 'swarm' });
  probe('above the cap with a swarm candidate the DEGENERATE branch fires', d.branch === 'degenerate', d.branch);
  probe('and `understated` is set', d.understated === true);
  const h = cell('clique', { keys: 600, cap: 300, candidate: 'honest' });
  probe('with an honest candidate the ROUTE-PRESERVING branch fires', h.branch === 'route-preserving', h.branch);
  probe('pruned_mass is reported and positive', h.prunedMass > 0, h.prunedMass);
  probe('pruning never strengthens the swarm', h.piP <= h.piU * (1 + 1e-9), { pruned: h.piP, full: h.piU });

  console.log(bad === 0 ? '\nselftest: all probes passed' : `\nselftest: ${bad} FAILED`);
  process.exit(bad === 0 ? 0 : 1);
} else if (IS_MAIN) {
  report();
}

export { boundedConservedShare, sharePure, isStronglyConnected, closedForm, cell, DENSE, SPARSE, DAGS, SHIPPED_CAP };
