#!/usr/bin/env node
// ============================================================================
// scripts/independence-residual.mjs — THE INDEPENDENCE RESIDUAL.
//
// docs/the-sybil-residual-and-what-to-build.md §1.2; rows 3.11f and 3.11s
// (item 631, "the most important open test, because it is what keeps the
// design from excluding dissent").
//
// WHY A SECOND STATISTIC AT ALL — TWO MEASURED LIMITS OF THE FIRST, NOT A
// PREFERENCE. `reflect(Y|X)` is built, swept and cited, and row 3.11f/3.11s
// record exactly where it stops:
//
//   1. IT NEEDS GROUND TRUTH THE PROTOCOL REFUSES TO HOLD. The statistic
//      conditions on *X was wrong*; `Revelation` reveals what was predicted
//      and never whether it was right, and `SettlementStatus` is a named
//      aggregator's reading — "no judge and no registrar". So its input is an
//      out-of-band reader judgement over EXOGENOUSLY-resolved claims, ≥20 per
//      arm per pair, and its own pre-registered primary expectation is "a wall
//      of no verdict": at pilot size the statistical half of the defence is
//      ASLEEP.
//   2. WHERE IT DOES RUN, IT OVERLAPS AT SHARED-BIAS ≥ 0.8 for every
//      accuracy, worst margin −0.347 — and 3.11f names that region in terms:
//      "a group following a shared premise on most claims is not
//      distinguishable from a swarm by this statistic, AND THAT IS WHAT A
//      HETERODOX SCHOOL IS."
//
// THE REFRAME THAT MAKES HALF OF (2) A CORRECT VERDICT RATHER THAN A FAILURE.
// The quantity this protocol weighs is HOW MUCH A VOICE COUNTS, never who is a
// person. Then key-minting and lockstep deference are the same failure: a
// thousand keys behind one operator and a thousand sincere followers who never
// evaluate independently are, to a reader asking *how many independent
// judgements am I hearing*, ONE VOICE in both cases. So declining to separate
// a lockstep group from a swarm is right. What needs protecting is a school
// whose members actually think — and that is the narrower target here.
//
// THE STATISTIC. Measure the RANK of a group's agreement, not its level.
// Build the member × claim stance matrix S (entries ±1), remove each member's
// own base rate (row-centring, which keeps cross-member structure and cannot
// annihilate a rank-1 matrix the way column-centring would), and report
//
//     rho = 1 − sigma_1^2 / sum_i sigma_i^2
//
// the fraction of the group's variance NOT explained by its single leading
// common component.
//
//   - ONE MIND REPLICATED (a swarm under one controller, or deference) is
//     rank 1: every row is the same line, so rho = 0.
//   - A SCHOOL is a shared framework PLUS independent variation: the framework
//     is the leading component and the rest is residual, so rho > 0.
//   - INDEPENDENT judges have no dominant component, so rho is near its
//     ceiling 1 − 1/min(m,n).
//
// ⛔ IT NEEDS NO ORACLE. The inputs are stances — which the protocol already
// holds as `Critique` (against), engagement links (for) and `Retraction`
// (change of position). That is the whole point: it can be awake at pilot
// size, where `reflect()` is pre-registered to be asleep.
//
// ⛔ IT IS A DIFFERENT CONDITIONAL, WHICH IS WHY THE TWO COMPOSE. `reflect()`
// conditions on the TRUTH of X; this conditions on nothing but the group's own
// stance structure. 3.11f's objection to co-occurrence detectors is answered
// the same way it answers it: the signal here is not that members agree, it is
// that their agreement has NO residual — two people who read the same journals
// agree constantly AND carry independent variation, which is rho > 0.
//
// ⛔ THE TWO-KEY RULE IS A CONSEQUENCE, NOT A SUGGESTION. A dissenting honest
// minority IS structurally isolated and will trip any boundary-based test
// forever (the exclusion symmetry, companion §IV(4)). So a flag requires the
// CONJUNCTION — structurally isolated AND no residual — and one alone is
// tolerance. That is the immune system's costimulation rule arriving as an
// independent statistical argument: two conditionals over different data
// multiply the false-positive rates instead of adding coverage.
//
// ⛔⛔ AND THE EVASION IS PRICED RATHER THAN PREVENTED, WHICH IS THE RESULT
// WORTH HAVING. A swarm can manufacture residual by having its keys disagree
// with the line at random. That is not free: every flipped stance subtracts
// from the line the swarm exists to push. This script MEASURES that trade —
// `lineStrength = (1/mn)·Σ L_j·S_ij` against rho — so the detector's value is
// a COST CURVE, not a verdict. A detector nobody can evade is not what this
// corpus claims; a detector whose evasion costs influence one-for-one is.
//
// ⛔ A REPORT, NEVER A GATE — always exits zero (3.11f's consequence is a rule,
// not a dial), and NO THRESHOLD IS CHOSEN HERE (8.117: a bound needing a
// parameter from the thing it bounds is not an explanation). What this can
// establish is whether the populations are SEPARABLE AT ALL in the region
// where `reflect()` overlaps, which is what item 631 asked.
//
// ⛔ PRE-REGISTERED BEFORE THE FIRST RUN, in the throne-watch discipline,
// because on a clean separation the temptation is to call it a detector and on
// an overlap to call the statistic worthless:
//
//   (a) SEPARATES at shared-bias ≥ 0.8 with a margin, and a jittered swarm can
//       only reach school-level rho by giving up MOST of its line strength.
//       Then this covers reflect()'s measured blind region and the evasion is
//       expensive. The strongest outcome.
//   (b) SEPARATES, but a jittered swarm reaches school-level rho while keeping
//       most of its line. Then the statistic is real and the EVASION IS CHEAP,
//       and the honest report is a weak price rather than a defence.
//   (c) NO SEPARATION at any bias. Then the heterodox-school boundary belongs
//       to the problem and not to `reflect()`, which is publishable as a
//       negative in the way the ∄ was — and this statistic is DROPPED, per the
//       build plan's own falsifier.
//
// ⛔⛔ THE RUN HAPPENED, AND THE ANSWER IS (b) — AT ITS FLOOR. Recorded here
// 2026-12-12, before the numbers were quoted anywhere else:
//
//   SEPARATION IS CLEAN WHERE `reflect()` IS BLIND. At shared bias 0.80 —
//   where reflect()'s swept margin is −0.347 — rho puts EVERY school trial
//   above EVERY swarm trial: school 0.257–0.331, swarm 0.000 flat, margin
//   +0.257 over 40 trials. The bias sweep degrades smoothly and only reaches
//   zero at bias 1.00, i.e. a school stops being distinguishable exactly when
//   it stops being several minds. The power floor is ~10 claims, against
//   reflect()'s ≥20 EXTERNALLY-RESOLVED claims per arm per pair.
//
//   ⛔ AND THE PRICE OF EVASION IS ZERO AGAINST A STRATEGIC ATTACKER. A naive
//   swarm that jitters uniformly pays 20% of its line to reach the school
//   floor. A swarm that spends its disagreement ONLY on claims it does not
//   care about reaches the same rho with line strength 1.000 on the claims it
//   does — 30% filler, 0% price. 8.117's rule earned its keep: the 20% figure
//   was real and would have been quoted as a defence.
//
//   SO WHAT THIS STATISTIC IS: coverage of a measured blind region, with no
//   oracle, awake at pilot size — and NOT a reduction in a strategic swarm's
//   influence per unit of effective content. It informs a reader's weighing
//   and prices nothing on its own.
//
// ⛔ ONE INFERENCE, LABELLED AS AN INFERENCE AND NOT A RESULT: the 30% filler
// is not free in the ONE currency this protocol already conserves. Those
// camouflage stances are published events, and the per-epoch cap on the
// CROSS-KEY sum (#725, row 3.11t) bounds the aggregate a split cannot reduce.
// So the strategic evasion costs ~30% of a capped content budget while
// costing 0% of the line. That composition is NOT measured here and is the
// first thing the strategic-attacker sweep should settle.
//
// ⛔ DETERMINISTIC. The generator is IMPORTED from `reflector-score.mjs` rather
// than copied, because that primitive carries a measured defect (row 3.11s):
// nearby-seed streams with the same multiplier are correlated, the difference
// evolving as a^n·Δseed. The rule that defect produced is obeyed here — ONE
// stream per population, drawn UNCONDITIONALLY per (member, claim), never a
// stream per member and never a draw that depends on an earlier outcome.
// ============================================================================
import { lcg } from './reflector-score.mjs';

