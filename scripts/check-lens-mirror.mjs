#!/usr/bin/env node
// ============================================================================
// scripts/check-lens-mirror.mjs — pins site/read/lens.js to the Rust share.
//
// site/read/lens.js is a PORT of conserved_share_pure / bounded_conserved_share
// (dna/coordinator/src/lib.rs): the browser computes a reader's lens over the
// exported gated edge list, so the two implementations must not drift — a
// browser lens that disagrees with the extern would show a reader a weight the
// protocol never computed. The flash-attack sim already holds its JS mirror to
// the Rust tests' values in CI; this does the same for the lens.
//
// THREE KINDS OF PIN, because each catches what the others cannot:
//   1. THE RUST PROPERTY FIXTURES, RE-RUN ON THE JS: the five selftests the
//      Rust core carries (flow-bound equality for an internal swarm; dangling
//      swarm size-invariance under ToRoots and growth under Uniform; empty
//      without roots + conservation to 1; truncation by TRUE out-degree;
//      flow bound surviving truncation), same graphs, same tolerances.
//   2. AN INDEPENDENT EXACT SOLVE: tiny graphs whose stationary shares are
//      solved in closed form here (by hand, linear algebra — no power
//      iteration), compared to 1e-9. A port and its original can share a bug;
//      a closed form cannot.
//   3. THE BOUNDED LAYER'S CONTRACTS: unreachable candidates forced in with
//      no-gated-path, route preservation under a small cap, pruned_mass as
//      the overstatement ceiling (monotonicity, 3.11q), the degenerate
//      understated flag, and lensReport's edge hygiene (self-edges dropped,
//      multiplicity deduped, no roots -> no lens).
//
// --selftest proves the suite CAN fail (a gate that cannot fail is furniture):
// it feeds three historically real defects — uniform dangling (§8.1's
// forbidden rule), a concave combiner (the splitting attack's last step), and
// in-set-degree truncation (ITEM-614-REVIEW FIX 1's bug) — and requires each
// to trip the matching property.
// ============================================================================
import {
  conservedSharePure, boundedConservedShare, weightedShare, lensReport,
} from '../site/read/lens.js';

const SELFTEST = process.argv.includes('--selftest');
let failures = 0;
const check = (label, cond) => {
  console.log(`  ${cond ? 'PASS' : 'FAIL'}: ${label}`);
  if (!cond) failures += 1;
};
const sum = (arr) => arr.reduce((a, b) => a + b, 0);
const edgesToMap = (edges) => {
  const m = new Map();
  for (const [u, v] of edges) {
    if (!m.has(u)) m.set(u, []);
    m.get(u).push(v);
  }
  return m;
};
const closureOf = (edges) => {
  const m = edgesToMap(edges);
  return (a) => m.get(a) ?? [];
};

// ── 1. The Rust property fixtures, same graphs and tolerances ───────────────

