#!/usr/bin/env node
// ============================================================================
// scripts/swarm/n-eff.mjs — row 8.64's `[M]`: the effective number of
// independent observers in the swarm, over the whole enumerated state space.
//
// 8.64's claim is that observer diversity is NOT unverifiable: ρ is measurable
// and `N_eff = N/(1 + (N−1)ρ)` converts it, which replaces row 3.5's premise
// (*we cannot know how independent they are*) with a number. The numerator and
// denominator were already in the tree — `check-dispositions-mechanical.mjs`
// enumerates the swarm's entire behaviour as 60 deterministic states — so this
// is arithmetic over an existing exhaustive table rather than a new experiment.
// The enumeration is shared via `enumerate-states.mjs` so the two scripts
// cannot drift into enumerating different spaces.
//
// ---------------------------------------------------------------------------
// THE SCALAR ρ IS THE WRONG SUMMARY HERE, AND THAT IS THE RESULT
// ---------------------------------------------------------------------------
//
// `N/(1+(N−1)ρ̄)` assumes EXCHANGEABLE observers — one common ρ between every
// pair. This swarm is not exchangeable. Two dispositions share a mode and
// differ only by a threshold; the third has a different mode and fires on
// disjoint states. So the pairwise correlations carry mixed signs, and their
// MEAN is near zero not because the observers are independent but because a
// strong positive and two negatives cancel. Averaging that is not the same as
// independence, and a reader handed only ρ̄ would conclude the wrong thing.
//
// So both are reported, and the defensible one is named:
//
//   MEAN-ρ      N/(1+(N−1)ρ̄)       valid only under exchangeability
//   EIGENVALUE  (Σλ)²/Σλ² = N²/‖R‖²_F   the participation ratio of the
//                                   correlation matrix, which handles
//                                   mixed-sign structure correctly
//
// Both are reported with the pairwise matrix beside them, because the matrix is
// the finding and either scalar is a lossy projection of it.
//
// WHAT THIS NUMBER IS NOT. The correlation is computed over the enumerated
// state space with EVERY STATE WEIGHTED EQUALLY. That is a uniform prior over
// claims, and it is a declared assumption rather than a measurement: real claim
// traffic is not uniform over confidence x evidence x method. A different
// weighting gives a different ρ. What would remove the assumption is a
// frequency count over claims actually published, which this tree does not yet
// hold — so the figure below is exact for the design and provisional for the
// deployment.
//
//   node scripts/swarm/n-eff.mjs              the measurement
//   node scripts/swarm/n-eff.mjs --selftest   validate the arithmetic
// ============================================================================

import { vectors, enumerate } from './enumerate-states.mjs';
import { DISPOSITIONS } from './dispositions.mjs';

/** Pearson correlation. On 0/1 vectors this is the phi coefficient. Returns
 *  null for a constant vector: a zero-variance observer has no correlation
 *  with anything, and reporting 0 for it would read as "independent" when the
 *  truth is "it never varies, so the question does not apply". */
function corr(x, y) {
  const n = x.length;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0; let sxx = 0; let syy = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = x[i] - mx; const dy = y[i] - my;
    sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
  }
  if (sxx === 0 || syy === 0) return null;
  return sxy / Math.sqrt(sxx * syy);
}

/** N_eff under exchangeability. Clamped at N because ρ̄ < 0 drives the formula
 *  above N, which is not a count of anything — a sign that the assumption has
 *  failed rather than a swarm with more observers than it has. */
function nEffMean(N, rhoBar) {
  const raw = N / (1 + (N - 1) * rhoBar);
  return { raw, clamped: Math.min(raw, N), invalid: raw > N };
}

/** The participation ratio of a correlation matrix: (Σλ)²/Σλ². For a
 *  correlation matrix the trace is N, so Σλ = N, and Σλ² = ‖R‖²_F — which
 *  needs no eigendecomposition at all, only the sum of squared entries. */
function nEffEigen(R) {
  const N = R.length;
  let fro = 0;
  for (const row of R) for (const v of row) fro += v * v;
  return (N * N) / fro;
}

