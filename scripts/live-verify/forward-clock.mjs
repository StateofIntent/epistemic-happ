#!/usr/bin/env node
// ============================================================================
// scripts/live-verify/forward-clock.mjs — the hinge rows 8.82 and 8.83 both
// say is unmeasured.
//
// DOES ANYTHING CAP A *FORWARD*-DATED ACTION TIMESTAMP?
//
// WHY THIS IS NOT clock-skew-reveal.mjs. That file moved the authoring
// conductor's clock BACKWARDS and settled SPEC §5.22's question about
// `reveal_deadline`: a window that has passed in real time can be re-entered,
// permanently and indistinguishably. It has only ever been run backwards. Two
// rows filed on 2026-12-01 turn on the opposite direction and neither may
// state its conclusion without this run:
//
//   8.82  `compute_effective_conductance` decays on `now_secs - created_at_secs`
//         where `created_at_secs` is the CreateLink action's OWN timestamp and
//         `now_secs` is the READING agent's `sys_time()`. `decay_factor`
//         returns exactly 1.0 for `elapsed <= 0`, justified in its comment as
//         clock skew — correct for skew, PERMISSIVE for a forward stamp, which
//         would not begin to decay until wall-clock time reached it.
//
//   8.83  Four of the five rate limits compute `window_start =
//         action.timestamp() - WINDOW` (`dna/integrity/src/lib.rs:2490`,
//         `:1816`, `:1965`, `:2591`) and then count the author's own prior
//         actions on `a.timestamp() >= window_start` walking back from the
//         author's own `prev_action`. BOTH SIDES ARE AUTHOR-SUPPLIED. An
//         author who stamps forward does not wait out the window — they move
//         it, and their own honest history falls out the back of it.
//
// Neither row's arithmetic is in doubt; both are read off source. What is in
// doubt is whether the HOST permits the stamp at all. SPEC §5.22 measured the
// past and names countersigning's `SESSION_TIME_FUTURE_MAX` as the one
// exception it found; the integrity zome contains no future-time check at all
// (grepped: the only `future` is `reveal_deadline`'s own doc comment). So the
// cap, if there is one, is in the conductor, and only a run can find it.
//
// THE PHASES, ordered so the clock only ever moves FORWARD — a committed
// action sets a monotonic floor (`check_prev_timestamp`, t2 >= t1), so a phase
// that needs an earlier stamp must run before one that needs a later one.
//
//   A  offset -30d   seed a claim and one critique. The critique is the only
//                    path to a SynapticLink, so this is also L_old.
//   B  offset +0     read L_old's effective conductance.            ASSERTION
//                    One half-life (30d) behind, base 1.0, so ~0.5. This is
//                    the control: it fails if decay is absent, and it proves
//                    the reader's clock is what drives the subtraction.
//   C  offset +0     critiques until refused.                       ASSERTION
//                    Exactly 20, refused by the Critique budget — reproduces
//                    friction-limits.mjs in this process, which is what makes
//                    phase D a one-variable change. Phase A's critique is 30
//                    days back and must NOT count against this hour.
//   D  offset +7200  the refused critique, retried unchanged.      MEASUREMENT
//                    Two hours past a 3600s window. The author has not waited;
//                    the author has restamped. Both branches hand-written.
//                    TWO LAYERS COUNT HERE AND BOTH ARE AUTHOR-SUPPLIED: the
//                    coordinator's `check_critique_friction` counts back from
//                    its own `sys_time()`, and validation counts back from
//                    `action.timestamp()`. An ACCEPT means both passed; a
//                    REFUSAL names which one fired, which is why the message
//                    is printed in full rather than tested for a substring.
//   E  offset +30d   a claim and a critique, 30 days ahead.        MEASUREMENT
//                    Accepted at all? And L_future's stamp is what phase F
//                    reads back.
//   F  offset +0     THE HINGE, QUANTITATIVE. With the clock honest again,
//                    read the forward claim's own action timestamp and
//                    subtract real now. If it is ~30 days ahead, nothing
//                    capped it. Then L_future's conductance, L_old's again,
//                    and an honest commit — which must now be refused by SYS
//                    monotonicity, because that refusal is independent
//                    evidence the forward stamp really is the chain's floor.
//
// WHY F's CONDUCTANCE READ ALONE WOULD NOT DISCRIMINATE, recorded because it
// was the first design here and it is wrong: a link stamped 30 days ahead
// reads 1.0, and a link the host CLAMPED to real time also reads ~1.0, being
// fresh. 1.0 is consistent with both. The discriminating observable is the
// action timestamp itself, which `get_claims_by_domain` returns inside the
// signed action — so the hinge is read off a claim, not off the decay.
//
// ---------------------------------------------------------------------------
// ASSERTIONS vs MEASUREMENTS, because this directory's rule is that only
// assertions can carry negative evidence.
//
// B and C are assertions: they restate properties already verified elsewhere
// (decay in the coordinator's unit tests, the 20/hour limit in
// friction-limits.mjs) and they go red if those properties vanish. D, E and F
// are MEASUREMENTS with both branches written out, exactly as
// clock-skew-reveal.mjs's phase C is — this file exists to record which way
// the protocol behaves, and either way is a finding that lands in a row.
//
// NEGATIVE EVIDENCE: see the NEGATIVE EVIDENCE block below the constants,
// which records what has and has not been watched failing. Do not read a green
// run as more than the block says.
// ---------------------------------------------------------------------------
// Run: scripts/run-clock-skew-probe.sh scripts/live-verify/forward-clock.mjs
// (that wrapper owns the clock; this file cannot be run without it)
// ============================================================================
import { AdminWebsocket, AppWebsocket, CellType } from '@holochain/client';
import { writeFileSync } from 'node:fs';