function rustProperties(pure, combiner) {
  const errs = [];
  const assert = (cond, label) => { if (!cond) errs.push(label); };

  // conserved_share_flow_bound_holds_with_equality_for_an_internal_swarm
  {
    const edges = [['1', '2'], ['2', '10'], ['10', '11'], ['11', '10'],
      ['10', '12'], ['12', '10'], ['11', '12'], ['12', '11']];
    const nodes = ['1', '2', '10', '11', '12'];
    const alpha = 0.15;
    const { shares } = pure(['1'], nodes, alpha, closureOf(edges), 'toRoots', 1000, 1e-12);
    const s = shares.get('10') + shares.get('11') + shares.get('12');
    const bound = (1 - alpha) / alpha * shares.get('2'); // middle's outdeg is 1
    assert(Math.abs(s / bound - 1) < 1e-6, `flow bound not tight: s=${s} bound=${bound}`);
  }

  // conserved_share_dangling_swarm_is_size_invariant_to_roots_and_grows_uniform
  {
    const totalSybil = (k, mode) => {
      const edges = [['1', '2']];
      const nodes = ['1', '2'];
      for (let i = 0; i < k; i += 1) { edges.push(['2', `s${i}`]); nodes.push(`s${i}`); }
      const { shares } = pure(['1'], nodes, 0.15, closureOf(edges), mode, 2000, 1e-12);
      return sum(Array.from({ length: k }, (_, i) => shares.get(`s${i}`)));
    };
    const r10 = totalSybil(10, 'toRoots');
    const r60 = totalSybil(60, 'toRoots');
    assert(Math.abs(r10 - r60) < 1e-9, `ToRoots must be size-invariant: K=10 ${r10} vs K=60 ${r60}`);
    const u10 = totalSybil(10, 'uniform');
    const u60 = totalSybil(60, 'uniform');
    assert(u60 > u10, 'Uniform must grow with swarm size');
    assert(u10 > r10 * 2, 'Uniform hands the dangling swarm far more share than ToRoots');
  }

  // conserved_share_is_empty_without_roots_and_sums_to_one_with_them
  {
    const out = closureOf([['1', '2'], ['2', '3']]);
    const nodes = ['1', '2', '3'];
    assert(pure([], nodes, 0.15, out, 'toRoots', 100, 1e-12).shares.size === 0,
      'no roots must mean no lens (empty)');
    const res = pure(['1'], nodes, 0.15, out, 'toRoots', 1000, 1e-12);
    assert(res.converged, 'power iteration should converge');
    const total = sum([...res.shares.values()]);
    assert(Math.abs(total - 1) < 1e-9, `share must be conserved (sum 1), got ${total}`);
  }

  // conserved_share_truncation_gives_an_in_set_sybil_only_its_true_degree_share
  {
    const edges = [['A', 'S']];
    for (let o = 0; o < 9; o += 1) edges.push(['A', `out${o}`]);
    const alpha = 0.15;
    const { shares } = pure(['A'], ['A', 'S'], alpha, closureOf(edges), 'toRoots', 2000, 1e-13);
    const expected = (1 - alpha) * shares.get('A') / 10;
    assert(Math.abs(shares.get('S') - expected) < 1e-9,
      `sybil must get A's true-degree share (1/10): got ${shares.get('S')}, expected ${expected}`);
  }

  // conserved_share_flow_bound_survives_truncation_by_true_out_degree
  {
    const edges = [['1', '2'], ['2', '10'], ['10', '11'], ['11', '10'],
      ['10', '12'], ['12', '10'], ['11', '12'], ['12', '11'],
      ['2', 'o0'], ['2', 'o1'], ['2', 'o2']];
    const nodes = ['1', '2', '10', '11', '12'];
    const alpha = 0.15;
    const { shares } = pure(['1'], nodes, alpha, closureOf(edges), 'toRoots', 2000, 1e-13);
    const s = shares.get('10') + shares.get('11') + shares.get('12');
    const bound = (1 - alpha) / alpha * (shares.get('2') / 4); // true outdeg 4
    assert(s <= bound + 1e-9, `flow bound broken under truncation: s=${s} bound=${bound}`);
  }

  // The combiner is linear — additive and homogeneous in both halves. A
  // concave transform breaks additivity: f(a+b) < f(a)+f(b).
  {
    const cases = [[0.2, 0.5], [0.1, 0.3], [0.4, 0.0]];
    for (const l of [0, 0.25, 0.5, 1]) {
      const [a, b] = [cases[0], cases[1]];
      const addLeft = combiner(a[0] + b[0], a[1] + b[1], l);
      const addRight = combiner(a[0], a[1], l) + combiner(b[0], b[1], l);
      assert(Math.abs(addLeft - addRight) < 1e-12,
        `combiner must be additive at λ=${l} (splitting invariant)`);
    }
    assert(Math.abs(combiner(0.3, 0.7, 0.4) - (0.4 * 0.3 + 0.6 * 0.7)) < 1e-12,
      'combiner must be exactly λ·π + (1−λ)·h');
  }

  return errs;
}

// ── 2. The independent exact solve ──────────────────────────────────────────

