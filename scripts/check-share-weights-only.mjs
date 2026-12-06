#!/usr/bin/env node
// ============================================================================
// scripts/check-share-weights-only.mjs — open-work 1.39, the enforcing check.
//
// THE DECISION IT GUARDS. 1.39: the conserved share collapses VOICES only — it
// weights how much a voice counts in a reader's lens. It never orders a feed
// and never hides content. That is a property of how the share may be SHAPED
// and USED, and a comment asserting it is not enforcement: the day someone adds
// a `rank` field to the result, or sorts a feed by the share, the comment still
// reads true and the invariant is gone.
//
// So this gate makes the shape and the usage checkable, mechanically:
//
//   1. THE RESULT TYPES CARRY A WEIGHT, NOTHING ELSE. `CandidateShare` and
//      `ConservedShareReport` may only hold the fields on the allow-list below.
//      A field whose name reads like an ORDER (rank, order, index, position,
//      sort, priority) or a VISIBILITY (visible, hidden, shown, suppress, show,
//      mute, block, filter) fails the gate — that is the share trying to carry
//      a decision it is forbidden to make.
//
//   2. NOTHING CONSUMES THE SHARE TO ORDER OR HIDE. `get_conserved_share` must
//      appear only as its own definition (no internal caller), and the result
//      types must not be an INPUT to any other function. A share that nothing
//      downstream reads cannot be the thing that reorders or suppresses a feed.
//      When a real consumer is added, this gate goes red and whoever adds it
//      must prove — here — that it only weights.
//
// WHAT IT DOES NOT CHECK. It reads Rust textually. It cannot prove a future
// caller that legitimately takes the share uses it only to weight; it forces
// that caller to be declared and reviewed against 1.39, which is the point.
// ============================================================================
import { readFileSync } from 'node:fs';

const SELFTEST = process.argv.includes('--selftest');
const SRC = new URL('../dna/coordinator/src/lib.rs', import.meta.url).pathname;

const ALLOWED = {
  CandidateShare: new Set(['agent', 'share', 'has_gated_path', 'may_be_understated']),
  ConservedShareReport: new Set(['shares', 'converged', 'coverage_incomplete', 'pruned_mass']),
};
const ORDER_WORDS = /^(rank|order|index|position|sort|priority|ordinal|seq|sequence)/i;
const VISIBILITY_WORDS = /(visib|hidden|^shown$|^show$|suppress|^mute$|^block$|^filter$|dedup|collapse)/i;

function fieldsOf(src, t) {
  const m = new RegExp(`pub struct ${t} \\{([\\s\\S]*?)\\n\\}`).exec(src);
  if (!m) return null;
  return [...m[1].matchAll(/pub (\w+)\s*:/g)].map((x) => x[1]);
}

function check(src, label) {
  const errors = [];
  for (const [type, allow] of Object.entries(ALLOWED)) {
    const fields = fieldsOf(src, type);
    if (!fields) {
      errors.push(`${type}: struct not found — the share result type was renamed or removed without updating this gate`);
      continue;
    }
    for (const f of fields) {
      if (ORDER_WORDS.test(f)) errors.push(`${type}.${f}: field name reads as an ORDER; the share must not carry ordering (1.39)`);
      if (VISIBILITY_WORDS.test(f)) errors.push(`${type}.${f}: field name reads as a VISIBILITY flag; the share must not hide content (1.39)`);
      if (!allow.has(f)) errors.push(`${type}.${f}: field not on the weight-only allow-list — prove it carries no order/visibility, then add it to this gate`);
    }
  }
  // Usage checks run on a comment-stripped copy: documentation legitimately
  // names the function and its types; only CODE references count.
  const code = src.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  // get_conserved_share must have exactly one occurrence (its definition,
  // `pub fn get_conserved_share`) — no internal consumer.
  const defs = [...code.matchAll(/\bget_conserved_share\b/g)].length;
  if (defs !== 1) {
    errors.push(`get_conserved_share appears ${defs}× (expected 1, the definition): a caller now consumes the share — prove it only weights (1.39)`);
  }
  // The result types must not be an INPUT to any other fn (only the extern returns them).
  for (const type of Object.keys(ALLOWED)) {
    const asInput = new RegExp(`fn [A-Za-z0-9_]+\\s*(?:<[^>]*>)?\\([^)]*\\b${type}\\b[^)]*\\)`, 'g');
    const hits = [...code.matchAll(asInput)].map((m) => m[0]);
    for (const h of hits) errors.push(`${type} is taken as a function input (${h.slice(0, 60)}…): a consumer reads the share — prove it only weights (1.39)`);
  }
  return errors;
}

if (SELFTEST) {
  // Prove the gate can fail: inject each forbidden form and confirm it fires.
  const base = readFileSync(SRC, 'utf8');
  const cases = [
    ['order field', base.replace('pub may_be_understated: bool,', 'pub may_be_understated: bool,\n    pub rank: usize,')],
    ['visibility field', base.replace('pub may_be_understated: bool,', 'pub may_be_understated: bool,\n    pub hidden: bool,')],
    ['a consumer calls it', base + '\nfn feed_order() { let _ = get_conserved_share; }\n'],
    ['result taken as input', base + '\nfn order_feed(_r: ConservedShareReport) {}\n'],
  ];
  let ok = true;
  for (const [name, mutated] of cases) {
    const errs = check(mutated, name);
    if (errs.length === 0) { console.error(`SELFTEST FAIL: "${name}" did not trip the gate`); ok = false; }
    else console.log(`selftest ok: "${name}" → ${errs.length} error(s)`);
  }
  if (check(base, 'clean').length !== 0) { console.error('SELFTEST FAIL: the real source is not clean'); ok = false; }
  else console.log('selftest ok: the real source passes clean');
  process.exit(ok ? 0 : 1);
}

const errors = check(readFileSync(SRC, 'utf8'), 'live');
if (errors.length) {
  console.error('check-share-weights-only: the conserved share is trying to order or hide (1.39):');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log('check-share-weights-only: the conserved share is weight-only — no ordering, no visibility (1.39). OK');
