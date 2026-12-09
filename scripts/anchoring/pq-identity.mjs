#!/usr/bin/env node
// ============================================================================
// scripts/anchoring/pq-identity.mjs — a post-quantum identity for this agent,
// and one signature per EPOCH rather than one per entry.
//
// ⛔ WHY SLH-DSA AND NOT ML-DSA. Two independent reasons, and they agree:
//
//   1. FEWER ASSUMPTIONS. SLH-DSA is hash-based: it rests on preimage
//      resistance, which is the SAME assumption the anchor already rests on.
//      ML-DSA rests on lattice problems — a second, younger, independent
//      assumption, and adding it gives the system two separate ways to fail.
//      The frame's discipline throughout is to minimise donated assumptions
//      rather than collect them.
//   2. IT EXISTS HERE. Measured on this runtime (node v26.8.1): SLH-DSA
//      generates and verifies natively; `ml-dsa44/65/87` are not supported
//      types at all. The reference kit this design was compared against
//      assumed a Node with ML-DSA; this machine is the opposite.
//
//      slh-dsa-sha2-128s:  signature 7,856 B   public key 50 B
//      ML-DSA-65 (cited):  signature 3,309 B   — unavailable here
//
// ⛔ WHY THE EPOCH ROOT AND NOT EACH ENTRY. Every entry is replicated across
// the DHT, so a per-entry signature is a cost every participant pays, not the
// author — the kind of cost this project has a rule about paying visibly. A
// per-epoch signature over the Merkle root covers every claim in the epoch and
// STOPS GROWING:
//
//      12 claims   per-entry ML-DSA 39,708 B   vs   per-epoch SLH-DSA 7,856 B
//     100 claims   per-entry       330,900 B   vs                     7,856 B
//
// Above THREE claims per epoch the hash-based per-epoch signature is already
// smaller. Nothing is lost: per-claim authorship is recovered through the
// Merkle path the evidence bundle already carries — claim → path → root →
// signature. That is what a Merkle tree is for.
//
// ⛔ THE KEY-BINDING, AND WHY IT NEEDS NO NEW ENTRY TYPE. The binding has to be
// witnessed while the CURRENT signature scheme is still sound; afterwards
// anyone can forge its Ed25519 half and it proves nothing. There is no way to
// obtain it late. So it must not wait on an integrity change, and it does not
// have to: EVERY HOLOCHAIN ACTION IS ALREADY SIGNED BY THE AGENT KEY. Publish
// the binding as an ordinary Claim whose CONTENT carries the PQ public key and
// a PQ signature over the agent key, and the action's own signature is the
// Ed25519 half, for free. Both halves, one existing entry type, no DNA change.
// A properly typed entry can come with the next integrity change that happens
// for other reasons — a clean type witnessed late is worth less than a scrappy
// one witnessed now.
//
// ⛔ THIS FILE NEVER PUBLISHES. It generates, signs and verifies locally and
// prints what a publish WOULD say. Writing to the network is a permanent act
// and belongs to a human.
//
// Usage:
//   node scripts/anchoring/pq-identity.mjs --selftest
//   node scripts/anchoring/pq-identity.mjs keygen [--dir ~/.epi-pq]
//   node scripts/anchoring/pq-identity.mjs binding --agent <agent-key-b64>
//   node scripts/anchoring/pq-identity.mjs verify-binding <claim-body.txt>
//   node scripts/anchoring/pq-identity.mjs sign-epoch <evidence.json>
//   node scripts/anchoring/pq-identity.mjs verify-epoch <evidence.json>
// ============================================================================

import {
  generateKeyPairSync, sign as cryptoSign, verify as cryptoVerify,
  createPublicKey, createPrivateKey,
} from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';

const IS_MAIN = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(process.argv[1]).href;

export const ALG = 'slh-dsa-sha2-128s';
const argv = process.argv.slice(2);
const val = (f, d = null) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };
const DEFAULT_DIR = join(homedir(), '.epi-pq');

/** The exact bytes a binding commits to. Domain-separated and versioned, so a
 *  signature over a binding can never be replayed as a signature over an epoch
 *  root — they live in different namespaces by construction. */
export function bindingStatement(agentKeyB64, pqPublicKeyDer) {
  return Buffer.concat([
    Buffer.from('EpistemicResonance/key-binding/v1\0', 'binary'),
    Buffer.from(agentKeyB64, 'utf8'),
    Buffer.from('\0', 'binary'),
    Buffer.from(pqPublicKeyDer),
  ]);
}

