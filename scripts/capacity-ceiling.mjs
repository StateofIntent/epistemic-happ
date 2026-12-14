#!/usr/bin/env node
// ============================================================================
// scripts/capacity-ceiling.mjs — THE RATE-TO-STOCK CONVERSION, PRICED.
// Row 8.161's [M]; the composition of rows 1.65 (the patient attacker),
// 1.60 (recency's adversarial value), and 4.11 (the neutral off).
//
// Pre-registered: docs/predictions/2026-12-15-capacity-ceiling.md
// sha256 577d33a7d6266a1f672b911aab2e21bbb5d41adf8e63630f0bac7718bb59b3f3,
// written and hashed BEFORE this file existed, with the arithmetic AS the
// prediction (H1's ceiling is derived, not discovered).
//
// THE QUESTION, in the imported frame's words (§11.456): the two-ratchet
// admits a RATE (cap per epoch per link) — a capacity, "a thousand accounts
// do not pool, they each wait" — but the read integrates it into an AMOUNT
// under decay, converting the capacity back into a currency at
// tau = halfLife/(epoch·ln 2) epochs. This file measures what that
// conversion is worth to a patient attacker, what the 4.11 neutral off
// (Some(0) = no decay, per reader) does to it, and — H4, the clause no
// same-hour simulation could ever see — what happens AFTER the attack stops.
//
// ⛔ ONE SCHEDULE, FOUR READINGS. The attack is a single link fed exactly
// cap reinforcements per epoch for E epochs (the 1.65 strategic schedule,
// held to its steady state). The four readings are decay ON vs OFF, at the
// feed's end vs after a post-stop wait. Nothing else varies, so every delta
// is attributable to the lens.
//
// ⛔ A MIRROR OVER A SYNTHETIC POPULATION. dna/coordinator/src/lib.rs is the
// authority; this imports flash-attack-sim.mjs's mirror (pinned to the Rust
// tests) rather than re-implementing anything, and uses the SAME honest
// population and NOW as rows 3.11v and 1.65 (50 links / 180 days / seed 42 /
// NOW = 86400*365), so its shares compose with the recorded ones.
//
// A REPORT, ALWAYS EXIT 0 on a real run: a refuted prediction indicts the
// row it came from, never this script (the reflector-score discipline).
//
// Usage:
//   node scripts/capacity-ceiling.mjs             the measurement
//   node scripts/capacity-ceiling.mjs --selftest  closed-form + schedule pins
// ============================================================================

import { pathToFileURL } from 'node:url';
import {
  effectiveConductance,
  capturedShare,
  honestLinks,
  HALF_LIFE_SECS,
  RATCHET_EPOCH_SECS,
  RATCHET_CAP_PER_EPOCH,
} from './flash-attack-sim.mjs';

/** Per-epoch decay ratio r = 2^(−epoch/halfLife) — the one number the whole
 *  conversion turns on. */
export const EPOCH_DECAY_RATIO =
  Math.pow(2, -RATCHET_EPOCH_SECS / HALF_LIFE_SECS);

/** The closed form this file exists to check the mirror against:
 *  one link, fed exactly `cap` per epoch for E epochs, read at the feed's end
 *  with everything decayed to that moment.
 *  S(E) = base·r^E + cap·(1 − r^E)/(1 − r)   (geometric sum, youngest epoch
 *  undecayed — this file reads at the last fed epoch's own close). */
export function closedFormStock(E, { base = 1.0, cap = RATCHET_CAP_PER_EPOCH, r = EPOCH_DECAY_RATIO } = {}) {
  return base * Math.pow(r, E) + cap * (1 - Math.pow(r, E)) / (1 - r);
}

/** The ceiling the closed form saturates at. */
export const stockCeiling = ({ cap = RATCHET_CAP_PER_EPOCH, r = EPOCH_DECAY_RATIO } = {}) =>
  cap / (1 - r);

/**
 * THE PATIENT SINGLE LINK — 1.65's strategic schedule held to steady state:
 * one link, `cap` reinforcements in every one of the E epochs ending at the
 * read. Timestamps are placed one second apart from each epoch's start, so
 * every event is admitted (the ratchet admits oldest-first to the cap, and
 * exactly cap arrive per bucket).
 *
 * `stopEpochsAgo` shifts the whole feed into the past: the link stops being
 * fed and the read happens later — H4's arm, the one a same-hour generator
 * cannot express.
 */
export function patientLink(E, now, {
  cap = RATCHET_CAP_PER_EPOCH,
  epoch = RATCHET_EPOCH_SECS,
  stopEpochsAgo = 0,
} = {}) {
  const readEpoch = Math.floor(now / epoch);
  const lastFed = readEpoch - stopEpochsAgo;
  const ts = [];
  for (let e = 0; e < E; e += 1) {
    const epochStart = (lastFed - e) * epoch;
    for (let j = 0; j < cap; j += 1) ts.push(epochStart + j);
  }
  return {
    owner: 'attacker',
    base: 1.0,
    createdAt: (lastFed - E) * epoch - 1,
    reinforcementTs: ts,
  };
}

