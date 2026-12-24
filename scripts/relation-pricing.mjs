#!/usr/bin/env node
// ============================================================================
// scripts/relation-pricing.mjs — CAN A DEFENCE CHARGE RELATIONS, AS THE
// BENINCASA–DOWKER ACTION DOES?
//
// Pre-registered: docs/predictions/2026-12-24b-relation-pricing.md
// sha256 f420f16848df46f6528be04d281f0296957ec2913d04f9723740b4bd276bc27f,
// written and hashed BEFORE this file existed, with the arithmetic as the
// prediction (P1's integers, P2's inversion, P4's n/4).
//
// WHY THIS EXISTS. Row 1.68 closed with a classification — a sybil defence is
// either a CONSERVATION LAW or asymptotically useless, because a per-identity
// penalty has O(n) against e^{Θ(n²)} of wiring choices. The thirteenth ECM
// revision supplies the alternative that classification did not have:
//
//   ITEM 1526 (§11.713). The 4D Benincasa–Dowker action gives Kleitman–
//   Rothschild orders A/N = N/8 − 1 EXACTLY (98.9 and 199.0), against O(1) for
//   sprinkled intervals. The Euclidean 4D sum beats the KR entropy when
//   β(l/l_p)² > 0.85.
//
// So physics DOES suppress its own e^{Θ(N²)} degenerate class, and not by
// conserving anything: by a penalty that is SUPER-EXTENSIVE ON THE FAKE CLASS
// AND O(1) ON THE REAL ONE. It charges per RELATION, and KR orders are dense in
// relations while manifold-like orders are not.
//
// That is a third option, and the happ already gates ATTESTATION EDGES rather
// than keys — so a relation-priced defence is a short step from what ships, and
// this tree should either adopt it or say exactly why it cannot.
//
// ⛔ NOTHING HERE PROPOSES A SHIP, AND NOTHING HERE TESTS A BUILT GATE. It
// prices one on paper against row 1.68's measured invariance. P2 failing would
// be a reason to BUILD one; P2 holding closes the alternative.
// ============================================================================

import { honestGraph, chooseTargets, ALPHA_DEFAULT, PAGE_CELL } from './strategic-attacker-sweep.mjs';
import { gatedShare } from './flash-attack-sim.mjs';
import { TOPOLOGIES } from './configuration-invariance.mjs';

const IS_MAIN = process.argv[1] && process.argv[1].endsWith('relation-pricing.mjs');

// ⛔ IMPORTED, NOT CHOSEN — PAGE_CELL's own constants (the row 1.65 lesson).
const CELL = { ...PAGE_CELL, roots: 3, grants: 4, alpha: ALPHA_DEFAULT };
const EDGES = 8;
const KEYS = 100;

const keyset = (n) => Array.from({ length: n }, (_, i) => `s${i}`);

/** Internal relations, and relations per identity — the quantity a BD-shaped
 *  gate would charge. Counted from the generator, never restated. */
function relations(topology, n = KEYS) {
  const s = keyset(n);
  const e = TOPOLOGIES[topology](s);
  const out = new Map();
  for (const [f] of e) out.set(f, (out.get(f) ?? 0) + 1);
  const degs = s.map((k) => out.get(k) ?? 0);
  return {
    topology, n, edges: e.length,
    perIdentity: e.length / n,
    maxDeg: Math.max(...degs), minDeg: Math.min(...degs),
  };
}

/** π(S) in the same harness as row 1.68, so P3 is re-asserted rather than cited. */
function share(topology, n = KEYS) {
  const g = honestGraph({ roots: CELL.roots, members: CELL.members, grants: CELL.grants, seed: CELL.graphSeed, spread: CELL.spread });
  const pi0 = gatedShare(g.edges, g.rootIds, g.nodes, CELL.alpha);
  const targets = chooseTargets('derived', g, pi0, EDGES, CELL.targetSeed);
  const swarm = keyset(n);
  const edges = [...g.edges];
  for (const t of targets) edges.push([t, swarm[0]]);
  for (const [a, b] of TOPOLOGIES[topology](swarm)) edges.push([a, b]);
  const pi = gatedShare(edges, g.rootIds, [...g.nodes, ...swarm], CELL.alpha);
  return swarm.reduce((acc, k) => acc + pi[k], 0);
}

/** What an honest member actually carries, measured off the generator rather
 *  than assumed from the `grants` parameter — they can differ. */
