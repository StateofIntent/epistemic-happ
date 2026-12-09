// ============================================================================
// scripts/publish/export-read-snapshot.mjs — export the read surface to a
// static snapshot the public page can render WITHOUT a conductor.
//
// WHY THIS EXISTS. site/ deploys to GitHub Pages, which serves static files
// and nothing else — so the read page's `/api/` fetch CAN NEVER SUCCEED for a
// public visitor. Since the page fails closed (correctly), the public read
// surface has rendered "Could not read" for every visitor it has ever had.
// This exporter is what makes the page function in public at all: it reads
// the same externs the page reads, over the app websocket, and writes
// site/read/data/snapshot.json for the page to fall back to.
//
// READ-ONLY. Calls get_claims_by_domain, get_critiques_for,
// get_retractions_for_claim, get_evidence, get_membranes,
// get_membrane_members. Writes one local JSON file. No refusals needed —
// nothing here can touch the DHT.
//
// HONESTY RULES, BOTH DIRECTIONS:
//   1. The snapshot carries `exported_at` and the page must show it. A static
//      page that reads as live costs more credibility than a visible
//      timestamp ever will (open-work §11.290's as-of rule).
//   2. Every figure the page shows comes from THIS file, not from HTML — so
//      check-site-claims.mjs's hand-measured-figure hazard never applies to
//      the read page's counts.
//   3. The vouch state is MEASURED, not asserted: AttestationGrant validation
//      requires the granter's own AgentToMembrane join to be >= 30 days old
//      (dna/integrity, the tenure rule), so `members == 0` PROVES `grants
//      == 0` without querying grants at all. The snapshot records which proof
//      it used. If members > 0 and the installed cell lacks a grant-reading
//      extern, the snapshot says "unknown", never 0.
//
// The anchor panel is precomputed here with the SAME classification app.js
// uses live (a type label is not an anchor; single-peg is a verdict, not a
// score) so the static page renders the same truth the live page would.
//
// Usage: node scripts/publish/export-read-snapshot.mjs [--admin 9499]
//        [--app-id epistemic-net-a] [--domain morphogenesis] [--out <path>]
//        (--out exists for the live-verify harness, which exports a sandbox
//        network and must never overwrite the real public snapshot.)
// ============================================================================
import { AdminWebsocket, AppWebsocket, CellType, encodeHashToBase64 } from '@holochain/client';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };
const ADMIN = Number(val('--admin', '9499'));
const APP_ID = val('--app-id', 'epistemic-net-a');
const DOMAIN = val('--domain', 'morphogenesis');

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = val('--out', join(repoRoot, 'site', 'read', 'data', 'snapshot.json'));

const admin = await AdminWebsocket.connect({
  url: new URL(`ws://localhost:${ADMIN}`), wsClientOptions: { origin: 'export-read-snapshot' },
});
const port = (await admin.listAppInterfaces())[0]?.port;
if (!port) { console.error('REFUSED: no app interface on that conductor.'); process.exit(2); }
const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: APP_ID });
const app = await AppWebsocket.connect({
  url: new URL(`ws://localhost:${port}`), token, wsClientOptions: { origin: 'export-read-snapshot' },
});
const info = await app.appInfo();
const ids = [];
for (const cells of Object.values(info.cell_info))
  for (const c of cells) if (c?.type === CellType.Provisioned) ids.push(c.value.cell_id);
if (!ids.length) throw new Error(`no provisioned cell for '${APP_ID}'`);
for (const id of ids) await admin.authorizeSigningCredentials(id);
const call = (fn, payload) => app.callZome(
  { role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload }, 60000,
);

// The page decodes msgpack records client-side; here the client lib already
// decoded the entry for us only on some externs, so decode uniformly: these
// externs return Records whose entry is `{ Present: { entry: <bytes> } }` and
// @holochain/client leaves the app payload as returned by the zome. The read
// page's own msgpack.js decodes the same bytes — reuse the same wire shape by
// decoding HERE and shipping plain JSON, so the page needs no decoder for the
// snapshot path.
import { decode } from '../../site/read/msgpack.js';
const entryOf = (row) => decode(Uint8Array.from(row.entry.Present.entry));
const entryHashOf = (row) => encodeHashToBase64(
  Uint8Array.from(row.signed_action.hashed.content.data.entry_hash),
);

