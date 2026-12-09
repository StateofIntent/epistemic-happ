#!/usr/bin/env node
// ============================================================================
// scripts/live-verify/read-lens.mjs — the browser lens, proven against a real
// conductor end to end (open-work 7.52: browser rungs (a) lens switching and
// (b) the divergence comparison).
//
// THE CHAIN THIS PROVES, each link against the real thing:
//   conductor → get_attestation_grants (the new edge-list extern, live)
//             → export-read-snapshot.mjs (the real exporter, run as the real
//               child process, writing to a scratch --out, never the public
//               snapshot)
//             → site/read/lens.js (the page's own code, computing a reader's
//               lens over the exported data)
//             → cross-pinned against get_conserved_share called live on the
//               same conductor with the same roots and candidates.
//
// WHY NO GRANT EDGES APPEAR HERE, AND WHAT THAT LIMITS. AttestationGrant
// validation requires >= 30 days of membrane tenure, so no sandbox can mint an
// edge (that is the protocol working; the one real grant lives on the
// inhabitant's membrane, hand-verified by attestation-grant.mjs). The lens
// over an EDGED graph is therefore pinned by scripts/check-lens-mirror.mjs
// (Rust property fixtures + closed-form solves), and what THIS harness proves
// is the live plumbing on the edgeless graph the public network actually has:
// root-set switching (same claims, different weights per reader), the honest
// zeros (no gated path, reported as such), and extern↔mirror agreement on
// real keys. ⛔ On this graph the shares (1, 0, ½) are α-independent, so the
// cross-pin here proves wiring and agreement, not α handling — the mirror
// gate's closed forms carry that.
// ---------------------------------------------------------------------------
// NEGATIVE EVIDENCE — watched failing 2026-12-09:
//   AS: V's key used in an unprefixed encoding while the exporter ships
//   standard holochain base64 ("uhCAk…") — the realistic defect for this
//   surface is exactly an encoding mismatch. It failed EARLIER than predicted:
//   §2's "the two authors are V and E in the exporter's encoding" went red
//   before any lens math ran, which is that check doing its job — the
//   encoding agreement is asserted where the encodings first meet, so a
//   mismatch cannot reach §3/§4 and pass there as silent zeros.
// ---------------------------------------------------------------------------
// Prereq: a sandbox conductor (scripts/sandbox.sh clean && start) and a built
// .happ — the discourse-readings shape. CI: conductor.yml symlinks
// federation/node_modules into scripts/publish so the exporter resolves.
// ============================================================================

import { AdminWebsocket, AppWebsocket, CellType, encodeHashToBase64 } from '@holochain/client';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lensReport } from '../../site/read/lens.js';

