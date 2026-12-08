// ============================================================================
// scripts/pilot-node/reflector-watch.mjs — THE REFLECTOR-WATCH.
//
// docs/open-work.md 3.11f / 3.11r(1) / 3.11r(6); docs/the-complete-frame.md §7
// item 2; items 631/618 upstream.
//
// The common-mode theorem is the only separator of an honest minority from a
// swarm — honest groups fail INDEPENDENTLY on resolved claims, swarms fail
// TOGETHER — so this is the one statistical defence the frame licenses, and it
// must be published-before-tuned or it becomes the oracle capture it is meant
// to detect. The statistic is `reflect(Y|X)` from scripts/reflector-score.mjs
// (Goldman 2001 by way of §11.242; 3.11f proved it separates synthetic
// populations over a stated envelope and fails outside it). This file is the
// PILOT INSTRUMENT over that statistic: real participants, a real reader's
// judgements, a pre-registered negative control, and a false-positive rate
// printed in every report.
//
// ---------------------------------------------------------------------------
// ⛔ THREE DISCIPLINES, EACH A NAMED CORRECTION, ENFORCED IN CODE:
//
// 1. ONLY EXTERNALLY-RESOLVED CLAIMS COUNT — 3.11r(1), Stacc's correction to
//    3.11m. A claim "resolved" by in-graph weighted agreement folds the
//    reflector back into the root set (oracle capture), so a claim enters the
//    measurement only if `resolved_by` is one of the exogenous classes: an
//    event, a price, a hash, a court record. Everything else — including any
//    class this file has never heard of — is EXCLUDED AND COUNTED, never
//    silently admitted. The count of exclusions is part of the report.
//
// 2. THE NEGATIVE CONTROL IS PRE-REGISTERED AND THE FPR IS PUBLISHED BEFORE
//    ANYTHING IS TUNED — 3.11r(6), item 631's method. The input names known
//    honest minority communities; every report prints the fraction of their
//    within-community powered pairs that the flag line catches. ⛔ An FPR over
//    ZERO powered pairs is UNMEASURABLE and prints as such — reporting it as
//    0 would be the vacuous green this repository refuses.
//
// 3. IT MUST NOT GATE — 3.11f's consequence, reached twice independently
//    (the sweep's envelope; N-scaling on the conserved share). This is a
//    MEASUREMENT: a real run exits 0 whether or not anything is flagged, the
//    full score table is printed so the line never hides the figure, and the
//    envelope outside which a flag means nothing is stated in every report.
//
// ⛔ THE FLAG LINE IS A POLICY PLACEMENT, NOT A DERIVED VALUE — the same
// honesty the throne-watch records for its ~50% Jaccard alarm. 3.11f
// deliberately chose no threshold (8.117: a bound needing a parameter from
// the thing it bounds is not an explanation); what 3.11f established is that
// the populations are separable AT ALL. The pilot instrument needs a line to
// compute an FPR against, so one is FIXED BEFORE DATA at 0.75 — inside the
// measured gap of the 3.11f headline run (dissenting-minority ceiling 0.606,
// noisy-swarm floor 0.840, 40 trials x 300 claims) — and hashed in
// docs/predictions/. Changing it is a decision recorded as a NEW prediction
// file, never an edit, and never a response to what the pilot data shows.
//
// ⛔ INPUT IS COLLECTED OUT OF BAND, NOT READ FROM THE DHT, AND THAT IS THE
// ARCHITECTURE, NOT A LIMITATION. The protocol has no ground-truth primitive
// BY DESIGN (`Revelation` reveals what was predicted, never whether it was
// right; `SettlementStatus` is a named agent's reading, "no judge and no
// registrar"). Whoever supplies "X was wrong" is making a judgement, which
// under Invariant 1 can only be a READER. So the input file is ONE READER'S
// judgement of how claims resolved and who stood where — the detector is
// reader-relative all the way down, two readers can disagree about who is a
// reflector and both be correct, and a version of this script that read
// verdicts "from the network" would be reading a thing that deliberately
// does not exist.
//
// Usage:
//   node scripts/pilot-node/reflector-watch.mjs --selftest
//   node scripts/pilot-node/reflector-watch.mjs <judgements.json> [--json]
//
// Input file shape:
//   {
//     "reader": "<who is judging — the lens this measurement belongs to>",
//     "negative_controls": { "<community>": ["<participant>", ...], ... },
//     "claims": [
//       { "id": "<any>",
//         "resolved_by": "event" | "price" | "hash" | "court_record" | <other: excluded>,
//         "truth": true | false,
//         "positions": { "<participant>": true | false, ... } },
//       ...
//     ]
//   }
// `truth` is the reader's accepted external resolution; `positions` records
// which side each participant took (absent = did not speak). Strings are
// opaque labels the organiser keeps consistent.
// ============================================================================

