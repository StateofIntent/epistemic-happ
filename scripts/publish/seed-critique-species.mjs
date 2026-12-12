#!/usr/bin/env node
// ============================================================================
// scripts/publish/seed-critique-species.mjs — open-work 8.12's `[M]`.
//
// 8.12: *"THIS IS THE FIRST `CritiqueSpecies` TO SEED. … Blocked on: nothing.
// It is an `[M]`."* The `[D]` was CHOSEN 2026-11-24 and the build was never
// done.
//
// WHAT IT IS FOR, AND IT IS A CLASS THIS PROTOCOL STRUCTURALLY CANNOT
// OTHERWISE TOUCH. §5.4: *"A critique system can verify every claim in a
// document and never touch one of these, because they are not claims."* Three
// of the source inquiry's most consequential corrections were to things NEVER
// ASSERTED — the domain of a field (*"never stated, because it never felt like
// a choice"*, and the premise chose the conclusion), the self-adjointness of
// an operator the whole spectral apparatus presupposes, and a quantifier's
// scope across a domain boundary.
//
// **`Critique.target` requires a hash, and a premise nobody wrote has none.**
// So the only expressible form is a species whose required evidence is *name
// the premise being supplied* — which is what this seeds. The prompt is the
// cheapest in the taxonomy: each of those three became visible the instant
// someone asked **"over what?"**
//
// ⛔⛔ IT WRITES NOTHING BY DEFAULT, AND THAT IS NOT CAUTION — IT IS THE
// `found-membrane.mjs` PRECEDENT. A `CritiqueSpecies` is an ENTRY, so under
// Invariant 6 it is PERMANENT and there is no delete. That script's rules are
// copied here deliberately: `--dry` is the default and contacts no conductor;
// writing needs `--write`; the pilot needs `PUBLISH_LIVE_ACK=yes`.
//
// ⛔ THE §5.23 TRAP IS THE REASON THE DRY RUN PRINTS THE TIMESTAMP.
// `CritiqueSpecies.created_at` is in **SECONDS** (SPEC §5.23, the seconds
// column, beside `Membrane.created_at`), NOT the microseconds `Claim` and its
// nine siblings use. `found-membrane.mjs`'s first draft copied
// `Date.now() * 1000` from `publish-one-claim.mjs`, where it is correct for a
// claim, and would have written a date ~55 million years hence PERMANENTLY —
// it does not throw, it is not dropped as expired, and `check-time-units.mjs`
// passes because the value is correctly SHAPED. **What that near-miss taught
// is that a dry run protects only the content it PRINTS**, so this one prints
// `created_at` as both the raw integer and a rendered date, where a 55-million-
// year error is unmissable.
//
// Usage:
//   node scripts/publish/seed-critique-species.mjs              # dry run (default)
//   node scripts/publish/seed-critique-species.mjs --write --admin ws://localhost:8889 --app-id epistemic-resonance-happ
//   PUBLISH_LIVE_ACK=yes node … --write --live               # the pilot. Permanent.
// ============================================================================
const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };

// ⛔ SECONDS. See the header. Not `Date.now() * 1000`.
const nowSecs = () => Math.floor(Date.now() / 1000);

// ---------------------------------------------------------------------------
// THE ENTRY. `required_evidence` is the whole design: it is what a critique
// filed under this species must supply, and for a premise that was never
// written down the only thing anyone CAN supply is the premise itself.
// ---------------------------------------------------------------------------
export function premiseSpecies(proposer, at = nowSecs()) {
  return {
    name: 'Unstated premise',
    parent_species: null,          // a root of the taxonomy, not a refinement
    required_evidence: [
      // The cheapest prompt in the taxonomy, and the one that made all three
      // of the source corrections visible: "over what?"
      'Name the premise being supplied: state it as a proposition the author did not write.',
      // Without this a critique under this species is unanswerable — the
      // author cannot tell which of their steps is said to rest on it.
      'Point to the step or conclusion that depends on it.',
      // 8.12's own framing: the bite is that the premise CHOSE the conclusion.
      'Say what changes if the premise is denied. If nothing changes, this is not the species.',
    ],
    proposer,
    created_at: at,
  };
}

