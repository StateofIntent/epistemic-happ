// ============================================================================
// scripts/pilot-node/root-set-metrics.mjs — THE THRONE-WATCH.
//
// docs/open-work.md 3.11g / 3.11m / 3.11r(5); docs/the-complete-frame.md §6–§7.
//
// §11.282's result, applied: a sybil swarm's weight is BOUNDED by the flow
// bound, so swarm size is nearly irrelevant — the asymptote to a central
// authority runs on the REFERENCE side only, over the thing weights are
// computed FROM: the readers' root sets. A captured shared root list
// functionally IS a central authority, and it is common-mode-invisible
// (§11.219) to every reader who shares it. So the one thing worth measuring in
// the pilot is reference concentration, and this computes its three numbers:
//
//   1. PAIRWISE JACCARD OVERLAP of readers' root sets — the Red Queen
//      inbreeding coefficient (§11.288). The root-decomposition theorem
//      (§11.292) makes the carry-over CURVE derived — carry-over is EXACTLY
//      linear in overlap — but WHERE the ~50% alarm sits on that curve is a
//      POLICY placement, not a derived value (the curve is a calculation; the
//      threshold is a decision). The PRE-REGISTERED failure (3.11g): fifteen
//      people who know each other converge, and the MEDIAN pairwise overlap
//      exceeds half.
//   2. MAX SINGLE-ROOT CONCENTRATION (3.11m) — the largest share of readers
//      whose lens roots on any one key. A single arbiter in a majority of
//      lenses is the dictator §11.272 condition (1) warns about.
//   3. ROOT NAKAMOTO COEFFICIENT (item 671; 3.11r(5)) — the FEWEST roots whose
//      union reaches a MAJORITY of readers' lenses. Warning as it falls toward
//      1–3. Computed EXACTLY in the dangerous regime (a small coefficient is
//      always found exactly and cheaply) and by a LABELLED greedy upper bound
//      only in the safe regime, which is the right asymmetry: precision exactly
//      where capture is near.
//
// ⛔ INPUT IS COLLECTED OUT OF BAND, NOT READ FROM THE DHT, AND THAT IS NOT A
// LIMITATION — IT IS THE ARCHITECTURE. A lens's roots are
// `AttestationPolicy.require_attestation_from`, a READER-LOCAL payload passed
// to a read, never a stored entry (coordinator:4584; mobile-ui `lens-roots`).
// There is nothing on the network to query, by Invariant 1 and by design: the
// protocol refuses a canonical anything, root sets included. So this script
// reads a JSON file the pilot organiser assembles from what each participant
// reports, and it NEVER opens a conductor. A version that "read roots from the
// network" would be the looks-wired-and-is-not shape this repo keeps finding —
// it would be reading a thing that deliberately does not exist.
//
// ⛔ TWO OF THE THREE ALARMS ARE NEAR-VACUOUS AT PILOT SCALE, MEASURED
// 2026-12-09 — AND THE THRESHOLDS ARE NOT MOVED, BECAUSE THEY ARE
// PRE-REGISTERED AND HASHED. Statistics 2 and 3 are EXTREMA (a maximum over
// roots; a minimum over root sets), and an extremum inflates under a null. With
// the null baseline added below: on the monoculture fixture the 100%
// concentration reads p = 0.42 against a null mean of 0.882 — no evidence of
// coordination at all — and at the pilot's own shape (15 readers, 5 roots each,
// a 30-root universe, drawn INDEPENDENTLY) the Nakamoto alarm fires on 100% of
// uncoordinated draws. Only the pairwise Jaccard MEDIAN, which is not an
// extremum, discriminates: 0.667 observed against 0.400 null, p = 0.004, a 1.7%
// false-alarm rate. So read the median as the finding and read the other two
// ONLY beside their baseline. Imported from Volume II §11.359, which found
// published peaks reproduced by exchangeable labels alone.
//
// IT IS A MEASUREMENT, NOT A GATE. An alarm is a FINDING — the figure is the
// point (row 7.40's discipline). So a real run exits 0 whether or not an alarm
// fires; the only non-zero exits are a broken selftest or malformed input.
//
// Usage:
//   node scripts/pilot-node/root-set-metrics.mjs --selftest
//   node scripts/pilot-node/root-set-metrics.mjs <root-sets.json> [--json]
//
// Input file shape — { "<participant>": ["<rootId>", ...], ... } — where a
// rootId is any stable opaque label (an AgentPubKey base64, or a name the
// organiser keeps consistent across participants). Set math only; the strings
// are compared for equality and nothing else.
// ============================================================================

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// ⛔ THE SAME DEFECT #724 FIXED IN `reflector-score.mjs`, IN ITS SIBLING, found
// 2026-12-09 the moment anything tried to import this module: the CLI below ran
// at module top level, so an importer got a usage error and `process.exit(2)`
// instead of the exported functions. A module that cannot be imported cannot be
// cross-checked, which is how an instrument quietly becomes unauditable.
const IS_MAIN = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(process.argv[1]).href;

// ── Pre-registered thresholds. These are the alarm lines, fixed BEFORE any
//    pilot data exists so the metric can fail (3.11g). Changing one is a
//    decision, recorded in docs/predictions/, not a tuning. ──────────────────
export const THRESHOLDS = {
  // 3.11g: the pre-registered failure is the MEDIAN crossing a half.
  jaccard_median_alarm: 0.5,
  // 3.11m: one key in a majority of lenses.
  single_root_concentration_alarm: 0.5,
  // item 671: a coefficient this low means a handful of roots reach a majority.
  nakamoto_warn_at_or_below: 3,
};

// Exact Nakamoto search is capped at this many combinations examined per size;
// past it the result is a LABELLED greedy upper bound. The cap is generous
// enough that any coefficient in the danger zone (≤ ~5 over a realistic root
// universe) is always exact.
const NAKAMOTO_COMBINATION_BUDGET = 2_000_000;

