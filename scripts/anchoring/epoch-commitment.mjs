#!/usr/bin/env node
// ============================================================================
// scripts/anchoring/epoch-commitment.mjs — the pure core of hash-anchoring:
// a deterministic Merkle commitment over an epoch's entry hashes, with
// membership proofs that verify against the root alone.
//
// WHAT THIS IS FOR. A hash anchored in a chain with real work behind it gives
// evidence that exact bytes EXISTED BY a public checkpoint. That survives the
// signature scheme being broken later, because the evidence is a hash chain
// and not a signature. It is the one property this protocol cannot give
// itself: an entry's own timestamp is author-set and movable (SPEC §5.22,
// measured), so time-of-existence is a DONATED reference in the frame's exact
// sense — a value that can only come from outside the system that wants it.
//
// ⛔ THE ONE DIRECTION IT PROVES, AND THE SYMMETRIC CLAIM IT CANNOT MAKE.
// An anchor proves bytes existed NO LATER THAN checkpoint H. It cannot prove
// bytes did NOT exist before H — that is an absence, and no commitment scheme
// can witness one. Both halves matter here:
//   * The quantum use case needs exactly the direction anchoring gives:
//     "this entry existed while the old signature scheme was still sound."
//   * Deadline enforcement needs the OTHER direction, so anchoring does NOT
//     close SPEC §5.22's author-set-clock gap, and nothing here reopens the
//     2026-10-19 decision not to audit foresight commitments. An anchor beside
//     a backdated reveal is consistent with the backdating; it refutes nothing.
// Stating this in the file because the two directions read alike in prose and
// the wrong one is the natural thing to assume.
//
// ⛔ THE LEAF IS THE ENTRY HASH, AND THAT DELETES THE HARDEST REQUIREMENT.
// Every anchoring design has a canonical-bytes problem: a record must
// serialise to the same bytes every time or proofs break silently, and this
// repository has the scar to prove the hazard is real (the DNA hash is not a
// function of the source — compiler and build path enter it, and 53 lines of
// COMMENTS once forked the network). We do not have that problem, because
// Holochain is content-addressed: the entry hash IS the canonical digest of
// the entry, computed by the host, identical for every agent that holds it.
// So a leaf is the entry hash itself and NOTHING is re-serialised here.
//
// THE TREE. SHA-256, binary, with domain separation — leaves are hashed under
// a 0x00 prefix and internal nodes under 0x01, so no leaf can ever be read as
// an internal node (the second-preimage attack that shape prevents). An odd
// node is PROMOTED unchanged to the next level; it is never duplicated, which
// is the Bitcoin Merkle flaw (CVE-2012-2459) where duplicating the last hash
// lets two distinct trees share a root.
//
// NO NETWORK, NO KEYS, NO MONEY. This file computes and verifies; it never
// stamps, pays, or talks to a chain. Anchoring the root is a separate act with
// its own authorisation, and the protocol must never depend on it: an anchor
// proof is EVIDENCE a reader may check (Invariant 1 / row 1.39), never a
// validation rule — the integrity zome cannot see an outside chain and must
// not pretend to.
//
// Usage:
//   node scripts/anchoring/epoch-commitment.mjs --selftest
//   node scripts/anchoring/epoch-commitment.mjs <entry-hashes.json> [--json]
//
// Input: a JSON array of entry hashes as base64 strings (the form
// `encodeHashToBase64` produces, which is what the snapshot exporter already
// ships), or an object { "<epoch label>": ["<hash>", ...] }.
// ============================================================================

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const IS_MAIN = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(process.argv[1]).href;

const LEAF_PREFIX = Buffer.from([0x00]);
const NODE_PREFIX = Buffer.from([0x01]);

const sha256 = (...parts) => {
  const h = createHash('sha256');
  for (const p of parts) h.update(p);
  return h.digest();
};

/** A leaf digest: 0x00 || the entry hash's own bytes. */
export function leafHash(entryHashB64) {
  return sha256(LEAF_PREFIX, Buffer.from(entryHashB64, 'base64'));
}

/** An internal node: 0x01 || left || right. */
export const nodeHash = (l, r) => sha256(NODE_PREFIX, l, r);

/**
 * Build the Merkle tree over `entryHashes` (base64 strings).
 *
 * ⛔ ORDER IS PART OF THE COMMITMENT and the input order is preserved exactly.
 * Sorting here would silently change the root for the same set, so whoever
 * assembles an epoch decides the order and records it; the proof carries the
 * path's left/right bits, so a verifier never needs to know the ordering rule.
 *
 * Returns { root, levels, leaves } with root `null` for an empty epoch —
 * an epoch with nothing in it has no commitment, which is distinct from a
 * commitment to nothing.
 */
