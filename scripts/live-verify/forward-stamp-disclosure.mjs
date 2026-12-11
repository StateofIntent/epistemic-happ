#!/usr/bin/env node
// ============================================================================
// scripts/live-verify/forward-stamp-disclosure.mjs — does the disclosure
// SPEC §5.24 recommends actually see a forward stamp, and does it leave the
// number alone?
//
// WHAT THIS IS THE SECOND HALF OF. `forward-clock.mjs` measured the defect
// (rows 8.149/8.150): nothing bounds an action timestamp from above, a claim
// stamped thirty days ahead is accepted and read back 2,591,999s ahead, and
// `decay_factor`'s `elapsed <= 0 => 1.0` arm means a forward-stamped edge
// reads at full base conductance until wall-clock reaches it. Row 8.151 took
// the decision about what to do: the PENALTY IS DECLINED and DISCLOSURE is
// recommended — a component beside the number, never folded into it. This
// probe is the evidence that the built disclosure does what the decision says,
// against a real conductor rather than against the pure core's unit tests.
//
// THE TWO THINGS A RUN HAS TO SEPARATE, because a green tick on either alone
// would be worthless:
//
//   1. THE DISCLOSURE SEES IT. A forward-stamped edge is reported as ahead,
//      with its magnitude, on all three surfaces that carry the component —
//      `get_conductance_reading` (one edge), `get_discourse_health` (the
//      surface where conductance GATES), and `get_local_tension` (the
//      author's own chain, the one surface that reaches whoever can fix the
//      cause).
//   2. THE NUMBER DID NOT MOVE. `effective` is byte-identical to what
//      `get_effective_conductance` returns for the same link under the same
//      policy, and a forward-stamped edge still reads its full undecayed
//      base. If this probe ever reds here, somebody has built the penalty
//      §5.24 declines, and a reader's gate is silently dropping content.
//
// WHY THE CONTROL IS NOT OPTIONAL, which is this directory's own lesson
// (`an-exit-code-is-not-a-measurement`): a disclosure that reported "nothing
// ahead" for everything would pass phase A and fail nothing, and a disclosure
// that reported "ahead" for everything would pass phase C and fail nothing.
// Phase A reads the SAME three surfaces over a CONTEMPORARY edge and requires
// zeros from all of them, so the two phases can only both be green if the
// surfaces are actually discriminating.
//
// AND ONE DISTINCTION IS ITS OWN ASSERTION: `get_discourse_health` returns
// `conductance_forward_stamps: null` when NO conductance policy was supplied,
// because then the gate never ran and no timestamp was read. `null` means not
// looked at; zeros mean looked and found none. Both are asserted in phase A,
// because collapsing them is exactly the invisible-exclusion defect this
// repository keeps finding in its own reads.
//
// THE PHASES, and the clock only ever moves FORWARD — a committed action sets
// a monotonic floor (`check_prev_timestamp`, t2 >= t1) and the host CLAMPS a
// below-floor stamp up rather than refusing it, so nothing here may try to
// backdate. Hence no INITIAL_OFFSET: unlike `forward-clock.mjs` this probe
// never needs a stamp below genesis, so the sandbox may start at real time.
//
//   A  offset +0     two membranes, a contemporary claim + critique in the
//                    first. Read all three surfaces.              CONTROL
//   B  offset +30d   a claim + critique in the second membrane's domain. The
//                    forward stamp.                                SETUP
//   C  offset +0     clock honest again. Read all three surfaces over the
//                    forward-stamped edge, and re-read the contemporary one.
//                                                                MEASUREMENT
//
// Phase C commits NOTHING, deliberately: every assertion in it is a read, so
// the chain floor phase B left thirty days ahead is never an obstacle and the
// probe cannot be confused by a monotonicity refusal it did not intend.
//
// ---------------------------------------------------------------------------
// NEGATIVE EVIDENCE — what has been watched failing, and what has not.
//
//   BOTH INJECTIONS WATCHED FAILING, 2026-12-11, both predicted before being
//   run. Each is a coordinator-only edit, so no fork and the short rebuild.
//
//   (1) THE PENALTY, which is the one this file exists to forbid:
//       `decay_factor` returns 0.0 instead of 1.0 for `elapsed_secs <= 0`.
//       EXACTLY ONE RED — "the forward-stamped edge still reads its FULL
//       UNDECAYED BASE", reporting `effective 0 vs base 1` — and every
//       disclosure check stayed green. That one-red result is the point: the
//       two halves are independent, so a future change that quietly builds
//       the penalty cannot hide behind a disclosure that still works.
//       ⛔ NOTE WHAT DID *NOT* RED: "the disclosing read returns exactly what
//       the published extern does" stayed green, because the penalty moves
//       BOTH reads together. A check that two reads agree cannot detect a
//       change applied to both, and only the base comparison can.
//
//   (2) THE BLIND DISCLOSURE: `forward_stamp_disclosure`'s forward branch
//       made unreachable, so every edge reports zero ahead. NINE REDS, ALL
//       IN PHASE C, ZERO IN PHASE A — the control phase is what discriminates
//       here, which is the whole reason it reads the same three surfaces.
//       ⛔ AND THE FIVE INVARIANT CHECKS STAYED GREEN UNDER IT, which is
//       worth knowing before trusting them: a disclosure that reports nothing
//       is internally consistent. The invariants catch an incoherent
//       disclosure, never a blind one.
//
//   BOTH ARE IN `scripts/injection-ledger/records.ndjson` AS ids A AND B, so
//   all ten reds resolve to call sites by string equality rather than living
//   in prose — which is the whole point of that mechanism (item 1.21: a red
//   check's identity recoverable by a tool, not only by a human reading a
//   sentence).
//
// ⛔ WHY THIS FILE PRINTS `PASS:` AND NOT `ok  :`, MEASURED RATHER THAN
//    STYLED. It was written in the `ok  :` style it inherited from
//    `forward-clock.mjs`, and the first ledger record came back *"1 red of an
//    UNRECORDED TOTAL (the capture carried no greens)"*: the resolver reads
//    `PASS:`/`FAIL:` lines, so an `ok`-printing harness records its reds and
//    loses its denominator. One character fixed it here. `clock-skew-reveal`
//    and `forward-clock` still print `ok  :` — their reds would record and
//    their totals would not, which is worth knowing before reading a ledger
//    figure for either.
// ---------------------------------------------------------------------------
// Run: scripts/run-clock-skew-probe.sh scripts/live-verify/forward-stamp-disclosure.mjs
// (that wrapper owns the clock and the sandbox; this file cannot run without it)
// ============================================================================
import { AdminWebsocket, AppWebsocket, CellType } from '@holochain/client';
import { writeFileSync } from 'node:fs';

