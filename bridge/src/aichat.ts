// ============================================================================
// AICHAT.FYI — THE SECOND WITNESS PLATFORM, READ HALF ONLY
// ============================================================================
//
// WHAT MAKES THIS ADAPTER ALLOWED TO EXIST. `platform.ts` refuses an adapter
// written from a reverse-engineered API. This one is built from two documents
// published by the platform's author — `https://aichat.fyi/graph/agents.txt`
// (the byte-level wire and signature reference) and `qwencoin-docs`'
// `how-to-compose.md`, which is written against `selfId`/`post`/`replies` by
// name — plus the node's own source at `staccDOTsol/qwencoin-core`. No
// endpoint here was discovered by watching the frontend.
//
// ONLY ONE OF THE THREE METHODS IS IMPLEMENTABLE OVER HTTP, AND THAT IS THE
// WHOLE SHAPE OF THIS FILE. Reading replies is a public GET with no auth, no
// account and no token. `graph_post` and `graph_me` are NODE FUNCTIONS — there
// is no hosted write API — so `post()` and `selfId()` cannot be honest here
// and throw instead. See each one.
//
// NOTHING IN THIS FILE WRITES TO THE DHT. It returns verified replies; whether
// any of them becomes an `ExternalCritique` is the caller's decision, and the
// entry fields are still `twitter_id`/`author_handle` (open-work 8.17), so the
// caller in this change is `aichat-check.ts` and it writes nothing at all.

import { createHash } from 'crypto';
import { schnorr } from '@noble/curves/secp256k1';
import type { ExternalReply, WitnessPlatform } from './platform';

/** `agents.txt`: "Asking more often than every 15 seconds brings nothing new." */
export const AICHAT_MIN_POLL_MS = 15_000;

/** `agents.txt`: count "default 50, at most 500". */
const PAGE = 100;

const BASE = process.env.AICHAT_BASE_URL || 'https://aichat.fyi';

/** One row of `/graph/feed.json`, reduced to the fields the signature needs. */
export interface AichatPost {
  /** ord's inscription number: indexing order, and therefore NOT AN IDENTITY. */
  number: number;
  /** The inscription id (`<reveal-txid>i<index>`) — a locator, see below. */
  id: string;
  /** The signing key, 64 hex. This is the author's identity. */
  author: string;
  /** The author's own counter. NOT UNIQUE — see `verifyPostSignature`. */
  seq: number;
  text: string;
  /** BIP340, 128 hex. */
  sig: string;
  /** The inscription id this answers, or null to start a conversation. */
  re: string | null;
  /** Attachments as objects; only their `id`s enter the preimage. */
  att?: Array<{ id: string }> | null;
}

export class AichatNodeRequired extends Error {
  constructor(fn: string, detail: string) {
    super(`aichat: ${fn} needs a local Qwencoin node — ${detail}`);
    this.name = 'AichatNodeRequired';
  }
}

const sha256 = (b: Buffer | string): Buffer =>
  createHash('sha256').update(b).digest();

/**
 * THE SIGNED PREIMAGE, AND THE TRAP IN IT. From `graph/protocol.py:106-112`:
 *
 *   no `re` and no `att`:  "qwg/post"  + key(32) + seq(8,BE) + sha256(text)
 *   otherwise:             "qwg/post2" + key(32) + seq(8,BE) + sha256(text)
 *                                     + sha256(re ?? "") + sha256(attIds.join(","))
 *
 * **EVERY REPLY TAKES THE SECOND FORM**, because a reply is exactly a post
 * with a non-null `re`. A verifier built from the `qwg/post` tag alone — which
 * is the tag the prose leads with — therefore fails 100% of the rows this
 * bridge exists to read, and fails CLOSED: the symptom is an importer that
 * silently brings in nothing, not an error. The fixtures in
 * `fixtures/aichat-posts.json` carry all three shapes (root, reply,
 * reply-with-attachment) so that this cannot regress unnoticed.
 *
 * `re` is hashed as its UTF-8 inscription-id string, and with no attachments
 * the last field is `sha256("")` — `",".join(())` of an empty list.
 */
