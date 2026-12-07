// ============================================================================
// scripts/publish/found-membrane.mjs — found the FIRST Membrane, once.
//
// IT WRITES TWO PERMANENT ENTRIES AND A LINK. The protocol has no delete — not
// unexposed, absent from the integrity zome — so this cannot be undone, edited
// or hidden afterwards. What it commits:
//
//   1. a Constitution  — the founder's own promises, in their key, for ever
//   2. a Membrane      — domain, description, required_promises, pointing at (1)
//   3. a MembraneRegistry link, which is what `get_membranes` reads
//
// SO THE SAME THREE REFUSALS AS publish-one-claim.mjs:
//   1. --dry contacts no conductor and is the DEFAULT. Writing needs --write.
//   2. It will not touch the pilot without being told twice: --live needs
//      PUBLISH_LIVE_ACK=yes AND explicit --admin/--app.
//   3. It prints the exact entries and waits for nothing — read the dry run
//      before you pass --write, because there is no undo afterwards.
//
// AND ONE REFUSAL THE CLAIM PUBLISHER DOES NOT NEED: this script REFUSES TO
// RUN IF A MEMBRANE ALREADY EXISTS. Founding is a once-per-domain act and a
// second one is not a correction, it is a permanent duplicate that
// `get_membranes` will return for ever beside the first.
//
// WHY `morphogenesis` IS NOT A CHOICE. The four richest reads —
// `get_discourse_health`, `get_standing`, `get_foreign_imports`,
// `get_membrane_claims` — each open with `get(payload.membrane)` and then
// resolve claims by the membrane's OWN `domain` field. The twelve published
// claims are in `morphogenesis`. A membrane founded on any other domain leaves
// all four returning nothing for them, which is the state this founding exists
// to end (open-work row 7.51).
//
// ⛔ `required_promises` IS A DECLARATION AND NOT A GATE, MEASURED BEFORE THIS
// WAS WRITTEN. It is read in exactly two places: the non-empty check
// (`coordinator:2373`, `integrity:2031`) and the N4L export (`coordinator:194`,
// rendering each as `requires promise`). **`join_membrane` creates its link
// without consulting it** (`coordinator`, the `AgentToMembrane` create_link),
// so nothing refuses a member who promises none of it. That is the
// declared-and-unread shape this repository has now found four times (7.25,
// 1.12, 1.24, and this). The strings below are therefore worded as what
// members are ASKED to hold themselves to, never as what the network enforces
// — writing "members must…" would be committing a permanent entry that
// describes a check nothing performs.
//
// Usage:
//   node scripts/publish/found-membrane.mjs            # dry run, the default
//   node scripts/publish/found-membrane.mjs --write    # to nodeA
// ============================================================================
import { AdminWebsocket, AppWebsocket, CellType, encodeHashToBase64 } from '@holochain/client';

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };
const WRITE = has('--write');
const LIVE = has('--live');

// ── THE DOMAIN ──────────────────────────────────────────────────────────────
const DOMAIN = 'morphogenesis';

// ── THE CONSTITUTION ────────────────────────────────────────────────────────
// The founder's own promises. EACH ONE DESCRIBES SOMETHING THIS CORPUS
// DEMONSTRABLY ALREADY DOES, because a promise is permanent and a promise to
// start doing something is the easiest kind to break. Evidence for each is in
// the comment beside it; none of them is aspirational.
const PROMISES = [
  {
    // Every one of the twelve published claims carries `assisted:claude`.
    action: 'label a claim that was drafted with AI assistance as assisted',
    domain: DOMAIN,
    modality: null,
  },
  {
    // Measured on the live network: two claims each carry a retraction, and
    // each retraction names its replacement. The protocol has no delete, so
    // this is the only honest correction mechanism and it is in use.
    action: 'retract by publishing a replacement and naming it, never by deleting',
    domain: DOMAIN,
    modality: null,
  },
  {
    // Row 8.125, 2026-12-05: a measurement of external software written in the
    // present tense asserted a fact about v0.9.0 for five weeks after v0.9.5
    // shipped, and no gate here could see it. This is that lesson as a promise.
    action: 'state the revision or date a measurement was taken at',
    domain: DOMAIN,
    modality: null,
  },
  {
    // The anchor audit (docs/anchor-classes.md) refuses to emit a credibility
    // score because the quantity is not computable from this system's inputs.
    action: 'publish no score, ranking or total this protocol cannot compute',
    domain: DOMAIN,
    modality: null,
  },
];

// Conditions are a real field and an empty list is honest: no promise above is
// scoped to a condition, and inventing one to look thorough would be a
// permanent entry describing a qualification nobody intends.
const CONDITIONS = [];

// ── THE MEMBRANE ────────────────────────────────────────────────────────────
const DESCRIPTION =
  'Absolute size specification in biological tissue: whether anything in an '
  + 'organism carries the dimension of length, covaries with its global extent, '
  + 'and lies beyond its own genetic reach. The claims here are the negative '
  + 'result and the structure of its argument, not a mechanism.';

