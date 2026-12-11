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
//   1. THE RESULT TYPES CARRY A WEIGHT, NOTHING ELSE. Every type reachable
//      from a share extern's return type may only hold the fields on the
//      allow-list below. A field whose name reads like an ORDER (rank, order,
//      index, position, sort, priority) or a VISIBILITY (visible, hidden,
//      shown, suppress, show, mute, block, filter) fails the gate — that is
//      the share trying to carry a decision it is forbidden to make.
//
//   2. NOTHING CONSUMES THE SHARE TO ORDER OR HIDE. Each share extern must
//      appear only as its own definition (no internal caller), and the result
//      types must not be an INPUT to any other function. A share that nothing
//      downstream reads cannot be the thing that reorders or suppresses a feed.
//      When a real consumer is added, this gate goes red and whoever adds it
//      must prove — here — that it only weights.
//
// ⛔ THE 2026-12-12 REPAIR, AND IT IS THE REASON THIS FILE IS SHAPED THIS WAY.
// The first version hard-coded TWO types: `CandidateShare` and
// `ConservedShareReport`. The share then grew — item 636 landed
// `get_engagement_share` and `get_weighted_share` (#733, 2026-12-09) with four
// more result types — and this gate went on passing while covering a third of
// what it claimed to guard. `rank` could have been added to `CandidateWeight`
// with CI green. That is `a-registry-gate-cannot-see-what-is-not-in-it`
// MEASURED ON THIS FILE, written the day after that lesson was recorded: the
// allow-list was a registry and nothing populated it.
//
// THE FIX IS THE ONE THAT LESSON PRESCRIBES — FEED THE REGISTRY MECHANICALLY.
// The gate now DISCOVERS the share surface from the source: every
// `#[hdk_extern]` whose name contains `share`, the type each one returns, and
// every struct reachable from those types by field. An allow-list entry is
// still required for each discovered type — but a type nobody registered is
// now a FAILURE naming itself, not an absence. The two directions are both
// guarded: discovery catches a type ADDED without registration, and the
// known-extern floor below catches an extern RENAMED out of discovery's reach.
//
// WHAT IT DOES NOT CHECK. It reads Rust textually. It cannot prove a future
// caller that legitimately takes the share uses it only to weight; it forces
// that caller to be declared and reviewed against 1.39, which is the point.
// ============================================================================
import { readFileSync } from 'node:fs';

const SELFTEST = process.argv.includes('--selftest');
const SRC = new URL('../dna/coordinator/src/lib.rs', import.meta.url).pathname;

// Every type reachable from a share extern's return type must appear here, and
// every field of it must be on its list. Adding a field is a 1.39 review.
const ALLOWED = {
  CandidateShare: new Set(['agent', 'share', 'has_gated_path', 'may_be_understated']),
  ConservedShareReport: new Set(['shares', 'converged', 'coverage_incomplete', 'pruned_mass']),
  // The h half (item 636, #733) — missing from this gate until 2026-12-12.
  CandidateEngagement: new Set(['agent', 'engagement', 'coverage_incomplete']),
  EngagementShareReport: new Set(['shares', 'coverage_incomplete']),
  // The combined weight w = λ·π + (1−λ)·h. `pi` and `h` are returned so a
  // reader can see what λ combined and dispute the method, not only the number.
  CandidateWeight: new Set(['agent', 'weight', 'pi', 'h', 'coverage_incomplete']),
  WeightedShareReport: new Set(['shares', 'lambda', 'coverage_incomplete']),
};

// The floor: discovery must still find these. An extern renamed out of the
// `share` pattern would otherwise shrink the gate's scope silently — the same
// blindness as an unregistered type, in the other direction.
const KNOWN_EXTERNS = ['get_conserved_share', 'get_engagement_share', 'get_weighted_share'];

const ORDER_WORDS = /^(rank|order|index|position|sort|priority|ordinal|seq|sequence)/i;
const VISIBILITY_WORDS = /(visib|hidden|^shown$|^show$|suppress|^mute$|^block$|^filter$|dedup|collapse)/i;

