#!/usr/bin/env node
// ============================================================================
// scripts/check-dna-hash.mjs — does this tree still join the network it says
// it joins?
//
// WHY THIS EXISTS, AND IT IS A MEASURED FAILURE RATHER THAN A PRECAUTION.
// On 2026-12-02 the DNA built from `main` was found NOT to be the DNA the
// desktop app ships or the live pilot runs. The cause was two pull requests
// that added 53 lines to `dna/integrity/src/lib.rs`, **all of them comments**,
// inserted mid-file (#572, #612). Line numbers are embedded in the compiled
// wasm, so the bytes moved, so the DNA hash moved, so the network forked. No
// behaviour changed anywhere — which is exactly why nothing caught it.
//
// EVERY EXISTING JOB TESTS BEHAVIOUR. `zomes` builds and unit-tests, `conductor`
// and `network` drive real DHTs, `ui` drives a browser — and all of them pass
// on both sides of a fork, because a fork changes WHO you can talk to and not
// WHAT the code does. The gap was never a missing assertion inside a harness;
// it was that no artefact in the tree recorded which network the tree is for.
//
// AND THE FIRST VERSION OF THIS GATE OVER-REACHED, corrected the same day by CI
// going red on it. It asserted ONE wasm hash, as though the binary were a
// function of the source. It is not: 28 absolute dependency paths are embedded in
// it, so `/home/vqd/.cargo/...` against a runner's `/home/runner/.cargo/...`
// moves the bytes by 73. Pinning the compiler (rust-toolchain.toml) closed a
// 24,740-byte gap to those 73, and the remainder is the paths.
//
// SO THE HASH IS RECORDED PER BUILD ENVIRONMENT, keyed by
// `<rustc>|<platform>|<home>`, and the gate compares against the entry for the
// environment it is running in. That keeps what the gate exists for: a source
// change breaks EVERY entry, because it changes the bytes everywhere. What it
// stops doing is calling a machine difference a fork.
//
// AN UNKNOWN ENVIRONMENT IS A FAILURE, NOT A SKIP. A new builder has to record
// itself, which is a one-line addition and the moment to notice that a third
// machine is producing artefacts nobody has a hash for.
//
// WHAT IT CHECKS, and why these three and not the DNA hash itself: the DNA hash
// is a function of the integrity wasm plus `dna.yaml`'s modifiers (network seed
// and properties, `protocol_version` included). Those two inputs are available
// in the `zomes` workflow, which already builds the wasm — the DNA hash is not,
// because computing it needs `hc`, and that workflow deliberately installs no
// conductor tooling (see its own header: *"Nothing here runs `hc dna pack`"*).
// So this gate pins the INPUTS and carries the DNA hash as a recorded figure
// rather than a computed one. `dna/dna-baseline.json` says which.
//
// IT IS NOT A PROHIBITION. Forking the DNA is legitimate and this project has
// done it deliberately many times. The defect was that a fork could happen
// SILENTLY. So the gate is satisfied by an UPDATED BASELINE — the author states
// the new hashes and why they moved — and never by a flag that waves it past.
// A fork you wrote down is a decision; a fork nobody noticed is this bug.
//
// ---------------------------------------------------------------------------
// NEGATIVE EVIDENCE — watched failing, 2026-12-02, before it was wired up.
//
//   `--selftest` mutates each input in a scratch copy and asserts the
//   comparison reports a mismatch, then asserts the unmutated set reports a
//   match. Watched: 3 mismatches detected (wasm bytes, wasm hash, dna.yaml),
//   and the clean case passing. Run it after changing anything here.
//
//   AND THE REAL DEFECT IS REPLAYABLE, which is better evidence than a
//   synthetic mutation: check out `78547be`, build the integrity zome, and this
//   gate goes red against the current baseline with the November hashes in the
//   `forked_from` block — the two states this bug moved between.
// ---------------------------------------------------------------------------
// Run: node scripts/check-dna-hash.mjs           (needs the wasm built)
//      node scripts/check-dna-hash.mjs --selftest
// ============================================================================
import { readFileSync, existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const BASELINE = join(ROOT, 'dna/dna-baseline.json');
const WASM = join(ROOT, 'dna/integrity/target/wasm32-unknown-unknown/release/epistemic_integrity.wasm');
const DNA_YAML = join(ROOT, 'dna/dna.yaml');

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** `<rustc>|<platform>|<home>` — the three things measured to move the binary.
 *  rustc is read from the pin file rather than by running the compiler, so this
 *  gate needs no toolchain of its own and says which pin it believed. */
function fingerprint() {
  const pin = readFileSync(join(ROOT, 'rust-toolchain.toml'), 'utf8');
  const channel = /channel\s*=\s*"([^"]+)"/.exec(pin)?.[1] ?? 'unpinned';
  const platform = `${process.platform}-${process.arch === 'x64' ? 'x64' : process.arch}`;
  return `${channel}|${platform}|${process.env.HOME ?? 'nohome'}`;
}