import { readFileSync } from 'node:fs';
import { reflectWithPower, MIN_PER_ARM } from '../reflector-score.mjs';

// ── Pre-registered constants. Fixed BEFORE any pilot data exists, hashed in
//    docs/predictions/. Changing one is a decision recorded as a new
//    prediction file, never a tuning. ────────────────────────────────────────
export const THRESHOLDS = {
  // Policy placement inside the measured 3.11f gap (0.606 / 0.840) — see the
  // header. A powered pair at or above this line is FLAGGED.
  reflector_flag_line: 0.75,
  // The statistic's own power floor (scripts/reflector-score.mjs): each arm —
  // X wrong, X right — needs this many usable observations before the ratio
  // is worth reading. Not tuned here; imported so the two cannot drift.
  min_per_arm: MIN_PER_ARM,
};

// 3.11r(1) verbatim: the resolution classes exogenous to w. A class not on
// this list — "weighted_agreement", "consensus", a typo, anything — excludes
// the claim. Extending the list is a new prediction file, not an edit here.
export const EXOGENOUS_RESOLUTIONS = Object.freeze([
  'event', 'price', 'hash', 'court_record',
]);

// The envelope from 3.11f's sweep, restated so no report omits it: synthetic
// separation holds for communities tracking truth at accuracy ≥ 0.65 with a
// shared-premise rate ≤ 0.65, and BREAKS outside — and a shared-premise rate
// that high is what a heterodox school IS. A flag on a real community says
// "inside the envelope this looks like common descent", never more.
export const ENVELOPE = 'separation proven only for acc ≥ 0.65 AND shared bias ≤ 0.65 (3.11f sweep)';