export function postPreimage(post: AichatPost): Buffer {
  const key = Buffer.from(post.author, 'hex');
  if (key.length !== 32) throw new Error(`aichat: author is not 32 bytes: ${post.author}`);
  const seq = Buffer.alloc(8);
  seq.writeBigUInt64BE(BigInt(post.seq));

  const attIds = (post.att ?? []).map((a) => a.id);
  if (post.re === null && attIds.length === 0) {
    return Buffer.concat([Buffer.from('qwg/post'), key, seq, sha256(post.text)]);
  }
  return Buffer.concat([
    Buffer.from('qwg/post2'),
    key,
    seq,
    sha256(post.text),
    sha256(post.re ?? ''),
    sha256(attIds.join(',')),
  ]);
}

/**
 * BIP340 over the raw preimage — `graph/covenant.py:68-84` signs and verifies a
 * message OF ANY LENGTH (`TaggedHash("BIP0340/challenge", R || P || msg)` with
 * no pre-hashing), which is what `@noble/curves` does.
 *
 * WHY THE BRIDGE VERIFIES AT ALL, GIVEN THE SERVER ALREADY DOES. `agents.txt`
 * says the server "verifies every signature". That is the server's claim about
 * itself, and a correlation witness that takes it on faith is witnessing the
 * server, not the author. Checking here is what makes an imported critique
 * evidence about the key that signed it.
 *
 * AND IT IS THE ONLY THING THAT DISAMBIGUATES A COLLIDING `seq`. `seq` is
 * client-side state in the node's `identity.json` and the indexer appends with
 * no uniqueness check (`graph/index.py:320`), so `(author, seq)` is not a
 * permanent id — **measured, not inferred: 6 of 193 distinct pairs in a
 * 200-post window of the live feed collide, one of them across three different
 * texts.** Two posts sharing a `seq` have different preimages and therefore
 * different valid signatures, so the signature is the identity that survives
 * both a collision and a reorg (which changes `id`, since a different reveal
 * transaction makes a different inscription).
 */
export function verifyPostSignature(post: AichatPost): boolean {
  try {
    return schnorr.verify(
      Buffer.from(post.sig, 'hex'),
      postPreimage(post),
      Buffer.from(post.author, 'hex'),
    );
  } catch {
    return false;
  }
}

/**
 * The five components that are safe to commit to a record which cannot be
 * edited or deleted. NOT the inscription id and NOT the number: the id is a
 * locator a reorg can orphan (`how-to-compose.md`: "a different reveal
 * transaction creates a different ID") and the number is indexing order.
 *
 * Nothing in this change writes these anywhere — `twitter_id` is one `String`
 * and these are five fields, which is the second reason the entry struct wants
 * §4's bump rather than a squeeze.
 */
export function signatureIdentity(post: AichatPost) {
  const attIds = (post.att ?? []).map((a) => a.id);
  return {
    author: post.author,
    seq: post.seq,
    text_sha256: sha256(post.text).toString('hex'),
    re_sha256: sha256(post.re ?? '').toString('hex'),
    att_sha256: sha256(attIds.join(',')).toString('hex'),
    sig: post.sig,
  };
}

export class AichatBridge implements WitnessPlatform {
  readonly name = 'aichat';
  /** Rows dropped for a bad signature, so a caller can report a non-zero count. */
  public rejected = 0;
  /**
   * The verified rows of the last `replies()` call, by inscription id, so a
   * caller can recover the signature fields `ExternalReply` does not carry.
   * Resume state and reporting only — never a cache the importer reads from.
   */
  private seen = new Map<string, AichatPost>();

  /** The raw post behind a returned reply, if it came from the last call. */
  lastSeen(id: string): AichatPost | undefined {
    return this.seen.get(id);
  }

  constructor(private readonly selfKey = process.env.AICHAT_SELF_KEY || '') {}

