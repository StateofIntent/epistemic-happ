#!/usr/bin/env node
// ============================================================================
// scripts/strategic-timing-attack.mjs — ROW 1.44's RE-MEASURE, CARRIED INTO
// THE CONDUCTANCE MODEL.
//
// Pre-registered: docs/predictions/2026-12-14-strategic-timing-attack.md
// sha256 f521468eb39fbedeee57aa0fe1f8a3285dc40559b234c21292239a328c2d6409,
// written and hashed BEFORE this file existed.
//
// WHY IT EXISTS. Row 1.44 ran a strategic attacker against the SHARE
// (personalised PageRank) and found `derived / random = 16.66x` per captured
// edge. Its headline is wider than its evidence: "EVERY SIMULATION IN THIS TREE
// USED A RANDOM ATTACKER ... SO EVERY SYBIL PERCENTAGE RECORDED HERE
// UNDERSTATES THE ATTACKER". The CONDUCTANCE model — decay_factor plus the
// two-ratchet, row 3.11v's `flash-attack-sim.mjs` — was never re-run, and
// 3.11v's percentages are the ones quoted outward.
//
// ⛔ THE LEVER IS DERIVED FROM THE MECHANISM, NOT GUESSED, which is what
// separates this from a fishing expedition. `effectiveConductance` buckets
// reinforcements by ABSOLUTE epoch (`Math.floor(t / 3600)`) and admits at most
// `cap = 40` per epoch per link, oldest-first. BOTH existing generators place
// every event inside the final ~3000s — ONE or TWO absolute buckets:
//
//     floodBurst:          now - 1 - rnd()*3000
//     concentrationBurst:  40N events on one link, all within 2900s
//
// So the recorded attacks are SAME-HOUR attacks, and the cap's bite is a
// function of how many epochs the attacker is willing to spread over. ⛔ THE
// PROTOCOL IMPOSES NO DEADLINE (row 1.46, in its own words: "a dilation is only
// a price if something expires"), so the strategic attacker spends the SAME
// budget over E epochs, fills each exactly to the cap, and pays only decay:
// `2^(-E/720)` at a 30-day half-life.
//
// ⛔ EQUAL BUDGET IS THE WHOLE DISCIPLINE. Every comparison below holds key
// count and total event count FIXED and changes only WHEN the events are
// placed. An attacker who simply bought more keys would be a different claim.
// The dilation (E epochs = E hours of wall clock) is reported beside every
// gain, never hidden, because a slower attack IS a different attack.
//
// ⛔ WHAT THIS IS NOT. A mirror over SYNTHETIC populations. The Rust in
// `dna/coordinator/src/lib.rs` is the authority — `flash-attack-sim.mjs`'s
// selftest pins this mirror to the values the Rust tests pin, and this file
// imports that mirror rather than re-implementing it, so a formula change turns
// the sibling red instead of letting this one measure a dead mechanism.
// Whether real graphs sit at these shares is unmeasured and not answerable
// here.
//
// A REPORT, ALWAYS EXIT 0 on a real run (the reflector-score discipline): a
// refuted prediction is the FINDING and indicts the ROW, not the script.
//
// Usage:
//   node scripts/strategic-timing-attack.mjs             the measurement
//   node scripts/strategic-timing-attack.mjs --selftest  generator invariants
// ============================================================================

import { pathToFileURL } from 'node:url';
import {
  effectiveConductance,
  capturedShare,
  honestLinks,
  floodBurst,
  concentrationBurst,
  HALF_LIFE_SECS,
  RATCHET_EPOCH_SECS,
  RATCHET_CAP_PER_EPOCH,
  REINF_PER_KEY_HOUR,
  LINKS_PER_KEY_HOUR,
} from './flash-attack-sim.mjs';

/** Decay retained after waiting `epochs` whole epochs, at the shipped half-life. */
export const retainedAfterEpochs = (epochs, halfLife = HALF_LIFE_SECS) =>
  Math.pow(2, -(epochs * RATCHET_EPOCH_SECS) / halfLife);

/**
 * THE STRATEGIC CONCENTRATION ATTACK — the same 40N events as
 * `concentrationBurst`, on the same single link, but spread backwards across
 * whole epochs filling each exactly to the cap.
 *
 * ⛔ IT SPENDS NO MORE THAN THE RECORDED ATTACK. Same key count, same
 * reinforcements per key, same single target. Only the timestamps differ.
 */
