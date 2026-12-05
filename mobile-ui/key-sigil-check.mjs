#!/usr/bin/env node
// ROW 6.23, THIRD REPORT — exercises `src/key-sigil.ts`. That file imports
// NOTHING, which is what makes this runnable with no browser and no
// conductor, the same reason `key-mnemonic-check.mjs` can drive the mnemonic.
// Transpile and run BOTH modules, because the central assertion here is about
// the relationship between them:
//
//   npx esbuild src/key-sigil.ts    --format=esm --outfile=<tmp>/key-sigil.mjs
//   npx esbuild src/key-mnemonic.ts --format=esm --outfile=<tmp>/key-mnemonic.mjs
//   node key-sigil-check.mjs <tmp>/key-sigil.mjs <tmp>/key-mnemonic.mjs
//
// ⛔ THE CHECK THIS FILE EXISTS FOR IS INDEPENDENCE, AND IT IS THE ONLY ONE
// THAT WOULD HAVE FAILED THE OBVIOUS FIRST DRAFT. The natural way to write a
// visual byline is to hash the key, or to reuse the two bytes the mnemonic
// already reads. Either makes the sigil a SECOND RENDERING OF ONE READING:
// agents whose mnemonics collide would have colliding sigils, the reader's two
// cues would agree and be wrong together, and two matching cues would read as
// confirmation while carrying no more information than one. That is this
// repository's common-mode theorem (`docs/anchor-classes.md`) on a screen —
// averaging removes only the independent part of the error.
//
// So §1 asserts the two halves move on DISJOINT bytes, in both directions, by
// mutating single bytes and watching which half changes. A future refactor
// that "simplifies" the sigil onto a hash of the whole key fails here.
//
// WHAT THIS CANNOT SEE. Whether a reader can actually tell two sigils apart.
// That is a property of the reader, which is 6.23's own standing lesson — the
// row records that its gate passed while the defect stood, because
// "distinctness is a property of the strings, legibility is a property of the
// reader." This file asserts the mechanical preconditions for legibility and
// claims nothing about legibility itself. Only the pilot closes that.

const [sigilPath, mnemonicPath] = process.argv.slice(2);
if (!sigilPath || !mnemonicPath) {
  console.error('usage: key-sigil-check.mjs <transpiled key-sigil.mjs> <transpiled key-mnemonic.mjs>');
  process.exit(2);
}
const S = await import(sigilPath);
const M = await import(mnemonicPath);

let pass = 0;
const fails = [];
const check = (name, ok) => { if (ok) pass += 1; else fails.push(name); };

/** A 39-byte agent key whose every byte is distinct from its neighbours, so a
 *  mutation at one index cannot be confused with a mutation at another. */
const key = (seed = 0) => {
  const b = new Uint8Array(39);
  for (let i = 0; i < 39; i++) b[i] = (seed + i * 37) % 256;
  return b;
};

// --- 1. INDEPENDENCE, both directions -------------------------------------
{
  const base = key();
  const baseSigil = JSON.stringify(S.keySigil(base));
  const baseMnem = M.keyMnemonic(base);

  // The mnemonic's bytes are 3 and 4. Moving them must not move the sigil.
  for (const i of [3, 4]) {
    const m = key(); m[i] = (m[i] + 1) % 256;
    check(`byte ${i} moves the mnemonic`, M.keyMnemonic(m) !== baseMnem);
    check(`byte ${i} does NOT move the sigil`, JSON.stringify(S.keySigil(m)) === baseSigil);
  }

  // The sigil's bytes are 5, 6 and 7. Moving them must not move the mnemonic.
  // Each is stepped by its own modulus so the cue is guaranteed to change
  // rather than landing on the same bucket.
  for (const [i, step] of [[5, 1], [6, 1], [7, 1]]) {
    const m = key(); m[i] = (m[i] + step) % 256;
    check(`byte ${i} does NOT move the mnemonic`, M.keyMnemonic(m) === baseMnem);
    check(`byte ${i} moves the sigil`, JSON.stringify(S.keySigil(m)) !== baseSigil);
  }

  // And the tag bytes move neither, because they are constant across agents.
  for (const i of [0, 1, 2]) {
    const m = key(); m[i] = (m[i] + 1) % 256;
    check(`tag byte ${i} moves neither half`,
      M.keyMnemonic(m) === baseMnem && JSON.stringify(S.keySigil(m)) === baseSigil);
  }
}

