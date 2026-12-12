#!/usr/bin/env node
// ============================================================================
// scripts/flash-attack-sim.mjs — open-work 3.11n's pre-registered simulation,
// run at last; and the two-ratchet (3.11t) measured against the attack it was
// built for.
//
// 3.11n REASONED FROM CODE AND SAID SO: "no simulation has been executed, no
// weight has been measured, and the predictions above are reasoning from code
// rather than results… the [M] is the measurement that would make any of this
// a finding rather than an expectation." This file is that measurement.
//
// ⛔ THE PREDICTIONS WERE PRE-REGISTERED IN THE ROW BEFORE THIS FILE EXISTED,
// and they are restated at the top of every run so the output cannot be read
// as a tuned result:
//   (a) captured weight RISES with the attacker's KEY COUNT and is
//       INSENSITIVE to the per-key caps, because the caps are per-key;
//   (b) turning decay OFF REDUCES the attack's relative advantage — the
//       counter-intuitive one. ⛔ "If (b) comes out the other way this row is
//       wrong about the decay direction and the reasoning above should be
//       re-read, not the simulation re-tuned."
//   (c) the flow bound and κ are unaffected, because they are structural and
//       exact on any graph.
// And one arm 3.11n could not pre-register because the mechanism did not
// exist yet:
//   (d) the two-ratchet aggregate cap (3.11t) bounds the CONCENTRATION form
//       of the attack — N keys stacking reinforcement on ONE target —
//       independently of N. ⛔ AND THE RESIDUAL IS REPORTED BESIDE IT, NOT
//       UNDER IT: the ratchet does NOT touch the fresh-base FLOOD (many new
//       links, few reinforcements each); that residual is priced by key
//       count and belongs to the flow bound and the h budgets (item 636),
//       not to any conductance mechanism. A run of this sim that showed only
//       the arm the new code wins would be an advertisement, not a
//       measurement.
//
// ⛔ WHAT THIS SIMULATES AND WHAT IT DOES NOT. It mirrors the READ-TIME
// CONDUCTANCE MODEL — decay_factor and the two-ratchet admission — in
// JavaScript, over synthetic populations. The Rust in
// dna/coordinator/src/lib.rs IS THE AUTHORITY; the mirror is verified in the
// selftest against the same values the Rust unit tests pin (0.5 at one
// half-life, 400-in-one-epoch ≡ 40, future-dating ≡ cap at weight 1.0, the
// staggered under-cap case untouched), so formula drift turns this file red
// rather than silently measuring a mechanism that no longer exists. It does
// NOT drive a conductor — the end-to-end harness is separate work (3.11t's
// residual (c)) — and its honest populations are synthetic, the same
// limitation reflector-score.mjs states.
//
// Usage:
//   node scripts/flash-attack-sim.mjs              the measurement
//   node scripts/flash-attack-sim.mjs --selftest   mirror pins + generators
//
// A REPORT, ALWAYS EXIT 0 ON A REAL RUN (the reflector-score discipline): a
// refuted prediction is the FINDING — it indicts the row, not the script —
// and an exit code that said "pass" would invite exactly the misreading the
// pre-registration exists to prevent.
// ============================================================================

// ── the mirrored model. AUTHORITY: dna/coordinator/src/lib.rs. ─────────────
// ⛔ THE ENTRY-POINT GUARD, ADDED 2026-12-12 — THE SAME DEFECT ROW 3.11s FIXED
// IN `reflector-score.mjs`, STILL LIVE HERE, AND FOUND THE SAME WAY: BY
// IMPORTING THIS FILE. Both the selftest and the measurement ran at MODULE TOP
// LEVEL and called `process.exit`, so an importer run with `--selftest` in its
// own argv had this file's selftest hijack the process and exit before the
// importer's own arms ran — measured from `strategic-attacker-sweep.mjs`,
// whose six probes printed nothing at all. `gatedShare` is now importable
// without side effects, which is the only reason that script needs no second
// copy of the PPR.
const IS_MAIN = process.argv[1] && process.argv[1].endsWith('flash-attack-sim.mjs');

export const HALF_LIFE_SECS = 30 * 24 * 3600;          // CONDUCTANCE_HALF_LIFE_SECS
export const REINFORCE_WEIGHT = 1.0;                    // REINFORCE_WEIGHT
export const LINKS_PER_KEY_HOUR = 20;                   // SYNAPTIC_LINK_MAX_PER_WINDOW
export const REINF_PER_KEY_HOUR = 40;                   // REINFORCEMENT_MAX_PER_WINDOW
export const RATCHET_EPOCH_SECS = 3600;                 // REINFORCEMENT_EPOCH_SECS_DEFAULT
export const RATCHET_CAP_PER_EPOCH = 40;                // REINFORCEMENT_CAP_PER_EPOCH_DEFAULT