// ── pure helpers ────────────────────────────────────────────────────────────
const asSet = (arr) => new Set(arr);
const intersectionSize = (a, b) => {
  let n = 0;
  const [small, big] = a.size <= b.size ? [a, b] : [b, a];
  for (const x of small) if (big.has(x)) n += 1;
  return n;
};
const unionSize = (a, b) => a.size + b.size - intersectionSize(a, b);

/** Jaccard of two sets. A pair of two empty sets has no roots to share and is
 *  reported as `null` (excluded from the aggregate) rather than as 1 or 0 —
 *  "they overlap completely" and "they are disjoint" are both false of two
 *  readers who have chosen no roots at all. */
export function jaccard(a, b) {
  const u = unionSize(a, b);
  if (u === 0) return null;
  return intersectionSize(a, b) / u;
}

const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((p, q) => p - q);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const mean = (xs) => (xs.length ? xs.reduce((p, q) => p + q, 0) / xs.length : null);

/** The whole measurement, as a pure function of {participant: [rootId]} so the
 *  selftest exercises the real path on calibrated inputs. */
export function measure(rootSets) {
  const participants = Object.keys(rootSets);
  const n = participants.length;
  const sets = participants.map((p) => asSet(rootSets[p]));

  // 1. Pairwise Jaccard.
  const pairwise = [];
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const jac = jaccard(sets[i], sets[j]);
      if (jac !== null) pairwise.push(jac);
    }
  }
  const jMedian = median(pairwise);
  const jMean = mean(pairwise);

  // 2. Per-root reach, and max single-root concentration.
  const reach = new Map(); // rootId -> Set<participant index>
  sets.forEach((s, i) => {
    for (const r of s) {
      if (!reach.has(r)) reach.set(r, new Set());
      reach.get(r).add(i);
    }
  });
  let topRoot = null;
  let topReach = 0;
  for (const [r, who] of reach) {
    if (who.size > topReach) { topReach = who.size; topRoot = r; }
  }
  // null when there are no roots at all — nothing to concentrate on — distinct
  // from 0, which would mean "roots exist but none is shared."
  const concentration = (n && reach.size) ? topReach / n : null;

  // 3. Root Nakamoto coefficient: fewest roots whose union covers a majority.
  const nak = nakamoto(reach, n);

  const alarms = {
    jaccard: jMedian !== null && jMedian > THRESHOLDS.jaccard_median_alarm,
    concentration: concentration !== null && concentration > THRESHOLDS.single_root_concentration_alarm,
    nakamoto: nak.coefficient !== null && nak.coefficient <= THRESHOLDS.nakamoto_warn_at_or_below,
  };

  return {
    n,
    distinct_roots: reach.size,
    pairs_compared: pairwise.length,
    jaccard_median: jMedian,
    jaccard_mean: jMean,
    max_single_root_concentration: concentration,
    max_single_root: topRoot,
    max_single_root_reaches: topReach,
    nakamoto_coefficient: nak.coefficient,
    nakamoto_roots: nak.roots,
    nakamoto_exact: nak.exact,
    majority_needed: Math.floor(n / 2) + 1,
    alarms,
    any_alarm: alarms.jaccard || alarms.concentration || alarms.nakamoto,
  };
}

// ── THE NULL BASELINE — what these three numbers do with NO coordination ────
//
// ⛔ WHY THIS EXISTS, AND IT IS A DEFECT THIS INSTRUMENT HAD. Two of the three
// statistics are EXTREMA — `max_single_root_concentration` is a maximum over
// roots, and the Nakamoto coefficient is a minimum over root sets. An extremum
// has an inflated expectation under a null: it is the largest of many draws, so
// it drifts upward with the number of draws even when nothing is coordinating.
// Imported 2026-12-09 from the self-sorting-array replication (Volume II
// §11.359), which found exactly this in published work: labels that are
// EXCHANGEABLE BY CONSTRUCTION give a mean curve flat at chance (0.500) and yet
// per-run MAXIMA averaging 0.56–0.62, reproducing the paper's headline figures
// out of nothing. The reflector-watch already carries this discipline as
// 3.11r(6) — a negative control and an FPR in every report, never omitted. The
// throne-watch did not, and a maximum is the statistic that needs it most.
//
// THE NULL MODEL, STATED SO IT CAN BE DISPUTED. Each participant independently
// draws the SAME NUMBER of roots they actually chose, uniformly without
// replacement, from the universe of roots actually observed. That preserves the
// two things which drive an extremum — how many roots each reader picks and how
// many roots exist — and destroys any agreement between readers. So it answers:
// at THIS many participants with THESE root-set sizes, what does the statistic
// read when nobody has coordinated at all?
//
// ⛔ IT CHANGES NO THRESHOLD. The pre-registered alarm lines are hashed in
// docs/predictions/ and are untouched; this adds context beside them, exactly
// as the reflector-watch's FPR sits beside its flag line. A threshold change
// would be a decision recorded there, not a tuning hidden here.
//
// ⛔ AND THE DEGENERATE CASE IS A REAL READING, NOT A BUG: when a reader's root
// count equals the whole observed universe, every null draw is that universe and
// the statistic is pinned at 1 — "concentration 100%" then carries no evidence
// of coordination whatsoever, which is precisely what the baseline is for.

/** One deterministic LCG stream. ⛔ ONE stream, not one per draw seeded nearby:
 *  nearby-seed LCG streams are correlated (the reflector-watch fixture lesson —
 *  its first fixture flagged an honest pair for exactly this reason). */
function lcg(seed = 20261209) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Sample `k` distinct items from `pool` uniformly (partial Fisher–Yates). */
function sampleWithout(pool, k, rnd) {
  const a = [...pool];
  const take = Math.min(k, a.length);
  for (let i = 0; i < take; i += 1) {
    const j = i + Math.floor(rnd() * (a.length - i));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, take);
}