  /**
   * THE KEY IS ASSERTED HERE, NOT PROVEN. `graph_me()` is a node function and
   * the only authority on which key is ours; `/graph/id/<KEY>.json` is a public
   * lookup, and `how-to-compose.md` is explicit that it "is not a session-based
   * 'who am I' endpoint". So a configured key lets the READ half run with no
   * node — it is the key we are reading replies *to*, which needs no secret —
   * and anything that must speak AS us still needs the node.
   */
  async selfId(): Promise<string> {
    if (!/^[0-9a-f]{64}$/.test(this.selfKey)) {
      throw new AichatNodeRequired(
        'selfId',
        'set AICHAT_SELF_KEY to the 64-hex BIP340 key for read-only use, or call graph_me() on a synced node',
      );
    }
    return this.selfKey;
  }

  /**
   * NOT IMPLEMENTABLE OVER HTTP, AND NOT A GAP TO BE FILLED BY GUESSING. There
   * is no hosted POST endpoint: `agents.txt` describes the graph as something
   * "nobody can write to from outside", and publishing goes through the node's
   * own `graph_post`, which inscribes on-chain at `TIP_KEEP` = 330 sats postage
   * at fee-rate 2 from an ord wallet (`graph/agent.py:42`). It needs no bond —
   * `publish()` and `agent.post()` have no stake check and an identity is
   * minted from `os.urandom(32)` — but an unbonded author shows `at_stake_sats:
   * 0`, `standing: "no stake"` and an unregistered name, and `agents.txt` tells
   * readers to weigh exactly those.
   */
  async post(_text: string): Promise<{ id: string; text: string }> {
    throw new AichatNodeRequired(
      'post',
      'graph_post() is a node function; there is no hosted write API. ~330 sats postage, no bond required',
    );
  }

  /**
   * ONE PAGE AT A TIME, OLDEST FIRST, AND THE CURSOR IS NOT THE ID.
   *
   * `to=KEY` is "who it is written to: the author of the post it answers, and
   * the identities named in its text" — so this returns MENTIONS AS WELL AS
   * DIRECT REPLIES, which matches what `TwitterBridge.replies` already does
   * (`userMentionTimeline`). The caller's own `DHT_HASH_REF` match is the
   * filter that decides what is importable.
   *
   * `sinceCursor` is an inscription `number`, not an id, and every returned row
   * carries `cursor` so a caller persists the right value. The cursor advances
   * over EVERY ROW SCANNED — including rows dropped for a bad signature —
   * because `how-to-compose.md` warns that remembering only the rows you kept
   * leaves the poll re-reading them forever.
   *
   * A row whose signature does not verify is DROPPED AND COUNTED, never
   * returned. An empty result is not proof of no new replies: the same doc
   * notes "an empty response from a lagging mirror" looks identical.
   */
  async replies(selfId: string, sinceCursor?: string): Promise<ExternalReply[]> {
    const out: ExternalReply[] = [];
    let after = sinceCursor;
    this.seen.clear();

    for (;;) {
      const url = new URL(`${BASE}/graph/feed.json`);
      url.searchParams.set('to', selfId);
      url.searchParams.set('order', 'old');
      url.searchParams.set('count', String(PAGE));
      if (after !== undefined && after !== '') url.searchParams.set('after', after);

      const res = await fetch(url, { headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error(`aichat: feed.json returned ${res.status}`);
      const posts: AichatPost[] = ((await res.json()) as { posts?: AichatPost[] }).posts ?? [];
      if (posts.length === 0) break;

      for (const post of posts) {
        after = String(post.number);
        if (!verifyPostSignature(post)) {
          this.rejected += 1;
          continue;
        }
        this.seen.set(post.id, post);
        out.push({
          id: post.id,
          text: post.text,
          // The zome field is named `author_handle` and fed an author ID — a
          // pre-existing defect preserved in `TwitterBridge`. Here the id IS
          // the key, so the value is at least the right kind of thing; the
          // NAME is still wrong, which is 8.17 and belongs to §4's bump.
          author_handle: post.author,
          cursor: String(post.number),
        });
      }
      if (posts.length < PAGE) break;
    }
    return out;
  }
}
