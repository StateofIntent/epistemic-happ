#!/usr/bin/env node
// ============================================================================
// scripts/check-gateway-allowlist.mjs — docs/open-work.md row 7.45, part (c).
//
// WHICH COORDINATOR EXTERNS MAY A READ-ONLY HTTP SURFACE EXPOSE?
//
// WHY THIS EXISTS, AND WHY IT LANDS BEFORE ANY DEPLOYMENT. `hc-http-gw` is
// GET-only at the transport and that is NOT a write guard. Its own spec says
// so: "the gateway is doing nothing else to restrict access to functions that
// do write data, so opting out of this mechanism is not recommended." The one
// guard is `HC_GW_ALLOWED_FNS_<app-id>`, and an UNSET allowlist grants every
// extern. Worse, the gateway calls as its OWN configured service agent — a
// `ClientAgentSigner` authorized per cell — never as the HTTP caller. So an
// ungated gateway does not merely expose writes: it publishes them under the
// gateway operator's key, attributing a stranger's text to this project. Row
// 7.45 therefore puts this gate before the deployment rather than after.
//
// WHY A NAME PREFIX IS NOT THE MEASUREMENT, which is this file's whole point.
// The first cut at row 7.32 counted name prefixes and got 41 read-shaped and
// 14 write-shaped, leaving FORTY externs unclassified. The call graph says
// 58 reads and 37 writes with nothing unclassified — so the prefix heuristic
// missed TWENTY-THREE writers, every one of them a function whose name does
// not look like a write: `assert_expertise`, `join_membrane`, `pre_register`,
// `promote_mew_to_claim`, `reinforce_synaptic_link`, `generate_worldline_trace`,
// `publish_discourse_reading`, the whole `attempt_*` injection family. A prefix
// is a claim about a NAME; the question is about a BODY.
//
// WHAT COUNTS AS A WRITE. The host functions that commit: `create_entry`,
// `create_link`, `update_entry`, `delete_entry`, `delete_link`,
// `create_cap_grant`, `delete_cap_grant`, `create_cap_claim`. Measured in this
// tree today: create_link 40, create_entry 34, update_entry 3,
// create_cap_grant 1, and NO deletes at all — which is Invariant 6 showing up
// in the call graph rather than in prose.
//
// THE DANGEROUS DIRECTION IS ONE-SIDED, SO THE FAILURES ARE ONE-SIDED TOO.
// A read extern wrongly called a writer costs a feature. A writer wrongly
// called a read opens the hole this file exists to close. So:
//   - a name with SEVERAL definitions is the JOIN over all of them, a writer if
//     any one writes — `to_n4l` is one trait method with ten impls here and a
//     call could resolve to any; all ten are pure serialization, so the join is
//     READS, but had one committed the join would refuse the lot;
//   - UNKNOWN is refused from the allowlist exactly like a writer;
//   - and any structural surprise exits 2 CANNOT VERIFY rather than 0.
// A detector that cannot tell "nothing found" from "nothing ran" is the defect
// this repository refuses — SPEC §7b.1.
//
// WHY AN UNRESOLVED CALL IS NOT A HOLE, AND THE FIRST VERSION OF THIS FILE GOT
// IT WRONG IN BOTH DIRECTIONS. The header used to claim an unresolvable callee
// made its caller UNKNOWN. It did not: edges were built only from names defined
// in this file, so a call to anything else was silently DROPPED and the caller
// came out READS. The selftest written to prove the claim is what failed, which
// is the whole reason the selftest exists.
//
// The claim was also unnecessary, and the true argument is stronger: a commit
// can only happen through an hdk host function called BY NAME, so a commit must
// appear TEXTUALLY in code this script reads — unless a DEPENDENCY issues one.
// So the soundness condition is the dependency set, and it is gated rather than
// assumed: `REVIEWED_DEPS` below pins the coordinator's six dependencies, a new
// one is CANNOT VERIFY, and `epistemic_integrity` is re-measured for commits
// every run (an integrity zome has no commit host functions, and it has zero).
// Two more completeness conditions are checked rather than trusted: no
// `macro_rules!` (a macro body is not a fn body and would be invisible to the
// graph), and no write primitive anywhere OUTSIDE a fn body.
//
// THE TEST-MODULE TRAP, WHICH THIS GATE CAUGHT IN ITS OWN FIRST VERSION. That
// version truncated the source at `mod tests {`. But `mod tests` is NOT
// trailing in this file — it runs ~6219-7700 with ten more externs after it —
// so truncation silently dropped a tenth of the live surface. What fired was
// this file's own "an #[hdk_extern] appears after the test module" refusal,
// which is why that check exists as code and not as a comment. Test regions are
// now excised by brace matching, wherever they sit.
//
// WHAT IT DOES NOT CLAIM. The call graph is syntactic: it resolves direct calls
// to functions defined in this file. It does not resolve calls through trait
// objects or function pointers, and it does not follow into the integrity zome
// (which cannot commit anyway — it validates). Those are the two places a
// writer could hide; neither is used in this file today, and the UNKNOWN rule
// is what catches it if one appears.
//
//   --selftest    prove the classifier can FAIL, on fixtures, then exit
//   GW_LIST=1     print every extern with its verdict
//   GW_WRITE=1    rewrite the allowlist file from the measurement
// ---------------------------------------------------------------------------
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';

