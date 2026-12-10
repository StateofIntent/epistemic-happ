#!/usr/bin/env node
// ============================================================================
// scripts/anchoring/verify-anchor.mjs — read an OpenTimestamps proof and check
// what it actually attests to, with NO `ots` client and NO Bitcoin node.
//
// WHY THIS EXISTS, AND IT IS THE SAME FINDING TWICE. The point of an anchor is
// that OTHERS can check it. On 2026-12-10 the upgraded proofs could not be
// checked here at all: `ots verify` (client v0.8.0) talks to a local bitcoind
// over RPC and has no fallback, so with no node it exits 1 having verified
// nothing. That is the SLH-DSA/node-22 lesson in a second costume — a scheme
// whose VERIFIER is not widely available is a poor fit for a protocol whose
// whole point is that others can check things. The fix is not to document the
// dependency; it is to delete it. Parsing a detached proof needs no chain
// state, and the one external fact required — a block header's Merkle root —
// is 32 bytes any reader can get from any source they trust.
//
// WHAT AN ATTESTATION SAYS. A Bitcoin attestation at height H says: replay
// this proof's operations and the result IS the Merkle root of block H. So
// verification is two separable halves, and they have DIFFERENT trust models:
//   (1) PURE, OFFLINE, NO TRUST: parse the proof, replay the ops, and derive
//       (height, root) pairs. This also binds the proof to the payload — the
//       proof carries the sha256 of the file it stamps, and if that is not the
//       sha256 of OUR bytes the proof is about something else entirely.
//   (2) EXTERNAL: compare each derived root against the real block header.
//       Nothing in this file can do that for you. A reader with a node should
//       use it; `--blocks` fetches from public sources and is the weaker form,
//       which is why every source it used is named in the output.
// ⛔ Half (1) is where the cryptography lives and it is where this file is
// strongest. Half (2) is a lookup, and it is recorded, never asserted.
//
// ⛔ WHAT IT STILL CANNOT DO, unchanged by any of this: an anchor proves bytes
// existed NO LATER THAN block H and can never prove they did not exist before
// it. See epoch-commitment.mjs — the direction is the whole correctness point.
//
// FORMAT NOTES (read off the reference implementation, not remembered):
// detached file = HEADER_MAGIC || uint8 major(1) || file-hash-op || digest ||
// timestamp. A timestamp is a sequence where 0xff means "another branch
// follows", 0x00 introduces an attestation, and anything else is an operation
// tag applied to the current message. Ops: 0xf0 append, 0xf1 prepend, 0xf2
// reverse, 0xf3 hexlify, 0x02 sha1, 0x03 ripemd160, 0x08 sha256, 0x67
// keccak256. Attestation tags: bitcoin 0588960d73d71901 (payload: varuint
// height), pending 83dfe30d2ef90c8e (payload: varbytes uri).
// ⛔ ripemd160 and keccak256 are NOT implemented here and a proof needing one
// is REFUSED rather than skipped — a verifier that silently ignores a branch
// it cannot compute is worse than one that stops.
//
// Usage:
//   node scripts/anchoring/verify-anchor.mjs --selftest
//   node scripts/anchoring/verify-anchor.mjs <proof.ots> [--payload <file>]
//   node scripts/anchoring/verify-anchor.mjs <proof.ots> --payload <f> --blocks
//   node scripts/anchoring/verify-anchor.mjs <evidence.json> --against-bundle
// ============================================================================

import { createHash } from 'node:crypto';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';

const IS_MAIN = process.argv[1] !== undefined
  && import.meta.url === `file://${process.argv[1]}`;

const HEADER_MAGIC = Buffer.from(
  '00' + Buffer.from('OpenTimestamps').toString('hex') + '0000'
  + Buffer.from('Proof').toString('hex') + '00bf89e2e884e89294', 'hex',
);
const TAG_BITCOIN = '0588960d73d71901';
const TAG_PENDING = '83dfe30d2ef90c8e';
const TAG_LITECOIN = '06869a0d73d71b45';

const sha256 = (b) => createHash('sha256').update(b).digest();
const sha1 = (b) => createHash('sha1').update(b).digest();

