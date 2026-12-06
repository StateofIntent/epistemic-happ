#!/usr/bin/env node
// ============================================================================
// scripts/check-shared-magnitudes.mjs — docs/open-work.md row 8.52, the
// shared-value dimension §11.4's sort did not have.
//
// ZERO VARIANCE ACROSS INDEPENDENTLY NAMED SITES IS THE SIGNATURE OF COPYING,
// NOT OF SPECIFICATION. §11.4 sorted every named numeric constant in both zomes
// by what it BOUNDS — rate, size, cap, budget, trigger — and asked whether each
// derives itself. It never asked whether a value is SHARED with a sibling, and
// sharing is cheaper to check than derivation while pointing at the same thing:
// a magnitude repeated across independently named sites, with no composition and
// no derivation, is a copy, and a copy has ONE decision behind it however many
// constants carry it.
//
// WHAT "INDEPENDENTLY NAMED" EXCLUDES, AND THE DISTINCTION IS THE WHOLE POINT.
// §6 keeps the DHT-side and coordinator-side copies of each limit numerically
// identical ON PURPOSE, and `check-spec-drift.mjs` enforces that equality in
// both directions. That is equality ACROSS LAYERS. This script is about identity
// ACROSS ROWS, which nothing checked. So `CRITIQUE_WINDOW_SECS` in the
// coordinator and `CRITIQUE_WINDOW_SECS_VALIDATION` in the integrity zome are
// ONE quantity at two layers and are collapsed to one name here. Counting them
// as two would report the mirroring that another gate exists to require.
//
// WHY IT CAN GO RED, which `[M]`s of this shape usually cannot. The derivation
// question is unmechanisable — nothing can tell a derivation from a citation
// (8.45/8.49) — but sharing is a string-and-arithmetic fact. The groups below
// are what §11.4's table now records; if the code's sharing pattern moves, the
// document is stale and this exits non-zero. A fifth constant quietly taking the
// value 3600 is exactly the event the row is about, and it would go red.
//
// WHAT RED DOES NOT MEAN. Sharing is not a defect. Four rows legitimately may
// share a window, and two constants that both mean "a month" SHOULD be equal.
// Red means the DOCUMENT no longer describes the CODE.
// ---------------------------------------------------------------------------

import { readFileSync } from 'node:fs';

const FILES = [
  ['integrity', 'dna/integrity/src/lib.rs'],
  ['coordinator', 'dna/coordinator/src/lib.rs'],
];

// `const NAME: type = expr;` — numeric right-hand sides only, so the string and
// byte-slice constants beside them are skipped rather than filtered later.
const CONST = /^\s*(?:pub\s+)?const\s+([A-Z][A-Z0-9_]*)\s*:\s*(u\d+|i\d+|usize|f\d+)\s*=\s*([^;]+);/;

/** Is the right-hand side a composition rather than a bare magnitude?
 *
 *  THIS IS THE SECOND TELL AND IT IS INDEPENDENT OF THE FIRST. A constant
 *  written `7 * 24 * 3600` shows its reasoning — a week — where a bare `604800`
 *  shows none. §11.4's two least-queried positions were both compositions, so
 *  the column records this beside the share count rather than only the count. */
const isComposed = (expr) => /[*+\-/]/.test(expr.replace(/_/g, ''));

/** Evaluate a Rust numeric literal expression: digit separators, float suffixes,
 *  and the `*` compositions this codebase actually uses. Anything else returns
 *  null and is reported as unevaluated rather than guessed at. */
