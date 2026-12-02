#!/usr/bin/env node
// ============================================================================
// scripts/demo/biology-claim-loop.mjs — the loop, driven end to end, for a
// screen recording.
//
// WHY THIS EXISTS AND WHY IT IS NOT A HARNESS. Paul d'Aoust asked for a demo,
// reporting that the messages sent to him were "very deep and broad and not
// easy to follow". That request is row 7.38's falsifier arriving on the terms
// that row set: the prose disciplines all held and the reader still bounced off
// it, so the remaining lever is not a shorter message, it is a different
// MEDIUM. This file is that medium. It asserts nothing and verifies nothing —
// it WRITES, slowly and legibly, so somebody watching sees claiming,
// critiquing and retracting happen rather than being described.
//
// Everything in `scripts/live-verify/` is the opposite: it asserts, and a
// failure is a red. Mixing the two would put a demo in the suite indexes and
// make `check-harness-counts` ask which workflow runs it. Nothing runs this. A
// person runs it, once, with a camera on.
//
// ---------------------------------------------------------------------------
// THE CONTENT IS THIS SESSION, AND THAT IS A DELIBERATE CHOICE OVER THE CORPUS.
//
// The biology corpus holds 886 notes. None of them is demo material, for a
// reason that only became visible once the clauses were tested: CHECKING ANY OF
// THEM NEEDS A DOCUMENT THE VIEWER DOES NOT HAVE. A claim the audience cannot
// verify demonstrates a user interface, not a protocol.
//
// So the records below are the exchange of 2026-12-02, in which an author
// claimed something, a second party critiqued it with arithmetic, and the
// author withdrew it. Every figure in it can be recomputed by a viewer with a
// calculator:
//
//   r² ≥ 1 − (tol/CV_target)²  =  0.9205   at tol = 2^-6.47, CV = 4%
//   observed r ≈ 0.2–0.3  →  r² = 0.04–0.09  →  residual 3.82–3.92%  =  3.4×
//
// AND IT CARRIES THREE DIFFERENT OUTCOMES, which one record cannot:
//
//   WITHDRAWN    the clause-7 claim, retracted, with the replacement named
//   CONFIRMED    a₀'s uniqueness — claim survives, derivation amended
//   OPEN         minimal over 18 is not minimal over 20, and nobody present
//                can close it
//
// A demo with one outcome looks like an author being wrong. Three outcomes look
// like a mechanism that stores disagreement instead of adjudicating it, which
// is the actual claim being made.
// ---------------------------------------------------------------------------
// THE NETWORK, AND THE BEAT THAT MAKES IT EVIDENCE RATHER THAN A UI TOUR.
//
// `scripts/network.sh start` brings up three conductors and a bootstrap:
//
//   nodeA  app :8898   shared seed      — THE AUTHOR
//   nodeB  app :8896   shared seed      — THE CRITIC
//   nodeC  app :8894   ISOLATED seed    — THE CONTROL
//   nodeD  app :8890   shared seed      — THE READER   (opt-in: `start-node nodeD`)
//
// nodeD authored nothing and reads everything, which is what a real DHT buys.
// nodeC is on a different network seed, so it reads NOTHING — and that is the
// beat worth filming, because a local database would show the same records to
// both. The control is what makes the read-back a measurement.
//
// Run:
//   scripts/network.sh start
//   scripts/network.sh start-node nodeD
//   node scripts/demo/biology-claim-loop.mjs                 # local, safe
//   node scripts/demo/biology-claim-loop.mjs --pace 2500      # slower, for video
//
// IT WILL NOT TOUCH THE PILOT WITHOUT BEING TOLD TWICE. The live pilot is a
// shared DHT with other people on it; publishing there is not a rehearsal. See
// `--live` below, which requires an explicit app port AND an acknowledgement.
// ============================================================================
import { AdminWebsocket, AppWebsocket, CellType, encodeHashToBase64 } from '@holochain/client';

const PACE = Number(process.env.DEMO_PACE ?? argValue('--pace') ?? 1800);
const LIVE = process.argv.includes('--live');
const DRY = process.argv.includes('--dry');

