#!/usr/bin/env node
// ============================================================================
// scripts/check-self-licensing.mjs — docs/open-work.md row 8.87's `[M]`, built
// 2026-12-02. A TRIPWIRE: it mechanises the DETECTION and never the VERDICT.
//
// THE DEFECT IT LOOKS FOR. Two changes that bear on each other's evidence,
// committed together, are each untested. The worked case is this repository's:
// one commit relabelled `Test 2` in `scripts/the-object-model.mjs` AND asserted
// that clause 1's coverage is zero by theorem. The source's clause-to-test map
// makes Test 2 the only test covering clauses 1 and 2, so the relabel removed
// the evidence that would have tested the claim — and the pair landed together,
// each looking sound in the other's light.
//
// WHY IT IS A TRIPWIRE AND NOT A GATE, which is the whole design and is NOT the
// vacuous green this repository refuses. Row 8.88 found that every rule which
// resists mechanisation resists it at the same place: ADJACENCY IS MECHANISABLE,
// DIRECTION IS NOT. This script can see that one commit touched both a test's
// identity and a coverage claim. It cannot see which way the evidence moved —
// and that distinction decides everything:
//
//   4914c06  rename REMOVED clause 1's cover, then claimed it unreachable  DEFECT
//   a870a4a  rename RESTORED that cover, then withdrew the claim           CORRECTING
//   a959a48  added Test 4 and claimed "tests 0->1, RESULTS 0->0"           CALIBRATED
//
// One defect in three flags, and BOTH false positives have the identical shape.
// So the script prints "read these" and decides nothing. Three commits to read
// to surface a defect invisible in the diff is a cheap trade; a script that
// guessed the direction would be wrong two times in three.
//
// HOW IT STAYS FALSIFIABLE DESPITE DECIDING NOTHING — because "exits 0 always"
// is exactly what a vacuous check looks like. The DETECTOR is tested rather than
// the verdict: `--selftest` asserts it FIRES on a commit known to have the shape
// and stays SILENT on one known not to. A tripwire whose detection cannot be
// shown to fire is worthless in the ordinary way; this one's can.
//
// WHY IT IS HAND-RUN. It needs real history to read commit diffs, and a CI
// checkout is shallow by default — every commit would look like the first and
// the script would report nothing while appearing to pass. A shallow clone exits
// 2 / CANNOT VERIFY, never 0, which is the convention
// `check-decision-consequence.mjs` established for the same reason.
//
//   node scripts/check-self-licensing.mjs            scan main..HEAD
//   node scripts/check-self-licensing.mjs <range>    scan an explicit range
//   node scripts/check-self-licensing.mjs --selftest prove the detector fires
// ---------------------------------------------------------------------------

import { execSync } from 'node:child_process';

const sh = (cmd) => execSync(cmd, { encoding: 'utf8', maxBuffer: 1 << 28 });

if (sh('git rev-parse --is-shallow-repository').trim() === 'true') {
  console.error('CANNOT VERIFY: this is a shallow clone, so commit diffs cannot be read.');
  console.error('Every commit would look like the first and this script would report nothing');
  console.error('while appearing to pass. Run it on a full clone.');
  process.exit(2);
}