/** Fields of a struct as [name, type] pairs; null when the struct is absent. */
function fieldsOf(src, t) {
  const m = new RegExp(`pub struct ${t} \\{([\\s\\S]*?)\\n\\}`).exec(src);
  if (!m) return null;
  return [...m[1].matchAll(/pub (\w+)\s*:\s*([^,\n]+)/g)].map((x) => [x[1], x[2].trim()]);
}

/** Share externs, discovered: [extern name, returned type]. */
function shareExterns(src) {
  // ⛔ The parameter span excludes `{` rather than `)`: an extern taking a
  // unit or tuple payload — `(_p: ())` — contains a close-paren, and a
  // `[^)]*` span silently skipped such a function. That was a REAL hole in
  // discovery, found 2026-12-12 by the unregistered-extern selftest arm
  // failing to fire. A signature never contains `{` before its return type.
  return [...src.matchAll(/#\[hdk_extern\]\s*\npub fn (\w*share\w*)\s*\([^{]*?\)\s*->\s*ExternResult<(\w+)>/g)]
    .map((m) => [m[1], m[2]]);
}

/** Every struct reachable from `roots` by field type, roots included. */
function reachableTypes(src, roots) {
  const seen = new Set();
  const queue = [...roots];
  while (queue.length) {
    const t = queue.shift();
    if (seen.has(t)) continue;
    seen.add(t);
    const fields = fieldsOf(src, t);
    if (!fields) continue;
    for (const [, ty] of fields) {
      // Any capitalised identifier inside the field's type, e.g. Vec<CandidateShare>.
      for (const name of ty.match(/\b[A-Z]\w+\b/g) ?? []) {
        if (!seen.has(name) && fieldsOf(src, name)) queue.push(name);
      }
    }
  }
  return [...seen];
}

function check(src, label) {
  const errors = [];
  const externs = shareExterns(src);
  const found = externs.map(([n]) => n);

  // Discovery floor, both directions.
  for (const k of KNOWN_EXTERNS) {
    if (!found.includes(k)) {
      errors.push(`${k}: a known share extern is no longer discoverable — it was renamed, removed, or its signature changed, and this gate's scope shrank silently`);
    }
  }

  const types = reachableTypes(src, externs.map(([, t]) => t));
  for (const type of types) {
    const allow = ALLOWED[type];
    if (!allow) {
      errors.push(`${type}: a share result type reachable from a share extern is NOT REGISTERED in this gate — prove its fields carry no order or visibility (1.39), then add it to ALLOWED`);
      continue;
    }
    for (const [f] of fieldsOf(src, type)) {
      if (ORDER_WORDS.test(f)) errors.push(`${type}.${f}: field name reads as an ORDER; the share must not carry ordering (1.39)`);
      if (VISIBILITY_WORDS.test(f)) errors.push(`${type}.${f}: field name reads as a VISIBILITY flag; the share must not hide content (1.39)`);
      if (!allow.has(f)) errors.push(`${type}.${f}: field not on the weight-only allow-list — prove it carries no order/visibility, then add it to this gate`);
    }
  }
  // A registered type that no longer exists means the gate is guarding a ghost.
  for (const type of Object.keys(ALLOWED)) {
    if (!fieldsOf(src, type)) {
      errors.push(`${type}: registered in this gate but the struct is not in the source — it was renamed or removed without updating the gate`);
    }
  }

  // Usage checks run on a comment-stripped copy: documentation legitimately
  // names the functions and their types; only CODE references count.
  const code = src.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  // Each share extern must have exactly one occurrence: its definition.
  for (const name of found) {
    const defs = [...code.matchAll(new RegExp(`\\b${name}\\b`, 'g'))].length;
    if (defs !== 1) {
      errors.push(`${name} appears ${defs}× (expected 1, the definition): a caller now consumes the share — prove it only weights (1.39)`);
    }
  }
  // The result types must not be an INPUT to any other fn (only the extern returns them).
  for (const type of types) {
    const asInput = new RegExp(`fn [A-Za-z0-9_]+\\s*(?:<[^>]*>)?\\([^)]*\\b${type}\\b[^)]*\\)`, 'g');
    const hits = [...code.matchAll(asInput)].map((m) => m[0]);
    for (const h of hits) errors.push(`${type} is taken as a function input (${h.slice(0, 60)}…): a consumer reads the share — prove it only weights (1.39)`);
  }
  return errors;
}

if (SELFTEST) {
  // Prove the gate can fail: inject each forbidden form and confirm it fires.
  const base = readFileSync(SRC, 'utf8');
  // A whole new share extern + result type, registered nowhere. This is the
  // 2026-12-12 defect itself, and the arm that would have caught it.
  const unregistered = base + `
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct NoveltyShareReport {
    pub agent: AgentPubKey,
    pub novelty: f64,
}

#[hdk_extern]
pub fn get_novelty_share(_payload: ()) -> ExternResult<NoveltyShareReport> {
    unimplemented!()
}
`;
  const cases = [
    ['order field (π)', base.replace('pub may_be_understated: bool,', 'pub may_be_understated: bool,\n    pub rank: usize,')],
    ['visibility field (π)', base.replace('pub may_be_understated: bool,', 'pub may_be_understated: bool,\n    pub hidden: bool,')],
    ['order field (w)', base.replace('    pub pi: f64,', '    pub pi: f64,\n    pub sort_key: f64,')],
    ['visibility field (h)', base.replace('pub struct EngagementShareReport {', 'pub struct EngagementShareReport {\n    pub suppressed: bool,')],
    ['a consumer calls π', base + '\nfn feed_order() { let _ = get_conserved_share; }\n'],
    ['a consumer calls w', base + '\nfn feed_order() { let _ = get_weighted_share; }\n'],
    ['π result taken as input', base + '\nfn order_feed(_r: ConservedShareReport) {}\n'],
    ['w result taken as input', base + '\nfn order_feed(_r: WeightedShareReport) {}\n'],
    ['an UNREGISTERED share extern + type', unregistered],
    ['a share extern renamed out of discovery', base.replace('pub fn get_weighted_share(', 'pub fn get_combined_weight(')],
  ];
  let ok = true;
  for (const [name, mutated] of cases) {
    const errs = check(mutated, name);
    if (errs.length === 0) { console.error(`SELFTEST FAIL: "${name}" did not trip the gate`); ok = false; }
    else console.log(`selftest ok: "${name}" → ${errs.length} error(s)`);
  }
  // And the discovery itself is asserted, not assumed: a gate that found no
  // externs would pass every arm above for the wrong reason.
  const live = shareExterns(base).map(([n]) => n);
  for (const k of KNOWN_EXTERNS) {
    if (!live.includes(k)) { console.error(`SELFTEST FAIL: discovery missed ${k}`); ok = false; }
  }
  const covered = reachableTypes(base, shareExterns(base).map(([, t]) => t));
  for (const t of Object.keys(ALLOWED)) {
    if (!covered.includes(t)) { console.error(`SELFTEST FAIL: ${t} is registered but not reachable from any share extern — the gate's scope and its allow-list disagree`); ok = false; }
  }
  console.log(`selftest ok: discovery found ${live.length} share extern(s) covering ${covered.length} type(s): ${covered.join(', ')}`);
  if (check(base, 'clean').length !== 0) {
    console.error('SELFTEST FAIL: the real source is not clean');
    for (const e of check(base, 'clean')) console.error('  - ' + e);
    ok = false;
  } else console.log('selftest ok: the real source passes clean');
  process.exit(ok ? 0 : 1);
}

const errors = check(readFileSync(SRC, 'utf8'), 'live');
if (errors.length) {
  console.error('check-share-weights-only: the conserved share is trying to order or hide (1.39):');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log('check-share-weights-only: every discovered share extern is weight-only — no ordering, no visibility (1.39). OK');