// nodeA authors, nodeB critiques, nodeD reads, nodeC is the control. These are
// `scripts/network.sh`'s ports, which is the LOCAL network — so the defaults
// cannot reach the pilot even by accident.
// EACH NODE CARRIES ITS OWN APP ID, which is network.sh's convention and not
// `epistemic-resonance-happ`: it installs nodeA as `epistemic-net-a` and so on.
// The first version of this file assumed the sandbox's single app id and died on
// `AppNotFound` — caught by rehearsing against the real network rather than on
// camera, which is the entire argument for rehearsing.
const AUTHOR = { name: 'AUTHOR  (nodeA)', admin: 8899, app: 8898, appId: 'epistemic-net-a' };
const CRITIC = { name: 'CRITIC  (nodeB)', admin: 8897, app: 8896, appId: 'epistemic-net-b' };
const READER = { name: 'READER  (nodeD)', admin: 8891, app: 8890, appId: 'epistemic-net-d' };
const CONTROL = { name: 'CONTROL (nodeC)', admin: 8895, app: 8894, appId: 'epistemic-net-c' };

// AND ONE NAME IN HERE WAS WRONG FOR THE REASON ROW 8.94 NAMES, caught by the
// same rehearsal: the read is `get_retractions_for_claim`, and this file called
// `get_retractions_for`, because a grep for `pub fn get_retractions_for` matched
// the LONGER name and looked like a hit. An unvalidated pattern, third instance
// in one session. `check-spec-drift` asserts that every call site names a real
// extern, which is the gate that would have caught it had this file been in the
// set that gate reads.
//
// AND `--live` MUST NAME ITS PORTS, which is the half the header promised and
// the first version did not implement — it would have fallen back to the local
// ports above and published a "live" run to a sandbox, which is the worst
// outcome of the three: it looks like a pilot publish and is not one.
if (LIVE) {
  const need = ['DEMO_AUTHOR_ADMIN', 'DEMO_AUTHOR_APP', 'DEMO_CRITIC_ADMIN', 'DEMO_CRITIC_APP'];
  const missing = need.filter((k) => !process.env[k]);
  if (missing.length) {
    console.log('');
    console.log('  REFUSED. --live will not guess which conductor you mean.');
    console.log(`  missing: ${missing.join(', ')}`);
    console.log('  The defaults are the local network.sh ports, and falling back to them under');
    console.log('  --live would publish a sandbox run while calling it live.');
    process.exit(2);
  }
  AUTHOR.admin = Number(process.env.DEMO_AUTHOR_ADMIN); AUTHOR.app = Number(process.env.DEMO_AUTHOR_APP);
  CRITIC.admin = Number(process.env.DEMO_CRITIC_ADMIN); CRITIC.app = Number(process.env.DEMO_CRITIC_APP);
  // A live conductor is the desktop app's, which installs the single app id.
  const liveAppId = process.env.DEMO_APP_ID ?? 'epistemic-resonance-happ';
  AUTHOR.appId = liveAppId; CRITIC.appId = liveAppId;
  READER.appId = process.env.DEMO_READER_APP_ID ?? liveAppId;
  CONTROL.appId = process.env.DEMO_CONTROL_APP_ID ?? liveAppId;
  AUTHOR.name = `AUTHOR  (:${AUTHOR.app})`; CRITIC.name = `CRITIC  (:${CRITIC.app})`;
  // No reader or control on a live run unless they are named too: inventing
  // them would read zero and look like a failed DHT.
  READER.app = Number(process.env.DEMO_READER_APP ?? 0);
  CONTROL.app = Number(process.env.DEMO_CONTROL_APP ?? 0);
}

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i === -1 ? undefined : process.argv[i + 1];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const beat = async (ms = PACE) => { if (!DRY) await sleep(ms); };
const nowMicros = () => Date.now() * 1000;