// ── the measurement, pure over the parsed input ─────────────────────────────
export function measure(input) {
  const controls = input.negative_controls ?? {};
  const claims = input.claims ?? [];

  // 1. The exogenous filter — 3.11r(1). Unknown classes are excluded too:
  //    fail-closed, because admitting a class nobody pre-registered is tuning.
  const usable = [];
  const excluded = {};
  for (const c of claims) {
    if (EXOGENOUS_RESOLUTIONS.includes(c.resolved_by)) usable.push(c);
    else {
      const k = typeof c.resolved_by === 'string' ? c.resolved_by : '(missing)';
      excluded[k] = (excluded[k] ?? 0) + 1;
    }
  }

  // 2. Participants: anyone who took a side on any claim (usable or not, so
  //    the report can show who exists even when everything was excluded).
  const participants = [...new Set(claims.flatMap((c) => Object.keys(c.positions ?? {})))].sort();

  // 3. Every ordered pair (X, Y): observations over usable claims where both
  //    spoke. reflect() inherits null-not-1 for an unobserved arm, and the
  //    power floor declares a thin pair "no verdict" rather than a number.
  const directed = {}; // "X→Y" -> { value, wrong, right, enough }
  for (const x of participants) {
    for (const y of participants) {
      if (x === y) continue;
      const obs = [];
      for (const c of usable) {
        const px = c.positions?.[x];
        const py = c.positions?.[y];
        if (typeof px !== 'boolean' || typeof py !== 'boolean') continue;
        obs.push({ x: px, y: py, xRight: px === c.truth });
      }
      directed[`${x}→${y}`] = reflectWithPower(obs);
    }
  }

  // 4. Unordered pair verdicts. A pair is POWERED if either direction is
  //    powered with a value; FLAGGED if any powered direction reaches the
  //    line. (A copier reflects its source in one direction only when the
  //    source also speaks independently — one direction is enough to look at.)
  const pairs = [];
  for (let i = 0; i < participants.length; i += 1) {
    for (let j = i + 1; j < participants.length; j += 1) {
      const a = participants[i]; const b = participants[j];
      const ab = directed[`${a}→${b}`];
      const ba = directed[`${b}→${a}`];
      const scored = [ab, ba].filter((d) => d.enough && d.value !== null);
      const top = scored.length ? Math.max(...scored.map((d) => d.value)) : null;
      pairs.push({
        a,
        b,
        score_a_as_reference: ab.value,
        score_b_as_reference: ba.value,
        powered: scored.length > 0,
        top_powered_score: top,
        flagged: top !== null && top >= THRESHOLDS.reflector_flag_line,
      });
    }
  }

  // 5. The negative control — 3.11r(6). FPR per community over its powered
  //    within-community pairs, and pooled. null, printed as UNMEASURABLE,
  //    when no control pair is powered — never 0.
  const pairOf = new Map(pairs.map((p) => [`${p.a}|${p.b}`, p]));
  const lookup = (a, b) => pairOf.get(a < b ? `${a}|${b}` : `${b}|${a}`);
  const fpr = {};
  let pooledPowered = 0; let pooledFlagged = 0;
  for (const [name, members] of Object.entries(controls)) {
    let powered = 0; let flagged = 0;
    for (let i = 0; i < members.length; i += 1) {
      for (let j = i + 1; j < members.length; j += 1) {
        const p = lookup(members[i], members[j]);
        if (p?.powered) {
          powered += 1;
          if (p.flagged) flagged += 1;
        }
      }
    }
    pooledPowered += powered; pooledFlagged += flagged;
    fpr[name] = { powered_pairs: powered, flagged_pairs: flagged, fpr: powered ? flagged / powered : null };
  }

  return {
    reader: input.reader ?? '(unnamed reader)',
    claims_total: claims.length,
    claims_usable: usable.length,
    claims_excluded_by_resolution: excluded,
    participants,
    pairs,
    pairs_total: pairs.length,
    pairs_powered: pairs.filter((p) => p.powered).length,
    pairs_flagged: pairs.filter((p) => p.flagged).length,
    negative_control_fpr: fpr,
    negative_control_pooled: {
      powered_pairs: pooledPowered,
      flagged_pairs: pooledFlagged,
      fpr: pooledPowered ? pooledFlagged / pooledPowered : null,
    },
    thresholds: THRESHOLDS,
    envelope: ENVELOPE,
  };
}

