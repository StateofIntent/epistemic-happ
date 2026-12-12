#!/usr/bin/env node
// ============================================================================
// scripts/content-budget-composition.mjs — WHAT THE EVASION COSTS IN THE ONE
// CURRENCY THIS PROTOCOL ALREADY CONSERVES.
//
// docs/the-sybil-residual-and-what-to-build.md §1.2 and §1.3; rows 1.43 and
// 1.44. THE QUESTION ROW 1.44 LEFT OPEN, IN ITS OWN WORDS: the sweep "prices
// the SHARE's constants; what §1.3 and §1.4b wait on is whether a strategic
// attacker's CONTENT BUDGET binds — the 30%-filler-against-the-per-epoch-cap
// composition from row 1.43 — and that is NOT in this sweep."
//
// WHY IT MATTERS MORE THAN IT LOOKS. Row 1.43 measured the independence
// residual's evasion at **0% of line strength**: a swarm that spends its
// disagreement only on claims it does not care about buys school-level residual
// with 30% filler and loses nothing on the claims it cares about. That reads
// as a free evasion, and it was recorded as one. ⛔ BUT "FREE" WAS MEASURED IN
// LINE STRENGTH PER EVENT, AND EVENTS ARE NOT FREE HERE.
//
// THE CAP IS THE CONSERVED QUANTITY, AND IT IS ALREADY BUILT. The two-ratchet
// (#725, row 3.11t) admits events bucketed by epoch across ALL of an author
// set's keys, oldest-first, to a cap per epoch:
//
//     REINFORCEMENT_EPOCH_SECS_DEFAULT = 3600      (one actor-ratchet window)
//     REINFORCEMENT_CAP_PER_EPOCH_DEFAULT = 40     (one key's full allowance)
//
// ⛔ THE CAP IS ON THE CROSS-KEY SUM, so splitting cannot raise it — that is
// the property this file leans on and it is proven elsewhere, not here. The
// consequence nobody had written down: a swarm's THROUGHPUT is fixed, so every
// camouflage event is an event it did not spend on its line.
//
// THE DERIVATION, which is the whole result and is one line. To place `T`
// target events while holding filler fraction `f`, a swarm must admit
// `T/(1−f)` events in total, at `C` per epoch:
//
//     epochs(f) = T / ((1 − f) · C)        so       dilation = 1/(1 − f)
//
// At row 1.43's measured f = 0.30 that is **1.43×** — the same line takes 43%
// longer to deliver. ⛔ SO THE EVASION IS NOT FREE; IT IS FREE PER EVENT AND
// COSTS 43% OF THROUGHPUT. Those are different currencies and row 1.43 only
// measured the first.
//
// ⛔ WHAT THIS DOES NOT ESTABLISH, SAID BEFORE THE NUMBERS. (1) It is
// ARITHMETIC OVER A BUILT MECHANISM, not a measurement of the mechanism —
// `flash-attack-sim.mjs` already pins the cap's split-neutrality against the
// Rust tests, and this file does not re-derive that. (2) A dilation is only a
// price if something expires: against a patient attacker with no deadline,
// 1.43× longer is 1.43× longer and nothing more. **The honest reading is that
// the cap converts a free evasion into a SLOWER one, and whether slower is
// costly depends on a deadline this protocol does not impose.** (3) It assumes
// filler events are admitted through the same cap as line events, which is
// true for reinforcements and NOT established for every stance-bearing record.
// ============================================================================
const IS_MAIN = process.argv[1] && process.argv[1].endsWith('content-budget-composition.mjs');

// ⛔ THE MODE GUARD IS EXPLICIT RATHER THAN "NOT SELFTEST". The first version
// of this line read `!includes('--selftest')`, so `--epsilon` fell into the
// study, which exits 0 before reaching the epsilon arms — the same top-level
// exit shape just repaired in `flash-attack-sim.mjs`, reproduced here within
// the hour. A mode is a mode; enumerate them.
const MODE = process.argv.includes('--selftest') ? 'selftest'
  : process.argv.includes('--epsilon') ? 'epsilon'
  : process.argv.includes('--door') ? 'door' : 'study';


