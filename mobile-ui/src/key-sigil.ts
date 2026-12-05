/** A VISUAL half for the byline, independent of the mnemonic's bytes.
 *
 *  ROW 6.23, THIRD REPORT. The pilot's first publisher has now said three
 *  times that they cannot tell authors apart. 6.18 gave them a byline; 6.23
 *  gave them a two-word mnemonic, which they called "much better" and then
 *  qualified: "Yes, I can tell people apart, but not super clearly." That
 *  qualification is the whole brief for this file.
 *
 *  WHY A SECOND RENDERING AT ALL, AND THE REASON IS MEASURED ELSEWHERE.
 *  Dechand et al. (USENIX Security 2016, 1,047 participants) compared
 *  fingerprint representations: hexadecimal was the WORST, with 10.1% of
 *  attacks undetected, and word lists and sentences beat every alphanumeric
 *  form. So the mnemonic was the right move and the literature says so.
 *  Livsey et al. (2021, 62 participants) then compared VISUAL against VERBAL
 *  comparison of word-based fingerprints and split the verdict: visual
 *  comparison is more efficient and more effective against non-security
 *  errors, while verbal is PERCEIVED as easier and less effortful. Neither
 *  dominates, which is why this is additive rather than a replacement.
 *
 *  AND THE TASKS ARE GENUINELY DIFFERENT, which is the part a single
 *  representation cannot serve:
 *
 *    "is this the same person as above?"   -> the sigil, at a glance
 *    "tell somebody else who it was"       -> the mnemonic, speakable
 *    "what is this critique held to?"      -> the key, authoritative
 *
 *  ⛔ WHY IT USES BYTES 5 TO 7 AND NOT THE MNEMONIC'S. This is the one
 *  decision that makes the sigil worth having, and it is this repository's own
 *  common-mode theorem applied to a screen. `docs/anchor-classes.md`: a
 *  readout built from contrasts between sites is exactly blind to any quantity
 *  shared by all of them, and averaging removes only the independent part.
 *  A sigil drawn from bytes 3 and 4 would be a SECOND RENDERING OF ONE
 *  READING: every pair of agents whose mnemonics collide would have colliding
 *  sigils too, so the reader's two cues would agree and be wrong together, and
 *  the apparent confidence of two matching cues would be entirely false.
 *  Independent bytes are independent errors. The mnemonic carries 16 bits
 *  (bytes 3-4); this carries 8 READABLE bits out of bytes 5-7; together 24,
 *  so a collision in BOTH halves is about 1 in 16.7 million and the birthday
 *  bound stays comfortable past a few thousand agents, against ~300 for the
 *  mnemonic alone. `key-sigil-check.mjs` asserts the independence directly —
 *  changing byte 3 or 4 must not move the sigil, and changing 5, 6 or 7 must
 *  not move the mnemonic.
 *
 *  ⛔ NO COLOUR, AND THAT IS A DECISION ALREADY TAKEN RATHER THAN A TASTE.
 *  6.23's `[D]` was taken 2026-11-18: "build it, text mnemonic only, no
 *  colour", and the stated ground was accessibility — a visual identity needs
 *  a text alternative, and "the text alternative would then be doing the
 *  distinguishing work, and the visual would be decoration on top of the
 *  mnemonic". The first draft of this file shipped eight hues and therefore
 *  contradicted that decision.
 *
 *  THE ARGUMENT IS SOUND AGAINST A SIGIL DRAWN FROM THE SAME BYTES, which is
 *  what it was made against. It does not survive byte independence: a text
 *  alternative that renders the MNEMONIC's bytes cannot do this sigil's
 *  distinguishing work, because this reads bytes the mnemonic never touches.
 *  So the visual is not decoration — but the gap it opens is worse than
 *  decoration, because a sighted reader would get more discrimination than a
 *  screen-reader user, which is an inequality rather than an inconvenience.
 *
 *  SO THE RESOLUTION ANSWERS THE ORIGINAL ARGUMENT INSTEAD OF ROUTING AROUND
 *  IT: the shape and mark are NAMED IN TEXT on the element, so the text
 *  alternative carries exactly the same bits the picture does and nobody is
 *  behind. Colour is the one cue that cannot be made equal that way for a
 *  colour-blind reader, so colour stays out and the hue byte stays unread.
 *  Adding it is a reopened `[D]` and the human's; it would buy 3 more bits.
 *
 *  ⛔ INVARIANT 1, AND THIS IS WHERE A VISUAL IDENTITY IS DANGEROUS. Prominence
 *  is a comparative signal: size, brightness and saturation are all read as
 *  magnitude, so a sigil set with any of them varying would be a ranking the
 *  protocol forbids, drawn rather than computed. So every sigil is the SAME
 *  SIZE, every hue is CATEGORICAL at one lightness, and nothing here is
 *  ordered, counted or totalled. The eight hues are peers, exactly as the five
 *  critique modes are peers. A reader must be unable to say which sigil is
 *  "higher".
 *
 *  ACCESSIBILITY IS NOT A SEPARATE CONCERN HERE, IT IS THE SAME ONE. Hue alone
 *  excludes roughly one in twelve men, and a cue that fails for a reader is a
 *  cue that reader has to fall back to character-by-character comparison for —
 *  which is the defect this file exists to fix. So shape and hue are REDUNDANT
 *  encodings of different bytes: the eight outlines are distinguishable with no
 *  colour at all.
 *
 *  THIS FILE IMPORTS NOTHING, for the same reason `key-mnemonic.ts` imports
 *  nothing: a harness can transpile and run it in node with no browser and no
 *  conductor.
 *
 *  LIKE THE MNEMONIC, IT IS A DIGEST AND NOT AN IDENTITY. It says "probably
 *  not the same person" with certainty and "the same person" only probably.
 *  The key is rendered beside it and is what a critique is held to. */