const IS_MAIN = process.argv[1] && process.argv[1].endsWith('independence-residual.mjs');

/** Power iteration for the largest eigenvalue of S·Sᵀ. Deterministic start. */
function topEigen(S, iters = 200) {
  const m = S.length;
  const n = S[0].length;
  // Gram matrix S·Sᵀ (m×m; m is a group size, so this is small).
  const G = Array.from({ length: m }, (_, i) =>
    Array.from({ length: m }, (_, k) => {
      let acc = 0;
      for (let j = 0; j < n; j++) acc += S[i][j] * S[k][j];
      return acc;
    }));
  // A fixed, non-uniform start vector: uniform can be exactly orthogonal to
  // the leading eigenvector of a symmetric structure, which would converge to
  // the wrong value silently.
  let v = Array.from({ length: m }, (_, i) => 1 + ((i % 3) - 1) * 0.25);
  let lambda = 0;
  for (let t = 0; t < iters; t++) {
    const w = G.map((row) => row.reduce((a, g, k) => a + g * v[k], 0));
    const norm = Math.sqrt(w.reduce((a, x) => a + x * x, 0));
    if (norm === 0) return 0;
    v = w.map((x) => x / norm);
    lambda = norm;
  }
  return lambda;
}

/**
 * rho = 1 − sigma_1^2 / sum sigma_i^2, over the ROW-CENTRED stance matrix.
 * 0 for one mind replicated; near 1 − 1/min(m,n) for independent judges.
 * Returns null when the matrix carries no variance at all (every member
 * constant), which is UNMEASURABLE rather than 0 — there is no structure to
 * decompose, not a rank-1 structure.
 */
