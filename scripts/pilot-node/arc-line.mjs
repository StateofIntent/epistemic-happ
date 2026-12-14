// ---------------------------------------------------------------------------
// scripts/pilot-node/arc-line.mjs — WHAT `storage arc` MEANS, said on the line
// that prints it.
//
// WHY THIS FILE EXISTS, AND IT IS A MEASURED DEFECT RATHER THAN TIDYING.
// `verify.mjs` printed `self.storageArc` raw. On 2026-12-14 a reader — me —
// took the resulting `storage arc : null` for a zero, concluded the always-on
// node "stores nothing", and wrote into row 1.64 that **nothing in this tree
// measures the arc**. That is a FALSE ABSENCE CLAIM: the quantity had been
// measured a month earlier, by a dedicated two-node probe (#500, 2026-11-16),
// recorded in the `pilot-node-always-on` memory that sits in the session index.
//
// WHAT #500 MEASURED:
//   (a) a node that has restarted and NEVER YET SEEN A PEER declares `null`
//       and stays there indefinitely;
//   (b) the arc goes FULL within ~5s of a peer appearing
//       (`peers=1 arc=null` at t+0s → `peers=2 arc=[0,4294967295]` at t+5s);
//   (c) it STAYS full after that peer leaves.
//
// So `null` means *freshly restarted, nobody has arrived yet* — NOT *alone and
// storing nothing*. ⛔ **THE DEFECT WAS NEVER THE MEASUREMENT, IT WAS THE
// PRINTING**, so the fix is to say what the value means beside the peer count
// that explains it, and `verify.mjs` prints this AFTER its peer line for that
// reason.
//
// ⛔ AND IT NAMES THE CONSEQUENCE THAT ACTUALLY BITES, because that is the
// clause a reader lifts: with a null arc this node is an AUTHORITY FOR NOTHING,
// so a successful read taken here is LOCAL PERSISTENCE rather than authority.
// That is the STRONG reading of a surviving record and not the weak one — it is
// what makes "the claim survived a fifteen-hour power cut" mean the bytes are
// on this disk — and getting it backwards is exactly what row 1.64 did first.
//
// ⛔ PURE, AND SHARED BY THE LIVE PATH AND THE SELFTEST — the applet-view
// lesson. The version of this that lived inline in `verify.mjs` could only ever
// be exercised in whatever state the node happened to be in, which on the day
// it was written was one of four branches. It imports NOTHING, so it runs in
// `live-verify`'s `no-conductor` job, whose contract is node builtins and local
// modules only.
// ---------------------------------------------------------------------------

import { pathToFileURL } from 'node:url';

/** A full arc as Holochain reports it: the whole u32 ring. */
export const isFullArc = (a) =>
  Array.isArray(a) && a.length === 2 && a[0] === 0 && a[1] === 4294967295;

/**
 * The `storage arc` line, with its meaning rather than its raw value.
 *
 * @param {object}  o
 * @param {boolean} o.hasSelf     did this conductor's own agent info come back?
 * @param {*}       o.arc         `storageArc` as reported (null, or [lo, hi])
 * @param {number}  o.othersHere  peers on THIS space, excluding self
 * @returns {string}
 */
export function arcLine({ hasSelf, arc, othersHere }) {
  if (!hasSelf) return 'no self record yet';

  if (arc === null || arc === undefined) {
    // ⛔ THE TWO NULLS ARE NOT THE SAME NULL, and only the peer count tells
    // them apart — which is why this function refuses to be called without it.
    if (othersHere === 0) {
      return 'null — freshly restarted, no peer seen yet (#500). '
        + 'AUTHORITY FOR NOTHING: a successful read here is LOCAL PERSISTENCE, not authority.';
    }
    return `⛔ null WITH ${othersHere} peer(s) already present — #500 measured the arc going `
      + 'FULL within ~5s of a peer appearing, so this CONTRADICTS the recorded behaviour. '
      + 'Do not trust a storage claim taken from this run until it is re-measured.';
  }

  if (isFullArc(arc)) {
    return `${JSON.stringify(arc)} — FULL: this node is an authority for the whole space.`;
  }

  // ⛔ NOT OBSERVED BY #500, so this file declines to interpret it rather than
  // inventing a reading. An unexplained partial arc is the one state in which a
  // storage claim from this node is worth nothing.
  return `${JSON.stringify(arc)} — PARTIAL, which #500 did not observe and this file does `
    + 'not interpret. Treat any storage claim from this run as unmeasured.';
}