// WHAT COUNTS AS AN IDENTITY CHANGE AND WHAT COUNTS AS A CLAIM. Deliberately
// narrow: the registry of named tests, and the lines that assert what bears on
// what. A wider pattern would flag most commits and become the unread output
// row 1.21 warns about — the failure row 8.3 names when a gate cries wolf.
const IDENTITY = /^[-+].*(name: '(?:Test|test) |'Test [^']*':)/;
const CLAIM = /^[-+].*(bears:\s*\[|LIVE\b|IRREDUCIBLE\b|CARRIES_THE_NOT_EXISTS|bear on clause|coverage)/;

function scan(range) {
  const shas = sh(`git log --format=%h --no-merges ${range}`).trim().split('\n').filter(Boolean);
  const flagged = [];
  for (const sha of shas) {
    let d = '';
    try { d = sh(`git show --format= --unified=0 ${sha}`); } catch { continue; }
    const lines = d.split('\n');
    const ident = lines.filter((l) => IDENTITY.test(l)).length;
    const claim = lines.filter((l) => CLAIM.test(l)).length;
    if (ident > 0 && claim > 0) {
      flagged.push({ sha, ident, claim, subject: sh(`git log -1 --format=%s ${sha}`).trim() });
    }
  }
  return { considered: shas.length, flagged };
}

if (process.argv.includes('--selftest')) {
  // THE DETECTOR IS WHAT GETS TESTED, since the verdict is deliberately absent.
  // Both fixtures are real commits in this repository's history, named so a
  // reader can check them rather than trust this output.
  let ok = true;
  const say = (pass, msg) => { ok = ok && pass; console.log(`  ${pass ? 'ok  ' : 'FAIL'}  ${msg}`); };

  const FIRES_ON = '4914c06';   // renamed Test 2 and changed a coverage claim
  const SILENT_ON = '599da19';  // filed a row; touches no test identity

  for (const [sha, shouldFire] of [[FIRES_ON, true], [SILENT_ON, false]]) {
    let present = true;
    try { sh(`git cat-file -e ${sha}^{commit}`); } catch { present = false; }
    if (!present) {
      say(false, `fixture ${sha} is not in this history — the selftest cannot run, which is a`
        + ' CANNOT VERIFY and not a pass');
      continue;
    }
    const { flagged } = scan(`${sha}~1..${sha}`);
    const fired = flagged.length > 0;
    say(fired === shouldFire,
      `${sha} ${shouldFire ? 'HAS' : 'lacks'} the shape and the detector ${fired ? 'fired' : 'stayed silent'}`
      + `${fired === shouldFire ? '' : ' — WRONG'}`);
  }

  console.log('');
  console.log(ok
    ? 'SELFTEST OK — the detector fires on a commit with the shape and not on one without.\n'
      + '  It still decides nothing: direction is the reader\'s, by design (row 8.88).'
    : 'SELFTEST FAILED — the detector does not discriminate, so its silence means nothing.');
  process.exit(ok ? 0 : 1);
}

const range = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'origin/main..HEAD';
const { considered, flagged } = scan(range);

console.log(`SELF-LICENSING TRIPWIRE over ${range} — ${considered} commit(s) considered.`);
console.log('');
if (flagged.length === 0) {
  console.log('  No commit touches both a test identity and a coverage claim.');
  console.log('');
  console.log('  THAT IS NOT A CLEAN BILL. The shape this looks for is one way two changes can');
  console.log('  license each other, and the narrow pattern was chosen so it would not cry');
  console.log('  wolf — so silence means this shape is absent, not that no pair is');
  console.log('  self-licensing. Direction, and every other shape, remain the reader\'s.');
} else {
  console.log(`  ${flagged.length} commit(s) touch BOTH a test identity and a coverage claim.`);
  console.log('  READ THEM. For each, ask what would have falsified the claim, and whether the');
  console.log('  identity change in the same commit touched that.');
  console.log('');
  for (const f of flagged) {
    console.log(`    ${f.sha}  ${f.ident} identity + ${f.claim} claim line(s)`);
    console.log(`              ${f.subject.slice(0, 72)}`);
  }
  console.log('');
  console.log('  THE SCRIPT DOES NOT SAY WHICH ARE DEFECTS AND WILL NOT. Measured on this');
  console.log('  repository\'s own history, one flag in three was a real self-licensing pair and');
  console.log('  the two false positives had the IDENTICAL shape — one restored the evidence it');
  console.log('  was flagged for touching, the other was calibrated to exactly what it changed.');
  console.log('  Adjacency is mechanisable; direction is not (row 8.88).');
}
process.exit(0);