function exactSolves() {
  // Graph r -> a, a dangling, roots [r], α. Stationary equations solved by
  // hand: π_a = (1−α)π_r and π_r = α + (1−α)π_a, so π_r = α/(1−(1−α)²).
  // At α = 0.15 these are exactly 20/37 and 17/37.
  const { shares } = conservedSharePure(['r'], ['r', 'a'], 0.15,
    closureOf([['r', 'a']]), 'toRoots', 5000, 1e-14);
  check('exact solve r→a: π_r = 20/37', Math.abs(shares.get('r') - 20 / 37) < 1e-9);
  check('exact solve r→a: π_a = 17/37', Math.abs(shares.get('a') - 17 / 37) < 1e-9);

  // Graph r -> {a, b}, a -> b, b dangling. With q = 1−α:
  //   π_a = q·π_r/2;  π_b = q·π_r/2 + q·π_a;  π_r = α + q·π_b
  // ⇒ π_r = α / (1 − q²/2 − q³/2), solved here with no power iteration.
  const alpha = 0.15; const q = 1 - alpha;
  const piR = alpha / (1 - q * q / 2 - q * q * q / 2);
  const piA = q * piR / 2;
  const piB = q * piR / 2 + q * piA;
  const r2 = conservedSharePure(['r'], ['r', 'a', 'b'], alpha,
    closureOf([['r', 'a'], ['r', 'b'], ['a', 'b']]), 'toRoots', 5000, 1e-14).shares;
  check('exact solve diamond: π_r matches the closed form', Math.abs(r2.get('r') - piR) < 1e-9);
  check('exact solve diamond: π_a matches the closed form', Math.abs(r2.get('a') - piA) < 1e-9);
  check('exact solve diamond: π_b matches the closed form', Math.abs(r2.get('b') - piB) < 1e-9);
  check('exact solve diamond: closed form itself conserves to 1', Math.abs(piR + piA + piB - 1) < 1e-12);
}

// ── 3. The bounded layer's contracts ────────────────────────────────────────

function boundedContracts() {
  // An unreachable candidate is forced in: share 0, no gated path — reported,
  // never silently absent.
  {
    const out = edgesToMap([['r', 'a']]);
    const b = boundedConservedShare(['r'], ['island'], out, 0.15);
    check('unreachable candidate: share 0', (b.shares.get('island') ?? 0) === 0);
    check('unreachable candidate: not reachable (no gated path)', !b.reachable.has('island'));
  }

  // Route preservation under a small cap: honest 2-hop candidate behind a
  // low-weight middle survives a prune that drops a heavier off-route swarm,
  // and pruned_mass bounds the overstatement (monotonicity, 3.11q).
  {
    const edges = [['r', 'm'], ['m', 'c'], ['r', 'seed']];
    for (let i = 0; i < 30; i += 1) edges.push(['seed', `sy${i}`]);
    const out = edgesToMap(edges);
    const full = boundedConservedShare(['r'], ['c'], out, 0.15, 2000);
    const pruned = boundedConservedShare(['r'], ['c'], out, 0.15, 6);
    check('small cap: coverage_incomplete is declared', pruned.coverageIncomplete);
    check('small cap: the candidate keeps a gated path', pruned.reachable.has('c'));
    check('small cap: routes fit, so no understated flag', pruned.understated.size === 0);
    check('small cap: pruning can only RAISE the candidate (monotonicity)',
      pruned.shares.get('c') >= full.shares.get('c') - 1e-12);
    check('small cap: the rise is bounded by pruned_mass',
      pruned.shares.get('c') - full.shares.get('c') <= pruned.prunedMass + 1e-9);
    check('uncapped: nothing pruned, pruned_mass 0',
      full.prunedMass === 0 && !full.coverageIncomplete);
  }

  // Degenerate branch: more candidates than the cap — every candidate flagged
  // understated, never a silently reduced share.
  {
    const edges = [];
    const candidates = [];
    for (let i = 0; i < 12; i += 1) { edges.push(['r', `c${i}`]); candidates.push(`c${i}`); }
    const b = boundedConservedShare(['r'], candidates, edgesToMap(edges), 0.15, 4);
    check('degenerate cap: every candidate is flagged understated',
      candidates.every((c) => b.understated.has(c)));
    check('degenerate cap: coverage_incomplete is declared', b.coverageIncomplete);
  }

  // lensReport edge hygiene: self-edges dropped (1.27), duplicate edges change
  // nothing (dedup before true out-degree), no roots means no lens.
  {
    const base = lensReport([['r', 'a']], ['r'], ['a']);
    const noisy = lensReport([['r', 'a'], ['r', 'a'], ['a', 'a']], ['r'], ['a']);
    check('lensReport: duplicate and self edges change nothing',
      Math.abs(base.shares[0].share - noisy.shares[0].share) < 1e-12);
    const noLens = lensReport([['r', 'a']], [], ['a']);
    check('lensReport: no roots means no lens (empty shares)', noLens.shares.length === 0);
    check('lensReport: root-reachable candidate has a gated path', base.shares[0].hasGatedPath);
    let threw = false;
    try { lensReport([], ['r'], ['a'], 1.5); } catch { threw = true; }
    check('lensReport: alpha outside (0,1) is refused', threw);
  }
}

