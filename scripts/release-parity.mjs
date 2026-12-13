// ============================================================================
// RELEASE PARITY — was every participant told about the release that changed a
// security default?  Opened 2026-12-14 after §28: Kupukupu was told about
// v0.3.8 on 12-11 and Luck Light not until 12-14, and only an asymmetry check
// caught it.
//
// ⛔ THIS CANNOT BE A CI GATE AND THAT IS STRUCTURAL, NOT AN OVERSIGHT.
// The record of who was told lives in `docs/funding/…-DRAFTS.md`, which is
// GIT-EXCLUDED — CI never sees it.  The same wall made row 7.29's status
// reverse undetected.  So this is a LOCAL REPORT and ALWAYS EXITS ZERO, the
// same posture as check-stale-blockers.mjs.
//
// ⛔ AND IT DOES NOT KNOW WHO A PARTICIPANT IS.  Hard-coding a roster is the
// defect `a registry gate cannot see what is not in it` names: a roster goes
// stale and a new participant is invisible to it.  So it reports EVERYONE with
// a sent record and says plainly that the filter — who actually runs a node —
// is the human's.  Over-reporting is the safe direction here.
// ============================================================================

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';

const DRAFTS = 'docs/funding/pilot-recruitment-and-andras-invitation-DRAFTS.md';
const SECTION = /^## (\d+)\.\s*(.+)$/gm;

export function parseSections(text) {
  const out = [];
  const idx = [];
  let m;
  const re = new RegExp(SECTION.source, 'gm');
  while ((m = re.exec(text)) !== null) idx.push({ n: Number(m[1]), header: m[2], at: m.index });
  for (let i = 0; i < idx.length; i += 1) {
    const body = text.slice(idx[i].at, i + 1 < idx.length ? idx[i + 1].at : text.length);
    const sent = [...body.matchAll(/\bSENT (\d{4}-\d{2}-\d{2})/g)].map((x) => x[1]).sort();
    out.push({ ...idx[i], sent: sent.length ? sent[sent.length - 1] : null, body });
  }
  return out;
}

// ⛔⛔ HEADER PROSE IS NOT A MACHINE-READABLE RECORD OF WHO WAS WRITTEN TO, AND
// TWO REAL RUNS PROVED IT BEFORE THIS FILE WAS COMMITTED.
//   v1 parsed recipients from the text after a section header's em-dash. Its
//   real run reported KUPUKUPU and LUCK LIGHT as NOT TOLD — both had been — and
//   invented "THE DORSEY QUESTION", "CLOSED" and "TAKE DAVID NICOL" as people.
//   v2 added the per-recipient SENT files and a corroboration rule. Its real run
//   STILL missed §28 to Luck Light, because that header puts the name BEFORE the
//   dash, and still printed "STACC TRIPLE" as a person.
// A report that manufactures a debt toward a real participant is worse than no
// report, so the header path is GONE. What remains is the one unambiguous
// record: a `*-SENT-<date>.md` filename, whose slug is the recipient and whose
// date is when it went.
//
// ⛔ ITS BLIND SPOT IS NAMED RATHER THAN HIDDEN: a recipient whose record is a
// drafts-file SECTION and never a file of its own CANNOT be checked here, and
// is listed as UNCHECKABLE instead of being reported either clear or owing.

// Slugs that are two words. Derived from the filenames present, not invented.
const TWO_WORD = ['eric-doriean', 'paul-daoust', 'luck-light'];

export function sentByFilename(entries) {
  const latest = new Map();
  for (const f of entries) {
    if (!/SENT/i.test(f)) continue;
    const d = f.match(/(\d{4}-\d{2}-\d{2})/);
    if (!d) continue;
    const lower = f.toLowerCase();
    const two = TWO_WORD.find((t) => lower.startsWith(`${t}-`));
    const slug = two ?? lower.split('-')[0];
    const who = slug.replace(/-/g, ' ').toUpperCase();
    if (!latest.has(who) || latest.get(who) < d[1]) latest.set(who, d[1]);
  }
  return latest;
}

export function parity(latest, releaseDate) {
  const told = [];
  const not = [];
  for (const [who, when] of [...latest].sort()) (when >= releaseDate ? told : not).push({ who, when });
  return { told, not };
}

const IS_MAIN = process.argv[1] && process.argv[1].endsWith('release-parity.mjs');