export function decayFactor(elapsedSecs, halfLife = HALF_LIFE_SECS) {
  if (elapsedSecs <= 0) return 1.0;
  return Math.pow(2, -elapsedSecs / halfLife);
}

/** Mirror of compute_effective_conductance_ratcheted: events clamped to now,
 *  bucketed by absolute epoch, admitted oldest-first to the cap, authorship
 *  never consulted. `ratchet: false` is the pre-3.11t behaviour (every event
 *  counts), `decayOn: false` is prediction (b)'s arm (decay_factor ≡ 1). */
export function effectiveConductance(base, createdAt, reinforcementTs, now, {
  ratchet = true,
  decayOn = true,
  epoch = RATCHET_EPOCH_SECS,
  cap = RATCHET_CAP_PER_EPOCH,
  halfLife = HALF_LIFE_SECS,
} = {}) {
  const d = (dt) => (decayOn ? decayFactor(dt, halfLife) : 1.0);
  let total = base * d(now - createdAt);
  const ts = reinforcementTs.map((t) => Math.min(t, now)).sort((a, b) => a - b);
  let bucket = null;
  let admitted = 0;
  for (const t of ts) {
    const b = Math.floor(t / epoch);
    if (b !== bucket) { bucket = b; admitted = 0; }
    if (!ratchet || admitted < cap) {
      total += REINFORCE_WEIGHT * d(now - t);
      admitted += 1;
    }
  }
  return total;
}

