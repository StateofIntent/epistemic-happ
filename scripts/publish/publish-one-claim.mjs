// ============================================================================
// scripts/publish/publish-one-claim.mjs — publish ONE claim, with evidence.
//
// Why this exists beside publish-biology-claims.mjs rather than inside it:
// that script publishes a FIXED SET and refuses to run twice against a domain
// that already holds claims, which is right for a set and wrong for an
// addition. This one adds a single record to a domain that is expected to be
// occupied already.
//
// IT WRITES A PERMANENT RECORD. The protocol has no delete — not unexposed,
// absent from the integrity zome. So the same three refusals:
//
//   1. --dry contacts no conductor and is the DEFAULT. Writing needs --write.
//   2. It will not touch the pilot without being told twice: --live needs
//      PUBLISH_LIVE_ACK=yes in the environment AND explicit --admin/--app.
//   3. It prints the exact content and waits for nothing — read the dry run
//      before you pass --write, because there is no undo afterwards.
//
// Usage:
//   node scripts/publish/publish-one-claim.mjs            # dry run
//   node scripts/publish/publish-one-claim.mjs --write    # publish to nodeA
// ============================================================================
import { AdminWebsocket, AppWebsocket, CellType, encodeHashToBase64 } from '@holochain/client';

const DOMAIN = 'morphogenesis';
const TAG = 'assisted:claude';
const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };
const WRITE = has('--write');
const LIVE = has('--live');

// ── THE CLAIM ───────────────────────────────────────────────────────────────
// The common-mode floor, from the 2026-12-03/04 continuation. Stated as the
// BIOLOGICAL result rather than as a statement about the clause list, because
// four attempts to attach it to a clause produced four withdrawals and the
// unconditional form needed none of them. Conditions are in the text, not
// omitted from it.
const CLAIM = {
  confidence: 'Moderate',
  tags: ['role:theorem', 'method:cramer-rao', 'scope:site-observables', 'domain:absolute-size'],
  content:
    'Any process that infers an organism’s absolute extent from observables at multiple sites '
    + 'in its own body is floored at the variance of the organism-level perturbation those sites '
    + 'share. Writing y_i = log L + c + e_i with Var(c) = tau^2 shared across sites and Var(e_i) '
    + '= sigma^2 independent, the Cramer-Rao bound is Var(log L-hat) >= sigma^2/n + tau^2, so '
    + 'averaging over sites annihilates the independent term and cannot touch tau^2: an organism '
    + 'of 10^13 cells is no better off than one of two. The measured within-pair coefficient of '
    + 'variation between genetically identical organisms sits at that floor rather than below it, '
    + 'so the observed precision of size control requires no mechanism beyond averaging against '
    + 'the floor — leaving no residual for an internal absolute reference to explain. '
    + 'CONDITIONS, which are load-bearing and not decoration: the bound holds for UNBIASED '
    + 'estimators, and correcting a known bias would itself require a reference; c must be a '
    + 'random effect of known variance, since as a fixed unknown the extent is not identifiable '
    + 'at all; and the model is Gaussian and additive in logs. The single escape is a readout '
    + 'whose ratio of extent-response to organism-state-response DIFFERS between sites, which '
    + 'makes the two separately identifiable — but unmixing requires knowing that ratio, which '
    + 'is an absolute calibration, and calibration requires a reference. So the loophole costs '
    + 'exactly the thing it was opened to supply.',
};

const EVIDENCE = [{
  kind: 'Text',
  content:
    'Derived and checked numerically rather than transcribed: the closed form n/(sigma^2 + n tau^2) '
    + 'agrees with the inverse of the covariance matrix to a maximum relative error of 1.6e-13 over '
    + 'n = 2 to 100. A contrast carries exactly zero Fisher information about extent (C1 = 0). The '
    + 'unmixing escape requires n >= 2 sigma^2 (1 + (1+d)^2) / (tol^2 d^2) sites, which saturates at '
    + '2(sigma/tol)^2 and therefore cannot be made cheap by a large ratio difference d. Published '
    + 'as rows 8.110 to 8.112 with the four withdrawn attributions kept rather than deleted.',
  url: 'https://github.com/StateofIntent/epistemic-happ/blob/main/docs/open-work.md',
}];

// ── report, then maybe write ────────────────────────────────────────────────
const words = CLAIM.content.trim().split(/\s+/).length;
console.log('');
console.log('CLAIM TO PUBLISH');
console.log(`  domain      ${DOMAIN}`);
console.log(`  confidence  ${CLAIM.confidence}`);
console.log(`  tags        ${[...CLAIM.tags, TAG].join(', ')}`);
console.log(`  length      ${words} words, ${CLAIM.content.length} chars`);
console.log(`  evidence    ${EVIDENCE.length} record(s)`);
console.log('');
console.log(CLAIM.content.replace(/(.{1,88})(\s|$)/g, '  $1\n'));
console.log('EVIDENCE');
console.log(EVIDENCE[0].content.replace(/(.{1,88})(\s|$)/g, '  $1\n'));
console.log(`  url: ${EVIDENCE[0].url}`);
console.log('');