// ============================================================================
// THE SECOND NULL — AND WHY ONE NULL WAS NOT ENOUGH, imported 2026-12-11.
//
// WHERE THIS COMES FROM. Volume II §11.380 corrected its own earlier null. The
// published clustering excess that SURVIVED §11.359's null — the null row 8.148
// imported, and whose lesson about extrema fired on this very file — was then
// explained by a PER-RUN density null that conditions on each run's own local
// mix, because the earlier null had missed the structure BY AVERAGING ACROSS
// RUNS. A null is a model, and a second null is how you find out which parts of
// a result belonged to the first one.
//
// THE ANALOGUE HERE IS EXACT, AND IT LANDS ON THE ONE STATISTIC 8.148
// CREDITED. `nullBaseline` above draws each reader's roots UNIFORMLY from the
// observed universe: it preserves how many roots each reader chose and throws
// away how often each ROOT was chosen. So it assumes every root is equally
// likely to be picked — and if some roots are simply well known, independent
// readers agree at a rate that null can never generate, and a significant
// Jaccard median means "these roots have unequal popularity" rather than
// "these readers coordinated".
//
// WHAT THIS ONE PRESERVES. Both margins of the reader x root incidence matrix:
// every reader's root-set size AND every root's citation count. Checkerboard
// (curveball-class) swaps do it exactly — reader i holds root a and not b,
// reader j holds b and not a, exchange them — so every sample has the observed
// popularity profile and the observed set sizes, and the only thing destroyed
// is WHICH readers agree with WHICH.
//
// ⛔⛔ IT IS NOT THE RIGHT NULL EITHER, AND THAT IS THE POINT RATHER THAN A
// CAVEAT. A margin-preserving null CONDITIONS ON ROOT POPULARITY — and a
// capture event is precisely a thing that makes one root popular. So this null
// is conservative by construction and can hide the very event the instrument
// watches for, exactly as the uniform null can manufacture it. NEITHER is the
// control. Both are reported, always, side by side: the pair brackets the
// answer, and the gap between them is the part of the reading that depends on
// what you were willing to assume. A report carrying one null would be a
// report that had chosen its assumption silently.
//
// PRE-REGISTERED BEFORE IT WAS RUN:
// docs/predictions/2026-12-11T22-40-00-000Z-throne-watch-margin-preserving-null.json
// ============================================================================

/** One margin-preserving randomisation of a reader x root incidence structure.
 *
 *  `swaps` checkerboard exchanges from the given stream. Both margins are exact
 *  invariants of every swap, so no sample can drift: a run that returned a
 *  different popularity profile would be a defect, and the selftest asserts
 *  both margins directly rather than trusting this comment. */
function marginPreservingDraw(sets, participants, rnd, swaps) {
  const held = participants.map((p) => new Set(sets[p]));
  for (let s = 0; s < swaps; s += 1) {
    const i = Math.floor(rnd() * participants.length);
    const j = Math.floor(rnd() * participants.length);
    if (i === j) continue;
    // Roots one holds and the other does not — the only exchanges that keep
    // every root's citation count fixed.
    const onlyI = [...held[i]].filter((r) => !held[j].has(r));
    const onlyJ = [...held[j]].filter((r) => !held[i].has(r));
    if (!onlyI.length || !onlyJ.length) continue;
    const a = onlyI[Math.floor(rnd() * onlyI.length)];
    const b = onlyJ[Math.floor(rnd() * onlyJ.length)];
    held[i].delete(a); held[i].add(b);
    held[j].delete(b); held[j].add(a);
  }
  const out = {};
  participants.forEach((p, i) => { out[p] = [...held[i]]; });
  return out;
}

/** The same three statistics under the margin-preserving null — see THE SECOND
 *  NULL above. Same return shape as `nullBaseline`, so a reader comparing the
 *  two is comparing like with like, and same seeded stream, so both are
 *  deterministic.
 *
 *  Returns null on the same inputs `nullBaseline` returns null on, and
 *  additionally reports `root_popularity`, because the whole difference between
 *  the two nulls is what that profile looks like: flat margins mean the two
 *  nulls coincide and the comparison is empty, which a reader must be able to
 *  see rather than infer. */