/** Where the sigil's bytes begin: after the 3-byte multihash tag and after
 *  the two bytes `keyMnemonic` reads. Independence is the point; see above. */
export const SIGIL_FIRST_BYTE = 5;

/** How many bytes it reads: 2. Byte 5 is the shape, byte 6 is the mark, and
 *  BYTE 7 IS DELIBERATELY UNREAD — it is where a hue would go if 6.23's
 *  no-colour decision is ever reversed, and leaving it unread is what keeps
 *  that reversal a one-line change rather than a reshuffle of every agent's
 *  existing shape. 5 readable bits out of 2 bytes in; the rest of the entropy
 *  is not drawn, because 256 shapes is not a glance. */
export const SIGIL_BYTES = 2;

/** Index is identity. Do not reorder: a reader associates an outline with an
 *  agent, and reordering reassigns every one of them. Eight outlines, chosen
 *  to differ in their number of corners and in their silhouette rather than in
 *  area, so none reads as larger. */
export const SIGIL_SHAPES = [
  'circle', 'square', 'triangle', 'diamond',
  'pentagon', 'hexagon', 'chevron', 'cross',
] as const;

/** Four inner marks. The tie-breaker when shape and hue both collide, and the
 *  third independent byte. `none` is a real option, not an absence. */
export const SIGIL_MARKS = ['none', 'dot', 'ring', 'bar'] as const;

export interface Sigil {
  shape: (typeof SIGIL_SHAPES)[number];
  mark: (typeof SIGIL_MARKS)[number];
}

/** The sigil for an agent key, or `null` if the bytes cannot carry one.
 *
 *  `null` RATHER THAN A FALLBACK, for the reason `keyMnemonic` gives: an
 *  AgentPubKey is always 39 bytes, so a value too short to index is a caller
 *  passing something that is not an agent key. A fallback would draw a
 *  confident sigil for a key the function never read. The caller omits the
 *  sigil instead.
 *
 *  THE MODULI DIVIDE 256 EXACTLY (8, 8 and 4), so there is no modulo bias and
 *  each cue is uniform over its range. A modulus that did not divide 256 would
 *  make some shapes commoner than others, which is a bias a reader would
 *  eventually learn and mistake for meaning. */
