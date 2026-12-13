// ============================================================================
// WHAT THE CONDUCTANCE HALF-LIFE COSTS THE QUIET PARTICIPANT, AND WHAT IT
// COSTS THE ATTACKER.  Row 1.60; pre-registered 2026-12-14 (1a6f715c…,
// `docs/predictions/2026-12-14-half-life-pricing.md`).
//
// ⛔ ROW 1.60 NAMED THE WRONG INSTRUMENT AND THE PRE-REGISTRATION SAYS SO.
// `strategic-attacker-sweep.mjs` is a static PPR model over grant edges with
// no time dimension; the half-life lives in the per-link conductance formula,
// so that is what is modelled here.
//
// ⛔ THIS IS A REIMPLEMENTATION OF RUST AND THAT IS THE RISK ROW 4.10 NAMED —
// a verifier is never restated, only imported.  It cannot be imported: the
// zome is Rust and cannot be called from node.  The mitigation is ARM 0: the
// two points where `decay_factor` is unambiguous are pinned against
// hand-computed values, and if ARM 0 fails no other number may be read.
//
//   total = base * 2^(-age/H) + Σ REINFORCE_WEIGHT * 2^(-age_i/H)
//                               i admitted under cap_per_epoch
//
// Constants mirror dna/coordinator/src/lib.rs.
// ============================================================================

const DAY = 24 * 3600;
export const H_DEFAULT = 30 * DAY;        // CONDUCTANCE_HALF_LIFE_SECS
export const REINFORCE_WEIGHT = 1.0;      // dna/coordinator/src/lib.rs:928 — READ, not assumed:
                                          // a first draft of this file used 0.1 from memory.
export const EPOCH_DEFAULT = 3600;        // :981 — ONE HOUR, = REINFORCEMENT_WINDOW_SECS.
                                          // The same first draft assumed a DAY. Both wrong by source.

// `decay_factor` — the Rust clamps a non-positive half-life to the default and
// returns 1.0 for non-positive elapsed, rather than panicking.
export function decayFactor(elapsedSecs, halfLifeSecs) {
  if (elapsedSecs <= 0) return 1.0;
  const h = halfLifeSecs > 0 ? halfLifeSecs : H_DEFAULT;
  return Math.pow(2, -elapsedSecs / h);
}

// `compute_effective_conductance_ratcheted`, with the per-epoch aggregate cap.
export function effectiveConductance({
  base, createdAt, reinforcements, now, halfLife, epoch = EPOCH_DEFAULT, capPerEpoch,
}) {
  let total = base * decayFactor(now - createdAt, halfLife);
  const admitted = [...reinforcements].map((t) => Math.min(t, now)).sort((a, b) => a - b);
  let bucket = null;
  let inBucket = 0;
  for (const t of admitted) {
    const b = Math.floor(t / epoch);
    if (b !== bucket) { bucket = b; inBucket = 0; }
    if (inBucket < capPerEpoch) {
      total += REINFORCE_WEIGHT * decayFactor(now - t, halfLife);
      inBucket += 1;
    }
  }
  return total;
}

// An attacker who reinforces at the cap every epoch, for `epochs` epochs.
export function attackerTimestamps(epochs, capPerEpoch, epoch = EPOCH_DEFAULT) {
  const ts = [];
  for (let e = 0; e < epochs; e += 1)
    for (let k = 0; k < capPerEpoch; k += 1) ts.push(e * epoch + k);
  return ts;
}

const IS_MAIN = process.argv[1] && process.argv[1].endsWith('half-life-pricing.mjs');

if (IS_MAIN && process.argv.includes('--selftest')) {
  let fail = 0;
  const check = (label, cond) => {
    console.log(`  ${cond ? 'PASS' : 'FAIL'}: ${label}`);
    if (!cond) fail += 1;
  };
  console.log('ARM 0 — the reimplementation is pinned to the Rust at its two unambiguous points');
  check('elapsed <= 0 returns EXACTLY 1.0 (the Rust early return)', decayFactor(0, H_DEFAULT) === 1.0);
  check('negative elapsed also returns EXACTLY 1.0 (the Rust clamp)', decayFactor(-100, H_DEFAULT) === 1.0);
  check('one half-life returns EXACTLY 0.5', decayFactor(H_DEFAULT, H_DEFAULT) === 0.5);
  check('two half-lives return EXACTLY 0.25', decayFactor(2 * H_DEFAULT, H_DEFAULT) === 0.25);
  check('a non-positive half-life CLAMPS to the default rather than dividing by zero',
    decayFactor(H_DEFAULT, 0) === 0.5 && decayFactor(H_DEFAULT, -5) === 0.5);

  console.log('\nARM 0b — the per-epoch cap binds, and it is a property of the AGGREGATE');
  const over = effectiveConductance({
    base: 1, createdAt: 0, reinforcements: [0, 1, 2, 3, 4], now: 0,
    halfLife: H_DEFAULT, capPerEpoch: 2,
  });
  const exactly = effectiveConductance({
    base: 1, createdAt: 0, reinforcements: [0, 1], now: 0,
    halfLife: H_DEFAULT, capPerEpoch: 2,
  });
  check('five reinforcements in one epoch count as two under cap=2', Math.abs(over - exactly) < 1e-12);
  check('and the capped total is base + 2 * REINFORCE_WEIGHT',
    Math.abs(over - (1 + 2 * REINFORCE_WEIGHT)) < 1e-12);

  console.log(fail === 0 ? `\nSELFTEST OK — 7 probes.` : `\nSELFTEST FAILED — ${fail}`);
  process.exit(fail === 0 ? 0 : 1);
}