const ADMIN = Number(process.env.ADMIN_PORT ?? 8889);
const APP = Number(process.env.APP_PORT ?? 8888);
const APP_ID = process.env.APP_ID ?? 'epistemic-resonance-happ';
const TSF = process.env.FAKETIME_TIMESTAMP_FILE;

const DAY = 86_400;
const AHEAD_SECS = 30 * DAY;   // the magnitude forward-clock.mjs measured
const SLACK_SECS = 600;        // the probe's own wall-clock drift between phases

let failures = 0;
const log = (...a) => console.log(...a);
const check = (label, cond, detail) => {
  log(`  ${cond ? 'PASS' : 'FAIL'}: ${label}`);
  if (!cond) { failures++; if (detail) log(`        ${detail}`); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nowMicros = () => Date.now() * 1000;
const nowSecs = () => Math.floor(Date.now() / 1000);

function setOffset(spec) {
  if (!TSF) throw new Error('FAKETIME_TIMESTAMP_FILE is not set — run this through scripts/run-clock-skew-probe.sh');
  writeFileSync(TSF, spec);
}

// The signed action's two halves — `header` carries the timestamp, `data` the
// entry hash. The shape `forward-clock.mjs` records having learned the hard
// way; the same note applies here and the helper asserts the field it needs so
// a client upgrade names which half moved.
function actionHalf(record, half, field) {
  const content = record?.signed_action?.hashed?.content;
  const h = content?.[half];
  if (!h || h[field] === undefined) {
    throw new Error(`cannot read \`content.${half}.${field}\` off this record: ${JSON.stringify(content).slice(0, 200)}`);
  }
  return h;
}
const actionData = (record) => actionHalf(record, 'data', 'entry_hash');
// Hashes cross the wire as byte arrays, so identity is compared on the bytes.
// `===` on two Uint8Arrays holding the same hash is false, which is the kind
// of silent wrong answer that would make this probe read the wrong membrane.
const hex = (h) => Buffer.from(h).toString('hex');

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
    call: (fn, payload) => app.callZome({ role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload }, 60000),
  };
}