if (!WRITE) {
  console.log('DRY RUN — no conductor contacted, nothing written.');
  console.log('Read the above, then re-run with --write to publish it permanently.');
  process.exit(0);
}

const node = LIVE
  ? (() => {
    if (process.env.PUBLISH_LIVE_ACK !== 'yes') {
      console.error('REFUSED: --live needs PUBLISH_LIVE_ACK=yes. The pilot is a shared DHT.');
      process.exit(2);
    }
    const admin = val('--admin'); const app = val('--app');
    if (!admin || !app) { console.error('REFUSED: --live needs explicit --admin and --app ports.'); process.exit(2); }
    return { name: 'live', admin: Number(admin), app: Number(app), appId: val('--app-id', 'epistemic-pilot-node') };
  })()
  : { name: 'nodeA', admin: 8899, app: 8898, appId: 'epistemic-net-a' };

console.log(`writing to ${node.name} (admin :${node.admin}, app :${node.app}, ${node.appId})`);

const admin = await AdminWebsocket.connect({ url: new URL(`ws://localhost:${node.admin}`), wsClientOptions: { origin: 'publish' } });
const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: node.appId });
const app = await AppWebsocket.connect({ url: new URL(`ws://localhost:${node.app}`), token, wsClientOptions: { origin: 'publish' } });
const info = await app.appInfo();
const ids = [];
for (const cells of Object.values(info.cell_info))
  for (const c of cells) if (c?.type === CellType.Provisioned) ids.push(c.value.cell_id);
if (!ids.length) throw new Error(`no provisioned cell for '${node.appId}'`);
for (const id of ids) {
  for (let i = 0; i < 30; i += 1) {
    try { await admin.authorizeSigningCredentials(id); break; }
    catch (e) { if (!String(e.message ?? e).includes('CellDisabled')) throw e; await new Promise((r) => setTimeout(r, 1000)); }
  }
}
const me = ids[0][1];
const call = (fn, payload) => app.callZome({ role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload }, 60000);
const entryHashOf = (r) => r.signed_action.hashed.content.data.entry_hash;

// evidence first — a claim's evidence cannot be attached later
const evidenceHashes = [];
for (const e of EVIDENCE) {
  // create_evidence returns an EntryHash DIRECTLY (dna/coordinator/src/lib.rs:1442),
  // not a Record. The first version of this script ran it through entryHashOf() and
  // crashed AFTER the write had already landed -- leaving one orphaned evidence entry
  // on the DHT with no claim referencing it. It cannot be removed and cannot be reused
  // either, because Evidence carries a timestamp, so a second run hashes differently.
  const hash = await call('create_evidence', {
    content: e.content, evidence_type: e.kind, source_url: e.url, author: me, timestamp: Date.now() * 1000,
  });
  evidenceHashes.push(hash);
  console.log(`  evidence published: ${encodeHashToBase64(hash).slice(0, 16)}...`);
}

// identify the new claim by SET DIFFERENCE, never by position — the domain
// read is a DHT link read and nothing promises insertion order.
const before = new Set((await call('get_claims_by_domain', DOMAIN)).map((r) => encodeHashToBase64(entryHashOf(r))));
await call('create_claim', {
  content: CLAIM.content,
  domain: DOMAIN,
  author: me,
  timestamp: Date.now() * 1000,
  evidence_hashes: evidenceHashes,
  confidence: CLAIM.confidence,
  semantic_tags: [...CLAIM.tags, TAG],
  source_mew: null,
});
let hash = null;
for (let i = 0; i < 30; i += 1) {
  const after = await call('get_claims_by_domain', DOMAIN);
  const fresh = after.filter((r) => !before.has(encodeHashToBase64(entryHashOf(r))));
  if (fresh.length === 1) { hash = entryHashOf(fresh[0]); break; }
  if (fresh.length > 1) throw new Error('more than one new claim appeared; cannot attribute');
  await new Promise((r) => setTimeout(r, 1000));
}
if (!hash) throw new Error('claim did not appear in the domain read');
console.log('');
console.log(`PUBLISHED  ${encodeHashToBase64(hash)}`);
console.log(`  domain ${DOMAIN} now holds ${(await call('get_claims_by_domain', DOMAIN)).length} claims`);
await app.client.close(); await admin.client.close();
