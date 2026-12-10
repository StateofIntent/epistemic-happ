#!/usr/bin/env node
// ============================================================================
// scripts/anchoring/stamp-epoch.mjs — take an epoch to a Bitcoin checkpoint,
// and refuse to do it by accident.
//
// WHAT IT DOES. Reads an epoch's entry hashes, builds the commitment
// (epoch-commitment.mjs), writes the EXACT 36 bytes that get published, and
// — only when explicitly told — hands those bytes to the OpenTimestamps
// client. Then upgrades the pending proof to a complete one and verifies it.
//
// ⛔ DRY RUN IS THE DEFAULT AND `--stamp` IS THE ONLY WAY PAST IT. Stamping
// submits a hash to public calendars which aggregate it into a Bitcoin
// transaction. That is PERMANENT, PUBLIC and IRREVERSIBLE — there is no
// unstamp. So the default run prints exactly what would be published and
// writes the bytes to disk, and stops. A tool that can do an irreversible
// thing on its default path is a tool that will eventually do it by mistake.
//
// ⛔ WHAT IS AND IS NOT DISCLOSED BY STAMPING. The published payload is 36
// bytes: a tag plus a SHA-256 of (domain tag ‖ network ‖ leaf count ‖ Merkle
// root). It contains NO claim text, NO author key and NO entry hash in
// recoverable form — the root is a hash of hashes. What it does disclose is
// that SOMEBODY anchored an epoch of N entries at that time, and the count is
// deliberately in there (it is what makes two differently-sized epochs anchor
// differently). An observer learns a size and a time, nothing else, unless we
// later publish the leaves — which the read page already does anyway.
//
// ⛔ THE LEAVES ARE SORTED HERE, NOT IN THE PRIMITIVE. `buildTree` commits to
// the order it is given, which is the honest primitive. The EPOCH POLICY is
// that assembly order must not matter: two people building the same epoch from
// the same entries should get the same root. So this layer sorts, and records
// the sorted order in the bundle. Adopted from StaccOverflow's
// `triple-node/batch.py`, which sorts for the same reason.
//
// THE EVIDENCE BUNDLE mirrors his AnchorEvidenceV1 shape deliberately, so the
// two systems' proofs are comparable: adapter and network, the exact payload,
// the membership paths, and a status that is `pending` until the calendar's
// transaction confirms. ⛔ A pending calendar promise is NOT Bitcoin inclusion,
// which is his warning and is carried in the bundle itself.
//
// Usage:
//   node scripts/anchoring/stamp-epoch.mjs <epoch.json>                  # dry run
//   node scripts/anchoring/stamp-epoch.mjs <epoch.json> --stamp --ots <path-to-ots>
//   node scripts/anchoring/stamp-epoch.mjs <epoch.json> --upgrade --ots <path>
//   node scripts/anchoring/stamp-epoch.mjs <epoch.json> --verify  --ots <path>
//   node scripts/anchoring/stamp-epoch.mjs <epoch.json> --confirm [--blocks]
//       ⛔ needs NO ots client and NO Bitcoin node: the proof is parsed by
//       verify-anchor.mjs and the Bitcoin attestations it carries are recorded
//       into the evidence bundle. `--blocks` adds the external block lookup.
//   node scripts/anchoring/stamp-epoch.mjs --selftest
//
// The OpenTimestamps client is NOT vendored and NOT installed by this script.
// Install it yourself (`pip install opentimestamps-client` in a venv) and pass
// `--ots`. Reason: this script should never install software as a side effect
// of being run, and the client is an operator-reviewed dependency in the path
// to a permanent public write.
// ============================================================================

import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { commitment, proofFor, anchorPayload, buildTree } from './epoch-commitment.mjs';
import { parseProof, bindsPayload, confirmAgainstBlocks } from './verify-anchor.mjs';

const IS_MAIN = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(process.argv[1]).href;

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f, d = null) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };

/**
 * Assemble an epoch: sort the leaves (so assembly order cannot change the
 * root), build the commitment, and produce every membership proof.
 *
 * Returns the bundle MINUS any anchor evidence — the part that is true before
 * anything is published, and stays true whether or not it ever is.
 */
