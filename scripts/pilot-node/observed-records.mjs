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
import {
  AdminWebsocket, AppWebsocket, CellType, HoloHashType, hashFrom32AndType,
} from '@holochain/client';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const b64 = (u8) => Buffer.from(u8).toString('base64');

/**
 * A peer's full 39-byte AgentPubKey from the 32-byte CORE that `agentInfo`
 * reports. ⛔ THIS IS THE STEP THAT MAKES PEER-SEEDED DISCOVERY POSSIBLE AT
 * ALL, and it is not cosmetic: `get_claims_by_agent` hashes the WHOLE key into
 * an anchor, so a key missing its 4-byte DHT location addresses a different
 * anchor and returns zero claims rather than an error.
 *
 * The location is NOT computed here — `hashFrom32AndType` is the client
 * library's own implementation of holo_hash's rule, so this agrees with
 * Holochain by construction instead of by a reimplementation that would have
 * to be kept in step. The selftest pins it to a key Holochain itself produced.
 */
export function fullAgentKeyFromCore(coreB64) {
  const core = Uint8Array.from(Buffer.from(coreB64.replace(/-/g, '+').replace(/_/g, '/'), 'base64'));
  if (core.length !== 32) throw new Error(`agent core is ${core.length} bytes, expected 32`);
  return hashFrom32AndType(core, HoloHashType.Agent);
}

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
  const call = (fn, payload) => appWs.callZome(
    { role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload }, 60000);

  /**
   * The full AgentPubKeys of every peer this conductor can see ON THIS CELL'S
   * NETWORK, self excluded.
   *
   * ⛔ THE SPACE FILTER IS LOAD-BEARING, not tidiness. `agentInfo` is
   * conductor-wide: this machine also runs the declared automated agent on a
   * DIFFERENT DNA, and measured 2026-12-14 that agent is reported beside the
   * pilot DHT's peers with no marker of its own. Counting it as a peer of this
   * network overstates the pilot DHT's population by one, and asking it for
   * claims asks the wrong network.
   *
   * ⛔ IT SEES WHO IS PRESENT, NOT WHO HAS EVER BEEN: the bootstrap entry a
   * peer publishes expires within the hour (7.29), so a participant who
   * published and closed the app is NOT here. That is why `first-sight-log`
   * also re-asks every author its log already holds — present peers catch
   * ARRIVALS, the log keeps them after they leave.
   */
  call.peerAgentKeys = async () => {
    const spaceCore = Buffer.from(cellId[0].slice(3, 35)).toString('base64')
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const selfCore = Buffer.from(cellId[1].slice(3, 35)).toString('base64')
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const raw = await admin.agentInfo({ cell_id: null }).catch(() => []);
    const keys = [];
    for (const item of raw) {
      // Each entry arrives as a JSON STRING whose `agentInfo` field is itself a
      // JSON string. Reading `item.agentInfo.agent` without the second parse
      // yields undefined, which is a silent empty peer list rather than an
      // error — measured while building this.
      let info;
      try {
        const outer = typeof item === 'string' ? JSON.parse(item) : item;
        info = JSON.parse(outer.agentInfo ?? outer);
      } catch { continue; }
      if (!info?.agent || info.space !== spaceCore || info.agent === selfCore) continue;
      try { keys.push(fullAgentKeyFromCore(info.agent)); } catch { /* not a 32-byte core */ }
    }
    return keys;
  };
  return call;
}

/**
 * One anchored leaf string (`uhCEk…`) as the 39 raw bytes a zome call needs.
 * Pure and selftested, because the version of this that lived inline was wrong
 * for two days and reported its own failure as a finding.
 */