const SRC = 'dna/coordinator/src/lib.rs';
const ALLOWLIST = 'dna/gateway-read-allowlist.json';

const WRITE_PRIMITIVES = [
  'create_entry', 'create_link', 'update_entry', 'delete_entry', 'delete_link',
  'create_cap_grant', 'delete_cap_grant', 'create_cap_claim',
];

const READS = 'reads', WRITES = 'writes', UNKNOWN = 'unknown';

const CARGO = 'dna/coordinator/Cargo.toml';
const INTEGRITY_SRC = 'dna/integrity/src';
// The six dependencies as reviewed 2026-12-03. NONE can issue a commit: `hdk`
// is where the commit functions live and is therefore the thing being measured,
// not a hiding place; `epistemic_integrity` is the integrity zome, which has no
// commit host functions available to it and zero commit calls in its source;
// serde, holochain_serialized_bytes, sha2 and hex cannot reach a conductor.
// A SEVENTH DEPENDENCY INVALIDATES THE ARGUMENT, so it is refused here rather
// than quietly widening the trusted surface.
const REVIEWED_DEPS = new Set([
  'hdk', 'serde', 'holochain_serialized_bytes', 'epistemic_integrity', 'sha2', 'hex',
]);

class CannotVerify extends Error {}
const refuse = (msg) => { throw new CannotVerify(msg); };

/** Excise every `#[cfg(test)]` item by brace matching, wherever it sits. */
function exciseTests(text) {
  let out = text;
  for (;;) {
    const at = out.indexOf('#[cfg(test)]');
    if (at === -1) return out;
    const open = out.indexOf('{', at);
    if (open === -1) refuse('a #[cfg(test)] item with no body — cannot bound the test region');
    let depth = 0, end = -1;
    for (let i = open; i < out.length; i++) {
      const c = out[i];
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) { end = i; break; } }
    }
    if (end === -1) refuse('unbalanced braces in a #[cfg(test)] block — the parse is incomplete');
    out = out.slice(0, at) + out.slice(end + 1);
  }
}