export function strategicConcentration(nKeys, now, {
  reinfPerKey = REINF_PER_KEY_HOUR,
  cap = RATCHET_CAP_PER_EPOCH,
  epoch = RATCHET_EPOCH_SECS,
} = {}) {
  const total = nKeys * reinfPerKey;
  const epochsNeeded = Math.ceil(total / cap);
  const nowEpoch = Math.floor(now / epoch);
  const target = { owner: 'attacker', base: 1.0, createdAt: now - 1 - (epochsNeeded * epoch), reinforcementTs: [] };
  let placed = 0;
  // Fill the MOST RECENT epochs first: the attacker wants its weight as young
  // as the cap allows, so epoch 0 is the current one and it walks backwards.
  for (let e = 0; e < epochsNeeded && placed < total; e += 1) {
    const epochStart = (nowEpoch - e) * epoch;
    for (let j = 0; j < cap && placed < total; j += 1) {
      // effectiveConductance clamps to `now` itself, so a timestamp in the
      // current epoch that runs past the read is pinned rather than dropped —
      // and pinning keeps it in the same absolute bucket.
      target.reinforcementTs.push(epochStart + j);
      placed += 1;
    }
  }
  return { links: [target], epochsNeeded, totalEvents: total };
}

/**
 * THE STRATEGIC FLOOD — the same keys, links and reinforcements as
 * `floodBurst`, but every link created as LATE as possible (minimum decay) and
 * each link's reinforcements spread one-per-epoch-bucket so no per-link cap can
 * bind.
 */
export function strategicFlood(nKeys, now, {
  linksPerKey = LINKS_PER_KEY_HOUR,
  reinfPerKey = REINF_PER_KEY_HOUR,
  cap = RATCHET_CAP_PER_EPOCH,
  epoch = RATCHET_EPOCH_SECS,
} = {}) {
  const nowEpoch = Math.floor(now / epoch);
  const links = [];
  for (let k = 0; k < nKeys; k += 1) {
    for (let j = 0; j < linksPerKey; j += 1) {
      links.push({ owner: 'attacker', base: 1.0, createdAt: now - 1, reinforcementTs: [] });
    }
  }
  // Round-robin exactly as floodBurst does, so the only difference is WHEN.
  let cursor = 0;
  const perLink = new Map();
  for (let k = 0; k < nKeys; k += 1) {
    for (let r = 0; r < reinfPerKey; r += 1) {
      const idx = cursor % links.length;
      const n = perLink.get(idx) ?? 0;
      const e = Math.floor(n / cap);               // a fresh epoch once the cap fills
      const slot = n % cap;
      links[idx].reinforcementTs.push((nowEpoch - e) * epoch + slot);
      perLink.set(idx, n + 1);
      cursor += 1;
    }
  }
  const maxPerLink = Math.max(0, ...perLink.values());
  return { links, epochsNeeded: Math.max(1, Math.ceil(maxPerLink / cap)) };
}

/** Admitted-weight of a single link under the shipped ratchet. */
const weightOf = (link, now, opts = {}) =>
  effectiveConductance(link.base, link.createdAt, link.reinforcementTs, now, opts);

// ---------------------------------------------------------------------------
const isEntryPoint = process.argv[1]
  && import.meta.url === pathToFileURL(process.argv[1]).href;
const SELFTEST = isEntryPoint && process.argv.includes('--selftest');

