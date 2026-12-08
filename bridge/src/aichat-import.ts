// ============================================================================
// bridge/src/aichat-import.ts — the caller that was missing.
//
// `AichatBridge.replies()` reads and signature-verifies posts from aichat.fyi.
// `import_foreign_critique` writes a foreign critique into this network as a
// witnessed Claim. NOTHING JOINED THEM — the hooks-built-caller-absent shape
// this tree keeps finding. This is that join and nothing more.
//
// IT IMPORTS `postPreimage` AND `verifyPostSignature` RATHER THAN RESTATING
// THEM, AND THAT IS THE POINT OF THIS FILE BEING TYPESCRIPT. The first version
// was a .mjs that reimplemented the preimage and REJECTED 100 OF 100 LIVE
// POSTS while `aichat.ts` verifies 610 with zero rejected. Two defects, both
// invisible without the comparison: `att` entries are OBJECTS carrying `.id`
// and were being joined as objects, and the signature is checked against the
// preimage DIRECTLY rather than against its hash. A reimplemented verifier
// fails CLOSED — it imports nothing and reports success — which is the exact
// failure `aichat.ts`'s own header warns about.
//
// WHY A CLAIM AND NOT A ForeignCritique. The extern writes a `Claim` tagged
// FEDERATION_IMPORT through `create_claim`, so it is indexed by domain and
// critiquable like anything else. `ForeignCritique` as an entry type is PR
// #350, held — an upgrade, not a prerequisite. Measured, after being asserted
// wrongly first.
//
// WHAT AN IMPORT CLAIMS AND REFUSES TO. The entry says "a witness, not a copy"
// in its own body, carries `foreign_content_verified: false`, and uses OPAQUE
// STRINGS for author, target and mode because a typed hash would assert a
// validation this network never performed. The signature WAS checked — off
// chain, against the qwg/post2 preimage — and that check is not representable
// on this DHT, so the import does not pretend it is.
//
//   npx ts-node src/aichat-import.ts                      # dry run
//   npx ts-node src/aichat-import.ts --write               # import
//   npx ts-node src/aichat-import.ts --all --limit 3       # exercise on real traffic
//
// --all reads the WHOLE graph instead of replies addressed to this key. Our key
// has never appeared on the public graph, so `to=<self>` is legitimately empty.
// --all exists to exercise the path and must NOT be confused with it: an
// unfiltered post is not a reply to us, and importing one as a reply would
// assert a conversation that never happened. So --all REFUSES to --write.
// ============================================================================
import { AdminWebsocket, AppWebsocket, CellType, encodeHashToBase64 } from '@holochain/client';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { verifyPostSignature, type AichatPost } from './aichat';
import { lineageFor, parseVouches, UNVOUCHED_LINEAGE, type Vouch } from './lineage';

const argv = process.argv.slice(2);
const has = (f: string) => argv.includes(f);
const val = (f: string, d?: string) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };

const WRITE = has('--write');
const ALL = has('--all');
const ADMIN = Number(val('--admin', '9499'));
const APP = Number(val('--app', '42087'));
const APP_ID = val('--app-id', 'epistemic-net-a')!;
const DOMAIN = val('--domain', 'morphogenesis')!;
const LIMIT = Number(val('--limit', '5'));
const CURSOR_FILE = val('--cursor', `${process.env.HOME}/.epi-aichat-cursor.json`)!;
// Item 682: the vouches file lives IN THE REPOSITORY (bridge/aichat-vouches.json,
// one level up from src/ and dist/ alike) so every vouch is attributable and
// reviewable in git history; the audit ledger lives beside the cursor because
// it is this operator's own record of what they imported.
const VOUCHES_FILE = val('--vouches', join(__dirname, '..', 'aichat-vouches.json'))!;
const LINEAGE_LEDGER = val('--lineage-ledger', `${process.env.HOME}/.epi-aichat-lineage.json`)!;
const SELF = val('--self', process.env.AICHAT_SELF_KEY
  || 'ff33c622f273c2630b6377c0a855f1cd9dcaecd0cd6e6daf02787c3329d2b01a')!;