/** The whole comparison, pure so the selftest can drive it without a build. */
function compare(baseline, actual) {
  const rows = [
    ['integrity wasm sha256', baseline.integrity_wasm_sha256, actual.integrity_wasm_sha256],
    ['integrity wasm bytes', String(baseline.integrity_wasm_bytes), String(actual.integrity_wasm_bytes)],
    ['dna.yaml sha256', baseline.dna_yaml_sha256, actual.dna_yaml_sha256],
  ];
  return rows.map(([what, want, got]) => ({ what, want, got, ok: want === got }));
}

function report(rows) {
  for (const r of rows) {
    console.log(`  ${r.ok ? 'ok  ' : 'FAIL'}: ${r.what}`);
    if (!r.ok) {
      console.log(`        baseline says ${r.want}`);
      console.log(`        this tree is ${r.got}`);
    }
  }
  return rows.filter((r) => !r.ok).length;
}

function selftest() {
  console.log('=== selftest: can this gate report a mismatch at all? ===\n');
  const base = {
    integrity_wasm_sha256: 'a'.repeat(64),
    integrity_wasm_bytes: 1000,
    dna_yaml_sha256: 'b'.repeat(64),
  };
  let failures = 0;
  const check = (label, cond) => {
    console.log(`  ${cond ? 'ok  ' : 'FAIL'}: ${label}`);
    if (!cond) failures++;
  };

  // The clean case must pass, or every red below is meaningless.
  check('an identical tree reports zero mismatches',
    compare(base, { ...base }).filter((r) => !r.ok).length === 0);

  // Each input mutated ON ITS OWN, so a single broad comparison cannot be
  // mistaken for three working ones.
  check('a changed wasm hash is caught',
    compare(base, { ...base, integrity_wasm_sha256: 'c'.repeat(64) }).filter((r) => !r.ok).length === 1);
  check('a changed wasm SIZE is caught even if the hash field were stale',
    compare(base, { ...base, integrity_wasm_bytes: 999 }).filter((r) => !r.ok).length === 1);
  check('a changed dna.yaml is caught — the seed and protocol_version live there',
    compare(base, { ...base, dna_yaml_sha256: 'd'.repeat(64) }).filter((r) => !r.ok).length === 1);

  // And the baseline file itself must be well formed, because a typo in it
  // would turn this gate into noise rather than into a red.
  const b = JSON.parse(readFileSync(BASELINE, 'utf8'));
  const envs = Object.entries(b.builds ?? {});
  check('the baseline carries a dna_yaml_sha256 and at least one build environment',
    typeof b.dna_yaml_sha256 === 'string' && b.dna_yaml_sha256.length === 64 && envs.length >= 1);
  check('every recorded environment has a 64-char wasm hash and an integer byte count',
    envs.every(([, e]) => typeof e.integrity_wasm_sha256 === 'string'
      && e.integrity_wasm_sha256.length === 64 && Number.isInteger(e.integrity_wasm_bytes)));
  check('exactly one environment claims a dna_hash — the builder, since only it ships',
    envs.filter(([, e]) => typeof e.dna_hash === 'string' && e.dna_hash.length > 0).length === 1);
  check('and it records what it forked FROM, so the November network stays addressable',
    !!b.forked_from?.dna_hash && !!b.forked_from?.reason);
  check('THIS environment is one the baseline knows about',
    Object.prototype.hasOwnProperty.call(b.builds ?? {}, fingerprint()));

  console.log(`\n${failures === 0 ? 'SELFTEST OK — the gate can fail, and on each input separately.' : `${failures} RED`}`);
  return failures;
}

