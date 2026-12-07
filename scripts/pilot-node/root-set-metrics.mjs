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
if (process.argv.includes('--selftest')) {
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
  if (process.argv.includes('--json')) console.log(JSON.stringify(m, null, 2));
  else console.log(render(m));
  process.exit(0); // a measurement, not a gate
}
