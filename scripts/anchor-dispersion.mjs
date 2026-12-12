#!/usr/bin/env node
// ============================================================================
// scripts/anchor-dispersion.mjs — docs/open-work.md row 8.93's named measurement.
//
// AN ANCHOR'S OWN DISPERSION MUST BEAT THE REQUIREMENT IT ANCHORS.
//
// Row 8.93 transferred that rule from a geological aperture: sand pore throats
// at 25-100 um are exogenous EXACTLY, with no lineage loophole at all, and the
// candidate STILL fails at 22-31x — because the ENVIRONMENT's dispersion is
// 24-35% where the requirement is 1.1%. "The standard can fail in the world
// rather than in the subject."
//
// Applied here, in 8.93's own words: "A rate-limit window needs an edge good to
// well inside 3600 s, which NTP meets with room to spare and a public-chain
// timestamp may not — and neither has been measured here, so this row names the
// measurement rather than taking the repair."
//
// Pre-registered: docs/predictions/2026-12-13-anchor-dispersion.md
//
// ---------------------------------------------------------------------------
// ⛔ WHAT THIS DOES NOT DECIDE, AND IT IS 8.93's WHOLE POINT
// ---------------------------------------------------------------------------
//
// 8.93's `[D]` — does SPEC §5.22's table gain a RANKING of its three repairs —
// is H's and is NOT touched. Whether a candidate anchor can even CARRY the
// requirement is a measurement; which repair to adopt is a decision. Nothing in
// `dna/` changes either way, and this file changes nothing anywhere: it reads
// two constants and five block headers and prints a comparison.
//
// ---------------------------------------------------------------------------
// WHY THE VERDICT DOES NOT REST ON THE SAMPLE
// ---------------------------------------------------------------------------
//
// There is no Bitcoin node and no network here (memory: `anchors-are-in-bitcoin`
// — `ots verify` cannot run, which is why `verify-anchor.mjs` exists), so the
// empirical side is FIVE BLOCKS, taken from the two anchors this repository
// already holds. Five blocks cannot estimate a distribution and this file never
// says they do.
//
// The decisive arm is H2, and it is a statement about what the consensus rules
// PERMIT rather than about what was observed. A sample shows what happened; a
// rule bounds what can happen, and a rate limit must hold against what can.
// So the sample is CORROBORATION and the rule is the finding — which is also
// the honest reading of row 1.44's lesson one layer up: a bound measured
// against what an attacker happened to do reports its best case.
// ============================================================================

import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const IS_MAIN = import.meta.url === `file://${process.argv[1]}`;

// --------------------------------------------------------------------------
// THE REQUIREMENT, read from the zome. 8.117: no parameter from the thing it
// bounds, and no figure from prose when the declaration is in the tree.
export function windowSecs(src = readFileSync('dna/integrity/src/lib.rs', 'utf8')) {
  const names = [...src.matchAll(/const (\w*WINDOW_SECS\w*): i64 = (\d+);/g)]
    .map((m) => [m[1], Number(m[2])]);
  if (names.length === 0) throw new Error('no *WINDOW_SECS* constant in dna/integrity/src/lib.rs — the declaration moved, so this measurement is no longer reading the requirement.');
  return { names, min: Math.min(...names.map((n) => n[1])) };
}

// --------------------------------------------------------------------------
// BITCOIN'S PERMITTED SKEW. These are consensus rules, not samples, and they
// are the arm that decides. Named here with what each one allows.
export const BITCOIN_RULES = {
  futureDriftSecs: 7200,   // a block timestamp may exceed network-adjusted time by up to 2h
  mtpWindow: 11,           // and need only exceed the MEDIAN of the previous 11 blocks,
  monotonic: false,        // which means it may run BACKWARDS against its own predecessor
};

// --------------------------------------------------------------------------
// NTP's OWN BOUND. NTPv4 carries root dispersion as a 32-bit fixed-point field
// in seconds with a 16-bit fraction, so the PROTOCOL can express at most
// 65536 s — but a client that cannot bound its own error says so, and the
// operational figure is the one quoted: public-internet sync is routinely
// milliseconds. ⛔ NOT MEASURED HERE: no reading was taken on the pilot's
// machines, so this is the protocol's bound and an operational figure, flagged
// as such rather than presented as this tree's measurement.
export const NTP = {
  typicalDispersionSecs: 0.01,   // ~10 ms, public internet, operational figure NOT measured here
  pathologicalSecs: 1.0,          // a deliberately pessimistic stand-in
  measuredHere: false,
};

