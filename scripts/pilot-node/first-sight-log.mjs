#!/usr/bin/env node
// ============================================================================
// scripts/pilot-node/first-sight-log.mjs — THE OBSERVED-TIME LOG.
//
// docs/the-sybil-residual-and-what-to-build.md §1.1 (P1); SPEC §5.24; rows
// 8.149–8.152 (the forward clock) and 3.11s (which names the blocker this
// closes).
//
// THE PROBLEM, MEASURED RATHER THAN SUPPOSED. `check_prev_timestamp` is
// `t2 >= t1`: an action's timestamp is bounded from BELOW and not from above.
// So a chain stamped 30 days ahead is accepted, all five §6 rate-limit windows
// compute `action.timestamp() − WINDOW` against the author's own prior actions
// with BOTH SIDES AUTHOR-SUPPLIED, and the 30-day AttestationGrant tenure bar
// is satisfied in ZERO SECONDS. No deterministic validation can catch it —
// `hdi` has no *now* — and the disclosure shipped in #751 says in its own
// header that it bounds nothing.
//
// Row 3.11s names what that costs from the other end: the timing, lineage and
// content detectors — the features "a swarm finds costly to fake" — "stay
// blocked on observed-time infrastructure (peer validation receipts, never
// author-set timestamps)". That infrastructure did not exist. This is it.
//
// WHAT IT IS. An append-only log of when THIS READER first saw each action.
// One line per action hash: the hash, its author, the reader's clock at first
// sight, and the author's own stamp recorded beside it so the two can be
// compared without either being mistaken for the other.
//
// WHY IT IS SOUND WHERE THE AUTHOR'S STAMP IS NOT, AND THIS IS THE WHOLE
// ARGUMENT. SPEC §5.22 has a table of four unreachable outside facts, each
// relocated into some NAMED AGENT'S promise, leaving the reader to decide
// whether to trust that agent — a clock, a chain, personhood, who a reader
// trusts. This is a fifth row of that table and it is STRICTLY STRONGER than
// the other four, because the promising agent is THE READER THEMSELVES:
//
//   nobody can make me have seen them earlier,
//   and a reader who forges their own log fools only themselves.
//
// That converts an adversarial-input problem into a self-consistency problem,
// which is the only class of time problem a system with no shared clock wins.
//
// ⛔ IT IS NOT A SYBIL BOUND, AND THE SELFTEST ASSERTS THAT AS A NEGATIVE.
// Observed age is NOT conserved under splitting: a thousand keys accrue my
// observation time in parallel, exactly the parallelism that made the tenure
// bar free. If anyone proposes observed age as a SOURCE of weight, the
// two-part criterion refuses it. Its job is different — it is a RATE BRAKE on
// `in(S)`: the flow bound already caps a region at `((1−α)/α)·in(S)`, and a
// reader who admits a captured attack edge only after holding it for a while
// turns that bound from a STOCK into a RATE. That prices flash acquisition,
// which is the surface the 83.2% fresh-base flood (row 3.11v) sits on.
//
// ⛔ IT MUST WEIGHT, NEVER GATE (1.39) — and it must not be wired into
// conductance, because the 2026-12-11 decision DECLINED the forward-stamp
// penalty precisely on the grounds that conductance gates and would hide
// content. This script therefore writes a log and prints a report. It changes
// no weight anywhere, and the consumer that eventually reads it carries its
// own 1.39 review and waits on the strategic-attacker sweep (row 8.117).
//
// ⛔⛔ WHY THE LOG MUST BE APPEND-ONLY, WHICH IS A REASON I DID NOT HAVE WHEN I
// BUILT IT THAT WAY. The upstream perspective theorem (graded PROVEN AND
// CHECKED: internal logic is Boolean iff every self-transformation is
// reversible; 212 monoids, 0 exceptions) says a system has a standpoint of its
// own — truths that hold at it and not globally — EXACTLY when some of its
// self-transformations are irreversible.
//
// Applied here: a log that can be rewritten is a REVERSIBLE structure, so by
// the theorem it is no standpoint at all, and the whole argument above — that
// the promising agent is the reader themselves — collapses with it. I built
// append-only for an engineering reason (idempotence, and a first sight that
// cannot move). The theorem supplies the REASON, and it is stronger: rewritable
// means the reader has no standpoint to speak from.
//
// So each entry now carries a `chain` field hashed over the previous one. ⛔ ITS
// SCOPE IS NARROW AND STATED: a chain whose head lives in the same file cannot
// stop whoever holds the file from rewriting the whole thing consistently. It
// detects PARTIAL edits and accidental rewriting, and it makes a restore that
// skips history visible. Against the reader themselves nothing is needed —
// forging your own log only fools you — so the threat this addresses is
// malware and careless tooling, not the reader.
//
// ⛔⛔ AND THERE IS A SECOND CENSORING DIMENSION, WHICH IS EASY TO MISS AND
// WOULD HAVE BEEN SHIPPED UNSTATED: `first_seen` IS ONLY AS SHARP AS HOW OFTEN
// THIS SCRIPT RUNS. A record that became visible to this node six days ago and
// is first observed on today's run gets today's stamp, and nothing about
// left-censoring catches that — the log's start was long past. So every entry
// now records `prev_gap_secs`, the time since the previous run, and
// `first_seen` is to be read as an UPPER BOUND accurate to within that gap.
// The report prints the worst gap it is carrying, so a reader knows the
// resolution of the number they are being handed. **Run it on a timer, often;
// the instrument's value is the inverse of its gap.**
//
// ⛔⛔ AND A THIRD CENSORING DIMENSION, LEARNT THE HARD WAY ON 2026-12-14: THE
// INSTRUMENT'S OWN REACH IS A CENSORING BOUNDARY. When discovery widens — that
// day, from membrane-seeded to peer-seeded, after it missed the first external
// claim ever published — every record the widening newly reveals gets TODAY's
// first sight, however long it had been sitting in this node's store. That is
// not a poll gap and left-censoring at the log's start does not catch it: the
// log was 1.73 days old and perfectly healthy. So each widening is recorded in
// the log as a `widened_at` marker and an author first seen at one is reported
// CENSORED exactly like an author present at the log's birth. ⛔ A widening is
// therefore not free: it buys reach at the cost of a measured age for
// everything it reveals. Widen EARLY, and never quietly.
//
// ⛔ LEFT-CENSORING IS THE HONEST LIMIT AND IT IS IN EVERY REPORT. The log
// knows nothing before its own first run, so an author whose first sight falls
// at the log's start may have been visible for months beforehand: their
// observed age is a LOWER BOUND, and they are reported `censored`. An
// uncensored author is one who appeared AFTER the log began watching, and only
// for those is the age a measurement. ⛔ A report that quoted a censored age as
// a measurement would be the vacuous green this repository has paid for twice.
//
// ⛔ A NEGATIVE DISCREPANCY IS THE NORMAL CASE AND MEANS NOTHING. Any action
// authored before this log started, or delayed by gossip, is stamped earlier
// than I first saw it. Only a POSITIVE discrepancy — the author claiming a
// time later than my first sight of it — carries information, and even then
// honest clock skew is the leading explanation at seconds to minutes. The
// report separates the two and refuses to classify either.
//
// ⛔ WHAT IT CAN SEE IS A FLOOR, NEVER A CENSUS. `observed-records.mjs` says
// why: a zero-arc node whose only peers are the operator's own agents returns
// what it happens to hold. On 2026-12-12 that was 10 actions across 2 agents,
// the newest 32 days old.
//
// DISCLOSURE. This records WHEN THE OPERATOR'S NODE FIRST SAW a participant's
// record, which is new metadata about participants, so it is an obliged-to-tell
// item in `docs/the-invitation.md` rather than a quiet file.
// ============================================================================
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';