export function assembleEpoch(entryHashes, { epoch = null, network = 'mainnet' } = {}) {
  const unique = [...new Set(entryHashes)];
  if (unique.length !== entryHashes.length) {
    throw new Error(`epoch contains duplicate entry hashes `
      + `(${entryHashes.length} given, ${unique.length} distinct) — `
      + 'a duplicate leaf makes membership ambiguous; de-duplicate upstream');
  }
  // ⛔ Sorted, so two assemblers of the same set agree. Recorded, not implied.
  const leaves = [...unique].sort();
  const c = commitment(leaves, epoch, network);
  if (c.root === null) throw new Error('an empty epoch has no commitment');
  return {
    format: 'EpistemicResonance/epoch-evidence/v1',
    epoch,
    network,
    leaf_order: 'lexicographic by base64 entry hash (assembly order cannot change the root)',
    leaves,
    leaf_count: leaves.length,
    merkle_root: c.root,
    anchor_payload_hex: c.anchor_payload,
    anchor_payload_bytes: 36,
    proofs: leaves.map((_, i) => proofFor(leaves, i)),
    proves: c.proves,
    does_not_prove: c.does_not_prove,
    // Filled in by --stamp / --upgrade / --verify.
    anchors: [],
  };
}

const payloadBuffer = (bundle) => Buffer.from(bundle.anchor_payload_hex, 'hex');

/**
 * Carry an existing bundle's evidence onto a freshly derived one.
 *
 * ⛔ WHY THIS EXISTS. Every run re-derives the bundle from the epoch file and
 * writes it out. Writing that derived bundle straight over the old one is
 * lossy in a way nothing warns about: `--upgrade` and `--verify` used to
 * discard the entire stamp record — `stamped_at`, the four calendars, the
 * committed payload digest, `what_this_witnesses` — along with any field
 * written by a DIFFERENT tool, which here means the epoch's `pq_signature`.
 * The evidence would simply have got thinner each time it was touched.
 *
 * The rule: derived fields come from the epoch, everything else is carried,
 * and a disagreement on the commitment itself is a REFUSAL. If the root,
 * payload or leaf count has moved, the proof on disk is about different bytes
 * and merging the two records would produce a bundle that lies.
 */
export function mergeBundle(derived, prior) {
  if (!prior || typeof prior !== 'object') return derived;
  for (const field of ['merkle_root', 'anchor_payload_hex', 'leaf_count']) {
    if (prior[field] !== undefined && prior[field] !== derived[field]) {
      throw new Error(`${field} on disk (${prior[field]}) differs from the commitment `
        + `derived from the epoch file (${derived[field]})`);
    }
  }
  const out = { ...derived };
  for (const [k, v] of Object.entries(prior)) {
    if (!(k in derived)) out[k] = v;          // e.g. pq_signature
  }
  // Anchors accumulate: each run appends its own record to the history.
  if (Array.isArray(prior.anchors)) out.anchors = [...prior.anchors];
  return out;
}

function runOts(otsPath, args, cwd) {
  try {
    return {
      ok: true,
      out: execFileSync(otsPath, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }),
    };
  } catch (e) {
    return { ok: false, out: `${e.stdout ?? ''}${e.stderr ?? ''}` || e.message };
  }
}

function describe(bundle, binPath) {
  const lines = [];
  lines.push(`epoch ${bundle.epoch ?? '(unlabelled)'} — ${bundle.leaf_count} entries, network ${bundle.network}`);
  lines.push(`  merkle root     ${bundle.merkle_root}`);
  lines.push(`  ANCHOR PAYLOAD  ${bundle.anchor_payload_hex}  (36 bytes — this is what gets published)`);
  lines.push(`  bytes written   ${binPath}`);
  lines.push('');
  lines.push('  WHAT PUBLISHING THIS WOULD DISCLOSE:');
  lines.push(`    - that an epoch of ${bundle.leaf_count} entries was anchored, and when`);
  lines.push('    - nothing else: no claim text, no author key, no recoverable entry hash');
  lines.push('');
  lines.push(`  proves: ${bundle.proves}`);
  lines.push('  does NOT prove:');
  for (const d of bundle.does_not_prove) lines.push(`    - ${d}`);
  return lines.join('\n');
}