// --- 2. UNIFORMITY — no modulo bias ---------------------------------------
{
  const shapes = new Map(), marks = new Map(), hues = new Map();
  for (let v = 0; v < 256; v++) {
    const b = key(); b[5] = v; b[6] = v; b[7] = v;
    const s = S.keySigil(b);
    shapes.set(s.shape, (shapes.get(s.shape) ?? 0) + 1);
    marks.set(s.mark, (marks.get(s.mark) ?? 0) + 1);
    hues.set(s.hue, (hues.get(s.hue) ?? 0) + 1);
  }
  check('all 8 shapes are reachable', shapes.size === 8);
  check('all 4 marks are reachable', marks.size === 4);
  check('all 8 hues are reachable', hues.size === 8);
  check('shapes are exactly uniform over a byte (32 each)', [...shapes.values()].every((n) => n === 32));
  check('marks are exactly uniform over a byte (64 each)', [...marks.values()].every((n) => n === 64));
  check('hues are exactly uniform over a byte (32 each)', [...hues.values()].every((n) => n === 32));
}

// --- 3. THE REFUSAL, not a fallback ---------------------------------------
{
  check('a key too short to index returns null', S.keySigil(new Uint8Array(7)) === null);
  check('and the boundary length works', S.keySigil(new Uint8Array(8)) !== null);
  check('an empty array returns null', S.keySigil(new Uint8Array(0)) === null);
}

// --- 4. DETERMINISM --------------------------------------------------------
{
  const a = JSON.stringify(S.keySigil(key(11)));
  const b = JSON.stringify(S.keySigil(key(11)));
  check('the same key gives the same sigil', a === b);
}

// --- 5. INVARIANT 1 — nothing here is ordered -----------------------------
{
  // Size is a magnitude and magnitude is a ranking, so every sigil renders at
  // ONE size. A width or height that varied with the key would be a league
  // table drawn rather than computed.
  const svgs = [0, 40, 80, 120, 200].map((s) => S.sigilSvg(S.keySigil(key(s))));
  const widths = new Set(svgs.map((x) => /width="(\d+)"/.exec(x)?.[1]));
  const heights = new Set(svgs.map((x) => /height="(\d+)"/.exec(x)?.[1]));
  check('every sigil is the same width', widths.size === 1);
  check('every sigil is the same height', heights.size === 1);
  check('no sigil carries an opacity that varies with the key',
    new Set(svgs.map((x) => /fill-opacity="([\d.]+)"/.exec(x)?.[1])).size === 1);
  // ⛔ THE ARM THAT REPLACED "NO COLOUR", 2026-12-05. The reversal was taken
  // by H, so hue is now expected rather than forbidden -- and the Invariant 1
  // protection moves from "there is no colour" to "no colour is LIGHTER than
  // another", because lightness is the channel that reads as magnitude. This
  // is COMPUTED here rather than promised in the module's prose, which is the
  // difference between a constraint and a comment.
  const srgbToLin = (c) => { const x = c / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b);
  };
  const lums = S.SIGIL_HUES.map(luminance);
  const spread = Math.max(...lums) / Math.min(...lums);
  check(`every hue sits at one luminance, so none reads as higher (spread ${spread.toFixed(4)} <= 1.02)`,
    spread <= 1.02);
  check('and that luminance is mid-range, so each reads on a light and a dark ground',
    lums.every((l) => l > 0.18 && l < 0.45));
  check('the hue is a FILL and never an opacity or a lightness',
    svgs.every((x) => !/fill-opacity/.test(x)));
  // The descriptor exposes no number at all: nothing downstream can sort by it.
  const s = S.keySigil(key(3));
  check('the descriptor carries no numeric field to sort by',
    Object.values(s).every((v) => typeof v === 'string'));
}