export function entryHashFromLeaf(leaf) {
  const bytes = Uint8Array.from(Buffer.from(leaf.slice(1), 'base64url'));
  if (bytes.length !== 39) throw new Error(`leaf decoded to ${bytes.length} bytes, expected 39`);
  return bytes;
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
 * `extraAuthors` is a list of base64 full AgentPubKeys to ask for claims
 * regardless of whether this traversal has reached them — see the blindness
 * below, and `first-sight-log.mjs`, which passes every author already in its
 * log so a participant stays visible after they close the app.
 *
 * Returns { records, membranes, domains, anchoredTotal, anchoredAnswered, peers }
 * where each record is { hashB64, author, kind, stampSecs, aheadSecs }.
 * The map key is `hashB64 + kind + stampSecs`, unchanged from the pre-move code.
 *
 * ⛔⛔ THE BLINDNESS THIS FUNCTION WAS CARRYING, MEASURED 2026-12-14 AND FIXED
 * HERE. Discovery was seeded ONLY from membranes: get_membranes, the domains
 * decoded out of them, claims under those domains, the anchored leaves, then
 * every author already seen. A participant who installs the app, publishes a
 * claim in a NEW domain and founds no membrane is therefore invisible — the
 * domain anchor exists and `get_claims_by_domain` answers it, but no membrane
 * names the string and this protocol deliberately has no domain enumeration
 * (6.12), so nothing here can guess it.
 *
 * That is not hypothetical and it is not a corner: THE FIRST EXTERNAL CLAIM
 * EVER PUBLISHED TO THE PILOT DHT BY SOMEBODY OTHER THAN THIS OPERATOR landed
 * at 2026-12-14T02:28:43+10:30 in domain `Reputation System Design` with no
 * membrane, and the 02:43 run of `first-sight-log.mjs` — fourteen minutes
 * later, healthy, reporting `0 new first sightings` — could not see it. It is
 * the same class as the registry gate that cannot see what is not in it, and
 * the instrument that was built to watch participants arrive missed the only
 * arrival it has ever had.
 *
 * ⛔ PEERS ARE A FLOOR TOO, just a much higher one. `peerAgentKeys` sees who is
 * PRESENT; a bootstrap entry expires within the hour. Nothing here is a census
 * and every consumer must keep saying so.
 */
export async function readReachableActions(call, nowSecs, { extraAuthors = [] } = {}) {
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
      // The entry hash, where the action carries one, so critiques of this
      // record can be asked for without a second traversal.
      const eh = c?.data?.entry_hash;
      seen.set(hashB64 + kind + stampSecs, {
        hashB64,
        author: author ? b64(Uint8Array.from(author.data ?? author)) : '?',
        kind,
        stampSecs,
        aheadSecs: stampSecs - nowSecs,
        entryHash: eh ? Uint8Array.from(eh.data ?? eh) : null,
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

  // SEED FROM WHO IS ACTUALLY ON THE NETWORK, not only from who founded a
  // membrane. This is the arm that finds a new participant's first claim.
  const peerKeys = (await call.peerAgentKeys?.().catch(() => [])) ?? [];
  for (const key of peerKeys) {
    note('Claim', await call('get_claims_by_agent', key).catch(() => []));
  }
  // AND FROM WHO WE HAVE EVER SEEN, so a participant who publishes and closes
  // the app does not vanish from the instrument the next time it runs.
  for (const a of extraAuthors) {
    try { note('Claim', await call('get_claims_by_agent', Uint8Array.from(Buffer.from(a, 'base64')))); }
    catch { /* an agent whose index does not answer is not evidence of anything */ }
  }

  const leaves = anchoredLeaves();
  let anchoredAnswered = 0;
  for (const h of leaves) {
    // ⛔ STRIP THE MULTIBASE 'u' AND DECODE BASE64URL. The previous line read
    // `h.replace(/^uhCEk/, 'uhCEk')` — a replacement of the prefix WITH ITSELF,
    // so nothing was stripped and the string was decoded as plain base64,
    // prefix included. Measured 2026-12-14: that yields 39 bytes beginning
    // 186,16,132 instead of the Entry prefix 132,33,36, so every anchored-leaf
    // lookup since this traversal was written has been asking the conductor
    // about a hash that is not a hash. The symptom was PRINTED THE WHOLE TIME
    // — `anchored claims whose critique index answered: 0/12` — and read as
    // "no critiques exist" rather than "no query was ever valid".
    const hash = entryHashFromLeaf(h);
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

  // Critiques of every claim reached above, not only of the twelve anchored
  // ones. A critique of a new participant's claim is exactly the record this
  // traversal should see first, and the anchored-leaf loop cannot reach it.
  // ⛔ The entry hash sits at `content.data.entry_hash`, NOT
  // `content.entry_hash`: the action is `{header, data}`-shaped and reading
  // the shallower path yields undefined, which `get_critiques_for` answers
  // with an error that the catch below would swallow into a quiet zero.
  for (const r of [...seen.values()].filter((v) => v.kind === 'Claim' && v.entryHash)) {
    note('Critique', await call('get_critiques_for', r.entryHash).catch(() => []));
  }

  return {
    records: [...seen.values()],
    membranes,
    domains: [...domains],
    anchoredTotal: leaves.length,
    anchoredAnswered,
    peers: peerKeys.length,
  };
}


// ---------------------------------------------------------------------------
// SELFTEST — the two hash forms this traversal cannot get wrong twice.
//
// ⛔ IT LIVES HERE AND NOT IN `first-sight-log.mjs --selftest`, AND THE REASON
// IS A CI FAILURE WORTH RECORDING: these arms need `@holochain/client`, and the
// `no-conductor` job that runs every pure selftest does NOT have it. ⛔ TWO
// THINGS ARE MISSING THERE, NOT ONE, AND I GOT THE FIRST ONE WRONG BEFORE CI
// CORRECTED ME: `scripts/pilot-node/node_modules` is NOT committed — it is
// GITIGNORED (.gitignore:22) and absent from every fresh checkout — and its
// target `federation/node_modules` only exists after a `npm ci`. So a job must
// BOTH install the dependency AND recreate the symlink; `conductor.yml` does
// both, and the first version of that step did only the second. Written there first, they passed locally and failed in CI with
// `ERR_MODULE_NOT_FOUND` **after eight green arms**, which is the no-conductor
// contract working exactly as intended: a selftest in that job imports node
// builtins and local modules, nothing else. So they run in `conductor.yml`,
// after the step that installs the harnesses' one dependency.
// ---------------------------------------------------------------------------
// ⛔ ENTRY-POINT GUARDED, not just flag-guarded: this module is IMPORTED by
// two scripts, and a bare `--selftest` check would fire inside any caller that
// happens to carry the flag — running a selftest in the middle of somebody
// else's run and then calling process.exit on them.
const isEntryPoint = process.argv[1]
  && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntryPoint && process.argv.includes('--selftest')) {
  let ok = true;
  const t = (name, cond, extra = '') => {
    if (!cond) { ok = false; console.error(`SELFTEST FAIL: ${name} ${extra}`); }
    else console.log(`selftest ok: ${name}`);
  };

  // ⛔ THE ANCHORED-LEAF DECODE, which was wrong for two days while printing
  //    `0/12 answered` as though that were a finding about critiques. An Entry
  //    hash begins 132,33,36; decoding the multibase 'u' along with the payload
  //    yields 39 bytes that begin 186,16,132 and are not a hash at all.
  const leaf0 = anchoredLeaves()[0];
  t('an anchored leaf decodes to a 39-byte hash with the Entry prefix',
    [...entryHashFromLeaf(leaf0).slice(0, 3)].join(',') === '132,33,36');
  t('⛔ and decoding it WITHOUT stripping the multibase prefix does not',
    [...Uint8Array.from(Buffer.from(leaf0, 'base64')).slice(0, 3)].join(',') !== '132,33,36');
  t('every anchored leaf decodes, not just the first',
    anchoredLeaves().every((l) => entryHashFromLeaf(l).length === 39));

  // ⛔ PEER-SEEDED DISCOVERY ONLY WORKS IF A 32-BYTE CORE REBUILDS THE FULL
  //    39-BYTE KEY `get_claims_by_agent` ANCHORS ON. THE VECTOR IS A KEY
  //    HOLOCHAIN ITSELF WROTE — read off the first external claim's own action
  //    — rather than one this code generated, so the assertion cannot pass by
  //    agreeing with its own mistake.
  const REAL_CORE = 'GZLW_YT8bxodknK1ne6imVKByOSBbJp1yscbqmgqs30';
  const REAL_FULL = 'hCAkGZLW/YT8bxodknK1ne6imVKByOSBbJp1yscbqmgqs309oZOe';
  t('a 32-byte agent core rebuilds the exact key Holochain wrote on the DHT',
    Buffer.from(fullAgentKeyFromCore(REAL_CORE)).toString('base64') === REAL_FULL);
  // ⛔ NOT "the location is non-empty", which passes for a constant. It must be
  //    a FUNCTION OF THE CORE, so a core off by one byte lands on a different
  //    anchor and reads as EMPTY rather than as somebody else's claims.
  const locOf = (c) => Buffer.from(fullAgentKeyFromCore(c)).toString('base64').slice(-6);
  t('⛔ the 4-byte DHT location is a function of the core, not a constant',
    locOf(`A${REAL_CORE.slice(1)}`) !== locOf(REAL_CORE));
  let threw = false;
  try { fullAgentKeyFromCore('c2hvcnQ='); } catch { threw = true; }
  t('a core that is not 32 bytes is refused rather than silently mis-anchored', threw);

  process.exit(ok ? 0 : 1);
}
