// ============================================================================
// scripts/open-decision.mjs — ONE READING OF "DOES THIS ROW STILL CARRY AN
// UNDECIDED [D]", shared, because two scripts claimed to use the same rule and
// only one of them did.
//
// WHY IT EXISTS, AND IT IS A MEASURED DEFECT RATHER THAN TIDYING.
// `check-load-bearing.mjs`'s header said its OPEN [D] signal was "read off the
// owner and status columns by this file's own convention … Same rule
// `check-stale-blockers.mjs` uses, for the same reason." The sibling did do
// that — `owner = parts[parts.length - 2]`, struck spans stripped from that
// cell, a settled marker looked for in a window beside each `D`. The
// load-bearing script did not: it stripped `~~…~~` from the WHOLE ROW LINE and
// then asked whether that line contained `[D]` and lacked a settled word.
//
// THAT IS WRONG IN BOTH DIRECTIONS, WHICH IS WHY A COUNT FROM IT COULD NOT BE
// TRUSTED EITHER WAY.
//
//   UNDERCOUNT — the settled vocabulary was matched against the row's PROSE.
//   §8 rows routinely narrate other rows' outcomes ("8.1 DECIDED 2026-11-24",
//   "6.12's [D] WAS TAKEN"), so a row whose own decision is live reads as
//   settled because it mentions somebody else's. This is the defect row 8.3
//   recorded as "the openD fix", and the reason its own report was known to
//   undercount.
//
//   OVERCOUNT — `[D]` was looked for in the prose too. A row that says "No
//   [D]", "no [D] of its own", or "blocked on 8.5's own [D]" was credited with
//   an open decision it explicitly disclaims or attributes elsewhere.
//
// WHAT THIS MODULE DOES NOT DO. It does not decide WHICH cells a caller reads
// — the load-bearing script passes owner and status, and those are different
// questions about the same row. It takes cell text and answers one question
// about it.
//
// AND `check-stale-blockers.mjs` IS NOT REWIRED TO IT YET, WHICH IS A CHOICE
// RATHER THAN AN OVERSIGHT. That script is the origin of the rule and it is
// passing. Importing this module would change its behaviour in two measured
// ways — the settled vocabulary here is the UNION of the two scripts' lists
// plus three lowercase spellings, and `NOT_ITS_OWN` did not exist — so a row
// it currently reports could stop being reported. Row 8.3's `[M]` is the
// load-bearing detector; silently re-tuning a different passing gate to match
// is a second change with its own validation debt. Left as follow-up, named
// here so the duplication is visible rather than forgotten.

/** Strike-through is this file's convention for an obsolete half. */
export const stripStruck = (text) => text.replace(/~~[\s\S]*?~~/g, ' ');

/** A `D` mention in a status cell: `**D**`, `` `[D]` ``, `[D]`, or a bare `D`.
 *  `\bD\b` deliberately does not match DECIDED or DONE. */
export const D_MENTION = /`?\*{0,2}\[?\bD\b\]?\*{0,2}`?/g;

/** Beside a surviving mention, these say the decision has been taken anyway.
 *
 *  THE UNION OF TWO VOCABULARIES, AND CASE-INSENSITIVE, BOTH FOR MEASURED
 *  REASONS. `check-stale-blockers.mjs` carried TAKEN/DECIDED/ANSWERED/ADOPTED/
 *  DELEGATED/WITHDRAWN/SENT; `check-load-bearing.mjs` carried TAKEN/DECIDED/
 *  ANSWERED/CLOSED/WITHDRAWN/DONE/BUILT. Keeping two lists is how the two
 *  scripts drifted in the first place, so this is the union.
 *
 *  MOSTLY UPPERCASE, AND THAT IS LOAD-BEARING RATHER THAN STYLISTIC. A first
 *  version made the whole list case-insensitive so that row 7.1 — spelled
 *  `| D | done |` — would read as settled. It then read row 4.6 as settled
 *  too, because "**D** to adopt; M to build once adopted" contains "adopted":
 *  an ordinary verb in a sentence, not a status marker. So the uppercase
 *  spellings stay case-sensitive, and only the three lowercase forms this file
 *  actually uses in its status column are admitted. */
export const TAKEN_BESIDE = /\b(TAKEN|DECIDED|ANSWERED|ADOPTED|DELEGATED|WITHDRAWN|SENT|DONE|CLOSED|BUILT|SUPERSEDED|done|closed|built)\b/;

/** How far from a `D` a settled marker still counts as beside it. The sibling
 *  measured this window; it is not re-derived here.
 *
 *  FORWARD ONLY, AND A BIDIRECTIONAL WINDOW WAS TRIED AND REVERTED. Scanning
 *  backwards as well fixes row 6.28 — whose owner opens "DELEGATED BY H AND
 *  TAKEN 2026-11-26" before its surviving `D` — but it breaks two others,
 *  because these cells carry BOTH letters and a marker attaches to one of them:
 *  8.6 reads "**M DONE 2026-11-24**, D on whether it becomes a standing rule"
 *  and 3.2 reads "the measurement is DONE 2026-11-10; what remains in (5) is
 *  D". In both, DONE settles the M and says nothing about the D, so a backward
 *  window reported a live decision as taken.
 *
 *  THE TRADE IS DELIBERATE AND IT IS NOT SYMMETRIC. This report's original
 *  defect was UNDERCOUNTING, so a false YES a reader can dismiss is cheaper
 *  than a false `-` that hides a decision work is resting on. Forward-only
 *  therefore stands, and 6.28 is a known false positive named here rather than
 *  filtered — the same choice this script's header makes for its other four. */