/** The exact bytes an epoch signature commits to — the 36-byte anchored
 *  payload, not the bare root, so the leaf count and network are inside what
 *  is signed exactly as they are inside what is anchored. */
export function epochStatement(anchorPayloadHex) {
  return Buffer.concat([
    Buffer.from('EpistemicResonance/epoch-signature/v1\0', 'binary'),
    Buffer.from(anchorPayloadHex, 'hex'),
  ]);
}

export function generate() {
  const { publicKey, privateKey } = generateKeyPairSync(ALG);
  return {
    publicKeyDer: publicKey.export({ format: 'der', type: 'spki' }),
    privateKeyDer: privateKey.export({ format: 'der', type: 'pkcs8' }),
  };
}

export const signBytes = (privateKeyDer, msg) => cryptoSign(
  null, msg, createPrivateKey({ key: privateKeyDer, format: 'der', type: 'pkcs8' }),
);

export const verifyBytes = (publicKeyDer, msg, sig) => cryptoVerify(
  null, msg, createPublicKey({ key: publicKeyDer, format: 'der', type: 'spki' }), sig,
);

/** Does this runtime actually have SLH-DSA?
 *
 *  ⛔ MEASURED COST OF THE CHOICE, found when CI went red: node v26 has it and
 *  **node v22 does not** — this repository's workflows pin 22, so the selftest
 *  failed with ERR_INVALID_ARG_VALUE on a machine where the algorithm simply
 *  does not exist. That is not a CI annoyance, it is a property of the scheme
 *  worth stating: a signature whose VERIFIER is not widely available is a poor
 *  fit for a protocol whose whole point is that other people can check things.
 *  SLH-DSA is FIPS 205 and implemented well beyond Node (OpenSSL 3.5+, Rust,
 *  Go, Python), so this is a runtime-age problem rather than an exotic-crypto
 *  problem — but anyone verifying a binding needs a recent enough runtime, and
 *  that belongs in the record rather than in a surprise. */
export const hasSlhDsa = () => {
  try { generateKeyPairSync(ALG); return true; } catch { return false; }
};