// --- the recording's own typography -----------------------------------------
// Wide, slow and plain, because the output IS the artefact here. A dense
// harness log is unreadable at video resolution.
const W = 76;
function banner(n, title) {
  console.log('');
  console.log('═'.repeat(W));
  console.log(`  ${n}. ${title}`);
  console.log('═'.repeat(W));
}
function says(who, text) {
  console.log('');
  console.log(`  ${who}`);
  for (const line of wrap(text, W - 6)) console.log(`      ${line}`);
}
function note(text) {
  for (const line of wrap(text, W - 4)) console.log(`  ${line}`);
}
function wrap(text, width) {
  const out = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if ((line + ' ' + word).trim().length > width) { out.push(line.trim()); line = word; }
    else line = `${line} ${word}`;
  }
  if (line.trim()) out.push(line.trim());
  return out;
}

// --- the records ------------------------------------------------------------
// WRITTEN OUT IN FULL RATHER THAN GENERATED, because a viewer reads them. The
// claim-quality bar this project holds itself to applies: each one states
// something checkable, and the ones that are wrong are wrong in a way the
// critique can name.
// THE DATE IS LOCAL, NOT UTC, AND THAT IS DELIBERATE. `toISOString()` is UTC, so
// recording after midnight anywhere east of Greenwich put yesterday's date on
// screen — in Australia a run at 00:40 on the 3rd renders `…20261202`. Correct
// behaviour, wrong thing to show a viewer who is reading the date as "when this
// happened". Built from the local getters rather than a locale string, because
// `toLocaleDateString` depends on the host locale and this has to be stable.
const now = new Date();
const DOMAIN = `AbsoluteSize${now.getFullYear()}`
  + `${String(now.getMonth() + 1).padStart(2, '0')}`
  + `${String(now.getDate()).padStart(2, '0')}`;

const CLAIMS = {
  descent: {
    content:
      'A carrier can satisfy the covariance clause by CAUSAL DESCENT rather than by '
      + 'concurrent covariation: a quantity outside the organism\'s reach and causally '
      + 'upstream of its extent tracks that extent without the extent being able to move it. '
      + 'An egg is the worked case — maternal provisioning sets it, and the organism grew from it.',
    confidence: 'Moderate',
    tags: ['clause-2', 'causal-descent'],
  },
  clause7: {
    content:
      'Therefore the egg is held out ONLY by the aiming clause — the axis that is the sole '
      + 'excluder of 2 of 18 catalogued candidates and therefore carries no discriminating '
      + 'signal. The best candidate on every live axis is hostage to the weakest axis.',
    confidence: 'Moderate',
    tags: ['clause-7', 'hitting-set'],
  },
  strength: {
    content:
      'The egg fails the COVARIANCE clause on STRENGTH, at 3.4x the tolerance. That clause is '
      + 'a proportionality, so membership is conferred by correlation strength and not by a '
      + 'causal direction. Required: r^2 >= 1 - (tol/CV_target)^2 = 0.9205 at tol = 2^-6.47 '
      + 'and CV_adult = 4%. Observed, birth size to adult stature: r ~ 0.2-0.3, so r^2 = '
      + '0.04-0.09, leaving a residual of 3.82-3.92%. The egg explains 9.8% of the variance it '
      + 'would have to. The aiming clause is not needed to exclude it.',
    confidence: 'High',
    tags: ['clause-2', 'strength', 'r-squared'],
  },
  fixedPoint: {
    content:
      'The Bohr radius is the unique fixed point of "outside every reach": expanding the reach '
      + 'from individual to lineage to clade to biosphere, it is the only candidate whose '
      + 'exogeneity survives the terminal rung.',
    confidence: 'High',
    tags: ['clause-4', 'reach-ladder'],
  },
  minimality: {
    content:
      'The six-clause conjunction is a minimum hitting set over EIGHTEEN candidates, every one '
      + 'of them scored against concurrent covariation. With the egg and the womb that is '
      + 'twenty, and minimal over 18 is not minimal over 20 — so the irreducibility of the '
      + 'conjunction rests on a candidate set that excludes the two best-scoring entries by '
      + 'construction. Settling it needs per-clause failure vectors nobody present holds.',
    confidence: 'Hypothetical',
    tags: ['hitting-set', 'open'],
  },
};