const SELFTEST = process.argv.includes('--selftest');
const LOG_PATH = process.env.FIRST_SIGHT_LOG
  ?? `${process.env.HOME}/.epi-pilot-node/first-sight.jsonl`;

/** An author first seen within this many seconds of the log's start is censored. */
export const CENSOR_WINDOW_SECS = 300;

// ---------------------------------------------------------------------------
// THE PURE CORE. Every property below is unit-testable with no conductor,
// which is the reinforcement-ratchet precedent: DHT I/O is not something an
// exit code measures, so the semantics are separated from the reading of them.
// ---------------------------------------------------------------------------

/**
 * Merge observations into an existing log. APPEND-ONLY AND MONOTONE: an entry
 * that exists is never rewritten, so a second sighting cannot move a first one,
 * and nothing an author does later can lower their observed age.
 *
 * `existing` and the return are arrays of { hash, author, first_seen, author_stamp }.
 */
/** The link for one entry, over the previous link. Pure and order-dependent,
 *  which is the whole point: an entry cannot be moved, edited or dropped
 *  without every later link disagreeing. */
export function linkFor(prevChain, entry) {
  return createHash('sha256').update(
    `${prevChain ?? 'GENESIS'}\u0000${entry.hash}\u0000${entry.author}\u0000${entry.first_seen}\u0000${entry.author_stamp}`,
  ).digest('hex').slice(0, 32);
}