// ── selftest ────────────────────────────────────────────────────────────────
function selftest() {
  if (!hasSlhDsa()) {
    // ⛔ SKIP LOUDLY AND EXIT 0 — but say exactly what was not checked. A gate
    // that silently passes where it cannot run is the vacuous green this
    // repository keeps finding; a gate that fails where the algorithm is
    // absent blocks work for a reason unrelated to the diff.
    console.log(`  SKIPPED — ${ALG} is not available on ${process.version}.`);
    console.log('  Nothing below was checked. The binding and epoch signature');
    console.log('  properties are UNVERIFIED on this runtime, not verified.');
    console.log('  ⛔ This is the measured cost of the algorithm choice: node 22');
    console.log('     lacks SLH-DSA, node 26 has it. Verifiers need a recent');
    console.log('     runtime (or OpenSSL 3.5+ / a Rust, Go or Python impl).');
    return 0;
  }
  const t = [];
  const check = (name, got, want = true) => t.push({
    name, got, want, ok: JSON.stringify(got) === JSON.stringify(want),
  });

  const kp = generate();
  check('SLH-DSA keys generate on this runtime', kp.publicKeyDer.length > 0);
  check('the public key is small enough to sit in a claim (<200 B)',
    kp.publicKeyDer.length < 200);

  const AGENT = 'uhCAkCSmomSY_haAuMaFlQa3uKFbv3VR8BMJzYvmqI95AlfjOEjgF';
  const bmsg = bindingStatement(AGENT, kp.publicKeyDer);
  const bsig = signBytes(kp.privateKeyDer, bmsg);
  check('a binding signs and verifies', verifyBytes(kp.publicKeyDer, bmsg, bsig));
  check(`the signature is SLH-DSA-sized (${bsig.length} B)`, bsig.length > 7000);

  // ⛔ A binding for a DIFFERENT agent must not verify — otherwise the binding
  //    would bind the PQ key to nobody in particular.
  const wrongAgent = bindingStatement('uhCAkDIFFERENTAGENTKEY', kp.publicKeyDer);
  check('a binding does NOT verify for a different agent key',
    verifyBytes(kp.publicKeyDer, wrongAgent, bsig), false);

  // ⛔ A different PQ key must not verify either — this is the substitution the
  //    whole binding exists to refuse.
  const other = generate();
  check('a substituted PQ public key does NOT verify',
    verifyBytes(other.publicKeyDer, bmsg, bsig), false);

  // Epoch signing, over the real anchored payload shape.
  const PAYLOAD = '45524543325499ee7962ae02d7fb16b7c860e44b22f8571a3cb74a7445fe47b2d3481e5e';
  const emsg = epochStatement(PAYLOAD);
  const esig = signBytes(kp.privateKeyDer, emsg);
  check('an epoch signature verifies', verifyBytes(kp.publicKeyDer, emsg, esig));

  // ⛔ DOMAIN SEPARATION: a binding signature must never pass as an epoch
  //    signature, nor the reverse. Checked, not argued.
  check('a binding signature does NOT pass as an epoch signature',
    verifyBytes(kp.publicKeyDer, emsg, bsig), false);
  check('an epoch signature does NOT pass as a binding signature',
    verifyBytes(kp.publicKeyDer, bmsg, esig), false);

  // ⛔ The epoch statement covers the LEAF COUNT, because the anchored payload
  //    does — so a signature cannot be moved to an epoch of a different size.
  const otherPayload = `${PAYLOAD.slice(0, -2)}ff`;
  check('an epoch signature does NOT verify against a different payload',
    verifyBytes(kp.publicKeyDer, epochStatement(otherPayload), esig), false);

  // The size argument, computed rather than quoted.
  const perEntryMlDsa = 3309;
  for (const n of [3, 12, 100]) {
    const perEntry = perEntryMlDsa * n;
    check(`at ${n} claims the per-epoch signature is smaller (${esig.length} vs ${perEntry} B)`,
      esig.length < perEntry);
  }

  for (const r of t) {
    console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} ${r.name}`
      + (r.ok ? '' : ` — got ${JSON.stringify(r.got)}, want ${JSON.stringify(r.want)}`));
  }
  const bad = t.filter((r) => !r.ok);
  console.log(bad.length
    ? `\nSELFTEST FAILED — ${bad.length} of ${t.length}`
    : `\nSELFTEST OK — ${t.length} probes; binding and epoch signatures verify, `
      + 'substitution and cross-domain replay are refused, nothing was published.');
  return bad.length ? 1 : 0;
}

if (IS_MAIN) {
  const cmd = argv.find((a) => !a.startsWith('--'));
  if (argv.includes('--selftest')) process.exit(selftest());

  const dir = val('--dir', DEFAULT_DIR);
  const pubPath = join(dir, 'pq-public.der');
  const privPath = join(dir, 'pq-private.der');

  if (cmd === 'keygen') {
    if (existsSync(privPath)) {
      console.error(`REFUSED: ${privPath} already exists.`);
      console.error('Generating over an existing identity key would orphan any binding that');
      console.error('names it. Move the old one aside deliberately if that is what you want.');
      process.exit(2);
    }
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const kp = generate();
    writeFileSync(pubPath, kp.publicKeyDer);
    writeFileSync(privPath, kp.privateKeyDer, { mode: 0o600 });
    chmodSync(privPath, 0o600);
    console.log(`algorithm   ${ALG}`);
    console.log(`public key  ${pubPath}  (${kp.publicKeyDer.length} B)`);
    console.log(`private key ${privPath}  (0600)`);
    console.log('');
    console.log('⛔ BACK THIS UP BEFORE PUBLISHING ANY BINDING. A binding names this exact');
    console.log('   key; lose it after publishing and the binding is permanently useless,');
    console.log('   and a replacement cannot be witnessed earlier than it is made.');
    process.exit(0);
  }

  if (cmd === 'binding') {
    const agent = val('--agent');
    if (!agent) { console.error('REFUSED: --agent <agent-key-b64> is required.'); process.exit(2); }
    if (!existsSync(privPath)) { console.error(`REFUSED: no key at ${privPath}; run keygen first.`); process.exit(2); }
    const pub = readFileSync(pubPath);
    const priv = readFileSync(privPath);
    const msg = bindingStatement(agent, pub);
    const sig = signBytes(priv, msg);
    const content = [
      'KEY BINDING — post-quantum identity for this agent.',
      '',
      `statement: EpistemicResonance/key-binding/v1 over (agent key, pq public key)`,
      `agent:     ${agent}`,
      `pq_alg:    ${ALG}`,
      `pq_public: ${pub.toString('base64')}`,
      `pq_sig:    ${sig.toString('base64')}`,
      '',
      'The Holochain action publishing this claim is signed by the agent key above,',
      'so this entry carries both halves: the agent key attests by authoring it, and',
      'the post-quantum key attests by the signature in the body. Verify with',
      'scripts/anchoring/pq-identity.mjs verify-binding.',
    ].join('\n');
    console.log(content);
    console.log('');
    console.log(`(${Buffer.byteLength(content)} bytes of claim content; verifies locally: `
      + `${verifyBytes(pub, msg, sig)})`);
    console.log('');
    console.log('⛔ NOT PUBLISHED. Publishing is a permanent write and is H\'s to make.');
    process.exit(0);
  }

  if (cmd === 'verify-binding') {
    // ⛔ THE CLAIM'S OWN TEXT NAMES THIS COMMAND, so it has to exist and has to
    // work on the published form — a declaration nothing checks is a comment.
    // Reads the claim body (a file, or stdin) and re-derives the statement from
    // the fields it carries, so a verifier needs nothing but the claim.
    const file = argv.find((a, i) => !a.startsWith('--') && a !== cmd);
    const body = file && existsSync(file)
      ? readFileSync(file, 'utf8') : readFileSync(0, 'utf8');
    const field = (k) => {
      const m = new RegExp(`^${k}:\\s*(.+)$`, 'm').exec(body);
      return m ? m[1].trim() : null;
    };
    const agent = field('agent');
    const pub = field('pq_public');
    const sig = field('pq_sig');
    const alg = field('pq_alg');
    if (!agent || !pub || !sig) {
      console.error('REFUSED: the claim body must carry agent, pq_public and pq_sig lines.');
      process.exit(2);
    }
    if (alg !== ALG) {
      console.error(`REFUSED: pq_alg is "${alg}"; this verifier only knows ${ALG}.`);
      process.exit(2);
    }
    const pubDer = Buffer.from(pub, 'base64');
    const ok = verifyBytes(pubDer, bindingStatement(agent, pubDer), Buffer.from(sig, 'base64'));
    console.log(`agent      ${agent}`);
    console.log(`pq_alg     ${alg}`);
    console.log(`binding verifies: ${ok}`);
    console.log('');
    console.log('⛔ What this does and does not establish. It proves the holder of the');
    console.log('   post-quantum key named above asserted THIS agent key. The other half —');
    console.log('   that the agent key asserted the PQ key — is carried by the Holochain');
    console.log('   action that published the claim, and is checked by reading that action\'s');
    console.log('   author, NOT by this command. And a binding is only evidence if it was');
    console.log('   witnessed while the agent key\'s scheme was still sound: check the anchor.');
    process.exit(ok ? 0 : 1);
  }

  if (cmd === 'sign-epoch' || cmd === 'verify-epoch') {
    const file = argv.find((a) => a.endsWith('.json'));
    if (!file || !existsSync(file)) { console.error('REFUSED: pass an epoch evidence JSON.'); process.exit(2); }
    const bundle = JSON.parse(readFileSync(file, 'utf8'));
    const msg = epochStatement(bundle.anchor_payload_hex);
    if (cmd === 'sign-epoch') {
      if (!existsSync(privPath)) { console.error(`REFUSED: no key at ${privPath}; run keygen first.`); process.exit(2); }
      const sig = signBytes(readFileSync(privPath), msg);
      bundle.pq_signature = {
        alg: ALG,
        statement: 'EpistemicResonance/epoch-signature/v1 over the 36-byte anchored payload',
        public_key: readFileSync(pubPath).toString('base64'),
        signature: sig.toString('base64'),
        signed_at: new Date().toISOString(),
        covers: `all ${bundle.leaf_count} entries, each reachable through its Merkle path`,
      };
      writeFileSync(file, `${JSON.stringify(bundle, null, 2)}\n`);
      console.log(`signed ${bundle.leaf_count} entries with ONE ${sig.length}-byte signature`);
      console.log(`  over ${bundle.anchor_payload_hex}`);
      console.log(`  written into ${file}`);
    } else {
      const s = bundle.pq_signature;
      if (!s) { console.error('no pq_signature in that bundle'); process.exit(1); }
      const ok = verifyBytes(Buffer.from(s.public_key, 'base64'), msg, Buffer.from(s.signature, 'base64'));
      console.log(`epoch signature verifies: ${ok}`);
      process.exit(ok ? 0 : 1);
    }
    process.exit(0);
  }

  console.error('usage: pq-identity.mjs [--selftest|keygen|binding --agent <k>|verify-binding <f>|sign-epoch <f>|verify-epoch <f>]');
  process.exit(2);
}