// ---------------------------------------------------------------------------
// A minimal reader over the proof bytes. Every read is bounds-checked: a
// truncated proof must fail loudly, not read past the end and return junk.
// ---------------------------------------------------------------------------
class Reader {
  constructor(buf) { this.buf = buf; this.i = 0; }

  bytes(n) {
    if (this.i + n > this.buf.length) throw new Error('proof is truncated');
    const out = this.buf.subarray(this.i, this.i + n);
    this.i += n;
    return out;
  }

  uint8() { return this.bytes(1)[0]; }

  // LEB128, as the reference implementation writes it.
  varuint() {
    let value = 0; let shift = 0;
    for (let k = 0; k < 10; k += 1) {
      const b = this.uint8();
      value += (b & 0x7f) * 2 ** shift;
      if (!(b & 0x80)) return value;
      shift += 7;
    }
    throw new Error('varuint too long');
  }

  varbytes() { return this.bytes(this.varuint()); }

  get eof() { return this.i >= this.buf.length; }
}

function readAttestation(r) {
  const tag = Buffer.from(r.bytes(8)).toString('hex');
  const payload = Buffer.from(r.varbytes());
  const pr = new Reader(payload);
  if (tag === TAG_BITCOIN) return { kind: 'bitcoin', height: pr.varuint() };
  if (tag === TAG_LITECOIN) return { kind: 'litecoin', height: pr.varuint() };
  if (tag === TAG_PENDING) {
    return { kind: 'pending', uri: Buffer.from(pr.varbytes()).toString('utf8') };
  }
  return { kind: 'unknown', tag, payload: payload.toString('hex') };
}

function applyOp(r, tag, msg) {
  switch (tag) {
    case 0xf0: return Buffer.concat([msg, Buffer.from(r.varbytes())]);
    case 0xf1: return Buffer.concat([Buffer.from(r.varbytes()), msg]);
    case 0xf2: return Buffer.from(msg).reverse();
    case 0xf3: return Buffer.from(msg.toString('hex'), 'utf8');
    case 0x02: return sha1(msg);
    case 0x08: return sha256(msg);
    // ⛔ Refused, not skipped — see the header.
    case 0x03: throw new Error('proof uses ripemd160, which this verifier does not implement');
    case 0x67: throw new Error('proof uses keccak256, which this verifier does not implement');
    default: throw new Error(`unknown operation tag 0x${tag.toString(16)}`);
  }
}

// Walk one timestamp, collecting every attestation with the message that
// stands at that point in the tree. Recursion depth is capped as the
// reference implementation caps it.
function walk(r, msg, out, depth = 256) {
  if (depth <= 0) throw new Error('proof recursion limit reached');
  const step = (tag) => {
    if (tag === 0x00) out.push({ att: readAttestation(r), msg });
    else walk(r, applyOp(r, tag, msg), out, depth - 1);
  };
  let tag = r.uint8();
  while (tag === 0xff) { step(r.uint8()); tag = r.uint8(); }
  step(tag);
}

export function parseProof(buf) {
  const r = new Reader(buf);
  // ⛔ Checked BEFORE any bounds-checked read, so a file too short to hold the
  // magic is diagnosed as "not a proof" rather than as a truncated one — the
  // selftest caught this reporting the wrong cause for an ordinary text file.
  if (buf.length < HEADER_MAGIC.length
    || !Buffer.from(buf.subarray(0, HEADER_MAGIC.length)).equals(HEADER_MAGIC)) {
    throw new Error('not an OpenTimestamps detached proof');
  }
  r.bytes(HEADER_MAGIC.length);
  const major = r.uint8();
  if (major !== 1) throw new Error(`unsupported proof version ${major}`);
  const fileHashOp = r.uint8();
  const digestLength = { 0x02: 20, 0x03: 20, 0x08: 32, 0x67: 32 }[fileHashOp];
  if (!digestLength) throw new Error(`unknown file-hash op 0x${fileHashOp.toString(16)}`);
  const fileDigest = Buffer.from(r.bytes(digestLength));
  const found = [];
  walk(r, fileDigest, found);
  return {
    file_hash_op: fileHashOp === 0x08 ? 'sha256' : `0x${fileHashOp.toString(16)}`,
    file_digest: fileDigest.toString('hex'),
    // The attested Merkle root is the message in INTERNAL byte order; block
    // explorers and `getblock` display it reversed. Carry both, and name which.
    bitcoin: found.filter((f) => f.att.kind === 'bitcoin').map((f) => ({
      height: f.att.height,
      merkle_root: Buffer.from(f.msg).reverse().toString('hex'),
      merkle_root_internal: f.msg.toString('hex'),
    })).sort((a, b) => a.height - b.height),
    pending: found.filter((f) => f.att.kind === 'pending').map((f) => f.att.uri).sort(),
    other: found.filter((f) => !['bitcoin', 'pending'].includes(f.att.kind))
      .map((f) => f.att),
    trailing_bytes: buf.length - r.i,
  };
}

