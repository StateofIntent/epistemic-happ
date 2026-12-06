// ============================================================================
// scripts/lib/tree-files.mjs — the set of files a prose gate scans.
//
// WHY THIS IS SHARED RATHER THAN COPIED. `check-retired-sentences.mjs` asks
// "does a retired sentence appear anywhere it should not"; its feeder,
// `import-retired-sentences.mjs`, asks "is this corpus-marked retraction in
// the tree at all". Those are the same question about the same file set, and
// two copies of the list would drift: a root added to one gate and not the
// other produces a gate that reports a clean tree it never read.
//
// THE TWO EXCLUSIONS ARE THE RETIRED-SENTENCES GATE'S, kept here because they
// are properties of the tree and not of either caller:
//
//   1. `funding/` — SENT RECORDS. This tree's rule is that a sent record is
//      evidence and may never be edited; a correction goes to the recipient.
//      Flagging one would demand a forbidden change. (It is also gitignored,
//      so CI never sees it; the exclusion is for local runs.)
//   2. build output — `node_modules`, `target`, `dist`, `.git`.
//
// Callers exclude their OWN registry file, because a registry holds the
// strings by definition and scanning it reports every entry as a hit forever.
// ============================================================================

import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const ROOTS = ['docs', 'n4l', 'site', 'scripts', 'mobile-ui/src', 'dna/coordinator/src', 'dna/integrity/src'];
export const LOOSE = ['README.md', 'SPEC.md', 'SECURITY.md', 'READINESS.md', 'CONTRIBUTING.md', 'INSTALL.md'];
export const SKIP_DIRS = new Set(['node_modules', 'target', 'dist', '.git', 'funding']);
export const EXTS = ['.md', '.n4l', '.ts', '.rs', '.html', '.mjs', '.json', '.txt'];

export function walk(dir, acc) {
  let entries;
  try { entries = readdirSync(dir); } catch { return acc; }
  for (const name of entries) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    let st;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) walk(p, acc);
    else if (EXTS.some((e) => name.endsWith(e))) acc.push(p);
  }
  return acc;
}

/** Every scannable file, deduplicated, minus the paths the caller owns. */
export function treeFiles(exclude = []) {
  const skip = new Set(exclude);
  return [...new Set([...ROOTS.flatMap((r) => walk(r, [])), ...LOOSE])].filter((f) => !skip.has(f));
}
