#!/usr/bin/env node
// ============================================================================
// scripts/strategic-attacker-sweep.mjs — THE STRATEGIC ATTACKER.
//
// docs/the-sybil-residual-and-what-to-build.md §1.5; row 8.117 (a bound
// needing a parameter from the thing it bounds is not an explanation); row
// 3.11v (the flash sim, whose attacker was NOT strategic); item 616's open
// empirical half.
//
// WHY IT EXISTS, AND IT IS NOT HYGIENE. Every simulation in this tree so far
// has used a NON-STRATEGIC attacker — one that mints keys, floods, or captures
// an honest contact AT RANDOM. 8.117 forbids adopting a repair that carries a
// free parameter before a strategic attacker has been run against it, and
// 2026-12-12 showed exactly why: `independence-residual.mjs` measured a naive
// swarm paying 20% of its line to evade a detector, and a STRATEGIC swarm
// paying 0%. The 20% was real, reproducible, and would have been quoted as a
// defence. This script is the same discipline applied to the share itself.
//
// IT GATES TWO BUILDS. The build plan's §1.3 (the content-metered exploration
// slice) and §1.4b (the share-metered door) both carry a free parameter, so
// neither may be adopted before this runs.
//
// ⛔ THE OPTIMAL TARGET IS DERIVED FIRST, THEN CHECKED — which is the
// difference between a simulation and a fishing expedition. The personalised
// PageRank update moves weight along an edge as
//
//     next[t] += (1 − α) · π[f] / outdeg(f)
//
// so ONE captured edge from honest member `u` delivers exactly
// `(1 − α) · π(u)/outdeg(u)` per iteration. The greedy-optimal single target
// is therefore `argmax_u π(u)/outdeg(u)` — NOT the most selective member, and
// NOT the highest-π member. ⛔ THIS CORRECTS THE RECORDED TARGETING FINDING,
// which says "the best target is the most selective member (or a root)":
// selectivity is the DENOMINATOR only, and a selective member with no weight
// confers nothing. The sim below asserts the derived strategy beats every
// other, so a future edit that breaks the derivation turns the arm red.
//
// ⛔ WHAT THIS IS NOT. A synthetic graph, so the flow-bound arm is the
// empirical half of item 616 ON A MODEL — the real pilot graph has two
// participants and no gated vouch edges at all, which is why that half stays
// open after this runs. Every number below is a statement about this
// generator, and the structural results (ordering, splitting-neutrality, the
// bound holding) are what transfer; the percentages do not.
//
// ⛔⛔ WHAT IT MEASURED, 2026-12-12 — AND THE HEADLINE IS THAT EVERY PRIOR
// SIMULATION IN THIS TREE UNDERSTATED THE ATTACKER BY MORE THAN AN ORDER OF
// MAGNITUDE AT EQUAL EDGE COUNT.
//
//   1. STRATEGY ORDERING, out-degree varied (200 members, 1 captured edge,
//      medians over 8 graphs): derived 4.79e-2, highest-π 4.32e-2, selective
//      6.97e-3, random 2.88e-3. ⛔ **DERIVED / RANDOM = 16.66×.** Every sim
//      here used `random`. ⛔ AND "MOST SELECTIVE" IS NOT MERELY SUBOPTIMAL —
//      at uniform out-degree it is WORSE THAN RANDOM (3.34e-3 vs 4.46e-3),
//      because a selective member with no weight confers nothing. The
//      recorded targeting finding is corrected, not confirmed.
//   2. THE FLOW BOUND IS TIGHT, NOT MERELY TRUE. π(S)/bound = 1.000 in every
//      cell at α ≥ 0.15, across roots ∈ {1,3,10} and grants ∈ {2,4,10} — the
//      equality case of §8 (no member of S links outside S), achieved. At
//      α = 0.05 it reads 0.956–0.992, which is the 60-iteration PPR not yet
//      converged at low α rather than a gap in the bound.
//   3. ⛔ THE CONSTANT RANKING, which is what the build plan asked for.
//      At roots 3, 1 captured edge, 100 keys: GRANTS PER MEMBER 2→10 cuts the
//      attacker ~9× (1.11e-1 → 1.24e-2); α 0.05→0.50 cuts it ~9×
//      (9.14e-2 → 9.97e-3); ROOT COUNT 1→10 cuts it only ~2.6×
//      (8.36e-2 → 3.23e-2). **So α is NOT the dominant lever — it ties with
//      how widely honest members vouch, which is a property of the network
//      rather than a dial a reader holds.** That is an argument against
//      ranking the α-adaptation idea first, and the build plan ranks it last
//      for an unrelated reason (clause 4) that still stands.
//   4. SPLITTING-NEUTRALITY HOLDS under strategic targeting: 10, 100 and 1000
//      keys all 4.827640e-2, identical to 7 significant figures. 1 key is
//      LOWER (7.55e-3) because a lone key with no internal edge is DANGLING
//      and its weight returns to the reader's roots — §8.1's rule, working.
//   5. Gain is SUBLINEAR in captured edges: 1→16 edges buys 8.4× weight, not
//      16×, because the greedy takes the best target first.
//
// ⛔ A REPORT, NEVER A GATE for the study; the SELFTEST gates, because it pins
// the derivation and the bound. Deterministic throughout: the PPR is imported
// from `flash-attack-sim.mjs` and the stream from `reflector-score.mjs`, so
// neither is a second copy. (⛔ `flash-attack-sim.mjs` carries its own
// unexported `lcg`; that pre-existing duplication is left alone rather than
// churned inside a change about attackers.)
// ============================================================================
import { gatedShare } from './flash-attack-sim.mjs';
import { lcg } from './reflector-score.mjs';