/** Verify a loaded log's chain. Returns the index of the first broken entry,
 *  or -1 when the chain holds. ⛔ An entry with no `chain` is pre-chain rather
 *  than broken — the log predates this field and is skipped, because treating
 *  old honest entries as tampering would be a false alarm on every upgrade. */
export function verifyChain(entries) {
  let prev = null;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (e.chain === undefined) { prev = null; continue; }
    if (e.chain !== linkFor(prev, e)) return i;
    prev = e.chain;
  }
  return -1;
}

export function mergeSightings(existing, observations, nowSecs, prevGapSecs = null) {
  const byHash = new Map(existing.map((e) => [e.hash, e]));
  const added = [];
  let prevChain = existing.length ? existing[existing.length - 1].chain ?? null : null;
  for (const o of observations) {
    if (byHash.has(o.hashB64)) continue;              // first sight stands forever
    const entry = {
      hash: o.hashB64,
      author: o.author,
      first_seen: nowSecs,
      author_stamp: o.stampSecs,
      // How long this node went unobserved before this run. `first_seen` is an
      // UPPER BOUND accurate to within this; null means the gap is unknown
      // (the log's first run).
      prev_gap_secs: prevGapSecs,
    };
    entry.chain = linkFor(prevChain, entry);
    prevChain = entry.chain;
    byHash.set(entry.hash, entry);
    added.push(entry);
  }
  return { entries: [...byHash.values()], added };
}

/**
 * Per-author observed age, with censoring and the two discrepancies kept apart.
 * `logStartedAt` is the reader's clock when the log was created.
 */
export function observedAges(entries, nowSecs, logStartedAt, censorWindow = CENSOR_WINDOW_SECS, widenedAt = []) {
  const byAuthor = new Map();
  for (const e of entries) {
    const a = byAuthor.get(e.author) ?? { author: e.author, records: 0, first_seen_min: Infinity, forward: 0, backward: 0, worstGap: null };
    a.records += 1;
    a.first_seen_min = Math.min(a.first_seen_min, e.first_seen);
    const d = e.author_stamp - e.first_seen;
    if (d > 0) a.forward = Math.max(a.forward, d);
    else a.backward = Math.max(a.backward, -d);
    // The coarsest polling gap behind any of this author's first sights.
    if (e.prev_gap_secs != null) a.worstGap = Math.max(a.worstGap ?? 0, e.prev_gap_secs);
    byAuthor.set(e.author, a);
  }
  return [...byAuthor.values()].map((a) => ({
    author: a.author,
    records: a.records,
    observed_age_secs: nowSecs - a.first_seen_min,
    // A lower bound only: this author may have been reachable before the log
    // existed — OR before this reader could SEE them, which is a separate
    // boundary and the one that caught the first external participant. See
    // `widenedAt` and the third censoring dimension in the header.
    censored: [logStartedAt, ...widenedAt].some((b) => a.first_seen_min - b <= censorWindow && a.first_seen_min >= b),
    censored_by_widening: widenedAt.some((b) => a.first_seen_min - b <= censorWindow && a.first_seen_min >= b),
    max_forward_discrepancy_secs: a.forward,
    max_backward_discrepancy_secs: a.backward,
    // The resolution of `observed_age_secs`: it is sharp to within this.
    worst_poll_gap_secs: a.worstGap,
  })).sort((x, y) => y.observed_age_secs - x.observed_age_secs);
}