const CRITIQUES = {
  logical: {
    mode: 'Logical',
    content:
      'A causal arrow is not set membership. The covariance clause is a proportionality; '
      + 'membership in it is conferred by how much of the target\'s variance the carrier '
      + 'accounts for. Descent was given a direction and never a strength, so the conclusion '
      + 'about which clause excludes the egg does not follow from the premises.',
  },
  methodological: {
    mode: 'Methodological',
    content:
      'The required quantity was never computed. r^2 >= 1 - (tol/CV_target)^2 is 0.9205 at '
      + 'CV_adult = 4%; the observed birth-size-to-adult-stature correlation of r ~ 0.2-0.3 '
      + 'gives r^2 = 0.04-0.09. The residual is 3.82-3.92%, which is 3.4x the tolerance. The '
      + 'claim is refuted by arithmetic available before it was made.',
  },
  evidential: {
    mode: 'Evidential',
    content:
      'The cited figure is one of two different quantities the source leaves unmarked: '
      + 'candidates failing ONLY this clause is 2 of 18, which is the hitting-set quantity, '
      + 'while instances the clause excludes is 5, which is the coverage quantity. A '
      + 'hitting-set argument and a coverage argument can be built from one clause with '
      + 'different numbers, and neither states which it used.',
  },
  derivation: {
    mode: 'Logical',
    content:
      'The claim holds and its derivation does not. "Outside every reach" is not checkable '
      + 'until the chain is run to its terminal rung, because two candidates — the Bohr radius '
      + 'and a geologically sorted aperture — are exogenous at clade and below. Uniqueness is '
      + 'a property of the last rung only, and the claim should say so.',
  },
};

// --- plumbing ---------------------------------------------------------------

// EVERY SOCKET THIS DRIVER OPENS, SO THAT IT CAN CLOSE THEM AND EXIT. The
// fourth rehearsal defect, and the only one that was invisible until a run
// went all the way through: the driver printed its closing banner and then
// HUNG FOREVER. Two live websockets per node keep Node's event loop alive, so
// the operator's terminal never came back — on camera that reads as a crash at
// the exact moment the demo has finished succeeding. Closing beats
// `process.exit()`, which can truncate stdout when it is a pipe rather than a
// terminal, and this script's output is piped whenever it is being recorded.
const OPEN_SOCKETS = [];
async function closeAll() {
  for (const close of OPEN_SOCKETS.splice(0)) {
    try { await close(); } catch { /* a socket the conductor already dropped */ }
  }
}

async function connect(node) {
  const admin = await AdminWebsocket.connect({
    url: new URL(`ws://localhost:${node.admin}`), wsClientOptions: { origin: 'demo' },
  });
  const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: node.appId });
  const app = await AppWebsocket.connect({
    url: new URL(`ws://localhost:${node.app}`), token, wsClientOptions: { origin: 'demo' },
  });
  const info = await app.appInfo();
  const ids = [];
  for (const cells of Object.values(info.cell_info))
    for (const c of cells) if (c?.type === CellType.Provisioned) ids.push(c.value.cell_id);
  if (!ids.length) throw new Error(`${node.name}: no provisioned cell for app '${node.appId}'`);
  for (const id of ids) {
    for (let i = 0; i < 30; i++) {
      try { await admin.authorizeSigningCredentials(id); break; }
      catch (e) { if (!String(e.message ?? e).includes('CellDisabled')) throw e; await sleep(1000); }
    }
  }
  OPEN_SOCKETS.push(() => app.client.close(), () => admin.client.close());
  return {
    name: node.name,
    me: ids[0][1],
    key: encodeHashToBase64(ids[0][1]).slice(0, 12),
    call: (fn, payload) => app.callZome(
      { role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload }, 60000),
  };
}

const entryHashOf = (record) => record.signed_action.hashed.content.data.entry_hash;

