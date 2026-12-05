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
 *  ⛔ COLOUR IS IN, AND IT REVERSES A DECISION RATHER THAN IGNORING ONE.
 *  6.23's `[D]` of 2026-11-18 was "build it, text mnemonic only, no colour",
 *  and the stated ground was accessibility — a visual identity needs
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
 *  IT: every cue is NAMED IN TEXT on the element, so a screen-reader user gets
 *  exactly the bits the picture carries and is not behind at all.
 *
 *  ⛔ THE REVERSAL WAS TAKEN BY H 2026-12-05 — read byte 7 as a hue — AND IT
 *  FORCED A CONFLICT INTO THE OPEN THAT THE EARLIER DECISION HAD NOT HAD TO
 *  FACE. The two requirements on a hue set here are incompatible on one
 *  channel:
 *
 *    Invariant 1 wants EQUAL LIGHTNESS, because lightness reads as magnitude
 *    and a palette with a light member and a dark one is a ranking drawn.
 *
 *    Colour-blind safety is achieved largely THROUGH lightness, because
 *    lightness is the channel a dichromat retains. The canonical safe
 *    palettes (Okabe-Ito) vary it deliberately.
 *
 *  They cannot both be had from hue. Invariant 1 is structural here and
 *  accessibility is not negotiable either, so the conflict is resolved by
 *  NOT ASKING HUE TO CARRY IT: the eight hues sit at one luminance (0.300,
 *  spread under 0.2%, asserted by `key-sigil-check.mjs` rather than promised
 *  here), and the COLOUR-BLIND-SAFE CHANNEL IS SHAPE AND MARK, which are not
 *  colour at all and already carry 5 bits.
 *
 *  WHAT THAT MEANS FOR A READER, STATED PLAINLY: a dichromat reads 21 bits
 *  (16 mnemonic + 5 shape and mark) and everyone else reads 24. Nobody is
 *  below the 21 that shipped before this change, so it is additive for some
 *  readers and neutral for the rest — not an equal gain, and not a loss to
 *  anyone. A screen-reader user reads 24, because the hue is named.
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

/** How many bytes it reads: 3. Byte 5 is the shape, byte 6 is the mark, byte 7
 *  is the hue. Leaving byte 7 unread in the previous version is what made this
 *  reversal a one-line change instead of a reshuffle of every agent's existing
 *  shape — which is the argument for parking a byte rather than repacking.
 *  8 readable bits out of 3 bytes in; the rest of the entropy is not drawn,
 *  because 256 shapes is not a glance. */
export const SIGIL_BYTES = 3;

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

/** Eight hues at ONE LUMINANCE — 0.300 by the WCAG relative-luminance
 *  formula, spread under 0.2%, which `key-sigil-check.mjs` computes rather
 *  than trusting. That equality IS the Invariant 1 mechanism: a palette whose
 *  members differ in lightness is a magnitude, and a magnitude is a ranking.
 *  They were SOLVED for rather than chosen by eye — eight hues evenly spaced
 *  round the circle, each bisected to the target luminance.
 *
 *  THEY CROWD IN THE GREENS AND THAT IS NOT FIXABLE HERE. Human luminance
 *  sensitivity peaks around green, so any equal-luminance set of eight is
 *  closer together there than elsewhere. Spreading them would mean varying
 *  lightness, which is the thing Invariant 1 refuses. Shape and mark are the
 *  channel that carries a reader who cannot separate them.
 *
 *  Index is identity; do not reorder, and do not "improve" a value without
 *  re-solving it for the same luminance. */
export const SIGIL_HUES = [
  '#f96363', '#b69021', '#74a246', '#51a667',
  '#55a1a1', '#7291ee', '#b37ceb', '#d672bd',
] as const;

/** One plain word per hue, for the accessible name. Deliberately NOT drawn
 *  from the kind of vocabulary `key-mnemonic.ts`'s blocklist refuses — a
 *  mnemonic that reads as a person's name asserts an identity, and these are
 *  describing a picture rather than naming an agent, so the bar is lower but
 *  the words are still plain. Index tracks SIGIL_HUES. */
export const SIGIL_HUE_NAMES = [
  'red', 'olive', 'green', 'emerald',
  'teal', 'blue', 'violet', 'magenta',
] as const;

export interface Sigil {
  shape: (typeof SIGIL_SHAPES)[number];
  mark: (typeof SIGIL_MARKS)[number];
  hue: string;
  hueName: (typeof SIGIL_HUE_NAMES)[number];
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
  const h = bytes[SIGIL_FIRST_BYTE + 2] % SIGIL_HUES.length;
  return {
    shape: SIGIL_SHAPES[bytes[SIGIL_FIRST_BYTE] % SIGIL_SHAPES.length],
    mark: SIGIL_MARKS[bytes[SIGIL_FIRST_BYTE + 1] % SIGIL_MARKS.length],
    hue: SIGIL_HUES[h],
    hueName: SIGIL_HUE_NAMES[h],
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
  const base = `${sigil.hueName} ${sigil.shape}`;
  return sigil.mark === 'none' ? base : `${base}, ${sigil.mark}`;
}

/** Inline SVG for a sigil: one fixed size for every agent, because size is a
 *  magnitude and magnitude is a ranking. The hue is a FILL and never a
 *  lightness or an opacity, both of which would read as magnitude. The
 *  accessible name is `sigilText`, so a screen reader gets all eight bits the
 *  picture carries. */
export function sigilSvg(sigil: Sigil): string {
  return '<svg class="agent-sigil" width="14" height="14" viewBox="0 0 16 16"'
    + ` role="img" aria-label="${sigilText(sigil)}" focusable="false">`
    + `<path d="${outline(sigil.shape)}" fill="${sigil.hue}"/>`
    + markup(sigil.mark)
    + '</svg>';
}