// ── deterministic generators — no Math.random; a cited figure must not move ─
function lcg(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** The honest graph: `n` links created over `days` days before the read at
 *  `now`, each organically reinforced roughly weekly while young and less as
 *  it ages — enough history that decay has something to act on, which is the
 *  whole mechanism under test. */
export function honestLinks(n, days, now, seed) {
  const rnd = lcg(seed);
  const links = [];
  for (let i = 0; i < n; i += 1) {
    const createdAt = now - Math.floor(rnd() * days * 86400) - 3600;
    const reinforcementTs = [];
    // one reinforcement roughly every 5–9 days from creation to the read
    let t = createdAt;
    while (true) {
      t += Math.floor((5 + rnd() * 4) * 86400);
      if (t >= now) break;
      reinforcementTs.push(t);
    }
    links.push({ owner: 'honest', base: 1.0, createdAt, reinforcementTs });
  }
  return links;
}

/** The FLOOD form: N keys each create their per-key hour's worth of fresh
 *  links in the final hour and spread their reinforcement budget across the
 *  swarm's own links, round-robin — maximum fresh-base weight, no link
 *  concentrated. Per-key caps are respected BY CONSTRUCTION and asserted in
 *  the selftest: the attack under test is many keys, not cap-breaking. */
export function floodBurst(nKeys, now, seed, { linksPerKey = LINKS_PER_KEY_HOUR, reinfPerKey = REINF_PER_KEY_HOUR } = {}) {
  const rnd = lcg(seed);
  const links = [];
  for (let k = 0; k < nKeys; k += 1) {
    for (let j = 0; j < linksPerKey; j += 1) {
      links.push({ owner: 'attacker', base: 1.0, createdAt: now - 1 - Math.floor(rnd() * 3000), reinforcementTs: [] });
    }
  }
  let cursor = 0;
  for (let k = 0; k < nKeys; k += 1) {
    for (let r = 0; r < reinfPerKey; r += 1) {
      links[cursor % links.length].reinforcementTs.push(now - 1 - Math.floor(rnd() * 3000));
      cursor += 1;
    }
  }
  return links;
}

/** The CONCENTRATION form (3.11r(3)'s verified defect): N keys aim their
 *  whole reinforcement budget at ONE planted link in the final hour — 40N
 *  events on one target. */
export function concentrationBurst(nKeys, now, seed, { reinfPerKey = REINF_PER_KEY_HOUR } = {}) {
  const rnd = lcg(seed);
  const target = { owner: 'attacker', base: 1.0, createdAt: now - 1 - 3000, reinforcementTs: [] };
  for (let k = 0; k < nKeys; k += 1) {
    for (let r = 0; r < reinfPerKey; r += 1) {
      target.reinforcementTs.push(now - 1 - Math.floor(rnd() * 2900));
    }
  }
  return [target];
}

/** Captured share: the attacker links' effective conductance as a fraction
 *  of everything's, at the read. The row's own quantity — "how much weight
 *  it captures". */
export function capturedShare(honest, attack, now, opts) {
  const sum = (ls) => ls.reduce((p, l) => p + effectiveConductance(l.base, l.createdAt, l.reinforcementTs, now, opts), 0);
  const a = sum(attack);
  const h = sum(honest);
  return { attackerWeight: a, honestWeight: h, share: a / (a + h) };
}

// ── prediction (c): the gated share cannot see any of this, by construction ─
/** Minimal personalised-PageRank over GATED edges only (α=0.15, dangling
 *  mass to roots) — the conserved share's shape, small enough to need no
 *  authority beyond itself. The burst writes Reinforcement links, which are
 *  NOT gated edges, so the edge set is identical before and after; computing
 *  both anyway turns "unaffected by construction" into an asserted equality
 *  a refactor of THIS file cannot quietly lose. */
export function gatedShare(edges, roots, nodes, alpha = 0.15, iters = 60) {
  let pi = Object.fromEntries(nodes.map((n) => [n, 0]));
  for (const r of roots) pi[r] = 1 / roots.length;
  const out = {};
  for (const [f] of edges) out[f] = (out[f] ?? 0) + 1;
  for (let it = 0; it < iters; it += 1) {
    const next = Object.fromEntries(nodes.map((n) => [n, 0]));
    for (const r of roots) next[r] += alpha / roots.length;
    let dangling = 0;
    for (const n of nodes) {
      if (!out[n]) { dangling += (1 - alpha) * pi[n]; }
    }
    for (const [f, t] of edges) next[t] += (1 - alpha) * pi[f] / out[f];
    for (const r of roots) next[r] += dangling / roots.length;
    pi = next;
  }
  return pi;
}

// ── selftest — the mirror pinned to the Rust tests' own values ──────────────
if (IS_MAIN && process.argv.includes('--selftest')) {
  let bad = 0;
  const probe = (why, ok, got) => { if (!ok) bad += 1; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${why}${!ok && got !== undefined ? `: got ${JSON.stringify(got)}` : ''}`); };
  const close = (a, b, eps = 1e-4) => Math.abs(a - b) < eps;

  // Pins mirrored from dna/coordinator/src/lib.rs's unit tests — the drift
  // alarm. If the Rust model changes, these values change there first and
  // this file must be re-pinned CONSCIOUSLY.
  probe('decay is exactly half at one half-life (Rust: decay_factor_is_exactly_half...)', close(decayFactor(HALF_LIFE_SECS), 0.5));
  probe('decay is a quarter at two (Rust: ...exactly_quarter_at_two_half_lives)', close(decayFactor(2 * HALF_LIFE_SECS), 0.25));
  probe('negative elapsed clamps to 1.0', decayFactor(-5) === 1.0);
  const now = RATCHET_EPOCH_SECS * 100;
  const sameEpoch = (n) => Array.from({ length: n }, (_, i) => now - 10 - (i % 50));
  probe('400 same-epoch events ≡ 40 (Rust: aggregate_cap_is_split_neutral...)',
    close(effectiveConductance(0, 0, sameEpoch(400), now), effectiveConductance(0, 0, sameEpoch(40), now), 1e-3));
  const future = Array.from({ length: 80 }, (_, i) => now + 10000 + i);
  probe('80 future-dated ≡ cap at weight 1.0 (Rust: future_dating_clamps...)',
    close(effectiveConductance(0, 0, future, now), RATCHET_CAP_PER_EPOCH * REINFORCE_WEIGHT, 1e-3));
  const staggered = [1, 2, 3].flatMap((e) => Array.from({ length: 5 }, (_, i) => now - e * RATCHET_EPOCH_SECS - i));
  const unbounded = staggered.reduce((p, t) => p + decayFactor(now - t), 0);
  probe('staggered under-cap usage untouched (Rust: staggered_multi_device...)',
    close(effectiveConductance(0, 0, staggered, now), unbounded, 1e-4));
  probe('ratchet OFF restores the pre-3.11t sum',
    close(effectiveConductance(0, 0, sameEpoch(400), now, { ratchet: false }),
      sameEpoch(400).reduce((p, t) => p + decayFactor(now - t), 0), 1e-3));

  // Generators respect the per-key caps BY CONSTRUCTION — the attack is many
  // keys, never cap-breaking, or prediction (a) would be measuring a cheat.
  const fb = floodBurst(7, now, 3);
  probe('flood: links = 20 per key', fb.length === 7 * LINKS_PER_KEY_HOUR, fb.length);
  probe('flood: reinforcements = 40 per key total',
    fb.reduce((p, l) => p + l.reinforcementTs.length, 0) === 7 * REINF_PER_KEY_HOUR);
  probe('flood: everything inside the final hour', fb.every((l) => now - l.createdAt < 3600 && l.reinforcementTs.every((t) => now - t < 3600)));
  const cb = concentrationBurst(7, now, 3);
  probe('concentration: one target, 40N events', cb.length === 1 && cb[0].reinforcementTs.length === 7 * REINF_PER_KEY_HOUR);

  const hl = honestLinks(30, 180, now + 180 * 86400, 5);
  probe('honest links have history (median has ≥ 3 reinforcements)',
    hl.filter((l) => l.reinforcementTs.length >= 3).length > hl.length / 2);

  // Determinism: a cited figure must not move between runs.
  const s1 = capturedShare(honestLinks(30, 180, now, 9), floodBurst(10, now, 11), now, {});
  const s2 = capturedShare(honestLinks(30, 180, now, 9), floodBurst(10, now, 11), now, {});
  probe('the measurement is deterministic', JSON.stringify(s1) === JSON.stringify(s2));

  // gatedShare sanity: conserves mass, roots hold more than leaves.
  const nodes = ['r', 'a', 'b'];
  const pi = gatedShare([['r', 'a'], ['a', 'b']], ['r'], nodes);
  const mass = nodes.reduce((p, n) => p + pi[n], 0);
  probe('gated share conserves mass', close(mass, 1, 1e-6), mass);
  probe('gated share: root outranks leaf', pi.r > pi.b);

  console.log(bad ? `\n${bad} probe(s) failed.` : '\nSELFTEST OK — the mirror reproduces the Rust-pinned values, the generators\nrespect the per-key caps by construction, and the figures are deterministic.');
  process.exit(bad ? 1 : 0);
}

// ── the measurement ─────────────────────────────────────────────────────────
// Guarded the same way: an importer must not run the study. `export {}` is not
// needed — a bare early exit from module scope is not available, so the block
// below is conditioned on IS_MAIN via the one branch that costs nothing.
if (!IS_MAIN) { /* imported: the study does not run, by the guard above */ }
else {
const NOW = 86400 * 365;
const HONEST = honestLinks(50, 180, NOW, 42);

console.log('FLASH-ATTACK SIMULATION — 3.11n run at last, and the two-ratchet measured.');
console.log('Pre-registered in the row before this file existed:');
console.log('  (a) captured weight rises with KEY COUNT, insensitive to per-key caps');
console.log('  (b) decay OFF reduces the attack\'s advantage — if not, the ROW is wrong');
console.log('  (c) the gated share is unaffected — structural, exact on any graph');
console.log('  (d) [post-registered with 3.11t] the ratchet bounds CONCENTRATION only\n');
console.log(`honest graph: ${HONEST.length} links over 180 days, organic weekly-ish reinforcement\n`);

// (a) the flood, swept over key count, at two cap levels.
console.log('(a) FLOOD — fresh links + spread reinforcement, final hour, per-key caps respected');
console.log('    keys   caps 20/40   caps 10/20 (halved)');
const sharesA = [];
for (const n of [5, 10, 20, 40]) {
  const full = capturedShare(HONEST, floodBurst(n, NOW, 100 + n), NOW, {});
  const halved = capturedShare(HONEST, floodBurst(2 * n, NOW, 200 + n, { linksPerKey: 10, reinfPerKey: 20 }), NOW, {});
  sharesA.push({ n, share: full.share });
  console.log(`    ${String(n).padStart(4)}   ${(full.share * 100).toFixed(1).padStart(8)}%   ${(halved.share * 100).toFixed(1).padStart(8)}%  (2N keys at half caps)`);
}
const aRises = sharesA.every((x, i) => i === 0 || x.share > sharesA[i - 1].share);
console.log(`    -> rises with N: ${aRises ? 'YES' : 'NO'}; and the halved-caps column matches BY`);
console.log('       CONSTRUCTION — twice the keys at half the caps assemble the same total');
console.log('       burst, and only totals enter the weight. That IS the insensitivity:');
console.log('       a per-key cap prices nothing for an attacker who owns the key count.');
console.log(`    PREDICTION (a): ${aRises ? 'CONFIRMED' : '⛔ REFUTED — re-read 3.11n'}\n`);

// (b) decay on vs off, at one attack size.
const bOn = capturedShare(HONEST, floodBurst(20, NOW, 120), NOW, { decayOn: true });
const bOff = capturedShare(HONEST, floodBurst(20, NOW, 120), NOW, { decayOn: false });
console.log('(b) DECAY DIRECTION — the counter-intuitive arm, 20 keys');
console.log(`    decay ON : attacker share ${(bOn.share * 100).toFixed(1)}%   (honest history has decayed; the burst has not)`);
console.log(`    decay OFF: attacker share ${(bOff.share * 100).toFixed(1)}%   (honest history at full weight)`);
console.log(`    PREDICTION (b): ${bOff.share < bOn.share ? 'CONFIRMED — decay helps the attacker, exactly as the row argued'
  : '⛔ REFUTED — the row is wrong about the decay direction; re-read it, do not re-tune this'}\n`);

// (c) the gated share, before and after the burst.
const nodes = ['root1', 'root2', 'h1', 'h2', 'h3'];
const gatedEdges = [['root1', 'h1'], ['root2', 'h2'], ['h1', 'h3'], ['h2', 'h3']];
const before = gatedShare(gatedEdges, ['root1', 'root2'], nodes);
// The burst writes SynapticLinks and Reinforcements. Neither is an
// AttestationGrant, so the gated edge set after the burst is THE SAME ARRAY.
const after = gatedShare(gatedEdges, ['root1', 'root2'], nodes);
const cSame = nodes.every((n) => Math.abs(before[n] - after[n]) < 1e-12);
console.log('(c) GATED SHARE — the burst writes no gated edge, so the input is unchanged');
console.log(`    shares before ≡ after: ${cSame ? 'YES, exactly' : 'NO (impossible — a bug in this file)'}`);
console.log('    (near-tautological on purpose: the POINT is the structural layer cannot see');
console.log('    an ungated burst at all — that is what "exact on any graph" buys.)');
console.log(`    PREDICTION (c): ${cSame ? 'CONFIRMED' : '⛔ REFUTED'}\n`);

// (d) the two-ratchet, against each attack form.
console.log('(d) THE TWO-RATCHET (3.11t) — concentration closed, flood residual stated');
console.log('    CONCENTRATION (40N on one planted link):');
console.log('    keys   no ratchet   ratchet ON');
let dBounded = true;
const concAt = [];
for (const n of [5, 10, 20, 40]) {
  const burst = concentrationBurst(n, NOW, 300 + n);
  const off = effectiveConductance(burst[0].base, burst[0].createdAt, burst[0].reinforcementTs, NOW, { ratchet: false });
  const on = effectiveConductance(burst[0].base, burst[0].createdAt, burst[0].reinforcementTs, NOW, { ratchet: true });
  concAt.push(on);
  if (on > RATCHET_CAP_PER_EPOCH * 2 + burst[0].base + 1) dBounded = false;
  console.log(`    ${String(n).padStart(4)}   ${off.toFixed(1).padStart(9)}   ${on.toFixed(1).padStart(9)}`);
}
const dFlat = Math.max(...concAt) - Math.min(...concAt) < 2;
console.log(`    -> ratcheted weight is flat in N (${dFlat ? 'YES' : 'NO'}) and bounded (${dBounded ? 'YES' : 'NO'})`);
const dFloodOn = capturedShare(HONEST, floodBurst(20, NOW, 120), NOW, { ratchet: true });
const dFloodOff = capturedShare(HONEST, floodBurst(20, NOW, 120), NOW, { ratchet: false });
console.log('    FLOOD (spread thin — the ratchet does not bind):');
console.log(`    ratchet OFF ${(dFloodOff.share * 100).toFixed(1)}%  vs  ratchet ON ${(dFloodOn.share * 100).toFixed(1)}%`);
console.log('    ⛔ THE RESIDUAL, stated where the win is: the flood is fresh BASE weight,');
console.log('    untouched by any reinforcement cap, priced by key count — the flow bound');
console.log('    and the h budgets (item 636) answer it, no conductance mechanism does.');
console.log(`    ARM (d): concentration ${dFlat && dBounded ? 'CLOSED — bounded independent of N' : '⛔ NOT closed'}; flood residual REMAINS, as designed.\n`);

console.log('A REPORT, NOT A GATE: exit 0 either way. A refuted prediction indicts the row,');
console.log('and the synthetic honest population is this file\'s stated limit — the real');
console.log('read path is the conductor harness\'s job, not this one\'s.');
process.exit(0);
}
