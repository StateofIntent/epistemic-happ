#!/usr/bin/env node
// ============================================================================
// scripts/superadditive-scoring.mjs — IS THE HAPP'S LINEAR COMBINER ON THE
// SAFE BOUNDARY, AND WHAT WOULD MOVING OFF IT COST? Row 1.53, pre-registered
// 72cbbfef….
//
// THE IMPORTED CHARACTERIZATION (the 2026-12-13 revision, §11 new theorem 2,
// item 678): *"a scoring function over conserved shares resists splitting IFF
// it is superadditive; nonnegative-coefficient polynomials qualify, any
// strictly concave component (√, log) is subadditive and provably
// exploitable."*
//
// ⛔ GRADED BEFORE USE, AND THE SOURCE GRADES IT AGAINST ITSELF. The same
// revision's round-3 list carries: *superadditivity "[proven]" — the record has
// the characterization STATED; point at a proof or match the other entries.*
// So it is tested here rather than relied on, which is also why this file
// checks the characterization's own arithmetic and not only the happ's choice.
//
// WHAT THE HAPP SHIPS. `weighted_share_pure` combines `w = λ·π + (1−λ)·h`,
// LINEAR, with a selftest that reds if anyone introduces √ or log. Linear is
// the BOUNDARY case `f(a+b) = f(a)+f(b)`: splitting-NEUTRAL, which is what the
// corpus has always claimed, and strictly weaker than superadditive, which
// would make splitting LOSE. That gap is what this measures.
//
// ⛔ AND THE REASON NOT TO TAKE THE UPGRADE IS MEASURED HERE RATHER THAN
// ASSUMED: superadditivity rewards CONCENTRATION. A scorer that punishes
// splitting necessarily pays the undivided, so it amplifies whoever already
// holds the most — which is the reference-capture risk the throne-watch
// (`root-set-metrics.mjs`) exists to measure, and the one hazard Invariant 1
// is most exposed to.
//
// ⛔ A REPORT, NEVER A GATE. Nothing here changes the shipped combiner; the
// recommendation is in the row and the decision is H's.
// ============================================================================
const IS_MAIN = process.argv[1] && process.argv[1].endsWith('superadditive-scoring.mjs');

/** The scorers. `linear` is what ships. */
export const SCORERS = {
  'sqrt (concave)': (x) => Math.sqrt(x),
  'log1p (concave)': (x) => Math.log1p(x),
  'linear (SHIPPED)': (x) => x,
  'x + x^2': (x) => x + x * x,
  'x^2': (x) => x * x,
};

/** Total score when a share `s` is held as one identity, versus split evenly
 *  into `k`. The splitting ATTACK is profitable exactly when the split total
 *  exceeds the whole. */
export function splitRatio(f, s, k) {
  const whole = f(s);
  const split = k * f(s / k);
  return whole === 0 ? null : split / whole;
}

/** Fraction of all scored weight held by the largest share — the concentration
 *  a scorer induces on a given share distribution. */
export function topFraction(f, shares) {
  const scored = shares.map(f);
  const total = scored.reduce((a, b) => a + b, 0);
  return total === 0 ? null : Math.max(...scored) / total;
}

/** A realistic share distribution: personalised PageRank is heavy-tailed, so a
 *  power law is closer than a uniform draw. Deterministic. */
export function powerLawShares(n, alpha = 1.5) {
  const raw = Array.from({ length: n }, (_, i) => (i + 1) ** -alpha);
  const z = raw.reduce((a, b) => a + b, 0);
  return raw.map((x) => x / z);
}

