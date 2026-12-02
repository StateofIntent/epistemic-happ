#!/usr/bin/env node
// ============================================================================
// scripts/publish/publish-biology-claims.mjs — puts the biology findings into
// the protocol as real records.
//
// WHY THIS IS NOT IN `demo/` AND NOT IN `live-verify/`. The demo driver next
// door writes records to be watched and asserts nothing; a live-verify harness
// asserts and a failure is a red. This does neither. It WRITES PERMANENT
// RECORDS, and the protocol has no delete — not merely unexposed, absent from
// the integrity zome. So its own directory, with the refusals below as the
// substitute for an undo.
//
// WHAT IT PUBLISHES. The eleven claims, two critiques, two retractions and
// three evidence records transcribed from
// `~/epi-outreach-drafts/biology-claims-for-the-happ-2026-12-02.md`. Content is
// copied from that file rather than paraphrased, because the file is the
// reviewed artefact and this is a transport.
//
// ---------------------------------------------------------------------------
// ONE AGENT PUBLISHES EVERYTHING, AND THAT IS A CLAIM ABOUT THE HISTORY RATHER
// THAN A SIMPLIFICATION.
//
// The demo driver uses two agents, and its narration says the quiet part: only
// another agent can tell you your claim is wrong. That is the two-party case.
// This set is the other case. Claim 5 was pre-registered with its prediction,
// the author ran the test, the test refuted it, and the author retracted. There
// was no second party. Recording those critiques as somebody else's would be
// false, so they are the author's own.
//
// THE PROTOCOL PERMITS IT AND THE RETRACTIONS REQUIRE IT. `validate_retraction`
// holds `claim.author == retraction.author` with the reason stated in the
// error: "A Retraction can only be published by the claim's own author — it
// records that the author no longer stands by it, not that someone else
// disagrees. Use a Critique for that."
// ---------------------------------------------------------------------------
// THE PUBLICATION ORDER IS A DEPENDENCY ORDER AND THE SOURCE FILE'S IS OFF BY
// ONE STEP.
//
// The file says to publish claim, then critique, then retraction. But
// `Retraction.replacement_claim` is an `Option<EntryHash>` and
// `validate_retraction` calls `must_get_entry` on it — so the REPLACEMENT must
// exist before the retraction that names it. The order here is therefore:
//
//   Claim 5 → Critique of 5 → Claim 6 → Retraction of 5 (naming 6)
//   Claim 7 → Critique of 7 → Claim 8 → Retraction of 7 (naming 8)
//
// Read off the validation, not inferred.
// ---------------------------------------------------------------------------
// THREE REFUSALS, BECAUSE THERE IS NO UNDO.
//
//   1. It will not touch the pilot without being told twice — `--live` needs
//      PUBLISH_LIVE_ACK set AND explicit ports. Same shape as the demo
//      driver's, for the same reason: the pilot is a shared DHT with other
//      people on it.
//   2. It REFUSES IF THE DOMAIN ALREADY HOLDS CLAIMS, unless `--again`. A
//      second run would duplicate eleven permanent claims, and the first
//      rehearsal of anything in this project has found a defect four times out
//      of four. `--again` exists because a deliberate re-publish onto a wiped
//      local network is the normal rehearsal loop.
//   3. `--dry` contacts no conductor at all.
//
// Run:
//   node scripts/publish/publish-biology-claims.mjs --dry      # read it first
//   scripts/network.sh start                                   # local, throwaway
//   node scripts/publish/publish-biology-claims.mjs            # rehearse here
// ============================================================================
import { AdminWebsocket, AppWebsocket, CellType, encodeHashToBase64 } from '@holochain/client';
// THE CLIENT DOES NOT RE-EXPORT A DECODER, measured rather than assumed: its
// only codec exports are decodeHashFromBase64 and encodeHashToBase64. A
// record's `entry.Present.entry` is raw msgpack — 552 bytes for a Claim — so
// reading a field out of it needs the decoder directly. `@msgpack/msgpack`
// arrives as a transitive dependency of the client and is pinned by the
// lockfile alongside it.
import { decode } from '@msgpack/msgpack';

const DRY = process.argv.includes('--dry');
const LIVE = process.argv.includes('--live');
const AGAIN = process.argv.includes('--again');
const DOMAIN = 'morphogenesis';
const W = 76;