// The binding half: a proof is about a file, and that file must be ours.
export function bindsPayload(proof, payloadBytes) {
  return proof.file_hash_op === 'sha256'
    && sha256(payloadBytes).toString('hex') === proof.file_digest;
}

// ---------------------------------------------------------------------------
// The external half. Named sources, no default-trusted single one, and a
// disagreement between sources is a REFUSAL rather than a majority vote.
// ---------------------------------------------------------------------------
const SOURCES = {
  'blockstream.info': 'https://blockstream.info/api',
  'mempool.space': 'https://mempool.space/api',
};

async function blockAt(base, height) {
  const text = async (u) => {
    const res = await fetch(u, { signal: AbortSignal.timeout(25_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${u}`);
    return (await res.text()).trim();
  };
  const hash = await text(`${base}/block-height/${height}`);
  const block = JSON.parse(await text(`${base}/block/${hash}`));
  return { block_hash: hash, merkle_root: block.merkle_root, block_time: block.timestamp };
}

export async function confirmAgainstBlocks(proof) {
  const rows = [];
  for (const att of proof.bitcoin) {
    const row = { height: att.height, merkle_root: att.merkle_root, sources: {} };
    for (const [name, base] of Object.entries(SOURCES)) {
      try { row.sources[name] = await blockAt(base, att.height); }
      catch (e) { row.sources[name] = { error: String(e.message || e) }; }
    }
    const got = Object.values(row.sources).filter((s) => s.merkle_root);
    row.sources_agree = got.length > 1
      && got.every((s) => s.merkle_root === got[0].merkle_root
        && s.block_hash === got[0].block_hash);
    row.match = got.length > 0 && got.every((s) => s.merkle_root === att.merkle_root);
    // ⛔ One source answering is not a confirmation worth the word.
    row.confirmed = row.match && row.sources_agree;
    rows.push(row);
  }
  return rows;
}

// ---------------------------------------------------------------------------
// The offline gate: an evidence bundle records what its proof attests to, and
// that record must be re-derivable FROM THE PROOF with no network at all.
// This is what CI runs. A bundle whose anchor record drifts from its own proof
// is the failure mode worth catching, because the record is what gets quoted.
// ---------------------------------------------------------------------------
/**
 * ⛔ THE PROSE IS PART OF THE RECORD, AND IT IS TYPED BY HAND.
 *
 * `anchors/README.md` restates each attestation as a table row — height, root,
 * block time — and that table is the form a reader actually reads. Writing it
 * by hand put a wrong block time in it immediately (03:04:40 for a block mined
 * 03:44:40), caught only by recomputing the figure rather than by rereading the
 * sentence. So every such row is checked against the evidence: the root must be
 * the one the PROOF produces for that height, and the time must be the one the
 * recorded block lookup returned.
 *
 * Rows naming a height no bundle attests to are reported too — that is how a
 * stale table survives an epoch being re-anchored.
 */
export function checkProseTable(markdown, bundles) {
  const problems = [];
  const byHeight = new Map();
  for (const bundle of bundles) {
    for (const anchor of bundle.anchors ?? []) {
      for (const att of anchor.attestations ?? []) {
        byHeight.set(att.height, { root: att.merkle_root, time: null });
      }
      for (const row of anchor.block_confirmation?.rows ?? []) {
        const known = byHeight.get(row.height);
        const times = Object.values(row.sources ?? {})
          .map((src) => src.block_time).filter((v) => typeof v === 'number');
        if (known && times.length) known.time = times[0];
      }
    }
  }
  // | 979441 | `8865…` | 2026-12-09 15:59:33 |
  const re = /^\|\s*(\d{5,8})\s*\|\s*`([0-9a-f]{64})`\s*\|\s*(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\s*\|/gm;
  let m;
  let rows = 0;
  while ((m = re.exec(markdown)) !== null) {
    const [, heightStr, root, time] = m;
    const height = Number(heightStr);
    rows += 1;
    const known = byHeight.get(height);
    if (!known) {
      problems.push(`prose names block ${height}, which no evidence bundle attests to`);
      continue;
    }
    if (known.root !== root) {
      problems.push(`prose gives the wrong Merkle root for block ${height} (proof: ${known.root})`);
    }
    if (known.time !== null) {
      const want = new Date(known.time * 1000).toISOString().replace('T', ' ').slice(0, 19);
      if (want !== time) {
        problems.push(`prose gives ${time} for block ${height}; the recorded lookup says ${want} UTC`);
      }
    }
  }
  return { rows, problems };
}

export function checkBundle(bundle, dir) {
  const problems = [];
  const anchors = (bundle.anchors ?? []).filter((a) => a.attestations);
  if (!anchors.length) return { checked: 0, problems: ['bundle records no attestations to check'] };
  let checked = 0;
  for (const anchor of anchors) {
    const proofPath = `${dir}/${anchor.proof_file}`;
    if (!existsSync(proofPath)) { problems.push(`missing proof file ${anchor.proof_file}`); continue; }
    const proof = parseProof(readFileSync(proofPath));
    const payloadPath = proofPath.replace(/\.ots$/, '');
    if (!existsSync(payloadPath)) problems.push(`missing payload ${payloadPath}`);
    else if (!bindsPayload(proof, readFileSync(payloadPath))) {
      problems.push(`${anchor.proof_file} does not commit to ${payloadPath}`);
    }
    if (anchor.committed_sha256_of_payload
      && anchor.committed_sha256_of_payload !== proof.file_digest) {
      problems.push(`${anchor.proof_file}: bundle records a different payload digest than the proof carries`);
    }
    const derived = JSON.stringify(proof.bitcoin.map((b) => [b.height, b.merkle_root]));
    const recorded = JSON.stringify((anchor.attestations ?? [])
      .map((b) => [b.height, b.merkle_root]).sort((a, b) => a[0] - b[0]));
    if (derived !== recorded) {
      problems.push(`${anchor.proof_file}: recorded attestations do not match the proof (proof: ${derived})`);
    }
    if (anchor.status === 'bitcoin-attested' && proof.bitcoin.length === 0) {
      problems.push(`${anchor.proof_file}: status says bitcoin-attested but the proof has no Bitcoin attestation`);
    }
    checked += 1;
  }
  return { checked, problems };
}

// ---------------------------------------------------------------------------
function selftest() {
  const t = [];
  const check = (name, got, want = true) => t.push({
    name, got, want, ok: JSON.stringify(got) === JSON.stringify(want),
  });
  const throws = (name, fn, re) => {
    let msg = null;
    try { fn(); } catch (e) { msg = e.message; }
    check(name, msg !== null && re.test(msg));
  };

  // A proof is built here rather than fetched, so the parser is tested against
  // bytes whose meaning is known independently of any real anchor.
  const payload = Buffer.from('EREC' + 'x'.repeat(32));
  const digest = sha256(payload);
  const varb = (b) => Buffer.concat([Buffer.from([b.length]), b]);
  const att = (tagHex, payloadBuf) => Buffer.concat([
    Buffer.from([0x00]), Buffer.from(tagHex, 'hex'), varb(payloadBuf),
  ]);
  const bitcoinAtt = (h) => att(TAG_BITCOIN, Buffer.from([h & 0x7f]));
  const header = Buffer.concat([HEADER_MAGIC, Buffer.from([1, 0x08]), digest]);

  // One sha256 step, then a Bitcoin attestation at height 100.
  const simple = Buffer.concat([header, Buffer.from([0x08]), bitcoinAtt(100)]);
  const p1 = parseProof(simple);
  check('file digest is read back', p1.file_digest === digest.toString('hex'));
  check('the proof binds the payload it was built over', bindsPayload(p1, payload));
  check('⛔ and not a different payload', bindsPayload(p1, Buffer.from('other')), false);
  check('one Bitcoin attestation, at the right height', p1.bitcoin.length === 1 && p1.bitcoin[0].height === 100);
  check('the attested root is the message AFTER the ops ran',
    p1.bitcoin[0].merkle_root_internal === sha256(digest).toString('hex'));
  check('⛔ and the reported root is byte-reversed from it (explorer order)',
    p1.bitcoin[0].merkle_root === Buffer.from(sha256(digest)).reverse().toString('hex'));
  check('nothing is left over', p1.trailing_bytes === 0);

  // append / prepend / reverse / hexlify, each against a hand-computed value.
  const ops = Buffer.concat([
    header,
    Buffer.from([0xf0]), varb(Buffer.from('ab')),
    Buffer.from([0xf1]), varb(Buffer.from('cd')),
    Buffer.from([0xf2]),
    Buffer.from([0x08]), bitcoinAtt(7),
  ]);
  const want = sha256(Buffer.from(
    Buffer.concat([Buffer.from('cd'), digest, Buffer.from('ab')]),
  ).reverse());
  check('append, prepend and reverse all replay correctly',
    parseProof(ops).bitcoin[0].merkle_root_internal === want.toString('hex'));
  const hexlify = Buffer.concat([header, Buffer.from([0xf3, 0x08]), bitcoinAtt(9)]);
  check('hexlify replays correctly', parseProof(hexlify).bitcoin[0].merkle_root_internal
    === sha256(Buffer.from(digest.toString('hex'), 'utf8')).toString('hex'));

  // Branching: 0xff means another branch follows from the SAME message, which
  // is how four calendars live in one proof. A parser that mishandles this
  // silently loses attestations, so it is checked on a shape with all three
  // kinds at once.
  const forked = Buffer.concat([
    header,
    Buffer.from([0xff, 0x08]), bitcoinAtt(11),
    Buffer.from([0xff]), att(TAG_PENDING, Buffer.from(varb(Buffer.from('https://a.example/')))),
    Buffer.from([0x08, 0x08]), bitcoinAtt(12),
  ]);
  const p2 = parseProof(forked);
  check('a forked proof yields every branch', p2.bitcoin.map((b) => b.height), [11, 12]);
  check('and the pending calendar beside them', p2.pending, ['https://a.example/']);
  check('two sha256 steps give a different root than one',
    p2.bitcoin[1].merkle_root_internal === sha256(sha256(digest)).toString('hex'));

  // ⛔ Failure modes. Each must stop rather than return something plausible.
  throws('⛔ a non-OTS file is refused', () => parseProof(Buffer.from('not a proof at all!!')), /not an OpenTimestamps/);
  throws('⛔ a truncated proof is refused', () => parseProof(simple.subarray(0, simple.length - 3)), /truncated/);
  throws('⛔ an unknown op tag is refused', () => parseProof(Buffer.concat([header, Buffer.from([0x55]), bitcoinAtt(1)])), /unknown operation tag/);
  throws('⛔ ripemd160 is REFUSED, not skipped', () => parseProof(Buffer.concat([header, Buffer.from([0x03]), bitcoinAtt(1)])), /ripemd160/);
  throws('⛔ keccak256 is REFUSED, not skipped', () => parseProof(Buffer.concat([header, Buffer.from([0x67]), bitcoinAtt(1)])), /keccak256/);
  throws('⛔ a future proof version is refused', () => parseProof(Buffer.concat([HEADER_MAGIC, Buffer.from([2, 0x08]), digest, Buffer.from([0x08]), bitcoinAtt(1)])), /unsupported proof version/);
  const unknownAtt = parseProof(Buffer.concat([header, Buffer.from([0x08]), att('0102030405060708', Buffer.alloc(2))]));
  check('⛔ an unrecognised attestation is carried, never counted as Bitcoin',
    unknownAtt.bitcoin.length === 0 && unknownAtt.other.length === 1);
  const pendingOnly = parseProof(Buffer.concat([header, Buffer.from([0x08]),
    att(TAG_PENDING, Buffer.from(varb(Buffer.from('https://b.example/'))))]));
  check('⛔ a pending-only proof reports NO Bitcoin attestation',
    pendingOnly.bitcoin.length === 0 && pendingOnly.pending.length === 1);

  // varuint, which carries the height and is the one place an off-by-one would
  // silently point at the wrong block.
  const bigHeight = Buffer.concat([header, Buffer.from([0x08, 0x00]),
    Buffer.from(TAG_BITCOIN, 'hex'), varb(Buffer.from([0xf1, 0xe3, 0x3b]))]);
  check('a multi-byte varuint height decodes (979441)',
    parseProof(bigHeight).bitcoin[0].height === 979441);

  // The bundle gate's own refusals, on bundles built in memory.
  // ⛔ The prose gate. Each case here is an error actually made by hand while
  // writing anchors/README.md, or one line away from it.
  const proseBundles = [{
    anchors: [{
      attestations: [{ height: 979441, merkle_root: 'ab'.repeat(32) }],
      block_confirmation: {
        rows: [{ height: 979441, sources: { x: { block_time: 1796831973 } } }],
      },
    }],
  }];
  const goodRow = `| 979441 | \`${'ab'.repeat(32)}\` | 2026-12-09 15:59:33 |`;
  check('a prose row matching the proof and the lookup passes',
    checkProseTable(goodRow, proseBundles).problems.length === 0);
  check('and it was actually read as a row, not skipped',
    checkProseTable(goodRow, proseBundles).rows === 1);
  check('⛔ a wrong block TIME is caught (the error made writing the README)',
    checkProseTable(goodRow.replace('15:59:33', '15:09:33'), proseBundles)
      .problems.some((x) => /the recorded lookup says/.test(x)));
  check('⛔ a wrong Merkle root is caught',
    checkProseTable(goodRow.replace('ab'.repeat(32), 'cd'.repeat(32)), proseBundles)
      .problems.some((x) => /wrong Merkle root/.test(x)));
  check('⛔ a height no bundle attests to is caught, not ignored',
    checkProseTable(goodRow.replace('979441', '979442'), proseBundles)
      .problems.some((x) => /no evidence bundle attests/.test(x)));
  check('prose with no attestation table at all is vacuously fine',
    checkProseTable('# just words\n\n| a | b |\n', proseBundles).rows === 0);

  const bad = checkBundle({ anchors: [{ proof_file: 'nope.ots', attestations: [] }] }, '/nonexistent');
  check('⛔ the bundle gate reports a missing proof file',
    bad.problems.some((p) => /missing proof file/.test(p)));
  check('⛔ a bundle with no attestations recorded is reported, not passed',
    checkBundle({ anchors: [] }, '.').problems.length === 1);

  const bad2 = t.filter((x) => !x.ok);
  for (const x of t) {
    console.log(`  ${x.ok ? 'ok  ' : 'FAIL'} ${x.name}`
      + (x.ok ? '' : `\n       got ${JSON.stringify(x.got)} want ${JSON.stringify(x.want)}`));
  }
  console.log(bad2.length
    ? `\nSELFTEST FAILED — ${bad2.length} of ${t.length}`
    : `\nSELFTEST OK — ${t.length} probes; op replay, branching, varuint heights, `
      + 'payload binding, the prose table and six refusals all checked. No network touched.');
  return bad2.length ? 1 : 0;
}

if (IS_MAIN) {
  const argv = process.argv.slice(2);
  const has = (f) => argv.includes(f);
  const val = (f, d = null) => (argv.indexOf(f) >= 0 ? argv[argv.indexOf(f) + 1] : d);
  if (has('--selftest')) process.exit(selftest());

  const target = argv.find((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--payload');
  if (!target || !existsSync(target)) {
    console.error('usage: node scripts/anchoring/verify-anchor.mjs <proof.ots> [--payload <file>] [--blocks] [--json]');
    console.error('       node scripts/anchoring/verify-anchor.mjs <evidence.json> --against-bundle');
    console.error('       node scripts/anchoring/verify-anchor.mjs <README.md> --prose');
    console.error('       node scripts/anchoring/verify-anchor.mjs --selftest');
    process.exit(2);
  }

  if (has('--prose')) {
    const dir = dirname(target);
    const bundles = readdirSync(dir).filter((f) => f.endsWith('.evidence.json'))
      .map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
    const r = checkProseTable(readFileSync(target, 'utf8'), bundles);
    for (const p of r.problems) console.error(`  FAIL ${p}`);
    console.log(r.problems.length
      ? `\nREFUSED — ${target}: ${r.problems.length} problem(s) in ${r.rows} table row(s)`
      : `\nOK — ${target}: ${r.rows} attestation row(s) match the proofs and the recorded lookup.`);
    process.exit(r.problems.length ? 1 : 0);
  }

  if (has('--against-bundle')) {
    // ⛔ dirname, not a regex strip: a bundle named with no directory part
    // ("x.json") left the regex unmatched, so the proof was looked for under
    // "x.json/" and every bundle failed as "missing proof file". Found by
    // running the gate from another directory.
    const dir = dirname(target);
    const r = checkBundle(JSON.parse(readFileSync(target, 'utf8')), dir);
    for (const p of r.problems) console.error(`  FAIL ${p}`);
    console.log(r.problems.length
      ? `\nREFUSED — ${target}: ${r.problems.length} problem(s)`
      : `\nOK — ${target}: ${r.checked} anchor record(s) re-derived from the proof itself. No network touched.`);
    process.exit(r.problems.length ? 1 : 0);
  }

  const proof = parseProof(readFileSync(target));
  const payload = val('--payload');
  const out = { proof: target, ...proof };
  if (payload) {
    out.payload = payload;
    out.binds_payload = bindsPayload(proof, readFileSync(payload));
  }
  if (has('--blocks')) out.block_confirmation = await confirmAgainstBlocks(proof);

  if (has('--json')) { console.log(JSON.stringify(out, null, 2)); process.exit(0); }

  console.log(`proof            ${target}`);
  console.log(`file digest      ${proof.file_digest} (${proof.file_hash_op})`);
  if (payload) {
    console.log(`binds payload    ${out.binds_payload ? 'YES' : '⛔ NO — this proof is about other bytes'} (${payload})`);
  }
  console.log(`bitcoin          ${proof.bitcoin.length} attestation(s)`);
  for (const b of proof.bitcoin) console.log(`  block ${b.height}  merkle root ${b.merkle_root}`);
  if (proof.pending.length) {
    // ⛔ An upgraded proof KEEPS its pending attestations beside the Bitcoin
    // ones, so this count must never be read as "still pending" — say which.
    console.log(`calendars        ${proof.pending.length} pending attestation(s) `
      + (proof.bitcoin.length
        ? 'recorded alongside, SUPERSEDED by the Bitcoin attestations above'
        : '⛔ AND NO BITCOIN ATTESTATION — a pending promise is NOT inclusion'));
    for (const u of proof.pending) console.log(`  ${u}`);
  }
  for (const o of proof.other) console.log(`other            ${JSON.stringify(o)}`);
  if (out.block_confirmation) {
    console.log('\nblock confirmation (EXTERNAL — these sources are named, not trusted):');
    for (const row of out.block_confirmation) {
      console.log(`  block ${row.height}  ${row.confirmed ? 'CONFIRMED' : '⛔ NOT CONFIRMED'}`
        + `  sources agree: ${row.sources_agree}`);
      for (const [name, s] of Object.entries(row.sources)) {
        console.log(`    ${name.padEnd(17)} ${s.error ? `error: ${s.error}` : `${s.block_hash}  ${s.merkle_root}`}`);
      }
    }
  }
  const unconfirmed = (out.block_confirmation ?? []).filter((r) => !r.confirmed);
  console.log(`\n⛔ An anchor proves these bytes existed NO LATER THAN the named block. It can never prove they did not exist before it.`);
  process.exit(proof.bitcoin.length === 0 || unconfirmed.length ? 1 : 0);
}