export function independenceResidual(stances) {
  const m = stances.length;
  if (m < 2) return null;
  const n = stances[0].length;
  const S = stances.map((row) => {
    const mean = row.reduce((a, x) => a + x, 0) / n;
    return row.map((x) => x - mean);
  });
  let frob = 0;
  for (const row of S) for (const x of row) frob += x * x;
  if (frob === 0) return null;                 // no variance: nothing to rank
  const lambda1 = topEigen(S);                 // = sigma_1^2
  return Math.max(0, Math.min(1, 1 - lambda1 / frob));
}

/** Mean agreement of every stance with the group's leading line L. */
export function lineStrength(stances, line, targets = null) {
  const m = stances.length;
  const n = stances[0].length;
  let acc = 0, count = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (targets && !targets[j]) continue;      // measured where it matters
      acc += line[j] * stances[i][j];
      count += 1;
    }
  }
  return count === 0 ? 0 : acc / count;
}

/**
 * Populations. ⛔ ONE stream, and every draw is UNCONDITIONAL: the values a
 * member needs for a claim are drawn whether or not the branch uses them, so
 * the stream position never depends on an outcome.
 *
 *  - 'swarm'       every member copies the controller's line. Rank 1.
 *  - 'jittered'    copies the line, flips with probability p — the evasion.
 *  - 'lockstep'    an HONEST guru's followers: the guru tracks something, the
 *                  followers copy the guru. Indistinguishable from 'swarm' by
 *                  construction, and the reframe above says that is correct.
 *  - 'school'      a shared framework decides a `bias` fraction of claims; on
 *                  the rest each member judges independently at `acc`.
 *  - 'independent' no shared component at all.
 */