export function buildTree(entryHashes) {
  if (!Array.isArray(entryHashes)) throw new TypeError('entryHashes must be an array');
  if (entryHashes.length === 0) return { root: null, levels: [], leaves: [] };
  const leaves = entryHashes.map(leafHash);
  const levels = [leaves];
  let cur = leaves;
  while (cur.length > 1) {
    const next = [];
    for (let i = 0; i < cur.length; i += 2) {
      // An odd node is PROMOTED, never duplicated (CVE-2012-2459).
      next.push(i + 1 < cur.length ? nodeHash(cur[i], cur[i + 1]) : cur[i]);
    }
    levels.push(next);
    cur = next;
  }
  return { root: cur[0], levels, leaves };
}

/**
 * The membership path for leaf `index`: the sibling at each level plus which
 * side it sits on. A promoted (odd) node contributes no step, which is why a
 * path can be shorter than ceil(log2 n).
 */
export function proofFor(entryHashes, index) {
  const { levels, root } = buildTree(entryHashes);
  if (root === null) throw new RangeError('no commitment for an empty epoch');
  if (!Number.isInteger(index) || index < 0 || index >= entryHashes.length) {
    throw new RangeError(`index ${index} outside 0..${entryHashes.length - 1}`);
  }
  const path = [];
  let i = index;
  for (let l = 0; l < levels.length - 1; l += 1) {
    const level = levels[l];
    const isRight = i % 2 === 1;
    const siblingIdx = isRight ? i - 1 : i + 1;
    if (siblingIdx < level.length) {
      path.push({ side: isRight ? 'left' : 'right', hash: level[siblingIdx].toString('hex') });
    }
    i = Math.floor(i / 2);
  }
  return { index, leaf: entryHashes[index], path, root: root.toString('hex') };
}

/**
 * Verify a membership proof against a root, from the proof alone.
 *
 * ⛔ Takes the root as an argument rather than recomputing it from a tree: a
 * verifier who has the whole epoch does not need a proof, and one who has only
 * the proof is the case that matters. Returns a boolean and never throws on a
 * malformed proof — a bad proof is a false, not a crash.
 */
export function verifyProof(proof, rootHex) {
  try {
    if (!proof || typeof proof.leaf !== 'string' || !Array.isArray(proof.path)) return false;
    let acc = leafHash(proof.leaf);
    for (const step of proof.path) {
      if (!step || (step.side !== 'left' && step.side !== 'right')) return false;
      const sib = Buffer.from(step.hash, 'hex');
      if (sib.length !== 32) return false;
      acc = step.side === 'left' ? nodeHash(sib, acc) : nodeHash(acc, sib);
    }
    return acc.toString('hex') === rootHex;
  } catch {
    return false;
  }
}

/**
 * The ANCHORED PAYLOAD, which is deliberately not the bare root.
 *
 * ⛔ ADOPTED FROM StaccOverflow's `triple-node/batch.py` after reading it
 * 2026-12-09 — ours anchored a bare root and his does better. The anchored
 * preimage binds a DOMAIN TAG, the network, and the LEAF COUNT alongside the
 * root, so a root that collides with one built over a different number of
 * leaves still anchors to a different payload. That is a second, independent
 * defence against the whole family of Merkle-shape ambiguities (his odd-node
 * branch duplicates the last hash and is safe anyway, partly because of this).
 * A bare root carries none of it.
 *
 * Layout, matching the shape of his so the two are comparable:
 *   preimage = "EpistemicResonance/epoch/v1\0" || network || uint32be(count) || root
 *   payload  = "EREC" || sha256(preimage)                            (36 bytes)
 */
export function anchorPayload(root, leafCount, network = 'mainnet') {
  const NETWORK = { mainnet: 0x01, test: 0x02 };
  if (!(network in NETWORK)) throw new RangeError(`unsupported network ${network}`);
  if (!Number.isInteger(leafCount) || leafCount < 1 || leafCount > 0xffffffff) {
    throw new RangeError('leaf count outside 1..2^32-1');
  }
  const count = Buffer.alloc(4);
  count.writeUInt32BE(leafCount);
  const preimage = Buffer.concat([
    Buffer.from('EpistemicResonance/epoch/v1\0', 'binary'),
    Buffer.from([NETWORK[network]]),
    count,
    root,
  ]);
  return Buffer.concat([Buffer.from('EREC', 'ascii'), sha256(preimage)]);
}