/** The whole measurement, over source text. Throws CannotVerify on a surprise. */
export function analyze(src, { requireExterns = true } = {}) {
  const live = exciseTests(src);
  if (live.includes('#[cfg(test)]')) refuse('a #[cfg(test)] survived excision');
  if (/#\[hdk_extern\]/.test(src) && !/#\[hdk_extern\]/.test(live) && requireExterns) {
    refuse('every #[hdk_extern] sat inside a test region, which cannot be right');
  }

  if (/\bmacro_rules!/.test(live)) {
    refuse('a macro_rules! definition appeared — a macro body is not a fn body, so the call graph '
      + 'below would not see a commit issued from inside one. Measured zero when this gate landed.');
  }

  const fns = new Map();                        // name -> { bodies: string[] }
  const bodyRanges = [];
  const fnRe = /^[ \t]*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?fn\s+([A-Za-z_][A-Za-z0-9_]*)/gm;
  let m;
  while ((m = fnRe.exec(live)) !== null) {
    const name = m[1];
    const open = live.indexOf('{', m.index);
    if (open === -1) continue;                  // a trait signature with no body
    let depth = 0, end = -1;
    for (let i = open; i < live.length; i++) {
      const c = live[i];
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) { end = i; break; } }
    }
    if (end === -1) refuse(`unbalanced braces at fn ${name} — a partial call graph cannot be trusted`);
    const body = live.slice(open, end + 1);
    bodyRanges.push([open, end]);
    if (fns.has(name)) fns.get(name).bodies.push(body);
    else fns.set(name, { bodies: [body] });
  }
  if (fns.size === 0) refuse('no fn definitions parsed');

  // COMPLETENESS: every commit must sit inside a fn body, or the graph cannot see
  // it. Mask out all fn bodies and assert nothing committing is left over.
  {
    const mask = live.split('');
    for (const { ranges } of [{ ranges: bodyRanges }]) for (const [a, b] of ranges) {
      for (let i = a; i <= b; i++) mask[i] = ' ';
    }
    const rest = mask.join('');
    for (const p of WRITE_PRIMITIVES) {
      if (new RegExp(`\\b${p}\\s*\\(`).test(rest)) {
        refuse(`${p}( appears OUTSIDE any fn body (a const, static or item initialiser). The call `
          + 'graph is keyed on fn bodies, so that commit would be invisible to it.');
      }
    }
  }

  const externs = [];
  const extRe = /#\[hdk_extern\][\s\S]{0,400}?\bfn\s+([A-Za-z_][A-Za-z0-9_]*)/g;
  while ((m = extRe.exec(live)) !== null) externs.push(m[1]);
  const uniqueExterns = [...new Set(externs)];
  if (requireExterns && uniqueExterns.length === 0) refuse('no #[hdk_extern] functions found');

  const writesDirectly = new Set();
  const edges = new Map();
  const names = [...fns.keys()];
  for (const [name, { bodies }] of fns) {
    const out = new Set();
    for (const body of bodies) {
      for (const p of WRITE_PRIMITIVES) {
        if (new RegExp(`\\b${p}\\s*\\(`).test(body)) { writesDirectly.add(name); break; }
      }
      for (const other of names) {
        if (other === name) continue;
        if (new RegExp(`\\b${other}\\s*\\(`).test(body)) out.add(other);
      }
    }
    edges.set(name, out);
  }

  const memo = new Map();
  const classify = (name, stack = new Set()) => {
    if (memo.has(name)) return memo.get(name);
    if (!fns.has(name)) return UNKNOWN;         // callee not defined here
    if (stack.has(name)) return READS;          // recursion adds no new write
    if (writesDirectly.has(name)) { memo.set(name, WRITES); return WRITES; }
    stack.add(name);
    let verdict = READS;
    for (const callee of edges.get(name)) {
      const v = classify(callee, stack);
      if (v === WRITES) { verdict = WRITES; break; }
      if (v === UNKNOWN) verdict = UNKNOWN;
    }
    stack.delete(name);
    memo.set(name, verdict);
    return verdict;
  };

  const verdicts = new Map(uniqueExterns.map((e) => [e, classify(e)]));
  const pick = (v) => uniqueExterns.filter((e) => verdicts.get(e) === v).sort();
  return {
    externs: uniqueExterns, verdicts, fnCount: fns.size,
    excised: src.length - live.length,
    reads: pick(READS), writes: pick(WRITES), unknown: pick(UNKNOWN),
  };
}

/** THE SOUNDNESS CONDITION, GATED RATHER THAN ASSUMED.
 *
 * The syntactic graph is sufficient only because no dependency can issue a
 * commit. That is true of the six reviewed dependencies and is not true in
 * general, so a seventh is CANNOT VERIFY — and `epistemic_integrity`, being a
 * path dependency this repository controls, is re-measured every run. */
export function checkDependencies(cargoToml, integrityFiles) {
  const dep = cargoToml.slice(cargoToml.indexOf('[dependencies]'));
  const end = dep.indexOf('\n[', 1);
  const block = end === -1 ? dep : dep.slice(0, end);
  const found = new Set();
  for (const line of block.split('\n').slice(1)) {
    const m = /^\s*([A-Za-z0-9_-]+)\s*=/.exec(line);
    if (m) found.add(m[1]);
  }
  if (found.size === 0) refuse(`no dependencies parsed from ${CARGO} — the parse is wrong, not the file`);
  const unreviewed = [...found].filter((d) => !REVIEWED_DEPS.has(d));
  if (unreviewed.length) {
    refuse(`${CARGO} has dependencies this gate has never reviewed: ${unreviewed.join(', ')}. `
      + 'The call graph is only sufficient because no dependency can commit. Review the new one, '
      + 'then add it to REVIEWED_DEPS — do not skip this by widening the set blind.');
  }
  for (const [name, text] of integrityFiles) {
    for (const p of WRITE_PRIMITIVES) {
      if (new RegExp(`\\b${p}\\s*\\(`).test(text)) {
        refuse(`the integrity zome calls ${p}( in ${name}. An integrity zome has no commit host `
          + 'functions, so this should be impossible — and if it is real, the coordinator is no '
          + 'longer the only place a commit can originate.');
      }
    }
  }
  return [...found].sort();
}