// nodeA on the local network from `scripts/network.sh`. EACH NODE CARRIES ITS
// OWN APP ID, which is that script's convention and the first rehearsal defect
// the demo driver found.
const AUTHOR = LIVE
  ? { name: 'PILOT', admin: Number(argValue('--admin')), app: Number(argValue('--app')), appId: argValue('--app-id') }
  : { name: 'nodeA', admin: 8899, app: 8898, appId: 'epistemic-net-a' };

// THE THIRD-PARTY READ, AND WHY IT IS A SEPARATE MODE RATHER THAN PART OF THE
// RUN. The read-back at the end of a publish happens on the node that just
// wrote everything, which is the author reading their own work. That is worth
// printing — it proves the writes landed — and it is NOT evidence that anyone
// else can see them. `--verify-from` connects to a node that authored none of
// it and reads the domain cold. nodeD is the opt-in third member of the shared
// DHT; nodeC is on a different network seed and should read ZERO, which is the
// control.
const READERS = {
  nodeD: { name: 'nodeD', admin: 8891, app: 8890, appId: 'epistemic-net-d' },
  nodeC: { name: 'nodeC (different seed — the control)', admin: 8895, app: 8894, appId: 'epistemic-net-c' },
};
const VERIFY_FROM = argValue('--verify-from');

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i === -1 ? undefined : process.argv[i + 1];
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function wrap(text, width) {
  const out = []; let line = '';
  for (const word of String(text).split(/\s+/)) {
    if ((line + ' ' + word).trim().length > width) { out.push(line.trim()); line = word; }
    else line += ' ' + word;
  }
  if (line.trim()) out.push(line.trim());
  return out;
}
const say = (label, text) => {
  console.log('');
  console.log(`  ${label}`);
  for (const l of wrap(text, W - 6)) console.log(`      ${l}`);
};
const note = (t) => { for (const l of wrap(t, W - 2)) console.log(`  ${l}`); };

// THE DISCLOSURE LINE, AND WHY IT IS A STRING CONSTANT RATHER THAN A TAG.
// Only `Mew` and `Claim` carry `semantic_tags` — measured in the integrity
// zome, not assumed. `Critique`'s fields are target, target_type,
// critique_mode, content, author, timestamp, replication_attempted,
// evidence_hashes, species and past_cone; `Retraction`'s are target_claim,
// reason, replacement_claim, author and timestamp. Neither has anywhere to put
// a tag, so for those two the disclosure goes in the prose field — the same
// sentence in both places.
const ASSIST = ' Produced with Claude, as the claim it targets was.';
const TAG = 'assisted:claude';

// ---------------------------------------------------------------------------
// THE RECORDS. Content transcribed from the reviewed file.
// ---------------------------------------------------------------------------
const EVIDENCE = {
  gravHead: {
    evidence_type: 'Text',
    content:
      'The derivation Delta-psi / (rho g) giving a hydrostatic ceiling of 122 to 130 metres, '
      + 'against a tallest measured Sequoia of 112.7 metres; and the two properties the route '
      + 'requires — fixed orientation relative to gravity, and a density contrast with the '
      + 'surroundings — which together are why motility kills it.',
  },
  diatomic: {
    evidence_type: 'Study',
    content:
      'Diatomic spectroscopic constants, well depth against well position within a stratum: '
      + '-0.794 for hydrides (n = 10, p = 0.006), -0.974 for heavier main-group (n = 4, '
      + 'p = 0.026), -0.794 for first-row multiple bonds (n = 6, p = 0.059). The halogen '
      + 'stratum reads -0.048 on four points, which is one molecule: dropping F2 and its '
      + 'textbook lone-pair anomaly takes it to -0.972. Badger\'s relation holds at -0.85 to '
      + '-0.997 throughout.',
  },
  syntheticCircuit: {
    evidence_type: 'Study',
    content:
      'A synthetic reaction-diffusion circuit whose pattern length moves hard under plasmid '
      + 'copy number and not at all under temperature or nutrient — one corner of the '
      + 'sequence/environment square.',
  },
};