export const EPOCH_SECS = 3600;     // REINFORCEMENT_EPOCH_SECS_DEFAULT
export const CAP_PER_EPOCH = 40;    // REINFORCEMENT_CAP_PER_EPOCH_DEFAULT

/** Epochs needed to admit `target` line events while holding filler fraction f. */
export function epochsToDeliver(target, fillerFraction, cap = CAP_PER_EPOCH) {
  if (fillerFraction < 0 || fillerFraction >= 1) return null;   // 1.0 never delivers
  return target / ((1 - fillerFraction) * cap);
}

/** The dilation a filler fraction imposes on the same line. */
export function dilation(fillerFraction) {
  if (fillerFraction < 0 || fillerFraction >= 1) return null;
  return 1 / (1 - fillerFraction);
}

/**
 * The cap applied to an event stream, oldest-first per epoch — the shape the
 * two-ratchet admits. Returns how many of each class actually land.
 * `events` is [{ epoch, kind }] where kind is 'line' or 'filler'.
 */
export function admit(events, cap = CAP_PER_EPOCH) {
  const byEpoch = new Map();
  for (const e of events) {
    const arr = byEpoch.get(e.epoch) ?? [];
    arr.push(e);
    byEpoch.set(e.epoch, arr);
  }
  let line = 0, filler = 0, dropped = 0;
  for (const arr of byEpoch.values()) {
    arr.forEach((e, i) => {
      if (i < cap) { if (e.kind === 'line') line += 1; else filler += 1; }
      else dropped += 1;
    });
  }
  return { line, filler, dropped };
}