export function nullBaselineMarginPreserving(rootSets, { draws = 2000, seed = 20261209, swaps = 0 } = {}) {
  const participants = Object.keys(rootSets);
  const universe = [...new Set(participants.flatMap((p) => rootSets[p]))];
  if (!participants.length || !universe.length) return null;

  const popularity = universe
    .map((r) => participants.filter((p) => new Set(rootSets[p]).has(r)).length)
    .sort((a, b) => b - a);
  // Enough swaps to mix: scale with the number of incidences rather than a
  // constant, so a larger input is not under-randomised by a figure chosen for
  // a small fixture.
  const incidences = participants.reduce((n, p) => n + new Set(rootSets[p]).size, 0);
  const nSwaps = swaps > 0 ? swaps : Math.max(200, incidences * 20);

  const rnd = lcg(seed);
  const conc = []; const jac = []; const nak = [];
  let concAlarms = 0; let jacAlarms = 0; let nakAlarms = 0;
  for (let d = 0; d < draws; d += 1) {
    const m = measure(marginPreservingDraw(rootSets, participants, rnd, nSwaps));
    if (m.max_single_root_concentration !== null) conc.push(m.max_single_root_concentration);
    if (m.jaccard_median !== null) jac.push(m.jaccard_median);
    if (m.nakamoto_coefficient !== null) nak.push(m.nakamoto_coefficient);
    if (m.alarms.concentration) concAlarms += 1;
    if (m.alarms.jaccard) jacAlarms += 1;
    if (m.alarms.nakamoto) nakAlarms += 1;
  }

  const observed = measure(rootSets);
  const pAtLeast = (xs, v) => (v === null || !xs.length
    ? null : xs.filter((x) => x >= v).length / xs.length);
  const pAtMost = (xs, v) => (v === null || !xs.length
    ? null : xs.filter((x) => x <= v).length / xs.length);

  return {
    null_model: 'margin-preserving (reader set sizes AND root citation counts fixed)',
    draws,
    swaps_per_draw: nSwaps,
    universe_size: universe.length,
    root_set_sizes: participants.map((p) => new Set(rootSets[p]).size),
    /** The profile this null conditions on, and therefore the profile it cannot
     *  find surprising. Flat means the two nulls agree. */
    root_popularity: popularity,
    concentration: {
      null_mean: mean(conc),
      null_median: median(conc),
      observed: observed.max_single_root_concentration,
      p_value: pAtLeast(conc, observed.max_single_root_concentration),
      false_alarm_rate: concAlarms / draws,
    },
    jaccard_median: {
      null_mean: mean(jac),
      null_median: median(jac),
      observed: observed.jaccard_median,
      p_value: pAtLeast(jac, observed.jaccard_median),
      false_alarm_rate: jacAlarms / draws,
    },
    // `nakamoto`, not `nakamoto_coefficient` — the key `nullBaseline` uses.
    // This block claims the same return shape, so the keys have to match or a
    // caller comparing the two nulls reads `undefined` for one of them, which
    // is what the first run of the comparison script did.
    nakamoto: {
      null_mean: mean(nak),
      null_median: median(nak),
      observed: observed.nakamoto_coefficient,
      p_value: pAtMost(nak, observed.nakamoto_coefficient),
      false_alarm_rate: nakAlarms / draws,
    },
  };
}

/** The null distribution of all three statistics, plus the FALSE-ALARM RATE of
 *  each pre-registered threshold at this shape of input.
 *
 *  Returns null when there is nothing to randomise (no participants, or no
 *  roots at all) — unmeasurable is reported as unmeasurable, never as 0. */
export function nullBaseline(rootSets, { draws = 2000, seed = 20261209 } = {}) {
  const participants = Object.keys(rootSets);
  const sizes = participants.map((p) => new Set(rootSets[p]).size);
  const universe = [...new Set(participants.flatMap((p) => rootSets[p]))];
  if (!participants.length || !universe.length) return null;

  const rnd = lcg(seed);
  const conc = [];
  const jac = [];
  const nak = [];
  let concAlarms = 0;
  let jacAlarms = 0;
  let nakAlarms = 0;
  for (let d = 0; d < draws; d += 1) {
    const synthetic = {};
    participants.forEach((p, i) => { synthetic[p] = sampleWithout(universe, sizes[i], rnd); });
    const m = measure(synthetic);
    if (m.max_single_root_concentration !== null) conc.push(m.max_single_root_concentration);
    if (m.jaccard_median !== null) jac.push(m.jaccard_median);
    if (m.nakamoto_coefficient !== null) nak.push(m.nakamoto_coefficient);
    if (m.alarms.concentration) concAlarms += 1;
    if (m.alarms.jaccard) jacAlarms += 1;
    if (m.alarms.nakamoto) nakAlarms += 1;
  }

  const observed = measure(rootSets);
  // An empirical p-value: how often chance alone reaches the observed reading.
  // For the two "high is alarming" statistics that is >=; for Nakamoto, where
  // LOW is alarming, it is <=.
  const pAtLeast = (xs, v) => (v === null || !xs.length
    ? null : xs.filter((x) => x >= v).length / xs.length);
  const pAtMost = (xs, v) => (v === null || !xs.length
    ? null : xs.filter((x) => x <= v).length / xs.length);

  return {
    draws,
    universe_size: universe.length,
    root_set_sizes: sizes,
    concentration: {
      null_mean: mean(conc),
      null_median: median(conc),
      observed: observed.max_single_root_concentration,
      p_value: pAtLeast(conc, observed.max_single_root_concentration),
      false_alarm_rate: concAlarms / draws,
    },
    jaccard_median: {
      null_mean: mean(jac),
      null_median: median(jac),
      observed: observed.jaccard_median,
      p_value: pAtLeast(jac, observed.jaccard_median),
      false_alarm_rate: jacAlarms / draws,
    },
    nakamoto: {
      null_mean: mean(nak),
      null_median: median(nak),
      observed: observed.nakamoto_coefficient,
      p_value: pAtMost(nak, observed.nakamoto_coefficient),
      false_alarm_rate: nakAlarms / draws,
    },
  };
}

/** Minimum set of roots whose union covers a strict majority of participants.
 *
 *  Returns { coefficient, roots, exact }. Exact by increasing size, pruned to
 *  roots that still cover someone and capped by NAKAMOTO_COMBINATION_BUDGET;
 *  if the budget is hit before a majority is covered, falls back to greedy and
 *  flags `exact: false` — an UPPER BOUND. The danger zone (small coefficient)
 *  is always reached first and cheaply, so it is always exact. */
