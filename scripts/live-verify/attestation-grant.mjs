#!/usr/bin/env node
// ============================================================================
// scripts/live-verify/attestation-grant.mjs — THE ONE PATH NO FIXTURE CAN TEST.
//
// `grant_attestation` is gated by
// `ATTESTATION_GRANT_MIN_TENURE_SECS_VALIDATION = 30 * 24 * 3600`: a granter
// must hold 30 days of tenured membrane membership, enforced DHT-side in the
// integrity zome. **No fixture can fabricate thirty days of tenure**, so the
// ACCEPTING path of AttestationGrant — and the `count_attestations_pure` +
// `gated_attesters_of` web-of-trust walk that reads it — was unreachable by
// every other harness in this tree, which assert the REFUSAL instead
// (attestation-needs-30-days-tenure). This harness closes that gap, because it
// runs against the real, durable, now-31-day-tenured keystore at
// `~/.epi-agent` (persistent-agent-tenure-clock).
//
// THE NEGATIVE EVIDENCE IS HISTORICAL AND IT IS THE POINT. From the agent's
// stand-up on 2026-11-08 through 2026-12-07, `grant_attestation` was REFUSED
// FOR TENURE — observed and recorded every time. On 2026-12-09, with tenure
// elapsed, it was ACCEPTED and the grant committed. So §2 below passes ONLY
// because a key really aged thirty days; a fixture that returned `true` here
// would be the thing this harness exists to catch, and no fixture can.
//
// ⛔ READ-ONLY ABOUT GRANTS, DELIBERATELY. The AttestationGrant already exists
// (stand-up-and-verify.mjs created it). This harness NEVER calls
// grant_attestation — a second grant would be a permanent write (Invariant 6)
// AND would flip §3's `min_attestations: 2` assertion from false to true,
// making the harness corrupt its own subject. It asserts the grant through the
// read path (`is_agent_attested`) only. If the grant is absent it FAILS loud
// and points at stand-up-and-verify.mjs rather than creating one.
//
// ⛔ NOT IN CI, AND THAT IS A DECISION, NOT AN OMISSION. CI has no 30-day
// keystore and cannot build one in time, so this harness is hand-run — the
// same reason verify.mjs is. A CI runner would have nothing for it to read and
// would either fail for the wrong reason or pass vacuously. It lives here so a
// second operator can run it, not so a workflow can.
//
// PREREQ: the inhabitant conductor must be running — the systemd user service
// `epistemic-inhabitant.service` (or a manual `holochain --piped -c
// ~/.epi-agent/inhabitant/conductor-config.yaml < ~/.epi-agent/passphrase`).
// The admin port is RANDOM by config (a fixed one hits a dual-stack AddrInUse
// bind clash), so this discovers it from the service journal, overridable with
// EPI_AGENT_ADMIN. The app interface is the persisted 8898.
//
//   node scripts/live-verify/attestation-grant.mjs
//   EPI_AGENT_ADMIN=42107 node scripts/live-verify/attestation-grant.mjs
// ============================================================================

import { AdminWebsocket, AppWebsocket, CellType } from '@holochain/client';
import { decode } from '@msgpack/msgpack';
import { execSync } from 'node:child_process';

const APP_URL = 'ws://localhost:8898';
const DOMAIN = 'ProtocolInhabitant';
const b64 = (k) => Buffer.from(k).toString('base64');

let failures = 0;
const check = (label, cond) => {
  console.log(`  ${cond ? 'PASS' : 'FAIL'}: ${label}`);
  if (!cond) failures += 1;
};

/** The service's admin port is random each boot. Prefer the explicit override,
 *  else read the most recent `###ADMIN_PORT:N###` the conductor logged. */
function discoverAdminPort() {
  if (process.env.EPI_AGENT_ADMIN) return Number(process.env.EPI_AGENT_ADMIN);
  try {
    const out = execSync(
      'journalctl --user -u epistemic-inhabitant.service --no-pager 2>/dev/null',
      { encoding: 'utf8' },
    );
    const ports = [...out.matchAll(/###ADMIN_PORT:(\d+)###/g)].map((m) => Number(m[1]));
    if (ports.length) return ports[ports.length - 1];
  } catch { /* fall through */ }
  throw new Error(
    'could not discover the inhabitant admin port.\n'
    + '  Is epistemic-inhabitant.service running? (systemctl --user status epistemic-inhabitant.service)\n'
    + '  Or pass it explicitly: EPI_AGENT_ADMIN=<port> node scripts/live-verify/attestation-grant.mjs',
  );
}

async function connectApp(admin, appId) {
  const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: appId });
  const app = await AppWebsocket.connect({ url: new URL(APP_URL), token, wsClientOptions: { origin: 'live-verify' } });
  const info = await app.appInfo();
  const ids = [];
  for (const cells of Object.values(info.cell_info))
    for (const c of cells) if (c?.type === CellType.Provisioned) ids.push(c.value.cell_id);
  for (const cid of ids) { try { await admin.authorizeSigningCredentials(cid); } catch { /* already authorized */ } }
  return { me: ids[0][1], call: (fn, p) => app.callZome({ role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload: p }, 60000) };
}