/** The 32-byte root an anchoring tool would stamp, plus what a reader needs. */
export function commitment(entryHashes, epochLabel = null, network = 'mainnet') {
  const { root } = buildTree(entryHashes);
  return {
    epoch: epochLabel,
    leaves: entryHashes.length,
    root: root === null ? null : root.toString('hex'),
    // The 36 bytes an anchoring tool actually stamps. Never the bare root.
    anchor_payload: root === null
      ? null : anchorPayload(root, entryHashes.length, network).toString('hex'),
    network,
    algorithm: 'sha256',
    leaf_prefix: '0x00',
    node_prefix: '0x01',
    odd_node_rule: 'promote (never duplicate)',
    order: 'as supplied; order is part of the commitment',
    // Said in the artifact itself so a proof that outlives this repository
    // still carries its own scope.
    proves: 'these exact entry hashes existed no later than the checkpoint this root is anchored in',
    does_not_prove: [
      'that the entries did not exist earlier (an absence; no commitment can witness one)',
      'that any claim in them is true',
      'who authored them (that is the signature, and a broken signature stays broken)',
      'that the anchoring chain cannot be rewritten (that is the anchor chain\'s own security)',
    ],
  };
}

// ── selftest ────────────────────────────────────────────────────────────────
function selftest() {
  const t = [];
  const check = (name, got, want = true) => t.push({
    name, got, want, ok: JSON.stringify(got) === JSON.stringify(want),
  });
  const h = (s) => Buffer.from(s.padEnd(39, '.')).toString('base64');
  const set = (n) => Array.from({ length: n }, (_, i) => h(`entry${i}`));

  // Determinism: the same input gives the same root, twice and across builds.
  const a = commitment(set(7));
  const b = commitment(set(7));
  check('deterministic: same input, same root', a.root === b.root);
  check('root is 32 bytes of hex', /^[0-9a-f]{64}$/.test(a.root));

  // Every leaf proves, and the proof verifies from the root alone.
  const hashes = set(7);
  const root = commitment(hashes).root;
  let allVerify = true;
  for (let i = 0; i < hashes.length; i += 1) {
    if (!verifyProof(proofFor(hashes, i), root)) allVerify = false;
  }
  check('every one of 7 leaves verifies from the root alone', allVerify);

  // ⛔ A leaf NOT in the epoch must not verify, with any path.
  const outsider = { index: 0, leaf: h('not-in-epoch'), path: proofFor(hashes, 0).path };
  check('a leaf outside the epoch does not verify', verifyProof(outsider, root), false);

  // ⛔ Tampering with any step breaks it.
  const tampered = proofFor(hashes, 3);
  tampered.path[0].hash = tampered.path[0].hash.replace(/^./, (c) => (c === 'a' ? 'b' : 'a'));
  check('a tampered path does not verify', verifyProof(tampered, root), false);
  const flipped = proofFor(hashes, 3);
  if (flipped.path.length) flipped.path[0].side = flipped.path[0].side === 'left' ? 'right' : 'left';
  check('a flipped side does not verify', verifyProof(flipped, root), false);

  // ⛔ ORDER IS PART OF THE COMMITMENT — the same SET in another order is a
  //    different root, which is why the order is recorded rather than assumed.
  const reordered = [...hashes].reverse();
  check('reordering the same set changes the root', commitment(reordered).root !== root);

  // ⛔ SECOND-PREIMAGE SEPARATION: a leaf digest can never equal an internal
  //    node digest, because the prefixes differ. Checked rather than asserted.
  const l0 = leafHash(hashes[0]);
  const n0 = nodeHash(l0, l0);
  check('leaf and node digests are domain-separated', l0.toString('hex') !== n0.toString('hex'));

  // ⛔ THE ODD-NODE RULE: promoting, not duplicating. With duplication, a
  //    3-leaf tree [x,y,z] and a 4-leaf tree [x,y,z,z] share a root — the
  //    Bitcoin flaw. Here they must differ.
  const three = commitment([h('x'), h('y'), h('z')]).root;
  const fourDup = commitment([h('x'), h('y'), h('z'), h('z')]).root;
  check('3 leaves and 4-with-duplicate-last give DIFFERENT roots (CVE-2012-2459)',
    three !== fourDup);

  // Sizes: the commitment does not grow with the epoch, and a path is short.
  const big = set(4096);
  const bigRoot = commitment(big).root;
  const bigProof = proofFor(big, 1234);
  check('4096 leaves still commit to 32 bytes', bigRoot.length / 2 === 32);
  check('4096 leaves give a 12-step path', bigProof.path.length, 12);
  check('the 4096-leaf proof verifies', verifyProof(bigProof, bigRoot));

  // Degenerate inputs.
  check('an empty epoch has no commitment (null, not a root over nothing)',
    commitment([]).root, null);
  const one = commitment([h('solo')]);
  check('a single-leaf epoch commits', /^[0-9a-f]{64}$/.test(one.root));
  check('a single-leaf proof has an empty path', proofFor([h('solo')], 0).path.length, 0);
  check('a single-leaf proof verifies', verifyProof(proofFor([h('solo')], 0), one.root));
  let threw = false;
  try { proofFor([], 0); } catch { threw = true; }
  check('a proof over an empty epoch is refused', threw);

  // The artifact states its own scope.
  check('the commitment carries what it does NOT prove', commitment([h('a')]).does_not_prove.length, 4);

  // ── THE ANCHOR PAYLOAD, adopted from triple-node/batch.py ────────────────
  // ⛔ The point of binding the LEAF COUNT: two epochs whose roots coincide
  //    must still anchor to different payloads. Checked by forcing the
  //    collision rather than arguing it cannot happen — pass the same root
  //    with two different counts and require the payloads to differ.
  const someRoot = buildTree(set(4)).root;
  check('the anchored payload is 36 bytes, not the bare 32-byte root',
    anchorPayload(someRoot, 4).length, 36);
  check('it is tagged, so a payload announces its own format',
    anchorPayload(someRoot, 4).subarray(0, 4).toString('ascii'), 'EREC');
  check('the SAME root with a different leaf count anchors DIFFERENTLY',
    anchorPayload(someRoot, 4).toString('hex') !== anchorPayload(someRoot, 5).toString('hex'));
  check('the same root on a different network anchors differently',
    anchorPayload(someRoot, 4, 'mainnet').toString('hex')
      !== anchorPayload(someRoot, 4, 'test').toString('hex'));
  check('the payload is deterministic',
    anchorPayload(someRoot, 4).toString('hex') === anchorPayload(someRoot, 4).toString('hex'));
  let rejected = false;
  try { anchorPayload(someRoot, 0); } catch { rejected = true; }
  check('a zero leaf count is refused (an empty epoch has no commitment)', rejected);
  check('an empty epoch has no payload either', commitment([]).anchor_payload, null);

  for (const r of t) {
    console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} ${r.name}`
      + (r.ok ? '' : ` — got ${JSON.stringify(r.got)}, want ${JSON.stringify(r.want)}`));
  }
  const bad = t.filter((r) => !r.ok);
  console.log(bad.length
    ? `\nSELFTEST FAILED — ${bad.length} of ${t.length}`
    : `\nSELFTEST OK — ${t.length} probes; determinism, membership, tamper-rejection, `
      + 'order-sensitivity, domain separation and the odd-node rule all checked.');
  return bad.length ? 1 : 0;
}

if (IS_MAIN) {
  if (process.argv.includes('--selftest')) {
    process.exit(selftest());
  }
  const path = process.argv.find((a, i) => i >= 2 && !a.startsWith('--'));
  if (!path) {
    console.error('usage: node scripts/anchoring/epoch-commitment.mjs <entry-hashes.json> [--json]');
    console.error('   or: node scripts/anchoring/epoch-commitment.mjs --selftest');
    process.exit(2);
  }
  let input;
  try {
    input = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    console.error(`REFUSED: could not read ${path} as JSON — ${e.message}`);
    process.exit(2);
  }
  const epochs = Array.isArray(input) ? { epoch: input } : input;
  const out = [];
  for (const [label, hashes] of Object.entries(epochs)) {
    if (!Array.isArray(hashes) || hashes.some((x) => typeof x !== 'string')) {
      console.error(`REFUSED: "${label}" must map to an array of base64 entry-hash strings`);
      process.exit(2);
    }
    out.push(commitment(hashes, label));
  }
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    for (const c of out) {
      console.log(`epoch ${c.epoch}: ${c.leaves} entries`);
      console.log(`  root ${c.root ?? '(empty epoch — no commitment)'}`);
      console.log(`  proves: ${c.proves}`);
      console.log('  does NOT prove:');
      for (const d of c.does_not_prove) console.log(`    - ${d}`);
    }
  }
  process.exit(0);
}