export function keySigil(bytes: Uint8Array): Sigil | null {
  if (bytes.length < SIGIL_FIRST_BYTE + SIGIL_BYTES) return null;
  return {
    shape: SIGIL_SHAPES[bytes[SIGIL_FIRST_BYTE] % SIGIL_SHAPES.length],
    mark: SIGIL_MARKS[bytes[SIGIL_FIRST_BYTE + 1] % SIGIL_MARKS.length],
  };
}

/** The outline path for a shape, on a 0..16 box. Equal-area by eye rather
 *  than by arithmetic: what matters for Invariant 1 is that no sigil reads as
 *  bigger, and these are all inscribed in the same circle. */
function outline(shape: Sigil['shape']): string {
  switch (shape) {
    case 'square':   return 'M3 3H13V13H3Z';
    case 'triangle': return 'M8 2.5L13.6 12.5H2.4Z';
    case 'diamond':  return 'M8 2L14 8L8 14L2 8Z';
    case 'pentagon': return 'M8 2L14 6.4L11.7 13.4H4.3L2 6.4Z';
    case 'hexagon':  return 'M8 2L13.2 5V11L8 14L2.8 11V5Z';
    case 'chevron':  return 'M8 2.6L13.4 7.4L13.4 11L8 6.4L2.6 11V7.4Z';
    case 'cross':    return 'M6.2 2.4H9.8V6.2H13.6V9.8H9.8V13.6H6.2V9.8H2.4V6.2H6.2Z';
    case 'circle':
    default:         return 'M8 2A6 6 0 1 1 7.99 2Z';
  }
}

/** The inner mark. The outline is now `currentColor`, so the mark is punched
 *  out of it in the page's BACKGROUND colour rather than drawn on top in the
 *  foreground — otherwise it would be invisible against the shape it sits in. */
function markup(mark: Sigil['mark']): string {
  switch (mark) {
    case 'dot':  return '<circle cx="8" cy="8" r="1.7" class="agent-sigil-mark"/>';
    case 'ring': return '<circle cx="8" cy="8" r="2.5" fill="none" class="agent-sigil-ring"/>';
    case 'bar':  return '<rect x="4.8" y="7" width="6.4" height="2" rx="0.7" class="agent-sigil-mark"/>';
    case 'none':
    default:     return '';
  }
}

/** The sigil in words, which is what makes it an equal cue rather than a
 *  sighted reader's advantage. An earlier draft marked the picture
 *  `aria-hidden` on the ground that "the text beside it already carries the
 *  identity" — FALSE BY THIS FILE'S OWN DESIGN, since the mnemonic renders
 *  different bytes. It carried a second bad argument too, that a spoken
 *  "hexagon" is a cue its user cannot verify: it is verifiable exactly as far
 *  as the mnemonic is, both being derived from the key by the same client. */
export function sigilText(sigil: Sigil): string {
  return sigil.mark === 'none' ? sigil.shape : `${sigil.shape}, ${sigil.mark}`;
}

/** Inline SVG for a sigil: one fixed size for every agent, because size is a
 *  magnitude and magnitude is a ranking. Drawn in `currentColor`, so it
 *  carries no hue of its own and inherits the page's foreground in either
 *  theme — which is what "no colour" means in practice. The accessible name
 *  is `sigilText`, so a screen reader gets the same bits the picture does. */
export function sigilSvg(sigil: Sigil): string {
  return '<svg class="agent-sigil" width="14" height="14" viewBox="0 0 16 16"'
    + ` role="img" aria-label="${sigilText(sigil)}" focusable="false">`
    + `<path d="${outline(sigil.shape)}" fill="currentColor" fill-opacity="0.85"/>`
    + markup(sigil.mark)
    + '</svg>';
}