// ── the suite, over a given implementation (so --selftest can feed defects) ──

function run() {
  console.log('--- 1. the Rust property fixtures, re-run on the JS port ---');
  const errs = rustProperties(conservedSharePure, weightedShare);
  for (const e of errs) { console.log(`  FAIL: ${e}`); failures += 1; }
  if (errs.length === 0) console.log('  PASS: all six Rust-pinned properties hold on lens.js');
  console.log('\n--- 2. independent exact solves (closed form, no power iteration) ---');
  exactSolves();
  console.log('\n--- 3. the bounded layer\'s contracts ---');
  boundedContracts();
}

if (SELFTEST) {
  // The suite must be able to fail. Feed it three historically real defects
  // and require each to trip the matching property.
  let ok = true;
  const expectErrors = (name, errs) => {
    if (errs.length === 0) { console.error(`SELFTEST FAIL: "${name}" did not trip the suite`); ok = false; }
    else console.log(`selftest ok: "${name}" → ${errs.length} error(s)`);
  };
  // (a) Uniform dangling — §8.1's forbidden rule, swarm share grows with size.
  const uniformPure = (roots, nodes, alpha, out, _mode, maxIter, tol) =>
    conservedSharePure(roots, nodes, alpha, out, 'uniform', maxIter, tol);
  expectErrors('uniform dangling', rustProperties(uniformPure, weightedShare));
  // (b) A concave combiner — the splitting attack's last step.
  const sqrtCombiner = (pi, h, l) => Math.sqrt(weightedShare(pi, h, l));
  expectErrors('concave combiner', rustProperties(conservedSharePure, sqrtCombiner));
  // (c) In-set-degree truncation — ITEM-614-REVIEW FIX 1's actual bug: hide
  // targets outside the node set, so true out-degree shrinks to the in-set
  // count and an in-set sybil inherits the whole out-flow.
  const truncatedPure = (roots, nodes, alpha, out, mode, maxIter, tol) => {
    const inSet = new Set(nodes);
    return conservedSharePure(roots, nodes, alpha,
      (a) => out(a).filter((v) => inSet.has(v)), mode, maxIter, tol);
  };
  expectErrors('in-set-degree truncation', rustProperties(truncatedPure, weightedShare));
  // And the real implementation must pass clean.
  const clean = rustProperties(conservedSharePure, weightedShare);
  if (clean.length !== 0) { console.error('SELFTEST FAIL: the real lens.js is not clean'); ok = false; }
  else console.log('selftest ok: the real lens.js passes clean');
  process.exit(ok ? 0 : 1);
}

run();
console.log('');
if (failures) {
  console.error(`check-lens-mirror: ${failures} CHECK(S) FAILED — site/read/lens.js has drifted from the Rust share semantics.`);
  process.exit(1);
}
console.log('check-lens-mirror: the browser lens matches the Rust share — Rust-pinned properties, exact solves, bounded contracts. OK');