// --- selftest ---------------------------------------------------------------
if (process.argv.includes('--selftest')) {
  let ok = true;
  const say = (pass, msg) => { ok = ok && pass; console.log(`  ${pass ? 'ok  ' : 'FAIL'}  ${msg}`); };
  const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

  console.log('ARITHMETIC, VALIDATED ON CASES WITH KNOWN ANSWERS');
  // Identical observers: ρ = 1, both measures must collapse to 1.
  const same = [[1, 0, 1, 0], [1, 0, 1, 0], [1, 0, 1, 0]];
  const Rsame = same.map((a) => same.map((b) => corr(a, b)));
  say(near(nEffMean(3, 1).clamped, 1), 'three identical observers -> mean-ρ N_eff = 1');
  say(near(nEffEigen(Rsame), 1), 'three identical observers -> eigenvalue N_eff = 1');

  // Orthogonal observers: ρ = 0, both must return N.
  const ind = [[1, 1, 0, 0], [1, 0, 1, 0], [1, 0, 0, 1]];
  const Rind = ind.map((a) => ind.map((b) => corr(a, b)));
  const rhoInd = (corr(ind[0], ind[1]) + corr(ind[0], ind[2]) + corr(ind[1], ind[2])) / 3;
  say(near(rhoInd, 0, 1e-12), `three orthogonal observers -> ρ̄ = 0 (got ${rhoInd.toFixed(12)})`);
  say(near(nEffMean(3, 0).clamped, 3), 'and mean-ρ N_eff = 3');
  say(near(nEffEigen(Rind), 3, 1e-9), 'and eigenvalue N_eff = 3');

  // THE CASE THAT MATTERS: mixed signs with ρ̄ ≈ 0. The two measures must
  // DISAGREE, because that disagreement is what tells a reader the scalar has
  // failed. A test that only checked the agreeing cases would certify an
  // instrument that cannot report its own breakdown.
  const mixed = [[1, 1, 1, 0, 0, 0], [1, 1, 0, 1, 0, 0], [0, 0, 0, 1, 1, 1]];
  const Rmix = mixed.map((a) => mixed.map((b) => corr(a, b)));
  const rhoMix = (Rmix[0][1] + Rmix[0][2] + Rmix[1][2]) / 3;
  const mMix = nEffMean(3, rhoMix).clamped;
  const eMix = nEffEigen(Rmix);
  console.log(`  mixed-sign case: ρ̄ = ${rhoMix.toFixed(4)}, mean-ρ = ${mMix.toFixed(3)}, eigenvalue = ${eMix.toFixed(3)}`);
  say(Math.abs(mMix - eMix) > 0.05,
    'the two measures diverge under mixed signs — the scalar can be seen to fail');
  say(eMix < 3, 'and the eigenvalue measure still reports dependence the mean hides');

  // A constant observer must be reported, not silently scored 0.
  say(corr([1, 1, 1, 1], [1, 0, 1, 0]) === null,
    'a zero-variance observer returns null rather than 0 — "never varies" is not "independent"');

  console.log('');
  console.log(ok ? 'SELFTEST OK — the arithmetic is right on cases whose answers are known.'
    : 'SELFTEST FAILED.');
  process.exit(ok ? 0 : 1);
}

// --- the measurement --------------------------------------------------------
const { rows, expected, nondeterministic, fixtureOk } = enumerate();
if (!fixtureOk) { console.error('the method fixture does not match statesMethod — refusing to measure'); process.exit(2); }
if (rows.length !== expected || nondeterministic !== 0) {
  console.error(`the enumeration is not sound (${rows.length}/${expected}, ${nondeterministic} nondeterministic) — refusing to measure`);
  process.exit(2);
}

const v = vectors();
const names = [...v.keys()];
const N = names.length;
const statesPer = v.get(names[0]).length;

console.log('ROW 8.64 — N_eff OVER THE ENUMERATED SWARM STATES');
console.log('');
console.log(`${rows.length} states total: ${N} dispositions x ${statesPer} states each `
  + '(5 confidences x evidence present/absent x method stated/not).');
console.log('Exhaustive, not sampled, and deterministic — both verified above before measuring.');
console.log('');
console.log('DECISION VECTORS — where each disposition acts');
for (const n of names) {
  const a = v.get(n);
  console.log(`  ${n.padEnd(20)} ${a.join('')}   acts in ${a.reduce((s, x) => s + x, 0)} of ${statesPer}`
    + `   threshold=${DISPOSITIONS[n].minConfidenceToFlag} mode=${DISPOSITIONS[n].mode}`);
}

const R = names.map((a) => names.map((b) => corr(v.get(a), v.get(b))));
const anyNull = R.some((row) => row.some((x) => x === null));
console.log('');
console.log('PAIRWISE CORRELATION — and this matrix is the finding, not the scalar below');
const pairs = [];
for (let i = 0; i < N; i += 1) {
  for (let j = i + 1; j < N; j += 1) {
    pairs.push({ a: names[i], b: names[j], r: R[i][j] });
    const sameMode = DISPOSITIONS[names[i]].mode === DISPOSITIONS[names[j]].mode;
    console.log(`  ${names[i].padEnd(20)} vs ${names[j].padEnd(20)} r = ${R[i][j] === null ? 'n/a' : R[i][j].toFixed(4).padStart(8)}`
      + `   ${sameMode ? 'SAME mode' : 'different mode'}`);
  }
}