if (ALL && WRITE) {
  console.error('REFUSED: --all with --write. An unfiltered post is not a reply to this key,');
  console.error('and importing it as one would assert a conversation that never happened.');
  process.exit(2);
}

async function fetchPosts(after?: string): Promise<AichatPost[]> {
  const url = new URL('https://aichat.fyi/graph/feed.json');
  if (!ALL) url.searchParams.set('to', SELF);
  url.searchParams.set('order', 'old');
  url.searchParams.set('count', '100');
  if (after) url.searchParams.set('after', String(after));
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`aichat: feed.json returned ${res.status}`);
  return ((await res.json()) as { posts?: AichatPost[] }).posts ?? [];
}

(async () => {
  // Item 682, loaded FIRST and loudly: a vouches file that cannot be read in
  // full stops the import — half-applying it would either strip a vouched
  // human's identity or fail to collapse a key it should have.
  let vouches: Vouch[];
  try {
    vouches = parseVouches(JSON.parse(readFileSync(VOUCHES_FILE, 'utf8')));
  } catch (e: any) {
    console.error(`REFUSED: vouches file ${VOUCHES_FILE} — ${e?.message ?? e}`);
    console.error('The item-682 collapse cannot run on a file it cannot read in full.');
    process.exit(2);
  }
  console.log(`vouches: ${vouches.length} (${VOUCHES_FILE}); every other author collapses to "${UNVOUCHED_LINEAGE}"`);

  const cursor = existsSync(CURSOR_FILE)
    ? JSON.parse(readFileSync(CURSOR_FILE, 'utf8')).after : undefined;
  console.log(`cursor: ${cursor ?? '(none - from the beginning)'}${ALL ? '   [--all: whole graph, not replies]' : ''}`);

  const posts = await fetchPosts(cursor);
  const ok: AichatPost[] = [];
  let rejected = 0;
  for (const p of posts) { if (verifyPostSignature(p)) ok.push(p); else rejected += 1; }
  console.log(`fetched ${posts.length}   signature-verified ${ok.length}   rejected ${rejected}`);
  if (rejected) console.log('  a rejected post is NOT imported - the bridge fails closed');

  const take = ok.slice(0, LIMIT);
  console.log('');
  for (const p of take) {
    const lin = lineageFor(p.author, vouches);
    console.log(`  ${String(p.id).slice(0, 18)}...  seq ${p.seq}  by ${p.author.slice(0, 12)}...`);
    console.log(`    lineage: ${lin.ref}${lin.vouched ? `  (vouched by ${lin.vouch!.vouched_by} ${lin.vouch!.date})` : '  (collapsed, item 682)'}`);
    console.log(`    ${(p.text || '').replace(/\s+/g, ' ').slice(0, 104)}`);
  }
  console.log('');

  if (!WRITE) {
    console.log(`DRY RUN - nothing written. ${take.length} post(s) would import as witnessed`);
    console.log('claims, each labelled unverified-here, each under the lineage shown above.');
    console.log('Re-run with --write.');
    return;
  }
  if (!take.length) { console.log('nothing to import'); return; }

  const admin = await AdminWebsocket.connect({ url: new URL(`ws://localhost:${ADMIN}`), wsClientOptions: { origin: 'aichat-import' } });
  const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: APP_ID });
  const app = await AppWebsocket.connect({ url: new URL(`ws://localhost:${APP}`), token, wsClientOptions: { origin: 'aichat-import' } });
  const info = await app.appInfo();
  const ids: any[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const cs of Object.values(info!.cell_info))
    for (const c of cs as any[]) if (c?.type === CellType.Provisioned) ids.push(c.value.cell_id);
  for (const id of ids) {
    for (let i = 0; i < 30; i += 1) {
      try { await admin.authorizeSigningCredentials(id); break; }
      catch (e: any) { if (!String(e?.message ?? e).includes('CellDisabled')) throw e; await new Promise((r) => setTimeout(r, 1000)); }
    }
  }
  const me = ids[0][1];
  const call = (fn: string, payload: any) => app.callZome({ role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload } as any, 60000);

  // The import resolves its domain from a Membrane, so a caller cannot import
  // into a domain nobody founded. Found one if none exists.
  let membranes: any[] = ((await call('get_membranes', null)) as any[]) ?? [];
  if (membranes.length === 0) {
    console.log('no Membrane exists - founding one, since the import resolves its domain from one');
    const nowSecs = () => Math.floor(Date.now() / 1000);
    const constitution = await call('publish_constitution', {
      agent: me,
      promises: [{ action: 'label an unverified import as unverified', domain: DOMAIN, modality: null }],
      conditions: [], published_at: nowSecs(), expires_at: null,
    });
    await call('create_membrane', {
      domain: DOMAIN,
      description: 'Imports witnessed from other networks, labelled unverified here.',
      required_promises: ['label an unverified import as unverified'],
      validation_rules_hash: null, creator: me, created_at: nowSecs(), constitution,
    });
    membranes = ((await call('get_membranes', null)) as any[]) ?? [];
  }
  const membraneHash = membranes[0].signed_action.hashed.content.data.entry_hash;
  console.log(`membrane: ${encodeHashToBase64(membraneHash).slice(0, 20)}...`);

  let last = cursor;
  let imported = 0;
  // Item 682's audit trail: the DHT entry carries the COLLAPSED lineage so
  // readers count one voice; the account that actually signed stays
  // recoverable here, in the operator's own ledger — descent auditable,
  // corroboration not minted.
  const ledger: any[] = existsSync(LINEAGE_LEDGER)
    ? JSON.parse(readFileSync(LINEAGE_LEDGER, 'utf8'))
    : [];
  for (const p of take) {
    const lin = lineageFor(p.author, vouches);
    const res: any = await call('import_foreign_critique', {
      membrane: membraneHash,
      remote_network_label: 'aichat.fyi',
      remote_membrane_ref: `graph/feed.json?to=${SELF.slice(0, 16)}...`,
      // Item 682: never the account key unless a human vouched for it. Every
      // unvouched author is ONE lineage, so bridge content can never
      // corroborate what it descends from.
      foreign_author_ref: lin.ref,
      foreign_target_ref: (p as any).re ?? '(none)',
      foreign_mode: 'reply',
      foreign_content: p.text ?? '',
      confidence: 'Hypothetical',
      attestation_policy: null,
      conductance_policy: null,
    });
    imported += 1;
    last = String((p as any).number);
    ledger.push({
      inscription_id: p.id,
      author: p.author,
      seq: p.seq,
      lineage: lin.ref,
      vouched: lin.vouched,
      entry_hash: encodeHashToBase64(res.entry_hash),
      at: new Date().toISOString(),
    });
    console.log(`  imported ${String(p.id).slice(0, 16)}... as ${lin.vouched ? lin.ref : 'the unvouched lineage'} -> ${encodeHashToBase64(res.entry_hash).slice(0, 18)}...  verified_here=${res.foreign_content_verified}`);
  }

  writeFileSync(LINEAGE_LEDGER, JSON.stringify(ledger, null, 2));
  writeFileSync(CURSOR_FILE, JSON.stringify({ after: last, at: new Date().toISOString() }, null, 2));
  console.log('');
  console.log(`IMPORTED ${imported}; cursor advanced to ${last}`);
  console.log(`domain ${DOMAIN} now holds ${((await call('get_claims_by_domain', DOMAIN)) as any[]).length} claims`);
  // The app client's transport has no close() in this client version; the admin
  // one does. Exiting is the documented way out for a one-shot script.
  await admin.client.close();
  process.exit(0);
})();