// ---------------------------------------------------------------------------
if (IS_MAIN && process.argv.includes('--selftest')) {
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };

  // H1/H2/H3 as arithmetic, before any distribution is involved.
  probe('⛔ sqrt is EXPLOITABLE: splitting into 4 multiplies the total by 2',
    Math.abs(splitRatio(SCORERS['sqrt (concave)'], 0.4, 4) - 2) < 1e-12);
  // ⛔ EXPLOITABLE, BUT NOT EQUALLY — and the characterization does not say so.
  // It lumps "any strictly concave component (√, log)" together, yet at k = 4
  // and s = 0.4 the gain is 2.000x for √ and 1.133x for log1p. Both are
  // attacks; one is sixteen times the other in excess. A rule that bans a
  // CLASS is right to ban both, and a reader who assumes the class is uniform
  // in severity would mis-price the risk.
  const sqrtGain = splitRatio(SCORERS['sqrt (concave)'], 0.4, 4) - 1;
  const logGain = splitRatio(SCORERS['log1p (concave)'], 0.4, 4) - 1;
  probe(`log1p is exploitable too, at ${(logGain * 100).toFixed(1)}% against √'s ${(sqrtGain * 100).toFixed(1)}%`,
    logGain > 0 && logGain < sqrtGain);
  probe('linear is EXACTLY neutral at every k (ratio = 1)',
    [2, 10, 1000].every((k) => Math.abs(splitRatio(SCORERS['linear (SHIPPED)'], 0.4, k) - 1) < 1e-12));
  probe('x^2 PENALISES splitting: ratio = 1/k',
    [2, 10, 1000].every((k) => Math.abs(splitRatio(SCORERS['x^2'], 0.4, k) - 1 / k) < 1e-12));
  probe('x + x^2 penalises it too, but less than x^2 does',
    splitRatio(SCORERS['x + x^2'], 0.4, 4) < 1
    && splitRatio(SCORERS['x + x^2'], 0.4, 4) > splitRatio(SCORERS['x^2'], 0.4, 4));

  // The characterization's own boundary: superadditive <=> ratio <= 1.
  probe('the characterization holds as stated: ratio <= 1 exactly for the superadditive scorers',
    ['linear (SHIPPED)', 'x + x^2', 'x^2'].every((k) => splitRatio(SCORERS[k], 0.3, 7) <= 1 + 1e-12)
    && ['sqrt (concave)', 'log1p (concave)'].every((k) => splitRatio(SCORERS[k], 0.3, 7) > 1));

  // ⛔ And the cost, asserted as a property rather than left to the study.
  const sh = powerLawShares(50);
  probe('⛔ x^2 CONCENTRATES more than linear on the same shares',
    topFraction(SCORERS['x^2'], sh) > topFraction(SCORERS['linear (SHIPPED)'], sh));
  probe('and sqrt DE-concentrates, which is the other half of why it is exploitable',
    topFraction(SCORERS['sqrt (concave)'], sh) < topFraction(SCORERS['linear (SHIPPED)'], sh));
  probe('shares sum to 1, so the distribution is a share distribution',
    Math.abs(sh.reduce((a, b) => a + b, 0) - 1) < 1e-12);

  // ⛔⛔ THE HEADLINE, AND IT IS WHY THE SHIPPED COMBINER IS NOT MERELY SAFE.
  //    Splitting-resistance pushes a scorer toward SUPERADDITIVE. Leaving the
  //    share distribution alone requires CONCENTRATION-NEUTRAL, which means
  //    f(x) proportional to x. Linear is the ONLY function in both sets — the
  //    unique point that neither pays splitting nor amplifies whoever already
  //    holds the most.
  const dists = [powerLawShares(10), powerLawShares(50), powerLawShares(200), [0.5, 0.3, 0.2]];
  const neutral = (f) => dists.every((d) => Math.abs(topFraction(f, d) - topFraction((x) => x, d)) < 1e-12);
  probe('⛔ LINEAR is concentration-neutral on every distribution tested',
    neutral(SCORERS['linear (SHIPPED)']));
  probe('and a scaled linear is too, so the family is f(x) = cx',
    neutral((x) => 7.3 * x));
  probe('⛔ NO superadditive scorer tested is concentration-neutral except linear',
    !neutral(SCORERS['x^2']) && !neutral(SCORERS['x + x^2']));
  probe('and no concave one is either — they de-concentrate',
    !neutral(SCORERS['sqrt (concave)']) && !neutral(SCORERS['log1p (concave)']));

  console.log(bad === 0 ? '\nSELFTEST OK — 13 probes.' : `\nSELFTEST FAILED — ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
}

// ---------------------------------------------------------------------------
// THE CONCENTRATION PRODUCER, FACTORED OUT 2026-12-13 for the same reason the
// strategy sweep's was: the public page states these percentages, and a gate
// that recomputed them would be a second copy of the formula. One copy, two
// callers — the study block below and `check-site-claims.mjs`.
//
// Returns the RELATIVE change in the top holder's share of all scored weight,
// against the shipped linear scorer, as a percentage. Positive is worse: the
// scorer amplifies the largest holder.
export function concentrationDelta(scorerName, n) {
  const sh = powerLawShares(n);
  const base = topFraction(SCORERS['linear (SHIPPED)'], sh);
  return (topFraction(SCORERS[scorerName], sh) / base - 1) * 100;
}

// The top holder's own share under a named scorer — the other figure the page
// quotes, and the one that makes the percentage legible.
export function topShareUnder(scorerName, n) {
  return topFraction(SCORERS[scorerName], powerLawShares(n));
}

if (IS_MAIN && !process.argv.includes('--selftest')) {
  console.log('superadditive scoring over conserved shares — pre-registered 72cbbfef…\n');
  console.log('H1 concave exploitable · H2 linear neutral · H3 superadditive penalises · H4 the cost is concentration\n');

  console.log('SPLITTING: total score when one share is split into k, over the whole');
  console.log('  scorer              k=2      k=4     k=10    k=100');
  for (const [name, f] of Object.entries(SCORERS)) {
    const r = [2, 4, 10, 100].map((k) => splitRatio(f, 0.3, k));
    console.log(`  ${name.padEnd(18)} ${r.map((x) => x.toFixed(3).padStart(7)).join(' ')}`);
  }
  console.log('  >>> > 1 is an ATTACK (splitting pays), = 1 is NEUTRAL (what ships),');
  console.log('      < 1 means splitting LOSES, which is strictly stronger than neutral.');

  console.log('\nTHE COST (H4): share of all scored weight held by the largest holder');
  for (const n of [10, 50, 200]) {
    const sh = powerLawShares(n);
    const base = topFraction(SCORERS['linear (SHIPPED)'], sh);
    console.log(`  n=${String(n).padStart(3)}  linear ${base.toFixed(4)}` +
      Object.entries(SCORERS).filter(([k]) => k !== 'linear (SHIPPED)')
        .map(([k, f]) => `   ${k} ${topFraction(f, sh).toFixed(4)} (${((topFraction(f, sh) / base - 1) * 100 >= 0 ? '+' : '')}${((topFraction(f, sh) / base - 1) * 100).toFixed(0)}%)`).join(''));
  }

  const sh = powerLawShares(50);
  const base = topFraction(SCORERS['linear (SHIPPED)'], sh);
  const sq = topFraction(SCORERS['x^2'], sh);
  const mix = topFraction(SCORERS['x + x^2'], sh);
  console.log(`\n  >>> on 50 power-law shares, x^2 raises the top holder's share of scored`);
  console.log(`      weight from ${base.toFixed(4)} to ${sq.toFixed(4)} — ${concentrationDelta('x^2', 50).toFixed(0)}% relative.`);
  console.log(`      x + x^2 raises it to ${mix.toFixed(4)} — ${concentrationDelta('x + x^2', 50).toFixed(0)}%.`);
  console.log(`  >>> the pre-registered threshold was 10% relative: ` +
    `${(sq / base - 1) * 100 < 10 ? 'x^2 is a cheap upgrade' : 'x^2 is NOT cheap'}, ` +
    `${(mix / base - 1) * 100 < 10 ? 'x + x^2 IS' : 'x + x^2 is not either'}.`);
  console.log('\n⛔ A REPORT, NOT A GATE. The shipped combiner is unchanged; the trade is');
  console.log('   sybil resistance against reference concentration, and that is H\'s call.');
  process.exit(0);
}