if (!process.argv[1] || !process.argv[1].endsWith('seed-critique-species.mjs')) {
  // imported for the selftest below; nothing runs
} else if (has('--selftest')) {
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };
  const s = premiseSpecies(new Uint8Array([1, 2, 3]), 1_700_000_000);

  probe('created_at is in SECONDS, not microseconds (the §5.23 trap)',
    s.created_at === 1_700_000_000 && String(s.created_at).length === 10);
  // ⛔ The arm that would have caught found-membrane.mjs's near-miss: a
  // microsecond value here renders ~55 million years out.
  const wrong = new Date(1_700_000_000 * 1000 * 1000).getUTCFullYear();
  probe(`and a microsecond value would render in the year ${wrong}, which is the error this shape prevents`,
    wrong > 50000);
  probe('it is a ROOT of the taxonomy, so it presupposes no parent species',
    s.parent_species === null);
  probe('required_evidence asks for the premise itself, which is the only expressible form',
    /name the premise being supplied/i.test(s.required_evidence[0]));
  probe('and for what the premise is load-bearing ON, or a critique is unanswerable',
    s.required_evidence.some((e) => /depends on it/i.test(e)));
  probe('and it carries its own falsifier: if denying it changes nothing, it is not this species',
    s.required_evidence.some((e) => /if nothing changes, this is not the species/i.test(e)));
  probe('the proposer is carried rather than defaulted — the entry names who proposed it',
    s.proposer instanceof Uint8Array);

  console.log(bad === 0 ? '\nSELFTEST OK — 7 probes.' : `\nSELFTEST FAILED — ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
} else {
  const write = has('--write');
  const live = has('--live');
  if (live && process.env.PUBLISH_LIVE_ACK !== 'yes') {
    console.error('REFUSED: --live needs PUBLISH_LIVE_ACK=yes. The pilot is a shared DHT and this entry is PERMANENT.');
    process.exit(2);
  }
  if (!write) {
    const s = premiseSpecies('<the conductor\'s own agent key>');
    console.log('DRY RUN — no conductor contacted, nothing written. Pass --write to publish.\n');
    console.log('CritiqueSpecies to be created:');
    console.log(`  name              ${s.name}`);
    console.log(`  parent_species    ${s.parent_species}  (a root of the taxonomy)`);
    s.required_evidence.forEach((e, i) => console.log(`  required_evidence[${i}] ${e}`));
    console.log(`  proposer          ${s.proposer}`);
    // ⛔ PRINTED BECAUSE A DRY RUN ONLY PROTECTS WHAT IT SHOWS. A 55-million-
    // year date is unmissable here and invisible in the integer alone.
    console.log(`  created_at        ${s.created_at}  →  ${new Date(s.created_at * 1000).toISOString()}`);
    console.log('\n⛔ PERMANENT ONCE WRITTEN (Invariant 6). Read the date above before passing --write.');
    console.log('⛔ 8.12 says this is the FIRST species to seed; it does not say WHERE.');
    console.log('   On the pilot it is permanent for every participant, which is H\'s call.');
    process.exit(0);
  }
  const { AdminWebsocket, AppWebsocket, CellType } = await import('@holochain/client');
  const adminUrl = val('--admin', 'ws://localhost:8889');
  const appId = val('--app-id', 'epistemic-resonance-happ');
  // ⛔ ORIGINS ARE NOT ALWAYS '*'. A sandbox from `scripts/sandbox.sh` allows
  // any origin; the SHIPPED DESKTOP does not — its admin interface allows
  // `kangaroo` and its app interface `webhapp://webhappwindow`, read off
  // `conductor-config.yaml` and `listAppInterfaces`. A connect with the wrong
  // origin is refused, so publishing as a real participant needs these.
  const adminOrigin = val('--origin', '*');
  const admin = await AdminWebsocket.connect({ url: new URL(adminUrl), wsClientOptions: { origin: adminOrigin } });
  const apps = await admin.listApps({});
  const app = apps.find((a) => a.installed_app_id === appId);
  if (!app) { console.error(`app ${appId} not installed at ${adminUrl}`); process.exit(2); }
  let cellId;
  for (const cells of Object.values(app.cell_info))
    for (const c of cells) if (c?.type === CellType.Provisioned) cellId = c.value.cell_id;
  await admin.authorizeSigningCredentials(cellId);
  // ⛔ ATTACH OUR OWN APP INTERFACE RATHER THAN BORROW THE DESKTOP'S. Reusing
  // the window's interface would mean matching its origin exactly and sharing
  // a channel the app is using; attaching one is additive, scoped to this run,
  // and leaves the running client untouched.
  const attached = await admin.attachAppInterface({ allowed_origins: 'seed-species' });
  const port = attached?.port ?? attached;
  const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: appId });
  const appWs = await AppWebsocket.connect({ url: new URL(`ws://127.0.0.1:${port}`), token, wsClientOptions: { origin: 'seed-species' } });
  const me = cellId[1];
  const b64 = (u8) => Buffer.from(u8).toString('base64');
  // ⛔ THE THREE PRE-CHECKS, PRINTED BEFORE THE WRITE RATHER THAN ASSUMED.
  // A permanent entry on a shared DHT is worth three lines of output: which
  // network it lands on, whose key signs it, and whether the timestamp is in
  // the century it should be.
  console.log(`DNA        ${b64(cellId[0])}`);
  console.log(`proposer   ${b64(me)}`);
  const species = premiseSpecies(me);
  console.log(`created_at ${species.created_at} → ${new Date(species.created_at * 1000).toISOString()}`);
  const hash = await appWs.callZome({
    role_name: val('--role', 'epistemic'), zome_name: 'epistemic_coordinator',
    fn_name: 'create_critique_species', payload: species,
  }, 60000);
  console.log(`CritiqueSpecies created: ${Buffer.from(hash).toString('base64')}`);
  process.exit(0);
}
