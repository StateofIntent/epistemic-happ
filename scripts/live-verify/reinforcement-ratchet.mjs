#!/usr/bin/env node
// ============================================================================
// scripts/live-verify/reinforcement-ratchet.mjs — the reader-promised
// two-ratchet, driven through a REAL conductor end to end.
//
// 3.11t's residual (c), closed: until this harness, the evidence that a
// reader's promised `reinforcement_cap_per_epoch` actually reaches the
// filter was the pure cargo tests and the `describe_method` string — and an
// exit code is not a measurement. This drives the whole path against a live
// conductor: serde over the wire (including the OLD payload shape, which is
// the `#[serde(default)]` compat claim made live), the policy plumbing
// through `get_discourse_health`, and the ratcheted core against links and
// reinforcements the conductor actually validated and stored.
//
// ⛔ ONE AGENT IS ENOUGH, AND WHY THAT IS NOT A GAP: the N-key split-
// neutrality of the cap is proven where it is provable — the pure tests
// (authorship never enters the computation) and the flash-attack sim's
// measured arm (d). What only a conductor can prove is the PLUMBING: that a
// promise made in a payload reaches the pure core through the real wire,
// against real entries. One agent reinforcing one link five times exercises
// every line of that path; a second agent would add validation theatre, not
// evidence.
//
// THE THRESHOLD IS MEASURED, NOT ASSUMED: the critique SynapticLink's base
// conductance is read off `get_effective_conductance` BEFORE any
// reinforcement, and the filter thresholds are placed relative to it — so
// this harness does not care what initial conductance `create_critique`
// chooses, and cannot rot if that choice moves.
//
// Prereqs: a sandbox conductor (scripts/sandbox.sh clean && start) and a
// built .happ — the same prereqs discourse-readings.mjs states.
// ---------------------------------------------------------------------------
// NEGATIVE EVIDENCE — this harness has been watched failing, 2026-12-09:
//
//   AR: `get_discourse_health`'s policy consumption reverted to the
//   protocol-default epoch/cap (the exact pre-3.11t wiring), rebuilt,
//   fresh sandbox. Result: EXACTLY the three checks that depend on the
//   promise REACHING the filter went red — §4's cap-2, §5's
//   cap-0-above-base, §6's epoch-0-with-cap-2 — while §§1–3 stayed green
//   (they measure the default path, which the injection preserves), AND
//   §4's cap-40 and §5's cap-0-below-base stayed green too, correctly:
//   those two cannot distinguish the promise from the default (40 IS the
//   default; a below-base threshold counts either way), so they pin the
//   VALUE-matters direction only when paired with their red twins. No
//   cascade: 3 red, 5 green, each for its own stated reason. That is the
//   defect this file exists to catch — a lens field that type-checks,
//   serializes, and never arrives.
// ---------------------------------------------------------------------------

import { AdminWebsocket, AppWebsocket, CellType } from '@holochain/client';

const ADMIN_URL = 'ws://localhost:8889';
const APP_URL = 'ws://localhost:8888';
const APP_ID = 'epistemic-resonance-happ';
const DOMAIN = `Ratchet${Date.now()}`;

const log = (...a) => console.log(...a);
let failures = 0;
const check = (label, cond) => {
  if (cond) log(`  PASS: ${label}`);
  else { log(`  FAIL: ${label}`); failures++; }
};
const nowSecs = () => Math.floor(Date.now() / 1000);
const b64 = (u8) => Buffer.from(u8).toString('base64');

async function connectApp(admin, appId) {
  const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: appId });
  const app = await AppWebsocket.connect({ url: new URL(APP_URL), token, wsClientOptions: { origin: 'live-verify' } });
  const info = await app.appInfo();
  const cellIds = [];
  for (const roleCells of Object.values(info.cell_info)) {
    for (const cell of roleCells) {
      if (cell?.type === CellType.Provisioned || cell?.type === CellType.Cloned) cellIds.push(cell.value.cell_id);
    }
  }
  for (const cellId of cellIds) await admin.authorizeSigningCredentials(cellId);
  const call = (fn, payload) =>
    app.callZome({ role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload });
  return { me: cellIds[0][1], call };
}