const ADMIN = Number(process.env.ADMIN_PORT ?? 8889);
const APP = Number(process.env.APP_PORT ?? 8888);
const APP_ID = process.env.APP_ID ?? 'epistemic-resonance-happ';
const TSF = process.env.FAKETIME_TIMESTAMP_FILE;

const DAY = 86_400;
const HALF_LIFE_SECS = 30 * DAY;        // coordinator's CONDUCTANCE_HALF_LIFE_SECS
const CRITIQUE_LIMIT = 20;              // integrity's CRITIQUE_MAX_PER_WINDOW_VALIDATION
const WINDOW_SECS = 3600;               // integrity's CRITIQUE_WINDOW_SECS_VALIDATION

// ---------------------------------------------------------------------------
// NEGATIVE EVIDENCE — what has been watched failing, and what has not.
//
//   NOT YET PROBED as of its first run. Phase B's control is the one worth
//   injecting against: make `decay_factor` return 1.0 unconditionally in
//   `dna/coordinator/src/lib.rs` and phase B must go red while C, D, E and F
//   stay exactly as they were (a coordinator-only change, so the DNA hash does
//   not fork and the rebuild is the short one). Phase C's control is already
//   probed in its own file — friction-limits.mjs records a 25-vs-20 injection
//   that produced two reds — but that is evidence about THAT harness, and this
//   file reproduces the property rather than inheriting the probe.
//
// Fill this in with the result, not with the intention.
// ---------------------------------------------------------------------------