// A CRITIQUE'S TARGET MUST BE AN ENTRY HASH (SPEC §5.4) and `create_claim`
// returns an ACTION hash, so the record has to be read back to get it.
//
// AND THE NEW RECORD IS IDENTIFIED BY SET DIFFERENCE, NOT BY POSITION. The first
// version of this function took `records[records.length - 1]`, which assumes
// `get_claims_by_domain` returns insertion order. Nothing promises that — it is
// a DHT link read — and if the assumption were wrong the critiques below would
// attach to the WRONG CLAIM while the demo looked perfect on camera. Diffing the
// entry-hash set before and after cannot be wrong about which one is new.
async function publishClaim(node, spec) {
  const before = new Set(
    (await node.call('get_claims_by_domain', DOMAIN)).map((r) => encodeHashToBase64(entryHashOf(r))));
  await node.call('create_claim', {
    content: spec.content, domain: DOMAIN, author: node.me, timestamp: nowMicros(),
    evidence_hashes: [], confidence: spec.confidence, semantic_tags: spec.tags, source_mew: null,
  });
  const after = await node.call('get_claims_by_domain', DOMAIN);
  const fresh = after.filter((r) => !before.has(encodeHashToBase64(entryHashOf(r))));
  if (fresh.length !== 1) {
    throw new Error(
      `expected exactly one new claim in ${DOMAIN}, saw ${fresh.length}. `
      + 'Refusing to guess which one to critique — a demo that attaches a critique to the '
      + 'wrong claim is worse than one that stops.');
  }
  return { record: fresh[0], entryHash: entryHashOf(fresh[0]), total: after.length };
}

async function publishCritique(node, targetEntryHash, spec) {
  return node.call('create_critique', {
    target: targetEntryHash, target_type: 'Claim', critique_mode: spec.mode,
    content: spec.content, author: node.me, timestamp: nowMicros(),
    replication_attempted: false, evidence_hashes: [], species: null,
  });
}