// A reader's lens with a threshold low enough to admit everything this probe
// creates. THE GATE MUST RUN FOR THE DISCLOSURE TO EXIST AT ALL
// (`conductance_forward_stamps` is None without a policy), but it must not
// exclude the edges under test, or phase C would be disclosing an empty set.
const ADMITTING_POLICY = {
  min_effective_conductance: 0.0,
  half_life_secs: null,
  reinforcement_epoch_secs: null,
  reinforcement_cap_per_epoch: null,
};

function describeDisclosure(d) {
  if (d == null) return 'null (not looked at)';
  return `examined ${d.stamps_examined}, ahead ${d.stamps_ahead}`
    + ` (edges ${d.edge_stamps_ahead}), max ahead ${d.max_ahead_secs}s`
    + ` = ${(d.max_ahead_secs / DAY).toFixed(2)}d, read_at ${d.read_at_secs}`;
}

// The five sentences `ForwardStampDisclosure`'s own doc comment calls
// assertable without a race, checked wherever a disclosure is read — so a
// surface that builds one incoherently reds at that surface rather than
// somewhere downstream.
function checkInvariants(where, d) {
  check(`${where}: stamps_ahead <= stamps_examined`, d.stamps_ahead <= d.stamps_examined, describeDisclosure(d));
  check(`${where}: edge_stamps_ahead <= stamps_ahead`, d.edge_stamps_ahead <= d.stamps_ahead, describeDisclosure(d));
  check(`${where}: max_edge_ahead_secs <= max_ahead_secs`, d.max_edge_ahead_secs <= d.max_ahead_secs, describeDisclosure(d));
  check(`${where}: stamps_ahead == 0 iff max_ahead_secs == 0`,
    (d.stamps_ahead === 0) === (d.max_ahead_secs === 0), describeDisclosure(d));
  check(`${where}: folded_into_conductance is false — disclosure beside the number, never folded in`,
    d.folded_into_conductance === false, JSON.stringify(d.folded_into_conductance));
}

