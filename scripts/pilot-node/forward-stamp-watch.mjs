// ============================================================================
// scripts/pilot-node/forward-stamp-watch.mjs — FORWARD-STAMP WATCH.
//
// SPEC §5.24; docs/open-work.md rows 8.149, 8.150, 8.151.
//
// IS §5.24's MEASUREMENT THEORETICAL ON THE LIVE NETWORK?
//
// §5.24 records that nothing bounds an action timestamp from above: a stamp 30
// days ahead is accepted, does not decay, displaces a rate-limit window, and
// satisfies a 30-day tenure bar in zero seconds. All of that was measured in a
// sandbox. This asks the only question a sandbox cannot: has anybody on the
// released DHT done it, or does any honest participant's clock run fast?
//
// ⛔ IT HAS NOT YET ANSWERED, AND THE REASON IS STRUCTURAL RATHER THAN A NULL
// RESULT — see WHAT IT CANNOT SEE below. Run it when `verify.mjs` reports more
// than one peer.
//
// PRE-REGISTERED BEFORE RUNNING, in the throne-watch's discipline, because the
// temptation on a null result is to call it "clean" and on any positive result
// to call it an attack. Both readings would be wrong.
//
//   (a) NOTHING AHEAD of this reader's clock. Then §5.24 describes a capability
//       nobody on this network has exercised, disclosure is a TRIPWIRE rather
//       than a repair of a live condition, and the penalty stays declined for
//       want of a subject as well as on principle.
//   (b) AHEAD BY SECONDS TO MINUTES. Then honest clock skew is PRESENT on the
//       live network, which is positive evidence AGAINST the penalty — it would
//       have fired on a participant whose laptop is wrong — and evidence FOR
//       disclosure carrying a tolerance in what it DISPLAYS, never in the
//       number it reports.
//   (c) AHEAD BY HOURS OR MORE. Then the condition §5.24 describes is live,
//       whatever its cause, and disclosure stops being optional.
//
// ⛔ AGGREGATE ONLY. Counts, the maximum, and the distribution — no participant
// is named in anything this prints, which is the throne-watch's out-of-band
// rule applied to a measurement about people rather than about weights. This
// node's own two keys are mine and may be named.
//
// ⛔⛔ WHAT IT CANNOT SEE, AND ON 2026-12-11 THAT WAS ALMOST EVERYTHING. The
// first run read 2 membranes, 8 claim actions, ZERO critiques, 2 agents, and
// a newest action 31 days old; 0 of the 12 anchored claims resolved by hash
// even though `get_claim` does a NETWORK get (`GetOptions::default()` is
// `Self::network()`, holochain_zome_types-0.7.0/src/entry.rs:151). The node's
// own `verify.mjs` explains it and is the instrument to run first:
//
//   on released DHT : YES      <- the seed matches the released tag, so the
//                                unfamiliar DNA hash is the SEEDED runtime
//                                hash and not a fork
//   peers known     : 2 (including self)
//   storage arc     : null     <- stores nothing, by design
//
// A zero-arc node whose only peer is another of the operator's own agents can
// return what it has CACHED and cannot resolve a hash that needs a live
// authority. So this script's floor is "what this node happens to hold",
// which on that day was the pilot's launch week and nothing since.
//
// ⛔ THEREFORE: NO OUTPUT OF THIS SCRIPT IS A FINDING ABOUT PARTICIPANTS'
// CLOCKS UNTIL `verify.mjs` SHOWS PEERS THAT ARE NOT THE OPERATOR'S OWN. A
// null result from a view this thin is the vacuous green this repository has
// paid for twice (rows 1.29, 8.97).
//
// ⛔ A SECOND GAP, WORTH KNOWING INDEPENDENTLY OF CLOCKS: an anchored claim's
// hash can be VERIFIED read-layer but its action timestamp cannot be read back
// by hash — `get_claim` returns the entry alone, and row 6.12 declined a
// protocol-wide domain index, so there is no by-hash route to a claim's
// Record. This script reaches actions through the by-domain and by-mode
// indexes instead, which is why it can see a claim's stamp only in a domain
// some membrane names.
import { AdminWebsocket, AppWebsocket, CellType } from '@holochain/client';
import { readFileSync } from 'node:fs';

const b64 = (u8) => Buffer.from(u8).toString('base64');
const admin = await AdminWebsocket.connect({ url: new URL('ws://127.0.0.1:9499'), wsClientOptions: { origin: '*' } });
const apps = await admin.listApps({});
const app = apps.find((a) => a.installed_app_id === 'epistemic-pilot-node');
if (!app) { console.error('pilot node app not installed'); process.exit(2); }
let cellId;
for (const cells of Object.values(app.cell_info))
  for (const c of cells) if (c?.type === CellType.Provisioned) cellId = c.value.cell_id;