export const BESIDE_WINDOW = 120;

/** A row DISCLAIMING a decision, or attributing one to a different row.
 *
 *  MEASURED ON THIS CORPUS, NOT GUESSED. §8 is written in a register that
 *  states what a row is NOT, and that routinely names a DIFFERENT row as the
 *  one whose decision it waits on — a numbered possessive followed by the
 *  marker. Crediting those to the row doing the waiting is the overcount
 *  above. The possessive is the discriminator, the same reasoning
 *  `check-stale-blockers.mjs` applies to citations.
 *
 *  THE EXAMPLES ARE DESCRIBED RATHER THAN QUOTED ON PURPOSE. Writing them out
 *  literally put this file into `check-stale-blockers.mjs`'s own corpus: it
 *  hunts a numbered possessive beside words asserting openness, found one in
 *  this header, and reported it. That script carries a single deliberate
 *  self-exclusion and says it is "the only one: no other file is skipped for
 *  being inconvenient" — so the artifact is removed here instead of earning a
 *  second entry on that list. */
export const NOT_ITS_OWN = [
  /\bno\s+`?\*{0,2}\[?D\]?\*{0,2}`?/gi,          // "No [D]", "no D of its own"
  /\d+\.\d+(?:\([a-z]\))?'s\s+(?:own\s+)?`?\*{0,2}\[?D\]?/gi, // "8.5's own [D]"
  // COPULAR ATTRIBUTION — the possessive is NOT the only way this file hands a
  // decision to another row, and assuming it was cost a gate.
  // `check-decision-consequence.mjs` reported row 1.56 as opening a decision
  // without stating its consequence. It opens none: its status cell says
  // "4.6 is **`D`** to adopt, **`M`** to build once adopted", which is 1.56
  // reporting 4.6's decision while auditing the eight highest-load ones, and
  // the row concludes in terms that "NONE is mine". The header above names the
  // possessive as "the discriminator"; the copular form attributes just as
  // plainly and was simply not covered.
  /\d+\.\d+(?:\([a-z]\))?\s+is\s+\*{0,2}`?\*{0,2}\[?D\b\]?/gi, // "4.6 is D to adopt"
  // THE MARKER NAMED AS NOTATION RATHER THAN USED AS A STATUS. A row whose
  // SUBJECT is the convention itself writes the token in prose: 1.56's owner
  // cell carries "the open-`[D]` rule" and "24 `[D]` mentions", neither of
  // which is a decision anybody has to take. This is exactly the OVERCOUNT
  // class this module's header opens with — `[D]` looked for in the prose —
  // and it survived because that fix only ever removed DISCLAIMERS, never the
  // marker used as a noun.
  /`?\*{0,2}\[?D\]?\*{0,2}`?[-\s]+(?:rule|mentions?|marker|convention|notation|token|spelling)\b/gi,
];

/**
 * Does this cell text carry a decision that is still this row's own and open?
 *
 * @param {string} cell  owner and/or status column text, unmodified
 * @returns {{open: boolean, mentions: number}}
 *   `mentions` counts surviving `D` tokens after disclaimers are removed, so a
 *   caller can tell "no decision here" from "a decision, and it is taken".
 */
export function openDecision(cell) {
  let live = stripStruck(cell || '');
  // Remove disclaimed and attributed mentions BEFORE looking, so neither can
  // be read as this row's own.
  for (const pattern of NOT_ITS_OWN) live = live.replace(pattern, ' ');

  let open = false;
  let mentions = 0;
  for (const hit of live.matchAll(D_MENTION)) {
    if (!/\bD\b/.test(hit[0])) continue;
    mentions += 1;
    if (!TAKEN_BESIDE.test(live.slice(hit.index, hit.index + BESIDE_WINDOW))) open = true;
  }
  return { open, mentions };
}

/**
 * The owner and status cells of a canonical row line, by position rather than
 * by header: this file's tables are `| # | item | who | blocked on |`, and the
 * item column contains pipes inside inline code often enough that counting
 * from the end is the only stable read.
 *
 * @returns {{owner: string, status: string} | null} null if the line is not a row
 */
export function rowCells(line) {
  if (!line.startsWith('|')) return null;
  // SPLIT ON UNESCAPED PIPES, WHICH IS WHAT MARKDOWN ACTUALLY GUARANTEES: an
  // inline pipe inside a table cell must be written `\\|`. Both simpler rules
  // were tried against all 199 canonical rows and both failed, measured:
  //
  //   split('|')    — mis-sliced every row with an escaped pipe. Row 1.19's
  //                   item column holds `past_cone\\|pre_register`, so the cell
  //                   taken as "owner" came back as 11,978 characters of prose,
  //                   whose own text reads "WHY THIS IS `[M]` AND NOT `[D]`" —
  //                   reported as an open decision. That is the defect this
  //                   module exists to remove, reintroduced by the parser.
  //   split(' | ')  — left EIGHT rows with fewer than four cells and therefore
  //                   unreadable (1.19, 7.40, 8.6, 8.18, 8.22, 8.24, 8.25,
  //                   8.29), a silent blind spot over exactly the rows that
  //                   carry live decisions.
  //
  // Owner-cell length is not a usable sanity bound either: the median is 54
  // characters and the p90 is 399, but 8.45 legitimately runs to 1,986.
  const body = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells = body.split(/(?<!\\)\|/).map((c) => c.trim());
  if (cells.length < 4) return null;
  return { owner: cells[cells.length - 2], status: cells[cells.length - 1] };
}