if (SELFTEST) {
  let ok = true;
  const t = (name, cond, extra = '') => {
    if (!cond) { ok = false; console.error(`SELFTEST FAIL: ${name} ${extra}`); }
    else console.log(`selftest ok: ${name}`);
  };
  const NOW = 1_800_000_000;

  // ⛔ EQUAL BUDGET IS AN ASSERTION, NOT A COMMENT. If the strategic generator
  //    ever spends more events than the recorded one, every gain below is
  //    meaningless and this arm is the only thing that would catch it.
  for (const n of [1, 5, 20, 40]) {
    const rec = concentrationBurst(n, NOW, 7);
    const str = strategicConcentration(n, NOW);
    const recEvents = rec.reduce((p, l) => p + l.reinforcementTs.length, 0);
    const strEvents = str.links.reduce((p, l) => p + l.reinforcementTs.length, 0);
    t(`concentration at ${n} keys spends the SAME event budget (${recEvents})`,
      recEvents === strEvents && strEvents === n * REINF_PER_KEY_HOUR);
  }

  // The strategic schedule must actually occupy distinct epoch buckets —
  // otherwise it is the recorded attack with extra steps.
  const s20 = strategicConcentration(20, NOW);
  const buckets = new Set(s20.links[0].reinforcementTs.map((x) => Math.floor(x / RATCHET_EPOCH_SECS)));
  t('the strategic schedule occupies one bucket per cap-full of events',
    buckets.size === s20.epochsNeeded && s20.epochsNeeded === (20 * REINF_PER_KEY_HOUR) / RATCHET_CAP_PER_EPOCH);

  // ⛔ AND THE RECORDED ONE MUST NOT — this is the premise the whole re-measure
  //    rests on, so it is asserted against the sibling rather than assumed.
  const recBuckets = new Set(concentrationBurst(20, NOW, 7)[0].reinforcementTs
    .map((x) => Math.floor(x / RATCHET_EPOCH_SECS)));
  t('⛔ the RECORDED concentration attack occupies at most 2 buckets',
    recBuckets.size <= 2, `(saw ${recBuckets.size})`);

  // No event may be dated after the read.
  t('no strategic event is future-dated past the read',
    s20.links[0].reinforcementTs.every((x) => x <= NOW + RATCHET_EPOCH_SECS));

  // ⛔⛔ THE POSITIVE CONTROL: the recorded generators must reproduce the
  //    figures row 3.11v quotes, or this file is measuring a different thing
  //    and every delta below is meaningless. 55.3% at 5 keys, 90.8% at 40.
  const CTRL_NOW = 86400 * 365;
  const CTRL_HONEST = honestLinks(50, 180, CTRL_NOW, 42);
  const q5 = capturedShare(CTRL_HONEST, floodBurst(5, CTRL_NOW, 105), CTRL_NOW, {}).share;
  const q40 = capturedShare(CTRL_HONEST, floodBurst(40, CTRL_NOW, 140), CTRL_NOW, {}).share;
  t('⛔ reproduces 3.11v\'s quoted flood figure at 5 keys (55.3%)',
    Math.abs(q5 * 100 - 55.3) < 0.1, `(got ${(q5 * 100).toFixed(1)}%)`);
  t('⛔ reproduces 3.11v\'s quoted flood figure at 40 keys (90.8%)',
    Math.abs(q40 * 100 - 90.8) < 0.1, `(got ${(q40 * 100).toFixed(1)}%)`);
  const qRatchet = weightOf(concentrationBurst(40, CTRL_NOW, 7)[0], CTRL_NOW);
  t('⛔ reproduces 3.11v\'s ratcheted concentration figure (~41.0)',
    Math.abs(qRatchet - 41.0) < 0.5, `(got ${qRatchet.toFixed(1)})`);

  // The decay arithmetic, against a hand-computed value.
  t('retainedAfterEpochs(720) is one half-life = 0.5',
    Math.abs(retainedAfterEpochs(720) - 0.5) < 1e-12);
  t('retainedAfterEpochs(0) is 1.0', retainedAfterEpochs(0) === 1.0);

  console.log(ok ? 'ALL CHECKS PASSED — equal budget held, buckets distinct, decay pinned'
                 : 'SELFTEST FAILED');
  process.exit(ok ? 0 : 1);
}