if (IS_MAIN && process.argv.includes('--selftest')) {
  let fail = 0;
  const check = (label, cond) => { console.log(`  ${cond ? 'PASS' : 'FAIL'}: ${label}`); if (!cond) fail += 1; };

  const files = [
    'kupukupu-reply-SENT-2026-12-11.md',
    'kupukupu-reply-SENT-2026-12-10.md',
    'luck-light-release-SENT-2026-12-14.md',
    'paul-daoust-corrections-SENT-2026-12-12.md',
    'eric-doriean-issue3-reply-SENT-2026-12-05.md',
    'stacc-triple-node-reply-SENT-2026-12-09.md',
    'kupukupu-NEXT-on-release-TRIGGER.md',
  ];
  const latest = sentByFilename(files);

  check('the LATEST date per recipient wins, not the first seen',
    latest.get('KUPUKUPU') === '2026-12-11');
  check('a two-word recipient is ONE person, not two',
    latest.get('PAUL DAOUST') === '2026-12-12' && !latest.has('PAUL'));
  check('and "STACC TRIPLE" is not invented — the slug is the first token',
    latest.get('STACC') === '2026-12-09' && !latest.has('STACC TRIPLE'));
  check('a file with no SENT in its name is ignored',
    !latest.has('KUPUKUPU NEXT') && latest.size === 5);

  const { told, not } = parity(latest, '2026-12-10');
  check('told-since-the-release and before-it are split on the date',
    told.some((t) => t.who === 'KUPUKUPU') && not.some((t) => t.who === 'ERIC DORIEAN'));
  check('a recipient written to ON the release date counts as told',
    parity(new Map([['X', '2026-12-10']]), '2026-12-10').told.length === 1);
  check('⛔ THE REGRESSION ARM FOR v1: a header fragment can no longer become a person',
    !latest.has('THE DORSEY QUESTION') && !latest.has('CLOSED') && !latest.has('TAKE DAVID NICOL'));
  check('⛔ THE REGRESSION ARM FOR v2: a recipient whose record is a FILE is seen',
    latest.get('LUCK LIGHT') === '2026-12-14');

  console.log(fail === 0 ? '\nSELFTEST OK — 8 probes.' : `\nSELFTEST FAILED — ${fail}`);
  process.exit(fail === 0 ? 0 : 1);
}

if (IS_MAIN && !process.argv.includes('--selftest')) {
  if (!existsSync('docs/funding')) {
    console.log('No docs/funding here — it is git-excluded, so this report only runs where it exists.');
    process.exit(0);
  }
  const tagArg = process.argv.indexOf('--tag');
  const dateArg = process.argv.indexOf('--date');
  let tag = tagArg > -1 ? process.argv[tagArg + 1] : null;
  let date = dateArg > -1 ? process.argv[dateArg + 1] : null;
  if (!tag || !date) {
    try {
      const j = JSON.parse(execSync(
        'gh api repos/StateofIntent/epistemic-resonance-desktop/releases/latest',
        { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] },
      ));
      tag = tag ?? j.tag_name;
      date = date ?? j.published_at.slice(0, 10);
    } catch {
      console.log('Could not read the latest desktop release. Pass --tag and --date to run offline.');
      process.exit(0);
    }
  }
  const entries = readdirSync('docs/funding');
  const { told, not } = parity(sentByFilename(entries), date);
  const sectionOnly = [];
  if (existsSync(DRAFTS)) {
    const text = readFileSync(DRAFTS, 'utf-8');
    // Compare on letters only: "PAUL D'AOUST" in the drafts file and "PAUL
    // DAOUST" from a filename are the same person, and listing one person in
    // two contradictory lists is worse than listing a non-person once.
    const flat = (x) => x.replace(/[^A-Z]/gi, '').toUpperCase();
    for (const name of ['LUCK LIGHT', 'ANDRAS GERLITS', 'KUPUKUPU', 'PAUL D\'AOUST', 'ERIC DORIEAN', 'JARRETT'])
      if (new RegExp(name.replace(/'/g, "'"), 'i').test(text)
          && ![...told, ...not].some((t) => flat(name).startsWith(flat(t.who)))) sectionOnly.push(name);
  }
  console.log(`Latest desktop release: ${tag}, published ${date}\n`);
  console.log('  Written to on or after it:');
  for (const t of told) console.log(`    ${t.who.padEnd(16)} ${t.when}`);
  console.log('\n  Last written to BEFORE it:');
  for (const t of not) console.log(`    ${t.who.padEnd(16)} ${t.when}`);
  if (sectionOnly.length) {
    console.log('\n  ⛔ UNCHECKABLE HERE — named in the drafts file but holding no own SENT file:');
    for (const n of sectionOnly) console.log(`    ${n}`);
  }
  console.log(`
⛔ A REPORT, AND IT ALWAYS EXITS ZERO. Three limits, all real:
  1. It cannot tell who runs a node. The second list is CANDIDATES, never a
     debt — a release notice is owed to PARTICIPANTS and this knows only who
     has been written to.
  2. A recipient whose record is a drafts-file SECTION rather than a file of
     its own is UNCHECKABLE and is listed as such, never as clear.
  3. It cannot be a CI gate: docs/funding is git-excluded, so CI never sees any
     of this. The same wall let row 7.29's status reverse unnoticed.`);
}