async function main() {
  log('=== SPEC §5.24 / row 8.151: the forward stamp, disclosed ===\n');

  setOffset('+0');
  await sleep(300);
  const node = await connect();
  log(`  faketime file: ${TSF}`);
  log(`  real time    : ${new Date().toISOString()}\n`);

  const stamp = Date.now();
  const NOW_DOMAIN = `DisclosureNow${stamp}`;
  const FUTURE_DOMAIN = `DisclosureFuture${stamp}`;

  const foundMembrane = async (domain, description) => {
    const constitution = await node.call('publish_constitution', {
      agent: node.me,
      promises: [{ action: 'distinguish observation from inference', domain, modality: null }],
      conditions: [], published_at: nowSecs(), expires_at: null,
    });
    // THE RETURN IS THE MEMBRANE'S ACTION HASH AND BOTH HASHES ARE NEEDED,
    // which is not interchangeable and cost this probe a run:
    // `get_discourse_health` takes an `AnyDhtHash` and is called here with the
    // ENTRY hash, while `get_local_tension` takes an `ActionHash` and rejects
    // an entry hash at DESERIALIZATION — a `Deserialize([...])` ribosome error
    // naming neither field, because the two hash types differ only in a type
    // byte (0x84 0x21 0x24 against 0x84 0x29 0x24) and msgpack sees two
    // equally well-formed 39-byte strings.
    const action = await node.call('create_membrane', {
      domain, description,
      required_promises: ['distinguish observation from inference'],
      validation_rules_hash: null,
      creator: node.me,
      created_at: nowSecs(),
      constitution,
    });
    // Returned as the WHOLE list plus its length, because the caller resolves
    // a hash by position only after asserting the count — the rule
    // `forward-clock.mjs` states: taking [n] out of a list nobody counted is
    // how a harness measures the wrong subject.
    const membranes = await node.call('get_membranes');
    return { action, membranes: Array.isArray(membranes) ? membranes : [], count: Array.isArray(membranes) ? membranes.length : -1 };
  };

  const seedClaim = async (domain, content) => {
    await node.call('create_claim', {
      content, domain, author: node.me, timestamp: nowMicros(),
      evidence_hashes: [], confidence: 'Hypothetical', semantic_tags: [], source_mew: null,
    });
    const records = await node.call('get_claims_by_domain', domain);
    if (!Array.isArray(records) || records.length === 0) {
      throw new Error(`SETUP FAILED: get_claims_by_domain("${domain}") came back empty — the zome, not this harness (a stale wasm build looks exactly like this)`);
    }
    return records[0];
  };

  const makeCritique = (target, n) => node.call('create_critique', {
    target, target_type: 'Claim', critique_mode: 'Logical',
    content: `Forward-stamp disclosure probe critique #${n}.`,
    author: node.me, timestamp: nowMicros(),
    replication_attempted: false, evidence_hashes: [], species: null,
  });

  // =========================================================================
  log('--- A. CONTROL, offset +0: a contemporary edge must disclose nothing ---');

  const first = await foundMembrane(NOW_DOMAIN, 'Membrane for the contemporary control edge.');
  check('founding the first membrane leaves exactly one in a fresh sandbox', first.count === 1,
    `got ${first.count} — the hashes below would be ambiguous`);
  const nowMembrane = actionData(first.membranes[0]).entry_hash;

  const second = await foundMembrane(FUTURE_DOMAIN, 'Membrane for the forward-stamped edge.');
  check('and the second makes two', second.count === 2, `got ${second.count}`);
  const futureMembrane = second.membranes
    .map((r) => actionData(r).entry_hash)
    .filter((h) => hex(h) !== hex(nowMembrane))[0];
  check('the two membranes are distinguishable by hash',
    futureMembrane != null && hex(futureMembrane) !== hex(nowMembrane));

  const nowClaim = await seedClaim(NOW_DOMAIN, 'Contemporary target claim for the disclosure probe.');
  const nowTarget = actionData(nowClaim).entry_hash;
  const nowCritique = await makeCritique(nowTarget, 1);
  const lNow = await node.call('find_synaptic_link', { base: nowTarget, target_action: nowCritique });
  check('the contemporary edge exists and is findable', !!lNow);

  const readingNow = await node.call('get_conductance_reading', { synaptic_link_action: lNow, conductance_policy: null });
  log(`        get_conductance_reading(L_now).forward_stamp: ${describeDisclosure(readingNow.forward_stamp)}`);
  checkInvariants('L_now', readingNow.forward_stamp);
  check('a contemporary edge discloses NOTHING ahead — the control the measurement needs',
    readingNow.forward_stamp.stamps_ahead === 0 && readingNow.forward_stamp.max_ahead_secs === 0,
    describeDisclosure(readingNow.forward_stamp));
  check('and it examined the edge rather than nothing at all',
    readingNow.forward_stamp.stamps_examined >= 1, describeDisclosure(readingNow.forward_stamp));
  check("read_at_secs is the READER's own clock, not the edge's stamp",
    Math.abs(readingNow.forward_stamp.read_at_secs - nowSecs()) < SLACK_SECS,
    `read_at ${readingNow.forward_stamp.read_at_secs} vs real now ${nowSecs()}`);
  check('half_life_promised_by_caller is false when no policy was supplied',
    readingNow.half_life_promised_by_caller === false, String(readingNow.half_life_promised_by_caller));

  const condNow = await node.call('get_effective_conductance', lNow);
  log(`        get_effective_conductance(L_now) = ${condNow}, reading.effective = ${readingNow.effective}`);
  check('the new read returns the SAME number the published extern does — it adds a component, not an answer',
    readingNow.effective === condNow, `${readingNow.effective} vs ${condNow}`);

  const healthNoLens = await node.call('get_discourse_health', {
    membrane: nowMembrane, attestation_policy: null, conductance_policy: null,
  });
  check('get_discourse_health with NO conductance lens discloses null — not looked at is not none found',
    healthNoLens.conductance_forward_stamps === null,
    `got ${JSON.stringify(healthNoLens.conductance_forward_stamps)}`);

  const healthNowLens = await node.call('get_discourse_health', {
    membrane: nowMembrane, attestation_policy: null, conductance_policy: ADMITTING_POLICY,
  });
  log(`        get_discourse_health(now, lens).conductance_forward_stamps: ${describeDisclosure(healthNowLens.conductance_forward_stamps)}`);
  check('with a conductance lens it discloses a disclosure rather than null — the gate ran',
    healthNowLens.conductance_forward_stamps != null);
  if (healthNowLens.conductance_forward_stamps != null) {
    checkInvariants('health(now)', healthNowLens.conductance_forward_stamps);
    check('and it examined this reading\'s own edge',
      healthNowLens.conductance_forward_stamps.stamps_examined >= 1,
      describeDisclosure(healthNowLens.conductance_forward_stamps));
    check('nothing ahead in a contemporary domain',
      healthNowLens.conductance_forward_stamps.stamps_ahead === 0,
      describeDisclosure(healthNowLens.conductance_forward_stamps));
  }
  check('the gate admitted the critique, so the disclosure is not over an empty set',
    healthNowLens.total_critiques >= 1, `total_critiques ${healthNowLens.total_critiques}`);

  const tensionBefore = await node.call('get_local_tension', { membrane: first.action, conductance_policy: null });
  log(`        get_local_tension.conductance.forward_stamp: ${describeDisclosure(tensionBefore.conductance.forward_stamp)}`);
  checkInvariants('tension(before)', tensionBefore.conductance.forward_stamp);
  check('the author\'s own chain discloses nothing ahead while their clock is honest',
    tensionBefore.conductance.forward_stamp.stamps_ahead === 0,
    describeDisclosure(tensionBefore.conductance.forward_stamp));
  check('and its denominator is the links it examined — one count, not two',
    tensionBefore.conductance.forward_stamp.stamps_examined === tensionBefore.conductance.links_examined,
    `stamps_examined ${tensionBefore.conductance.forward_stamp.stamps_examined} vs links_examined ${tensionBefore.conductance.links_examined}`);

  // =========================================================================
  log(`\n--- B. SETUP, offset +30d: commit a claim and a critique thirty days ahead ---`);
  setOffset(`+${AHEAD_SECS}`);
  await sleep(300);
  log(`        probe now believes it is ${new Date().toISOString()}`);

  const futureClaim = await seedClaim(FUTURE_DOMAIN, 'Forward-dated target claim for the disclosure probe.');
  const futureTarget = actionData(futureClaim).entry_hash;
  const futureCritique = await makeCritique(futureTarget, 2);
  const lFuture = await node.call('find_synaptic_link', { base: futureTarget, target_action: futureCritique });
  check('the forward-stamped edge was ACCEPTED and is findable — 8.149\'s finding, reproduced here as setup',
    !!lFuture, 'if this reds, the host has grown a future-time bound and §5.24 needs rewriting, not this probe');

  // =========================================================================
  log('\n--- C. MEASUREMENT, offset +0: the clock is honest again ---');
  setOffset('+0');
  await sleep(300);
  log(`        real time: ${new Date().toISOString()} — nothing below commits, so the chain floor 30d ahead is irrelevant`);

  const readingFuture = await node.call('get_conductance_reading', { synaptic_link_action: lFuture, conductance_policy: null });
  const fs = readingFuture.forward_stamp;
  log(`        get_conductance_reading(L_future).forward_stamp: ${describeDisclosure(fs)}`);
  checkInvariants('L_future', fs);
  check('THE DISCLOSURE SEES IT: one stamp ahead of the reader\'s own clock', fs.stamps_ahead === 1, describeDisclosure(fs));
  check('and names it as the EDGE\'s own stamp rather than a reinforcement\'s',
    fs.edge_stamps_ahead === 1, describeDisclosure(fs));
  check(`with its magnitude, ~30d (${AHEAD_SECS}s +/- ${SLACK_SECS}s) — the figure that separates skew from a stamp`,
    Math.abs(fs.max_ahead_secs - AHEAD_SECS) < SLACK_SECS,
    `max_ahead_secs ${fs.max_ahead_secs}, expected ~${AHEAD_SECS}`);
  check('max_edge_ahead_secs agrees, since the edge is the thing that is ahead',
    Math.abs(fs.max_edge_ahead_secs - AHEAD_SECS) < SLACK_SECS, describeDisclosure(fs));
  check('created_at_secs is reported so a caller can redo the arithmetic against a clock it trusts more',
    Math.abs(readingFuture.created_at_secs - (nowSecs() + AHEAD_SECS)) < SLACK_SECS,
    `created_at_secs ${readingFuture.created_at_secs}, real now ${nowSecs()}`);

  const condFuture = await node.call('get_effective_conductance', lFuture);
  log(`        get_effective_conductance(L_future) = ${condFuture}, reading.effective = ${readingFuture.effective}`);
  check('THE NUMBER DID NOT MOVE: the disclosing read returns exactly what the published extern does',
    readingFuture.effective === condFuture, `${readingFuture.effective} vs ${condFuture}`);
  check('and the forward-stamped edge still reads its FULL UNDECAYED BASE — the penalty §5.24 declines was not built',
    readingFuture.effective === readingFuture.base_conductance,
    `effective ${readingFuture.effective} vs base ${readingFuture.base_conductance}`
    + ' — if this reds, somebody built the penalty and a reader\'s gate is now dropping content on a wrong clock');

  const healthFuture = await node.call('get_discourse_health', {
    membrane: futureMembrane, attestation_policy: null, conductance_policy: ADMITTING_POLICY,
  });
  log(`        get_discourse_health(future, lens).conductance_forward_stamps: ${describeDisclosure(healthFuture.conductance_forward_stamps)}`);
  check('THE GATING SURFACE DISCLOSES IT — this is where conductance removes content from a reading',
    healthFuture.conductance_forward_stamps != null && healthFuture.conductance_forward_stamps.stamps_ahead >= 1,
    describeDisclosure(healthFuture.conductance_forward_stamps));
  if (healthFuture.conductance_forward_stamps != null) {
    checkInvariants('health(future)', healthFuture.conductance_forward_stamps);
    check('with the magnitude carried through the aggregate, not averaged away',
      Math.abs(healthFuture.conductance_forward_stamps.max_ahead_secs - AHEAD_SECS) < SLACK_SECS,
      describeDisclosure(healthFuture.conductance_forward_stamps));
    check('and its read_at_secs is the reader\'s clock, one instant for the whole reading',
      Math.abs(healthFuture.conductance_forward_stamps.read_at_secs - nowSecs()) < SLACK_SECS,
      describeDisclosure(healthFuture.conductance_forward_stamps));
  }
  check('the forward-stamped critique was ADMITTED to the reading, which is what makes the disclosure matter',
    healthFuture.total_critiques >= 1, `total_critiques ${healthFuture.total_critiques}`);

  const tensionAfter = await node.call('get_local_tension', { membrane: second.action, conductance_policy: null });
  const ts = tensionAfter.conductance.forward_stamp;
  log(`        get_local_tension.conductance.forward_stamp: ${describeDisclosure(ts)}`);
  checkInvariants('tension(after)', ts);
  check('THE AUTHOR\'S OWN CHAIN DISCLOSES IT TO THE AUTHOR — the one surface that reaches whoever can fix the cause',
    ts.stamps_ahead === 1, describeDisclosure(ts));
  check('exactly one of the two edges this probe wrote, not both and not none',
    ts.stamps_examined === tensionAfter.conductance.links_examined && ts.edge_stamps_ahead === 1,
    `stamps_examined ${ts.stamps_examined}, links_examined ${tensionAfter.conductance.links_examined}, edges ahead ${ts.edge_stamps_ahead}`);
  check('with the magnitude, so the author can tell a fast laptop from a moved clock',
    Math.abs(ts.max_ahead_secs - AHEAD_SECS) < SLACK_SECS, describeDisclosure(ts));

  const readingNowAgain = await node.call('get_conductance_reading', { synaptic_link_action: lNow, conductance_policy: null });
  check('AND THE CONTROL STILL HOLDS AFTER THE MEASUREMENT: the contemporary edge discloses nothing',
    readingNowAgain.forward_stamp.stamps_ahead === 0,
    describeDisclosure(readingNowAgain.forward_stamp)
    + ' — a disclosure that flags everything is as useless as one that flags nothing');

  // =========================================================================
  log('\n=== result ===');
  if (failures === 0) {
    log('  All checks green. The disclosure sees a thirty-day forward stamp on all three');
    log('  surfaces, reports its magnitude, and changes no conductance figure — SPEC §5.24');
    log('  as built. Read the NEGATIVE EVIDENCE block above before calling this proof of');
    log('  more than that.');
  } else {
    log(`  ${failures} check(s) RED.`);
  }
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