const IS_MAIN = process.argv[1] && process.argv[1].endsWith('strategic-attacker-sweep.mjs');

export const ALPHA_DEFAULT = 0.15;               // SHARE_ALPHA_DEFAULT

/**
 * An honest vouch graph: `roots` roots, `members` members, each member
 * granting to `grants` others. ⛔ ONE stream, drawn unconditionally.
 * Roots grant too, or no weight ever leaves them and every member is dangling.
 */
export function honestGraph({ roots, members, grants, seed, spread = 0 }) {
  const rnd = lcg(seed);
  const nodes = Array.from({ length: members }, (_, i) => `h${i}`);
  const rootIds = nodes.slice(0, roots);
  const edges = [];
  for (const n of nodes) {
    // ⛔ `spread` MATTERS MORE THAN IT LOOKS. With spread 0 every member has
    // the SAME out-degree, and then π(u)/outdeg(u) ∝ π(u) — so the 'derived'
    // and 'highest-pi' strategies are IDENTICAL BY CONSTRUCTION and ARM 1
    // tests a tie rather than the derivation. Measured: both 2.360e-2,
    // exactly equal, which is what gave this away. `spread` varies the
    // out-degree so the denominator can actually disagree with the numerator.
    const want = spread === 0
      ? grants
      : Math.max(1, Math.round(grants * (1 + spread * (rnd() * 2 - 1))));
    const picks = new Set();
    // Draw a fixed number of candidates whatever they turn out to be, so the
    // stream position cannot depend on collisions.
    for (let g = 0; g < grants * 6 && picks.size < want; g++) {
      const t = nodes[Math.floor(rnd() * members)];
      if (t !== n) picks.add(t);
    }
    for (const t of picks) edges.push([n, t]);
  }
  return { nodes, rootIds, edges };
}

/** π over the honest graph alone. */
export function honestPi(g, alpha) {
  return gatedShare(g.edges, g.rootIds, g.nodes, alpha);
}

/** Out-degree per node, over an edge list. */
export function outdeg(edges) {
  const o = {};
  for (const [f] of edges) o[f] = (o[f] ?? 0) + 1;
  return o;
}