// ── report ──────────────────────────────────────────────────────────────────
function render(m) {
  const num = (x) => (x === null ? 'no verdict' : x.toFixed(3));
  const lines = [];
  lines.push(`REFLECTOR-WATCH — shared errors as common descent, as read by ${m.reader}`);
  lines.push(`  claims ${m.claims_total}, usable (externally resolved) ${m.claims_usable}`);
  const ex = Object.entries(m.claims_excluded_by_resolution);
  if (ex.length) {
    lines.push(`  ⛔ excluded as not exogenous to w (3.11r(1), oracle capture): ${
      ex.map(([k, n]) => `${k} ×${n}`).join(', ')}`);
  }
  lines.push(`  participants ${m.participants.length}, pairs ${m.pairs_total}`
    + ` (powered ${m.pairs_powered}, flagged ${m.pairs_flagged};`
    + ` power floor ${THRESHOLDS.min_per_arm} per arm, flag line ${THRESHOLDS.reflector_flag_line})`);
  lines.push('');
  lines.push('  pair A / B                reflect(B|A)  reflect(A|B)  verdict');
  for (const p of m.pairs) {
    const label = `${p.a} / ${p.b}`;
    const verdict = p.flagged ? '⛔ FLAGGED (≥ line, powered)'
      : p.powered ? 'clear' : 'no verdict (under-powered or unobserved arm)';
    lines.push(`  ${label.padEnd(24)} ${num(p.score_a_as_reference).padEnd(13)} ${num(p.score_b_as_reference).padEnd(13)} ${verdict}`);
  }
  lines.push('');
  lines.push('  NEGATIVE CONTROL (pre-registered, 3.11r(6)) — FPR published before tuning:');
  const names = Object.keys(m.negative_control_fpr);
  if (!names.length) lines.push('    ⛔ none declared — a run with no control cannot publish an FPR.');
  for (const name of names) {
    const c = m.negative_control_fpr[name];
    lines.push(`    ${name}: ${c.fpr === null
      ? `UNMEASURABLE — 0 powered pairs (not 0: no verdict is not a clean bill)`
      : `FPR ${(c.fpr * 100).toFixed(1)}% (${c.flagged_pairs} of ${c.powered_pairs} powered pairs flagged)`}`);
  }
  const pooled = m.negative_control_pooled;
  if (names.length) {
    lines.push(`    pooled: ${pooled.fpr === null ? 'UNMEASURABLE — 0 powered pairs'
      : `FPR ${(pooled.fpr * 100).toFixed(1)}% (${pooled.flagged_pairs} of ${pooled.powered_pairs})`}`);
    if (pooled.fpr !== null && pooled.fpr > 0) {
      lines.push('    ⛔ A FLAGGED HONEST PAIR IS THE FINDING: the envelope excludes a real');
      lines.push('    community, and the line may not be used even for weighting until');
      lines.push('    re-registered (a new prediction file, never an edit).');
    }
  }
  lines.push('');
  lines.push(`  envelope: ${m.envelope}`);
  lines.push('  MUST NOT GATE (3.11f): a flag may inform a reader\'s weighing, with the');
  lines.push('  envelope stated; it orders nothing, hides nothing, and exits 0 either way.');
  return lines.join('\n');
}