if (anyNull) {
  console.log('');
  console.log('A disposition has zero variance across the space, so no correlation is defined');
  console.log('for it and no N_eff is reportable. That is a finding about the swarm, not a gap.');
  process.exit(0);
}

const rhoBar = pairs.reduce((s, p) => s + p.r, 0) / pairs.length;
const mean = nEffMean(N, rhoBar);
const eigen = nEffEigen(R);

console.log('');
console.log('N_eff, TWO WAYS');
console.log(`  mean-ρ       ρ̄ = ${rhoBar.toFixed(4)}   N_eff = N/(1+(N−1)ρ̄) = ${mean.raw.toFixed(3)}`
  + `${mean.invalid ? '   INVALID: above N, so exchangeability has failed' : ''}`);
console.log(`  eigenvalue   N_eff = (Σλ)²/Σλ² = ${eigen.toFixed(3)}   of ${N}`);
console.log('');

const sameModePairs = pairs.filter((p) => DISPOSITIONS[p.a].mode === DISPOSITIONS[p.b].mode);
const diffModePairs = pairs.filter((p) => DISPOSITIONS[p.a].mode !== DISPOSITIONS[p.b].mode);
const spread = Math.max(...pairs.map((p) => p.r)) - Math.min(...pairs.map((p) => p.r));
const mixedSign = pairs.some((p) => p.r > 0) && pairs.some((p) => p.r < 0);

console.log('WHICH FIGURE TO USE, AND WHY IT IS NOT THE FIRST ONE');
if (mixedSign || spread > 0.3) {
  console.log(`  The pairwise correlations carry ${mixedSign ? 'MIXED SIGNS' : 'a spread of ' + spread.toFixed(2)},`);
  console.log('  so the observers are NOT exchangeable and the mean-ρ formula does not apply to');
  console.log(`  them. ρ̄ = ${rhoBar.toFixed(4)} is near zero by CANCELLATION, not by independence, and`);
  console.log(`  that is why the two figures differ by ${Math.abs(mean.clamped - eigen).toFixed(3)}.`);
  console.log(`  USE ${eigen.toFixed(2)}. The eigenvalue measure reports the dependence the mean hides.`);
} else {
  console.log('  The correlations are of one sign and tightly spread, so the observers are');
  console.log(`  approximately exchangeable and both figures are usable; they agree to`);
  console.log(`  ${Math.abs(mean.clamped - eigen).toFixed(3)}.`);
}

console.log('');
console.log('AND THE STRUCTURE INVERTS 8.64\'s EXPECTATION');
if (sameModePairs.length && diffModePairs.length) {
  const sm = sameModePairs.reduce((s, p) => s + p.r, 0) / sameModePairs.length;
  const dm = diffModePairs.reduce((s, p) => s + p.r, 0) / diffModePairs.length;
  console.log(`  same mode, different threshold:  mean r = ${sm.toFixed(4)}`);
  console.log(`  different mode:                  mean r = ${dm.toFixed(4)}`);
  console.log('');
  if (sm > dm) {
    console.log('  8.64 expected the SHARED THRESHOLD BAND to drive ρ high and N_eff to 1–2. The');
    console.log('  threshold is indeed what makes two dispositions similar — but it is the MODE');
    console.log('  that makes them different, and strongly enough to pull ρ̄ back to near zero.');
    console.log('  So the diversity in this swarm is carried by the MODE, not by the threshold.');
    console.log('');
    console.log('  WHICH BEARS ON 4.2 IN THE DIRECTION 8.64 DID NOT ANTICIPATE. Observers-as-');
    console.log('  entries would replace a mode — a published, checkable property of data — with');
    console.log('  a prompt. The mode is the thing supplying the independence here, so 4.2 would');
    console.log('  be trading away the measured source of diversity for an unmeasurable one.');
  }
}

console.log('');
console.log('THE ASSUMPTION THIS FIGURE RESTS ON, stated because it is not a measurement.');
console.log('  Every state is weighted EQUALLY — a uniform prior over');
console.log('  confidence x evidence x method. Real claim traffic is not uniform, and a');
console.log('  different weighting gives a different ρ. The figure is EXACT FOR THE DESIGN and');
console.log('  PROVISIONAL FOR THE DEPLOYMENT. What would remove the assumption is a frequency');
console.log('  count over claims actually published, which this tree does not yet hold.');
console.log('');
console.log(`  N = ${N}, so N_eff lies in [1, ${N}]. 8.64 quotes "ten channels worth 1.8 at`);
console.log('  ρ = 0.5" as the formula\'s general behaviour; it is not a claim about this swarm,');
console.log('  which has three dispositions and not ten.');