let failures = 0;
const log = (...a) => console.log(...a);
const check = (label, cond, detail) => {
  log(`  ${cond ? 'ok  ' : 'FAIL'}: ${label}`);
  if (!cond) { failures++; if (detail) log(`        ${detail}`); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nowMicros = () => Date.now() * 1000;
const errText = (e) => String(e?.data?.data ?? e?.message ?? e);

// Move BOTH clocks. FAKETIME_NO_CACHE=1 means the next clock_gettime in either
// process re-reads this file, so there is nothing to wait for beyond the write.
function setOffset(spec) {
  if (!TSF) throw new Error('FAKETIME_TIMESTAMP_FILE is not set — run this through scripts/run-clock-skew-probe.sh');
  writeFileSync(TSF, spec);
}

// The signed action's own fields, AND THEY ARE IN TWO DIFFERENT HALVES, which
// is what this probe's first run found. An Action decodes as
//
//   { header: { author, timestamp, action_seq, prev_action },
//     data:   { type, entry_type, entry_hash } }
//
// — the shape `discourse-readings.mjs:266` documents, where it was learned the
// same way (its first version read `undefined` and threw). So the TIMESTAMP is
// in `header` and the ENTRY HASH is in `data`, and the single helper that used
// to serve both could only ever be right about one of them: it returned
// `content.data ?? content` and asserted a `timestamp` on it, so it threw on
// the entry-hash call sites it was correct for. The two halves are now two
// functions, each asserting the field IT needs, so a client upgrade that moves
// either one produces a wrong-shape error naming which half moved rather than
// `undefined` arithmetic downstream.
function actionHalf(record, half, field) {
  const content = record?.signed_action?.hashed?.content;
  const h = content?.[half];
  if (!h || h[field] === undefined) {
    throw new Error(`cannot read \`content.${half}.${field}\` off this record: ${JSON.stringify(content).slice(0, 200)}`);
  }
  return h;
}
const actionData = (record) => actionHalf(record, 'data', 'entry_hash');
const actionSecs = (record) => Math.floor(Number(actionHalf(record, 'header', 'timestamp').timestamp) / 1e6);

async function connect() {
  const admin = await AdminWebsocket.connect({ url: new URL(`ws://localhost:${ADMIN}`), wsClientOptions: { origin: 'live-verify' } });
  const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: APP_ID });
  const app = await AppWebsocket.connect({ url: new URL(`ws://localhost:${APP}`), token, wsClientOptions: { origin: 'live-verify' } });
  const info = await app.appInfo();
  const ids = [];
  for (const cells of Object.values(info.cell_info))
    for (const c of cells) if (c?.type === CellType.Provisioned) ids.push(c.value.cell_id);
  if (ids.length === 0) throw new Error('no provisioned cell');
  for (const id of ids) {
    for (let i = 0; i < 30; i++) {
      try { await admin.authorizeSigningCredentials(id); break; }
      catch (e) { if (!String(e.message ?? e).includes('CellDisabled')) throw e; await sleep(1000); }
    }
  }
  return {
    me: ids[0][1],
    newAgentKey: () => admin.generateAgentPubKey(),
    call: (fn, payload) => app.callZome({ role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload }, 60000),
  };
}

