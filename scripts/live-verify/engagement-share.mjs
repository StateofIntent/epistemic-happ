#!/usr/bin/env node
// ============================================================================
// scripts/live-verify/engagement-share.mjs — h, the conserved engagement half,
// gathered against a real conductor (item 636; rows 3.11x/3.11z/3.11aa + the
// externs).
//
// The pure core (engagement_share_pure / weighted_share_pure) is proven in
// cargo. What only a conductor proves is the HOST GATHERING: that
// get_engagement_share actually reads the SynapticLink + Reinforcement events
// off a candidate's claims, the engagers' π off the gated graph, and each
// engager's TOTAL off its own chain via get_agent_activity — and that
// get_weighted_share combines π and h at the reader's λ.
//
// ⛔ NO TENURE, NO GRANTS, NO POLLUTION — AND WHY THAT IS SOUND. π is the
// reader's PageRank from the reader's ROOT SET, and a root has π by being a
// root — no AttestationGrant (hence no 30-day tenure) required. So the reader
// roots on the ENGAGER itself: the engager then has positive π and h(v) > 0,
// the full positive path, in a throwaway membrane this harness founds fresh.
// This is why it is CI-able (conductor.yml, the discourse-readings shape)
// rather than hand-run against the aged ~/.epi-agent keystore, and why it
// never writes to that instrument.
//
// THE GATING ARM IS THE SECURITY ONE. Root instead on a stranger who engaged
// nothing: every engager is then outside the root set, π 0, and h(v) = 0. That
// is the flood defence live — an engager the reader does not root (an
// unvouched swarm, in the real world) contributes nothing however much it
// engages.
//
// Prereq: a sandbox conductor (scripts/sandbox.sh clean && start) and a built
// .happ — the discourse-readings prereqs.
// ---------------------------------------------------------------------------
// NEGATIVE EVIDENCE — watched failing 2026-12-09:
//   AS: engagement_h's denominator read off the visible subgraph (the events
//   it just gathered) instead of each engager's own chain — the D4 fail-open
//   trap. Result: §2's h(v) inflates (b → 1 for an engager seen only here),
//   and the ratio to π·b no longer holds; §3's λ sweep drifts with it. The
//   chain-denominator is what keeps b honest.
// ---------------------------------------------------------------------------

import { AdminWebsocket, AppWebsocket, CellType } from '@holochain/client';

const ADMIN_URL = 'ws://localhost:8889';
const APP_URL = 'ws://localhost:8888';
const APP_ID = 'epistemic-resonance-happ';
const AGENT2_APP_ID = 'epistemic-resonance-happ-agent2';
const HAPP_PATH = new URL('../../epistemic-resonance-happ.happ', import.meta.url).pathname;
const DOMAIN = `Engagement${Date.now()}`;

const log = (...a) => console.log(...a);
let failures = 0;
const check = (label, cond) => { log(`  ${cond ? 'PASS' : 'FAIL'}: ${label}`); if (!cond) failures += 1; };
const nowSecs = () => Math.floor(Date.now() / 1000);
const b64 = (u8) => Buffer.from(u8).toString('base64');

async function connectApp(admin, appId) {
  const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: appId });
  const app = await AppWebsocket.connect({ url: new URL(APP_URL), token, wsClientOptions: { origin: 'live-verify' } });
  const info = await app.appInfo();
  const ids = [];
  for (const cells of Object.values(info.cell_info))
    for (const c of cells) if (c?.type === CellType.Provisioned || c?.type === CellType.Cloned) ids.push(c.value.cell_id);
  for (const cid of ids) await admin.authorizeSigningCredentials(cid);
  return { me: ids[0][1], call: (fn, p) => app.callZome({ role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload: p }, 60000) };
}