await admin.authorizeSigningCredentials(cellId);
const ifaces = await admin.listAppInterfaces();
const appPort = ifaces[0]?.port ?? ifaces[0];
const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: 'epistemic-pilot-node' });
const appWs = await AppWebsocket.connect({ url: new URL(`ws://127.0.0.1:${appPort}`), token, wsClientOptions: { origin: '*' } });
const call = (fn, payload) => appWs.callZome(
  { role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload }, 60000);

const seen = new Map();   // action hash -> { aheadSecs, author, kind }
const note = (kind, recs) => {
  if (!Array.isArray(recs)) return;
  for (const r of recs) {
    const c = r?.signed_action?.hashed?.content;
    const ts = c?.header?.timestamp;
    const author = c?.header?.author;
    if (ts === undefined) continue;
    const secs = Math.floor(Number(ts) / 1e6);
    const key = b64(r.signed_action.hashed.hash ?? new Uint8Array(0)) + kind + secs;
    seen.set(key, {
      aheadSecs: secs - Math.floor(Date.now() / 1000),
      author: author ? b64(Uint8Array.from(author.data ?? author)) : '?',
      kind,
    });
  }
};

console.log(`reader clock: ${new Date().toISOString()}\n`);

const membranes = await call('get_membranes').catch(() => []);
note('Membrane', membranes);
const domains = new Set();
for (const m of membranes ?? []) {
  try {
    const { decode } = await import('@msgpack/msgpack');
    const entry = m?.entry?.Present?.entry;
    if (entry) { const d = decode(entry)?.domain; if (d) domains.add(d); }
  } catch { /* a membrane whose entry will not decode is still counted above */ }
}
console.log(`membranes: ${(membranes ?? []).length}, domains discovered: ${[...domains].join(', ') || '(none)'}`);

for (const d of domains) note('Claim', await call('get_claims_by_domain', d).catch(() => []));

// The 12 anchored claims, by hash — the set both Bitcoin anchors commit to.
const leaves = JSON.parse(readFileSync('anchors/epoch-2026-12-09-morphogenesis.evidence.json', 'utf8')).leaves;
console.log(`anchored claim hashes: ${leaves.length}`);
let reachable = 0;
for (const h of leaves) {
  const hash = Uint8Array.from(Buffer.from(h.replace(/^uhCEk/, 'uhCEk'), 'base64'));
  const crits = await call('get_critiques_for', hash).catch(() => null);
  if (crits !== null) { reachable++; note('Critique', crits); }
  const assess = await call('get_assessments_for', hash).catch(() => null);
  note('Assessment', assess);
  const settle = await call('get_settlement_statuses_for', hash).catch(() => null);
  note('SettlementStatus', settle);
}
console.log(`anchored claims whose critique index answered: ${reachable}/${leaves.length}`);

// Every author seen, asked for their own claims — the widest read available
// without a domain enumeration (which this protocol deliberately lacks, 6.12).
const authors = new Set([...seen.values()].map((v) => v.author));
for (const a of authors) {
  try { note('Claim', await call('get_claims_by_agent', Uint8Array.from(Buffer.from(a, 'base64')))); }
  catch { /* an agent whose index does not answer is not evidence of anything */ }
}

const all = [...seen.values()];
const ahead = all.filter((v) => v.aheadSecs > 0);
console.log(`\nactions read: ${all.length} across ${new Set(all.map((v) => v.author)).size} agent(s)`);
console.log(`by kind: ${[...new Set(all.map((v) => v.kind))].map((k) => `${k}=${all.filter((v) => v.kind === k).length}`).join(' ')}`);
console.log(`\nSTAMPED AHEAD OF THIS READER'S CLOCK: ${ahead.length}`);
if (ahead.length) {
  const max = Math.max(...ahead.map((v) => v.aheadSecs));
  const buckets = { 'under 10s': 0, '10s-5min': 0, '5min-1h': 0, 'over 1h': 0 };
  for (const v of ahead) {
    if (v.aheadSecs < 10) buckets['under 10s']++;
    else if (v.aheadSecs < 300) buckets['10s-5min']++;
    else if (v.aheadSecs < 3600) buckets['5min-1h']++;
    else buckets['over 1h']++;
  }
  console.log(`  max ahead: ${max}s (${(max / 86400).toFixed(2)}d)`);
  for (const [k, n] of Object.entries(buckets)) if (n) console.log(`  ${k}: ${n}`);
  console.log(`  distinct agents affected: ${new Set(ahead.map((v) => v.author)).size}`);
  console.log(`\n  >>> OUTCOME (b) or (c) — read the max against the pre-registration above.`);
} else {
  console.log(`  >>> OUTCOME (a). No action this node can reach is stamped ahead of the`);
  console.log(`      reader's clock. §5.24 describes a capability nobody here has used.`);
  console.log(`      ⛔ This is a FLOOR, not a census — see the header.`);
}
const behind = all.filter((v) => v.aheadSecs <= 0);
if (behind.length) {
  const newest = Math.max(...behind.map((v) => v.aheadSecs));
  console.log(`\nfor contrast, the newest action BEHIND the clock is ${-newest}s old`);
}
process.exit(0);