// Worded as what members are ASKED to hold to — see the header: nothing
// enforces these, and a permanent entry must not describe a check that does
// not run.
const REQUIRED_PROMISES = [
  'Label AI-assisted drafting as assisted.',
  'Correct by publishing a replacement and naming it in a retraction, not by abandoning the claim.',
  'Give a measurement the date or revision it was taken at.',
  'Say what a figure does not establish, beside what it does.',
];

// ── PRINT, ALWAYS, BEFORE ANYTHING ELSE ─────────────────────────────────────
const wrap = (s, w = 76) => s.replace(new RegExp(`(.{1,${w}})(\\s|$)`, 'g'), '  $1\n').trimEnd();
console.log(`FOUND A MEMBRANE — domain "${DOMAIN}"`);
console.log('');
console.log('CONSTITUTION (permanent, in the founder\'s key)');
PROMISES.forEach((p, i) => console.log(`  promise ${i + 1}: ${p.action}`));
console.log(`  conditions: ${CONDITIONS.length === 0 ? '(none)' : CONDITIONS.length}`);
console.log('');
console.log('MEMBRANE (permanent)');
console.log(`  domain: ${DOMAIN}`);
console.log('  description:');
console.log(wrap(DESCRIPTION));
console.log('  required_promises — ASKED OF MEMBERS, ENFORCED BY NOTHING:');
REQUIRED_PROMISES.forEach((p) => console.log(wrap(`- ${p}`)));
console.log('');
console.log('THIS CANNOT BE UNDONE. There is no delete in the protocol.');
console.log('');

if (!WRITE) {
  console.log('DRY RUN — no conductor contacted, nothing written.');
  console.log('Read the above, then re-run with --write to commit it permanently.');
  process.exit(0);
}

// ── CONNECT ─────────────────────────────────────────────────────────────────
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
  : { name: 'nodeA', admin: Number(val('--admin', '9499')), app: null, appId: val('--app-id', 'epistemic-net-a') };

console.log(`writing to ${node.name} (admin :${node.admin}, ${node.appId})`);

const admin = await AdminWebsocket.connect({
  url: new URL(`ws://localhost:${node.admin}`), wsClientOptions: { origin: 'found-membrane' },
});
const port = node.app ?? (await admin.listAppInterfaces())[0]?.port;
if (!port) { console.error('REFUSED: no app interface on that conductor.'); process.exit(2); }
const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: node.appId });
const app = await AppWebsocket.connect({
  url: new URL(`ws://localhost:${port}`), token, wsClientOptions: { origin: 'found-membrane' },
});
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
const call = (fn, payload) => app.callZome(
  { role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload }, 60000,
);

// ── REFUSE A SECOND FOUNDING ────────────────────────────────────────────────
// Checked against the network rather than assumed: founding twice leaves two
// permanent Membranes that `get_membranes` returns for ever, and the second is
// not a correction because the first cannot be removed.
const existing = (await call('get_membranes', null)) ?? [];
if (existing.length > 0) {
  console.error(`REFUSED: ${existing.length} Membrane(s) already exist on ${node.appId}.`);
  console.error('Founding is once per network. A second is a permanent duplicate, not a fix.');
  await app.client.close(); await admin.client.close();
  process.exit(2);
}

// ⛔ SECONDS, NOT MICROSECONDS — SPEC §5.23, and the first draft of this file
// had it wrong. The §5.23 table splits the protocol's time fields in two:
// `Claim.timestamp` and its nine siblings are MICROSECONDS, but
// `Constitution.published_at`, `Constitution.expires_at` and
// `Membrane.created_at` are SECONDS, because three reads already assume it —
// `get_agent_constitution` drops an expired Constitution by comparing against
// `sys_time().as_seconds_and_nanos().0`, and `mobile-ui` renders
// `constitution.published_at * 1000` as a date.
//
// Copying `Date.now() * 1000` from publish-one-claim.mjs (which is right FOR A
// CLAIM) would have written both fields 1e6 too large, permanently: a date
// around 55 million years hence. It would not have thrown, it would not have
// been dropped as expired, and the dry run does not print timestamps — so
// nothing here would have caught it. `bridge/src/aichat-import.ts:127` has it
// right with `nowSecs()`, which is what found the error.
const nowSecs = () => Math.floor(Date.now() / 1000);

// publish_constitution returns the Constitution's ACTION hash, which is what
// Membrane.constitution is typed as and what create_membrane re-reads to check
// the constitution is the creator's own.
const constitutionHash = await call('publish_constitution', {
  agent: me,
  promises: PROMISES,
  conditions: CONDITIONS,
  published_at: nowSecs(),
  expires_at: null,
});
console.log(`constitution: ${encodeHashToBase64(constitutionHash)}`);

const membraneHash = await call('create_membrane', {
  domain: DOMAIN,
  description: DESCRIPTION,
  required_promises: REQUIRED_PROMISES,
  validation_rules_hash: null,
  creator: me,
  created_at: nowSecs(),
  constitution: constitutionHash,
});
console.log(`membrane:     ${encodeHashToBase64(membraneHash)}`);

// ── READ IT BACK, because a write that is not read back is a hope ───────────
const after = (await call('get_membranes', null)) ?? [];
console.log(`get_membranes now returns ${after.length}`);

await app.client.close();
await admin.client.close();
console.log('');
console.log('Done. The four membrane-gated reads can now resolve for this domain.');