// ============================================================================
async function main() {
  console.log('');
  console.log('  THE EPISTEMIC RESONANCE PROTOCOL — the loop, on a real DHT');
  console.log('  Disagreement with a name on it.');
  console.log('');
  note(`Four conductors. One authors, one critiques, one reads back having written `
    + `nothing, and one sits on a different network seed as the control. Domain: ${DOMAIN}`);

  if (LIVE && !process.env.DEMO_LIVE_ACK) {
    console.log('');
    console.log('  REFUSED. --live publishes to a shared DHT with other people on it.');
    console.log('  That is not a rehearsal and it cannot be undone: nothing in this');
    console.log('  protocol deletes. Set DEMO_LIVE_ACK=1 as well if you mean it.');
    process.exit(2);
  }
  if (DRY) {
    banner(0, 'DRY RUN — the script of the recording, nothing written');
    note('Every record below is printed in the order it would be published. No '
      + 'conductor is contacted, so this is safe to read on any machine.');
    printScript();
    return;
  }

  const author = await connect(AUTHOR);
  const critic = await connect(CRITIC);
  says('CONNECTED', `author ${author.key}…  critic ${critic.key}…  — two keys, two chains, `
    + 'and neither can write on the other\'s behalf.');
  await beat();

  // ---------------------------------------------------------------- 1
  banner(1, 'AN AUTHOR MAKES A CLAIM');
  const descent = await publishClaim(author, CLAIMS.descent);
  says(`${author.name} claims:`, CLAIMS.descent.content);
  note(`  confidence: ${CLAIMS.descent.confidence}   tags: ${CLAIMS.descent.tags.join(', ')}`);
  await beat();

  const clause7 = await publishClaim(author, CLAIMS.clause7);
  says(`${author.name} claims, building on it:`, CLAIMS.clause7.content);
  note(`  confidence: ${CLAIMS.clause7.confidence}`);
  note('This one is wrong. Nothing in the protocol knows that yet, and nothing in it');
  note('ever will — only another agent can say so, with their name attached.');
  await beat();

  // ---------------------------------------------------------------- 2
  banner(2, 'A SECOND AGENT DISAGREES, AND THE DISAGREEMENT HAS A TYPE');
  note('Five modes exist: Experiential, Methodological, Logical, Evidential,');
  note('Phenomenological. A critique carries one. It does not carry a score, and');
  note('there is nothing to upvote.');
  await beat(PACE / 2);

  for (const key of ['logical', 'methodological', 'evidential']) {
    const c = CRITIQUES[key];
    await publishCritique(critic, clause7.entryHash, c);
    says(`${critic.name} critiques [${c.mode}]:`, c.content);
    await beat();
  }

  // ---------------------------------------------------------------- 3
  banner(3, 'THE AUTHOR WITHDRAWS — AND A RETRACTION IS AN APPEND');
  const strength = await publishClaim(author, CLAIMS.strength);
  says(`${author.name} publishes what they believe now:`, CLAIMS.strength.content);
  await beat();

  await author.call('create_retraction', {
    target_claim: clause7.entryHash,
    reason:
      'Withdrawn. The critique is right and the error is nameable: descent was given a '
      + 'direction and never a strength. The covariance clause is a proportionality, so an '
      + 'arrow says which way the dependence runs and nothing about how much of the target it '
      + 'accounts for. Recomputed: 0.9205 required, 0.04-0.09 observed, 3.4x the tolerance.',
    replacement_claim: strength.entryHash,
    author: author.me,
    timestamp: nowMicros(),
  });
  says(`${author.name} retracts the claim above, and names its replacement.`,
    'The original claim is still there. It is still readable, still signed, still '
    + 'attributable. What is added is a record saying the author no longer stands by it '
    + 'and what they believe instead. Nothing was deleted, because nothing here can be.');
  await beat();

  // ---------------------------------------------------------------- 4
  banner(4, 'AND A CRITIQUE NEED NOT OVERTURN ANYTHING');
  const fixed = await publishClaim(author, CLAIMS.fixedPoint);
  says(`${author.name} claims:`, CLAIMS.fixedPoint.content);
  await beat(PACE / 2);
  await publishCritique(critic, fixed.entryHash, CRITIQUES.derivation);
  says(`${critic.name} critiques [${CRITIQUES.derivation.mode}]:`, CRITIQUES.derivation.content);
  note('The claim survives. Its derivation does not. No retraction follows, and the');
  note('record now holds both — which a score could not represent at all.');
  await beat();

  // ---------------------------------------------------------------- 5
  banner(5, 'SOME DISAGREEMENTS DO NOT RESOLVE, AND THAT IS ALSO STORED');
  const open = await publishClaim(author, CLAIMS.minimality);
  says(`${author.name} claims:`, CLAIMS.minimality.content);
  note('Nobody in this room can settle it. It needs data neither party holds. The');
  note('protocol\'s job here is to stop it being forgotten, not to decide it.');
  await beat();

  // ---------------------------------------------------------------- 6
  banner(6, 'A THIRD NODE READS IT BACK, HAVING WRITTEN NONE OF IT');
  let reader;
  try {
    if (!READER.app) throw new Error('no reader configured for this run');
    reader = await connect(READER);
  } catch (e) {
    note('nodeD is not up. It is opt-in: `scripts/network.sh start-node nodeD`.');
    note('Without it this beat cannot run, and it is the beat that proves the DHT is');
    note('real — so the demo is incomplete rather than merely shorter.');
    process.exitCode = 1;
  }
  if (reader) {
    // GOSSIP IS NOT INSTANT, AND PRETENDING IT IS WOULD BREAK THE BEAT. The
    // first rehearsal read ZERO here: nodeD had joined moments earlier and the
    // run took two seconds. So this polls, prints each attempt, and gives the
    // DHT a bounded chance to converge. A viewer watching the count climb from
    // 0 to 5 is better evidence than a number that was already right — it is
    // the network doing work on screen.
    const WANT = Object.keys(CLAIMS).length;
    let seen = [];
    for (let attempt = 1; attempt <= 20; attempt++) {
      seen = await reader.call('get_claims_by_domain', DOMAIN);
      note(`  attempt ${String(attempt).padStart(2)}: ${seen.length} of ${WANT} claims have reached this node`);
      if (seen.length >= WANT) break;
      await sleep(3000);
    }
    says(`${reader.name} reads domain ${DOMAIN}:`,
      `${seen.length} claims, and it authored none of them.`);
    const critiquesBack = await reader.call('get_critiques_for', clause7.entryHash);
    const retractionsBack = await reader.call('get_retractions_for_claim', clause7.entryHash);
    note(`  critiques on the withdrawn claim, as this node sees them: ${critiquesBack.length}`);
    note(`  retractions on it:                                        ${retractionsBack.length}`);
    note(`  this node's own key: ${reader.key}… — nothing above is signed by it.`);
    if (seen.length < WANT) {
      note('');
      note('  NOT EVERYTHING ARRIVED INSIDE THE WINDOW, and that is reported rather than');
      note('  hidden: a DHT converges, it does not commit globally. Re-reading later shows');
      note('  more. What is proven either way is that records written on two other');
      note('  conductors are readable here at all.');
    }
    await beat();
  }

  // ---------------------------------------------------------------- 7
  banner(7, 'THE CONTROL — A NODE ON A DIFFERENT NETWORK SEES NOTHING');
  note('This is the beat that separates a DHT from a database. nodeC runs the same');
  note('code, the same happ and a DIFFERENT network seed. If these records were');
  note('local state it would show them.');
  try {
    if (!CONTROL.app) throw new Error('no control configured for this run');
    const control = await connect(CONTROL);
    const blind = await control.call('get_claims_by_domain', DOMAIN);
    await beat(PACE / 2);
    says(`${control.name} reads the same domain:`, `${blind.length} claims.`);
    note(blind.length === 0
      ? '  Zero. Same code, same domain name, different network. The records are not here.'
      : `  ${blind.length} — UNEXPECTED. If this is not zero, nodeC is not isolated and the`
        + ' control is void; check network.sh\'s seeds before trusting beat 6.');
  } catch (e) {
    note(`  nodeC unreachable (${String(e.message ?? e).slice(0, 60)}) — the control did not run.`);
  }

  console.log('');
  console.log('═'.repeat(W));
  note('Claims, critiques with types, a retraction that names its replacement, a '
    + 'critique that overturned nothing, an open question, and a third party reading '
    + 'all of it back. Nothing deleted. Every record signed by the key that wrote it.');
  console.log('═'.repeat(W));
  console.log('');
  await closeAll();
}