if (process.argv.includes('--selftest')) process.exit(selftest());

const file = JSON.parse(readFileSync(BASELINE, 'utf8'));
const fp = fingerprint();
const entry = file.builds?.[fp];
if (!entry) {
  console.log('UNKNOWN BUILD ENVIRONMENT — this gate has no hash recorded for it.');
  console.log(`  fingerprint: ${fp}`);
  console.log(`  recorded:    ${Object.keys(file.builds ?? {}).join('\n               ')}`);
  console.log('');
  console.log('  Not a skip, deliberately: a third machine producing artefacts that nobody');
  console.log('  has a hash for is exactly what this gate is for. Build, then add an entry');
  console.log('  under `builds` in dna/dna-baseline.json with your wasm sha256 and bytes.');
  console.log('  Leave `dna_hash` null unless you can compute it with `hc`.');
  process.exit(1);
}
const baseline = { ...entry, dna_yaml_sha256: file.dna_yaml_sha256 };

if (!existsSync(WASM)) {
  // DELIBERATELY A FAILURE AND NOT A SKIP. A gate that passes when it could not
  // measure anything is the vacuous green this repository refuses — and this one
  // would be green on every tree that never built, which is most of them.
  console.log('CANNOT MEASURE — the integrity wasm is not built, so this gate checked nothing.');
  console.log(`  expected at: ${WASM}`);
  console.log('  build it:    ( cd dna/integrity && cargo build --release --target wasm32-unknown-unknown )');
  console.log('  or run the whole thing: scripts/pack-webhapp.sh');
  process.exit(1);
}

const wasm = readFileSync(WASM);
const actual = {
  integrity_wasm_sha256: sha256(wasm),
  integrity_wasm_bytes: wasm.length,
  dna_yaml_sha256: sha256(readFileSync(DNA_YAML)),
};

console.log('=== which network does this tree join? ===\n');
console.log(`  build environment ${fp}`);
console.log(`  baseline recorded ${baseline.recorded_at} from ${baseline.recorded_from_commit}`);
console.log(`  baseline DNA hash ${baseline.dna_hash ?? 'not computed in this environment (no hc here)'}`);
console.log(`  ${baseline.note}\n`);
const failed = report(compare(baseline, actual));

if (failed === 0) {
  console.log(`\nNO FORK — the wasm this environment builds is the one the baseline names.`);
  console.log(baseline.dna_hash
    ? `Peers on ${baseline.dna_hash} are reachable from a build made here.`
    : 'This environment ships nothing, so no DNA hash is claimed for it — what it proves\nis that the SOURCE has not moved, which is what the November fork needed.');
  process.exit(0);
}

console.log(`\nTHE DNA HAS FORKED. ${failed} of 3 inputs moved.`);
console.log('');
console.log('This is not necessarily wrong — forking is a real and sometimes');
console.log('intended act. What is wrong is doing it without saying so, which is');
console.log('what happened in November 2026 for FIFTY-THREE LINES OF COMMENTS:');
console.log('line numbers are embedded in the compiled wasm, so a mid-file');
console.log('comment moves the bytes and the hash with them.');
console.log('');
console.log('CHECK THE COMPILER FIRST. The wasm is a function of the source AND the');
console.log('toolchain, measured: rustc 1.98.0 gives 2,897,130 bytes and 1.100.1 gives');
console.log('2,872,390 from identical source. `rust-toolchain.toml` pins it for exactly');
console.log('this reason, so a mismatch here usually means the pin was raised or bypassed');
console.log(`rather than that the code changed. The baseline was built with:`);
console.log(`  ${baseline.toolchain}`);
console.log('');
console.log('If the fork is intended:');
console.log('  1. hc dna hash dna/epistemic-dna.dna');
console.log('  2. sha256sum dna/integrity/target/wasm32-unknown-unknown/release/epistemic_integrity.wasm dna/dna.yaml');
console.log('  3. write all of it into dna/dna-baseline.json, moving the old values');
console.log('     into forked_from with a REASON — then everyone who installs an');
console.log('     older build can still find out which network they are on.');
console.log('');
console.log('If it is NOT intended, you have just learned it before your users did.');
process.exit(1);
