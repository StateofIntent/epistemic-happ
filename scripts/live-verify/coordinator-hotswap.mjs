#!/usr/bin/env node
// ============================================================================
// scripts/live-verify/coordinator-hotswap.mjs — prove that a coordinator zome
// swaps on a RUNNING cell without changing the DNA hash, in both directions.
//
// WHY THIS EXISTS. A session reported that adding the coordinator-only extern
// `get_attestation_grants` to the pilot node would "change the DNA hash, which
// is a different network", and therefore required migrating the corpus. That
// was FALSE, and three places in this repository already said so:
//
//   SECURITY.md:61  "Coordinator zomes are not part of the DNA hash and are
//                    hot-swappable (SPEC.md §11.1). So the integrity zome is
//                    the only trust boundary."
//   dna/dna.yaml    "A coordinator-zome change is not a protocol change and
//                    must not bump either."
//   the extern's own commit: "coordinator-only (NO FORK)".
//
// ⛔ So the claim is now MEASURED rather than argued, because a sentence in a
// document is what was available last time and was not enough. This harness
// swaps a real coordinator into a real running cell and reads the cell id back.
//
// WHAT IT PROVES, and the rollback direction is the one that matters:
//   1. The cell's DNA hash is IDENTICAL before and after a coordinator swap.
//   2. Swapping an OLD coordinator in REMOVES an extern — the live pilot's
//      exact condition ("a zome function that doesn't exist").
//   3. Swapping the NEW one back RESTORES it. **That is the rollback, proven,
//      not assumed** — and the absence of a proven rollback was the real
//      reason the pilot swap was held, rather than anything about the hash.
//   4. The agent key and the cell's chain are untouched: a claim written
//      before the swap is still readable after it.
//
// ⛔ IT NEVER TOUCHES THE PILOT NODE. It runs against the sandbox conductor on
// 8889 and nothing else; the durable service is not a test subject.
//
// Usage:
//   scripts/sandbox.sh clean && scripts/sandbox.sh start
//   node scripts/live-verify/coordinator-hotswap.mjs --old <path-to-old.wasm>
//
// `--old` is a coordinator wasm built from an earlier commit — for the pilot's
// case, 6067852 (the last coordinator change before the 2026-11-09 launch),
// whose surface matches what the running conductor reports.
// ============================================================================

import { AdminWebsocket, AppWebsocket, CellType, encodeHashToBase64 } from '@holochain/client';
import { readFileSync } from 'node:fs';

const ADMIN_URL = 'ws://localhost:8889';
const APP_URL = 'ws://localhost:8888';
const APP_ID = 'epistemic-resonance-happ';
const NEW_WASM = new URL('../../dna/coordinator/target/wasm32-unknown-unknown/release/epistemic_coordinator.wasm', import.meta.url).pathname;

const argv = process.argv.slice(2);
const val = (f, d = null) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };
const OLD_WASM = val('--old');

let failures = 0;
const log = (...a) => console.log(...a);
const check = (label, cond) => { log(`  ${cond ? 'PASS' : 'FAIL'}: ${label}`); if (!cond) failures += 1; };

/** A CoordinatorBundle built in-process from a wasm file — no packer needed.
 *  The manifest mirrors dna/dna.yaml's coordinator section exactly. */
const bundleFor = (wasmPath) => ({
  manifest: {
    zomes: [{
      name: 'epistemic_coordinator',
      path: 'coordinator.wasm',
      dependencies: [{ name: 'epistemic_integrity' }],
    }],
  },
  resources: { 'coordinator.wasm': Array.from(readFileSync(wasmPath)) },
});