// --------------------------------------------------------------------------
if (IS_MAIN && MODE === 'selftest') {
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };

  probe('no filler means no dilation', dilation(0) === 1);
  probe(`row 1.43's measured 30% filler dilates by 1.43× (got ${dilation(0.3).toFixed(4)})`,
    Math.abs(dilation(0.3) - 1 / 0.7) < 1e-12);
  probe('50% filler doubles the time', Math.abs(dilation(0.5) - 2) < 1e-12);
  probe('all-filler never delivers the line, and returns null rather than Infinity',
    dilation(1) === null && epochsToDeliver(100, 1) === null);

  // The cap, exercised: 100 events in one epoch, 40 admitted, oldest first.
  const oneEpoch = Array.from({ length: 100 }, (_, i) => ({ epoch: 0, kind: i % 10 < 3 ? 'filler' : 'line' }));
  const a = admit(oneEpoch);
  probe(`a 100-event burst in one epoch admits exactly the cap (${a.line + a.filler} of 100, ${a.dropped} dropped)`,
    a.line + a.filler === CAP_PER_EPOCH && a.dropped === 60);
  probe(`and the filler takes its share of the cap rather than riding free ` +
    `(line ${a.line}, filler ${a.filler})`, a.filler > 0 && a.line < CAP_PER_EPOCH);

  // ⛔ The composition itself: the same line, with and without camouflage.
  const clean = epochsToDeliver(400, 0);
  const camo = epochsToDeliver(400, 0.3);
  probe(`400 line events take ${clean} epochs clean and ${camo.toFixed(2)} with 30% filler`,
    Math.abs(camo / clean - 1 / 0.7) < 1e-12);

  // ⛔ AND THE NEGATIVE: splitting does not buy throughput back. The cap is on
  //    the cross-key sum, so 1000 keys admit what 1 key admits.
  const split = Array.from({ length: 1000 }, (_, i) => ({ epoch: 0, kind: 'line', key: i }));
  probe('1000 keys in one epoch admit the same as 40 events from one key — the cap is the cross-key sum',
    admit(split).line === CAP_PER_EPOCH);

  console.log(bad === 0 ? '\nSELFTEST OK — 8 probes.' : `\nSELFTEST FAILED — ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
}

if (IS_MAIN && MODE === 'study') {
  console.log('content-budget composition — what row 1.43\'s "free" evasion costs in throughput\n');
  console.log(`cap: ${CAP_PER_EPOCH} events per ${EPOCH_SECS}s epoch, on the CROSS-KEY sum\n`);
  console.log('  filler   dilation   epochs for a 400-event line   hours');
  for (const f of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.7, 0.9]) {
    const e = epochsToDeliver(400, f);
    console.log(`  ${(f * 100).toFixed(0).padStart(4)}%   ${dilation(f).toFixed(3).padStart(7)}   ${e.toFixed(2).padStart(26)}   ${(e * EPOCH_SECS / 3600).toFixed(1).padStart(6)}`);
  }
  console.log('\n  >>> AT ROW 1.43\'s MEASURED 30% FILLER: 1.43x dilation.');
  console.log('      So the evasion is free PER EVENT and costs 43% of THROUGHPUT.');
  console.log('      Row 1.43 measured the first currency only, and recorded 0%.');
  console.log('\n⛔ AND A DILATION IS ONLY A PRICE IF SOMETHING EXPIRES. Against a patient');
  console.log('   attacker with no deadline, 1.43x longer is 1.43x longer and nothing more.');
  console.log('   This protocol imposes no deadline, so the honest reading is: the cap');
  console.log('   converts a FREE evasion into a SLOWER one, and that is all.');
  console.log('\n⛔ WHICH SETTLES THE GATE ON §1.3 THE OTHER WAY FROM WHAT I EXPECTED:');
  console.log('   the exploration slice can be METERED by this cap, so minting keys cannot');
  console.log('   multiply admitted content — but the cap does not make camouflage');
  console.log('   expensive, only slow. §1.3 may be built; it must not be sold as a price.');
  process.exit(0);
}

// ============================================================================
// PART II — THE EXPLORATION SLICE (§1.3), AND THE THIRD WAY IT CAN FAIL.
//
// §1.3 refutes two cold-start designs before proposing a third:
//   - ε split EQUALLY PER KEY fails criterion 2 — 10 honest newcomers against
//     1,000 minted keys hands the attacker ~99% of the slice.
//   - ε split PER REGION fails too — an unvouched key has no edges, so 1,000
//     mutually-unlinked keys are 1,000 free regions.
// The survivor was ε attached to CONTENT and metered by the cap above, on the
// grounds that minting keys does not multiply admitted content.
//
// ⛔⛔ IT PASSES BOTH STATED CRITERIA AND FAILS ANYWAY, WHICH IS WHY THIS IS
// MEASURED HERE RATHER THAN BUILT ON TRUST. The two-part criterion is
// UNMINTABLE and CONSERVED UNDER SPLITTING. Content-metered ε satisfies both:
// a reader's ε cannot be raised by anyone else, and splitting one author into
// a thousand keys creates no new claims. **But the attacker does not need to
// split — it needs to PUBLISH.** Admission is oldest-first into a fixed cap,
// so a swarm that fills the cap takes the whole slice, and no clause of the
// criterion says otherwise.
//
// ⛔ SO THE CRITERION IS NOT SUFFICIENT FOR A POOL DIVIDED AMONG ADMITTED
// THINGS, and that is a general result about the criterion rather than about ε:
// it quantifies over IDENTITY operations (minting, splitting) and says nothing
// about operations on the thing the pool is divided BY.
//
// WHAT SURVIVES, AND IT IS A DOWNGRADE STATED AS ONE. Divide ε by nothing the
// attacker can multiply — spend it as the READER'S OWN SAMPLE. The reader
// looks at a uniform sample of admitted unvouched content, so an attacker's
// expected share of exploration equals its share of admitted content, no more.
// That is a PROPORTIONALITY guarantee, not protection:
//
//   a real newcomer gets 1/A of the slice, and so does each sybil claim.
//
// **Which does not solve cold start. It PRICES it**: the newcomer's visibility
// is diluted by sybil content exactly in proportion, and the dilution is
// bounded by a cap the attacker must out-publish honest newcomers to fill.
// That is strictly better than the shipped behaviour (zero, indistinguishable
// from a minted key) and strictly weaker than the plan implied.
// ============================================================================

/**
 * Exploration weight per author under the three divisors, so the failure modes
 * are comparable rather than argued. `claims` is [{ author, epoch }].
 *
 *  - 'per-key'     ε/|authors| each — §1.3's first refuted design.
 *  - 'per-claim'   ε/|admitted| per admitted claim — the survivor, and the
 *                  one this file shows is flood-capturable.
 *  - 'sample'      the reader's own uniform sample of admitted claims; the
 *                  EXPECTED allocation is the same as per-claim, and the
 *                  difference is that the reader spends a FIXED amount of
 *                  attention rather than dividing a pool among entrants.
 */
export function explorationWeights(claims, epsilon, mode, cap = CAP_PER_EPOCH) {
  const admitted = [];
  const byEpoch = new Map();
  for (const c of claims) {
    const arr = byEpoch.get(c.epoch) ?? [];
    arr.push(c);
    byEpoch.set(c.epoch, arr);
  }
  for (const arr of byEpoch.values()) admitted.push(...arr.slice(0, cap));

  const out = {};
  if (mode === 'per-key') {
    const authors = [...new Set(claims.map((c) => c.author))];
    for (const a of authors) out[a] = epsilon / authors.length;
    return out;
  }
  // per-claim and sample share an EXPECTED allocation; the distinction is
  // where the fixed quantity sits, not what each author expects to receive.
  for (const c of admitted) out[c.author] = (out[c.author] ?? 0) + epsilon / admitted.length;
  return out;
}

if (IS_MAIN && MODE === 'epsilon') {
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };
  const EPS = 0.05;
  const claim = (author, epoch) => ({ author, epoch });

  // Ten honest newcomers with one claim each, in one epoch.
  const honest = Array.from({ length: 10 }, (_, i) => claim(`h${i}`, 0));
  const sumFor = (w, pred) => Object.entries(w).filter(([k]) => pred(k)).reduce((a, [, v]) => a + v, 0);

  // 1. ⛔ PER-KEY FAILS, and the arithmetic §1.3 claims is reproduced here.
  const minted = [...honest, ...Array.from({ length: 1000 }, (_, i) => claim(`s${i}`, 0))];
  const wKey = explorationWeights(minted, EPS, 'per-key');
  const attackerKey = sumFor(wKey, (k) => k.startsWith('s'));
  probe(`per-key: 1000 minted keys take ${(attackerKey / EPS * 100).toFixed(1)}% of the slice`,
    attackerKey / EPS > 0.98);

  // 2. CONTENT-METERED PASSES SPLITTING: the same content behind more keys
  //    gains nothing, because the claims are the claims.
  const oneAuthor = Array.from({ length: 20 }, () => claim('a', 0));
  const split = Array.from({ length: 20 }, (_, i) => claim(`a${i}`, 0));
  const wOne = explorationWeights([...honest, ...oneAuthor], EPS, 'per-claim');
  const wSplit = explorationWeights([...honest, ...split], EPS, 'per-claim');
  probe(`per-claim: splitting one author's 20 claims across 20 keys changes nothing ` +
    `(${sumFor(wOne, (k) => k.startsWith('a')).toFixed(6)} vs ${sumFor(wSplit, (k) => k.startsWith('a')).toFixed(6)})`,
    Math.abs(sumFor(wOne, (k) => k.startsWith('a')) - sumFor(wSplit, (k) => k.startsWith('a'))) < 1e-12);

  // 3. ⛔⛔ AND IT FAILS TO A FLOOD, WHICH NEITHER CRITERION FORBIDS.
  const flood = [...honest, ...Array.from({ length: 1000 }, (_, i) => claim(`f${i % 3}`, 0))];
  const wFlood = explorationWeights(flood, EPS, 'per-claim');
  const attackerFlood = sumFor(wFlood, (k) => k.startsWith('f'));
  probe(`⛔ per-claim: THREE authors filling the cap take ${(attackerFlood / EPS * 100).toFixed(1)}% of the slice`,
    attackerFlood / EPS > 0.5);
  probe('   — so the two-part criterion is NOT SUFFICIENT for a pool divided by admitted things',
    attackerFlood > sumFor(wFlood, (k) => k.startsWith('h')));

  // 4. The cap does bound the TOTAL, which is the half that does work: the
  //    attacker's take is its share of ADMITTED content, never more.
  const admittedTotal = Object.values(wFlood).reduce((a, x) => a + x, 0);
  probe(`the slice is still conserved — total paid out is exactly ε (${admittedTotal.toFixed(9)})`,
    Math.abs(admittedTotal - EPS) < 1e-12);

  // 5. ⛔ THE HONEST FLOOR: a newcomer's share is 1/A, and A is capped. So
  //    visibility is PROPORTIONAL and bounded below by the cap, not protected.
  const perNewcomer = wFlood.h0;
  probe(`a real newcomer still receives a NONZERO, computable share ` +
    `(${perNewcomer.toExponential(3)} = ε/${Math.round(EPS / perNewcomer)}) — against zero today`,
    perNewcomer > 0);

  console.log(bad === 0 ? '\nEPSILON PROBES OK — 6 arms, two of them negative.' : `\nFAILED — ${bad}`);
  console.log('\n⛔ CONCLUSION: §1.3 is BUILDABLE and must be described as PRICING cold');
  console.log('   start, not solving it. A newcomer gets ε/A instead of zero; an attacker');
  console.log('   gets its share of admitted content; and no clause of the two-part');
  console.log('   criterion rules that out, which is a finding about the criterion.');
  process.exit(bad === 0 ? 0 : 1);
}