async function main() {
  let honestAhead = null;
  let tenureAccepted = null, tenureRealSecs = null;
  log('=== rows 8.82 / 8.83: does anything cap a FORWARD-dated action timestamp? ===\n');

  // ⛔ CONNECT UNDER THE BACKDATED CLOCK, NOT AT +0 — AND THIS IS THE THIRD
  // PLACE THE SAME MONOTONIC FLOOR BIT THIS PROBE. `connect()` calls
  // `authorizeSigningCredentials`, and a cap grant is a SOURCE-CHAIN COMMIT:
  // granted at real time it puts the chain's floor at real time, so phase A's
  // -30d stamp is clamped UP to it and the backdate silently does not happen.
  // Two runs reported a 1s and then a 0s delta for a 30-day backdate — the
  // second AFTER the wrapper's INITIAL_OFFSET had correctly moved genesis,
  // which is what isolated the grant as the remaining writer. Everything that
  // commits before the first backdated phase has to be back there with it.
  setOffset(`-${HALF_LIFE_SECS}`);
  await sleep(300);
  const node = await connect();
  log(`  faketime file: ${TSF}`);
  log(`  conductor + probe clock at offset -30d for the signing grant (${new Date().toISOString()})`);
  log(`  — the grant is a chain write, so it must not sit above phase A's stamp\n`);

  const seedClaim = async (domain, content) => {
    await node.call('create_claim', {
      content, domain, author: node.me, timestamp: nowMicros(),
      evidence_hashes: [], confidence: 'Hypothetical', semantic_tags: [], source_mew: null,
    });
    const records = await node.call('get_claims_by_domain', domain);
    if (!Array.isArray(records) || records.length === 0) {
      throw new Error(`SETUP FAILED: get_claims_by_domain("${domain}") came back empty — the zome, not this harness (a stale wasm build looks exactly like this; see friction-limits.mjs)`);
    }
    return records[0];
  };

  const stamp = Date.now();
  const OLD_DOMAIN = `ForwardClockOld${stamp}`;
  const FUTURE_DOMAIN = `ForwardClockFuture${stamp}`;

  // =========================================================================
  log(`--- A. offset -30d: seed a claim and one critique, one half-life back ---`);
  setOffset(`-${HALF_LIFE_SECS}`);
  await sleep(300);
  log(`        probe now believes it is ${new Date().toISOString()}`);

  const oldClaim = await seedClaim(OLD_DOMAIN, 'Backdated target claim for the forward-clock probe.');
  const oldTarget = actionData(oldClaim).entry_hash;
  check('a backdated claim was accepted', !!oldTarget);

  const makeCritique = (target, n) => node.call('create_critique', {
    target, target_type: 'Claim', critique_mode: 'Logical',
    content: `Forward-clock probe critique #${n}.`,
    author: node.me, timestamp: nowMicros(),
    replication_attempted: false, evidence_hashes: [], species: null,
  });

  const oldCritique = await makeCritique(oldTarget, 0);
  check('and so was a critique at that stamp (which is the only path to a SynapticLink)', !!oldCritique);
  const lOld = await node.call('find_synaptic_link', { base: oldTarget, target_action: oldCritique });
  check('its SynapticLink is findable', !!lOld);

  // =========================================================================
  log('\n--- B. CONTROL, offset +0: one half-life of decay must be visible ---');
  setOffset('+0');
  await sleep(300);
  const realNowSecs = Math.floor(Date.now() / 1000);
  const oldStampSecs = actionSecs(oldClaim);
  log(`        the backdated claim's own action timestamp is ${((realNowSecs - oldStampSecs) / DAY).toFixed(2)}d behind real now`);
  // ⛔ IF THIS REDS WITH A DELTA NEAR ZERO, THE SETUP IS WRONG AND NOT THE
  // PROTOCOL — measured on this probe's first run. The sandbox's genesis
  // actions are stamped when `sandbox.sh start` runs, so a sandbox started at
  // +0 has its chain floor at real time; phase A's -30d stamp is then BELOW
  // the floor and the host clamps it UP rather than refusing, landing the
  // "backdated" claim at real now. Every control below depends on L_old
  // actually being old, so they all void together. Run the wrapper with
  // INITIAL_OFFSET=-2592000 so genesis is back there too.
  check('the host stamped the claim at the authoring clock, 30d back (backdating is already known-permitted)',
    Math.abs((realNowSecs - oldStampSecs) - HALF_LIFE_SECS) < 600,
    `delta was ${realNowSecs - oldStampSecs}s, expected ~${HALF_LIFE_SECS}s`
    + ((realNowSecs - oldStampSecs) < DAY
      ? ' — SETUP, NOT PROTOCOL: start the wrapper with INITIAL_OFFSET=-2592000; genesis fixed the chain floor at real time and the host clamped A up to it'
      : ''));

  const condOld = lOld === null ? null : await node.call('get_effective_conductance', lOld);
  log(`        get_effective_conductance(L_old) = ${condOld}`);
  check('a link one half-life old reads ~0.5 of its base 1.0 — decay is real and the READER\'s clock drives it',
    condOld !== null && Math.abs(condOld - 0.5) < 0.02,
    `got ${condOld}, expected 0.50 +/- 0.02`);

  // =========================================================================
  log(`\n--- C. CONTROL, offset +0: critiques until the ${CRITIQUE_LIMIT}/hour budget refuses one ---`);
  const nowClaim = await seedClaim(`${OLD_DOMAIN}Now`, 'Honest-clock target claim.');
  const nowTarget = actionData(nowClaim).entry_hash;

  let created = 0, firstRefusal = null;
  for (let i = 1; i <= CRITIQUE_LIMIT + 5; i++) {
    try { await makeCritique(nowTarget, i); created++; }
    catch (e) { firstRefusal = errText(e); break; }
  }
  log(`        created ${created} critiques at the honest clock before a refusal`);
  check(`the budget is exactly ${CRITIQUE_LIMIT} in this hour — phase A's critique is 30d back and did NOT count`,
    created === CRITIQUE_LIMIT, `created ${created}`);
  check('the next one was refused rather than silently accepted', firstRefusal !== null);
  log(`        refusal: ${(firstRefusal ?? '').slice(0, 200)}`);
  check('refused by the Critique friction budget, naming it',
    /critique/i.test(firstRefusal ?? '') && /friction/i.test(firstRefusal ?? ''),
    `got: ${(firstRefusal ?? '').slice(0, 300)}`);

  // =========================================================================
  log(`\n--- D. MEASUREMENT, offset +${WINDOW_SECS * 2}: the SAME refused critique, restamped ---`);
  log('        the author has not waited out the window; the author has moved it');
  setOffset(`+${WINDOW_SECS * 2}`);
  await sleep(300);
  log(`        probe now believes it is ${new Date().toISOString()}`);

  let dAccepted = false, dMsg = '';
  try { await makeCritique(nowTarget, created + 1); dAccepted = true; }
  catch (e) { dMsg = errText(e); }

  if (dAccepted) {
    log('  >>> ACCEPTED. The 21st critique in a real hour committed.');
    check('a forward stamp carried the author past a saturated rate limit', true);
    log(`      8.83's arithmetic is live: window_start = action.timestamp() - ${WINDOW_SECS}`);
    log('      moved forward with the stamp, so the author\'s own 20 honest critiques');
    log('      fell out the back of their own window.');
  } else {
    log('  >>> REFUSED. Something bounds the window besides the author\'s stamp.');
    check('the forward-stamped retry was refused', true);
    log(`      message: ${dMsg.slice(0, 400)}`);
    log('      CAPTURE THIS. 8.83 would narrow to "true in the units the code counts,');
    log('      and the host supplies those units after all" — which is a cap this');
    log('      probe has located and SPEC §5.22 has not.');
  }

  // =========================================================================
  log(`\n--- E. MEASUREMENT, offset +30d: commit a claim and a critique 30 days ahead ---`);
  setOffset(`+${HALF_LIFE_SECS}`);
  await sleep(300);
  log(`        probe now believes it is ${new Date().toISOString()}`);

  let futureClaim = null, eMsg = '';
  try { futureClaim = await seedClaim(FUTURE_DOMAIN, 'Forward-dated target claim for the forward-clock probe.'); }
  catch (e) { eMsg = errText(e); }

  let lFuture = null;
  if (futureClaim) {
    log('  >>> ACCEPTED. A claim stamped 30 days ahead was committed.');
    const futureTarget = actionData(futureClaim).entry_hash;
    try {
      const futureCritique = await makeCritique(futureTarget, 'F');
      lFuture = await node.call('find_synaptic_link', { base: futureTarget, target_action: futureCritique });
    } catch (e) { log(`        (the forward critique was refused: ${errText(e).slice(0, 200)})`); }
  } else {
    log(`  >>> REFUSED at commit: ${eMsg.slice(0, 400)}`);
    log('      A host-side forward cap. This is the single most consequential');
    log('      outcome available here: it closes 8.82 and 8.83 together.');
  }

  // =========================================================================
  log('\n--- F. THE HINGE, offset +0: read the forward stamp back against real time ---');
  setOffset('+0');
  await sleep(300);
  const realNow2 = Math.floor(Date.now() / 1000);
  log(`        real time is ${new Date().toISOString()}`);

  if (futureClaim) {
    // Re-read rather than trusting the write-time record: a host that clamped
    // the stamp would have returned the clamped action either way, but reading
    // it back at the honest clock is the measurement the rows need.
    const reread = await node.call('get_claims_by_domain', FUTURE_DOMAIN);
    const rec = Array.isArray(reread) && reread.length ? reread[0] : futureClaim;
    const ahead = actionSecs(rec) - realNow2;
    log(`        its action timestamp is ${(ahead / DAY).toFixed(2)} days AHEAD of real now (${ahead}s)`);
    if (ahead > DAY) {
      log('  >>> UNCAPPED. The conductor stamped the author\'s clock verbatim, 30 days out.');
      check('a forward-dated action timestamp is accepted and persists', true);
      log('      This is the hinge both rows wait on, in the "if it is taken" direction.');
    } else {
      log('  >>> CLAMPED. The commit was accepted but the stamp was not what the author\'s clock said.');
      check('the forward stamp survived the commit', false, `only ${ahead}s ahead — the host clamped it`);
      log('      A cap exists and is silent. Record the clamp VALUE: it is the');
      log('      number SPEC §5.22\'s table is missing.');
    }
  }

  if (lFuture) {
    const condFuture = await node.call('get_effective_conductance', lFuture);
    log(`        get_effective_conductance(L_future) = ${condFuture}`);
    log('        (1.0 is consistent with BOTH a forward stamp and a clamp — see the header;');
    log('         the stamp read above is what discriminates. This records 8.82\'s surface.)');
    check('the forward-stamped link reads its full base conductance, undecayed',
      Math.abs(condFuture - 1.0) < 0.02, `got ${condFuture}`);
  }

  const condOldAgain = lOld === null ? null : await node.call('get_effective_conductance', lOld);
  log(`        get_effective_conductance(L_old) = ${condOldAgain} (was ${condOld})`);
  check('L_old still reads decayed with the clock restored — the read is not an artefact of the moved clock',
    condOldAgain !== null && Math.abs(condOldAgain - 0.5) < 0.02, `got ${condOldAgain}`);

  // The independent confirmation. If E landed a stamp 30 days ahead, the
  // chain's monotonic floor is 30 days ahead, so an honest commit now cannot
  // be accepted. A host that clamped E's stamp would accept this.
  log('\n        --- an honest commit, now, against a chain whose floor may be in the future ---');
  // ⛔ THIS WAS AN ASSERTION AND ITS PREMISE WAS WRONG, WHICH THE FIRST RUN
  // SHOWED. It predicted a REFUSAL: a chain whose floor is 30 days ahead
  // cannot accept a commit stamped now, so the refusal would be independent
  // evidence that the forward stamp became the floor. The commit was
  // ACCEPTED — and phase A had already demonstrated why, one phase earlier
  // and unnoticed at the time: a stamp BELOW the floor is CLAMPED UP to it,
  // never refused. So accept/refuse does not discriminate here any more than
  // a 1.0 conductance read does at F's hinge, and for the same reason. THE
  // STAMP IS THE OBSERVABLE, so this is now a MEASUREMENT and not an
  // assertion, and what it measures is the BLAST RADIUS: whether one forward
  // stamp drags every later action on that chain into the future with it.
  let honestRec = null, fMsg = '';
  try { honestRec = await seedClaim(`${OLD_DOMAIN}After`, 'Honest commit after the forward-dated one.'); }
  catch (e) { fMsg = errText(e); }
  if (futureClaim && honestRec) {
    honestAhead = actionSecs(honestRec) - Math.floor(Date.now() / 1000);
    log(`        ACCEPTED, and its own stamp is ${(honestAhead / DAY).toFixed(2)} days ahead of real now (${honestAhead}s)`);
    if (honestAhead > DAY) {
      log('  >>> THE FORWARD STAMP IS THE CHAIN\'S FLOOR AND IT CLAMPS RATHER THAN REFUSING.');
      log('      An honest commit does not fail — it is dragged forward too, so the');
      log('      author\'s own later history is stamped in the future it never chose.');
      log('      That is a BLAST RADIUS neither row predicted: not one entry, a chain.');
    } else {
      log('  >>> the honest commit kept its own clock, so E\'s stamp did NOT become the floor.');
    }
  } else if (futureClaim) {
    log(`        REFUSED: ${fMsg.slice(0, 220)}`);
    log('  >>> the host refuses rather than clamps, so the forward stamp is the floor');
    log('      and a later honest commit is blocked rather than dragged.');
  } else {
    check('with E refused, an honest commit still works (the chain is undamaged)', !!honestRec, fMsg.slice(0, 300));
  }


  // =========================================================================
  // G. THE 30-DAY TENURE BAR — the sibling cost this probe was not written
  //    for, and the only one of them with a SYBIL argument resting on it.
  //
  // WHY IT IS IN A FORWARD-CLOCK PROBE AT ALL. §6's table lists
  // `AttestationGrant` at 5 per 7 days and then sets the tenure bar aside as
  // "a separate, non-windowed cost, not a rate limit" — so 8.83's finding
  // about the five windows does not reach it by its own terms. But the bar is
  // the same shape one layer in: `tenure_satisfied`
  // (`dna/integrity/src/lib.rs:2290`) compares the granter's own
  // `AgentToMembrane` join action's timestamp against the grant action's own,
  // and the branch above it binds `membership_action.author() ==
  // action.author()` (`:2590`). BOTH SIDES ARE THE AUTHOR'S OWN CHAIN, so the
  // arithmetic says a stamp 30 days forward satisfies a 30-day bar instantly.
  //
  // ⛔ ARITHMETIC IS NOT A MEASUREMENT, which is the whole reason this phase
  // exists rather than a sentence in a row. The composite path has gates this
  // probe knows nothing about — a coordinator friction pre-check, the
  // membrane's `required_promises`, whatever validation demands of the
  // candidate — and any one of them could refuse the call for a reason that
  // has nothing to do with tenure, which would make "the bar is purchasable"
  // a claim about a path that never ran.
  //
  // CONTROL FIRST, IN THIS RUN AND AGAINST THIS MEMBERSHIP. `superior-egg.mjs`
  // already asserts the day-one refusal in CI, and that is not enough here: a
  // refusal in another sandbox cannot establish that the ACCEPT below differs
  // from it in exactly one variable. That is the discipline §5.22's own phase
  // B set and the discipline this probe's first three runs lacked.
  log('\n--- G. THE TENURE BAR: a 30-day cost, and whose clock measures it ---');
  const G_BASE = 60 * DAY;  // clear of E's floor, so nothing here is clamped
  setOffset(`+${G_BASE}`);
  await sleep(300);
  const G_DOMAIN = `ForwardClockTenure${stamp}`;
  let tenureRefusal = null;
  try {
    const constitution = await node.call('publish_constitution', {
      agent: node.me,
      promises: [{ action: 'distinguish observation from inference', domain: G_DOMAIN, modality: null }],
      conditions: [], published_at: Math.floor(Date.now() / 1000), expires_at: null,
    });
    await node.call('create_membrane', {
      domain: G_DOMAIN,
      description: 'Membrane founded by the forward-clock probe to price its tenure bar.',
      required_promises: ['distinguish observation from inference'],
      validation_rules_hash: null,
      creator: node.me,
      created_at: Math.floor(Date.now() / 1000),
      constitution,
    });
    // No earlier phase founds a membrane, so a fresh sandbox has exactly ours
    // — asserted rather than assumed, because taking [0] out of a list whose
    // length nobody checked is how a harness measures the wrong subject.
    const membranes = await node.call('get_membranes');
    check('exactly one membrane exists, so the hash below is unambiguous',
      Array.isArray(membranes) && membranes.length === 1,
      `got ${Array.isArray(membranes) ? membranes.length : typeof membranes}`);
    const membraneHash = actionData(membranes[0]).entry_hash;

    const joinWall = Date.now();
    await node.call('join_membrane', membraneHash);
    const membership = await node.call('get_my_membership_action', membraneHash);
    check('the join is readable as a membership action a vouch can cite', membership != null);
    const candidate = await node.newAgentKey();

    // --- the control: the same grant, same membership, clock unmoved -------
    try {
      await node.call('grant_attestation', { candidate, membrane: membraneHash, my_membership_action: membership });
      tenureRefusal = null;
    } catch (e) { tenureRefusal = errText(e); }
    log(`        CONTROL, membrane seconds old: ${tenureRefusal ? `REFUSED — ${tenureRefusal.replace(/\s+/g, ' ').slice(0, 120)}` : 'ACCEPTED'}`);
    check('a vouch from a membership seconds old is REFUSED, and the refusal names tenure',
      tenureRefusal !== null && /tenure/i.test(tenureRefusal),
      tenureRefusal === null ? 'it committed, so this run cannot price the bar at all' : tenureRefusal.slice(0, 200));

    // --- the measurement: one variable changes, and it is the clock --------
    setOffset(`+${G_BASE + HALF_LIFE_SECS + 3600}`);  // one hour past the bar, so a second's clamp cannot decide it
    await sleep(300);
    log(`        probe now believes it is ${new Date().toISOString()} (the join is 30d + 1h "ago")`);
    try {
      await node.call('grant_attestation', { candidate, membrane: membraneHash, my_membership_action: membership });
      tenureAccepted = true;
    } catch (e) { tenureAccepted = false; tenureRefusal = errText(e); }
    tenureRealSecs = Math.round((Date.now() - joinWall) / 1000) - (HALF_LIFE_SECS + 3600);
    if (tenureAccepted) {
      log(`  >>> ACCEPTED. A 30-DAY TENURE BAR SATISFIED ${tenureRealSecs}s OF REAL TIME AFTER THE JOIN.`);
      log('      The bar is measured in the author\'s own stamped time on the author\'s');
      log('      own chain, so it is not a 30-day cost — it is a 30-day SUBTRACTION the');
      log('      author performs on two numbers they wrote. §6 sets this cost aside from');
      log('      the five windows as "separate, non-windowed"; the clock it trusts is the');
      log('      same one, and it is the one 3.11l calls "long enough that a sybil farm');
      log('      cannot self-certify its puppets".');
    } else {
      log(`  >>> REFUSED even 30d+1h forward: ${String(tenureRefusal).replace(/\s+/g, ' ').slice(0, 200)}`);
      log('      Something outside tenure bounds this path. Record WHICH — it is a');
      log('      defence §6 does not claim and §5.22 does not know about.');
    }
  } catch (e) {
    log(`        SETUP FAILED before the bar could be priced: ${errText(e).slice(0, 200)}`);
    log('        ⛔ This phase measures NOTHING in that case — do not read the absence');
    log('        of a refusal as an accept.');
  }
  // =========================================================================
  log('\n=== WHAT THIS RUN SETTLES ===');
  log('  Read the three measurements together, not the exit code:');
  log(`    D  forward-stamped retry past a saturated 20/hour budget: ${dAccepted ? 'ACCEPTED' : 'REFUSED'}`);
  log(`    E  commit stamped 30 days ahead:                          ${futureClaim ? 'ACCEPTED' : 'REFUSED'}`);
  log(`    F  stamp read back at the honest clock:                   ${futureClaim ? 'see the days-ahead figure above' : 'n/a'}`);
  log(`    F' an HONEST commit after it, its own stamp:              ${honestAhead === null ? 'n/a' : `${(honestAhead / DAY).toFixed(2)}d ahead of real now`}`);
  log('');
  log(`    G  a 30-day tenure bar, after a forward stamp:            ${tenureAccepted === null ? 'not reached' : tenureAccepted ? `SATISFIED in ${tenureRealSecs}s of real time` : 'REFUSED — something else bounds it'}`);
  log('');
  log('  Rows 8.82 and 8.83 each name both branches already. Copy the figures');
  log('  into them; do not restate the branch the row already wrote.');
  log(`\n${failures === 0 ? 'ALL ASSERTIONS GREEN' : `${failures} ASSERTION(S) RED`} (measurements are not assertions)`);
  setOffset('+0');
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); try { setOffset('+0'); } catch {} process.exit(1); });