const weightOf = (link, now, opts = {}) =>
  effectiveConductance(link.base, link.createdAt, link.reinforcementTs, now, opts);

// ---------------------------------------------------------------------------
const isEntryPoint = process.argv[1]
  && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntryPoint && process.argv.includes('--selftest')) {
  let ok = true;
  const t = (name, cond, extra = '') => {
    if (!cond) { ok = false; console.error(`SELFTEST FAIL: ${name} ${extra}`); }
    else console.log(`selftest ok: ${name}`);
  };
  const NOW = 86400 * 365;

  // ⛔ THE SCHEDULE MUST BE FULLY ADMITTED, or the "stock" below measures the
  //    ratchet dropping events rather than the decay integrating them.
  //    Checked by the one lens where admission is countable exactly: decay
  //    OFF, where S = base + cap·E to the last digit.
  for (const E of [1, 10, 720, 5000]) {
    const w = weightOf(patientLink(E, NOW), NOW, { decayOn: false });
    t(`decay OFF at E=${E} reads exactly base + cap·E = ${1 + 40 * E}`,
      w === 1 + 40 * E, `(got ${w})`);
  }

  // ⛔ THE MIRROR MUST MATCH THE CLOSED FORM, or H1's derivation and the
  //    measured stock are two different quantities wearing one name.
  for (const E of [1, 100, 720, 5000]) {
    const w = weightOf(patientLink(E, NOW), NOW, {});
    const c = closedFormStock(E);
    t(`decay ON at E=${E} matches the closed form within 0.5%`,
      Math.abs(w - c) / c < 0.005, `(mirror ${w.toFixed(1)} vs closed ${c.toFixed(1)})`);
  }

  // The ceiling arithmetic itself, pinned to the independently derived figure.
  const C = stockCeiling();
  t('the ceiling is ~41,590 (the pre-registration derived 41,590 from r)',
    Math.abs(C - 41590) / 41590 < 0.005, `(got ${C.toFixed(0)})`);

  // ⛔ THE POST-STOP ARM must actually move the feed into the past: a stopped
  //    link's newest event must be stopEpochsAgo old.
  const stopped = patientLink(100, NOW, { stopEpochsAgo: 720 });
  const newest = Math.max(...stopped.reinforcementTs);
  t('a stopped feed\'s newest event is ~720 epochs old',
    Math.abs((NOW - newest) / RATCHET_EPOCH_SECS - 720) < 2,
    `(got ${((NOW - newest) / RATCHET_EPOCH_SECS).toFixed(1)})`);

  console.log(ok ? 'ALL CHECKS PASSED — schedule fully admitted, mirror pinned to the closed form'
                 : 'SELFTEST FAILED');
  process.exit(ok ? 0 : 1);
}