export function nakamoto(reach, n) {
  if (n === 0) return { coefficient: null, roots: [], exact: true };
  const majority = Math.floor(n / 2) + 1;
  // roots sorted by descending reach; a root reaching nobody cannot help.
  const roots = [...reach.entries()]
    .map(([r, who]) => ({ r, who }))
    .filter((x) => x.who.size > 0)
    .sort((a, b) => b.who.size - a.who.size);

  // Quick outs.
  if (roots.length === 0) return { coefficient: null, roots: [], exact: true };
  if (roots[0].who.size >= majority) {
    return { coefficient: 1, roots: [roots[0].r], exact: true };
  }

  // Exact by increasing size k, with a combination budget.
  const covered = (combo) => {
    const u = new Set();
    for (const idx of combo) for (const w of roots[idx].who) u.add(w);
    return u.size;
  };
  const maxK = roots.length;
  for (let k = 2; k <= maxK; k += 1) {
    // Upper bound on the reach of the k widest roots; if even that cannot
    // reach a majority, no k-subset can — skip to k+1 cheaply.
    let bestPossible = 0;
    for (let i = 0; i < k && i < roots.length; i += 1) bestPossible += roots[i].who.size;
    if (bestPossible < majority) continue;

    let seen = 0;
    let found = null;
    const idx = [];
    // iterative combinations of size k over [0, roots.length)
    const rec = (start, depth) => {
      if (found) return;
      if (depth === k) {
        seen += 1;
        if (covered(idx) >= majority) found = [...idx];
        return;
      }
      for (let i = start; i < roots.length; i += 1) {
        if (seen > NAKAMOTO_COMBINATION_BUDGET) return;
        idx.push(i);
        rec(i + 1, depth + 1);
        idx.pop();
        if (found || seen > NAKAMOTO_COMBINATION_BUDGET) return;
      }
    };
    rec(0, 0);
    if (found) return { coefficient: k, roots: found.map((i) => roots[i].r), exact: true };
    if (seen > NAKAMOTO_COMBINATION_BUDGET) break; // budget blown at this k — greedy from here
  }

  // Greedy upper bound (labelled).
  const greedy = [];
  const got = new Set();
  const pool = roots.map((x) => ({ r: x.r, who: new Set(x.who) }));
  while (got.size < majority && pool.length) {
    pool.sort((a, b) => {
      const ca = [...b.who].filter((w) => !got.has(w)).length;
      const cb = [...a.who].filter((w) => !got.has(w)).length;
      return ca - cb;
    });
    const pick = pool.shift();
    greedy.push(pick.r);
    for (const w of pick.who) got.add(w);
  }
  return { coefficient: greedy.length, roots: greedy, exact: false };
}

// ── report ──────────────────────────────────────────────────────────────────
function render(m) {
  const pct = (x) => (x === null ? 'n/a' : `${(x * 100).toFixed(1)}%`);
  const lines = [];
  lines.push('THRONE-WATCH — reference concentration in the pilot lens roots');
  lines.push(`  participants ${m.n}, distinct roots ${m.distinct_roots}, pairs compared ${m.pairs_compared}`);
  lines.push('');
  lines.push(`  pairwise Jaccard   median ${pct(m.jaccard_median)}  mean ${pct(m.jaccard_mean)}`
    + `   ${m.alarms.jaccard ? '⛔ ALARM (median > 50%: a monoculture)' : 'ok'}`);
  lines.push(`  max single-root    ${pct(m.max_single_root_concentration)} of lenses`
    + (m.max_single_root ? ` on "${m.max_single_root}"` : '')
    + `   ${m.alarms.concentration ? '⛔ ALARM (one key in a majority)' : 'ok'}`);
  lines.push(`  Nakamoto coeff     ${m.nakamoto_coefficient ?? 'n/a'}`
    + ` (${m.nakamoto_exact ? 'exact' : 'GREEDY UPPER BOUND — safe regime'};`
    + ` ${m.majority_needed} of ${m.n} lenses)`
    + `   ${m.alarms.nakamoto ? '⛔ ALARM (a handful of roots reach a majority)' : 'ok'}`);
  if (m.nakamoto_roots?.length) lines.push(`                     via: ${m.nakamoto_roots.join(', ')}`);
  if (m.null_baseline) {
    const b = m.null_baseline;
    const p = (x) => (x === null ? 'n/a' : x.toFixed(3));
    lines.push('');
    lines.push(`  AGAINST A NULL WITH NO COORDINATION (${b.draws} draws, same root-set sizes,`);
    lines.push(`  same ${b.universe_size}-root universe, readers shuffled independently):`);
    lines.push(`    max single-root    null mean ${pct(b.concentration.null_mean)}`
      + `   p = ${p(b.concentration.p_value)}`
      + `   false-alarm rate ${pct(b.concentration.false_alarm_rate)}`);
    lines.push(`    Jaccard median     null mean ${pct(b.jaccard_median.null_mean)}`
      + `   p = ${p(b.jaccard_median.p_value)}`
      + `   false-alarm rate ${pct(b.jaccard_median.false_alarm_rate)}`);
    lines.push(`    Nakamoto coeff     null mean ${b.nakamoto.null_mean === null ? 'n/a' : b.nakamoto.null_mean.toFixed(2)}`
      + `   p = ${p(b.nakamoto.p_value)}`
      + `   false-alarm rate ${pct(b.nakamoto.false_alarm_rate)}`);
    lines.push('    (A maximum drifts upward with the number of draws even when nothing is');
    lines.push('     coordinating — Volume II §11.359 found published peaks reproduced by');
    lines.push('     exchangeable labels alone. A high reading with a high p-value is chance.)');
  }
  if (m.null_baseline_margins) {
    const g = m.null_baseline_margins;
    const p = (x) => (x === null ? 'n/a' : x.toFixed(3));
    lines.push('');
    lines.push(`  AND AGAINST A SECOND NULL THAT ALSO HOLDS ROOT POPULARITY FIXED (${g.draws} draws,`);
    lines.push('  both margins preserved — every reader\'s set size AND every root\'s citation count):');
    lines.push(`    root popularity    [${g.root_popularity.join(', ')}]  ← what this null cannot find surprising`);
    lines.push(`    max single-root    null mean ${pct(g.concentration.null_mean)}`
      + `   p = ${p(g.concentration.p_value)}`
      + `   false-alarm rate ${pct(g.concentration.false_alarm_rate)}`);
    lines.push(`    Jaccard median     null mean ${pct(g.jaccard_median.null_mean)}`
      + `   p = ${p(g.jaccard_median.p_value)}`
      + `   false-alarm rate ${pct(g.jaccard_median.false_alarm_rate)}`);
    lines.push(`    Nakamoto coeff     null mean ${g.nakamoto.null_mean === null ? 'n/a' : g.nakamoto.null_mean.toFixed(2)}`
      + `   p = ${p(g.nakamoto.p_value)}`
      + `   false-alarm rate ${pct(g.nakamoto.false_alarm_rate)}`);
    lines.push('    (NEITHER NULL IS THE CONTROL. The first assumes every root equally likely,');
    lines.push('     so it manufactures agreement as evidence; this one conditions on popularity,');
    lines.push('     which is what a capture event PRODUCES, so it can hide one. The gap between');
    lines.push('     the two is the part of this reading that depends on what you assumed.');
    lines.push('     Measured on the monoculture fixture: p = 0.004 under the first and a point');
    lines.push('     mass at the observation under this one. Method: Volume II §11.380.)');
    const flat = new Set(g.root_popularity).size === 1;
    if (flat) {
      lines.push('    ⛔ The popularity profile is FLAT, so the two nulls coincide and this');
      lines.push('       comparison is empty — not a second opinion, the same one twice.');
    }
    const degenerate = g.jaccard_median.observed !== null
      && g.jaccard_median.null_mean !== null
      && Math.abs(g.jaccard_median.null_mean - g.jaccard_median.observed) < 1e-9;
    if (degenerate) {
      lines.push('    ⛔ This null is DEGENERATE on this input — its distribution is a point mass');
      lines.push('       at the observed Jaccard median, so it can neither confirm nor deny');
      lines.push('       coordination here: the popularity profile already IS the pattern.');
    }
  }
  lines.push('');
  lines.push(m.any_alarm
    ? '  VERDICT: reference concentration is high — the throne-watch is the finding, not a failure.'
    : '  VERDICT: roots are diverse on all three numbers at this snapshot.');
  lines.push('  (A measurement, not a gate: exit 0 either way. The alarm is a signal to the reader.)');
  return lines.join('\n');
}