function honestPerIdentity() {
  const g = honestGraph({ roots: CELL.roots, members: CELL.members, grants: CELL.grants, seed: CELL.graphSeed, spread: CELL.spread });
  const members = g.nodes.filter((nd) => !g.rootIds.includes(nd));
  const out = new Map();
  for (const [f] of g.edges) out.set(f, (out.get(f) ?? 0) + 1);
  const degs = members.map((m) => out.get(m) ?? 0);
  return { mean: degs.reduce((a, b) => a + b, 0) / degs.length, min: Math.min(...degs), max: Math.max(...degs), n: degs.length };
}

function report() {
  const L = (s = '') => console.log(s);
  L('# Relation pricing — the one alternative physics uses, priced against this tree\'s own invariance');
  L(`# prereg sha256 f420f168…  ·  α=${CELL.alpha}, honest=${CELL.members} nodes of which ${CELL.roots} are roots, grants=${CELL.grants}, keys=${KEYS}`);
  L();

  const arms = ['clique', 'krOrder', 'krClosed', 'bipartite', 'ring2', 'cycle'];
  const rel = arms.map((t) => relations(t));
  const honest = honestPerIdentity();

  L('## P1 — THE BD SHAPE, REPRODUCED (registered as exact integers)');
  L();
  L('| wiring | internal relations | per identity | max out-degree |');
  L('|---|---:|---:|---:|');
  for (const r of rel) L(`| ${r.topology} | ${r.edges} | ${r.perIdentity.toFixed(2)} | ${r.maxDeg} |`);
  L(`| *honest member (measured)* | &mdash; | **${honest.mean.toFixed(2)}** | ${honest.max} |`);
  L();
  const cl = rel.find((r) => r.topology === 'clique');
  const kr = rel.find((r) => r.topology === 'krOrder');
  const cy = rel.find((r) => r.topology === 'cycle');
  const p1 = cl.edges === 9900 && kr.edges === 2500 && cy.edges === 100;
  L(`**clique 9900 / KR 2500 / cycle 100, as registered** → ${p1 ? 'CONFIRMED' : '⛔ FALSIFIED'} (got ${cl.edges} / ${kr.edges} / ${cy.edges})`);
  L(`**the BD shape holds: the degenerate class is dense in relations (${kr.perIdentity.toFixed(1)}/identity) and the sparse one is not (${cy.perIdentity.toFixed(1)})**`);
  L();

  L('## P2 — IS THE PRICE MERELY EVADABLE, OR INVERTED? (the load-bearing arm)');
  L();
  const inverted = cy.perIdentity < honest.mean;
  L(`attacker's cheapest non-dangling wiring: **${cy.topology}**, **${cy.perIdentity.toFixed(2)}** relations per identity`);
  L(`honest member, measured off the generator: **${honest.mean.toFixed(2)}** relations per identity (min ${honest.min}, max ${honest.max}, n = ${honest.n})`);
  L();
  L(`**the attacker's optimum costs LESS per identity than honest behaviour** → ${inverted ? 'CONFIRMED — THE PRICE IS INVERTED' : 'FALSIFIED — relation pricing is worth building'}`);
  L();
  if (inverted) {
    L('⛔⛔ **SO A RELATION-PRICED GATE WOULD NOT MERELY FAIL TO BITE — IT WOULD CHARGE');
    L(`THE ATTACKER LESS THAN IT CHARGES HONEST PARTICIPANTS**, by a factor of`);
    L(`**${(honest.mean / cy.perIdentity).toFixed(2)}×**, at identical π(S). A gate that is cheaper for the`);
    L('attacker than for the people it protects is not a weak gate; it is a subsidy.');
  }
  L();

  L('## P3 — AND THE EVASION IS FREE, RE-ASSERTED IN THIS HARNESS (inherited from row 1.68 H1)');
  L();
  const checked = ['clique', 'krClosed', 'cycle'];
  const pis = checked.map((t) => ({ t, pi: share(t) }));
  L('| wiring | π(S) |');
  L('|---|---:|');
  for (const { t, pi } of pis) L(`| ${t} | ${pi.toExponential(12)} |`);
  const spread = Math.max(...pis.map((x) => x.pi)) - Math.min(...pis.map((x) => x.pi));
  L();
  L(`**spread = ${spread.toExponential(3)}** (registered ≤ 1e-12) → ${spread <= 1e-12 ? 'CONFIRMED' : '⛔ FALSIFIED'}`);
  L(`So a **${(cl.edges / cy.edges).toFixed(1)}×** swing in relations buys the attacker nothing and costs it nothing.`);
  L();

  L('## P4 — THE GAP PHYSICS RELIES ON IS THE GAP THE ATTACKER STEPS AROUND');
  L();
  L('| n | KR relations (n²/4) | attacker optimum (n) | ratio |');
  L('|---:|---:|---:|---:|');
  for (const n of [100, 400, 1600, 6400]) {
    const k = relations('krOrder', n), c = relations('cycle', n);
    L(`| ${n} | ${k.edges} | ${c.edges} | **${(k.edges / c.edges).toFixed(0)}×** |`);
  }
  L();
  L(`**the ratio is n/4 and grows linearly in n** → ${relations('krOrder', 400).edges / relations('cycle', 400).edges === 100 ? 'CONFIRMED' : '⛔ FALSIFIED'}`);
  L('**The separation the BD mechanism depends on WIDENS with scale, and the attacker');
  L('sits on the wrong side of it by choice.**');
  L();

  L('## P5 — WHY IT CANNOT TRANSFER (derivation, 0 bits, registered in advance)');
  L();
  L('A super-extensive penalty suppresses a class **in a sum over all configurations**:');
  L('every configuration is weighted, and the dense ones that dominate by count are');
  L('charged most. **A security bound is not a sum — it is a MAXIMISATION over one');
  L('configuration the adversary selects.**');
  L();
  L('⛔ **The same inequality that suppresses an integral\'s dominant class says nothing');
  L('about a maximiser\'s choice.** The Benincasa–Dowker resolution works because a');
  L('causal set\'s order IS its geometry — the sum must weight every KR order that');
  L('exists. An attacker realises exactly one configuration and picks it.');
  L();
  L('**So row 1.68\'s classification stands, with its one apparent alternative CLOSED');
  L('rather than merely unexplored: conservation is the only route, because the');
  L('alternative physics uses requires a compulsion the protocol cannot have.**');
  L();
  L('⛔ **AND THE HONEST LIMIT ON P2: the honest member\'s figure is THIS CELL\'S `grants`,');
  L(`not a fact about people.** A population vouching once each would sit at 1.00 and`);
  L('the inversion would vanish. **The DIRECTION transfers; the margin is the cell\'s** —');
  L('and row 1.44 measured grants-per-member as one of the strongest levers there is,');
  L('which is why the parameter is not incidental.');
}