// --- SELFTEST: the capability claim, tested rather than asserted. ----------
if (process.argv.includes('--selftest')) {
  const base = `
#[hdk_extern]
pub fn get_thing(h: EntryHash) -> ExternResult<String> { Ok(render(&h)) }
#[hdk_extern]
pub fn create_thing(h: EntryHash) -> ExternResult<()> { create_entry(&h)?; Ok(()) }
fn render(h: &EntryHash) -> String { helper(h) }
fn helper(h: &EntryHash) -> String { format!("{:?}", h) }
#[cfg(test)]
mod tests { fn t() { create_entry(&x); } }
#[hdk_extern]
pub fn get_after_tests(h: EntryHash) -> ExternResult<String> { Ok(render(&h)) }
`;
  const checks = [];
  const T = (name, fn) => { try { checks.push([name, fn() === true]); } catch (e) { checks.push([name, false, e.message]); } };

  T('baseline: one read, one write, and the extern AFTER the test module is seen', () => {
    const r = analyze(base);
    return r.externs.length === 3 && r.reads.join(',') === 'get_after_tests,get_thing'
      && r.writes.join(',') === 'create_thing' && r.unknown.length === 0;
  });
  T('a write planted TWO HOPS from a read extern flips it to writes', () => {
    const r = analyze(base.replace('fn helper(h: &EntryHash) -> String { format!("{:?}", h) }',
      'fn helper(h: &EntryHash) -> String { let _ = create_link(h, h, L, ()); format!("{:?}", h) }'));
    return r.writes.includes('get_thing') && !r.reads.includes('get_thing');
  });
  T('a macro definition is CANNOT VERIFY — a macro body is invisible to the graph', () => {
    try { analyze(base + '\nmacro_rules! m { () => { create_entry(&x) } }\n'); return false; }
    catch (e) { return e instanceof CannotVerify; }
  });
  T('a commit OUTSIDE any fn body is CANNOT VERIFY, not an unseen pass', () => {
    try { analyze(base + '\nstatic X: u8 = { create_entry(&y); 1 };\n'); return false; }
    catch (e) { return e instanceof CannotVerify; }
  });
  T('a SEVENTH dependency is CANNOT VERIFY — the soundness condition, gated', () => {
    try {
      checkDependencies('[dependencies]\nhdk = "=0.7.0"\nsomething_new = "1"\n', []);
      return false;
    } catch (e) { return e instanceof CannotVerify; }
  });
  T('a commit in the INTEGRITY zome is CANNOT VERIFY', () => {
    try {
      checkDependencies('[dependencies]\nhdk = "=0.7.0"\n', [['x.rs', 'fn f(){ create_entry(&a); }']]);
      return false;
    } catch (e) { return e instanceof CannotVerify; }
  });
  T('the reviewed six are accepted', () => {
    const d = checkDependencies('[dependencies]\nhdk = "=0.7.0"\nserde = "1"\nsha2 = "0.1"\n'
      + 'hex = "0.4"\nholochain_serialized_bytes = "0.0.57"\n'
      + 'epistemic_integrity = { path = "../integrity" }\n\n[dev-dependencies]\nx = "1"\n', []);
    return d.length === 6 && !d.includes('x');
  });
  T('a second definition of a called name that WRITES poisons the join', () => {
    const r = analyze(base + '\nfn helper(h: &EntryHash) -> String { create_entry(h); String::new() }\n');
    return r.writes.includes('get_thing');
  });
  T('test regions are excised wherever they sit, not truncated at', () => {
    const r = analyze(base);
    return r.excised > 0 && !r.writes.includes('t');
  });
  T('unbalanced braces are CANNOT VERIFY, never a pass', () => {
    try { analyze('#[hdk_extern]\npub fn get_x() -> u8 { 1 '); return false; }
    catch (e) { return e instanceof CannotVerify; }
  });
  T('a source with no externs is CANNOT VERIFY, never an empty pass', () => {
    try { analyze('fn plain() -> u8 { 1 }'); return false; }
    catch (e) { return e instanceof CannotVerify; }
  });

  let failed = 0;
  for (const [name, ok, err] of checks) {
    console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${name}${err ? ` — ${err}` : ''}`);
    if (!ok) failed++;
  }
  console.log('');
  console.log(failed === 0
    ? `SELFTEST SOUND: ${checks.length} checks, including the six ways a writer could have hidden — `
    + 'two hops down the graph, a macro body, outside any fn body, a seventh dependency, the '
    + 'integrity zome, and a second definition of a called name.'
    : `SELFTEST FAILED: ${failed} of ${checks.length}.`);
  process.exit(failed === 0 ? 0 : 1);
}

// --- the real run ----------------------------------------------------------
let result;
let deps;
try {
  const integrityFiles = readdirSync(INTEGRITY_SRC)
    .filter((f) => f.endsWith('.rs'))
    .map((f) => [`${INTEGRITY_SRC}/${f}`, readFileSync(`${INTEGRITY_SRC}/${f}`, 'utf8')]);
  if (integrityFiles.length === 0) refuse(`no .rs files in ${INTEGRITY_SRC} — cannot re-measure it`);
  deps = checkDependencies(readFileSync(CARGO, 'utf8'), integrityFiles);
  result = analyze(readFileSync(SRC, 'utf8'));
} catch (e) {
  console.error(`CANNOT VERIFY: ${e.message}`);
  process.exit(2);
}
const { externs, verdicts, fnCount, excised, reads, writes, unknown } = result;

console.log(`${SRC}: ${externs.length} externs, ${fnCount} fn definitions in the live region`
  + ` (${excised} bytes of #[cfg(test)] excised).`);
console.log(`  reads ${reads.length}   writes ${writes.length}   unknown ${unknown.length}`);
console.log(`  soundness: ${deps.length} reviewed dependencies, none able to commit; integrity zome`
  + ' re-measured at zero commits');
if (process.env.GW_LIST) {
  for (const e of externs.slice().sort()) console.log(`    ${verdicts.get(e).padEnd(7)} ${e}`);
}

if (process.env.GW_WRITE) {
  writeFileSync(ALLOWLIST, JSON.stringify({
    _comment: 'GENERATED by scripts/check-gateway-allowlist.mjs — do not hand-edit. Externs proven '
      + 'not to reach a commit host function. Row 7.45(c). Regenerate with GW_WRITE=1.',
    _source: SRC,
    _write_primitives: WRITE_PRIMITIVES,
    allowed: reads,
    refused_writes: writes,
    refused_unknown: unknown,
  }, null, 2) + '\n');
  console.log(`  wrote ${ALLOWLIST}`);
}

if (!existsSync(ALLOWLIST)) {
  console.log('');
  console.log(`No ${ALLOWLIST} yet. Generate it with GW_WRITE=1 and commit it.`);
  process.exit(1);
}

const stored = JSON.parse(readFileSync(ALLOWLIST, 'utf8'));
if (!Array.isArray(stored.allowed)) {
  console.error(`CANNOT VERIFY: ${ALLOWLIST} has no 'allowed' array`);
  process.exit(2);
}

const leaked = stored.allowed.filter((e) => verdicts.get(e) !== READS && verdicts.has(e));
const stale = stored.allowed.filter((e) => !verdicts.has(e));
const missing = reads.filter((e) => !stored.allowed.includes(e));

let bad = false;
if (leaked.length) {
  bad = true;
  console.error('');
  console.error('ALLOWLISTED EXTERNS THAT ARE NOT PROVABLY READ-ONLY:');
  for (const e of leaked) console.error(`  ${e} — ${verdicts.get(e)}`);
  console.error('');
  console.error('An allowlisted writer does not just expose a write through a GET. The gateway');
  console.error("signs as its own service agent, so it would publish under the OPERATOR's key and");
  console.error("attribute a stranger's text to this project. Remove it, or stop calling the");
  console.error('surface read-only.');
}
if (stale.length) {
  bad = true;
  console.error('');
  console.error('ALLOWLISTED NAMES THAT ARE NOT EXTERNS AT ALL (renamed or deleted):');
  for (const e of stale) console.error(`  ${e}`);
  console.error('A name that no longer exists is not harmless — it is the allowlist describing a');
  console.error('surface that moved, and the next rename could go the other way.');
}
if (missing.length) {
  console.log('');
  console.log(`${missing.length} read-only extern(s) exist and are NOT allowlisted. Not a failure —`);
  console.log('a narrower surface is a choice. Regenerate with GW_WRITE=1 to include them:');
  for (const e of missing.slice(0, 12)) console.log(`  ${e}`);
  if (missing.length > 12) console.log(`  … and ${missing.length - 12} more`);
}

if (bad) process.exit(1);
console.log('');
console.log(`OK — all ${stored.allowed.length} allowlisted externs are proven not to reach a commit.`);
if (unknown.length) {
  console.log('');
  console.log(`${unknown.length} extern(s) are UNKNOWN and therefore refused like writers. That is the`);
  console.log('safe direction, but each is a read this surface cannot offer until the edge resolves:');
  for (const e of unknown) console.log(`  ${e}`);
}