// ── selftest — calibrated fixtures where every alarm both fires and does not ──
async function selftest() {
  const t = [];
  const check = (name, got, want) => t.push({ name, got, want, ok: JSON.stringify(got) === JSON.stringify(want) });

  // A. Monoculture: 5 readers sharing 4 of 5 roots. All three alarms fire.
  const mono = {
    a: ['r1', 'r2', 'r3', 'r4', 'x1'],
    b: ['r1', 'r2', 'r3', 'r4', 'x2'],
    c: ['r1', 'r2', 'r3', 'r4', 'x3'],
    d: ['r1', 'r2', 'r3', 'r4', 'x4'],
    e: ['r1', 'r2', 'r3', 'r4', 'x5'],
  };
  const mm = measure(mono);
  check('monoculture: Jaccard median alarms', mm.alarms.jaccard, true);
  check('monoculture: concentration alarms', mm.alarms.concentration, true);
  check('monoculture: Nakamoto alarms', mm.alarms.nakamoto, true);
  check('monoculture: Nakamoto coefficient is 1 (r1 reaches all)', mm.nakamoto_coefficient, 1);
  check('monoculture: Nakamoto is exact', mm.nakamoto_exact, true);
  check('monoculture: max concentration is 100%', mm.max_single_root_concentration, 1);

  // B. Outbred: 6 readers, fully disjoint root sets. No alarm fires.
  const outbred = {
    a: ['a1', 'a2'], b: ['b1', 'b2'], c: ['c1', 'c2'],
    d: ['d1', 'd2'], e: ['e1', 'e2'], f: ['f1', 'f2'],
  };
  const om = measure(outbred);
  check('outbred: Jaccard median is 0', om.jaccard_median, 0);
  check('outbred: no Jaccard alarm', om.alarms.jaccard, false);
  check('outbred: no concentration alarm', om.alarms.concentration, false);
  check('outbred: no Nakamoto alarm', om.alarms.nakamoto, false);
  // majority of 6 is 4; each root covers exactly 1, so the coefficient is 4.
  check('outbred: Nakamoto coefficient is 4 (majority of 6, 1 each)', om.nakamoto_coefficient, 4);

  // C. Exact-beats-greedy: a case where greedy picks the widest root first and
  //    is then forced into 3 total, while the true minimum is 2. Majority = 3 of 5.
  //    w covers {a,b,c-no}: let w cover {a,b}; p covers {c,d}; q covers {d,e};
  //    greedy takes w(2) then needs 2 more singletons → 3; but p∪q = {c,d,e} = 3 = majority → 2.
  const tricky = {
    a: ['w'], b: ['w'], c: ['p'], d: ['p', 'q'], e: ['q'],
  };
  const tr = measure(tricky);
  check('exact beats greedy: coefficient is 2 (p,q), not 3', tr.nakamoto_coefficient, 2);
  check('exact beats greedy: flagged exact', tr.nakamoto_exact, true);

  // D. Degenerate inputs.
  const solo = measure({ only: ['r1', 'r2'] });
  check('single participant: no pairs, Jaccard n/a', solo.jaccard_median, null);
  check('single participant: no Jaccard alarm', solo.alarms.jaccard, false);
  // one reader IS a majority of one, so its widest root is a coefficient of 1 —
  // correct and not alarming to act on (n=1 is not a network), but reported.
  check('single participant: Nakamoto coefficient 1', solo.nakamoto_coefficient, 1);

  const empties = measure({ a: [], b: [] });
  check('all-empty roots: Jaccard median n/a (no shared-nothing verdict)', empties.jaccard_median, null);
  check('all-empty roots: concentration n/a', empties.max_single_root_concentration, null);
  check('all-empty roots: Nakamoto n/a', empties.nakamoto_coefficient, null);

  // E'. THE NULL BASELINE — the peak-picking import (§11.359), and the probe
  //     that would have caught the gap: a maximum statistic reads high with no
  //     coordination whatsoever, so the baseline must SAY so.
  //
  //     Twelve readers each pick 3 roots from a 6-root universe, assigned by a
  //     stream independent of this module's. Nobody coordinates — but with only
  //     6 roots to go round, some root lands in a majority of lenses nearly
  //     always, and the pre-registered 50% concentration line fires on chance.
  const crowded = {};
  const pool = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'];
  let s = 12345;
  const rnd = () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 12; i += 1) {
    const a = [...pool];
    for (let k = 0; k < 3; k += 1) {
      const j = k + Math.floor(rnd() * (a.length - k));
      [a[k], a[j]] = [a[j], a[k]];
    }
    crowded[`p${i}`] = a.slice(0, 3);
  }
  const cb = nullBaseline(crowded, { draws: 400 });
  check('null baseline: it reports at all on a crowded universe', cb !== null, true);
  check('null baseline: the concentration FALSE-ALARM rate is above zero — a '
    + 'maximum fires on chance, which is the whole import',
  cb.concentration.false_alarm_rate > 0, true);
  check('null baseline: an uncoordinated reading is NOT significant (p > 0.05)',
    cb.concentration.p_value > 0.05, true);
  check('null baseline: it is deterministic across runs (one seeded stream)',
    nullBaseline(crowded, { draws: 400 }).concentration.null_mean === cb.concentration.null_mean,
    true);

  //     ⛔ AND THE CONTROL IN THE OTHER DIRECTION FAILED, WHICH IS THE FINDING
  //     RATHER THAN A BROKEN PROBE. The obvious assertion — "a real monoculture
  //     must still read as extraordinary against its own null" — is FALSE for
  //     fixture A, measured: its concentration reads a flat 1.000 and the null
  //     ALSO reads 0.882 with a false-alarm rate of 1.000, so p = 0.42. Five
  //     readers taking 5 roots from a 9-root universe cannot help but put some
  //     root in a majority. The 100% concentration carries no evidence of
  //     coordination at all, and the instrument used to present it as capture.
  //
  //     What survives is the statistic that is NOT an extremum: the pairwise
  //     Jaccard MEDIAN reads 0.667 against a null mean of 0.400, p = 0.004,
  //     false-alarm rate 1.7%. That is §11.359 exactly — the mean curve is
  //     honest where the per-run maximum is not.
  const mb = nullBaseline(mono, { draws: 400 });
  check('null baseline: the monoculture\'s 100% concentration is NOT significant '
    + '(p > 0.05) — an extremum pinned by the universe size, not evidence',
  mb.concentration.p_value > 0.05, true);
  check('null baseline: the concentration alarm false-alarms ALWAYS at this shape',
    mb.concentration.false_alarm_rate === 1, true);
  check('null baseline: the NON-extremum statistic survives — Jaccard median is '
    + 'significant (p <= 0.05) on the same fixture',
  mb.jaccard_median.p_value <= 0.05, true);
  check('null baseline: and the Jaccard median false-alarms rarely (< 10%)',
    mb.jaccard_median.false_alarm_rate < 0.1, true);

  //     ⛔⛔ AND THAT CREDIT DOES NOT SURVIVE A SECOND NULL — MEASURED
  //     2026-12-11, PRE-REGISTERED IN
  //     docs/predictions/2026-12-11T22-40-00-000Z-throne-watch-margin-preserving-null.json
  //     AND ALL THREE PREDICTIONS HELD, the first in a STRONGER form than was
  //     predicted. See THE SECOND NULL above for where the method comes from
  //     (§11.380 correcting §11.359's own null, the null 8.148 imported).
  //
  //     Fixture A's root popularity profile is [5,5,5,5,1,1,1,1,1]: four roots
  //     chosen by all five readers. Hold that profile fixed — which is what a
  //     margin-preserving null does — and the Jaccard median has NO VARIANCE
  //     LEFT AT ALL. The only exchanges available swap the five unique roots
  //     between readers, and that cannot move any pair's overlap, so the null
  //     distribution is a POINT MASS at 0.667, exactly the observed value:
  //     null mean 0.667, p = 1.000, false-alarm rate 1.000, against the
  //     uniform null's 0.400 / p = 0.004 / 1.7%.
  //
  //     SO THE HONEST STATEMENT IS NEITHER OF THE TWO ON OFFER. 8.148 said the
  //     Jaccard median is what survives; the uniform null manufactures that
  //     survival by assuming every root equally likely, and the margin null
  //     annihilates it by conditioning on the very profile the monoculture
  //     consists of. On this fixture the statistic carries no information
  //     about coordination in either direction, because THE MONOCULTURE IS THE
  //     POPULARITY PROFILE. What the pair of nulls brackets is not a p-value
  //     but the question's own ill-posedness at this shape of input.
  const mg = nullBaselineMarginPreserving(mono, { draws: 400 });
  check('second null: it reports on the monoculture fixture', mg !== null, true);
  check('second null: the popularity profile it conditions on is the one measured '
    + '— four roots at five readers each',
  mg.root_popularity.slice(0, 4).join(','), '5,5,5,5');
  check('second null: P1 HELD — the Jaccard median is NOT significant under it '
    + '(p > 0.05) where it was p = 0.004 under the uniform null',
  mg.jaccard_median.p_value > 0.05, true);
  check('second null: and it is DEGENERATE here, a point mass at the observed '
    + 'value — null mean equals the observation to 1e-12',
  Math.abs(mg.jaccard_median.null_mean - mg.jaccard_median.observed) < 1e-12, true);
  check('second null: so the pre-registered Jaccard line false-alarms ALWAYS at '
    + 'this shape, against 1.7% under the uniform null',
  mg.jaccard_median.false_alarm_rate === 1, true);
  check('second null: P3 HELD — the concentration extremum is vacuous under this '
    + 'null too (false-alarm rate 1.000), so 8.148 does not depend on the null',
  mg.concentration.false_alarm_rate === 1, true);

  //     THE SAMPLER'S OWN INVARIANTS, asserted rather than commented: a swap
  //     that moved either margin would make every figure above meaningless,
  //     and it would look exactly like a result.
  const mgSets = marginPreservingDraw(mono, Object.keys(mono), lcg(4242), 500);
  const popOf = (sets) => {
    const uni = [...new Set(Object.values(sets).flat())].sort();
    return uni.map((r) => Object.keys(sets).filter((k) => sets[k].includes(r)).length).sort((a, b) => b - a).join(',');
  };
  const sizesOf = (sets) => Object.keys(sets).map((k) => new Set(sets[k]).size).join(',');
  check('second null: a randomised draw preserves every ROOT\'s citation count',
    popOf(mgSets), popOf(mono));
  check('second null: and every READER\'s root-set size', sizesOf(mgSets), sizesOf(mono));
  check('second null: while actually changing the assignment (it is not the '
    + 'identity — the unique roots moved between readers)',
  JSON.stringify(mgSets) !== JSON.stringify(mono), true);

  //     ⛔ THE PILOT-SHAPED CONTROL, AND IT IS THE ONE THAT MATTERS MOST: 15
  //     readers, 5 roots each, a 30-root universe, drawn independently — zero
  //     coordination by construction. The Nakamoto alarm fires on 100% of such
  //     inputs (coefficient 2 against a threshold of ≤ 3), so at the pilot's own
  //     scale that alarm carries no information. Recorded here, not silently
  //     fixed: the threshold is PRE-REGISTERED AND HASHED, and moving it to fit
  //     a measurement is the tuning this discipline exists to forbid.
  const uni = [...Array(30)].map((_, i) => `g${i}`);
  let s2 = 777;
  const rnd2 = () => { s2 = (Math.imul(1664525, s2) + 1013904223) >>> 0; return s2 / 4294967296; };
  const pilotShaped = {};
  for (let i = 0; i < 15; i += 1) {
    const a = [...uni];
    for (let k = 0; k < 5; k += 1) {
      const j = k + Math.floor(rnd2() * (a.length - k));
      [a[k], a[j]] = [a[j], a[k]];
    }
    pilotShaped[`p${i}`] = a.slice(0, 5);
  }
  const pb = nullBaseline(pilotShaped, { draws: 400 });
  check('null baseline: at PILOT SHAPE the Nakamoto alarm is vacuous — it fires '
    + 'on every uncoordinated draw',
  pb.nakamoto.false_alarm_rate === 1, true);
  check('null baseline: at pilot shape the concentration alarm is rare on chance',
    pb.concentration.false_alarm_rate < 0.1, true);
  check('null baseline: the uncoordinated pilot input DOES trip the raw Nakamoto '
    + 'alarm — which is why the baseline must ride along with it',
  measure(pilotShaped).alarms.nakamoto, true);

  //     Degenerate: no roots at all is unmeasurable, never 0.
  check('null baseline: all-empty roots report n/a, not zero',
    nullBaseline({ a: [], b: [] }), null);

  // E. Jaccard value sanity.
  check('jaccard identical sets = 1', jaccard(asSet(['a', 'b']), asSet(['a', 'b'])), 1);
  check('jaccard disjoint = 0', jaccard(asSet(['a']), asSet(['b'])), 0);
  check('jaccard half overlap = 1/3', jaccard(asSet(['a', 'b']), asSet(['b', 'c'])), 1 / 3);

  for (const r of t) {
    console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} ${r.name}: ${JSON.stringify(r.got)}`
      + (r.ok ? '' : ` (want ${JSON.stringify(r.want)})`));
  }
  const bad = t.filter((r) => !r.ok);
  console.log(bad.length
    ? `\nSELFTEST FAILED — ${bad.length} of ${t.length}`
    : `\nSELFTEST OK — ${t.length} probes; all three alarms observed firing and not firing, `
      + 'exact Nakamoto shown beating greedy, degenerate inputs handled.');
  process.exit(bad.length ? 1 : 0);
}

// ── entry ─────────────────────────────────────────────────────────────────
if (!IS_MAIN) {
  // imported: export the pure functions and run nothing.
} else if (process.argv.includes('--selftest')) {
  await selftest();
} else {
  const path = process.argv.find((a, i) => i >= 2 && !a.startsWith('--'));
  if (!path) {
    console.error('usage: node scripts/pilot-node/root-set-metrics.mjs <root-sets.json> [--json]');
    console.error('   or: node scripts/pilot-node/root-set-metrics.mjs --selftest');
    process.exit(2);
  }
  let rootSets;
  try {
    rootSets = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    console.error(`REFUSED: could not read ${path} as JSON — ${e.message}`);
    process.exit(2);
  }
  if (typeof rootSets !== 'object' || Array.isArray(rootSets) || rootSets === null) {
    console.error('REFUSED: input must be a JSON object { "<participant>": ["<rootId>", ...], ... }');
    process.exit(2);
  }
  for (const [p, v] of Object.entries(rootSets)) {
    if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) {
      console.error(`REFUSED: participant "${p}" must map to an array of string rootIds`);
      process.exit(2);
    }
  }
  const m = measure(rootSets);
  // The null baseline rides along in every report — not behind a flag, for the
  // reflector-watch's reason: a control nobody runs is a control nobody has.
  m.null_baseline = nullBaseline(rootSets);
  // BOTH nulls, always, for the reason THE SECOND NULL section gives: each one
  // assumes away something the other keeps, so a report carrying one has chosen
  // its assumption silently. Measured 2026-12-11: on the monoculture fixture
  // they disagree completely (p = 0.004 against a point mass at the observation).
  m.null_baseline_margins = nullBaselineMarginPreserving(rootSets);
  if (process.argv.includes('--json')) console.log(JSON.stringify(m, null, 2));
  else console.log(render(m));
  process.exit(0); // a measurement, not a gate
}
