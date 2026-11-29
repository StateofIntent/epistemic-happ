#!/usr/bin/env node
// ============================================================================
// scripts/check-row-status.mjs — A ROW THAT IS DONE IN ITS BODY AND OPEN IN ITS
// STATUS COLUMN IS WORSE THAN AN UNDOCUMENTED ONE.
//
// WHY THIS EXISTS. `docs/open-work.md` opens by saying that every line carries
// what it is blocked on, and that this is "the only property that makes rot
// detectable: a line whose blocker has gone is a line to act on". That
// property depends on the LAST column being true. On 2026-10-27 seven rows in
// §1 — 1.9 through 1.15 — carried a struck-through body saying CLOSED while
// their final column still read `nothing`, which is the spelling for "open and
// unblocked". Scanning the column the file tells you to scan therefore
// produced a list of finished work, and it misled a reader into offering that
// work as available. Twice.
//
// WHAT IT CHECKS, and deliberately nothing else: if a row's body is struck
// through (`~~`) or declares itself CLOSED / DONE / BUILT / SENT / WRITTEN /
// TAKEN near its start, then its owner or status column must say so too. The
// file already has two accepted spellings for that — `done` in the status
// column, or a `**DONE**`-style marker in the owner column — and both pass.
//
// WHAT IT DOES NOT CHECK. Whether a row is ACTUALLY finished: that is a human
// judgement and no script can make it. This catches only the disagreement
// between a row's two halves, which is a mechanical fact and the exact shape
// that bit here.
// ============================================================================

import fs from 'node:fs';
// Strike-through is this file's convention for an obsolete half, and the
// NOT_BUILT test below must honour it: row 8.52's status reads
// "~~[M], SMALL AND NOT BUILT HERE~~ **BUILT 2026-11-30**", which the first
// version of that test read as a live claim of unbuiltness and flagged. Shared
// rather than copied — a third marker parser is how 8.3 happened.
import { stripStruck } from './open-decision.mjs';

const FILE = 'docs/open-work.md';
const ROW = /^\| (\d+\.\d+) \| (.*)\|\s*$/;
const CLOSED_IN_BODY = /\*\*(CLOSED|DONE|BUILT|SENT|WRITTEN|TAKEN)\b/;
const CLOSED_IN_STATUS = /\bdone\b|DONE|SENT|BUILT|WRITTEN|TAKEN|CLOSED/;

// A SECOND DISAGREEMENT, ADDED 2026-11-30, AND IT COST A WRONG ANSWER TO FIND.
// The check above only sees a row whose BODY declares closure. Row 7.39's body
// declares nothing of the kind: its evidence of closure is that the script it
// asked for EXISTS. `scripts/check-outbound-claims.mjs` was built 2026-11-22
// and its header names row 7.39, while 7.39's status column still read
// "nothing — it is `[M]` and unblocked" eight days later. Asked what work was
// unblocked, I read the column this file tells a reader to read and offered a
// built thing as available.
//
// So: if a row names a script under scripts/ that EXISTS, and its status says
// the build has not happened, the two halves disagree. Narrow on purpose —
// NOT_BUILT is the vocabulary the file actually uses for "the [M] is open", and
// a row merely citing a script as evidence for something else says none of it.
const SCRIPT_REF = /\bscripts\/([a-z0-9-]+\.mjs)\b/g;
const NOT_BUILT = /NOT BUILT|not built|unbuilt|is `?\[M\]`? and unblocked|`?\[M\]`?, SMALL AND NOT BUILT/;

const lines = fs.readFileSync(FILE, 'utf-8').split('\n');
const bad = [];
const stale = [];
let rows = 0;

for (const line of lines) {
  const m = ROW.exec(line);
  if (!m) continue;
  const [, id, rest] = m;
  const parts = rest.split(' | ');
  if (parts.length < 3) continue;
  rows += 1;

  const body = parts.slice(0, -2).join(' | ');
  const owner = parts[parts.length - 2].trim();
  const status = parts[parts.length - 1].trim();

  const closed = body.trimStart().startsWith('~~') || CLOSED_IN_BODY.test(body.slice(0, 400));
  const declared = CLOSED_IN_STATUS.test(status) || CLOSED_IN_STATUS.test(owner);

  if (closed && !declared) bad.push({ id, owner, status });

  // The second disagreement: the row says a script is unbuilt and it is there.
  const liveStatus = stripStruck(status);
  const liveOwner = stripStruck(owner);
  if (NOT_BUILT.test(liveStatus) || NOT_BUILT.test(liveOwner)) {
    const named = [...`${body} ${owner} ${status}`.matchAll(SCRIPT_REF)].map((x) => x[1]);
    const present = [...new Set(named)].filter((f) => fs.existsSync(`scripts/${f}`));
    if (present.length) stale.push({ id, status, present });
  }
}

if (stale.length > 0) {
  console.error(
    `\n${FILE}: ${stale.length} row(s) say a script is not built while that script exists.\n`
  );
  for (const r of stale) {
    console.error(`  ${r.id} — scripts/${r.present.join(', scripts/')} exist(s)`);
    console.error(`     status: ${r.status.slice(0, 150)}`);
  }
  console.error(
    '\nA row whose [M] is "build this script" is closed by the script existing, and\n'
    + 'nothing watched that. Row 7.39 sat eight days saying "[M] and unblocked" with\n'
    + 'check-outbound-claims.mjs already in the tree and citing 7.39 in its header —\n'
    + 'long enough for a reader to offer built work as available, which is what\n'
    + 'happened. Either record the build in the status column, or say why the file\n'
    + 'present is not the thing the row asked for.\n'
  );
  process.exit(1);
}

if (bad.length > 0) {
  console.error(
    `\n${FILE}: ${bad.length} row(s) read as CLOSED in the body while the status column still reads open.\n`
  );
  for (const b of bad) {
    console.error(`  ${b.id.padEnd(5)} owner=${JSON.stringify(b.owner)}  status=${JSON.stringify(b.status)}`);
  }
  console.error(
    `\nA row whose blocker has gone is "a line to act on" — so a finished row that still
says \`nothing\` advertises work that does not exist. Put \`done\` (optionally dated,
e.g. \`**done 2026-10-27**\`) in the last column, or a \`**DONE**\` marker in the owner
column, whichever matches the row's neighbours.\n`
  );
  process.exit(1);
}

// BOTH DISAGREEMENTS ARE NAMED ON THE WAY OUT, not just the one that found
// nothing. A check whose passing output does not say it ran is indistinguishable
// from one that was never wired up — the same reason §7b.1 insists a read
// declares the mode it ran in.
const scriptRefs = new Set();
for (const line of lines) {
  const m = ROW.exec(line);
  if (m) for (const x of m[2].matchAll(SCRIPT_REF)) scriptRefs.add(x[1]);
}
console.log(`${FILE}: ${rows} rows, every closed row declares it in its status or owner column.`);
console.log(`  and no row claims a script is unbuilt while it exists (${scriptRefs.size} scripts named across the file).`);
