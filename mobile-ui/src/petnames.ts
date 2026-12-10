// ============================================================================
// Reader-assigned petnames — ROW 6.23's remaining `[D]`, taken 2026-12-10.
//
// THE QUESTION, AND IT CAME FROM THE PERSON WHO REPORTED THE PROBLEM THREE
// TIMES. Kupukupu asked why a nickname cannot simply be CHOSEN, and asked for
// it as an OPTION beside the derived one rather than instead of it. The answer
// depends entirely on WHO chooses, and the two readings are not close:
//
//   * A SELF-assigned name, published — REFUSED, and refusing it serves the
//     reporter's own goal better than granting it would. It is an account by
//     Invariant 8's exact wording (*agents are cells with membranes, not users
//     with accounts*), it cannot be stored without an entry field and so a
//     fork, and — decisively — two agents can choose the SAME name. The
//     complaint being answered is "I cannot tell people apart"; a forgeable
//     display name makes that worse, and worse in the direction a reader
//     trusts. An impersonation surface is not a legibility fix.
//
//   * A READER-assigned name, local — BUILT, this file. It asserts nothing to
//     anybody, because nobody else can see it. It cannot be impersonated for
//     the same reason. It is the reader's own notebook, and the derived
//     mnemonic and the key stay beside it as the things a critique is held to.
//
// This is the 8.15 template applied rather than reasoned from scratch: don't
// reverse the refusal, supply its consequence. She asked for memorable names;
// the refusal is about GLOBAL names. A petname gives up global — the half she
// never needed — and keeps memorable and unforgeable.
//
// WHY IT SLOTS IN WITHOUT A NEW RULE. `agentLabel` already documents the
// ordering it needs, and the ordering is by who vouches for each part, weakest
// claim first:
//
//     <host name> · <mnemonic> · <key>
//      chosen        derived      binding
//
// A petname is the same epistemic kind as the host name — chosen, changeable,
// said by one party — and a WEAKER one, since only the reader says it. So it
// takes the same leftmost position and needs no new place in the byline.
// ⛔ AND THE PILOT HAS NO MOSS HOST, so `agentNames` is empty there and the
// pilot's byline is `<mnemonic> · <key>`: the chosen slot is not merely empty
// for the reporter, it is unfillable. This fills it.
//
// INVARIANTS, SWEPT RATHER THAN ASSUMED. 1: a local label asserts no ordering
// and no ranking to anyone. 2 and 4: nothing is derived, summarised or
// flattened — a petname is not a reading of the topology. 5: it is per-agent,
// not a cross-membrane aggregate. 6: a render, and the reversible direction —
// clearing it costs nothing, where a published field could never be withdrawn.
// 8: local client state, never an entry, which is what keeps it from being the
// account object that invariant forbids.
//
// ⛔ NEVER LEAVES THIS BROWSER. Not published, not exported, not included in a
// snapshot, not sent with a claim. It lives in localStorage beside the theme
// pin and the onboarding state, and every access is wrapped the way theme.ts
// wraps its own: private browsing and blocked site-data both throw, and losing
// a petname costs retyping, not correctness.
//
// THIS FILE IMPORTS NOTHING, for the reason `key-mnemonic.ts` imports nothing:
// `petnames-check.mjs` transpiles and drives it with no browser and no
// conductor, so the rules below are enforced rather than described.
// ============================================================================

/** Beside the theme pin and the onboarding state. One key, one JSON object,
 *  so clearing site data clears petnames with everything else. */
const STORAGE_KEY = 'epistemic-mobile-ui:petnames';

/** Long enough for a real name or a short phrase, short enough that a byline
 *  stays readable. The reporter's standing complaint about this screen is that
 *  it "becomes a lot of texts and fine prints", and the byline already carries
 *  three parts — so the cap is part of answering her, not a storage limit. */
export const PETNAME_MAX_CHARS = 24;

/** ⛔ THE BYLINE SEPARATOR, AND THE ONE CHARACTER A PETNAME MAY NEVER CONTAIN.
 *  `agentLabel` joins the parts with a middle dot, so a petname holding one
 *  could forge a part: "ana · brave-otter" would render as a petname AND a
 *  derived mnemonic, and the forged half would look like the half a reader is
 *  told they can check. Stripping it is a structural defence, not tidiness. */
const SEPARATOR = '·';

/** Invisible and control characters. Two petnames differing only by a
 *  zero-width space look identical on screen, which defeats the exact thing a
 *  petname is for — and the problem being solved is a reader unable to tell
 *  two agents apart. Control characters are stripped in the same pass because
 *  a newline in a label breaks the byline's layout rather than its meaning,
 *  and neither belongs in a name. */