const ADMIN_URL = 'ws://localhost:8889';
const APP_URL = 'ws://localhost:8888';
const APP_ID = 'epistemic-resonance-happ';
const AGENT2_APP_ID = 'epistemic-resonance-happ-agent2';
const HAPP_PATH = new URL('../../epistemic-resonance-happ.happ', import.meta.url).pathname;
const DOMAIN = `Lens${Date.now()}`;
const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const log = (...a) => console.log(...a);
let failures = 0;
const check = (label, cond) => { log(`  ${cond ? 'PASS' : 'FAIL'}: ${label}`); if (!cond) failures += 1; };
const nowSecs = () => Math.floor(Date.now() / 1000);
const b64 = (u8) => encodeHashToBase64(Uint8Array.from(u8));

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
  const V = await connectApp(admin, APP_ID);
  const apps = await admin.listApps({});
  if (!apps.some((a) => a.installed_app_id === AGENT2_APP_ID)) {
    const pub2 = await admin.generateAgentPubKey();
    await admin.installApp({ source: { type: 'path', value: HAPP_PATH }, agent_key: pub2, installed_app_id: AGENT2_APP_ID });
    await admin.enableApp({ installed_app_id: AGENT2_APP_ID });
  }
  const E = await connectApp(admin, AGENT2_APP_ID);
  const vKey = b64(V.me);
  const eKey = b64(E.me);
  log(`author V = ${vKey.slice(0, 12)}…   author E = ${eKey.slice(0, 12)}…\n`);

  // --- Seed: a membrane and one claim by EACH author (two voices to weigh) ---
  const constitution = await V.call('publish_constitution', {
    agent: V.me, promises: [{ action: 'state the method', domain: DOMAIN, modality: null }],
    conditions: [], published_at: nowSecs(), expires_at: null,
  });
  const membraneAction = await V.call('create_membrane', {
    domain: DOMAIN, description: 'Seeded for read-lens verification.',
    required_promises: ['state the method'], validation_rules_hash: null,
    creator: V.me, created_at: nowSecs(), constitution,
  });
  await V.call('create_claim', {
    content: 'V\'s claim, for a lens to weigh.', domain: DOMAIN, confidence: 'Moderate',
    evidence_hashes: [], semantic_tags: [], author: V.me, timestamp: Date.now() * 1000, source_mew: null,
  });
  await E.call('create_claim', {
    content: 'E\'s claim, for the same lens to weigh differently.', domain: DOMAIN, confidence: 'Moderate',
    evidence_hashes: [], semantic_tags: [], author: E.me, timestamp: Date.now() * 1000, source_mew: null,
  });
  log(`    seeded: a membrane and two claims (authors V and E) in ${DOMAIN}\n`);

  // === 1. The edge-list extern answers live ================================
  log('--- 1. get_attestation_grants against the conductor ---');
  const edgesLive = await V.call('get_attestation_grants', membraneAction);
  check('the extern answers (an old cell could not)', Array.isArray(edgesLive));
  check('a fresh membrane has zero grant edges — tenure makes them unmintable here', edgesLive.length === 0);

  // === 2. The real exporter, end to end, to a scratch --out ================
  log('\n--- 2. export-read-snapshot.mjs exports authors and the vouch graph ---');
  const outPath = join(mkdtempSync(join(tmpdir(), 'read-lens-')), 'snapshot.json');
  const run = spawnSync('node', [
    join(REPO, 'scripts', 'publish', 'export-read-snapshot.mjs'),
    '--admin', '8889', '--app-id', APP_ID, '--domain', DOMAIN, '--out', outPath,
  ], { cwd: join(REPO, 'scripts', 'publish'), encoding: 'utf8', timeout: 120000 });
  if (run.status !== 0) {
    log(`  FAIL: exporter exited ${run.status}\n${run.stdout}\n${run.stderr}`);
    failures += 1;
  }
  const snap = JSON.parse(readFileSync(outPath, 'utf8'));
  check('the snapshot carries both claims', snap.claims.length === 2);
  check('every claim carries its author key', snap.claims.every((c) => typeof c.author === 'string'));
  check('the vouch graph status is READ (the edge list itself, not a proof of absence)',
    snap.lens?.grants?.status === 'read');
  check('the read edge list is empty, matching the extern', snap.lens.grants.edges.length === 0);
  check('vouches count 0 comes from the read list', snap.vouches.count === 0
    && /get_attestation_grants/.test(snap.vouches.proof));
  const authors = [...new Set(snap.claims.map((c) => c.author))];
  check('the two authors are V and E in the exporter\'s encoding',
    authors.length === 2 && authors.includes(vKey) && authors.includes(eKey));

  // === 3. LENS SWITCHING — the page's own code over the exported data ======
  log('\n--- 3. lens.js: same claims, different weights per reader\'s roots ---');
  const edges = snap.lens.grants.edges;
  const lensV = lensReport(edges, [vKey], authors);
  const lensE = lensReport(edges, [eKey], authors);
  const shareOf = (rep, k) => rep.shares.find((s) => s.agent === k);
  check('through V\'s lens: V carries the whole share (a root is the reader\'s own trust)',
    Math.abs(shareOf(lensV, vKey).share - 1) < 1e-9);
  check('through V\'s lens: E weighs 0 WITH the reason (no gated path from V\'s roots)',
    shareOf(lensV, eKey).share === 0 && !shareOf(lensV, eKey).hasGatedPath);
  check('through E\'s lens the weights SWITCH: E 1, V 0 — the same claims, reweighed',
    Math.abs(shareOf(lensE, eKey).share - 1) < 1e-9 && shareOf(lensE, vKey).share === 0);
  const lensBoth = lensReport(edges, [vKey, eKey], authors);
  check('rooting both splits the conserved share: ½ and ½, summing to 1',
    Math.abs(shareOf(lensBoth, vKey).share - 0.5) < 1e-9
    && Math.abs(shareOf(lensBoth, eKey).share - 0.5) < 1e-9);

  // === 4. THE CROSS-PIN — lens.js vs get_conserved_share, live =============
  log('\n--- 4. the extern and the browser mirror agree on the same real keys ---');
  for (const [name, roots, rootKeys] of [
    ['roots [V]', [V.me], [vKey]],
    ['roots [E]', [E.me], [eKey]],
    ['roots [V,E]', [V.me, E.me], [vKey, eKey]],
  ]) {
    const live = await V.call('get_conserved_share', {
      membrane: membraneAction, roots, candidates: [V.me, E.me], alpha: null,
    });
    const mirror = lensReport(edges, rootKeys, [vKey, eKey]);
    const agree = live.shares.every((s) => {
      const m = mirror.shares.find((x) => x.agent === b64(s.agent));
      return m && Math.abs(m.share - s.share) < 1e-9 && m.hasGatedPath === s.has_gated_path;
    });
    check(`${name}: every candidate's share and gated-path flag match the live extern`, agree);
  }

  // === 5. The divergence the comparison view renders =======================
  log('\n--- 5. the disagreement |w_A − w_B| the comparison view is built on ---');
  const dV = Math.abs(shareOf(lensV, vKey).share - shareOf(lensE, vKey).share);
  const dE = Math.abs(shareOf(lensV, eKey).share - shareOf(lensE, eKey).share);
  check('two maximally different lenses disagree fully on both authors (1 and 1)',
    Math.abs(dV - 1) < 1e-9 && Math.abs(dE - 1) < 1e-9);

  log('');
  if (failures) {
    log(`${failures} CHECK(S) FAILED.`);
    log('If §2 failed, the exporter is not shipping authors or the vouch graph; if §3/§4,');
    log('lens.js has drifted from the extern or the key encodings no longer match.');
    process.exit(1);
  }
  log('ALL CHECKS PASSED — the browser lens runs on real exported data: the edge extern');
  log('answers live, the exporter ships authors + the vouch graph, roots switch the');
  log('weights in the page\'s own code, and the mirror agrees with get_conserved_share.');
  process.exit(0);
}

main().catch((e) => {
  console.error('HARNESS ERROR:', e?.message ?? e);
  console.error('Is the sandbox up? scripts/sandbox.sh clean && scripts/sandbox.sh start');
  process.exit(1);
});
