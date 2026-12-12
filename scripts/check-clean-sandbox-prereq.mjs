#!/usr/bin/env node
// ============================================================================
// scripts/check-clean-sandbox-prereq.mjs — open-work 1.49.
//
// A DECLARED PREREQ IS A PROMISE ABOUT THE CONDITIONS A RESULT IS VALID UNDER,
// AND 28 HARNESSES MAKE THIS ONE. Measured 2026-12-12: `trust-lenses.mjs`
// states *a CLEAN sandbox* in its own header, nothing checked it, and a second
// run against an already-used sandbox printed a FAIL in a section unrelated to
// anything that had changed. The reverse is equally available and worse —
// residue can satisfy a check the change under test would otherwise have
// broken, which is a green nobody can read.
//
// This is `check-defect-items.mjs`'s rule one layer down: that gate refuses a
// heading that declares a count of defects while tracking none of them; this
// one reports a harness that declares a clean sandbox while checking nothing.
//
// ⛔ A REPORT, NOT A GATE, AND THE REASON IS THE SCOPE. 74 harnesses connect
// their own `AdminWebsocket` and there is no shared setup to put the assertion
// in, so adoption is per-file. A gate would red 27 files at once and the only
// way to green it would be a 27-file commit nobody could review — which is how
// a gate becomes something people route around. So this prints a NUMBER THAT
// SHOULD GO DOWN, the way `injection-coverage.mjs` prints a ceiling that
// should rise, and says so rather than pretending to enforce.
//
// ⛔ WHAT IT CANNOT SEE: a harness that checks cleanliness its own way without
// importing the shared assertion. Those are counted as unadopted and would be
// a false positive; none exist today (measured: 0 harnesses reference
// `listApps` outside the ones that install an app), and if one appears the
// honest fix is to adopt the shared assertion rather than to widen this.
// ============================================================================
import { readFileSync, readdirSync } from 'node:fs';

const DIR = new URL('../scripts/live-verify/', import.meta.url).pathname;
// ⛔ THE DECLARATION FORM, NOT THE PHRASE. A loose grep for "clean sandbox"
// across this directory returns 53 files, and that number is WRONG for this
// purpose — it counts PROSE mentions ("both were re-run against a clean
// sandbox", "this measurement was taken on a clean sandbox") alongside actual
// prereq declarations. Only a `Prereqs:` line is a promise about the
// conditions a run is valid under. Measured both ways before choosing: 53
// loose, 28 declared. 8.121's rule — measure the width before choosing it.
const DECLARES = /Prereqs?:[^\n]*CLEAN sandbox/i;

const files = readdirSync(DIR).filter((f) => f.endsWith('.mjs'));
const declaring = [];
const adopted = [];
for (const f of files) {
  const src = readFileSync(DIR + f, 'utf8');
  if (!DECLARES.test(src)) continue;
  declaring.push(f);
  if (/assertCleanSandbox\s*\(/.test(src)) adopted.push(f);
}

const pct = declaring.length ? Math.round((adopted.length / declaring.length) * 100) : 0;
console.log('clean-sandbox prereq — declared versus checked\n');
console.log(`${declaring.length} harness(es) declare a CLEAN sandbox as their prereq.`);
console.log(`${adopted.length} of those check it (${pct}%), via assertCleanSandbox from clean-sandbox.mjs.\n`);
if (adopted.length) {
  console.log('CHECKED:');
  for (const f of adopted) console.log(`  ${f}`);
}
const unadopted = declaring.filter((f) => !adopted.includes(f));
if (unadopted.length) {
  console.log(`\nDECLARED BUT UNCHECKED — ${unadopted.length}:`);
  for (const f of unadopted) console.log(`  ${f}`);
  console.log('\n  Each of these states a condition its results depend on and verifies');
  console.log('  nothing. Adopting it is two lines: import the assertion, call it after');
  console.log('  the AdminWebsocket connect with the app set the harness expects.');
}
console.log('\n⛔ A REPORT, NOT A GATE — always exits 0. The number above should go DOWN.');
console.log('   A gate here would red the files listed above at once, and the only way');
console.log('   to green it would be a commit nobody could review.');
process.exit(0);