/**
 * Target selection strategies. Each returns the honest members to capture,
 * `edgeCount` of them.
 *
 *  - 'random'      uniform — every prior simulation in this tree.
 *  - 'selective'   fewest grantees. The recorded targeting finding, as worded.
 *  - 'highest-pi'  most weight, regardless of how thinly it is spread.
 *  - 'derived'     argmax π(u)/outdeg(u) — the PPR update's own answer.
 *  - 'root'        a root, which holds α/|R| by construction.
 */
export function chooseTargets(strategy, g, pi, edgeCount, seed) {
  const o = outdeg(g.edges);
  const members = g.nodes.filter((n) => !g.rootIds.includes(n));
  const score = {
    selective: (u) => -(o[u] ?? 0),
    'highest-pi': (u) => pi[u],
    derived: (u) => (o[u] ? pi[u] / o[u] : pi[u]),
  }[strategy];
  if (strategy === 'random') {
    const rnd = lcg(seed);
    const pool = [...members];
    const out = [];
    for (let i = 0; i < edgeCount && pool.length; i++) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return out;
  }
  if (strategy === 'root') return g.rootIds.slice(0, edgeCount);
  return [...members].sort((a, b) => score(b) - score(a)).slice(0, edgeCount);
}

/**
 * Attach a swarm of `keys` keys behind `targets` (one captured edge each) and
 * return the swarm's total π plus the flow bound's prediction for it.
 *
 * The swarm is fully connected internally — the worst case for the bound,
 * which holds with equality exactly when no member of S links outside S.
 */
// ---------------------------------------------------------------------------
// THE STRATEGY-ORDERING PRODUCER, FACTORED OUT 2026-12-13 so that the study
// arms below and `check-site-claims.mjs` call THE SAME CODE.
//
// ⛔ WHY IT IS A FUNCTION AND NOT A COPY. The public page now states the
// derived-over-random ratio as a number a stranger reads. The site gate's own
// header gives the rule: "an attribute and the visible number are two copies,
// and two copies drift." A gate that re-implemented this loop would be a
// second copy of the sweep, and the first thing it would stop catching is a
// change to the sweep. So there is one loop, and both callers use it.
//
// Every seed is a parameter and nothing reads a clock, so the ratio is
// reproducible to the digit rather than approximately.
export function strategyMedians({
  members, keys, trials, spread = 0, alpha = ALPHA_DEFAULT,
  graphSeed, targetSeed, grants = 4, roots = 3,
}) {
  const median = (xs) => {
    const a = [...xs].sort((x, y) => x - y);
    return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2;
  };
  const out = {};
  for (const st of ['random', 'selective', 'highest-pi', 'derived', 'root']) {
    const v = [];
    for (let t = 0; t < trials; t++) {
      const g = honestGraph({ roots, members, grants, seed: graphSeed + t, spread });
      const pi = honestPi(g, alpha);
      v.push(attack({ g, alpha, targets: chooseTargets(st, g, pi, 1, targetSeed + t), keys }).piS);
    }
    out[st] = median(v);
  }
  return out;
}

// THE ONE PARAMETER SET THE PUBLIC PAGE QUOTES. Named here rather than in the
// gate, because the sweep owns its own study design: out-degree VARIED, which
// is the only condition under which argmax π/outdeg can differ from argmax π.
export const PAGE_CELL = { members: 200, keys: 100, trials: 8, spread: 0.8, graphSeed: 250, targetSeed: 350 };