async function main() {
  if (!OLD_WASM) {
    console.error('REFUSED: --old <path to an older coordinator wasm> is required.');
    console.error('Build one with: git worktree add <dir> <commit> && (cd <dir>/dna/coordinator && cargo build --release --target wasm32-unknown-unknown)');
    process.exit(2);
  }

  const admin = await AdminWebsocket.connect({ url: new URL(ADMIN_URL), wsClientOptions: { origin: 'live-verify' } });
  const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: APP_ID });
  const app = await AppWebsocket.connect({ url: new URL(APP_URL), token, wsClientOptions: { origin: 'live-verify' } });
  const info = await app.appInfo();
  let cellId = null;
  for (const cells of Object.values(info.cell_info)) {
    for (const c of cells) if (c?.type === CellType.Provisioned) cellId = c.value.cell_id;
  }
  if (!cellId) throw new Error('no provisioned cell');
  await admin.authorizeSigningCredentials(cellId);
  const call = (fn, payload) => app.callZome(
    { role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload }, 60000,
  );
  const dnaBefore = encodeHashToBase64(Uint8Array.from(cellId[0]));
  const agentBefore = encodeHashToBase64(Uint8Array.from(cellId[1]));

  // Write one claim BEFORE any swap, so the chain has something to lose.
  const DOMAIN = `Hotswap${Date.now()}`;
  await call('create_claim', {
    content: 'A claim written before the coordinator was swapped.',
    domain: DOMAIN, confidence: 'Moderate', evidence_hashes: [], semantic_tags: [],
    author: cellId[1], timestamp: Date.now() * 1000, source_mew: null,
  });
  const before = await call('get_claims_by_domain', DOMAIN);
  log(`\nDNA hash before : ${dnaBefore}`);
  log(`claims written  : ${before.length}\n`);

  const has = async (fn, payload) => {
    try { await call(fn, payload); return true; } catch (e) {
      return !/doesn't exist|does not exist/i.test(e?.message ?? String(e));
    }
  };

  // === 1. The extern exists on the current coordinator ======================
  log('--- 1. baseline: the current coordinator has the extern ---');
  const membranes = await call('get_membranes', null);
  const membraneHash = membranes[0]?.signed_action?.hashed?.content?.data?.entry_hash ?? null;
  check('get_attestation_grants exists before any swap',
    await has('get_attestation_grants', membraneHash));

  // === 2. Swap the OLD coordinator in ======================================
  log('\n--- 2. swap in the OLD coordinator (the pilot node\'s condition) ---');
  await admin.updateCoordinators({ source: { type: 'bundle', value: bundleFor(OLD_WASM) }, cell_id: cellId });
  const info2 = await app.appInfo();
  let cellAfterOld = null;
  for (const cells of Object.values(info2.cell_info)) {
    for (const c of cells) if (c?.type === CellType.Provisioned) cellAfterOld = c.value.cell_id;
  }
  const dnaAfterOld = encodeHashToBase64(Uint8Array.from(cellAfterOld[0]));
  check(`⛔ THE DNA HASH IS UNCHANGED by a coordinator swap (${dnaAfterOld.slice(0, 16)}…)`,
    dnaAfterOld === dnaBefore);
  check('the agent key is unchanged too',
    encodeHashToBase64(Uint8Array.from(cellAfterOld[1])) === agentBefore);
  check('the extern is GONE — the live pilot\'s exact symptom',
    !(await has('get_attestation_grants', membraneHash)));
  const stillThere = await call('get_claims_by_domain', DOMAIN);
  check(`the claim written before the swap is still readable (${stillThere.length})`,
    stillThere.length === before.length && before.length > 0);

  // === 3. Swap the NEW one back — THE ROLLBACK ============================
  log('\n--- 3. swap the NEW coordinator back: THE ROLLBACK, PROVEN ---');
  await admin.updateCoordinators({ source: { type: 'bundle', value: bundleFor(NEW_WASM) }, cell_id: cellId });
  const info3 = await app.appInfo();
  let cellAfterNew = null;
  for (const cells of Object.values(info3.cell_info)) {
    for (const c of cells) if (c?.type === CellType.Provisioned) cellAfterNew = c.value.cell_id;
  }
  check('the DNA hash is STILL unchanged after the second swap',
    encodeHashToBase64(Uint8Array.from(cellAfterNew[0])) === dnaBefore);
  check('the extern is BACK — a coordinator swap is reversible',
    await has('get_attestation_grants', membraneHash));
  const afterAll = await call('get_claims_by_domain', DOMAIN);
  check(`the claim survived both swaps (${afterAll.length})`, afterAll.length === before.length);

  log('');
  if (failures) {
    log(`${failures} CHECK(S) FAILED.`);
    process.exit(1);
  }
  log('ALL CHECKS PASSED — a coordinator swaps on a running cell in both');
  log('directions with the DNA hash, the agent key and the chain untouched.');
  log('There is no migration question: the extern is one admin call away, and');
  log('the way back is the same call with the older wasm.');
  process.exit(0);
}

main().catch((e) => {
  console.error('HARNESS ERROR:', e?.message ?? e);
  console.error('Is the sandbox up? scripts/sandbox.sh clean && scripts/sandbox.sh start');
  process.exit(1);
});