function printScript() {
  const order = [
    ['CLAIM   ', CLAIMS.descent.content],
    ['CLAIM   ', CLAIMS.clause7.content],
    ['CRITIQUE [Logical]', CRITIQUES.logical.content],
    ['CRITIQUE [Methodological]', CRITIQUES.methodological.content],
    ['CRITIQUE [Evidential]', CRITIQUES.evidential.content],
    ['CLAIM   ', CLAIMS.strength.content],
    ['RETRACT ', 'the clause-7 claim, naming the strength claim as its replacement'],
    ['CLAIM   ', CLAIMS.fixedPoint.content],
    ['CRITIQUE [Logical]', CRITIQUES.derivation.content],
    ['CLAIM   ', CLAIMS.minimality.content],
    ['READ    ', 'nodeD reads every record back, having authored none of them'],
    ['CONTROL ', 'nodeC, on a different network seed, reads zero'],
  ];
  for (const [kind, text] of order) {
    console.log('');
    console.log(`  ${kind}`);
    for (const line of wrap(text, W - 6)) console.log(`      ${line}`);
  }
  console.log('');
  note('10 records: 5 claims, 4 critiques, 1 retraction. Critiques are rate-limited to '
    + '20 per hour and claims are not limited at all, so this fits in one sitting with no '
    + 'waiting on camera.');
}

main().catch(async (e) => { console.error(e); await closeAll(); process.exit(1); });
