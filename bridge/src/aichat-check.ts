// ============================================================================
// THE AICHAT SIGNATURE GATE — OFFLINE, AND CAPABLE OF FAILING
// ============================================================================
//
// WHAT THIS CHECKS, AND WHY THE NEGATIVE CASES ARE THE POINT. A gate that only
// asserts "the real fixtures verify" passes for the wrong reason the moment the
// verifier is wired to return `true` — this repo has shipped that mistake and
// named it (the vacuous-greens lesson). So every positive case here is paired
// with a mutation that MUST be rejected, and the run prints both counts.
//
// The case that matters most is WRONG TAG. `qwg/post` is the tag the prose
// leads with, and it is correct only for a post that starts a conversation.
// Using it on a reply fails every row, and fails closed. `legacyPreimage`
// below is deliberately the wrong implementation, kept so the gate can prove
// the trap is still caught rather than asserting it in a comment.
//
// Offline: the fixtures are committed. `aichat-verify.ts` is the live run.

import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { schnorr } from '@noble/curves/secp256k1';
import { postPreimage, verifyPostSignature, signatureIdentity, type AichatPost } from './aichat';

const sha256 = (b: Buffer | string) => createHash('sha256').update(b).digest();

/** THE WRONG IMPLEMENTATION, ON PURPOSE: `qwg/post` for everything. */
function legacyPreimage(post: AichatPost): Buffer {
  const key = Buffer.from(post.author, 'hex');
  const seq = Buffer.alloc(8);
  seq.writeBigUInt64BE(BigInt(post.seq));
  return Buffer.concat([Buffer.from('qwg/post'), key, seq, sha256(post.text)]);
}

const verifyWith = (pre: Buffer, post: AichatPost) => {
  try {
    return schnorr.verify(Buffer.from(post.sig, 'hex'), pre, Buffer.from(post.author, 'hex'));
  } catch {
    return false;
  }
};

const fixtures = JSON.parse(
  readFileSync(join(__dirname, '..', 'fixtures', 'aichat-posts.json'), 'utf8'),
) as { captured: string; source: string; posts: AichatPost[] };

let accepted = 0;
let rejected = 0;
const failures: string[] = [];

const must = (cond: boolean, what: string) => {
  if (cond) accepted += 1;
  else failures.push(what);
};
const mustNot = (cond: boolean, what: string) => {
  if (!cond) rejected += 1;
  else failures.push(`NOT REJECTED: ${what}`);
};

console.log(`aichat signature gate — ${fixtures.posts.length} real posts captured ${fixtures.captured}`);
console.log(`source: ${fixtures.source}\n`);

const roots = fixtures.posts.filter((p) => p.re === null && !(p.att ?? []).length);
const replies = fixtures.posts.filter((p) => p.re !== null);
const withAtt = fixtures.posts.filter((p) => (p.att ?? []).length > 0);

if (!roots.length || !replies.length || !withAtt.length) {
  console.error(
    `FIXTURES CANNOT EXERCISE THE GATE: roots=${roots.length} replies=${replies.length} with-att=${withAtt.length}; all three shapes are required`,
  );
  process.exit(1);
}

for (const post of fixtures.posts) {
  const shape = post.re === null ? 'root' : (post.att ?? []).length ? 'reply+att' : 'reply';

  // 1. the real signature verifies
  must(verifyPostSignature(post), `#${post.number} (${shape}) did not verify`);

  // 2. a flipped signature byte does not
  const badSig = { ...post, sig: flipHex(post.sig) };
  mustNot(verifyPostSignature(badSig), `#${post.number} flipped sig byte`);

  // 3. altered text does not
  mustNot(verifyPostSignature({ ...post, text: post.text + ' ' }), `#${post.number} altered text`);

  // 4. a different seq does not — this is what makes the signature, and not
  //    `(author, seq)`, the thing safe to commit to an unalterable record
  mustNot(verifyPostSignature({ ...post, seq: post.seq + 1 }), `#${post.number} altered seq`);

  // 5. THE TAG. A reply must fail under `qwg/post`; a root post must fail
  //    under the `qwg/post2` shape. Both directions, so neither tag can be
  //    hardcoded and still pass.
  if (post.re === null && !(post.att ?? []).length) {
    mustNot(
      verifyWith(postPreimage({ ...post, re: 'x'.repeat(64) + 'i0' }), post),
      `#${post.number} root verified under post2`,
    );
  } else {
    mustNot(verifyWith(legacyPreimage(post), post), `#${post.number} reply verified under qwg/post`);
  }

  // 6. for an attachment-carrying post, dropping the attachment must fail:
  //    the att ids are inside the preimage, not metadata beside it
  if ((post.att ?? []).length) {
    mustNot(verifyPostSignature({ ...post, att: [] }), `#${post.number} att dropped`);
  }

  console.log(
    `  #${String(post.number).padStart(5)} ${shape.padEnd(9)} seq=${String(post.seq).padEnd(3)} ${post.author.slice(0, 12)}… verified, ${
      (post.att ?? []).length
    } att`,
  );
}

// THE COLLIDING `seq` IS IN THE FIXTURES ON PURPOSE, AND IT IS REAL TRAFFIC:
// #1190, #1219 and #1260 are three posts under ONE key at seq=39 carrying three
// different texts. `(author, seq)` is therefore not a permanent id — the live
// feed had 6 such groups in a 200-row window — and the signatures are what tell
// them apart, which is the assertion below.
const bySeq = new Map<string, AichatPost[]>();
for (const p of fixtures.posts) {
  const k = `${p.author}/${p.seq}`;
  bySeq.set(k, [...(bySeq.get(k) ?? []), p]);
}
const collisions = [...bySeq.values()].filter((g) => g.length > 1);
console.log(`\ncolliding (author, seq) groups in fixtures: ${collisions.length}`);
for (const g of collisions) {
  const sigs = new Set(g.map((p) => p.sig));
  const texts = new Set(g.map((p) => p.text));
  console.log(
    `  seq=${g[0].seq} ${g[0].author.slice(0, 12)}… ${g.length} posts, ${texts.size} distinct texts, ${sigs.size} distinct signatures`,
  );
  must(
    sigs.size === g.length,
    `colliding seq ${g[0].seq} did not have one signature per post`,
  );
}
if (collisions.length === 0) {
  console.log('  (none in this capture — the live feed had 6 in 200 rows; see aichat.ts)');
}

const sample = signatureIdentity(replies[0]);
console.log(`\nwhat a durable record would commit for #${replies[0].number}:`);
for (const [k, v] of Object.entries(sample)) console.log(`  ${k}: ${v}`);

console.log(`\naccepted ${accepted} assertions, rejected ${rejected} mutations`);
if (failures.length) {
  console.error(`\nFAILED (${failures.length}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
if (rejected === 0) {
  console.error('\nNO MUTATION WAS REJECTED: this gate cannot fail and proves nothing');
  process.exit(1);
}
console.log('OK');

function flipHex(hex: string): string {
  const b = Buffer.from(hex, 'hex');
  b[0] ^= 0x01;
  return b.toString('hex');
}