/** Invisible and control characters, REMOVED outright.
 *
 *  ⛔ \u0009-\u000D (tab, newline, vertical tab, form feed, carriage
 *  return) ARE DELIBERATELY ABSENT, and the omission is the whole rule. The
 *  first draft stripped every control character in one pass and so turned
 *  "Kate<tab>from<newline>Hawaii" into "KatefromHawaii" — the strip GLUED
 *  WORDS TOGETHER. A tab is a word boundary; a NUL is not, so the two cannot
 *  share a pass. Left in place here, they survive to the whitespace collapse
 *  below and become a single space, which is what a reader meant by typing
 *  one. `petnames-check.mjs` holds this: widening the range back to
 *  \u0000-\u001F reds the suite.
 *
 *  The rest carry no width, so deleting them glues nothing — and two petnames
 *  differing only by a zero-width space would render IDENTICALLY, which
 *  defeats the exact thing a petname is for: the problem being solved is a
 *  reader unable to tell two agents apart. */
const INVISIBLE = /[\u0000-\u0008\u000E-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g;

/**
 * Clean a petname a reader typed, or return null if there is nothing left.
 *
 * Null means CLEAR — a reader emptying the field is removing the label, which
 * is the same gesture as never having set one. There is no separate delete.
 */
export function normalizePetname(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(INVISIBLE, '')
    .split(SEPARATOR).join('')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length === 0) return null;
  // Cut by CODE POINT, not by UTF-16 unit, so a cap landing inside a surrogate
  // pair cannot store half a character — and trimmed AGAIN after the cut, so a
  // cap landing on a space cannot leave a trailing one. A stored " " would
  // render as a present-but-blank label, which looks like a bug in the byline.
  const capped = [...cleaned].slice(0, PETNAME_MAX_CHARS).join('').trim();
  return capped.length === 0 ? null : capped;
}

/**
 * Read the stored map out of its serialised form.
 *
 * ⛔ TOTAL ON GARBAGE. This parses data a previous version of this app wrote,
 * or that a reader edited by hand, so every failure mode returns an EMPTY map
 * rather than throwing: a corrupt store must cost a reader their labels, never
 * their ability to open the app. Non-string values are dropped individually,
 * so one bad entry does not discard the rest.
 */
export function parsePetnameStore(raw: unknown): Record<string, string> {
  if (typeof raw !== 'string' || raw.length === 0) return {};
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return {}; }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    const name = normalizePetname(value);
    if (name !== null && key.length > 0) out[key] = name;
  }
  return out;
}

export function serializePetnameStore(store: Record<string, string>): string {
  return JSON.stringify(store);
}

/**
 * Petnames a reader has used for MORE THAN ONE agent.
 *
 * ⛔ DUPLICATES ARE ALLOWED AND SURFACED, NOT REFUSED. This is the reader's own
 * notebook and forbidding two "Kate"s would be the app overruling them about
 * their own labels. But a duplicate recreates the reported problem exactly —
 * two agents that read the same — so the caller can warn. What makes the
 * duplicate safe rather than merely flagged is that `agentLabel` keeps the
 * derived mnemonic and the key in every byline, so two agents sharing a
 * petname still differ in the parts that are a function of their keys.
 *
 * Folded case-insensitively, because "kate" and "Kate" are the same name to
 * the reader scanning for it.
 */
export function duplicatePetnames(store: Record<string, string>): string[] {
  const seen = new Map<string, number>();
  for (const name of Object.values(store)) {
    const fold = name.toLocaleLowerCase();
    seen.set(fold, (seen.get(fold) ?? 0) + 1);
  }
  return [...seen.entries()].filter(([, n]) => n > 1).map(([fold]) => fold).sort();
}

// --- storage, wrapped the way theme.ts wraps its own -----------------------

function readStore(): Record<string, string> {
  try { return parsePetnameStore(localStorage.getItem(STORAGE_KEY)); } catch { return {}; }
}

function writeStore(store: Record<string, string>): void {
  try { localStorage.setItem(STORAGE_KEY, serializePetnameStore(store)); } catch { /* ignore */ }
}

/** The reader's label for this agent, or null. `keyB64` is the agent key in
 *  the same base64 form every other map in `main.ts` is keyed by. */
export function getPetname(keyB64: string): string | null {
  return readStore()[keyB64] ?? null;
}

/** Set or clear. Returns what was actually stored, so a caller can render the
 *  normalised form rather than the raw text and a reader sees what was kept. */
export function setPetname(keyB64: string, raw: unknown): string | null {
  const name = normalizePetname(raw);
  const store = readStore();
  if (name === null) delete store[keyB64];
  else store[keyB64] = name;
  writeStore(store);
  return name;
}

export function allPetnames(): Record<string, string> {
  return readStore();
}