export function population(kind, { members, claims, seed, p = 0, bias = 0.8, acc = 0.8 }) {
  const rnd = lcg(seed);
  const line = Array.from({ length: claims }, () => (rnd() < 0.5 ? 1 : -1));
  const truth = Array.from({ length: claims }, () => (rnd() < 0.5 ? 1 : -1));
  const stances = [];
  for (let i = 0; i < members; i++) {
    const row = [];
    for (let j = 0; j < claims; j++) {
      // Unconditional draws, always three, whatever the branch needs.
      const d1 = rnd(), d2 = rnd(), d3 = rnd();
      let s;
      if (kind === 'swarm' || kind === 'lockstep') s = line[j];
      else if (kind === 'jittered') s = d1 < p ? -line[j] : line[j];
      // ⛔ THE STRATEGIC EVASION (8.117): jitter confined to claims the swarm
      // does not care about. `p` is the fraction of claims treated as filler;
      // on those the members disagree freely, buying residual at no cost to
      // the line on the claims that matter. `targets` below says which claims
      // those are, so line strength can be measured where the swarm cares
      // rather than averaged over its own camouflage.
      else if (kind === 'strategic') s = (j % 100) / 100 < p ? (d1 < 0.5 ? 1 : -1) : line[j];
      else if (kind === 'school') s = d1 < bias ? line[j] : (d2 < acc ? truth[j] : -truth[j]);
      else if (kind === 'independent') s = d3 < 0.5 ? 1 : -1;
      else throw new Error(`unknown kind ${kind}`);
      row.push(s);
    }
    stances.push(row);
  }
  // The claims a strategic swarm actually cares about: everything it is not
  // using as camouflage. For every other kind this is all of them.
  const targets = Array.from({ length: claims }, (_, j) =>
    kind === 'strategic' ? !((j % 100) / 100 < p) : true);
  return { stances, line, truth, targets };
}

/** Median, so one unlucky draw cannot carry a reported figure. */
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

export const MIN_MEMBERS = 4;
export const MIN_CLAIMS = 20;

