#!/usr/bin/env node
// ============================================================================
// scripts/check-integrity-zome-pinned.mjs — the integrity zome's line layout
// is part of the deployed artifact, so an edit to it must be deliberate.
//
// ⛔ WHY THIS EXISTS, AND IT IS A DEFECT THAT ALREADY SHIPPED PAST A WRITTEN
// RULE. SPEC.md §5.1 has said, since protocol_version 4 and with a measured
// three-row table under it, that a COMMENT in the integrity zome changes the
// DNA hash: `wasm_error!` expands to a struct carrying `::core::line!()` and
// this zome uses it 23 times, so any line-shifting edit rewrites baked-in line
// constants, changes the wasm, and forks the network. It ends: "the integrity
// zome cannot be annotated for free, and this document is where its caveats
// have to live."
//
// On 2026-11-25 and 2026-11-27, rows 8.18(i) and 8.18(ii) added 53 lines of
// doc comment to that file. Both annotations were correct and useful. Both
// were forbidden by that section. **Nothing noticed for sixteen days**, and
// what noticed was a release being prepared:
//
//   shipped desktop 0.3.7, what the pilot runs
//     uhC0kb-i4w7LvWd-pzqG3Wmm76P0U4pFZ3yGXhWzp-aRCpinsVDdh
//   main with the 53 comments
//     uhC0kZkP24VGGGXes9yE1OHRT9MudXPmmXiG3jhV6DvapmmCBI1V9
//
// A release cut from that tree would have forked the network the pilot runs
// on, stranded the always-on node and hidden the published corpus from anyone
// who upgraded.
//
// ⛔ THE LESSON THAT GENERALISES, AND IT IS WHY A PARAGRAPH WAS NOT ENOUGH.
// The rule was written down, in the right file, with its own measurement, by
// someone who had already paid for it — and it was still broken twice, because
// **a rule that lives only in prose is enforced only by whoever happens to
// remember it.** The repository already knows this shape: "a constraint stated
// only in prose is a constraint nothing enforces" (key-mnemonic-check.mjs).
// This is that sentence applied to the one file where the cost is a fork.
//
// WHAT IT CHECKS, AND WHY THE SOURCE RATHER THAN THE WASM. The pin is the
// sha256 of `dna/integrity/src/lib.rs`, not of the compiled artifact. A
// compiled-wasm pin would be the more direct check and it is not available
// here: the compiler version and the build path both enter those bytes
// (SPEC §5.1, and the DNA-hash scar), so a wasm hash pinned on one machine
// reds on another for reasons that have nothing to do with the change. A
// source sha256 is identical everywhere, needs no toolchain, and catches the
// thing that actually went wrong — an edit landing with nobody thinking about
// the hash.
//
// ⛔ IT WILL RED ON LEGITIMATE CHANGES TOO, AND THAT IS THE DESIGN. Every edit
// to this file is a fork decision until proven otherwise, and the proof is
// cheap: rebuild, repack, and see whether the hash returns to the deployed
// value. If it does, the change is byte-identical wasm and therefore provably
// inert — a stronger guarantee than any test. If it moved, the fork is the
// finding. `DEPLOYED-HASH.json` carries the exact commands.
//
// Usage:
//   node scripts/check-integrity-zome-pinned.mjs
//   node scripts/check-integrity-zome-pinned.mjs --selftest
// ============================================================================