if (IS_MAIN && !process.argv.includes('--selftest')) {
  const SPAN_EPOCHS = 120 * 24;         // 120 days of HOURLY epochs
  const now = SPAN_EPOCHS * EPOCH_DEFAULT;
  const CAP = 3;
  const halfLives = [1, 3, 7, 30, 90, 365].map((d) => d * DAY);

  console.log('ROW 1.60 — what the half-life charges each party.');
  console.log(`span ${SPAN_EPOCHS} hourly epochs (${SPAN_EPOCHS / 24} days), cap ${CAP}/epoch, base 1.0, REINFORCE_WEIGHT ${REINFORCE_WEIGHT}\n`);
  console.log('  half-life   quiet-honest   capped-attacker   attacker/honest');
  console.log('  ---------   ------------   ---------------   ---------------');
  const rows = [];
  for (const H of halfLives) {
    // Honest: joined at t=0, reinforced normally for the first 30 epochs, then
    // went quiet for the remaining 90 — 7.29's measured normal condition here.
    const honestTs = attackerTimestamps(30 * 24, 1);
    const honest = effectiveConductance({
      base: 1, createdAt: 0, reinforcements: honestTs, now, halfLife: H, capPerEpoch: CAP,
    });
    // Attacker: one link, reinforced at the cap in EVERY epoch to the present.
    const atk = effectiveConductance({
      base: 1, createdAt: 0, reinforcements: attackerTimestamps(SPAN_EPOCHS, CAP), now,
      halfLife: H, capPerEpoch: CAP,
    });
    rows.push({ H, honest, atk });
    console.log(`  ${String(H / DAY).padStart(6)}d   ${honest.toExponential(3).padStart(12)}   ${atk.toExponential(3).padStart(15)}   ${(atk / honest).toFixed(2).padStart(15)}`);
  }

  console.log('\nVERDICT, against the pre-registered hypotheses:');
  // ⛔ THE FIRST VERSION OF THIS VERDICT COMPARED THE RATIOS IN THE WRONG
  // DIRECTION and printed H1 FALSIFIED over data that supports it emphatically.
  // halfLives is ASCENDING, so H1 — shortening H charges the quiet participant
  // more — predicts the ratio RISES as H falls, i.e. is non-increasing in H.
  const ratios = rows.map((r) => r.atk / r.honest);
  const h1 = ratios.every((r, i) => i === 0 || r <= ratios[i - 1] * (1 + 1e-9));
  const atkDrop = rows[rows.length - 1].atk / rows[0].atk;
  const honDrop = rows[rows.length - 1].honest / rows[0].honest;
  console.log(`  H1 (shortening H charges the quiet participant MORE): ${h1 ? 'SUPPORTED' : 'FALSIFIED'}`);
  console.log(`     longest H to shortest: attacker falls ${atkDrop.toExponential(2)}x, quiet honest falls ${honDrop.toExponential(2)}x`);
  console.log(`     attacker/honest ratio, shortest H first: ${ratios.map((r) => r.toExponential(2)).join('  ')}`);
  const steady = rows.map((r) => r.atk);
  const h2 = steady.every((v) => v > 0.1);
  console.log(`  H2 (the capped attacker holds a steady state at every H): ${h2 ? 'SUPPORTED' : 'FALSIFIED'}`);
  console.log(`     attacker conductance never falls below ${Math.min(...steady).toExponential(2)}`);
  const h3 = h1 && h2;
  console.log(`  H3 (no adversarial benefit, monotone honest cost — 8.8's concession was free): ${h3 ? 'SUPPORTED' : 'FALSIFIED'}`);
  console.log(`  H4 (the arm that would close 1.60 for what ships): ${h1 ? 'did NOT fire' : 'FIRED — recency is doing work'}`);
  console.log('\n⛔ Prices a mechanism, not a motive. One forgetting schedule, never the protocol.');
  console.log('⛔ Nothing here may be reported as confirming MeritRank: different object (per-agent score vs per-link conductance).');
}