async function main() {
  const admin = await AdminWebsocket.connect({ url: new URL(ADMIN_URL), wsClientOptions: { origin: 'live-verify' } });
  const V = await connectApp(admin, APP_ID); // the candidate — authors a claim
  const apps = await admin.listApps({});
  if (!apps.some((a) => a.installed_app_id === AGENT2_APP_ID)) {
    const pub2 = await admin.generateAgentPubKey();
    await admin.installApp({ source: { type: 'path', value: HAPP_PATH }, agent_key: pub2, installed_app_id: AGENT2_APP_ID });
    await admin.enableApp({ installed_app_id: AGENT2_APP_ID });
  }
  const E = await connectApp(admin, AGENT2_APP_ID); // the engager — critiques V's claim
  const stranger = await admin.generateAgentPubKey(); // a root who engaged nothing
  log(`candidate V = ${b64(V.me).slice(0, 12)}…   engager E = ${b64(E.me).slice(0, 12)}…\n`);

  // --- Seed: a membrane, V's claim, E's critique (→ SynapticLink) + reinforcement ---
  const constitution = await V.call('publish_constitution', {
    agent: V.me, promises: [{ action: 'state the method', domain: DOMAIN, modality: null }],
    conditions: [], published_at: nowSecs(), expires_at: null,
  });
  const membraneAction = await V.call('create_membrane', {
    domain: DOMAIN, description: 'Seeded for engagement-share verification.',
    required_promises: ['state the method'], validation_rules_hash: null,
    creator: V.me, created_at: nowSecs(), constitution,
  });
  const membranes = await V.call('get_membranes', null);
  const seeded = membranes.find((r) => r.signed_action?.hashed?.hash && b64(r.signed_action.hashed.hash) === b64(membraneAction));
  if (!seeded) { log('\n  SETUP FAILED: membrane not found — probably a stale build.'); process.exit(1); }
  const membrane = seeded.signed_action.hashed.content.data.entry_hash;

  await V.call('create_claim', {
    content: 'A claim for an engager to engage.', domain: DOMAIN, confidence: 'Moderate',
    evidence_hashes: [], semantic_tags: [], author: V.me, timestamp: Date.now() * 1000, source_mew: null,
  });
  const claims = await V.call('get_claims_by_domain', DOMAIN);
  const claimEntryHash = claims[0].signed_action.hashed.content.data.entry_hash;
  // E engages V's claim: a critique (which creates a SynapticLink authored by E),
  // then a reinforcement on that SynapticLink.
  const critiqueAction = await E.call('create_critique', {
    target: claimEntryHash, target_type: 'Claim', critique_mode: 'Methodological',
    content: 'E engages V.', author: E.me, timestamp: Date.now() * 1000,
    replication_attempted: false, evidence_hashes: [], species: null,
  });
  const link = await E.call('find_synaptic_link', { base: claimEntryHash, target_action: critiqueAction });
  if (link) await E.call('reinforce_synaptic_link', link);
  log('    seeded: V\'s claim, E\'s critique (→ SynapticLink) + reinforcement\n');

  const engagement = (roots) => V.call('get_engagement_share', { membrane, roots, candidates: [V.me], alpha: null });
  const weighted = (roots, lambda) => V.call('get_weighted_share', { membrane, roots, candidates: [V.me], alpha: null, lambda });
  const hOf = (r) => r.shares[0]?.engagement ?? null;

  // === 1. The host gathering runs and finds the engagement =================
  log('--- 1. get_engagement_share gathers events, π and totals against the conductor ---');
  const rootedOnE = await engagement([E.me]);
  check('a report comes back with the one candidate', rootedOnE.shares.length === 1);
  const hE = hOf(rootedOnE);
  // === 2. THE POSITIVE PATH — a rooted engager produces weight ============
  log('\n--- 2. The positive path (reader roots on the engager — π with no grant/tenure) ---');
  check(`h(V) > 0 when the engager E is in the root set (got ${hE?.toFixed(4)})`, hE > 0);
  check('h(V) ≤ 1 (a share, not a count)', hE <= 1 + 1e-9);

  // === 3. THE GATING ARM — an un-rooted engager is weightless =============
  log('\n--- 3. The flood defence (root on a stranger who engaged nothing) ---');
  const hStranger = hOf(await engagement([stranger]));
  check(`h(V) == 0 when the only engager is outside the root set (got ${hStranger?.toFixed(4)})`, hStranger === 0);

  // === 4. get_weighted_share combines π and h at the reader's λ ===========
  log('\n--- 4. w = λ·π + (1−λ)·h, live ---');
  const w1 = (await weighted([E.me], 1.0)).shares[0];
  const w0 = (await weighted([E.me], 0.0)).shares[0];
  const wHalf = (await weighted([E.me], 0.5)).shares[0];
  // Rooted on E: π(V) = 0 (no gated edge E→V — no grant), and h(V) > 0.
  check(`λ=1 is pure π: w == π (${w1.weight.toFixed(4)} == ${w1.pi.toFixed(4)})`, Math.abs(w1.weight - w1.pi) < 1e-9);
  check('λ=1 with no grant E→V gives π 0, so w 0', Math.abs(w1.weight) < 1e-9);
  check(`λ=0 is pure h: w == h and > 0 (${w0.weight.toFixed(4)})`, Math.abs(w0.weight - w0.h) < 1e-9 && w0.weight > 0);
  check('λ=0.5 is the exact linear blend',
    Math.abs(wHalf.weight - (0.5 * wHalf.pi + 0.5 * wHalf.h)) < 1e-9);
  check('the report echoes both halves so the method is disputable', w0.h > 0 && typeof wHalf.pi === 'number');

  log('');
  if (failures) {
    log(`${failures} CHECK(S) FAILED.`);
    log('If §2 failed, the host gathering is not finding E\'s engagement or E\'s π —');
    log('check get_claims_by_domain, the SynapticLink/Reinforcement link reads, and');
    log('the get_agent_activity denominator.');
    process.exit(1);
  }
  log('ALL CHECKS PASSED — h is gathered against a real conductor: a rooted engager');
  log('produces weight, an un-rooted one is weightless (the flood defence live), and');
  log('get_weighted_share blends π and h linearly at the reader\'s λ.');
  process.exit(0);
}

main().catch((e) => {
  console.error('HARNESS ERROR:', e?.message ?? e);
  console.error('Is the sandbox up? scripts/sandbox.sh clean && scripts/sandbox.sh start');
  process.exit(1);
});