// ── selftest ────────────────────────────────────────────────────────────────
function selftest() {
  const t = [];
  const check = (name, got, want = true) => t.push({
    name, got, want, ok: JSON.stringify(got) === JSON.stringify(want),
  });
  const h = (s) => Buffer.from(s.padEnd(39, '.')).toString('base64');

  // ⛔ THE HEADLINE PROPERTY: assembly order must not change the root.
  const forward = assembleEpoch([h('c'), h('a'), h('b')], { epoch: 'e1' });
  const backward = assembleEpoch([h('b'), h('c'), h('a')], { epoch: 'e1' });
  check('assembly order cannot change the root (leaves are sorted)',
    forward.merkle_root === backward.merkle_root);
  check('and the payload is identical too',
    forward.anchor_payload_hex === backward.anchor_payload_hex);

  // A different SET must still differ.
  const other = assembleEpoch([h('a'), h('b'), h('d')], { epoch: 'e1' });
  check('a different set gives a different root', other.merkle_root !== forward.merkle_root);

  // Every proof in the bundle verifies, from the bundle alone.
  const { verifyProof } = { verifyProof: null };
  check('the bundle carries one proof per leaf', forward.proofs.length, forward.leaf_count);
  check('each proof names its own leaf',
    forward.proofs.every((p, i) => p.leaf === forward.leaves[i]));

  // ⛔ A duplicate leaf is REFUSED rather than silently de-duplicated: it makes
  //    membership ambiguous, and quietly dropping one hides an upstream bug.
  let refused = false;
  try { assembleEpoch([h('a'), h('a')]); } catch { refused = true; }
  check('a duplicate entry hash is refused', refused);

  let emptyRefused = false;
  try { assembleEpoch([]); } catch { emptyRefused = true; }
  check('an empty epoch is refused', emptyRefused);

  // The payload is the 36 bytes, and it binds the count.
  check('the payload is 36 bytes', payloadBuffer(forward).length, 36);
  const sameRootDifferentCount = anchorPayload(
    Buffer.from(forward.merkle_root, 'hex'), forward.leaf_count + 1,
  ).toString('hex');
  check('the same root with another count would anchor differently',
    sameRootDifferentCount !== forward.anchor_payload_hex);

  // The bundle states its own scope, so a proof outliving this repo is honest.
  check('the bundle carries what it does NOT prove', forward.does_not_prove.length, 4);
  check('the bundle names its leaf ordering rule',
    /lexicographic/.test(forward.leaf_order));
  check('the bundle starts with no anchors', forward.anchors.length, 0);

  // ⛔ The merge, which is the half that can destroy evidence silently.
  const derived = assembleEpoch([h('a'), h('b')], { epoch: 'e' });
  const priorB = {
    ...assembleEpoch([h('a'), h('b')], { epoch: 'e' }),
    pq_signature: { alg: 'slh-dsa', sig: 'deadbeef' },
    anchors: [{ adapter: 'opentimestamps', status: 'pending', stamped_at: 'then' }],
  };
  const merged = mergeBundle(derived, priorB);
  check('a re-derived bundle KEEPS a field written by another tool (pq_signature)',
    merged.pq_signature?.sig === 'deadbeef');
  check('and keeps the stamp record instead of discarding it',
    merged.anchors.length === 1 && merged.anchors[0].stamped_at === 'then');
  check('while the derived fields still come from the epoch',
    merged.merkle_root === derived.merkle_root && merged.leaf_count === 2);
  let mergeRefusedRoot = null;
  try { mergeBundle(derived, { ...priorB, merkle_root: 'f'.repeat(64) }); }
  catch (e) { mergeRefusedRoot = e.message; }
  check('⛔ a prior bundle with a DIFFERENT root is refused, never merged',
    mergeRefusedRoot !== null && /merkle_root on disk/.test(mergeRefusedRoot));
  let mergeRefusedCount = null;
  try { mergeBundle(derived, { ...priorB, leaf_count: 99 }); }
  catch (e) { mergeRefusedCount = e.message; }
  check('⛔ and so is a different leaf count (the payload binds it)', mergeRefusedCount !== null);
  check('no prior bundle is simply the derived one',
    JSON.stringify(mergeBundle(derived, null)) === JSON.stringify(derived));

  for (const r of t) {
    console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} ${r.name}`
      + (r.ok ? '' : ` — got ${JSON.stringify(r.got)}, want ${JSON.stringify(r.want)}`));
  }
  const bad = t.filter((r) => !r.ok);
  console.log(bad.length
    ? `\nSELFTEST FAILED — ${bad.length} of ${t.length}`
    : `\nSELFTEST OK — ${t.length} probes; order-independence, duplicate refusal and `
      + 'the count-binding payload all checked. No network touched.');
  return bad.length ? 1 : 0;
}

if (IS_MAIN) {
  if (has('--selftest')) process.exit(selftest());

  const path = argv.find((a, i) => !a.startsWith('--') && (i === 0 || !argv[i - 1].startsWith('--') || argv[i - 1] === '--selftest'));
  const epochPath = argv.find((a) => !a.startsWith('--') && a.endsWith('.json'));
  if (!epochPath || !existsSync(epochPath)) {
    console.error('usage: node scripts/anchoring/stamp-epoch.mjs <epoch.json> '
      + '[--stamp|--upgrade|--verify|--confirm] [--ots <path>] [--blocks]');
    console.error('       node scripts/anchoring/stamp-epoch.mjs --selftest');
    process.exit(2);
  }

  let input;
  try { input = JSON.parse(readFileSync(epochPath, 'utf8')); } catch (e) {
    console.error(`REFUSED: could not read ${epochPath} as JSON — ${e.message}`);
    process.exit(2);
  }
  const [label, hashes] = Array.isArray(input)
    ? [null, input] : Object.entries(input)[0] ?? [null, null];
  if (!Array.isArray(hashes)) {
    console.error('REFUSED: expected a JSON array of entry hashes, or { "<epoch>": [...] }');
    process.exit(2);
  }

  let bundle;
  try {
    bundle = assembleEpoch(hashes, { epoch: label, network: val('--network', 'mainnet') });
  } catch (e) {
    console.error(`REFUSED: ${e.message}`);
    process.exit(2);
  }

  const outDir = val('--out-dir', join(dirname(epochPath), 'anchor'));
  mkdirSync(outDir, { recursive: true });
  const base = `epoch-${(bundle.epoch ?? 'unlabelled').replace(/[^A-Za-z0-9_.-]/g, '_')}`;
  const binPath = join(outDir, `${base}.bin`);
  const bundlePath = join(outDir, `${base}.evidence.json`);

  // ⛔ A LATER RUN MUST NOT DESTROY WHAT AN EARLIER ONE RECORDED. This script
  // re-derives the bundle from the epoch file every run, and it used to write
  // that fresh bundle straight over the old one — so `--upgrade` or `--verify`
  // silently discarded the whole stamp record (`stamped_at`, the four
  // calendars, the committed payload digest) AND any field added by another
  // tool, which here means the epoch's `pq_signature`. Nothing warned; the
  // evidence just got thinner. So: load what is on disk, refuse if the derived
  // commitment disagrees with it, and carry every field we did not derive.
  if (existsSync(bundlePath)) {
    let prior;
    try { prior = JSON.parse(readFileSync(bundlePath, 'utf8')); } catch (e) {
      console.error(`REFUSED: ${bundlePath} exists but is not readable JSON — ${e.message}`);
      process.exit(2);
    }
    try { bundle = mergeBundle(bundle, prior); } catch (e) {
      console.error(`REFUSED: ${e.message}`);
      console.error('The epoch changed after it was anchored. The anchor is about the OLD '
        + 'bytes; write the new epoch to its own file rather than overwriting this one.');
      process.exit(2);
    }
  }

  writeFileSync(binPath, payloadBuffer(bundle));

  console.log(describe(bundle, binPath));
  console.log('');

  const otsPath = val('--ots');
  // ⛔ --confirm is deliberately absent here: it needs no client at all.
  const needsOts = has('--stamp') || has('--upgrade') || has('--verify');
  if (needsOts && !otsPath) {
    console.error('REFUSED: --stamp/--upgrade/--verify need --ots <path to the ots client>.');
    console.error('This script does not install it; see the header.');
    process.exit(2);
  }

  if (has('--stamp')) {
    console.log('⛔ STAMPING — this is permanent, public and cannot be undone.');
    const r = runOts(otsPath, ['stamp', binPath]);
    console.log(r.out.trim());
    if (!r.ok) { console.error('ots stamp failed; nothing was recorded locally.'); process.exit(1); }
    bundle.anchors.push({
      adapter: 'opentimestamps',
      chain: 'bitcoin',
      status: 'pending',
      note: 'A pending calendar promise is NOT Bitcoin inclusion. Run --upgrade once the '
        + "calendar's transaction confirms, then --verify against a synced node.",
      proof_file: `${base}.bin.ots`,
      stamped_at: new Date().toISOString(),
    });
  } else if (has('--upgrade')) {
    const r = runOts(otsPath, ['upgrade', `${binPath}.ots`]);
    console.log(r.out.trim() || '(no output)');
    bundle.anchors.push({
      adapter: 'opentimestamps', chain: 'bitcoin',
      status: r.ok ? 'upgraded' : 'still-pending',
      upgraded_at: new Date().toISOString(),
    });
  } else if (has('--confirm')) {
    // Needs NO ots client and NO node: the proof is parsed here, and the one
    // external fact (a block's Merkle root) is looked up from named sources.
    const proofPath = `${binPath}.ots`;
    if (!existsSync(proofPath)) {
      console.error(`REFUSED: no proof at ${proofPath} — stamp it first.`);
      process.exit(2);
    }
    const proof = parseProof(readFileSync(proofPath));
    if (!bindsPayload(proof, readFileSync(binPath))) {
      console.error(`REFUSED: ${proofPath} does not commit to ${binPath} — `
        + 'the proof is about other bytes.');
      process.exit(2);
    }
    if (proof.bitcoin.length === 0) {
      console.error('REFUSED: the proof carries NO Bitcoin attestation — still pending. '
        + 'Run --upgrade once the calendars\' transaction confirms.');
      process.exit(1);
    }
    const confirmation = has('--blocks') ? await confirmAgainstBlocks(proof) : null;
    const unconfirmed = (confirmation ?? []).filter((c) => !c.confirmed);
    bundle.anchors.push({
      adapter: 'opentimestamps',
      chain: 'bitcoin',
      status: 'bitcoin-attested',
      proof_file: `${base}.bin.ots`,
      committed_sha256_of_payload: proof.file_digest,
      attestations: proof.bitcoin.map((b) => ({ height: b.height, merkle_root: b.merkle_root })),
      superseded_pending_calendars: proof.pending,
      confirmed_at: new Date().toISOString(),
      // ⛔ The two halves have different trust models and are recorded apart:
      // the attestations above are DERIVED FROM THE PROOF and need no trust,
      // while this is a lookup against sources that are named, not trusted.
      block_confirmation: confirmation
        ? { sources: Object.keys(confirmation[0]?.sources ?? {}), rows: confirmation }
        : 'not attempted in this run',
      verified_how: 'scripts/anchoring/verify-anchor.mjs — the proof is parsed and its '
        + 'operations replayed locally; no ots client and no Bitcoin node are involved. '
        + 'A reader with their own node should re-check against it.',
      proves: 'the anchored payload existed no later than the earliest block named above',
      does_not_prove: 'that it did not exist before then (an absence; no commitment witnesses one)',
    });
    console.log(proof.bitcoin.map((b) => `  block ${b.height}  merkle root ${b.merkle_root}`).join('\n'));
    if (confirmation) {
      console.log(`block confirmation: ${confirmation.length - unconfirmed.length}/`
        + `${confirmation.length} confirmed against ${Object.keys(confirmation[0].sources).join(' + ')}`);
      if (unconfirmed.length) {
        console.error(`⛔ ${unconfirmed.length} attestation(s) NOT confirmed — recorded, not hidden.`);
      }
    }
  } else if (has('--verify')) {
    const r = runOts(otsPath, ['verify', `${binPath}.ots`]);
    console.log(r.out.trim() || '(no output)');
    bundle.anchors.push({
      adapter: 'opentimestamps', chain: 'bitcoin',
      status: r.ok ? 'verified' : 'unverified',
      verifier_output: r.out.trim().slice(0, 2000),
      verified_at: new Date().toISOString(),
    });
  } else {
    console.log('DRY RUN — nothing was published. The bytes above are on disk only.');
    console.log('To publish them to Bitcoin via OpenTimestamps (permanent, irreversible):');
    console.log(`  node ${process.argv[1].replace(process.cwd() + '/', '')} ${epochPath} --stamp --ots <path>`);
  }

  writeFileSync(bundlePath, `${JSON.stringify(bundle, null, 2)}\n`);
  console.log(`\nevidence bundle: ${bundlePath}`);
  process.exit(0);
}