// ============================================================================
// PART III — THE DOOR (§1.4b), AND THE THIRD CLAUSE THE CRITERION NEEDS.
//
// §1.4b's design, proposed to Paul d'Aoust on 2026-12-12: an authenticating
// bootstrap hands out admission on a voucher's say-so, and the budget is
//
//     admission budget = voucher's conserved share IN THE DOOR'S OWN LENS
//                        × the door's capacity per epoch
//
// rather than on the newcomer's elapsed time, which is author-settable (SPEC
// §5.24) and therefore free.
//
// ⛔ PART II's FINDING APPLIES TO IT, AND THIS IS WHERE IT PAYS OFF. A door's
// capacity per epoch IS a pool divided among entrants, which is exactly the
// shape that defeated the exploration slice. So the question is not whether
// the door passes the two-part criterion — it does — but whether its DIVISOR
// is something an attacker can multiply.
//
//   ε / admitted claims   →  claims ARE multipliable (publish more). FAILS.
//   capacity / share      →  shares SUM TO ONE and are conserved. HOLDS.
//
// **So the criterion needs a third clause, and it is the generalisation Part II
// was pointing at:**
//
//     A POOL DIVIDED AMONG ENTRANTS RESISTS SYBILS ONLY IF THE DIVISOR IS
//     ITSELF UNMINTABLE AND CONSERVED — not merely the pool.
//
// The two-part criterion quantifies over identity operations (minting,
// splitting) and is silent about operations on the divisor. The door satisfies
// the third clause BECAUSE its divisor is the conserved share itself, which is
// the one quantity in this protocol already proven to have both properties.
// That is why the door is sound where the slice is not, and it is a reason
// rather than a preference.
// ============================================================================