const claimsRaw = await call('get_claims_by_domain', DOMAIN);
const claims = [];
for (const row of claimsRaw) {
  const e = entryOf(row);
  const hash = entryHashOf(row);
  const rawHash = row.signed_action.hashed.content.data.entry_hash;
  const [critiquesRaw, retractionsRaw] = await Promise.all([
    call('get_critiques_for', rawHash).catch(() => []),
    call('get_retractions_for_claim', rawHash).catch(() => []),
  ]);
  claims.push({
    hash,
    // The author key is what the reader's lens weighs: the browser computes a
    // conserved share per AGENT and a claim inherits its author's. Already
    // public on the DHT with the claim itself.
    author: encodeHashToBase64(Uint8Array.from(row.signed_action.hashed.content.header.author)),
    content: e.content,
    confidence: e.confidence,
    domain: e.domain,
    tags: e.semantic_tags ?? [],
    evidence_hashes: (e.evidence_hashes ?? []).map((h) => Array.from(h)),
    critiques: critiquesRaw.map((c) => {
      const ce = entryOf(c);
      return {
        mode: String(ce.mode ?? ce.critique_mode ?? 'critique'),
        content: ce.content ?? '',
        evidence_hashes: (ce.evidence_hashes ?? []).map((h) => Array.from(h)),
      };
    }),
    retractions: retractionsRaw.map((r) => {
      const re = entryOf(r);
      return { reason: re.reason ?? re.content ?? '' };
    }),
  });
}

// ── THE ANCHOR PANEL, PRECOMPUTED — same rules as app.js renderAnchors ──────
const membranes = await call('get_membranes', null);
const hashes = new Map();
for (const c of claims) {
  for (const h of c.evidence_hashes) hashes.set(h.join(','), h);
  for (const cr of c.critiques) for (const h of cr.evidence_hashes) hashes.set(h.join(','), h);
}
const WORLD = new Set(['Measurement', 'Study', 'CaseReport']);
const sources = new Set();
let outward = 0; let claimed = 0; let resolved = 0;
for (const arr of hashes.values()) {
  const ev = await call('get_evidence', arr).catch(() => null);
  if (!ev) continue;
  resolved += 1;
  const url = (ev.source_url ?? '').trim();
  if (url) {
    outward += 1;
    let host = url;
    try { host = new URL(url).host; } catch { /* keep the raw string */ }
    sources.add(host);
  } else if (WORLD.has(String(ev.evidence_type))) claimed += 1;
}
const contrasts = claims.reduce((a, c) => a + c.critiques.length + c.retractions.length, 0);
const verdict = outward === 0 ? 'unanchored' : sources.size === 1 ? 'single-peg' : 'pegged';

// ── THE VOUCH GRAPH, READ WHEN THE CELL CAN AND PROVED WHEN IT CANNOT ───────
// The browser lens (site/read/lens.js, open-work 7.52) computes a reader's
// conserved share over the gated edge list, so the snapshot carries the EDGES
// — a share cannot be precomputed because the roots are the reader's, chosen
// after the export. Three honesty states, in order of preference:
//   read: the cell exposes get_attestation_grants and the edges are the fact;
//   proven-empty: an older cell, but zero members PROVES zero grants
//     (AttestationGrant requires >=30-day membership tenure in the same
//     membrane, so no member means no possible granter);
//   unknown: members exist and the cell cannot list grants — said so, never
//     guessed as zero.
const toB64 = (bytes) => encodeHashToBase64(Uint8Array.from(bytes));
let membersCount = 0;
let vouches;
let lens = null;
try {
  const membraneRecord = membranes[0];
  const membraneHash = membraneRecord?.signed_action?.hashed?.hash;
  const members = membraneHash ? await call('get_membrane_members', membraneHash) : [];
  membersCount = members.length;
  let grants;
  try {
    const edges = membraneHash ? await call('get_attestation_grants', membraneHash) : [];
    grants = { status: 'read', edges: edges.map((e) => [toB64(e.granter), toB64(e.grantee)]) };
    vouches = { count: grants.edges.length, proof: 'read from get_attestation_grants: the gated edge list itself' };
  } catch {
    if (membersCount === 0) {
      grants = { status: 'proven-empty', edges: [] };
      vouches = { count: 0, proof: 'zero members: AttestationGrant requires >=30-day membership tenure in the same membrane, so no member means no possible granter' };
    } else {
      grants = { status: 'unknown', edges: null };
      vouches = { count: null, proof: 'members exist and the installed cell exposes no grant-reading extern; unknown, not zero' };
    }
  }
  lens = {
    membrane: membraneRecord
      ? toB64(membraneRecord.signed_action.hashed.content.data.entry_hash)
      : null,
    members: members.map((m) => toB64(m)),
    grants,
  };
} catch (err) {
  vouches = { count: null, proof: `could not read members (${err.message}); unknown, not zero` };
}

const snapshot = {
  exported_at: new Date().toISOString(),
  app_id: APP_ID,
  domain: DOMAIN,
  claims,
  anchors: {
    contrasts,
    evidence_resolved: resolved,
    evidence_total: hashes.size,
    outward,
    hosts: [...sources],
    claimed_world_contact: claimed,
    membranes: membranes.length,
    verdict,
  },
  members: membersCount,
  vouches,
  lens,
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, `${JSON.stringify(snapshot, null, 2)}\n`);
await app.client.close();
await admin.client.close();
console.log(`wrote ${OUT}`);
console.log(`  ${claims.length} claims, ${contrasts} contrasts, verdict ${verdict}, `
  + `members ${membersCount}, vouches ${vouches.count === null ? 'UNKNOWN' : vouches.count}`);