if (IS_MAIN && process.argv.includes('--selftest')) {
  let bad = 0;
  const probe = (why, ok, got) => { if (!ok) bad += 1; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${why}${!ok && got !== undefined ? `: got ${JSON.stringify(got)}` : ''}`); };

  // The arithmetic the prereg committed to, as integers.
  probe('clique is n(n−1) = 9900', relations('clique').edges === 9900, relations('clique').edges);
  probe('KR 3-layer is n²/4 = 2500', relations('krOrder').edges === 2500, relations('krOrder').edges);
  probe('cycle is n = 100', relations('cycle').edges === 100, relations('cycle').edges);
  probe('cycle is exactly 1 relation per identity', relations('cycle').perIdentity === 1);
  probe('KR scales as n²/4 at n = 400 too', relations('krOrder', 400).edges === 40000, relations('krOrder', 400).edges);

  // The honest baseline must be MEASURED, not the parameter echoed back.
  const h = honestPerIdentity();
  // ⛔ 197, NOT 200, AND THE PROBE CAUGHT ME ASSUMING OTHERWISE. honestGraph
  // builds `members` nodes and takes rootIds = nodes.slice(0, roots), so the
  // roots are a SUBSET of the members rather than additional to them
  // (strategic-attacker-sweep.mjs:98-99). Non-root members = members − roots.
  probe('honest per-identity is measured off the generator (members − roots, roots are a SUBSET)',
    h.n === CELL.members - CELL.roots, { got: h.n, expected: CELL.members - CELL.roots });
  probe('and it is a real distribution, not a constant', h.max > h.min, { min: h.min, max: h.max });

  // THE LOAD-BEARING ARM, inherited from rows 1.67–1.69.
  const g = honestGraph({ roots: CELL.roots, members: CELL.members, grants: CELL.grants, seed: CELL.graphSeed, spread: CELL.spread });
  const sw = keyset(50);
  const e0 = [...g.edges];
  for (const [a, b] of TOPOLOGIES.clique(sw)) e0.push([a, b]);
  const pi0 = gatedShare(e0, g.rootIds, [...g.nodes, ...sw], CELL.alpha);
  probe('π(S) is EXACTLY 0 behind zero admitted edges', sw.reduce((a, k) => a + pi0[k], 0) === 0);

  // P3 in miniature: the invariance this whole row leans on.
  probe('clique ≡ cycle in π(S) (row 1.68 H1, re-asserted here)',
    Math.abs(share('clique') - share('cycle')) <= 1e-12, Math.abs(share('clique') - share('cycle')));

  console.log(bad === 0 ? '\nselftest: all probes passed' : `\nselftest: ${bad} FAILED`);
  process.exit(bad === 0 ? 0 : 1);
} else if (IS_MAIN) {
  report();
}

export { relations, share, honestPerIdentity };