const CLAIMS = {
  c1: {
    label: 'Claim 1 — the standing negative',
    confidence: 'High',
    tags: ['role:negative', 'scope:motile-animal', 'clauses:1-7', 'clause5:one-sided', 'revised:2026-12-03'],
    content:
      'No quantity exists that has the dimension of length, covaries with an organism\'s global '
      + 'extent, is determinable from local state, is unchanged by the organism through any '
      + 'route of access, and carries at least 6.47 bits of precision — aimed at the organism\'s '
      + 'own extent, in any motile animal.',
  },
  c2: {
    label: 'Claim 2 — the irreducibility criterion',
    confidence: 'High',
    tags: ['role:structure', 'method:hitting-set', 'form:iff', 'revised:2026-12-03'],
    content:
      'Given that local readability fails no candidate alone, the six-clause set — dimension, '
      + 'covariance, exogeneity, precision, motile scope, and aimed-at-own-extent — is the '
      + 'unique minimum hitting set over the candidate mechanisms if and only if each of those '
      + 'six has a candidate failing only that clause. Both directions hold: a missing witness '
      + 'makes the set minus that clause a hitting set one smaller, and a full set of witnesses '
      + 'forces every clause into every hitting set.',
  },
  c2b: {
    label: 'Claim 2b — what the criterion is currently worth',
    confidence: 'High',
    tags: ['role:structure', 'status:open', 'witnesses:5-of-6'],
    content:
      'Five of the six required witnesses are named: a bounded pool for dimension, the atomic '
      + 'radius for covariance, dilution-titration for exogeneity, an acoustic resonance route '
      + 'for precision, and the gravitational head for motile scope. The sixth, for '
      + 'aimed-at-own-extent, is not named. So the conjunction is six clauses if such a '
      + 'candidate exists and five clauses if it does not, and nothing currently settles which. '
      + 'The falsifier: name a candidate failing only the aimed-at-own-extent clause, or show '
      + 'that none exists — and such a candidate must PASS the motile-scope clause, so it must '
      + 'be aimed at the organism\'s own extent while working only in some motile animals.',
  },
  c3: {
    label: 'Claim 3 — the demotion',
    confidence: 'Moderate',
    tags: ['role:demotion', 'clause:3'],
    content:
      'Local readability never excluded any candidate. It returned zero failures across all '
      + 'eighteen applicable candidates, so it is definitional rather than exclusionary and '
      + 'sits outside the irreducible set.',
  },
  c4: {
    label: 'Claim 4 — the occupied route',
    confidence: 'Moderate',
    tags: ['role:scope', 'clause:6', 'mechanism:occupied'],
    evidence: ['gravHead'],
    content:
      'The motile-scope clause is the only clause excluding the gravitational head, which '
      + 'passes all six others. That mechanism is occupied rather than absent: in vascular land '
      + 'plants the hydrostatic ceiling is 122 to 130 metres and the tallest measured Sequoia '
      + 'is 112.7 metres.',
  },
  c5: {
    label: 'Claim 5 — published at the confidence it was actually held at',
    confidence: 'High',
    tags: ['role:support', 'object:morse-potential'],
    content:
      'Nothing about the depth of a potential well constrains its position. Depth and position '
      + 'are independent parameters, so an individuation criterion can never license a '
      + 'magnitude.',
  },
  c6: {
    label: 'Claim 6 — the replacement for Claim 5',
    confidence: 'Moderate',
    tags: ['role:support', 'register:function-parameters', 'supersedes:claim-5'],
    content:
      'Well depth and well position are independent parameters of the function, and the '
      + 'statistical coupling between them runs through a tabulated constant — so the coupling '
      + 'transmits a length rather than supplying one. An individuation criterion still cannot '
      + 'license a magnitude.',
  },
  c7: {
    label: 'Claim 7 — published as it stood',
    confidence: 'Moderate',
    tags: ['role:closure', 'route:environmental'],
    content:
      'The environmental route out of the negative dies on the precision clause: an '
      + 'environmental correlation of R-squared about 0.2 gives 0.16 bits against the 6.47 bits '
      + 'required, a shortfall of forty times.',
  },
  c8: {
    label: 'Claim 8 — the replacement for Claim 7',
    confidence: 'Moderate',
    tags: ['role:closure', 'form:iff', 'supersedes:claim-7'],
    content:
      'The two sets cannot meet, and the reason is a quantifier rather than a bound: exogeneity '
      + 'quantifies over the organism\'s entire reach, sequence and environment together, so any '
      + 'channel that moves global size is inside the channel exogeneity is about. The sets are '
      + 'disjoint if and only if the channel that moves global size is the channel exogeneity '
      + 'quantifies over.',
  },
  c9: {
    label: 'Claim 9 — an open premise, at low confidence',
    confidence: 'Tentative',
    tags: ['role:premise', 'status:open', 'n:2'],
    evidence: ['syntheticCircuit'],
    content:
      'Sequence access and environmental access to a quantity are orthogonal rather than a '
      + 'convenient decomposition. Two systems sit at opposite corners: a synthetic '
      + 'reaction-diffusion circuit whose pattern length moves hard under plasmid copy number '
      + 'and not at all under temperature or nutrient, and a molecular reference pinned under '
      + 'sequence and slack under environment at 1.5 to 3.5 per cent.',
  },
  c10: {
    label: 'Claim 10 — the asymmetry, with its mechanism',
    confidence: 'Moderate',
    tags: ['role:asymmetry', 'dimension:time', 'mechanism:broadcast'],
    content:
      'A single exogenous time exists and is read: the solar day at 86,400 seconds passes every '
      + 'load-bearing clause except covariance with the organism\'s extent. So there is a '
      + 'working traceability chain in time and none in length, and the asymmetry has a '
      + 'mechanism — the day broadcasts one shared signal to every point on the surface '
      + 'simultaneously, and no length broadcasts.',
  },
};