async function main() {
  const adminPort = discoverAdminPort();
  console.log(`inhabitant conductor: admin ws://localhost:${adminPort}, app ${APP_URL}\n`);
  const admin = await AdminWebsocket.connect({ url: new URL(`ws://localhost:${adminPort}`), wsClientOptions: { origin: 'live-verify' } });

  const apps = await admin.listApps({});
  const have = (id) => apps.some((a) => a.installed_app_id === id);
  if (!have('epistemic-inhabitant') || !have('epistemic-attestation-counterparty')) {
    console.log('\n  SETUP INCOMPLETE: the inhabitant and/or counterparty app is not installed on this');
    console.log('  conductor. This harness verifies an EXISTING agent; stand it up first with');
    console.log('  ~/.epi-agent/stand-up-and-verify.mjs. Not creating anything here.');
    process.exit(1);
  }

  const inhabitant = await connectApp(admin, 'epistemic-inhabitant');
  const counterparty = await connectApp(admin, 'epistemic-attestation-counterparty');
  console.log(`inhabitant   ${b64(inhabitant.me).slice(0, 16)}…`);
  console.log(`counterparty ${b64(counterparty.me).slice(0, 16)}…\n`);

  // Resolve the membrane entry hash from its own domain, as every other read does.
  let membrane = null;
  for (const r of (await inhabitant.call('get_membranes', null)) ?? []) {
    const p = r?.entry?.Present; if (!p) continue;
    const m = decode(p.entry);
    if (m?.domain === DOMAIN) membrane = r.signed_action.hashed.content.data.entry_hash;
  }

  // === 1. Both agents are members with recoverable proof ==================
  console.log('--- 1. Membership (the tenure a grant is proven against) ---');
  check('the membrane exists', membrane !== null);
  const inhProof = await inhabitant.call('get_my_membership_action', membrane);
  const cpProof = await counterparty.call('get_my_membership_action', membrane);
  check('inhabitant membership action is recoverable', !!inhProof);
  check('counterparty membership action is recoverable', !!cpProof);

  const stranger = await admin.generateAgentPubKey();
  const attested = (candidate, roots, min, depth) =>
    inhabitant.call('is_agent_attested', {
      candidate, membrane,
      policy: { require_attestation_from: roots, min_attestations: min, max_attestation_depth: depth },
    });

  // === 2. THE ACCEPTING PATH — unreachable without real 30-day tenure =====
  console.log('\n--- 2. The grant reads back (the path no fixture can reach) ---');
  check('counterparty IS attested, rooted on the inhabitant granter (min 1, depth 0)',
    (await attested(counterparty.me, [inhabitant.me], 1, 0)) === true);

  // === 3. The count is a real integer, not a boolean fake =================
  console.log('\n--- 3. min_attestations is counted, not faked ---');
  check('min 2 is NOT met — there is exactly one grant, and the count knows it',
    (await attested(counterparty.me, [inhabitant.me], 2, 0)) === false);

  // === 4. The root set actually gates ====================================
  console.log('\n--- 4. The root set gates (a grant from outside it does not count) ---');
  check('rooted on a stranger key, the counterparty is NOT attested',
    (await attested(counterparty.me, [stranger], 1, 0)) === false);

  // === 5. None makes the lens inert, by design (open-work 1.12) ==========
  console.log('\n--- 5. A None root set is the documented inert lens ---');
  check('require_attestation_from: null returns true for anyone (lens inert)',
    (await inhabitant.call('is_agent_attested', {
      candidate: stranger, membrane,
      policy: { require_attestation_from: null, min_attestations: 99, max_attestation_depth: 0 },
    })) === true);

  console.log('');
  if (failures) {
    console.log(`${failures} CHECK(S) FAILED.`);
    console.log('If §2 failed with everything else green, the grant is missing — run');
    console.log('~/.epi-agent/stand-up-and-verify.mjs (which creates it) before this verifier.');
    process.exit(1);
  }
  console.log('ALL CHECKS PASSED — AttestationGrant has been exercised and reads back through');
  console.log('the gated web-of-trust walk: the count is real, the root set gates, and §2');
  console.log('could only pass because a key genuinely held thirty days of tenure. That is');
  console.log('the negative-evidence gap no fixture in this tree can close.');
  process.exit(0);
}

main().catch((e) => {
  console.error('\nHARNESS ERROR:', e?.message ?? e);
  process.exit(1);
});