// --- 6. ACCESSIBILITY — shape carries it without hue ----------------------
{
  // Hue alone excludes roughly one in twelve men. The eight outlines must be
  // genuinely different paths, or a reader who cannot use hue is back to
  // comparing base64 character by character, which is the defect this exists
  // to fix.
  const paths = new Set();
  for (const shape of S.SIGIL_SHAPES) {
    const b = key(); b[5] = S.SIGIL_SHAPES.indexOf(shape);
    paths.add(/ d="([^"]+)"/.exec(S.sigilSvg(S.keySigil(b)))?.[1]);
  }
  check('all 8 shapes render 8 DIFFERENT outlines', paths.size === 8);

  // ⛔ THE ARM THAT ANSWERS THE 2026-11-18 ACCESSIBILITY ARGUMENT. That
  // decision's ground was that a visual identity needs a text alternative
  // which would then do the distinguishing work. It does not here, because
  // the sigil reads bytes the mnemonic never touches -- so the sigil must
  // carry its OWN text, or a screen-reader user gets fewer bits than a
  // sighted one, which is an inequality rather than an inconvenience.
  // ⛔ THE TWO BYTES MUST BE VARIED INDEPENDENTLY, and the first draft of this
  // arm did not: setting b[5] and b[6] to the same v makes mark = shape mod 4,
  // because 4 divides 8 — so only 8 of the 32 pairs are ever produced and the
  // arm failed on its own setup rather than on the code. A test whose inputs
  // are correlated measures the correlation.
  const named = new Set();
  let agree = true;
  for (let si = 0; si < S.SIGIL_SHAPES.length; si++) {
    for (let mi = 0; mi < S.SIGIL_MARKS.length; mi++) {
      for (let hi = 0; hi < S.SIGIL_HUES.length; hi++) {
        const b = key(); b[5] = si; b[6] = mi; b[7] = hi;
        const s = S.keySigil(b);
        named.add(S.sigilText(s));
        if (!S.sigilSvg(s).includes(`aria-label="${S.sigilText(s)}"`)) agree = false;
      }
    }
  }
  check('every picture carries its own text as the accessible name', agree);
  check('the text equivalent is as discriminating as the picture: 256 states, 256 names',
    named.size === S.SIGIL_SHAPES.length * S.SIGIL_MARKS.length * S.SIGIL_HUES.length);
  // ⛔ THE ONE INEQUALITY THIS DESIGN CANNOT REMOVE, ASSERTED SO IT STAYS TRUE.
  // A dichromat reads the page visually, so naming the hue does not reach
  // them. Their floor is shape and mark, which must stay independent of hue --
  // if a shape were ever derived from the hue byte, that floor would collapse
  // from 32 states to 8 and nobody would see it happen.
  const floor = new Set();
  for (let si = 0; si < S.SIGIL_SHAPES.length; si++) {
    for (let mi = 0; mi < S.SIGIL_MARKS.length; mi++) {
      const b = key(); b[5] = si; b[6] = mi; b[7] = 3;
      const s = S.keySigil(b);
      floor.add(`${s.shape}/${s.mark}`);
    }
  }
  check('the colour-free floor is 32 states, so a dichromat keeps 5 bits', floor.size === 32);
  check('the sigil is NOT aria-hidden, because its text is not carried elsewhere',
    !S.sigilSvg(S.keySigil(key())).includes('aria-hidden'));
}

// --- 7. THE TABLES ARE FROZEN SHAPES -------------------------------------
{
  check('8 shapes', S.SIGIL_SHAPES.length === 8);
  check('4 marks', S.SIGIL_MARKS.length === 4);
  check('8 hues', S.SIGIL_HUES.length === 8);
  check('one name per hue, in step', S.SIGIL_HUE_NAMES.length === S.SIGIL_HUES.length);
  check('no duplicate hues', new Set(S.SIGIL_HUES).size === 8);
  check('no duplicate hue names', new Set(S.SIGIL_HUE_NAMES).size === 8);
  check('every hue is a 6-digit hex', S.SIGIL_HUES.every((h) => /^#[0-9a-f]{6}$/.test(h)));
  check('it reads 3 bytes now that byte 7 is the hue', S.SIGIL_BYTES === 3);
  check('no duplicate shapes', new Set(S.SIGIL_SHAPES).size === 8);
  // The first byte is after the tag AND after the mnemonic's two.
  check('SIGIL_FIRST_BYTE is past the mnemonic\'s bytes',
    S.SIGIL_FIRST_BYTE === M.MNEMONIC_TAG_BYTES + 2);
}

// --- 8. THE COMBINED SPACE, stated rather than assumed -------------------
{
  // 16 bits of mnemonic x 8 readable bits of sigil. The header claims 24 bits
  // and ~1 in 16.7 million; this asserts the arithmetic so the prose cannot
  // drift from the code.
  const readable = S.SIGIL_SHAPES.length * S.SIGIL_MARKS.length * S.SIGIL_HUES.length;
  check('the sigil has 256 distinct states', readable === 256);
  check('the combined space with the mnemonic is 2^24', 65536 * readable === 16777216);
  check('and the colour-free subset is 2^21, which is what a dichromat reads',
    65536 * S.SIGIL_SHAPES.length * S.SIGIL_MARKS.length === 2097152);
}

console.log(`${pass} checks passed, ${fails.length} failed.`);
for (const f of fails) console.log(`  FAIL: ${f}`);
if (fails.length === 0) {
  console.log('\nOK — the two halves of the byline move on disjoint bytes in both');
  console.log('directions, every cue is uniform, and nothing rendered here is ordered.');
  console.log('Whether a reader can tell two sigils apart is not assertable here and');
  console.log('is not asserted: that is the pilot\'s to close.');
}
process.exit(fails.length === 0 ? 0 : 1);