const CRITIQUES = {
  of5: {
    label: 'Critique of Claim 5 [Evidential]',
    target: 'c5',
    mode: 'Evidential',
    replication_attempted: true,
    evidence: ['diatomic'],
    content:
      'The test was pre-registered with its prediction — plot well depth against well position '
      + 'within a stratum, prediction weak or absent — and run on diatomic spectroscopic '
      + 'constants. It returned -0.794 for hydrides (n = 10, p = 0.006), -0.974 for heavier '
      + 'main-group (n = 4, p = 0.026), -0.794 for first-row multiple bonds (n = 6, p = 0.059), '
      + 'and an apparent -0.048 for halogens which is one molecule: dropping F2 and its '
      + 'textbook lone-pair anomaly takes that stratum to -0.972. Badger\'s relation holds at '
      + '-0.85 to -0.997 throughout. The unqualified claim is false.',
  },
  of7: {
    label: 'Critique of Claim 7 [Methodological]',
    target: 'c7',
    mode: 'Methodological',
    replication_attempted: false,
    content:
      'The 0.16-bit figure measures how well an individual can read its environment, which is '
      + 'the local-readability clause, not the precision clause. A bound on one channel is not a '
      + 'bound on the route. Measured on the other channel, stabilising selection at 1 per cent '
      + 'coefficient of variation gives 6.64 bits and clears the bracket. The route is open and '
      + 'conditional on mutational variation — it holds below about 0.2 per cent and fails above '
      + 'about 0.5 per cent — not closed. The arithmetic of the original was correct; what '
      + 'fails is which channel the figure measures, which is why this is methodological rather '
      + 'than evidential.',
  },
};

const RETRACTIONS = {
  of5: {
    label: 'Retraction of Claim 5',
    target: 'c5',
    replacement: 'c6',
    reason:
      'The unqualified form is false and was pre-registered as falsifiable before it was '
      + 'tested, which is why it could be caught at all. What survives is narrower and is a '
      + 'different claim, published as the replacement: depth and position are independent '
      + 'parameters of the function, and the statistical coupling runs through a tabulated '
      + 'constant, so it transmits a length rather than supplying one. The claim that nothing '
      + 'can license a magnitude survives; the claim that nothing constrains position does not. '
      + 'The error was holding one statement in two registers for weeks — free parameters of a '
      + 'function, and statistical independence in nature, read as the same thing.',
  },
  of7: {
    label: 'Retraction of Claim 7',
    target: 'c7',
    replacement: 'c8',
    reason:
      'The closure was computed on the wrong channel. The route is reopened, not resolved, and '
      + 'its status is conditional on a quantity nobody has measured. The replacement closes it '
      + 'from the other side and needs no disputed figure: exogeneity quantifies over the '
      + 'organism\'s whole reach, sequence and environment together, so an environmental channel '
      + 'is inside the channel being quantified over and the two coincide.',
  },
};