// ---------------------------------------------------------------------------
// SELFTEST — the properties, including the one that says what this is NOT.
// ---------------------------------------------------------------------------
if (SELFTEST) {
  let ok = true;
  const t = (name, cond, detail = '') => {
    if (cond) console.log(`selftest ok: ${name}`);
    else { console.error(`SELFTEST FAIL: ${name}${detail ? ' — ' + detail : ''}`); ok = false; }
  };
  const obs = (hash, author, stampSecs) => ({ hashB64: hash, author, kind: 'Claim', stampSecs });
  const T0 = 1_000_000;

  // 1. Idempotence.
  const first = mergeSightings([], [obs('h1', 'A', T0)], T0);
  const again = mergeSightings(first.entries, [obs('h1', 'A', T0)], T0 + 5000);
  t('merging the same sighting twice adds nothing', again.added.length === 0);
  t('and does not move the first sight', again.entries[0].first_seen === T0,
    `got ${again.entries[0].first_seen}`);

  // 2. Monotone under a later observation with a DIFFERENT stamp.
  const restamped = mergeSightings(first.entries, [obs('h1', 'A', T0 + 999999)], T0 + 9000);
  t('a re-stamped re-sighting cannot move an existing first sight',
    restamped.entries[0].first_seen === T0);

  // 3. ⛔ THE FALSIFIER FROM THE BUILD PLAN, AT THE PURE LEVEL: a forward stamp
  //    moves no observed age. Honest and +30d authors, first seen together.
  const fwd = mergeSightings([], [obs('h2', 'HONEST', T0), obs('h3', 'AHEAD', T0 + 2_592_000)], T0);
  const fwdAges = observedAges(fwd.entries, T0 + 86_400, T0 - 86_400);
  const honest = fwdAges.find((a) => a.author === 'HONEST');
  const ahead = fwdAges.find((a) => a.author === 'AHEAD');
  t('a 30-day forward stamp buys NO observed age', honest.observed_age_secs === ahead.observed_age_secs,
    `honest ${honest.observed_age_secs} vs ahead ${ahead.observed_age_secs}`);
  t('and the forward stamp is REPORTED rather than folded in',
    ahead.max_forward_discrepancy_secs === 2_592_000 && honest.max_forward_discrepancy_secs === 0);

  // 4. Backdating is equally inert.
  const back = mergeSightings([], [obs('h4', 'BEHIND', T0 - 2_592_000)], T0);
  const backAge = observedAges(back.entries, T0 + 86_400, T0 - 86_400)[0];
  t('a 30-day backdated stamp buys no observed age either', backAge.observed_age_secs === 86_400);
  t('and lands in the BACKWARD bucket, which the header calls uninformative',
    backAge.max_backward_discrepancy_secs === 2_592_000 && backAge.max_forward_discrepancy_secs === 0);

  // 5. Left-censoring fires, and only where it should.
  const logStart = T0;
  const mixed = mergeSightings([], [obs('h5', 'ATSTART', T0)], logStart + 10);
  const later = mergeSightings(mixed.entries, [obs('h6', 'LATER', T0)], logStart + 10_000);
  const ages = observedAges(later.entries, logStart + 20_000, logStart);
  t('an author first seen at the log\'s start is CENSORED',
    ages.find((a) => a.author === 'ATSTART').censored === true);
  t('an author who appeared after the log began watching is NOT',
    ages.find((a) => a.author === 'LATER').censored === false);

  // 6. ⛔ THE NEGATIVE ASSERTION. Observed age is NOT conserved under splitting,
  //    and this arm exists so nobody reads the log as a sybil bound.
  const swarm = mergeSightings([], Array.from({ length: 1000 }, (_, i) => obs(`s${i}`, `KEY${i}`, T0)), T0);
  const swarmAges = observedAges(swarm.entries, T0 + 86_400, T0 - 86_400);
  const sum = swarmAges.reduce((s, a) => s + a.observed_age_secs, 0);
  const one = observedAges(mergeSightings([], [obs('s0', 'KEY0', T0)], T0).entries, T0 + 86_400, T0 - 86_400)[0];
  t('⛔ the SUM of observed age GROWS with key count — splitting is NOT priced',
    sum === one.observed_age_secs * 1000, `sum ${sum} vs ${one.observed_age_secs * 1000}`);
  t('but no individual key gains age by splitting — every key starts at its first sight',
    swarmAges.every((a) => a.observed_age_secs === one.observed_age_secs));
  t('and a swarm appearing after the log started is UNCENSORED, so its youth is measured',
    swarmAges.every((a) => a.censored === false));

  // 6b. ⛔ THE POLLING GAP IS CARRIED AND REPORTED, because `first_seen` is only
  //     as sharp as how often this runs. A six-day gap means a six-day
  //     uncertainty on every age behind it, and left-censoring does NOT catch
  //     that — the log's start may be long past.
  const gapped = mergeSightings([], [obs('g1', 'GAPPED', T0)], T0 + 500_000, 518_400);
  const gapAges = observedAges(gapped.entries, T0 + 600_000, T0);
  t('a poll gap is recorded on the entry', gapped.entries[0].prev_gap_secs === 518_400);
  t('and surfaces as the age\'s resolution, not hidden inside it',
    gapAges[0].worst_poll_gap_secs === 518_400 && gapAges[0].observed_age_secs === 100_000);
  const nogap = mergeSightings([], [obs('g2', 'FIRSTRUN', T0)], T0);
  t('an unknown gap is null rather than 0 — the first run cannot know it',
    nogap.entries[0].prev_gap_secs === null
      && observedAges(nogap.entries, T0 + 10, T0)[0].worst_poll_gap_secs === null);

  // 6c. ⛔ THE CHAIN, AND WHY IT IS HERE: the perspective theorem says a
  //     REWRITABLE log is a reversible structure and therefore no standpoint
  //     at all. Append-only was built for engineering reasons; the theorem is
  //     the reason it is load-bearing.
  const c1 = mergeSightings([], [obs('c1', 'A', T0), obs('c2', 'B', T0)], T0);
  t('a fresh log verifies', verifyChain(c1.entries) === -1);
  t('every entry carries a link', c1.entries.every((e) => typeof e.chain === 'string'));
  const edited = c1.entries.map((e, i) => (i === 0 ? { ...e, first_seen: T0 - 99999 } : e));
  t('⛔ backdating an entry breaks the chain at that entry', verifyChain(edited) === 0);
  const reordered = [c1.entries[1], c1.entries[0]];
  t('and so does reordering two entries', verifyChain(reordered) !== -1);
  const dropped = mergeSightings([], [obs('d1', 'A', T0), obs('d2', 'B', T0), obs('d3', 'C', T0)], T0)
    .entries.filter((_, i) => i !== 1);
  t('and so does dropping one from the middle', verifyChain(dropped) !== -1);
  // ⛔ THE LIMIT, ASSERTED: a log with no chain fields is PRE-CHAIN, not
  //    tampered. Treating an honest older log as tampering would fire on every
  //    upgrade, which is a false alarm nobody could act on.
  const legacy = c1.entries.map(({ chain, ...rest }) => rest);
  t('a pre-chain log is not reported as tampered — that would fire on every upgrade',
    verifyChain(legacy) === -1);

  // 7. The report's own shape: ages descend, so the oldest-observed reads first.
  const ordered = observedAges(later.entries, logStart + 20_000, logStart);
  t('authors are ordered by observed age, oldest first',
    ordered.every((a, i) => i === 0 || ordered[i - 1].observed_age_secs >= a.observed_age_secs));

  // 7b. ⛔ THE WIDENING BOUNDARY, which is the third censoring dimension. A
  //     record revealed by a widening is NOT a record that arrived then.
  const W = logStart + 100_000;
  const atWidening = mergeSightings([], [obs('w1', 'REVEALED', W - 3600)], W).entries;
  const [revealed] = observedAges(atWidening, W + 86_400, logStart, CENSOR_WINDOW_SECS, [W]);
  t('⛔ an author first seen AT a widening is censored, not measured', revealed.censored);
  t('and the report can say WHICH boundary censored them', revealed.censored_by_widening === true);
  t('their own stamp is kept as the only evidence of earlier visibility',
    revealed.max_backward_discrepancy_secs === 3600);
  const laterAuthor = mergeSightings([], [obs('w2', 'ARRIVED', W + 40_000)], W + 40_000).entries;
  const [arrived] = observedAges(laterAuthor, W + 86_400, logStart, CENSOR_WINDOW_SECS, [W]);
  t('an author first seen well after the widening is measured again',
    arrived.censored === false && arrived.censored_by_widening === false);
  const beforeWidening = mergeSightings([], [obs('w3', 'EARLIER', W - 50_000)], W - 50_000).entries;
  const [earlier] = observedAges(beforeWidening, W + 86_400, logStart, CENSOR_WINDOW_SECS, [W]);
  t('⛔ and a widening does NOT retroactively censor an author seen before it',
    earlier.censored === false);

  // 8. ⛔ THE REGRESSION ARM FOR THE BLINDNESS OF 2026-12-14. Peer-seeded
  //    discovery only works if a 32-byte agent CORE from `agentInfo` can be
  //    turned back into the full 39-byte key `get_claims_by_agent` anchors on.
  //    THE VECTOR IS A KEY HOLOCHAIN ITSELF PRODUCED — read off the first
  //    external claim's own action — rather than one this code generated, so
  //    the assertion cannot pass by agreeing with its own mistake.
  const { fullAgentKeyFromCore, entryHashFromLeaf, anchoredLeaves } = await import('./observed-records.mjs');

  // ⛔ AND THE ANCHORED-LEAF DECODE, which was wrong for two days while
  //    printing `0/12 answered` as though that were a finding about critiques.
  //    An Entry hash begins 132,33,36; decoding the multibase 'u' along with
  //    the payload yields 39 bytes that begin 186,16,132 and are not a hash.
  const leaf0 = anchoredLeaves()[0];
  t('an anchored leaf decodes to a 39-byte hash with the Entry prefix',
    [...entryHashFromLeaf(leaf0).slice(0, 3)].join(',') === '132,33,36');
  t('⛔ and decoding it WITHOUT stripping the multibase prefix does not',
    [...Uint8Array.from(Buffer.from(leaf0, 'base64')).slice(0, 3)].join(',') !== '132,33,36');

  const REAL_CORE = 'GZLW_YT8bxodknK1ne6imVKByOSBbJp1yscbqmgqs30';
  const REAL_FULL = 'hCAkGZLW/YT8bxodknK1ne6imVKByOSBbJp1yscbqmgqs309oZOe';
  t('a 32-byte agent core rebuilds the exact key Holochain wrote on the DHT',
    Buffer.from(fullAgentKeyFromCore(REAL_CORE)).toString('base64') === REAL_FULL);
  // ⛔ NOT "the location is non-empty", which passes for a constant. The
  //    location must be a FUNCTION OF THE CORE, so that a core off by one byte
  //    lands on a different anchor and reads as empty rather than as someone
  //    else's claims.
  const nudged = `A${REAL_CORE.slice(1)}`;
  const locOf = (c) => Buffer.from(fullAgentKeyFromCore(c)).toString('base64').slice(-6);
  t('⛔ the 4-byte DHT location is a function of the core, not a constant',
    locOf(nudged) !== locOf(REAL_CORE));
  let threw = false;
  try { fullAgentKeyFromCore('c2hvcnQ='); } catch { threw = true; }
  t('a core that is not 32 bytes is refused rather than silently mis-anchored', threw);

  process.exit(ok ? 0 : 1);
}