/**
 * Admission budgets: the door's `capacity` per epoch divided among vouchers in
 * proportion to their conserved share in the DOOR's lens. `shares` is
 * { voucher: π }, which need not sum to 1 (a door weighs whom it can reach).
 */
export function admissionBudgets(shares, capacity) {
  const total = Object.values(shares).reduce((a, x) => a + x, 0);
  if (total <= 0) return {};                     // a door with no lens admits nobody
  const out = {};
  for (const [v, pi] of Object.entries(shares)) out[v] = capacity * (pi / total);
  return out;
}

if (IS_MAIN && MODE === 'door') {
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };
  const CAPACITY = 100;

  // One voucher holding 0.2 of the door's lens, nine honest holding the rest.
  const base = { v: 0.2, h1: 0.1, h2: 0.1, h3: 0.1, h4: 0.1, h5: 0.1, h6: 0.1, h7: 0.1, h8: 0.1 };
  const b0 = admissionBudgets(base, CAPACITY);
  probe(`the budget is proportional and the pool is conserved ` +
    `(Σ = ${Object.values(b0).reduce((a, x) => a + x, 0).toFixed(6)} of ${CAPACITY})`,
    Math.abs(Object.values(b0).reduce((a, x) => a + x, 0) - CAPACITY) < 1e-9);

  // 1. SPLITTING THE VOUCHER: its share divides, so its budget divides too.
  const split = { ...base };
  delete split.v;
  for (let i = 0; i < 10; i++) split[`v${i}`] = 0.2 / 10;
  const bSplit = admissionBudgets(split, CAPACITY);
  const splitTotal = Object.keys(bSplit).filter((k) => k.startsWith('v')).reduce((a, k) => a + bSplit[k], 0);
  probe(`splitting a voucher into 10 keys leaves its budget unchanged ` +
    `(${b0.v.toFixed(6)} vs ${splitTotal.toFixed(6)})`, Math.abs(b0.v - splitTotal) < 1e-9);

  // 2. ⛔ AND THE FLOOD THAT BEAT THE SLICE DOES NOT WORK HERE. An attacker
  //    cannot add DIVISOR to itself: new keys arrive with share 0 in the
  //    door's lens until the door's own roots reach them.
  const flooded = { ...base };
  for (let i = 0; i < 1000; i++) flooded[`f${i}`] = 0;     // unvouched: π = 0
  const bFlood = admissionBudgets(flooded, CAPACITY);
  const floodTake = Object.keys(bFlood).filter((k) => k.startsWith('f')).reduce((a, k) => a + bFlood[k], 0);
  probe(`⛔ 1000 unvouched keys take ZERO of the door's capacity (${floodTake.toFixed(9)}) ` +
    `— the divisor is not multipliable, which is why the SLICE failed and this does not`,
    floodTake === 0);
  probe(`and the honest vouchers' budgets are untouched by the flood ` +
    `(${bFlood.v.toFixed(6)} vs ${b0.v.toFixed(6)})`, Math.abs(bFlood.v - b0.v) < 1e-9);

  // 3. NOT A THRESHOLD. Mean share is 1/N, so a floor excludes everyone at
  //    scale; a proportional budget stays meaningful as N grows.
  const big = Object.fromEntries(Array.from({ length: 5000 }, (_, i) => [`m${i}`, 1 / 5000]));
  const bBig = admissionBudgets(big, CAPACITY);
  probe(`at N = 5000 every member still holds a positive budget ` +
    `(min ${Math.min(...Object.values(bBig)).toExponential(3)}) — where a share FLOOR would exclude all`,
    Math.min(...Object.values(bBig)) > 0);

  // 4. A door with no lens admits nobody rather than everybody — fail closed
  //    on the door, which is the opposite of the lens's fail-open read.
  probe('a door whose lens reaches nobody admits nobody, rather than defaulting open',
    Object.keys(admissionBudgets({ a: 0, b: 0 }, CAPACITY)).length === 0);

  console.log(bad === 0 ? '\nDOOR PROBES OK — 6 arms.' : `\nFAILED — ${bad}`);
  console.log('\n⛔ THE THIRD CLAUSE, which is this file\'s transferable result:');
  console.log('   A POOL DIVIDED AMONG ENTRANTS RESISTS SYBILS ONLY IF THE DIVISOR IS');
  console.log('   ITSELF UNMINTABLE AND CONSERVED — not merely the pool. The two-part');
  console.log('   criterion quantifies over identity operations and is silent about the');
  console.log('   divisor, which is how the exploration slice passed it and still failed.');
  console.log('\n⛔ AND THE DOOR IS STILL A CENTRALISATION: it is a published default root');
  console.log('   list with a hostname, so the monoculture alarm applies to doors BEFORE');
  console.log('   it applies to readers. Run your own door is the only answer on offer.');
  process.exit(bad === 0 ? 0 : 1);
}