function evaluate(expr) {
  const cleaned = expr.replace(/_/g, '').replace(/\b(\d+(?:\.\d+)?)(?:f32|f64|u\d+|i\d+|usize)\b/g, '$1').trim();
  if (!/^[\d.\s*+\-/()]+$/.test(cleaned)) return null;
  try {
    const v = Function(`"use strict";return (${cleaned});`)();
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

/** One quantity, however many layers carry it. `_VALIDATION` is the integrity
 *  zome's suffix for its copy of a coordinator limit — see the header. */
const quantityName = (name) => name.replace(/_VALIDATION$/, '');

const found = new Map();   // quantity -> {expr, value, composed, sites[]}
const unevaluated = [];

for (const [layer, path] of FILES) {
  const lines = readFileSync(path, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const m = line.match(CONST);
    if (!m) return;
    const [, name, , expr] = m;
    const value = evaluate(expr);
    if (value === null) { unevaluated.push(`${name} (${layer}:${i + 1}) = ${expr.trim()}`); return; }
    const q = quantityName(name);
    const prev = found.get(q);
    if (prev) { prev.sites.push(`${layer}:${i + 1}`); return; }
    found.set(q, { expr: expr.trim(), value, composed: isComposed(expr), sites: [`${layer}:${i + 1}`] });
  });
}

// Group independently named quantities by magnitude.
const byValue = new Map();
for (const [q, info] of found) {
  if (!byValue.has(info.value)) byValue.set(info.value, []);
  byValue.get(info.value).push(q);
}
const shared = [...byValue.entries()]
  .filter(([, names]) => names.length > 1)
  .sort((a, b) => b[1].length - a[1].length || a[0] - b[0]);

// WHAT §11.4's TABLE NOW RECORDS. Each entry is a magnitude and the quantities
// that carry it, as measured on 2026-11-30. Red means the code moved.
const EXPECTED = [
  [3600, ['ANTIBODY_PATTERN_WINDOW_SECS', 'CRITIQUE_WINDOW_SECS', 'REINFORCEMENT_WINDOW_SECS', 'SYNAPTIC_LINK_WINDOW_SECS']],
  [20, ['ANTIBODY_PATTERN_MAX_PER_WINDOW', 'CRITIQUE_MAX_PER_WINDOW', 'DEFAULT_GROUNDING_MAX_DEPTH', 'SYNAPTIC_LINK_MAX_PER_WINDOW']],
  [100, ['MAX_ATTESTATION_SEARCH_NODES', 'MAX_GROUNDING_SEARCH_NODES']],
  [256, ['MAX_PAST_CONE', 'MAX_SETTLEMENT_INPUTS']],
  [512, ['HRR_DIM', 'MAX_NEIGHBORHOOD_CRITIQUES']],
  [200, ['FALLBACK_SCAN_CAP', 'SHARE_MAX_ITER']],
  [2592000, ['ATTESTATION_GRANT_MIN_TENURE_SECS', 'CONDUCTANCE_HALF_LIFE_SECS']],
];

const fmt = (n) => (Number.isInteger(n) ? n.toLocaleString('en-US') : String(n));

console.log(`${found.size} independently named numeric constants across both zomes`
  + ` (layer copies collapsed), ${shared.length} magnitudes carried by more than one.`);
console.log('');
console.log('  magnitude         n  written    quantities');
for (const [value, names] of shared) {
  const composed = names.filter((n) => found.get(n).composed).length;
  const written = composed === names.length ? 'composed' : composed === 0 ? 'bare' : `${composed}/${names.length} composed`;
  console.log(`  ${fmt(value).padStart(13)}  ${String(names.length).padStart(2)}  ${written.padEnd(9)}  ${names.sort().join(', ')}`);
}
console.log('');

if (unevaluated.length) {
  console.log(`${unevaluated.length} constant(s) could not be evaluated and are NOT counted — named, not filtered:`);
  for (const u of unevaluated) console.log(`  ${u}`);
  console.log('');
}

// --- the gate -------------------------------------------------------------
const actual = new Map(shared.map(([v, names]) => [v, [...names].sort().join(',')]));
const expected = new Map(EXPECTED.map(([v, names]) => [v, [...names].sort().join(',')]));
const problems = [];
for (const [v, names] of expected) {
  if (!actual.has(v)) problems.push(`§11.4 records ${fmt(v)} as shared by ${names}; no magnitude is shared now.`);
  else if (actual.get(v) !== names) problems.push(`§11.4 records ${fmt(v)} shared by ${names}; the code now has ${actual.get(v)}.`);
}
for (const [v, names] of actual) {
  if (!expected.has(v)) problems.push(`${fmt(v)} is shared by ${names} and §11.4 does not record it.`);
}

if (problems.length === 0) {
  console.log(`OK — every shared magnitude matches what SPEC §11.4 records (${expected.size} groups).`);
  process.exit(0);
}
console.log(`${problems.length} DISAGREEMENT(S) BETWEEN THE CODE AND SPEC §11.4:`);
console.log('');
for (const p of problems) console.log(`  - ${p}`);
console.log('');
console.log('Sharing is not a defect: four rows may legitimately share a window, and');
console.log('two constants that both mean "a month" SHOULD be equal. What this says');
console.log('is that §11.4 no longer describes the code — either a constant moved, or');
console.log('a new one quietly took a magnitude that already had a decision behind it.');
process.exit(1);