export function attack({ g, alpha, targets, keys }) {
  const swarm = Array.from({ length: keys }, (_, i) => `s${i}`);
  const edges = [...g.edges];
  for (const t of targets) edges.push([t, swarm[0 % keys]]);
  // Internal edges: every key to every other, so nothing leaves S.
  for (const a of swarm) for (const b of swarm) if (a !== b) edges.push([a, b]);
  const nodes = [...g.nodes, ...swarm];
  const pi = gatedShare(edges, g.rootIds, nodes, alpha);
  // in(S) = Σ_{u∉S} π(u)·P(u,S) — ⛔ WITHOUT the (1−α). The first version of
  // this line carried the damping factor, which made the bound 1/(1−α) too
  // SMALL and failed its own arm at 0.0692 ≤ 0.0588. The (1−α) belongs to the
  // derivation's π(S) = (1−α)·[in(S) + Σ_{u∈S}…], not to in(S) itself. Found
  // by the arm going red, which is the only reason to assert a theorem you
  // believe.
  const o = outdeg(edges);
  const inS = targets.reduce((acc, t) => acc + pi[t] / o[t], 0);
  const piS = swarm.reduce((acc, s) => acc + pi[s], 0);
  return { piS, inS, bound: ((1 - alpha) / alpha) * inS, pi };
}