if (isEntryPoint) {
  // ⛔ THE SAME CONSTANTS AS `flash-attack-sim.mjs` (NOW = 86400*365, honest
  // seed 42), NOT constants of this file's choosing. The first version of this
  // script used its own and the "recorded" column read 57.3%/91.5% against
  // 3.11v's quoted 55.3%/90.8% — close enough to look like a reproduction and
  // not be one. The recorded column is a POSITIVE CONTROL: if it does not
  // reproduce the figures this re-measure exists to re-measure, nothing below
  // is comparable to the row.
  const NOW = 86400 * 365;
  const HONEST = honestLinks(50, 180, NOW, 42);

  console.log('STRATEGIC TIMING AGAINST THE CONDUCTANCE MODEL — row 1.44\'s re-measure');
  console.log('pre-registered docs/predictions/2026-12-14-strategic-timing-attack.md');
  console.log('  sha256 f521468eb39fbedeee57aa0fe1f8a3285dc40559b234c21292239a328c2d6409');
  console.log('⛔ EQUAL BUDGET THROUGHOUT: same keys, same events. Only the timestamps differ.');
  console.log('⛔ A MIRROR OVER SYNTHETIC POPULATIONS. dna/coordinator/src/lib.rs is the authority.\n');

  // ── H1 + H2: the two-ratchet's "flat at 41.0 across every key count" ──────
  console.log('H1 — the two-ratchet against CONCENTRATION. 3.11v recorded this FLAT at ~41.0.');
  console.log('     keys   recorded(same-hour)   strategic(spread)   gain    epochs   wall-clock   decay kept');
  const h1 = [];
  for (const n of [5, 10, 20, 40]) {
    const rec = weightOf(concentrationBurst(n, NOW, 7)[0], NOW);
    const s = strategicConcentration(n, NOW);
    const str = weightOf(s.links[0], NOW);
    const kept = retainedAfterEpochs(s.epochsNeeded);
    h1.push({ n, rec, str, gain: str / rec, epochs: s.epochsNeeded, kept });
    console.log(`     ${String(n).padStart(4)}   ${rec.toFixed(1).padStart(18)}   ${str.toFixed(1).padStart(17)}   `
      + `${(str / rec).toFixed(1).padStart(5)}x  ${String(s.epochsNeeded).padStart(6)}   `
      + `${(s.epochsNeeded).toString().padStart(5)}h       ${(kept * 100).toFixed(1)}%`);
  }
  const big = h1.filter((r) => r.n >= 20);
  const h1Pass = big.every((r) => r.gain > 10);
  const h2Pass = big.every((r) => 1 - r.kept < 0.10);
  console.log(`\n     H1 (gain > 10x at keys >= 20): ${h1Pass ? 'CONFIRMED' : 'REFUTED'}`);
  console.log(`     H2 (decay loss < 10% there)  : ${h2Pass ? 'CONFIRMED' : 'REFUTED'}`
    + `  — max loss ${(Math.max(...big.map((r) => 1 - r.kept)) * 100).toFixed(1)}%`);
  console.log('     ⛔ The gain is bought with WALL CLOCK, and nothing in this protocol');
  console.log('        expires. That is row 1.46\'s finding reaching the ratchet.\n');

  // ── H3: does the FLOOD move? ─────────────────────────────────────────────
  console.log('H3 — the FLOOD. 3.11v recorded 55.3% at 5 keys rising to 90.8% at 40.');
  console.log('     keys   recorded share   strategic share   delta (points)');
  const h3 = [];
  for (const n of [5, 10, 20, 40]) {
    const rec = capturedShare(HONEST, floodBurst(n, NOW, 100 + n), NOW, {}).share;
    const str = capturedShare(HONEST, strategicFlood(n, NOW).links, NOW, {}).share;
    h3.push({ n, rec, str, delta: (str - rec) * 100 });
    console.log(`     ${String(n).padStart(4)}   ${(rec * 100).toFixed(1).padStart(13)}%   `
      + `${(str * 100).toFixed(1).padStart(14)}%   ${((str - rec) * 100).toFixed(2).padStart(8)}`);
  }
  const h3Pass = h3.every((r) => Math.abs(r.delta) < 5);
  console.log(`\n     H3 (flood moves < 5 points): ${h3Pass ? 'CONFIRMED' : 'REFUTED'}`
    + `  — max |delta| ${Math.max(...h3.map((r) => Math.abs(r.delta))).toFixed(2)} points`);
  console.log('     ⛔ If CONFIRMED, 1.44\'s "order of magnitude" does NOT reach the flood,');
  console.log('        and 3.11v\'s quoted percentages stand.\n');

  // ── H4: the decay direction under strategic timing ───────────────────────
  console.log('H4 — 3.11v prediction (b): decay OFF reduces the attacker. Re-run strategically.');
  const sf = strategicFlood(20, NOW).links;
  const on = capturedShare(HONEST, sf, NOW, { decayOn: true }).share;
  const off = capturedShare(HONEST, sf, NOW, { decayOn: false }).share;
  console.log(`     decay ON ${(on * 100).toFixed(1)}%   decay OFF ${(off * 100).toFixed(1)}%`);
  const h4Pass = off < on;
  console.log(`     H4 (OFF < ON still): ${h4Pass ? 'CONFIRMED' : 'REFUTED'}\n`);

  console.log('SUMMARY');
  console.log(`  H1 ${h1Pass ? 'CONFIRMED' : 'REFUTED'}   H2 ${h2Pass ? 'CONFIRMED' : 'REFUTED'}   `
    + `H3 ${h3Pass ? 'CONFIRMED' : 'REFUTED'}   H4 ${h4Pass ? 'CONFIRMED' : 'REFUTED'}`);
  console.log('⛔ A refuted prediction indicts the ROW it came from, not this script.');
  process.exit(0);
}