async function main() {
  const admin = await AdminWebsocket.connect({ url: new URL(ADMIN_URL), wsClientOptions: { origin: 'live-verify' } });
  const a1 = await connectApp(admin, APP_ID);
  log(`agent = ${b64(a1.me).slice(0, 12)}…\n`);

  // --- Seed: membrane, claim, critique (which creates the SynapticLink) --
  log(`Seeding membrane ${DOMAIN} ...`);
  const constitution = await a1.call('publish_constitution', {
    agent: a1.me,
    promises: [{ action: 'state the method', domain: DOMAIN, modality: null }],
    conditions: [], published_at: nowSecs(), expires_at: null,
  });
  const membraneAction = await a1.call('create_membrane', {
    domain: DOMAIN,
    description: 'Seeded for the reinforcement-ratchet verification.',
    required_promises: ['state the method'],
    validation_rules_hash: null, creator: a1.me, created_at: nowSecs(),
    constitution,
  });
  const membranes = await a1.call('get_membranes', null);
  const seeded = membranes.find((r) => r.signed_action?.hashed?.hash
    && b64(r.signed_action.hashed.hash) === b64(membraneAction));
  if (!seeded) {
    log('\n  SETUP FAILED: the membrane just created is not in get_membranes.');
    process.exit(1);
  }
  const membrane = seeded.signed_action.hashed.content.data.entry_hash;
  await a1.call('create_claim', {
    content: 'A claim for the ratchet harness to hang a critique on.',
    domain: DOMAIN, confidence: 'Moderate', evidence_hashes: [],
    semantic_tags: [], author: a1.me, timestamp: Date.now() * 1000,
    source_mew: null,
  });
  const claims = await a1.call('get_claims_by_domain', DOMAIN);
  const claimEntryHash = claims[0].signed_action.hashed.content.data.entry_hash;
  const critiqueAction = await a1.call('create_critique', {
    target: claimEntryHash, target_type: 'Claim', critique_mode: 'Methodological',
    content: 'A critique whose weight the reader will ratchet.',
    author: a1.me, timestamp: Date.now() * 1000,
    replication_attempted: false, evidence_hashes: [], species: null,
  });
  const linkAction = await a1.call('find_synaptic_link', {
    base: claimEntryHash, target_action: critiqueAction,
  });
  if (!linkAction) {
    log('\n  SETUP FAILED: create_critique did not leave a findable SynapticLink.');
    log('  Probably a STALE BUILD — rebuild with scripts/pack-webhapp.sh and clean the sandbox.');
    process.exit(1);
  }
  log('    seeded 1 claim + 1 critique, SynapticLink found\n');

  // === 1. The base, measured before anything is promised =================
  log('--- 1. The base conductance, measured rather than assumed ---');
  const base = await a1.call('get_effective_conductance', linkAction);
  check(`the fresh link reads a finite positive base (got ${base.toFixed(3)})`,
    Number.isFinite(base) && base > 0);

  // === 2. Five real reinforcements, default lens admits all five =========
  log('\n--- 2. Five conductor-validated reinforcements, default ratchet (cap 40) ---');
  for (let i = 0; i < 5; i += 1) await a1.call('reinforce_synaptic_link', linkAction);
  const after = await a1.call('get_effective_conductance', linkAction);
  check(`effective rose by ~5 under the default cap (got ${after.toFixed(3)} vs base ${base.toFixed(3)})`,
    Math.abs(after - (base + 5)) < 0.05);

  // Thresholds placed relative to MEASURED values: between what cap=2 admits
  // (base+2) and what the default admits (base+5).
  const betweenTwoAndFive = base + 3.5;

  const health = (conductance_policy) =>
    a1.call('get_discourse_health', { membrane, conductance_policy, attestation_policy: null });

  // === 3. The OLD payload shape still works — serde(default) made live ===
  log('\n--- 3. A pre-3.11t payload shape, over the real wire ---');
  const oldShape = await health({ min_effective_conductance: betweenTwoAndFive, half_life_secs: null });
  check('a policy WITHOUT the ratchet fields deserializes and counts the critique (default cap admits 5)',
    oldShape.total_critiques === 1);

  // === 4. The promised ratchet reaches the filter ========================
  log('\n--- 4. The reader-promised cap, end to end ---');
  const capped = await health({
    min_effective_conductance: betweenTwoAndFive, half_life_secs: null,
    reinforcement_epoch_secs: null, reinforcement_cap_per_epoch: 2,
  });
  check('cap 2: only two reinforcements bear weight, the critique drops below the same threshold',
    capped.total_critiques === 0);
  const cappedWide = await health({
    min_effective_conductance: betweenTwoAndFive, half_life_secs: null,
    reinforcement_epoch_secs: null, reinforcement_cap_per_epoch: 40,
  });
  check('cap 40 explicit: same threshold, critique counted again — the VALUE matters, not the field\'s presence',
    cappedWide.total_critiques === 1);

  // === 5. cap 0 — "the decayed base is my whole lens" ====================
  log('\n--- 5. The cap-0 promise ---');
  const zeroAboveBase = await health({
    min_effective_conductance: base + 0.5, half_life_secs: null,
    reinforcement_epoch_secs: null, reinforcement_cap_per_epoch: 0,
  });
  check('cap 0, threshold above base: excluded — no reinforcement bears weight',
    zeroAboveBase.total_critiques === 0);
  const zeroBelowBase = await health({
    min_effective_conductance: Math.max(base - 0.5, 0.01), half_life_secs: null,
    reinforcement_epoch_secs: null, reinforcement_cap_per_epoch: 0,
  });
  check('cap 0, threshold below base: counted — the base itself still stands',
    zeroBelowBase.total_critiques === 1);

  // === 6. epoch 0 clamps to the default, like a zero half-life ===========
  log('\n--- 6. The epoch-0 clamp ---');
  const zeroEpoch = await health({
    min_effective_conductance: betweenTwoAndFive, half_life_secs: null,
    reinforcement_epoch_secs: 0, reinforcement_cap_per_epoch: 2,
  });
  check('epoch 0 with cap 2 behaves as default-epoch cap 2 (still excluded, no crash)',
    zeroEpoch.total_critiques === 0);

  log('');
  if (failures) {
    log(`${failures} CHECK(S) FAILED.`);
    process.exit(1);
  }
  log('ALL CHECKS PASSED — the promised ratchet reaches the real filter over the');
  log('real wire; old payload shapes keep working; cap 0 and epoch 0 mean what');
  log('their doc comments promise, against a conductor rather than a unit test.');
  process.exit(0);
}

main().catch((e) => {
  console.error('HARNESS ERROR:', e?.message ?? e);
  console.error('Is the sandbox up? scripts/sandbox.sh clean && scripts/sandbox.sh start');
  process.exit(1);
});