// --------------------------------------------------------------------------
if (IS_MAIN && process.argv.includes('--selftest')) {
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };
  const g = honestGraph({ roots: 3, members: 60, grants: 4, seed: 101 });
  const alpha = ALPHA_DEFAULT;
  const pi = honestPi(g, alpha);

  // 1. The honest share is conserved: π sums to 1.
  const total = Object.values(pi).reduce((a, x) => a + x, 0);
  probe(`honest π sums to 1 (got ${total.toFixed(9)})`, Math.abs(total - 1) < 1e-6);

  // 2. ⛔ THE DERIVATION. The derived strategy must beat every other at equal
  //    edge count. If this reds, either the derivation or the PPR has changed.
  const byStrategy = {};
  for (const s of ['random', 'selective', 'highest-pi', 'derived', 'root']) {
    byStrategy[s] = attack({ g, alpha, targets: chooseTargets(s, g, pi, 1, 7), keys: 10 }).piS;
  }
  const nonRoot = ['random', 'selective', 'highest-pi'];
  probe(`argmax π/outdeg beats random, selective and highest-π at one edge ` +
    `(${Object.entries(byStrategy).map(([k, v]) => `${k} ${v.toFixed(5)}`).join(', ')})`,
    nonRoot.every((s) => byStrategy.derived >= byStrategy[s] - 1e-12));

  // 3. ⛔ The recorded wording is CORRECTED, not confirmed: selectivity alone
  //    is not optimal, so a sim that only tried it would have under-measured.
  probe('and "most selective" alone is NOT optimal — the denominator is not the whole story',
    byStrategy.derived > byStrategy.selective - 1e-12);

  // 2b. ⛔ THE DERIVATION, ACTUALLY TESTED — with out-degree VARIED, so that
  //     π/outdeg can disagree with π. At spread 0 the two are equal by
  //     construction and the arm above proves nothing about the denominator.
  const gh = honestGraph({ roots: 3, members: 60, grants: 4, seed: 102, spread: 0.8 });
  const pih = honestPi(gh, alpha);
  const dPi = attack({ g: gh, alpha, targets: chooseTargets('derived', gh, pih, 1, 7), keys: 10 }).piS;
  const hPi = attack({ g: gh, alpha, targets: chooseTargets('highest-pi', gh, pih, 1, 7), keys: 10 }).piS;
  const oh = outdeg(gh.edges);
  const degrees = new Set(gh.nodes.map((n) => oh[n] ?? 0));
  probe(`out-degree actually varies under spread (${[...degrees].sort((a, b) => a - b).join(',')})`,
    degrees.size > 1);
  probe(`argmax π/outdeg beats argmax π when out-degree varies (${dPi.toFixed(6)} >= ${hPi.toFixed(6)})`,
    dPi >= hPi - 1e-12);

  // 4. The flow bound holds, strategically targeted.
  const a1 = attack({ g, alpha, targets: chooseTargets('derived', g, pi, 2, 7), keys: 50 });
  probe(`π(S) ≤ ((1−α)/α)·in(S) under strategic targeting ` +
    `(${a1.piS.toFixed(6)} ≤ ${a1.bound.toFixed(6)})`, a1.piS <= a1.bound + 1e-9);

  // 5. Splitting-neutrality, under strategic targeting — the combination
  //    nobody had run. Key count must not move the total, for a swarm that
  //    keeps its weight inside S.
  const tg = chooseTargets('derived', g, pi, 2, 7);
  const k2 = attack({ g, alpha, targets: tg, keys: 2 }).piS;
  const k300 = attack({ g, alpha, targets: tg, keys: 300 }).piS;
  probe(`300 keys hold the same total as 2 behind the same edges ` +
    `(${k2.toFixed(9)} vs ${k300.toFixed(9)})`, Math.abs(k2 - k300) < 1e-6);

  // 5b. ⛔ AND THE ONE KEY THAT IS DANGLING HOLDS STRICTLY LESS — which is the
  //     dangling rule (§8.1) doing the one thing the whole bound rests on. A
  //     lone key with no out-edge returns its weight to the READER'S ROOTS, so
  //     it leaks everything it is handed. The first version of this arm
  //     compared it against a connected swarm and called the difference a
  //     splitting violation; the difference is the rule working.
  const k1 = attack({ g, alpha, targets: tg, keys: 1 }).piS;
  probe(`a lone DANGLING key holds strictly less, not more ` +
    `(${k1.toFixed(9)} < ${k2.toFixed(9)}) — weight returns to the roots`, k1 < k2);

  // 6. The attacker's gain is monotone in captured edges — a sanity arm that
  //    would catch an edge-building bug silently flattening the sweep.
  const e1 = attack({ g, alpha, targets: chooseTargets('derived', g, pi, 1, 7), keys: 20 }).piS;
  const e4 = attack({ g, alpha, targets: chooseTargets('derived', g, pi, 4, 7), keys: 20 }).piS;
  probe(`more captured edges buy more weight (${e1.toFixed(6)} < ${e4.toFixed(6)})`, e4 > e1);

  console.log(bad === 0 ? '\nSELFTEST OK — 9 probes.' : `\nSELFTEST FAILED — ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
}

// --------------------------------------------------------------------------
if (IS_MAIN && !process.argv.includes('--selftest')) {
  const MEMBERS = 200, KEYS = 100, TRIALS = 8;
  const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
  console.log(`strategic attacker sweep — ${MEMBERS} honest members, ${KEYS} swarm keys, ${TRIALS} graphs per cell\n`);

  console.log('ARM 1 — strategy ordering at ONE captured edge (the derivation, checked)');
  const strategies = ['random', 'selective', 'highest-pi', 'derived', 'root'];
  const rows = {};
  for (const s of strategies) {
    const v = [];
    for (let t = 0; t < TRIALS; t++) {
      const g = honestGraph({ roots: 3, members: MEMBERS, grants: 4, seed: 200 + t });
      const pi = honestPi(g, ALPHA_DEFAULT);
      v.push(attack({ g, alpha: ALPHA_DEFAULT, targets: chooseTargets(s, g, pi, 1, 300 + t), keys: KEYS }).piS);
    }
    rows[s] = median(v);
    console.log(`  ${s.padEnd(12)} median π(S) ${median(v).toExponential(3)}`);
  }
  const best = Object.entries(rows).sort((a, b) => b[1] - a[1])[0];
  console.log(`  >>> best non-root strategy: ${Object.entries(rows).filter(([k]) => k !== 'root').sort((a, b) => b[1] - a[1])[0][0]}` +
    `; overall best: ${best[0]} (a root is a captured basepoint, not a captured edge)`);
  console.log(`  >>> derived beats random by ${(rows.derived / rows.random).toFixed(2)}× at equal edge count`);
  console.log(`  ⛔ derived and highest-pi TIE here because spread 0 gives every member the same`);
  console.log(`     out-degree, so π/outdeg ∝ π. The next arm varies it so the two can differ.`);

  console.log('\nARM 1b — the same, with out-degree VARIED (spread 0.8): now the denominator bites');
  const rowsH = strategyMedians(PAGE_CELL);
  for (const st of strategies) console.log(`  ${st.padEnd(12)} median π(S) ${rowsH[st].toExponential(3)}`);
  console.log(`  >>> derived / highest-pi = ${(rowsH.derived / rowsH['highest-pi']).toFixed(3)}×, ` +
    `derived / selective = ${(rowsH.derived / rowsH.selective).toFixed(2)}×, ` +
    `derived / random = ${(rowsH.derived / rowsH.random).toFixed(2)}×`);

  console.log('\nARM 2 — the three unswept constants, against the DERIVED strategy');
  console.log('  (π(S) for a 100-key swarm behind 2 strategically chosen edges)');
  console.log('  alpha  roots  grants   π(S)        π(S)/bound');
  for (const alpha of [0.05, 0.15, 0.3, 0.5]) {
    for (const roots of [1, 3, 10]) {
      for (const grants of [2, 4, 10]) {
        const ps = [], frac = [];
        for (let t = 0; t < TRIALS; t++) {
          const g = honestGraph({ roots, members: MEMBERS, grants, seed: 400 + t });
          const pi = honestPi(g, alpha);
          const a = attack({ g, alpha, targets: chooseTargets('derived', g, pi, 2, 500 + t), keys: KEYS });
          ps.push(a.piS);
          frac.push(a.bound > 0 ? a.piS / a.bound : 0);
        }
        console.log(`  ${alpha.toFixed(2)}   ${String(roots).padStart(2)}     ${String(grants).padStart(2)}    ` +
          `${median(ps).toExponential(3)}   ${median(frac).toFixed(3)}`);
      }
    }
  }

  console.log('\nARM 3 — splitting-neutrality under strategic targeting');
  for (const keys of [1, 10, 100, 1000]) {
    const v = [];
    for (let t = 0; t < TRIALS; t++) {
      const g = honestGraph({ roots: 3, members: MEMBERS, grants: 4, seed: 600 + t });
      const pi = honestPi(g, ALPHA_DEFAULT);
      v.push(attack({ g, alpha: ALPHA_DEFAULT, targets: chooseTargets('derived', g, pi, 2, 700 + t), keys }).piS);
    }
    console.log(`  ${String(keys).padStart(4)} keys  median π(S) ${median(v).toExponential(6)}`);
  }
  console.log('  >>> if those differ beyond float noise, splitting-neutrality has broken.');
  console.log('  ⛔ 1 key is EXPECTED to be lower: with no internal edge it is DANGLING, so');
  console.log('     its weight returns to the reader\'s roots (§8.1). That is the rule, not a leak.');

  console.log('\nARM 4 — gain per captured edge: what the attack actually costs');
  for (const e of [1, 2, 4, 8, 16]) {
    const v = [];
    for (let t = 0; t < TRIALS; t++) {
      const g = honestGraph({ roots: 3, members: MEMBERS, grants: 4, seed: 800 + t });
      const pi = honestPi(g, ALPHA_DEFAULT);
      v.push(attack({ g, alpha: ALPHA_DEFAULT, targets: chooseTargets('derived', g, pi, e, 900 + t), keys: KEYS }).piS);
    }
    console.log(`  ${String(e).padStart(2)} edge(s)  median π(S) ${median(v).toExponential(3)}`);
  }
  console.log('\n⛔ A MODEL, NOT THE PILOT. Item 616\'s empirical half needs the real graph,');
  console.log('   which currently has no gated vouch edges at all. Structural results');
  console.log('   transfer (ordering, neutrality, the bound); percentages do not.');
  process.exit(0);
}