// ---------------------------------------------------------------------------
// LIVE ARM — observe, append, report.
// ---------------------------------------------------------------------------
const { connectPilot, readReachableActions } = await import('./observed-records.mjs');

const nowSecs = Math.floor(Date.now() / 1000);

/**
 * WIDENINGS OF THIS READER'S REACH, newest last, each with the id it is
 * recorded under. ⛔ ADD A LINE HERE WHENEVER DISCOVERY IS WIDENED — an
 * unrecorded widening silently hands a measured age to records that were
 * merely unreachable, which is the one error this log exists to avoid.
 */
const WIDENINGS = [
  // Membrane-seeded discovery could not see a claim in a domain no membrane
  // names, so it missed the first external claim on the pilot DHT.
  'peer-seeded-discovery-2026-12-14',
];

let header = null;
let entries = [];
let widenings = [];
if (existsSync(LOG_PATH)) {
  const lines = readFileSync(LOG_PATH, 'utf8').split('\n').filter((l) => l.trim());
  for (const l of lines) {
    const o = JSON.parse(l);
    if (o.widening !== undefined) widenings.push({ id: o.widening, at: o.widened_at });
    else if (o.log_started_at !== undefined) header = { ...header, ...o };
    else entries.push(o);
  }
}
let lastRunAt = null;
if (!header) {
  header = { log_started_at: nowSecs, note: 'append-only; a first sight is never rewritten' };
  mkdirSync(dirname(LOG_PATH), { recursive: true });
  writeFileSync(LOG_PATH, JSON.stringify(header) + '\n');
  console.log(`log created at ${LOG_PATH} — ⛔ EVERY AGE IN THIS FIRST RUN IS CENSORED BY CONSTRUCTION`);
} else {
  // The previous run's clock, kept as a one-line marker so the polling gap is
  // a recorded fact rather than an assumption about how often this is run.
  lastRunAt = entries.reduce((m, e) => Math.max(m, e.first_seen ?? 0), header.last_run_at ?? 0) || null;
  if (header.last_run_at) lastRunAt = header.last_run_at;
}
const prevGap = lastRunAt ? nowSecs - lastRunAt : null;