import { createHash } from 'node:crypto';
import { readFileSync, existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const PIN_PATH = 'dna/integrity/DEPLOYED-HASH.json';

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/**
 * Compare a zome source against its pin.
 *
 * Pure: takes the bytes and the pin object, returns problems. The selftest
 * drives this with fixtures, so the comparison is exercised without needing a
 * second copy of the real zome.
 */
export function checkPin(sourceBytes, pin) {
  const problems = [];
  if (!pin || typeof pin !== 'object') return ['pin file is not a JSON object'];
  for (const field of ['source_sha256', 'deployed_dna_hash', 'source_file']) {
    if (typeof pin[field] !== 'string' || pin[field].length === 0) {
      problems.push(`pin is missing ${field}`);
    }
  }
  if (problems.length) return problems;

  const actual = sha256(sourceBytes);
  if (actual !== pin.source_sha256) {
    problems.push(
      `${pin.source_file} has changed.\n`
      + `         pinned sha256: ${pin.source_sha256}\n`
      + `         actual sha256: ${actual}\n`
      + '       ⛔ THIS FILE\'S LINE LAYOUT IS PART OF THE DEPLOYED ARTIFACT.\n'
      + '       `wasm_error!` carries `::core::line!()` at '
      + `${pin.wasm_error_call_sites ?? 23} call sites, so ANY line-shifting edit — a\n`
      + '       COMMENT included — changes the compiled wasm and the DNA hash, and a\n'
      + '       changed DNA hash FORKS THE NETWORK. See SPEC.md §5.1.\n'
      + '       Rebuild and repack IN THE REPO ROOT, then compare:\n'
      + '         hc dna hash dna/epistemic-dna.dna\n'
      + `         deployed: ${pin.deployed_dna_hash}\n`
      + '       Hash UNCHANGED -> the edit is provably inert; update source_sha256.\n'
      + '       Hash MOVED     -> you are forking; that is a release decision.',
    );
  }
  // A line count in the pin is redundant with the sha256 and is kept because
  // it makes the common failure legible at a glance: a comment block added or
  // removed shows up as a line delta rather than as two opaque digests.
  if (typeof pin.source_lines === 'number') {
    const lines = Buffer.from(sourceBytes).toString('utf8').split('\n').length - 1;
    if (lines !== pin.source_lines && actual !== pin.source_sha256) {
      problems.push(`line count moved: pinned ${pin.source_lines}, actual ${lines} `
        + `(${lines > pin.source_lines ? '+' : ''}${lines - pin.source_lines})`);
    }
  }
  return problems;
}

function selftest() {
  const t = [];
  const check = (name, ok) => t.push({ name, ok });
  const src = Buffer.from('fn a() {}\nfn b() {}\n');
  const pin = {
    source_file: 'x/lib.rs',
    source_sha256: sha256(src),
    source_lines: 2,
    wasm_error_call_sites: 23,
    deployed_dna_hash: 'uhC0kDEPLOYED',
  };

  check('an unchanged source passes', checkPin(src, pin).length === 0);

  // ⛔ The case that actually happened: a COMMENT added, nothing else.
  const commented = Buffer.from('fn a() {}\n// an explanatory comment\nfn b() {}\n');
  const r = checkPin(commented, pin);
  check('⛔ a COMMENT-ONLY edit reds the gate — the defect this exists for',
    r.length > 0 && /has changed/.test(r[0]));
  check('⛔ and the message names the fork risk rather than just the digest',
    r.some((p) => /FORKS THE NETWORK/.test(p)));
  check('⛔ and tells the reader how to tell inert from forking',
    r.some((p) => /provably inert/.test(p) && /forking/.test(p)));
  check('and the line delta is reported, so the cause is legible',
    r.some((p) => /line count moved: pinned 2, actual 3 \(\+1\)/.test(p)));

  // Whitespace only — still a line shift, so still a fork risk.
  check('⛔ a blank line added reds it too (a line shift is a line shift)',
    checkPin(Buffer.from('fn a() {}\n\nfn b() {}\n'), pin).length > 0);

  // A pin that has been updated alongside the edit passes, which is the
  // intended workflow rather than a loophole: updating it is the acknowledgement.
  check('an edit WITH its pin updated passes',
    checkPin(commented, { ...pin, source_sha256: sha256(commented), source_lines: 3 }).length === 0);

  // Malformed pins must be reported, never silently skipped — a gate that
  // passes on a broken pin is the vacuous green this repository keeps catching.
  check('⛔ a pin missing source_sha256 is reported, not skipped',
    checkPin(src, { source_file: 'x', deployed_dna_hash: 'y' }).length > 0);
  check('⛔ a non-object pin is reported', checkPin(src, null).length > 0);
  check('⛔ a pin with an empty sha256 is reported',
    checkPin(src, { ...pin, source_sha256: '' }).length > 0);

  // And the real file must actually be pinned, since every probe above would
  // pass just as well against a pin file that described nothing.
  let realOk = false;
  try {
    const pinReal = JSON.parse(readFileSync(PIN_PATH, 'utf8'));
    realOk = existsSync(pinReal.source_file)
      && sha256(readFileSync(pinReal.source_file)) === pinReal.source_sha256
      && /^uhC0k/.test(pinReal.deployed_dna_hash);
  } catch { realOk = false; }
  check('the REAL zome is pinned and matches, and the deployed hash looks like one',
    realOk);

  // The pin's own claim about call sites must match the file, or the error
  // message above quotes a number that is no longer true.
  let sitesOk = false;
  try {
    const pinReal = JSON.parse(readFileSync(PIN_PATH, 'utf8'));
    const n = (readFileSync(pinReal.source_file, 'utf8').match(/wasm_error!/g) ?? []).length;
    sitesOk = n === pinReal.wasm_error_call_sites;
  } catch { sitesOk = false; }
  check('the pinned wasm_error! count matches the file (SPEC §5.1 says 23)', sitesOk);

  const bad = t.filter((x) => !x.ok);
  for (const x of t) console.log(`  ${x.ok ? 'ok  ' : 'FAIL'} ${x.name}`);
  console.log(bad.length
    ? `\nSELFTEST FAILED — ${bad.length} of ${t.length}`
    : `\nSELFTEST OK — ${t.length} probes; a comment-only edit reds it, a blank line `
      + 'reds it, an updated pin passes, and a malformed pin is reported rather than skipped.');
  return bad.length ? 1 : 0;
}

if (process.argv.includes('--selftest')) process.exit(selftest());

if (!existsSync(PIN_PATH)) {
  console.error(`REFUSED: no pin at ${PIN_PATH}.`);
  process.exit(2);
}
let pin;
try { pin = JSON.parse(readFileSync(PIN_PATH, 'utf8')); } catch (e) {
  console.error(`REFUSED: ${PIN_PATH} is not readable JSON — ${e.message}`);
  process.exit(2);
}
if (!existsSync(pin.source_file)) {
  console.error(`REFUSED: pinned source ${pin.source_file} does not exist.`);
  process.exit(2);
}
const problems = checkPin(readFileSync(pin.source_file), pin);
for (const p of problems) console.error(`  FAIL ${p}`);
console.log(problems.length
  ? `\nREFUSED — the integrity zome is not what ${PIN_PATH} pins.`
  : `\nOK — ${pin.source_file} is byte-identical to its pin, so the compiled wasm and `
    + `the DNA hash are unchanged.\n     deployed: ${pin.deployed_dna_hash}`);
process.exit(problems.length ? 1 : 0);
