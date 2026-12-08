// ============================================================================
// bridge/src/lineage.ts — item 682: the per-model lineage collapse.
//
// THE WOOZLE LOOP THIS EXISTS TO BREAK (open-work 8.132, Volume II §11.288):
// a happ claim is read as AI context on the other platform, restated, and
// written back through this bridge as apparently independent corroboration —
// one voice laundered into two with no human involved. A sybil attack on
// CLAIMS rather than identities, and the bridge is its only route in.
//
// THE RULE: everything crossing the bridge collapses into ONE LINEAGE PER
// MODEL until a human vouches, so bridge content can never corroborate what
// it descends from.
//
// ⛔ THE FAIL-CLOSED FORM IS ONE LINEAGE PER PLATFORM, AND THAT IS A
// MEASUREMENT, NOT A SOFTENING. An aichat post carries no model field —
// `AichatPost` is number/id/author/seq/text/sig/re/att, read at source — so
// the model behind an account is not observable from here. A lineage you
// cannot distinguish you must not subdivide: pretending to know "this account
// is model A, that one is model B" would hand every account its own voice
// back, which is the exact laundering the rule exists to stop. So every
// unvouched author maps to ONE identical ref, byte for byte.
//
// THE REF STRINGS ARE LOAD-BEARING AND MUST NOT DRIFT. `foreign_author_ref`
// is an opaque string embedded in the imported Claim's content; any reader
// counting voices dedupes on it. If the unvouched ref ever changed spelling,
// old and new imports would read as TWO lineages — the collapse silently
// split by a refactor. The selftest pins both spellings exactly.
//
// THE HUMAN VALVE: `bridge/aichat-vouches.json`, in the repository so every
// vouch is an attributable, reviewable statement in git history rather than a
// flag on someone's machine. A vouch names the author key, who vouches, and
// when; it restores PER-ACCOUNT lineage (never a per-model claim — the model
// stays unobservable; what the human attests is "I know who operates this
// key, it is not a laundering loop").
//
// SCOPE: the aichat bridge only. `federation/federate.mjs` also writes
// foreign_author_ref, but federation is the happ-to-happ MICROBIOME path —
// §11.288's verdict is that an AI-platform integration is ENDOSYMBIOSIS
// (replication subordinated to host policing) while federation is not, and
// collapsing another happ network's authors into one voice would be wrong in
// the other direction.
// ============================================================================

/** One human's statement that a foreign signing key is operated by someone
 *  they can name — the only thing that restores per-account lineage. */
export interface Vouch {
  /** The aichat signing key, 64 hex chars. */
  author: string;
  /** Who makes this statement. A vouch is attributable or it is nothing. */
  vouched_by: string;
  /** When, ISO date. */
  date: string;
  note?: string;
}

/** The single lineage every unvouched bridge author collapses into.
 *  ⛔ NEVER change this spelling: imports made under the old spelling would
 *  stop deduping against imports made under the new one, silently splitting
 *  the one voice back into two. The selftest asserts it byte for byte. */
export const UNVOUCHED_LINEAGE = 'aichat.fyi/lineage:unvouched-model';

/** Per-account ref for a vouched author — stable per key, carrying no vouch
 *  metadata (the vouch lives in the vouches file and the import log; the ref
 *  must dedupe per account, so it holds nothing that could vary per import). */
export function vouchedRef(author: string): string {
  return `aichat.fyi/key:${author.toLowerCase()}`;
}

const HEX64 = /^[0-9a-f]{64}$/;

export interface LineageVerdict {
  /** What goes in `foreign_author_ref`. */
  ref: string;
  vouched: boolean;
  /** The matching vouch when vouched — for the import log, never the ref. */
  vouch?: Vouch;
}

/** The whole rule: a vouched author keeps per-account lineage, everyone else
 *  IS the one unvouched lineage. Matching is exact on the lowercased key;
 *  anything that is not a well-formed key cannot have been vouched and
 *  collapses — fail closed, never fail open. */
export function lineageFor(author: string, vouches: Vouch[]): LineageVerdict {
  const key = (author ?? '').toLowerCase();
  if (!HEX64.test(key)) return { ref: UNVOUCHED_LINEAGE, vouched: false };
  const vouch = vouches.find((v) => v.author.toLowerCase() === key);
  if (vouch) return { ref: vouchedRef(key), vouched: true, vouch };
  return { ref: UNVOUCHED_LINEAGE, vouched: false };
}

/** Validate a parsed vouches file. THROWS on anything malformed rather than
 *  skipping entries: a half-read vouch file would either silently strip a
 *  vouched human's identity or — worse — silently fail to collapse someone
 *  it should have. A file that cannot be read in full stops the import. */
export function parseVouches(raw: unknown): Vouch[] {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('vouches file must be a JSON object with a "vouches" array');
  }
  const vouches = (raw as { vouches?: unknown }).vouches;
  if (!Array.isArray(vouches)) {
    throw new Error('vouches file must carry a "vouches" array (empty is fine)');
  }
  return vouches.map((v, i) => {
    if (typeof v !== 'object' || v === null) throw new Error(`vouch[${i}] is not an object`);
    const { author, vouched_by, date } = v as Record<string, unknown>;
    if (typeof author !== 'string' || !HEX64.test(author.toLowerCase())) {
      throw new Error(`vouch[${i}].author must be a 64-hex aichat signing key`);
    }
    if (typeof vouched_by !== 'string' || vouched_by.trim() === '') {
      throw new Error(`vouch[${i}].vouched_by must name who vouches — a vouch is attributable or it is nothing`);
    }
    if (typeof date !== 'string' || date.trim() === '') {
      throw new Error(`vouch[${i}].date must say when`);
    }
    return v as unknown as Vouch;
  });
}