const broken = verifyChain(entries);
if (broken >= 0) {
  console.error(`⛔ CHAIN BROKEN at entry ${broken} of ${entries.length} — this log has been edited,`);
  console.error('   reordered or truncated since it was written. By the perspective theorem a');
  console.error('   rewritable log is no standpoint, so no age below it can be trusted.');
  console.error('   Refusing to extend it. Investigate, or start a fresh log and accept the censoring.');
  process.exit(2);
}
console.log(`reader clock: ${new Date().toISOString()}`);
console.log(`log started : ${new Date(header.log_started_at * 1000).toISOString()} (${((nowSecs - header.log_started_at) / 86400).toFixed(2)}d of history)`);

const call = await connectPilot();
if (!call) { console.error('pilot node app not installed'); process.exit(2); }
// EVERY AUTHOR THIS LOG ALREADY HOLDS IS RE-ASKED FOR THEIR CLAIMS. Present
// peers are how an arrival is found; this is how they stay found once they
// close the app and their bootstrap entry expires.
const knownAuthors = [...new Set(entries.map((e) => e.author))];
const { records, membranes, domains, peers } = await readReachableActions(call, nowSecs, { extraAuthors: knownAuthors });
console.log(`reachable   : ${records.length} action(s), ${membranes.length} membrane(s), domains ${domains.join(', ') || '(none)'}`);
console.log(`seeded from : ${peers} peer(s) on this network + ${knownAuthors.length} author(s) already logged`);