// THE ORDER, WHICH IS THE DEPENDENCY ORDER. Replacements precede the
// retractions that name them, because `validate_retraction` calls
// `must_get_entry` on `replacement_claim`.
const ORDER = [
  ['claim', 'c1'], ['claim', 'c2'], ['claim', 'c2b'], ['claim', 'c3'], ['claim', 'c4'],
  ['claim', 'c5'], ['critique', 'of5'], ['claim', 'c6'], ['retraction', 'of5'],
  ['claim', 'c7'], ['critique', 'of7'], ['claim', 'c8'], ['retraction', 'of7'],
  ['claim', 'c9'], ['claim', 'c10'],
];

// --- plumbing ---------------------------------------------------------------
const OPEN_SOCKETS = [];
async function closeAll() {
  for (const close of OPEN_SOCKETS.splice(0)) {
    try { await close(); } catch { /* conductor already dropped it */ }
  }
}

async function connect(node) {
  const admin = await AdminWebsocket.connect({
    url: new URL(`ws://localhost:${node.admin}`), wsClientOptions: { origin: 'publish' },
  });
  const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: node.appId });
  const app = await AppWebsocket.connect({
    url: new URL(`ws://localhost:${node.app}`), token, wsClientOptions: { origin: 'publish' },
  });
  const info = await app.appInfo();
  const ids = [];
  for (const cells of Object.values(info.cell_info))
    for (const c of cells) if (c?.type === CellType.Provisioned) ids.push(c.value.cell_id);
  if (!ids.length) throw new Error(`${node.name}: no provisioned cell for app '${node.appId}'`);
  for (const id of ids) {
    for (let i = 0; i < 30; i += 1) {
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

// A CRITIQUE'S TARGET AND A RETRACTION'S TARGET ARE BOTH ENTRY HASHES, and
// `create_claim` returns an ACTION hash — so each claim is read back to get its
// entry hash. The new record is identified by SET DIFFERENCE and never by
// position: `get_claims_by_domain` is a DHT link read and nothing promises
// insertion order, so taking the last element would attach a critique to the
// wrong claim while the run looked perfect.
async function publishClaim(node, spec, evidenceHashes) {
  const before = new Set((await node.call('get_claims_by_domain', DOMAIN))
    .map((r) => encodeHashToBase64(entryHashOf(r))));
  await node.call('create_claim', {
    content: spec.content,
    domain: DOMAIN,
    author: node.me,
    timestamp: Date.now() * 1000,
    evidence_hashes: evidenceHashes ?? [],
    confidence: spec.confidence,
    semantic_tags: [...spec.tags, TAG],
    source_mew: null,
  });
  for (let i = 0; i < 30; i += 1) {
    const after = await node.call('get_claims_by_domain', DOMAIN);
    const fresh = after.filter((r) => !before.has(encodeHashToBase64(entryHashOf(r))));
    if (fresh.length === 1) return entryHashOf(fresh[0]);
    if (fresh.length > 1) throw new Error('more than one new claim appeared; cannot attribute');
    await sleep(500);
  }
  throw new Error(`claim did not appear in domain ${DOMAIN}`);
}

async function publishEvidence(node, spec) {
  return node.call('create_evidence', {
    content: spec.content,
    evidence_type: spec.evidence_type,
    source_url: null,
    author: node.me,
    timestamp: Date.now() * 1000,
  });
}

// --- the run ----------------------------------------------------------------
async function main() {
  console.log('');
  console.log('  PUBLISHING THE BIOLOGY FINDINGS AS PROTOCOL RECORDS');
  console.log('');
  note(`${ORDER.filter((o) => o[0] === 'claim').length} claims, `
    + `${ORDER.filter((o) => o[0] === 'critique').length} critiques, `
    + `${ORDER.filter((o) => o[0] === 'retraction').length} retractions, `
    + `${Object.keys(EVIDENCE).length} evidence records. Domain: ${DOMAIN}`);
  note('One author publishes all of it, because the critiques are the author catching '
    + 'their own error and recording them as somebody else\'s would be false. '
    + 'A retraction can only be published by the claim\'s own author in any case.');

  if (LIVE && !process.env.PUBLISH_LIVE_ACK) {
    console.log('');
    console.log('  REFUSED. --live writes PERMANENT records to a shared DHT with other');
    console.log('  people on it, and nothing in this protocol deletes. Set');
    console.log('  PUBLISH_LIVE_ACK=1 as well if you mean it.');
    process.exit(2);
  }
  if (LIVE && !(AUTHOR.admin && AUTHOR.app && AUTHOR.appId)) {
    console.log('');
    console.log('  REFUSED. --live needs --admin, --app and --app-id given explicitly.');
    console.log('  There is no default that could reach the pilot by accident.');
    process.exit(2);
  }

  // --verify-from reads and writes nothing. It is the only mode that can be run
  // repeatedly against a published domain without consequence.
  if (VERIFY_FROM) {
    const spec = READERS[VERIFY_FROM];
    if (!spec) {
      console.log(`  Unknown reader '${VERIFY_FROM}'. Known: ${Object.keys(READERS).join(', ')}`);
      process.exit(64);
    }
    const reader = await connect(spec);
    console.log('');
    note(`READING FROM ${spec.name}, key ${reader.key}… — this node authored none of it.`);
    const claims = await reader.call('get_claims_by_domain', DOMAIN);
    console.log('');
    note(`  claims visible in '${DOMAIN}': ${claims.length}`);
    // FIND CLAIM 5 AND CLAIM 7 BY THEIR OPENING WORDS, not by position, because a
    // DHT link read promises no order.
    //
    // AND THE FIRST VERSION OF THIS FUNCTION REPORTED "NOT VISIBLE" FOR BOTH
    // WHILE ALL ELEVEN CLAIMS WERE SITTING RIGHT THERE. It ran
    // `JSON.stringify` over `entry.Present.entry` looking for the needle —
    // which is msgpack bytes, so stringify yielded `{"0":123,"1":34,…}` and no
    // substring could ever match. The claim count printed on the line above it
    // is the only reason the contradiction was visible at all; on its own the
    // function would have been read as "the critiques did not propagate."
    // A finder that cannot find anything is the same defect as a gate that
    // cannot fail, so the probe below asserts it finds what it is looking for.
    const contentOf = (r) => {
      try { return decode(r.entry.Present.entry).content ?? ''; }
      catch { return ''; }
    };
    const find = (needle) => claims.find((r) => contentOf(r).includes(needle));
    for (const [label, needle] of [['Claim 5', 'Nothing about the depth'], ['Claim 7', 'environmental route out']]) {
      const rec = find(needle);
      if (!rec) { note(`  ${label}: NOT VISIBLE from this node`); continue; }
      const eh = rec.signed_action.hashed.content.data.entry_hash;
      const cr = await reader.call('get_critiques_for', eh);
      const rt = await reader.call('get_retractions_for_claim', eh);
      note(`  ${label}: visible, with ${cr.length} critique(s) and ${rt.length} retraction(s)`);
    }
    // THE FINDER IS PROVED CAPABLE OF FINDING, because the version before this
    // one silently could not. If a domain holds claims and no needle matches,
    // that is an instrument failure and it says so rather than reporting an
    // absence.
    if (claims.length && !find('Nothing about the depth') && !find('environmental route out')) {
      console.log('');
      note('INSTRUMENT FAILURE, not an absence: this node can see '
        + `${claims.length} claims in the domain and the finder matched none of them. `
        + 'Do not read the lines above as "the records did not propagate."');
      process.exitCode = 1;
    }
    console.log('');
    note(claims.length
      ? 'So the records are readable by a node that wrote none of them.'
      : 'ZERO. If this is nodeC that is the control working. If it is nodeD, gossip '
        + 'has not arrived yet — wait and re-run; this mode is free to repeat.');
    await closeAll();
    return;
  }

  if (DRY) {
    console.log('');
    console.log('  DRY RUN — every record in publication order, no conductor contacted.');
    for (const [kind, key] of ORDER) {
      const spec = kind === 'claim' ? CLAIMS[key] : kind === 'critique' ? CRITIQUES[key] : RETRACTIONS[key];
      const body = kind === 'retraction' ? spec.reason + ASSIST
        : kind === 'critique' ? spec.content + ASSIST : spec.content;
      say(spec.label.toUpperCase(), body);
      if (kind === 'claim') note(`      confidence: ${spec.confidence}   tags: ${[...spec.tags, TAG].join(', ')}`);
      if (kind === 'retraction') note(`      replacement: ${CLAIMS[spec.replacement].label}`);
      if (spec.evidence) note(`      evidence: ${spec.evidence.map((e) => EVIDENCE[e].evidence_type).join(', ')}`);
    }
    console.log('');
    note('The disclosure line is appended to every critique\'s content and every '
      + 'retraction\'s reason, because only Mew and Claim carry semantic_tags. '
      + 'Claims carry it as a tag instead.');
    return;
  }

  const node = await connect(AUTHOR);
  console.log('');
  note(`Publishing as ${node.name}, key ${node.key}…`);

  // REFUSAL 2. A second run duplicates eleven permanent claims and the protocol
  // has no delete, so an occupied domain stops it rather than warning.
  const existing = await node.call('get_claims_by_domain', DOMAIN);
  if (existing.length && !AGAIN) {
    console.log('');
    console.log(`  REFUSED. Domain '${DOMAIN}' already holds ${existing.length} claim(s).`);
    console.log('  Publishing again would duplicate permanent records that cannot be');
    console.log('  deleted. Pass --again if that is what you want — on a wiped local');
    console.log('  network it is the normal rehearsal loop.');
    await closeAll();
    process.exitCode = 2;
    return;
  }

  const evidenceHashes = {};
  for (const [key, spec] of Object.entries(EVIDENCE)) {
    evidenceHashes[key] = await publishEvidence(node, spec);
    note(`  evidence published: ${key} (${spec.evidence_type})`);
  }

  const entryHashes = {};
  const manifest = [];
  for (const [kind, key] of ORDER) {
    if (kind === 'claim') {
      const spec = CLAIMS[key];
      const ev = (spec.evidence ?? []).map((e) => evidenceHashes[e]);
      entryHashes[key] = await publishClaim(node, spec, ev);
      say(spec.label.toUpperCase(), spec.content);
      note(`      confidence: ${spec.confidence}`);
      manifest.push([spec.label, entryHashes[key]]);
    } else if (kind === 'critique') {
      const spec = CRITIQUES[key];
      await node.call('create_critique', {
        target: entryHashes[spec.target],
        target_type: 'Claim',
        critique_mode: spec.mode,
        content: spec.content + ASSIST,
        author: node.me,
        timestamp: Date.now() * 1000,
        replication_attempted: spec.replication_attempted,
        evidence_hashes: (spec.evidence ?? []).map((e) => evidenceHashes[e]),
        species: null,
        past_cone: [],
      });
      say(spec.label.toUpperCase(), spec.content + ASSIST);
      manifest.push([spec.label, null]);
    } else {
      const spec = RETRACTIONS[key];
      await node.call('create_retraction', {
        target_claim: entryHashes[spec.target],
        reason: spec.reason + ASSIST,
        replacement_claim: entryHashes[spec.replacement],
        author: node.me,
        timestamp: Date.now() * 1000,
      });
      say(spec.label.toUpperCase(), spec.reason + ASSIST);
      note(`      replacement: ${CLAIMS[spec.replacement].label}`);
      manifest.push([spec.label, null]);
    }
  }

  // READ BACK WHAT IS ACTUALLY THERE, rather than reporting what was sent.
  console.log('');
  console.log('═'.repeat(W));
  const claimsBack = await node.call('get_claims_by_domain', DOMAIN);
  const critiques5 = await node.call('get_critiques_for', entryHashes.c5);
  const critiques7 = await node.call('get_critiques_for', entryHashes.c7);
  const retr5 = await node.call('get_retractions_for_claim', entryHashes.c5);
  const retr7 = await node.call('get_retractions_for_claim', entryHashes.c7);
  note(`READ BACK from the DHT, not from what this script sent:`);
  note(`  claims in '${DOMAIN}': ${claimsBack.length}`);
  note(`  critiques on Claim 5: ${critiques5.length}   retractions on it: ${retr5.length}`);
  note(`  critiques on Claim 7: ${critiques7.length}   retractions on it: ${retr7.length}`);
  console.log('');
  note('MANIFEST — entry hashes for the claims, so any of them can be cited:');
  for (const [label, hash] of manifest) {
    if (hash) console.log(`    ${encodeHashToBase64(hash)}  ${label}`);
  }
  console.log('═'.repeat(W));
  console.log('');
  await closeAll();
}

main().catch(async (e) => { console.error(e); await closeAll(); process.exit(1); });