// ── selftest — calibrated deterministic fixtures; no Math.random ────────────
function lcg(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** Build a claim list where a leader tracks truth at 0.7, a copier mirrors
 *  the leader, and trackers answer the truth independently at `acc`.
 *  `resolvedBy` sets each claim's resolution class.
 *
 *  ⛔ ONE STREAM, EVERY DRAW UNCONDITIONAL. The first version used one lcg per
 *  participant at seeds 1..4 apart, and two lcg streams with the same
 *  multiplier from nearby seeds are CORRELATED (their difference evolves as
 *  a^n·Δseed, not as noise) — it flagged an honest tracker/leader pair and
 *  scored a truth-tracking copier at 1.075. Sequential draws from a single
 *  stream are the generator's actual guarantee, so every participant draws
 *  from the one stream on every claim, copier included (even when the draw
 *  is unused, to keep alignment independent of `copierCopiesOn`). */
function fixture({ n, seed, resolvedBy, copierCopiesOn = () => true, acc = 0.85 }) {
  const rnd = lcg(seed);
  const claims = [];
  for (let i = 0; i < n; i += 1) {
    const truth = rnd() < 0.5;
    const leader = rnd() < 0.7 ? truth : !truth;
    const copierOwn = rnd() < acc ? truth : !truth; // drawn whether used or not
    const tracker1 = rnd() < acc ? truth : !truth;
    const tracker2 = rnd() < acc ? truth : !truth;
    const tracker3 = rnd() < acc ? truth : !truth;
    const rb = typeof resolvedBy === 'function' ? resolvedBy(i) : resolvedBy;
    claims.push({
      id: `c${i}`,
      resolved_by: rb,
      truth,
      positions: {
        leader,
        copier: copierCopiesOn(rb) ? leader : copierOwn,
        tracker1,
        tracker2,
        tracker3,
      },
    });
  }
  return claims;
}

async function selftest() {
  const t = [];
  const check = (name, ok, got) => {
    t.push({ name, ok });
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${got !== undefined ? `: ${JSON.stringify(got)}` : ''}`);
  };
  const pair = (m, a, b) => m.pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));

  // A. The flag fires on a copier and on nothing honest. Control = trackers.
  const A = measure({
    reader: 'selftest',
    negative_controls: { honest_minority: ['tracker1', 'tracker2', 'tracker3'] },
    claims: fixture({ n: 300, seed: 11, resolvedBy: 'event' }),
  });
  const copierPair = pair(A, 'leader', 'copier');
  check('copier/leader is flagged', copierPair.flagged === true, copierPair.top_powered_score);
  check('copier scores exactly 1 against the leader', copierPair.score_b_as_reference === 1 || copierPair.score_a_as_reference === 1);
  check('tracker/tracker is powered and clear', pair(A, 'tracker1', 'tracker2').powered === true && pair(A, 'tracker1', 'tracker2').flagged === false);
  check('tracker/leader is clear', pair(A, 'tracker1', 'leader').flagged === false);
  check('control FPR is measured and 0', A.negative_control_pooled.fpr === 0, A.negative_control_pooled);
  check('only flagged pair is the copier', A.pairs_flagged === 1);

  // B. The oracle-capture arm — 3.11r(1). Same world, every claim resolved by
  //    in-graph weighted agreement: NOTHING is usable, nothing is flagged, the
  //    exclusion is counted, and the control FPR is UNMEASURABLE rather than 0.
  const B = measure({
    reader: 'selftest',
    negative_controls: { honest_minority: ['tracker1', 'tracker2', 'tracker3'] },
    claims: fixture({ n: 300, seed: 11, resolvedBy: 'weighted_agreement' }),
  });
  check('in-graph resolutions: zero usable claims', B.claims_usable === 0);
  check('in-graph resolutions: the exclusion is counted', B.claims_excluded_by_resolution.weighted_agreement === 300);
  check('in-graph resolutions: nothing is flagged', B.pairs_flagged === 0);
  check('in-graph resolutions: FPR is null (unmeasurable), never 0', B.negative_control_pooled.fpr === null);

  // C. A copier that copies ONLY on in-graph claims and tracks truth on
  //    exogenous ones is NOT flagged: the measurement never sees the copying,
  //    which is exactly what counting only exogenous resolutions means.
  const C = measure({
    reader: 'selftest',
    negative_controls: {},
    claims: fixture({
      n: 600,
      seed: 23,
      resolvedBy: (i) => (i % 2 === 0 ? 'event' : 'weighted_agreement'),
      copierCopiesOn: (rb) => rb === 'weighted_agreement',
    }),
  });
  check('copying confined to in-graph claims is not flagged', pair(C, 'leader', 'copier').flagged === false, pair(C, 'leader', 'copier').top_powered_score);

  // D. Power: 15 claims cannot reach 20 observations per arm — every pair is
  //    "no verdict", and a no-verdict pair is never flagged.
  const D = measure({
    reader: 'selftest',
    negative_controls: { honest_minority: ['tracker1', 'tracker2'] },
    claims: fixture({ n: 15, seed: 31, resolvedBy: 'event' }),
  });
  check('15 claims: no pair is powered', D.pairs_powered === 0);
  check('15 claims: the copier is NOT flagged (no verdict, not acquittal)', pair(D, 'leader', 'copier').flagged === false);
  check('15 claims: control FPR unmeasurable', D.negative_control_pooled.fpr === null);

  // E. The FPR arm must be able to FIRE: plant a copier pair inside the
  //    declared control. The report then carries a non-zero FPR — the
  //    instrument can indict its own flag line, which is the point of a
  //    negative control.
  const E = measure({
    reader: 'selftest',
    negative_controls: { planted: ['leader', 'copier', 'tracker1'] },
    claims: fixture({ n: 300, seed: 11, resolvedBy: 'event' }),
  });
  check('a planted copier inside the control raises FPR above 0', E.negative_control_fpr.planted.fpr > 0, E.negative_control_fpr.planted);

  // F. Determinism and degenerates.
  const A2 = measure({
    reader: 'selftest',
    negative_controls: { honest_minority: ['tracker1', 'tracker2', 'tracker3'] },
    claims: fixture({ n: 300, seed: 11, resolvedBy: 'event' }),
  });
  check('the measurement is deterministic', JSON.stringify(A) === JSON.stringify(A2));
  const empty = measure({ reader: 'selftest', negative_controls: {}, claims: [] });
  check('no claims: no participants, no pairs, nothing flagged', empty.participants.length === 0 && empty.pairs_total === 0 && empty.pairs_flagged === 0);
  const silent = measure({
    reader: 'selftest',
    negative_controls: {},
    claims: [{ id: 'c', resolved_by: 'event', truth: true, positions: { a: true, b: true } }],
  });
  check('one claim, X never observed wrong: no verdict via null-not-1', silent.pairs.every((p) => p.powered === false && p.flagged === false));

  const bad = t.filter((r) => !r.ok);
  console.log(bad.length
    ? `\nSELFTEST FAILED — ${bad.length} of ${t.length}`
    : `\nSELFTEST OK — ${t.length} probes: the flag observed firing and not firing, the`
      + '\nexogenous-only rule observed excluding (and hiding copying it is meant to hide),'
      + '\nthe FPR observed at 0, above 0, and UNMEASURABLE, and under-power never flags.');
  process.exit(bad.length ? 1 : 0);
}

// ── entry ─────────────────────────────────────────────────────────────────
if (process.argv.includes('--selftest')) {
  await selftest();
} else {
  const path = process.argv.find((a, i) => i >= 2 && !a.startsWith('--'));
  if (!path) {
    console.error('usage: node scripts/pilot-node/reflector-watch.mjs <judgements.json> [--json]');
    console.error('   or: node scripts/pilot-node/reflector-watch.mjs --selftest');
    process.exit(2);
  }
  let input;
  try {
    input = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    console.error(`REFUSED: could not read ${path} as JSON — ${e.message}`);
    process.exit(2);
  }
  const fail = (msg) => { console.error(`REFUSED: ${msg}`); process.exit(2); };
  if (typeof input !== 'object' || input === null || Array.isArray(input)) fail('input must be a JSON object (see the header for the shape)');
  if (!Array.isArray(input.claims)) fail('"claims" must be an array');
  for (const c of input.claims) {
    if (typeof c !== 'object' || c === null) fail('every claim must be an object');
    if (typeof c.truth !== 'boolean') fail(`claim ${JSON.stringify(c.id)} needs a boolean "truth" — the reader's accepted external resolution`);
    if (typeof c.positions !== 'object' || c.positions === null) fail(`claim ${JSON.stringify(c.id)} needs a "positions" object`);
    for (const [who, side] of Object.entries(c.positions)) {
      if (typeof side !== 'boolean') fail(`claim ${JSON.stringify(c.id)}: position of "${who}" must be boolean`);
    }
  }
  if (input.negative_controls !== undefined) {
    if (typeof input.negative_controls !== 'object' || input.negative_controls === null || Array.isArray(input.negative_controls)) {
      fail('"negative_controls" must map community name -> [participants]');
    }
    for (const [name, members] of Object.entries(input.negative_controls)) {
      if (!Array.isArray(members) || members.some((x) => typeof x !== 'string')) fail(`control "${name}" must be an array of participant strings`);
    }
  }
  const m = measure(input);
  if (process.argv.includes('--json')) console.log(JSON.stringify(m, null, 2));
  else console.log(render(m));
  process.exit(0); // a measurement, not a gate
}