// --------------------------------------------------------------------------
// THE OBSERVED BLOCKS — five, from the two anchors in `anchors/`. Extracted via
// verify-anchor.mjs so the heights and times come from the OTS proofs rather
// than from a transcription.
export function observedBlocks(files = [
  'anchors/epoch-2026-12-09-morphogenesis.bin.ots',
  'anchors/epoch-2026-12-10-identity.bin.ots',
]) {
  const seen = new Map();
  for (const f of files) {
    let out;
    try {
      out = execFileSync('node', ['scripts/anchoring/verify-anchor.mjs', f, '--blocks', '--json'],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch { continue; }
    const walk = (o) => {
      if (Array.isArray(o)) { o.forEach(walk); return; }
      if (o && typeof o === 'object') {
        if (typeof o.height === 'number' && o.sources) {
          for (const s of Object.values(o.sources)) {
            if (s && typeof s.block_time === 'number') seen.set(o.height, s.block_time);
          }
        }
        Object.values(o).forEach(walk);
      }
    };
    try { walk(JSON.parse(out)); } catch { /* a proof with no block JSON is not an error here */ }
  }
  return [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([height, time]) => ({ height, time }));
}

// Mean seconds per block across consecutive observed heights. Returns null for
// fewer than two blocks rather than a number nobody should trust.
export function meanInterval(blocks) {
  if (blocks.length < 2) return null;
  const per = [];
  for (let i = 1; i < blocks.length; i++) {
    per.push((blocks[i].time - blocks[i - 1].time) / (blocks[i].height - blocks[i - 1].height));
  }
  return { mean: per.reduce((a, x) => a + x, 0) / per.length, intervals: per.length, per };
}

// --------------------------------------------------------------------------
if (IS_MAIN && process.argv.includes('--selftest')) {
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };

  const w = windowSecs();
  probe(`the window is read from the zome, not from prose (${w.names.length} constant(s), min ${w.min}s)`,
    w.min === 3600 && w.names.length >= 3);

  // ⛔ THE ARM THAT DECIDES, and it needs no sample.
  probe(`Bitcoin's PERMITTED future drift (${BITCOIN_RULES.futureDriftSecs}s) EXCEEDS the window (${w.min}s) by ${(BITCOIN_RULES.futureDriftSecs / w.min).toFixed(2)}×`,
    BITCOIN_RULES.futureDriftSecs > w.min);
  probe('and a chain timestamp is NOT monotonic — MTP over 11 blocks permits a step backwards',
    BITCOIN_RULES.monotonic === false && BITCOIN_RULES.mtpWindow === 11);

  probe(`NTP clears the window by ${(w.min / NTP.typicalDispersionSecs).toExponential(1)}× typical and ${(w.min / NTP.pathologicalSecs).toFixed(0)}× even pathologically`,
    NTP.typicalDispersionSecs < w.min && NTP.pathologicalSecs < w.min);
  probe('and NTP is flagged as NOT measured here — the figure is the protocol\'s, not this tree\'s',
    NTP.measuredHere === false);

  // The empirical arm, and it must refuse to speak on a thin sample.
  const blocks = observedBlocks();
  probe(`the observed blocks come from the OTS proofs (${blocks.length} found)`, blocks.length >= 2);
  const mi = meanInterval(blocks);
  probe(`mean inter-block interval is of the WINDOW's order, not 60× inside it (${mi ? mi.mean.toFixed(1) : 'n/a'}s)`,
    mi !== null && mi.mean > 60);
  probe('a one-block sample yields null rather than a number', meanInterval(blocks.slice(0, 1)) === null);

  // ⛔ INDEPENDENCE: neither bound implies the other.
  probe('the two failures are INDEPENDENT — waiting for confirmations fixes granularity and not skew',
    BITCOIN_RULES.futureDriftSecs > w.min && (mi === null || mi.mean < BITCOIN_RULES.futureDriftSecs));

  console.log(bad === 0 ? '\nSELFTEST OK — 9 probes.' : `\nSELFTEST FAILED — ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
}

// --------------------------------------------------------------------------
if (IS_MAIN && !process.argv.includes('--selftest')) {
  console.log('anchor dispersion against the window it would anchor — row 8.93\'s named measurement');
  console.log('pre-registered dec5ada8…\n');

  const w = windowSecs();
  console.log('THE REQUIREMENT, read from dna/integrity/src/lib.rs and not from prose:');
  for (const [n, v] of w.names) console.log(`  ${n.padEnd(42)} ${v}s`);
  console.log(`  >>> the binding requirement is the SMALLEST window: ${w.min}s\n`);

  console.log('CANDIDATE A — NTP');
  console.log(`  typical dispersion   ${NTP.typicalDispersionSecs}s     clears ${w.min}s by ${(w.min / NTP.typicalDispersionSecs).toExponential(1)}×`);
  console.log(`  pathological         ${NTP.pathologicalSecs}s      clears ${w.min}s by ${(w.min / NTP.pathologicalSecs).toFixed(0)}×`);
  console.log('  >>> H3 HOLDS: NTP meets the requirement with room to spare.');
  console.log('  ⛔ NOT MEASURED HERE. No reading was taken on the pilot\'s machines; this is');
  console.log('     the protocol\'s own bound plus an operational figure, and 8.93 asked for a');
  console.log('     measurement. The NTP half is therefore still OWED as a measurement.\n');

  console.log('CANDIDATE B — a public-chain (Bitcoin) timestamp');
  const blocks = observedBlocks();
  const mi = meanInterval(blocks);
  console.log(`  B1 GRANULARITY, observed over ${blocks.length} block(s) from anchors/ (n = ${mi ? mi.intervals : 0} intervals):`);
  for (let i = 1; i < blocks.length; i++) {
    const dt = blocks[i].time - blocks[i - 1].time;
    const dh = blocks[i].height - blocks[i - 1].height;
    console.log(`       ${blocks[i - 1].height} → ${blocks[i].height}   +${String(dt).padStart(6)}s over ${String(dh).padStart(3)} block(s) = ${(dt / dh).toFixed(1)}s/block`);
  }
  if (mi) {
    console.log(`       mean ${mi.mean.toFixed(1)}s/block — the SAME ORDER as the ${w.min}s window`);
    console.log(`       >>> H1 HOLDS: a chain timestamp localises an event to ~${Math.round(mi.mean)}s,`);
    console.log(`           which is ${(w.min / mi.mean).toFixed(1)}× the window rather than well inside it.`);
  }
  console.log(`  B2 ⛔ PERMITTED SKEW — THE ARM THAT DECIDES, AND IT NEEDS NO SAMPLE:`);
  console.log(`       consensus permits a block timestamp up to +${BITCOIN_RULES.futureDriftSecs}s ahead of`);
  console.log(`       network-adjusted time, and requires only that it exceed the MEDIAN of the`);
  console.log(`       previous ${BITCOIN_RULES.mtpWindow} blocks — so it may also run BACKWARDS against its own`);
  console.log('       predecessor.');
  console.log(`       >>> H2 HOLDS: ${BITCOIN_RULES.futureDriftSecs}s is ${(BITCOIN_RULES.futureDriftSecs / w.min).toFixed(2)}× the ${w.min}s window.`);
  console.log('       A rate limit must hold against what the rules ALLOW, not against what a');
  console.log('       sample happened to show — so this is the finding and B1 is corroboration.\n');

  console.log('  H4 — THE TWO FAILURES ARE INDEPENDENT, which is why neither is repairable by');
  console.log('  patience: waiting for more confirmations narrows GRANULARITY and leaves the');
  console.log(`  +${BITCOIN_RULES.futureDriftSecs}s drift exactly where it was, and a tighter drift rule would leave the`);
  console.log('  ~10-minute block interval exactly where it is.\n');

  console.log('VERDICT, in 8.93\'s own form — an anchor\'s dispersion must beat the requirement:');
  // ⛔ EVERY ROW IS A MARGIN IN THE SAME DIRECTION — "how many times does this
  // dispersion fit inside the window" — because the first version of this table
  // printed granularity as `0.17× of 3600s`, which READS LIKE A PASS at a
  // glance while being the failing row. Mixing ratio directions inside one
  // verdict table is the shared-term equivocation row 8.95 names, in units.
  // A margin BELOW 1 means the dispersion exceeds the window outright.
  const margin = (d) => w.min / d;
  const row = (what, disp, verdict) => console.log(
    `  ${what.padEnd(24)} ${(margin(disp) >= 100 ? margin(disp).toExponential(1) : margin(disp).toFixed(1)).padStart(8)}× inside ${w.min}s   ${verdict}`);
  row('NTP (typical)', NTP.typicalDispersionSecs, 'PASSES');
  if (mi) row('chain, granularity', mi.mean, `FAILS — ${margin(mi.mean).toFixed(1)}× is the SAME ORDER, not "well inside"`);
  row('chain, permitted skew', BITCOIN_RULES.futureDriftSecs, 'FAILS BY RULE — below 1×, it EXCEEDS the window');
  console.log('');
  console.log('  ⛔ SO 8.93\'s "may not" IS A "DOES NOT", and the reason is structural rather');
  console.log('  than empirical: the standard fails in the world, which is the failure location');
  console.log('  8.93 imported from the geological aperture. A public-chain timestamp cannot');
  console.log(`  carry a ${w.min}s window at any confirmation depth.`);
  console.log('  ⛔ WHAT IS STILL OWED: the NTP half as an actual reading, and 8.93\'s `[D]` —');
  console.log('  whether §5.22\'s table RANKS its three repairs — which is H\'s and untouched.');
  process.exit(0);
}