// A WIDENING IS RECORDED BEFORE THE RECORDS IT REVEALS ARE WRITTEN, so no entry
// can ever be read as measured when it was merely newly reachable.
for (const id of WIDENINGS) {
  if (widenings.some((w) => w.id === id)) continue;
  const marker = { log_started_at: header.log_started_at, widened_at: nowSecs, widening: id };
  appendFileSync(LOG_PATH, JSON.stringify(marker) + '\n');
  widenings.push({ id, at: nowSecs });
  console.log(`⛔ REACH WIDENED THIS RUN (${id}) — every record it reveals is CENSORED, not measured`);
}

const { entries: merged, added } = mergeSightings(entries, records, nowSecs, prevGap);
for (const e of added) appendFileSync(LOG_PATH, JSON.stringify(e) + '\n');
appendFileSync(LOG_PATH, JSON.stringify({ log_started_at: header.log_started_at, last_run_at: nowSecs }) + '\n');
console.log(`new first sightings this run: ${added.length} (log now holds ${merged.length})`);
console.log(prevGap === null
  ? 'poll gap    : unknown (first run) — ⛔ every age below is an UPPER BOUND of unknown sharpness'
  : `poll gap    : ${(prevGap / 3600).toFixed(2)}h since the previous run — every age below is sharp to within that`);

