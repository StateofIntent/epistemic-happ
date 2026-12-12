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
export function mergeSightings(existing, observations, nowSecs, prevGapSecs = null) {
  const byHash = new Map(existing.map((e) => [e.hash, e]));
  const added = [];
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
    byHash.set(entry.hash, entry);
    added.push(entry);
  }
  return { entries: [...byHash.values()], added };
}

/**
 * Per-author observed age, with censoring and the two discrepancies kept apart.
 * `logStartedAt` is the reader's clock when the log was created.
 */
export function observedAges(entries, nowSecs, logStartedAt, censorWindow = CENSOR_WINDOW_SECS) {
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
    // A lower bound only: this author may have been reachable before the log existed.
    censored: a.first_seen_min - logStartedAt <= censorWindow,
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

  // 7. The report's own shape: ages descend, so the oldest-observed reads first.
  const ordered = observedAges(later.entries, logStart + 20_000, logStart);
  t('authors are ordered by observed age, oldest first',
    ordered.every((a, i) => i === 0 || ordered[i - 1].observed_age_secs >= a.observed_age_secs));

  process.exit(ok ? 0 : 1);
}

// ---------------------------------------------------------------------------
// LIVE ARM — observe, append, report.
// ---------------------------------------------------------------------------
const { connectPilot, readReachableActions } = await import('./observed-records.mjs');

const nowSecs = Math.floor(Date.now() / 1000);
let header = null;
let entries = [];
if (existsSync(LOG_PATH)) {
  const lines = readFileSync(LOG_PATH, 'utf8').split('\n').filter((l) => l.trim());
  for (const l of lines) {
    const o = JSON.parse(l);
    if (o.log_started_at !== undefined) header = { ...header, ...o };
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

console.log(`reader clock: ${new Date().toISOString()}`);
console.log(`log started : ${new Date(header.log_started_at * 1000).toISOString()} (${((nowSecs - header.log_started_at) / 86400).toFixed(2)}d of history)`);

const call = await connectPilot();
if (!call) { console.error('pilot node app not installed'); process.exit(2); }
const { records, membranes, domains } = await readReachableActions(call, nowSecs);
console.log(`reachable   : ${records.length} action(s), ${membranes.length} membrane(s), domains ${domains.join(', ') || '(none)'}`);

const { entries: merged, added } = mergeSightings(entries, records, nowSecs, prevGap);
for (const e of added) appendFileSync(LOG_PATH, JSON.stringify(e) + '\n');
appendFileSync(LOG_PATH, JSON.stringify({ log_started_at: header.log_started_at, last_run_at: nowSecs }) + '\n');
console.log(`new first sightings this run: ${added.length} (log now holds ${merged.length})`);
console.log(prevGap === null
  ? 'poll gap    : unknown (first run) — ⛔ every age below is an UPPER BOUND of unknown sharpness'
  : `poll gap    : ${(prevGap / 3600).toFixed(2)}h since the previous run — every age below is sharp to within that`);

const ages = observedAges(merged, nowSecs, header.log_started_at);
const uncensored = ages.filter((a) => !a.censored);
console.log(`\nauthors: ${ages.length}, of which UNCENSORED (age is a measurement): ${uncensored.length}`);
if (uncensored.length === 0) {
  console.log('  >>> NO AUTHOR HAS A MEASURED AGE YET. Every age below is a LOWER BOUND:');
  console.log('      the log has not been running long enough to have watched anyone arrive.');
  console.log('      ⛔ This is UNMEASURABLE, never zero, and never a clean bill.');
}
for (const a of ages) {
  console.log(`  ${a.author.slice(0, 12)}…  records ${String(a.records).padStart(3)}  ` +
    `observed age ${(a.observed_age_secs / 86400).toFixed(2)}d  ${a.censored ? 'CENSORED (lower bound)' : 'measured'}` +
    (a.worst_poll_gap_secs ? `  ±${(a.worst_poll_gap_secs / 3600).toFixed(1)}h` : '') +
    (a.max_forward_discrepancy_secs > 0 ? `  ⛔ forward discrepancy ${a.max_forward_discrepancy_secs}s` : ''));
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