// ---------------------------------------------------------------------------
// ⛔ ENTRY-POINT GUARDED, not just flag-guarded: this module is IMPORTED, and a
// bare `--selftest` check would fire inside any caller that happens to carry
// the flag — running a selftest in the middle of somebody else's run and then
// calling process.exit on them.
const isEntryPoint = process.argv[1]
  && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntryPoint && process.argv.includes('--selftest')) {
  let ok = true;
  const t = (name, cond, extra = '') => {
    if (!cond) { ok = false; console.error(`SELFTEST FAIL: ${name} ${extra}`); }
    else console.log(`selftest ok: ${name}`);
  };

  const FULL = [0, 4294967295];

  // ⛔ THE BRANCH THAT WAS MISREAD, AND THE ONE THE LIVE NODE WAS IN ON THE DAY
  //    IT WAS MISREAD. It must say what null MEANS, and must not be sayable as
  //    a bare "null".
  const restarted = arcLine({ hasSelf: true, arc: null, othersHere: 0 });
  t('a null arc with no peers is reported as RESTARTED, not as a zero',
    /freshly restarted/.test(restarted) && /#500/.test(restarted));
  t('⛔ and that line names the consequence — local persistence, not authority',
    /LOCAL PERSISTENCE/.test(restarted) && /AUTHORITY FOR NOTHING/.test(restarted));
  t('⛔ and it never claims the node stores nothing',
    !/stor(es|ing) nothing/i.test(restarted));

  // ⛔ THE ANOMALY ARM. #500 says a peer forces the arc full within ~5s, so a
  //    null arc WITH peers contradicts the recorded behaviour and must not be
  //    printed with the reassuring "freshly restarted" text.
  const anomaly = arcLine({ hasSelf: true, arc: null, othersHere: 2 });
  t('a null arc WITH peers is flagged as contradicting #500',
    /CONTRADICTS/.test(anomaly) && /2 peer/.test(anomaly));
  t('⛔ and the anomaly is NOT described as a fresh restart',
    !/freshly restarted/.test(anomaly));

  // THE TWO NULLS MUST NOT COLLAPSE — the whole point of taking the peer count.
  t('⛔ the two null arcs produce DIFFERENT lines', restarted !== anomaly);

  // THE FULL ARM, which is what the node reads once anybody arrives.
  const full = arcLine({ hasSelf: true, arc: FULL, othersHere: 1 });
  t('a full arc is reported as FULL and as an authority',
    /FULL/.test(full) && /authority for the whole space/.test(full));
  t('isFullArc accepts the exact u32 ring and nothing narrower',
    isFullArc(FULL) && !isFullArc([0, 4294967294]) && !isFullArc([1, 4294967295])
    && !isFullArc(null) && !isFullArc([0]) && !isFullArc('full'));

  // THE PARTIAL ARM — declines to interpret rather than inventing a reading.
  const partial = arcLine({ hasSelf: true, arc: [0, 100], othersHere: 1 });
  t('a partial arc is declined rather than interpreted',
    /PARTIAL/.test(partial) && /unmeasured/.test(partial));
  t('⛔ and a partial arc is never reported as FULL', !/— FULL/.test(partial));

  // NO SELF RECORD — distinct from every arc state.
  const none = arcLine({ hasSelf: false, arc: null, othersHere: 0 });
  t('no self record is its own line, not an arc reading',
    none === 'no self record yet');
  t('⛔ and it is distinct from the restarted-null line', none !== restarted);

  console.log(ok ? 'ALL CHECKS PASSED — all four arc states and both nulls distinguished'
                 : 'SELFTEST FAILED');
  process.exit(ok ? 0 : 1);
}