const ages = observedAges(merged, nowSecs, header.log_started_at, CENSOR_WINDOW_SECS,
  widenings.map((w) => w.at));
const uncensored = ages.filter((a) => !a.censored);
console.log(`\nauthors: ${ages.length}, of which UNCENSORED (age is a measurement): ${uncensored.length}`);
if (uncensored.length === 0) {
  console.log('  >>> NO AUTHOR HAS A MEASURED AGE YET. Every age below is a LOWER BOUND:');
  console.log('      the log has not been running long enough to have watched anyone arrive.');
  console.log('      ⛔ This is UNMEASURABLE, never zero, and never a clean bill.');
}
for (const a of ages) {
  console.log(`  ${a.author.slice(0, 12)}…  records ${String(a.records).padStart(3)}  ` +
    `observed age ${(a.observed_age_secs / 86400).toFixed(2)}d  ` +
    `${a.censored ? (a.censored_by_widening ? 'CENSORED (reach widened — lower bound)' : 'CENSORED (lower bound)') : 'measured'}` +
    (a.worst_poll_gap_secs ? `  ±${(a.worst_poll_gap_secs / 3600).toFixed(1)}h` : '') +
    (a.max_forward_discrepancy_secs > 0 ? `  ⛔ forward discrepancy ${a.max_forward_discrepancy_secs}s` : '') +
    // Normal, and carries no suspicion — but for an author censored by a
    // widening it is the ONLY evidence of how long they were really visible:
    // their own stamp precedes this reader's first sight by at least this.
    (a.max_backward_discrepancy_secs > 0 ? `  stamped ${(a.max_backward_discrepancy_secs / 3600).toFixed(1)}h before first sight` : ''));
}
const anyForward = ages.filter((a) => a.max_forward_discrepancy_secs > 0);
console.log(`\nauthors stamping AHEAD of this reader's first sight: ${anyForward.length}`);
if (anyForward.length) {
  console.log(`  max forward discrepancy: ${Math.max(...anyForward.map((a) => a.max_forward_discrepancy_secs))}s`);
  console.log('  ⛔ NOT classified as skew or as an attack — item 3.1, the reader draws that line.');
}
console.log('\n⛔ RUN THIS ON A TIMER, OFTEN. The instrument\'s value is the inverse of its');
console.log('   poll gap: a first sight recorded a week after the record became visible is');
console.log('   a week-wide upper bound, and left-censoring does NOT catch that.');
console.log('⛔ A FLOOR, NOT A CENSUS: this node reads what it holds (see observed-records.mjs).');
console.log('⛔ NOTHING HERE WEIGHTS ANYTHING (1.39). The log is an instrument; a consumer');
console.log('   carries its own review and waits on the strategic-attacker sweep (row 8.117).');
process.exit(0);