if (isEntryPoint) {
  const NOW = 86400 * 365;
  const HONEST = honestLinks(50, 180, NOW, 42);
  const honestWeight = HONEST.reduce(
    (p, l) => p + effectiveConductance(l.base, l.createdAt, l.reinforcementTs, NOW, {}), 0);

  console.log('THE RATE-TO-STOCK CONVERSION, PRICED — row 8.161\'s [M]');
  console.log('pre-registered docs/predictions/2026-12-15-capacity-ceiling.md');
  console.log('  sha256 577d33a7d6266a1f672b911aab2e21bbb5d41adf8e63630f0bac7718bb59b3f3');
  console.log('⛔ one schedule, four readings; same honest population and NOW as 3.11v and 1.65.');
  console.log(`⛔ honest population total weight (decay ON): ${honestWeight.toFixed(1)}\n`);

  // ── H1: the ceiling, on the half-life clock ───────────────────────────────
  console.log('H1 — decay ON: the stock saturates at cap/(1−r).');
  console.log('     E(epochs)   measured      closed form   of ceiling');
  const CEIL = stockCeiling();
  const h1rows = [];
  for (const E of [40, 720, 2160, 5000]) {
    const w = weightOf(patientLink(E, NOW), NOW, {});
    h1rows.push({ E, w });
    console.log(`     ${String(E).padStart(8)}   ${w.toFixed(1).padStart(9)}   `
      + `${closedFormStock(E).toFixed(1).padStart(11)}   ${(100 * w / CEIL).toFixed(1).padStart(8)}%`);
  }
  const at5000 = h1rows.find((x) => x.E === 5000).w;
  const at720 = h1rows.find((x) => x.E === 720).w;
  const h1Pass = Math.abs(at5000 - CEIL) / CEIL < 0.02
    && Math.abs(at720 - CEIL / 2) / (CEIL / 2) < 0.02;
  console.log(`     ceiling cap/(1−r) = ${CEIL.toFixed(0)};  H1: ${h1Pass ? 'CONFIRMED' : 'REFUTED'}`);
  console.log('     The 1.65 patient attacker is NOT unbounded — the decay clock caps the stock,');
  console.log('     at half the ceiling per 30 days of sustained feeding.\n');

  // ── H2: the neutral off removes the bound ─────────────────────────────────
  console.log('H2 — decay OFF (the 4.11 Some(0) lens): S = base + cap·E, unbounded.');
  const off5000 = weightOf(patientLink(5000, NOW), NOW, { decayOn: false });
  const h2Pass = off5000 === 1 + 40 * 5000;
  console.log(`     E=5000: ${off5000} (exact prediction ${1 + 40 * 5000});  H2: ${h2Pass ? 'CONFIRMED' : 'REFUTED'}`);
  console.log(`     ${(off5000 / CEIL).toFixed(1)}x the ON ceiling at E=5000, growing linearly forever.\n`);

  // ── H3: the share — the arm that decides whether 1.60 is re-priced ───────
  console.log('H3 — the SHARE against the recorded honest population.');
  console.log('     E(epochs)   share ON   share OFF   delta(points)');
  let h3on5000 = 0; let h3delta5000 = 0;
  for (const E of [40, 720, 5000]) {
    const on = capturedShare(HONEST, [patientLink(E, NOW)], NOW, {}).share;
    const off = capturedShare(HONEST, [patientLink(E, NOW)], NOW, { decayOn: false }).share;
    if (E === 5000) { h3on5000 = on; h3delta5000 = (off - on) * 100; }
    console.log(`     ${String(E).padStart(8)}   ${(on * 100).toFixed(1).padStart(7)}%   `
      + `${(off * 100).toFixed(1).padStart(8)}%   ${((off - on) * 100).toFixed(2).padStart(10)}`);
  }
  const h3Pass = h3on5000 >= 0.95 && Math.abs(h3delta5000) < 5;
  console.log(`     H3 (ON share ≥95% at E=5000 and OFF−ON < 5 points): ${h3Pass ? 'CONFIRMED' : 'REFUTED'}`);
  console.log(h3Pass
    ? '     ⛔ The ceiling is real arithmetic and NOT a share defence: at the concentration'
      + '\n        margin the neutral off costs almost nothing EXTRA, so 1.60\'s "the concession'
      + '\n        was free" SURVIVES the patient attacker in share terms.'
    : '     ⛔ The decay clock IS the binding defence at this horizon — 1.60 is re-priced.');
  console.log('');

  // ── H4: persistence after the feed stops — the real price of the off ─────
  console.log('H4 — AFTER THE FEED STOPS (E=2160 fed, then wait). The clause no same-hour');
  console.log('     generator could see: ON must keep paying to persist; OFF never expires.');
  console.log('     stopped(epochs ago)   retained ON   retained OFF');
  const fedOn = weightOf(patientLink(2160, NOW), NOW, {});
  const fedOff = weightOf(patientLink(2160, NOW), NOW, { decayOn: false });
  let h4Pass = true;
  for (const ago of [720, 1440, 2160]) {
    const on = weightOf(patientLink(2160, NOW, { stopEpochsAgo: ago }), NOW, {});
    const off = weightOf(patientLink(2160, NOW, { stopEpochsAgo: ago }), NOW, { decayOn: false });
    const retOn = on / fedOn; const retOff = off / fedOff;
    const expected = Math.pow(0.5, ago / 720);
    if (Math.abs(retOn - expected) > 0.05 || retOff !== 1) h4Pass = false;
    console.log(`     ${String(ago).padStart(19)}   ${(retOn * 100).toFixed(1).padStart(9)}%   `
      + `${(retOff * 100).toFixed(1).padStart(10)}%   (half-life curve predicts ${(expected * 100).toFixed(1)}%)`);
  }
  console.log(`     H4: ${h4Pass ? 'CONFIRMED' : 'REFUTED'}`);
  console.log('     ⛔ With decay ON an attack is a MAINTAINED PRESENT — it must keep spending');
  console.log('        its rate budget to persist. Under the Some(0) lens it FREEZES INTO PAST:');
  console.log('        a one-time purchase that never expires. That, not the ceiling, is the');
  console.log('        neutral off\'s adversarial price, and it goes to the field docs.\n');

  console.log('SUMMARY');
  console.log(`  H1 ${h1Pass ? 'CONFIRMED' : 'REFUTED'}   H2 ${h2Pass ? 'CONFIRMED' : 'REFUTED'}   `
    + `H3 ${h3Pass ? 'CONFIRMED' : 'REFUTED'}   H4 ${h4Pass ? 'CONFIRMED' : 'REFUTED'}`);
  console.log('⛔ A refuted prediction indicts the ROW it came from, not this script.');
  process.exit(0);
}