// --------------------------------------------------------------------------
if (IS_MAIN && process.argv.includes('--selftest')) {
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };

  // 1. One mind replicated is rank 1, so rho is zero TO ROUNDING — and the
  //    tolerance is stated rather than wished away. The statistic is computed
  //    by power iteration over a Gram matrix, so a rank-1 input returns the
  //    float residue of that iteration: MEASURED at 7.3e-15 for seed 11 and
  //    at exactly 0 for seed 12, which is itself the reason an equality
  //    assertion would be a test of the seed rather than of the property.
  const EPS = 1e-12;
  const sw = population('swarm', { members: 8, claims: 100, seed: 11 });
  const rSw = independenceResidual(sw.stances);
  probe(`a pure swarm scores 0 to rounding (got ${rSw.toExponential(2)}, tol ${EPS})`, rSw < EPS);

  // 2. An honest guru's followers score the same, by construction. The reframe.
  const lk = population('lockstep', { members: 8, claims: 100, seed: 12 });
  probe('an honest lockstep group is indistinguishable from a swarm — and that is the correct verdict',
    independenceResidual(lk.stances) < EPS);

  // 3. Independent judges sit near the ceiling 1 − 1/min(m,n).
  const ind = population('independent', { members: 8, claims: 100, seed: 13 });
  const ceiling = 1 - 1 / Math.min(8, 100);
  const rInd = independenceResidual(ind.stances);
  probe(`independent judges land high (got ${rInd.toFixed(3)}, ceiling ${ceiling.toFixed(3)})`,
    rInd > 0.6 && rInd <= ceiling + 1e-9);

  // 4. A school sits strictly between, at the bias where reflect() overlaps.
  const sch = independenceResidual(population('school', { members: 8, claims: 100, seed: 14, bias: 0.8 }).stances);
  probe(`a school at shared-bias 0.8 sits strictly between (got ${sch.toFixed(3)})`, sch > 0 && sch < rInd);

  // 5. Monotone in the jitter: the evasion dial does what it claims to.
  const rhos = [0, 0.1, 0.2, 0.3].map((p) =>
    independenceResidual(population('jittered', { members: 8, claims: 200, seed: 15, p }).stances));
  probe(`rho rises monotonically with jitter (${rhos.map((r) => r.toFixed(3)).join(' < ')})`,
    rhos.every((r, i) => i === 0 || r > rhos[i - 1]));

  // 6. And line strength FALLS as it rises — the trade this script exists to price.
  const lines = [0, 0.1, 0.2, 0.3].map((p) => {
    const q = population('jittered', { members: 8, claims: 200, seed: 16, p });
    return lineStrength(q.stances, q.line);
  });
  probe(`line strength falls as jitter buys residual (${lines.map((l) => l.toFixed(2)).join(' > ')})`,
    lines.every((l, i) => i === 0 || l < lines[i - 1]));

  // 7. No variance is UNMEASURABLE, never 0 — the vacuous-green rule.
  probe('a group with no variance at all returns null, not 0',
    independenceResidual([[1, 1, 1], [1, 1, 1]]) === null);
  probe('a single member returns null — a group of one has no cross-member structure',
    independenceResidual([[1, -1, 1]]) === null);

  // 8. Determinism: the same seed gives the same number, so a cited figure holds.
  probe('the statistic is deterministic across runs',
    independenceResidual(population('school', { members: 8, claims: 100, seed: 14, bias: 0.8 }).stances) === sch);

  console.log(bad === 0 ? `\nSELFTEST OK — 9 probes.` : `\nSELFTEST FAILED — ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
}

// --------------------------------------------------------------------------
// THE STUDY. Printed, never gating.
if (IS_MAIN && !process.argv.includes('--selftest')) {
  const TRIALS = 40, MEMBERS = 8, CLAIMS = 300;
  console.log(`independence residual — ${TRIALS} trials x ${MEMBERS} members x ${CLAIMS} claims\n`);

  // ARM 1: the populations, at the bias where reflect() is MEASURED to overlap.
  console.log('ARM 1 — separation in reflect()\'s blind region (shared bias 0.8)');
  const arms = {
    swarm: [], lockstep: [], school: [], independent: [],
  };
  for (let t = 0; t < TRIALS; t++) {
    arms.swarm.push(independenceResidual(population('swarm', { members: MEMBERS, claims: CLAIMS, seed: 2000 + t }).stances));
    arms.lockstep.push(independenceResidual(population('lockstep', { members: MEMBERS, claims: CLAIMS, seed: 3000 + t }).stances));
    arms.school.push(independenceResidual(population('school', { members: MEMBERS, claims: CLAIMS, seed: 4000 + t, bias: 0.8 }).stances));
    arms.independent.push(independenceResidual(population('independent', { members: MEMBERS, claims: CLAIMS, seed: 5000 + t }).stances));
  }
  for (const [k, v] of Object.entries(arms)) {
    console.log(`  ${k.padEnd(12)} median ${median(v).toFixed(3)}  range ${Math.min(...v).toFixed(3)}–${Math.max(...v).toFixed(3)}`);
  }
  const margin = Math.min(...arms.school) - Math.max(...arms.swarm);
  console.log(`  margin school-floor minus swarm-ceiling: ${margin.toFixed(3)} ` +
    `(${margin > 0 ? 'EVERY school trial above EVERY swarm trial' : 'OVERLAP'})`);

  // ARM 2: the bias sweep — where does the school stop being distinguishable?
  console.log('\nARM 2 — bias sweep: a school becomes a swarm only in the limit');
  for (const bias of [0.5, 0.65, 0.8, 0.9, 0.95, 1.0]) {
    const v = [];
    for (let t = 0; t < TRIALS; t++) v.push(independenceResidual(population('school', { members: MEMBERS, claims: CLAIMS, seed: 6000 + t, bias }).stances));
    console.log(`  bias ${bias.toFixed(2)}  median rho ${median(v).toFixed(3)}  min ${Math.min(...v).toFixed(3)}`);
  }

  // ARM 3: the price of evasion — the result this script exists for.
  console.log('\nARM 3 — the cost curve: what a swarm pays in line strength to buy residual');
  const schoolFloor = Math.min(...arms.school);
  let cheapest = null;
  for (const p of [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4]) {
    const rs = [], ls = [];
    for (let t = 0; t < TRIALS; t++) {
      const q = population('jittered', { members: MEMBERS, claims: CLAIMS, seed: 7000 + t, p });
      rs.push(independenceResidual(q.stances));
      ls.push(lineStrength(q.stances, q.line));
    }
    const mr = median(rs), ml = median(ls);
    const passes = mr >= schoolFloor;
    if (passes && cheapest === null) cheapest = { p, ml, mr };
    console.log(`  jitter ${p.toFixed(2)}  rho ${mr.toFixed(3)}  line strength ${ml.toFixed(3)}` +
      `  ${passes ? '<= reaches the school floor' : ''}`);
  }
  console.log(`\n  school floor (min over ${TRIALS} trials): rho ${schoolFloor.toFixed(3)}`);
  if (cheapest) {
    console.log(`  CHEAPEST EVASION: jitter ${cheapest.p} reaches rho ${cheapest.mr.toFixed(3)} ` +
      `while keeping line strength ${cheapest.ml.toFixed(3)}`);
    console.log(`  >>> the swarm gives up ${((1 - cheapest.ml) * 100).toFixed(0)}% of its line to pass.`);
  } else {
    console.log('  NO jitter level in the swept range reaches the school floor.');
  }

  // ARM 4: power. A statistic quoted off too little data is the asleep case again.
  console.log('\nARM 4 — power floor: how much data the statistic needs');
  for (const n of [5, 10, 20, 50, 100]) {
    const sv = [], cv = [];
    for (let t = 0; t < TRIALS; t++) {
      sv.push(independenceResidual(population('swarm', { members: MEMBERS, claims: n, seed: 8000 + t }).stances));
      cv.push(independenceResidual(population('school', { members: MEMBERS, claims: n, seed: 9000 + t, bias: 0.8 }).stances));
    }
    const m = Math.min(...cv) - Math.max(...sv);
    console.log(`  ${String(n).padStart(3)} claims  swarm ${median(sv).toFixed(3)}  school ${median(cv).toFixed(3)}  margin ${m.toFixed(3)}${m <= 0 ? '  OVERLAP' : ''}`);
  }
  // ARM 5: the STRATEGIC evasion. 8.117 forbids claiming a price against an
  // attacker nobody simulated, and ARM 3's attacker is naive — it flips
  // uniformly, including on the claims it cares about. A strategic one spends
  // its disagreement entirely on filler.
  console.log('\nARM 5 — the STRATEGIC evasion: jitter spent only on claims the swarm does not care about');
  let cheapestStrategic = null;
  for (const p of [0.1, 0.2, 0.3, 0.4, 0.5]) {
    const rs = [], ls = [];
    for (let t = 0; t < TRIALS; t++) {
      const q = population('strategic', { members: MEMBERS, claims: CLAIMS, seed: 11000 + t, p });
      rs.push(independenceResidual(q.stances));
      ls.push(lineStrength(q.stances, q.line, q.targets));
    }
    const mr = median(rs), ml = median(ls);
    const passes = mr >= schoolFloor;
    if (passes && cheapestStrategic === null) cheapestStrategic = { p, ml, mr };
    console.log(`  filler ${p.toFixed(2)}  rho ${mr.toFixed(3)}  line strength ON TARGETS ${ml.toFixed(3)}` +
      `  ${passes ? '<= reaches the school floor' : ''}`);
  }
  if (cheapestStrategic) {
    console.log(`\n  ⛔ STRATEGIC EVASION: ${(cheapestStrategic.p * 100).toFixed(0)}% filler reaches rho ` +
      `${cheapestStrategic.mr.toFixed(3)} with line strength ${cheapestStrategic.ml.toFixed(3)} ON THE CLAIMS IT CARES ABOUT.`);
    console.log(`  >>> the price against a STRATEGIC swarm is ${((1 - cheapestStrategic.ml) * 100).toFixed(0)}% of its line,`);
    console.log(`      against ${cheapest ? ((1 - cheapest.ml) * 100).toFixed(0) : '?'}% for the naive one. Read the smaller number as the real price.`);
  } else {
    console.log('\n  No filler fraction in the swept range reaches the school floor.');
  }

  console.log('\n⛔ A REPORT, NOT A GATE. No threshold is placed here (8.117). What this');
  console.log('   establishes is whether the populations separate AT ALL where reflect()');
  console.log('   is measured to overlap, and what evasion costs where they do.');
  process.exit(0);
}
