// ============================================================================
// scripts/pilot-node/observed-records.mjs — ONE TRAVERSAL OF WHAT THIS NODE
// CAN SEE, shared, because a second copy of it would diverge.
//
// WHY IT EXISTS. `forward-stamp-watch.mjs` works out what actions this node
// can reach — membranes, their domains, claims by domain, the twelve anchored
// claims and their critiques/assessments/settlements, then every seen author's
// own claims — and reads an author and a timestamp off each. `first-sight-log.mjs`
// needs exactly that set and nothing else about it. Two copies of a traversal
// is how `check-load-bearing.mjs` and `check-stale-blockers.mjs` came to
// disagree about what an open `[D]` was while one of them documented the
// other's rule as its own (see `open-work-rows.mjs`, the same repair). So the
// reuse is an import.
//
// MOVED FROM `forward-stamp-watch.mjs`, with its comments, and the move is
// PROVED by diffing that script's output against its own pre-move output —
// identical but for the two lines that move by construction (the reader clock
// and the age of the newest action).
//
// ⛔ TWO DELIBERATE BEHAVIOUR CHANGES, BOTH STATED RATHER THAN SMUGGLED:
//
//   1. THE READER'S CLOCK IS SAMPLED ONCE, not once per record. The pre-move
//      code computed `secs - floor(Date.now()/1000)` inside the per-record
//      loop, so two records in one run could be measured against two different
//      clocks, and a record could cross the ahead/behind boundary mid-run. For
//      a measurement ABOUT clocks, one frame is the correct frame.
//   2. THE ANCHORS FILE RESOLVES RELATIVE TO THIS MODULE, not to the process's
//      cwd. The pre-move path was `anchors/…`, so the script crashed with
//      ENOENT when run from its own directory — measured 2026-12-12.
//
// ⛔ WHAT THIS CAN SEE IS A FLOOR, NEVER A CENSUS, and the reason is in
// `verify.mjs`: a zero-arc node whose only peers are the operator's own agents
// returns what it happens to hold and cannot resolve a hash that needs a live
// authority. Every consumer of this module inherits that limit and must say so.
// ============================================================================
import { AdminWebsocket, AppWebsocket, CellType } from '@holochain/client';
import { readFileSync } from 'node:fs';

export const b64 = (u8) => Buffer.from(u8).toString('base64');

/** The admin/app handshake against the always-on pilot node. */
export async function connectPilot({ adminUrl = 'ws://127.0.0.1:9499', appId = 'epistemic-pilot-node' } = {}) {
  const admin = await AdminWebsocket.connect({ url: new URL(adminUrl), wsClientOptions: { origin: '*' } });
  const apps = await admin.listApps({});
  const app = apps.find((a) => a.installed_app_id === appId);
  if (!app) return null;
  let cellId;
  for (const cells of Object.values(app.cell_info))
    for (const c of cells) if (c?.type === CellType.Provisioned) cellId = c.value.cell_id;
  await admin.authorizeSigningCredentials(cellId);
  const ifaces = await admin.listAppInterfaces();
  const appPort = ifaces[0]?.port ?? ifaces[0];
  const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: appId });
  const appWs = await AppWebsocket.connect({ url: new URL(`ws://127.0.0.1:${appPort}`), token, wsClientOptions: { origin: '*' } });
  return (fn, payload) => appWs.callZome(
    { role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload }, 60000);
}

/** The anchored-claim leaf hashes — the set both Bitcoin anchors commit to. */
export function anchoredLeaves() {
  const path = new URL('../../anchors/epoch-2026-12-09-morphogenesis.evidence.json', import.meta.url).pathname;
  return JSON.parse(readFileSync(path, 'utf8')).leaves;
}

/**
 * Every action this node can reach, with its author and its AUTHOR-SET stamp.
 * `nowSecs` is the reader's clock, sampled once by the caller.
 *
 * Returns { records, membranes, domains, anchoredTotal, anchoredAnswered }
 * where each record is { hashB64, author, kind, stampSecs, aheadSecs }.
 * The map key is `hashB64 + kind + stampSecs`, unchanged from the pre-move code.
 */
export async function readReachableActions(call, nowSecs) {
  const seen = new Map();
  const note = (kind, recs) => {
    if (!Array.isArray(recs)) return;
    for (const r of recs) {
      const c = r?.signed_action?.hashed?.content;
      const ts = c?.header?.timestamp;
      const author = c?.header?.author;
      if (ts === undefined) continue;
      const stampSecs = Math.floor(Number(ts) / 1e6);
      const hashB64 = b64(r.signed_action.hashed.hash ?? new Uint8Array(0));
      seen.set(hashB64 + kind + stampSecs, {
        hashB64,
        author: author ? b64(Uint8Array.from(author.data ?? author)) : '?',
        kind,
        stampSecs,
        aheadSecs: stampSecs - nowSecs,
      });
    }
  };

  const membranes = (await call('get_membranes').catch(() => [])) ?? [];
  note('Membrane', membranes);
  const domains = new Set();
  for (const m of membranes) {
    try {
      const { decode } = await import('@msgpack/msgpack');
      const entry = m?.entry?.Present?.entry;
      if (entry) { const d = decode(entry)?.domain; if (d) domains.add(d); }
    } catch { /* a membrane whose entry will not decode is still counted above */ }
  }
  for (const d of domains) note('Claim', await call('get_claims_by_domain', d).catch(() => []));

  const leaves = anchoredLeaves();
  let anchoredAnswered = 0;
  for (const h of leaves) {
    const hash = Uint8Array.from(Buffer.from(h.replace(/^uhCEk/, 'uhCEk'), 'base64'));
    const crits = await call('get_critiques_for', hash).catch(() => null);
    if (crits !== null) { anchoredAnswered++; note('Critique', crits); }
    note('Assessment', await call('get_assessments_for', hash).catch(() => null));
    note('SettlementStatus', await call('get_settlement_statuses_for', hash).catch(() => null));
  }

  // Every author seen, asked for their own claims — the widest read available
  // without a domain enumeration (which this protocol deliberately lacks, 6.12).
  for (const a of new Set([...seen.values()].map((v) => v.author))) {
    try { note('Claim', await call('get_claims_by_agent', Uint8Array.from(Buffer.from(a, 'base64')))); }
    catch { /* an agent whose index does not answer is not evidence of anything */ }
  }

  return {
    records: [...seen.values()],
    membranes,
    domains: [...domains],
    anchoredTotal: leaves.length,
    anchoredAnswered,
  };
}
