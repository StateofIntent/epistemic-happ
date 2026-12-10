#!/usr/bin/env node
// ============================================================================
// scripts/check-spec-drift.mjs — does SPEC.md §10 still list the functions
// that actually exist?
//
// WHY THIS EXISTS. `SPEC.md` is a hand-maintained snapshot of the commit named
// at its own top, and §11 says so. That is honest, and it is also the exact
// arrangement in which a document drifts: nothing fails when a function is
// added, renamed or deleted and the specification is not touched. This
// repository has now corrected the same class of defect by hand three times in
// one day — a §2.3 claim of a security property the code does not provide, and
// two changelog entries asserting a past that had stopped being true — each
// found by somebody reading carefully, and nothing preventing a recurrence.
// This converts the narrowest slice of that into something CI notices.
//
// WHAT IT CHECKS, AND NOTHING MORE. That the set of `#[hdk_extern]` functions
// in the coordinator zome equals the set of functions listed in §10's tables.
// Both directions matter and they fail differently:
//
//   An extern missing from §10 is an undocumented protocol surface — a call a
//   client can make that the specification does not admit exists.
//
//   A §10 row with no extern behind it is worse, because it is a specification
//   describing something that cannot be called. An implementer building
//   against it writes code against a function that is not there.
//
// WHAT IT DOES NOT CHECK, stated here because the gap is larger than the
// check. §10 is a name-and-signature reference; most of `SPEC.md` is MUST and
// SHOULD rules about validation. **One of those rules is now checked** — §5.2's
// author binding, below — and the rest are not: §5.1, §5.3 and every per-type
// rule in §2 remain prose. A green run means the function list agrees and that
// one rule holds. It does not mean the specification is verified, and this file
// must not be cited as if it did — that would be the same shape of overclaim
// §2.3 was just corrected for.
//
// WHY IT READS TABLES AND NOT EVERY BACKTICK. §10's normative content is its
// `| Function | Payload | Returns |` tables. Its prose legitimately names
// things that are not externs: HDK builtins (`get_links`), admin calls
// (`update_coordinators`), and — the case that matters — functions that were
// specified once and REMOVED, which §10 records rather than deleting. Scraping
// every backtick would flag that honesty as drift and push the document toward
// forgetting its own history, so the parser reads rows and leaves prose alone.
//
// ----------------------------------------------------------------------------
// AND SINCE THIS FILE ALREADY HAS THE EXTERN SET, IT ALSO COUNTS THE SURFACE.
//
// README.md §9 tracks how many coordinator functions the UI actually calls.
// That ratio has been wrong at least three times: reported as "12 of 56" for
// several increments because the metric regex only matched calls whose name
// sat on the same line as `callZome` and several wrap; then left at "37 of 58"
// in one paragraph while the headline above it had become correct again at
// "38 of 60"; and most recently a stale sentence naming a capability as
// unsurfaced a month after it shipped, which cost a session's work before
// anybody noticed. §9's own diagnosis is the right one: `check-spec-drift.mjs`
// computes the denominator on every push and "the numerator is the half
// nothing measures."
//
// So it measures the numerator too, and GATES on it. A hand recount that CI
// then enforces is not the mistake; a hand recount with nothing preventing
// recurrence is, and that is what this repository keeps paying for. Three
// further checks fall out of having both sets:
//
//   A `callZome` literal that is not an extern is a call to a function that
//   does not exist. §9 asserts "no call site names a function that does not
//   exist" — asserted by hand, until now.
//
//   A README ratio that disagrees with the real one fails the build, so the
//   number cannot quietly go stale between recounts.
//
//   And BOTH halves of §9's surfacing claim are checked rather than one. Every
//   unsurfaced extern must have a reason in the accounting table — and every
//   function the "Shipped so far:" sentence names must have a call site and be
//   a real extern. The residue half was gated first; leaving the shipped half
//   ungated left the direction nobody looks in unguarded, because a sentence
//   denying a screen gets found when somebody wants the feature, and a
//   sentence promising one that is gone does not get found at all.
//   This file printed "§9 carries a reason for each" for a long time without
//   testing it — a label claiming more than its assertion, which is the
//   defect this repository corrects most often, here in its own gate. The
//   residue had been itemised in prose and recounted by hand three times;
//   `get_protocol_version` was missed by all three. A table can be checked
//   where a paragraph cannot.
//
// WHAT COUNTS AS SURFACED is deliberately crude: at least one `callZome` call
// site naming the function as a string literal, anywhere under `mobile-ui/src`.
// It does NOT mean the function is well surfaced — §9 records a case where a
// function had a call site and was still half-surfaced, read-only where the
// write mattered. This is a reach metric, and the README says so; a check
// cannot tell a screen from a token call and must not imply it can.
//
// ----------------------------------------------------------------------------
// NEGATIVE EVIDENCE — all three new failures have been watched happening,
// because a gate nobody has seen go red is an assumption, not a check.
//
//   Injection: README's ratio edited to "41 of 60".
//   Result: red, naming both figures — says "41 of 60 coordinator functions",
//   measured 38 of 60.
//
//   Injection: a call site misspelled, `get_claims_by_dmoain`.
//   Result: red, and it names the file. Worth noting what this one proves:
//   the misspelling ALSO drops `get_claims_by_domain` into the unsurfaced
//   list, so the count check alone would have reported a plausible 37 of 60
//   and a one-function regression. The ghost check is what turns that into a
//   named typo instead of a number to be explained.
//
//   Injection: the gated sentence reworded so it states no ratio.
//   Result: red via SETUP FAILED rather than silently passing — the mode that
//   matters most, since a check that goes quiet when its subject disappears is
//   how the metric went unmeasured in the first place.
//
//   ----- and for the residue accounting, added later -----
//
//   Injection: `get_protocol_version`'s row deleted from §9's table.
//   Result: red, naming it. Chosen deliberately as the injection, because it
//   is not hypothetical: that function really did sit unsurfaced and
//   unaccounted for through three hand recounts of this residue, and was
//   found by somebody adding up a paragraph rather than by anything here.
//
//   Injection: a row added for `get_foresight_record`, which has a surface.
//   Result: red, "now surfaced" — the direction that catches accounting kept
//   after the thing it excuses has been built, which is how a residue list
//   grows reasons nobody rechecks.
//
//   Injection: a row added for `get_claim_by_vibes`, which does not exist.
//   Result: red, "not an extern".
//
//   Injection: the table's header reworded to `| Function | Note |`.
//   Result: red via SETUP FAILED, for the same reason as the ratio sentence
//   above — a gate whose subject can vanish silently is not a gate.
//
//   ----- and for the shipped half of §9's claim, added later -----
//
//   Injection: `get_grounding_path`'s call site renamed in `mobile-ui`, with
//   §9 still naming it as shipped.
//   Result: red, naming it — a sentence promising a screen that is not there.
//
//   Injection: `get_imaginary_thing` added to the shipped sentence.
//   Result: red, "names these as shipped and they are not externs".
//
//   THE FIRST ATTEMPT AT THAT SECOND INJECTION DID NOT FIRE, and the check was
//   right to stay green. The edit was aimed with a bare string replace and
//   landed on the FIRST `get_grounding_path` in the document — line 190, a §2
//   table — nowhere near §9's sentence. So it tested nothing and reported a
//   pass. Recorded because an injection that misses looks exactly like a gate
//   that works, and the only thing telling them apart is checking where the
//   edit landed.
//
//   Injection: "Shipped so far:" reworded to "Already done:".
//   Result: red via SETUP FAILED, same as the ratio sentence and the residue
//   table before it.
//
//   ----- and for SPEC §5.2's author binding, added later -----
//
//   Injection: `validate_claim`'s `if &claim.author != action.author()`
//   replaced with `if false`, so the arm exists and checks nothing.
//   Result: red, "Claim.author (validate_claim: NOT BOUND)".
//
//   AND THE INJECTED VERSION COMPILES, which is the premise this check rests
//   on rather than an aside. `cargo build --release --target
//   wasm32-unknown-unknown` finished clean, exit 0, with one warning — and the
//   warning only appeared because `action` became unused in that function. A
//   validator that still used the action for anything else would compile with
//   no warning at all. So rustc's exhaustive match guarantees an arm EXISTS
//   and says nothing about what it checks, and an entry type whose author is
//   forgeable ships green.
//
//   Not injected, because it cannot be done honestly in one edit: a NEW entry
//   type with an author field and no bind. The check covers it by construction
//   — it enumerates the structs rather than a fixed list — but that is reach,
//   not evidence, and is marked as such here.
//
//   Restored and re-run: green, exit 0, on all seven checks. The integrity
//   zome was rebuilt and repacked afterwards and the DNA hash is back to
//   uhC0keFcP2UoOwpAWpSNZp4gHfxalbVrV_aBQ8Fmi8U8b72kSp68Y, because an
//   injection into THIS zome leaves a different network behind if it is not.
//
// Run: node scripts/check-spec-drift.mjs
// Exits non-zero on drift, and names every difference in both directions.
// ============================================================================

import { readFileSync, readdirSync, statSync } from 'node:fs';

const ZOME = new URL('../dna/coordinator/src/lib.rs', import.meta.url).pathname;
const INTEGRITY = new URL('../dna/integrity/src/lib.rs', import.meta.url).pathname;
const SPEC = new URL('../SPEC.md', import.meta.url).pathname;
const UI = new URL('../mobile-ui/src', import.meta.url).pathname;
const README = new URL('../README.md', import.meta.url).pathname;

const log = (...a) => console.log(...a);

/** Every `#[hdk_extern] pub fn name` in the coordinator zome.
 *
 * The attribute and the signature are matched together rather than collecting
 * every `pub fn`: the zome has plenty of public helpers that are not protocol
 * surface, and a check that flagged those would train people to ignore it. */
function externs(source) {
  const found = new Set();
  const re = /#\[hdk_extern\][^\n]*\n(?:\s*(?:\/\/[^\n]*|#\[[^\]]*\])\n)*\s*pub fn\s+([a-z_0-9]+)/g;
  for (const m of source.matchAll(re)) found.add(m[1]);
  return found;
}

/** Every function named in the first column of a §10 function table.
 *
 * A table qualifies by its header — `| Function | ... |` — so a table of
 * entry fields or of anything else in the same section is not mistaken for a
 * function list. */
function documented(spec) {
  const lines = spec.split('\n');
  const start = lines.findIndex((l) => /^## 10\./.test(l));
  if (start === -1) throw new Error('SPEC.md has no "## 10." section — this check cannot run');
  let end = lines.findIndex((l, i) => i > start && /^## 11\./.test(l));
  if (end === -1) end = lines.length;

  const found = new Set();
  let inFunctionTable = false;
  for (const line of lines.slice(start, end)) {
    if (/^\|\s*Function\s*\|/i.test(line)) { inFunctionTable = true; continue; }
    if (!line.startsWith('|')) { inFunctionTable = false; continue; }
    if (/^\|\s*-+/.test(line)) continue;
    if (!inFunctionTable) continue;
    const cell = line.split('|')[1] ?? '';
    const name = cell.match(/`([a-z_0-9]+)`/);
    if (name) found.add(name[1]);
  }
  return found;
}

/** Every `.ts`/`.js` file under `mobile-ui/src`, recursively. */
function uiSources(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = `${dir}/${entry}`;
    if (statSync(full).isDirectory()) uiSources(full, out);
    else if (/\.(ts|tsx|js|mjs)$/.test(entry)) out.push(full);
  }
  return out;
}

/** Map of function name -> the UI files whose `callZome` calls name it.
 *
 * MATCHED ACROSS NEWLINES ON PURPOSE. The previous version of this metric
 * lived in a shell pipeline that required the name on the same line as
 * `callZome`, and under-reported for several increments because calls like
 *
 *     await connection.callZome<NeighborRecall[]>(
 *       'query_neighborhood_resonance', { ... },
 *
 * wrap. `[^(]*` skips the generic parameter without crossing into the argument
 * list, and `\s*` then crosses whatever newlines follow the paren.
 *
 * Only string literals count. `holochain.ts`'s own wrapper passes a variable
 * (`callZome(fnName, payload)`), which is the right thing to miss: it is the
 * transport, not a surface. */
function callSites(files) {
  const found = new Map();
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/callZome[^(]*\(\s*['"`]([a-z_0-9]+)['"`]/gs)) {
      if (!found.has(m[1])) found.set(m[1], new Set());
      found.get(m[1]).add(file.replace(/^.*\/mobile-ui\//, 'mobile-ui/'));
    }
  }
  return found;
}

/** Every "MUST be non-empty" §2 states, against the validator for that type.
 *
 * THIS IS THE GAP THIS FILE'S OWN CLOSING LINE HAS ADMITTED ALL ALONG. It has
 * said, every green run, that "the per-type rules in §2 are not" checked. §2's
 * tables are where this protocol says what each entry type's fields must be,
 * row by row, and fifteen of those rows say a field MUST be non-empty.
 *
 * WHY NON-EMPTINESS IS WORTH FIFTEEN CHECKS RATHER THAN BEING BENEATH NOTICE.
 * Every one of these fields is the thing its entry exists to carry. A `Critique`
 * with empty `content` is a typed objection that says nothing — it still
 * attaches to its target, still occupies a `TargetToCritique` link, still
 * counts against the author's friction budget, and still appears in every
 * reader's critique stack as an entry demanding attention. A `Retraction` with
 * an empty `reason` withdraws a claim while explaining nothing, which §2.3 is
 * explicit about not wanting. A `Membrane` with empty `required_promises` is a
 * membrane nobody can fail to qualify for, which empties §5's whole governance
 * story. The rule is dull; the consequence of dropping one is not.
 *
 * PARSED FROM §2's TABLES, NOT LISTED HERE. The gate walks `### 2.N `Type``
 * sections and takes the rows whose description says MUST be non-empty, so
 * adding a field to §2 with that requirement extends the check automatically
 * and removing one narrows it. A hardcoded list would drift from the document
 * it exists to enforce — which is this file's recurring lesson in another form.
 *
 * TWO THINGS ARE CHECKED PER PAIR, because the first without the second is
 * decoration: the validator GUARDS the field with `is_empty()`, and the block
 * that guard opens actually returns `Invalid`. Brace-matched rather than
 * window-matched, which is the §5.18 lesson — a character window there ran on
 * into the next check's refusal and passed a mutation that deleted the real
 * one.
 *
 * rustc cannot help: an `if` nobody writes is not a type error, and §2 is
 * Markdown. */
function nonEmptyRules() {
  const spec = readFileSync(SPEC, 'utf8');
  const src = readFileSync(INTEGRITY, 'utf8');

  const pairs = [];
  for (const [, type, body] of spec.matchAll(/^### 2\.\d+ `(\w+)`[^\n]*\n([\s\S]*?)(?=^### |\Z)/gm)) {
    for (const row of body.matchAll(/^\| `([a-z_]+)` \|[^|]*\|([^|]*)\|/gm)) {
      if (/MUST (be non-empty|NOT be empty)/.test(row[2])) pairs.push({ type, field: row[1] });
    }
  }

  const vals = {};
  const marks = [...src.matchAll(/^fn (validate_[a-z_]+)\(\s*(\w+)\s*:\s*&(\w+)/gm)];
  marks.forEach((m, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].index : src.length;
    vals[m[3]] = { fn: m[1], binding: m[2], body: src.slice(m.index, end) };
  });

  return pairs.map((p) => {
    const v = vals[p.type];
    if (!v) return { ...p, fn: '(no validator)', guarded: false, refuses: false };
    // `.is_empty()` on the field, allowing one intervening accessor such as
    // `.trim()` — the guard must still be ON this field.
    const at = v.body.search(
      new RegExp(`${v.binding}\\.${p.field}(?:\\.\\w+\\(\\))?\\s*\\.is_empty\\(\\)`));
    let refuses = false;
    if (at !== -1) {
      const open = v.body.indexOf('{', at);
      if (open !== -1) {
        let d = 0;
        for (let i = open; i < v.body.length; i++) {
          if (v.body[i] === '{') d++;
          else if (v.body[i] === '}') {
            d--;
            if (d === 0) { refuses = /ValidateCallbackResult::Invalid/.test(v.body.slice(open, i)); break; }
          }
        }
      }
    }
    return { ...p, fn: v.fn, guarded: at !== -1, refuses };
  });
}

/** SPEC §5.18 — only a membrane's own founder may federate on its behalf.
 *
 * §5.18: "`local_membrane` MUST resolve to a real `Membrane` entry, and the
 * creating agent MUST equal that `Membrane`'s own `creator` field — only a
 * membrane's own founder may declare federation on its behalf."
 *
 * A GOVERNANCE RULE, NOT A REFERENTIAL ONE, which is why neither existing gate
 * reaches it. §5.2's author binding only says the `author` FIELD matches
 * whoever signed the action; it says nothing about whether that agent is
 * entitled to act for the membrane named. And `local_membrane` is absent from
 * §5.3's field list, so the referential gate does not cover it either.
 *
 * WITHOUT THE CREATOR COMPARISON, any agent could publish a `FederationRecord`
 * naming somebody else's membrane — and §10.14 records that federation carries
 * NO temporal friction, so the forgery would be unrated and unlimited too. That
 * combination is why this one is worth a gate of its own: the cheapest possible
 * write against the strongest possible claim, namely that a membrane has
 * federated with a remote network.
 *
 * FOUR PROPERTIES, each able to rot alone:
 *
 *   1. `local_membrane` is FETCHED — without it there is nothing to compare.
 *   2. the fetched entry is DOWNCAST to `Membrane`. §5.18 says the reference
 *      must resolve to a real Membrane, not merely to something that
 *      deserialises.
 *   3. the membrane's `creator` is COMPARED to the record's author. This is the
 *      rule; the first two are its preconditions.
 *   4. the comparison REFUSES. A comparison whose branch does not return
 *      Invalid is decoration — and this file has already caught itself shipping
 *      a gate that printed drift and exited 0, so "it compares" is checked
 *      separately from "it acts on the comparison".
 *
 * rustc cannot see any of it: each of the four is an optional host call or an
 * optional `if`, and omitting any of them compiles clean. */
function federationGovernance() {
  const src = readFileSync(INTEGRITY, 'utf8');
  const start = src.indexOf('fn validate_federation_record(');
  if (start === -1) return { missing: true };
  const m = src.slice(start).match(/^fn validate_federation_record\(\s*(\w+)\s*:/);
  if (!m) return { missing: true };
  const binding = m[1];
  const next = src.indexOf('\nfn ', start + 10);
  const body = src.slice(start, next === -1 ? src.length : next);

  // The creator comparison, in either direction, and whether the branch it
  // guards actually refuses.
  const cmp = new RegExp(
    `\\w+\\.creator\\s*[!=]=\\s*${binding}\\.author|${binding}\\.author\\s*[!=]=\\s*\\w+\\.creator`);
  const at = body.search(cmp);

  return {
    missing: false,
    binding,
    fetches: new RegExp(`must_get_entry\\(\\s*${binding}\\.local_membrane`).test(body),
    // TWO WAYS TO NAME THE TARGET TYPE, and matching only the turbofish gave a
    // false negative here: this validator writes
    // `let membrane: Membrane = ...to_app_option()`, taking the type from the
    // let annotation. That is the third idiom variant to cause a false negative
    // in this file — see §5.3's note on the direct-vs-bound fetch and §5.4's on
    // the target fetch. A gate that recognises one spelling of a thing reports
    // correct code as broken, which is worse than not checking it.
    downcasts: /to_app_option::<Membrane>/.test(body)
      || /let\s+\w+\s*:\s*Membrane\s*=[\s\S]{0,120}?to_app_option\(/.test(body),
    compares: at !== -1,
    // SCOPED TO THE GUARD'S OWN BLOCK BY BRACE MATCHING, not by a character
    // window. A 400-character window passed a mutation that deleted this
    // refusal, because the window ran on into the NEXT check's
    // `return Invalid` for an empty remote_network_label. That is the fourth
    // proximity error in this file; the lesson has been learned once per gate
    // and is written here so the next one starts from brace matching.
    refuses: at !== -1 && (() => {
      const open = body.indexOf('{', at);
      if (open === -1) return false;
      let depth = 0;
      for (let i = open; i < body.length; i++) {
        if (body[i] === '{') depth++;
        else if (body[i] === '}') { depth--; if (depth === 0)
          return /ValidateCallbackResult::Invalid/.test(body.slice(open, i)); }
      }
      return false;
    })(),
  };
}

/** Every constant SPEC names WITH ITS VALUE, against the code that defines it.
 *
 * §8.1 writes `HRR_DIM = 512`, §8.3 writes `MAX_NEIGHBORHOOD_CRITIQUES = 512`,
 * §8.2 writes `MAX_RESONANCE_QUERY_PERIODS = 4096`, and §5.6 writes
 * "`Mew.content` MUST be ≤ 560 bytes". Four numbers stated as fact in a
 * specification and defined independently in Rust, with nothing comparing them.
 *
 * THIS IS THE FRICTION-TABLE GATE'S SHAPE APPLIED WHEREVER ELSE SPEC COMMITS TO
 * A NUMBER. The friction table was worth gating because §6 calls those limits
 * absolute cutoffs; these are worth gating for a plainer reason — a
 * specification that states a figure is making a promise a reader will rely on,
 * and three of these four are quoted in §8 as part of the HRR scheme's
 * definition. `HRR_DIM` in particular is load-bearing in a way a reader cannot
 * check: §8.1 fixes the vector encoding at 512 x 4 = 2048 bytes and calls the
 * round-trip exact, so a zome built with a different dimension would produce
 * payloads that decode to the wrong length and silently mis-score every
 * resonance query against stored traces.
 *
 * WHY THE SET IS ONLY FOUR, SAID PLAINLY BECAUSE IT LOOKS THIN. The zome
 * defines well over twenty numeric constants — `CHECKPOINT_SCAN_CAP`,
 * `DEFAULT_GROUNDING_MAX_DEPTH`, `MAX_ATTESTATION_SEARCH_NODES`,
 * `CONDUCTANCE_HALF_LIFE_SECS` and more. SPEC names none of those, so there is
 * nothing to compare them against and a gate asserting anything about them
 * would be inventing a requirement rather than checking one. Four is the number
 * of places SPEC actually commits to a figure outside §6, and the gate covers
 * exactly those.
 *
 * rustc CANNOT: these are independent literals in a Rust crate and a Markdown
 * file. Nothing links them.
 *
 * READ FROM SPEC RATHER THAN RESTATED HERE, so that changing SPEC's figure
 * changes what the gate demands — a gate carrying its own copy of the number
 * would pass while both it and the zome drifted away from the document. */
function namedBounds() {
  const spec = readFileSync(SPEC, 'utf8');
  const src = readFileSync(INTEGRITY, 'utf8') + readFileSync(ZOME, 'utf8');

  const named = ['HRR_DIM', 'MAX_NEIGHBORHOOD_CRITIQUES', 'MAX_RESONANCE_QUERY_PERIODS'];
  const out = named.map((name) => {
    const sm = spec.match(new RegExp(`${name}\\s*=\\s*([0-9_]+)`));
    const cm = src.match(new RegExp(`const ${name}\\s*:\\s*\\w+\\s*=\\s*([0-9_]+)`));
    const n = (x) => (x ? Number(x[1].replace(/_/g, '')) : null);
    return { name, spec: n(sm), code: n(cm) };
  });

  // §5.6 is a bound rather than a named constant: SPEC states the number in
  // prose and the zome enforces it with a comparison.
  const mewSpec = spec.match(/`Mew\.content`\s+MUST be ≤ ([0-9]+) bytes/);
  const mewCode = src.match(/content\s*\.\s*len\(\)\s*>\s*([0-9]+)|len\(\)\s*>\s*([0-9]{3})/);
  out.push({
    name: 'Mew.content byte bound (§5.6)',
    spec: mewSpec ? Number(mewSpec[1]) : null,
    code: mewCode ? Number(mewCode[1] ?? mewCode[2]) : null,
  });
  return out;
}

/** SPEC §5.4 and §5.5 — the target cross-check, which is an ANTI-FORGERY rule
 *  rather than a referential one.
 *
 * §5.4: "`Critique.target_type` MUST equal the *actual* DHT-derived type of the
 * entry `Critique.target` resolves to. The validator independently fetches
 * `target` and determines its real type." §5.5 applies the identical mechanism
 * to `AntibodyPattern`.
 *
 * THE POINT IS THE WORD "INDEPENDENTLY". `target_type` is a field the AUTHOR
 * fills in. If validation trusted it, anybody could attach a critique to a
 * `Membrane` while labelling it a `Claim`, and every reader that branches on
 * `target_type` — the UI's graph, the N4L export's alias prefixes (§9.2) — would
 * follow the label rather than the entry. The whole typed-critique graph is only
 * as sound as this one comparison.
 *
 * THREE PROPERTIES ARE CHECKED PER VALIDATOR, because each can rot alone:
 *
 *   1. it FETCHES the target (`must_get_entry`). Without the fetch there is no
 *      independent anything.
 *   2. it DERIVES the real type by downcasting the fetched entry, and the set of
 *      kinds it can recognise equals `CritiqueTargetType`'s variants exactly.
 *      A variant added to the enum without a matching branch means §3.4 and
 *      §5.4 declare a target kind valid that the validator cannot identify; a
 *      branch deleted silently narrows what may be critiqued.
 *   3. it COMPARES the derived type against the claimed `target_type` field.
 *      Steps 1 and 2 can both be present while nothing acts on the result —
 *      the comparison is the only line that actually refuses a forgery.
 *
 * rustc CANNOT see any of it. `to_app_option` returns an `Option`, so dropping
 * a branch is not a type error; `must_get_entry` is a host call nobody is
 * obliged to make; and comparing two values is not something the compiler can
 * require. Adding a sixth enum variant compiles everywhere, because the `if /
 * else if` chain has an `else` and `match` has a `None` arm. It FAILS CLOSED,
 * which is the safe direction and also the silent one: the new kind is simply
 * refused while §3.4 keeps advertising it. */
function targetCrossChecks() {
  const src = readFileSync(INTEGRITY, 'utf8');

  // The enum is the authority on which kinds exist. §3.4 defines it; the
  // validators must be able to recognise exactly these.
  const em = src.match(/pub enum CritiqueTargetType\s*\{([^}]*)\}/);
  const variants = em
    ? [...em[1].matchAll(/^\s*([A-Z]\w*)\s*,/gm)].map((m) => m[1])
    : null;

  const targets = [
    { fn: 'validate_critique', binding: 'critique', next: 'fn validate_antibody_pattern' },
    { fn: 'validate_antibody_pattern', binding: 'pattern', next: 'fn validate_evidence' },
  ];

  return {
    variants,
    checked: targets.map((t) => {
      const start = src.indexOf(`fn ${t.fn}(`);
      const end = src.indexOf(t.next, start);
      if (start === -1 || end === -1) return { ...t, missing: true };
      const body = src.slice(start, end);
      const downcasts = [...new Set(
        [...body.matchAll(/to_app_option::<(\w+)>/g)].map((m) => m[1]))];
      return {
        ...t,
        missing: false,
        // TIED TO THE TARGET, not merely present in the body. Accepting any
        // `must_get_entry` here passed a mutation that removed the target
        // fetch, because `validate_critique` also fetches `species_hash` for
        // an unrelated check — the same too-loose matching as counting by
        // proximity. So: capture the hash bound FROM `.target` and require the
        // fetch to be of that binding.
        fetches: (() => {
          const bind = body.match(new RegExp(
            `let\\s+(\\w+)\\s*=\\s*EntryHash::try_from\\(\\s*${t.binding}\\.target\\b`));
          return bind !== null
            && new RegExp(`must_get_entry\\(\\s*${bind[1]}\\b`).test(body);
        })(),
        downcasts,
        // the derived value compared against the author's claimed field
        compares: new RegExp(`==\\s*${t.binding}\\.target_type`).test(body)
          || new RegExp(`${t.binding}\\.target_type\\s*==`).test(body),
      };
    }),
  };
}

/** SPEC §5.3's referential integrity, per VALIDATOR rather than per field name.
 *
 * §5.3: every field typed as an `EntryHash` reference to another entry MUST
 * resolve to a real entry of the expected type. It names eight such fields, and
 * names exactly ONE exception — `Critique.evidence_hashes` — with three
 * paragraphs on why: nothing traverses it, `must_get_entry` is a deterministic
 * dependency fetch that DEFERS validation until the dependency has propagated,
 * and paying that on the protocol's most frequent act buys nothing.
 *
 * SO THE INTERESTING PROPERTY IS NOT "EVERY FIELD IS CHECKED" BUT "THE SET OF
 * EXCEPTIONS IS EXACTLY THE DOCUMENTED ONE". A new reference field added without
 * a cross-check is a silent ninth exception; so is somebody quietly removing an
 * existing check to make validation resolve faster. Either leaves §5.3 claiming
 * a guarantee the zome no longer provides, and `Membrane.constitution` is
 * precedent that the list does move — §5.3 records it as a former exception now
 * cross-checked.
 *
 * PER-VALIDATOR, BECAUSE `evidence_hashes` EXISTS ON TWO TYPES with opposite
 * answers: `Claim`'s is checked and `Critique`'s is the exception. A check keyed
 * on the field name alone cannot tell them apart and would report whichever it
 * found first — the "matched something adjacent to the thing" error this file
 * already records twice.
 *
 * AND THE BINDER IS TIED TO THE FIELD, not merely found nearby. The idiom is:
 *
 *     if let Some(h) = &mew.linked_claim {        // or: for h in &claim.evidence_hashes
 *         if must_get_entry(h.clone()).is_err() { ... Invalid ... }
 *
 * so the check captures the binding name from the field and then requires
 * `must_get_entry(<that same name>.clone())`. A nearby `must_get_entry` on an
 * unrelated hash does not satisfy it. Proximity counting was tried first and
 * reported 3 matches for a field checked once.
 *
 * rustc CANNOT see any of this: `must_get_entry` is a host call, calling it is
 * optional, and omitting it is not a type error. */
function referentialIntegrity() {
  const spec = readFileSync(SPEC, 'utf8');
  const src = readFileSync(INTEGRITY, 'utf8');

  // The field list, read out of §5.3's own first sentence rather than restated.
  const sect = spec.slice(spec.indexOf('### 5.3 Referential integrity'));
  const firstPara = sect.slice(0, sect.indexOf('\n\n'));
  const fields = [...new Set([...firstPara.matchAll(/`([a-z_]+)`/g)].map((m) => m[1]))];

  // The documented exceptions, as `Type.field`, read out of §5.3 too.
  const exceptions = [...new Set(
    [...sect.slice(0, sect.indexOf('### 5.4')).matchAll(/`(\w+)\.([a-z_]+)`\s+is the one remaining exception/g)]
      .map((m) => `${m[1]}.${m[2]}`))];

  // Split the zome into validator bodies, keyed by the type each one validates.
  const validators = {};
  const re = /^fn (validate_[a-z_]+)\(\s*(\w+)\s*:\s*&(\w+)/gm;
  const marks = [...src.matchAll(re)];
  marks.forEach((m, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].index : src.length;
    validators[m[3]] = { fn: m[1], binding: m[2], body: src.slice(m.index, end) };
  });

  // ENUMERATE FROM THE STRUCT DEFINITIONS, NOT FROM THE VALIDATORS. Keying on
  // "validators that mention this field" leaves the exact hole this check
  // exists to close: a reference field whose validator ignores it entirely is
  // then invisible, which is a silent ninth exception. It also could not see
  // `Critique.evidence_hashes` — the one DOCUMENTED exception — because
  // `validate_critique` does not mention the field at all, so the exception
  // could quietly stop being one and nothing would notice.
  const structFields = {};
  for (const m of src.matchAll(/pub struct (\w+)\s*\{([^}]*)\}/g)) {
    structFields[m[1]] = fields.filter((f) => new RegExp(`\\bpub ${f}\\s*:`).test(m[2]));
  }

  const found = [];
  for (const [type, present] of Object.entries(structFields)) {
    const v = validators[type];
    for (const field of present) {
      if (!v) { found.push({ type, field, fn: '(no validator)', checked: false }); continue; }
      // TWO IDIOMS, BOTH REAL, and recognising only one produced three false
      // negatives on first run — `Retraction.target_claim`,
      // `BridgeRecord.mew_hash` and `ExternalCritique.linked_holochain_claim`
      // are all checked directly, with no intermediate binding. A gate with
      // false negatives fails CI on correct code, which is worse than no gate.
      //
      //   direct:    must_get_entry(record.mew_hash.clone())
      //   indirect:  if let Some(h) = &mew.linked_claim { must_get_entry(h.clone())
      //              for h in &claim.evidence_hashes    { must_get_entry(h.clone())
      //
      // The indirect form still ties the binder to the field rather than
      // accepting any nearby call.
      const direct = new RegExp(
        `must_get_entry\\(\\s*${v.binding}\\.${field}\\.clone\\(\\)`).test(v.body);
      const bind = v.body.match(new RegExp(
        `(?:if let Some\\(\\s*(\\w+)\\s*\\)\\s*=|for\\s+(\\w+)\\s+in)\\s*&?${v.binding}\\.${field}\\b`));
      const name = bind ? (bind[1] ?? bind[2]) : null;
      const indirect = name !== null
        && new RegExp(`must_get_entry\\(\\s*${name}\\.clone\\(\\)`).test(v.body);
      const checked = direct || indirect;
      found.push({ type, field, fn: v.fn, checked });
    }
  }
  return { fields, exceptions, found };
}

/** SPEC §6's temporal-friction table, against the numbers THREE separate places
 *  independently hardcode.
 *
 * §6 states five rate limits as a table — window and ceiling per act — and then
 * said, until 2026-12-11: "Every row is an absolute cutoff. Nothing in this
 * protocol can be bought past." This docstring called that the strongest
 * security claim in the document, because friction is the only thing standing
 * between this DHT and a sybil farm mass-reinforcing its own conductance.
 * §5.11 records that a purchasable tier existed once and was removed.
 *
 * ⛔ THE CLAIM IS NOW QUALIFIED AND THIS GATE'S REASON HAD TO BE REWRITTEN WITH
 * IT, which is the §7.58 lesson applied to a gate's own prose rather than to a
 * public page. `scripts/live-verify/forward-clock.mjs` measured all five
 * windows as comparisons between two numbers the AUTHOR supplies — and the
 * refused 21st critique in an hour committed once the authoring clock moved
 * forward. So a row is an absolute cutoff in the author's own stamped time and
 * is steppable with a clock for nothing (SPEC §5.24).
 *
 * WHAT THAT DOES NOT CHANGE: this gate's subject. Ten literals in three files
 * still have to agree, and a coordinator pre-check looser than the DHT rule is
 * still the direction that would matter. What it changes is the sentence this
 * file may use to justify itself — equality of the numbers was never a claim
 * about whose clock measures the window, and this docstring implied it was.
 *
 * THE SAME FIVE NUMBERS LIVE IN THREE PLACES AND NOTHING COMPARES THEM:
 *
 *   SPEC §6's table                  — the documented cutoff
 *   dna/integrity  *_VALIDATION      — the ENFORCED cutoff (DHT validation)
 *   dna/coordinator *                — a courtesy pre-check (§5.21)
 *
 * and the only thing holding them equal is a comment. The integrity constants
 * say "must match coordinator's limit"; the coordinator's say "must match
 * integrity zome's limit". Two files politely asking a human to keep ten
 * literals in agreement.
 *
 * WHY rustc CANNOT. They are separate literals in separate crates with no
 * shared definition — there is nothing to type-check against. A coordinator
 * limit raised to 200 compiles, and so does an integrity limit lowered to 2.
 * Neither crate can see SPEC's table at all.
 *
 * AND THE TWO FAILURE DIRECTIONS ARE DIFFERENT, which is why this compares all
 * three rather than just the enforced pair:
 *
 *   coordinator HIGHER than integrity -> the client lets a write through and
 *   the DHT refuses it. A user is told their action succeeded locally and then
 *   finds it rejected by validation; §5.21's whole point is that the
 *   coordinator is a courtesy, so the courtesy becomes a lie.
 *
 *   coordinator LOWER than integrity -> the client refuses writes the protocol
 *   would have accepted, inventing a limit nobody specified.
 *
 *   SPEC disagreeing with either -> the documented cutoff is not the real one,
 *   and §6's "absolute cutoff" sentence is false about the number it names.
 *
 * Window units are compared in SECONDS, so "7 days" in the table and
 * `7 * 24 * 3600` in the zome are the same fact in two notations rather than a
 * drift — the check evaluates the product instead of matching the text. */
function frictionTable() {
  const spec = readFileSync(SPEC, 'utf8');
  const integrity = readFileSync(INTEGRITY, 'utf8');
  const coordinator = readFileSync(ZOME, 'utf8');

  // `| `Critique` creation | 1 hour | 20 | DHT (§5.15) + coordinator pre-check |`
  const rows = [...spec.matchAll(
    /^\|\s*`(\w+)`\s+creation[^|]*\|\s*([^|]+?)\s*\|\s*(\d+)\s*\|/gm)]
    .map((m) => ({ type: m[1], windowText: m[2].trim(), limit: Number(m[3]) }));

  const windowSecs = (text) => {
    const m = text.match(/^(\d+)\s*(hour|hours|day|days|minute|minutes)$/i);
    if (!m) return null;
    const n = Number(m[1]);
    const unit = m[2].toLowerCase();
    return unit.startsWith('hour') ? n * 3600 : unit.startsWith('day') ? n * 86400 : n * 60;
  };

  // `7 * 24 * 3600` and `3600` are both just products of integers.
  const evalProduct = (expr) => {
    const parts = expr.split('*').map((x) => Number(x.trim()));
    return parts.some(Number.isNaN) ? null : parts.reduce((a, b) => a * b, 1);
  };

  const constIn = (src, name) => {
    const m = src.match(new RegExp(`const ${name}\\s*:\\s*\\w+\\s*=\\s*([^;]+);`));
    return m ? evalProduct(m[1]) : null;
  };

  const screaming = (t) => t.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();

  return rows.map((r) => {
    const base = screaming(r.type);
    return {
      ...r,
      specWindow: windowSecs(r.windowText),
      dhtWindow: constIn(integrity, `${base}_WINDOW_SECS_VALIDATION`),
      dhtLimit: constIn(integrity, `${base}_MAX_PER_WINDOW_VALIDATION`),
      coordWindow: constIn(coordinator, `${base}_WINDOW_SECS`),
      coordLimit: constIn(coordinator, `${base}_MAX_PER_WINDOW`),
    };
  });
}

/** SPEC §5.1 and Invariant #6 — "nothing is deleted" — which is this
 *  protocol's headline promise and was checked by nothing at all.
 *
 * §5.1: "Any `RegisterDelete` operation is rejected outright." Invariant #6 is
 * the same rule stated as a principle. It is what the epistemic argument rests
 * on: a record that can vanish cannot carry its own history.
 *
 * TWO ARMS, AND SINCE protocol_version 4 THEY AGREE — which is why this still
 * reads both: the agreement is the thing worth guarding.
 *
 *     FlatOp::Delete(_)                       => Invalid("Deletion is not permitted…")
 *     FlatOp::Link(OpLink::DeleteLink { .. }) => Invalid("Link deletion is not permitted…")
 *
 * For versions 1-3 the second arm returned Valid, which made Invariant #6 true
 * of entries and false of links. The fork that closed it is the only reason
 * this file can now assert the invariant without qualifying it.
 *
 * §5.1 is written about entries ("every entry type without exception") and
 * validation implements exactly that, so the accepted link delete is not a
 * violation of §5.1. But Invariant #6 says "nothing is deleted" with no
 * qualification, and a `SynapticLink`'s own `CreateLink` action is deletable —
 * so a critique's conductance edge can be removed even though the `Critique`
 * entry it points at cannot. Checking the entry arm alone and printing
 * "Invariant #6 holds" would be #185's defect — a refusal claiming more than
 * it enforces — reproduced inside the checker written to catch it. Both arms
 * are read, the asymmetry is printed rather than smoothed over, and §5.1 now
 * records it in the document, since the zome cannot be annotated for free.
 *
 * NEITHER OBVIOUS INSTRUMENT CAN REACH EITHER ARM, which is why this one is
 * static and why that is worth writing down rather than apologising for.
 *
 *   rustc cannot. `FlatOp::Delete(_) => Ok(ValidateCallbackResult::Valid)`
 *   compiles perfectly — a one-line edit from refusing every deletion to
 *   permitting every deletion, and nothing about it is a type error.
 *
 *   A LIVE PROBE CANNOT, and this repository already paid to learn it. There is
 *   no delete path in the coordinator — zero `delete_entry`, zero
 *   `delete_link`, zero `DeleteInput`, no extern with `delete` in its name —
 *   so a harness has nothing to call. README §9 records what that produces: a
 *   probe for "a commitment cannot be updated" called an extern that does not
 *   exist while asserting the error contained `"not"`, which `"function not
 *   found"` satisfies. A guard scoring a pass against a function that was never
 *   there. Verifying a path is ABSENT is this file's job, because it enumerates
 *   what exists; a live call cannot establish it by being rejected.
 *
 * So: both arms must exist and each must still return what §5.1 documents.
 * Narrow, for a rule that carries a lot — and narrow beats absent. */
function noDeletion() {
  const src = readFileSync(INTEGRITY, 'utf8');
  const entry = src.match(
    /FlatOp::Delete\s*\([^)]*\)\s*=>\s*Ok\(\s*(ValidateCallbackResult::\w+)/);
  const link = src.match(
    /OpLink::DeleteLink\s*\{[^}]*\}\s*\)\s*=>\s*Ok\(\s*(ValidateCallbackResult::\w+)/);
  return {
    entryArm: entry ? entry[1] : null,
    linkArm: link ? link[1] : null,
  };
}

/** SPEC §5.2's author binding, which is the first VALIDATION RULE this file
 *  checks rather than a name list.
 *
 * §5.2: "For every entry type carrying an `author`/`agent`/`creator`/`proposer`
 * field, that field MUST equal the actual authoring action's real author."
 * A missing bind is forgery — an agent authoring an entry attributed to
 * somebody else — so it is worth more than a prose rule.
 *
 * WHY THE COMPILER DOES NOT ALREADY COVER THIS, which is the whole reason the
 * check earns its place. `validate_create_entry`'s match over `EntryTypes` has
 * no wildcard, so rustc refuses to build if a new entry type has no arm — that
 * part is genuinely gated already and nothing here duplicates it. What rustc
 * cannot see is what the arm DOES. A new entry type with an `author` field,
 * wired to a validator that checks everything except the binding, compiles
 * clean and ships a forgeable entry.
 *
 * ALL THIRTEEN BIND TODAY, measured when this was written, so this finds no
 * current defect and is not pretending to. It exists for the fourteenth.
 *
 * The comparison has to name the FIELD, not merely mention the action: an
 * earlier version of this check looked for any `.author()` call in the
 * validator and would have passed a validator that called it for some other
 * purpose entirely. */
function authorBinding() {
  const src = readFileSync(INTEGRITY, 'utf8');
  const structs = [...src.matchAll(/#\[hdk_entry_helper\][\s\S]*?pub struct (\w+) \{([\s\S]*?)\n\}/g)];
  if (structs.length === 0) return null;

  const AUTHORISH = ['author', 'agent', 'creator', 'proposer', 'importer'];
  const snake = (n) => n.replace(/(?<!^)(?=[A-Z])/g, '_').toLowerCase();
  const out = [];

  for (const [, name, body] of structs) {
    const fields = [...body.matchAll(/^\s*pub (\w+):/gm)].map((m) => m[1]);
    const field = fields.find((f) => AUTHORISH.includes(f));
    if (!field) continue;

    const fn = `validate_${snake(name)}`;
    const m = src.match(new RegExp(`\\nfn ${fn}\\b[\\s\\S]*?\\n\\}`));
    if (!m) { out.push({ name, field, fn, status: 'no validator found' }); continue; }

    const bound = new RegExp(
      `\\.${field}\\s*!=\\s*[^\\n]*action\\.author\\(\\)`
      + `|action\\.author\\(\\)\\s*!=\\s*[^\\n]*\\.${field}`,
    ).test(m[0]);
    out.push({ name, field, fn, status: bound ? 'bound' : 'NOT BOUND' });
  }
  return out;
}

/** SPEC §5.19's and §5.17's LINK-TYPE COUNTS, which are four numbers about the
 * zome that nothing held to the zome.
 *
 * WHY THIS EXISTS, AND IT IS A MEASURED ROT RATHER THAN A HYPOTHETICAL ONE.
 * §5.19 said "**eighteen** link types MUST bind ... that is **every link type
 * anything writes**". The eighteen was right — it is §5.19's own table — and
 * the clause after the semicolon was overtaken by three protocol versions:
 * `protocol_version: 11` alone added two bound link types. By 2026-10-25 the
 * zome declared 31, wrote 27 and bound 23, and the same stale pair of claims
 * had been copied into `READINESS.md` and `README.md`.
 *
 * It also went the other way. `scripts/validation-corpus/README.md` listed
 * `ClaimToBridgeRecord` as having "no `validate_create_link` branch at all",
 * telling a reader a validated link type was unvalidated — because the
 * INVENTORY names 26 types, not 27, and the sweep read that as a fact about
 * the zome. The inventory is right about itself: `ClaimToBridgeRecord` shares
 * one branch with `MewToBridgeRecord` (`else if A || B`) and `enumerate.mjs`
 * files a branch under the first type its regex sees. Seven rules, all
 * asserted, one type counted under its sibling's name.
 *
 * SO THE CHECK IS DELIBERATELY NOT "DOES THE INVENTORY AGREE". It reads the
 * Rust directly, because the inventory is a tool's view and the claim is about
 * the zome. Multi-type branch conditions are parsed as the several types they
 * are, which is the precise thing the corpus's enumerator does not do.
 *
 * THE LOAD-BEARING ASSERTION IS THE SET EQUALITY, not the integers. "Every
 * link type anything writes is validated" is checked as
 * `written === has-a-branch` in BOTH directions. A new link type written by
 * the coordinator with no validation branch fails here, which is §5.17's
 * promise ("each acquires a rule with its first writer") enforced instead of
 * hoped for. The integers are then asserted against SPEC's stated figures so
 * the prose cannot drift away from the sets.
 *
 * Injection: delete the `TargetToAssessment` arm from `validate_create_link`.
 * Result: red twice over — the set equality breaks (written, not validated)
 * and the stated 27 no longer matches the derived 26.
 */
function linkTypeCounts() {
  const src = readFileSync(INTEGRITY, 'utf8');
  const zome = readFileSync(ZOME, 'utf8');

  const em = /pub enum LinkTypes \{([\s\S]*?)\n\}/.exec(src);
  if (!em) return null;
  const declared = [...em[1].matchAll(/^\s{4}([A-Z][A-Za-z]*),/gm)].map((m) => m[1]);
  if (declared.length === 0) return null;

  const start = src.indexOf('fn validate_create_link');
  if (start === -1) return null;
  const rest = src.slice(start);
  const end = rest.indexOf('\nfn ', 10);
  const lines = rest.slice(0, end === -1 ? undefined : end).split('\n');

  // Each branch carries EVERY type its condition names, not just the first.
  const branches = [];
  let cur = null;
  for (let i = 0; i < lines.length; i++) {
    if (/(?:^|\})\s*(?:else\s+)?if\s*\(?\s*link_type\s*==\s*LinkTypes::/.test(lines[i])) {
      let cond = lines[i];
      for (let j = i; !/\{\s*$/.test(lines[j]) && j < i + 8; ) cond += ' ' + lines[++j];
      cur = { types: [...cond.matchAll(/LinkTypes::([A-Za-z]+)/g)].map((m) => m[1]), text: '' };
      branches.push(cur);
    } else if (cur) cur.text += lines[i] + '\n';
  }
  if (branches.length === 0) return null;

  const branched = new Set(branches.flatMap((b) => b.types));
  const authorBound = new Set(
    branches.filter((b) => /may only be created by/i.test(b.text)).flatMap((b) => b.types),
  );
  const written = new Set([...zome.matchAll(/LinkTypes::([A-Za-z]+)/g)].map((m) => m[1]));

  return {
    declared,
    branched,
    written,
    authorBound,
    // Written but never validated — §5.17's promise broken.
    writtenUnvalidated: [...written].filter((t) => !branched.has(t)).sort(),
    // Validated but written by nothing — a branch guarding a dead type.
    validatedUnwritten: declared.filter((t) => branched.has(t) && !written.has(t)).sort(),
    unconditional: declared.filter((t) => !branched.has(t)).sort(),
    notAuthorBound: [...written].filter((t) => !authorBound.has(t)).sort(),
  };
}

/** The four figures SPEC §5.19 states about those sets, so the prose cannot
 * drift away from the zome it describes. Each is anchored to its own sentence
 * rather than scraped as a loose number. */
function statedLinkCounts(spec) {
  const grab = (re) => { const m = re.exec(spec); return m ? Number(m[1]) : null; };
  return {
    declared: grab(/- \*\*(\d+)\*\* link types are declared\./),
    written: grab(/- \*\*(\d+)\*\* are written by the coordinator/),
    unconditional: grab(/- \*\*(\d+)\*\* are written by nothing and have no branch/),
    authorBound: grab(/- \*\*(\d+)\*\* carry the two-part base\/author binding/),
  };
}

/** Every function §9 names in its "Shipped so far:" sentence.
 *
 * THE MIRROR OF `accountedFor`, AND THE HALF THAT WAS NOT CHECKED. That
 * function gates the functions §9 says have NO screen; this one gates the ones
 * it says DO. Both halves of the same claim, and only one of them was tested.
 *
 * This repository has already paid for the error in the other direction — §9
 * records "a stale sentence naming a capability as unsurfaced a month after it
 * shipped, which cost a session's work before anybody noticed". A sentence
 * naming something as SHIPPED that has quietly lost its call site fails the
 * same way and costs the same thing: it tells the next person a screen exists
 * when it does not, which is a worse lie than the reverse because nobody goes
 * looking.
 *
 * Reads one sentence by its exact opening, so the document can still discuss
 * shipping elsewhere without being gated on it. */
function shippedNames(readme) {
  const i = readme.indexOf('Shipped so far:');
  if (i === -1) return null;
  const sentence = readme.slice(i, readme.indexOf('\n', i));
  return [...sentence.matchAll(/`([a-z_0-9]+)`/g)].map((m) => m[1]);
}

/** Every function named in §9's unsurfaced-accounting table.
 *
 * SCOPED BY ITS HEADER, not by indentation. README.md has other two-column
 * tables whose first cell is a backticked identifier, and a parser that read
 * every one of them would gate rows that are not accounting for anything.
 *
 * WHY THIS TABLE IS GATED AT ALL. The residue was itemised in prose three
 * times and went stale three times — once badly enough that a function was
 * never accounted for at all, which a paragraph cannot notice about itself.
 * Below, the printed line "§9 carries a reason for each" was an assertion this
 * file did not test, which is the same overclaim its own harnesses keep being
 * corrected for. A table is gated where a paragraph cannot be. */
function accountedFor(readme) {
  const lines = readme.split('\n');
  const start = lines.findIndex((l) => /^\s*\|\s*Unsurfaced extern\s*\|/i.test(l));
  if (start === -1) return null;
  const found = new Set();
  for (const line of lines.slice(start + 1)) {
    if (!/^\s*\|/.test(line)) break;
    if (/^\s*\|\s*-+/.test(line)) continue;
    const cell = line.split('|')[1] ?? '';
    const name = cell.match(/`([a-z_0-9]+)`/);
    if (name) found.add(name[1]);
  }
  return found;
}

/** Every live "N of M coordinator functions" claim in README.md.
 *
 * READS ONE EXACT PHRASING, so the document can still carry its own history.
 * §9 deliberately keeps superseded figures ("38 of 58, residue 20") as a
 * record of what was recounted when, and a check that flagged those would
 * push the document toward forgetting how its own count went wrong. Only the
 * phrase used for a CURRENT claim is gated, which means a new copy of the
 * number is gated the moment it is written in that form. */
function statedRatios(readme) {
  return [...readme.matchAll(/(\d+) of (\d+) coordinator functions/g)].map((m) => ({
    text: m[0],
    surfaced: Number(m[1]),
    total: Number(m[2]),
  }));
}

const inCode = externs(readFileSync(ZOME, 'utf8'));
const inSpec = documented(readFileSync(SPEC, 'utf8'));

if (inCode.size === 0) {
  log('SETUP FAILED: no #[hdk_extern] functions found — the parser or the zome moved.');
  process.exit(1);
}
if (inSpec.size === 0) {
  log('SETUP FAILED: no function tables found in SPEC.md §10 — the parser or the section moved.');
  process.exit(1);
}

const undocumented = [...inCode].filter((f) => !inSpec.has(f)).sort();
const phantom = [...inSpec].filter((f) => !inCode.has(f)).sort();

log(`${inCode.size} externs in dna/coordinator/src/lib.rs`);
log(`${inSpec.size} functions listed in SPEC.md §10`);
log('');

if (undocumented.length > 0) {
  log('DRIFT — callable, but not in SPEC.md §10:');
  for (const f of undocumented) log(`  ${f}`);
  log('  A client can call these and the specification does not admit they exist.');
  log('');
}
if (phantom.length > 0) {
  log('DRIFT — in SPEC.md §10, but not callable:');
  for (const f of phantom) log(`  ${f}`);
  log('  Somebody implementing against §10 would write code against a function');
  log('  that is not there. If one was removed on purpose, say so in prose —');
  log('  this check reads tables, so a recorded removal does not trip it.');
  log('');
}

// ---------------------------------------------------------------------------
// The surface count. Computed here rather than by hand, for the reason the
// header gives: every previous figure was hand-derived and every one of them
// went stale between recounts.
// ---------------------------------------------------------------------------
const sites = callSites(uiSources(UI));
const surfaced = [...inCode].filter((f) => sites.has(f)).sort();
const residue = [...inCode].filter((f) => !sites.has(f)).sort();
const ghosts = [...sites.keys()].filter((f) => !inCode.has(f)).sort();
const stated = statedRatios(readFileSync(README, 'utf8'));

log(`${surfaced.length} of ${inCode.size} externs have a callZome call site in mobile-ui/src`);
log('');

// A call to a function that does not exist. Gated, because it is a real
// defect rather than a metric: the UI would throw at runtime on that path.
if (ghosts.length > 0) {
  log('DRIFT — called by the UI, but not an extern:');
  for (const f of ghosts) log(`  ${f}  (${[...sites.get(f)].sort().join(', ')})`);
  log('  These calls name a function the coordinator does not export. Either the');
  log('  extern was renamed or removed, or the call site has a typo — and the UI');
  log('  path that makes the call fails at runtime either way.');
  log('');
}

// The README's own claim about the ratio, verified rather than trusted.
const wrongRatios = stated.filter((r) => r.surfaced !== surfaced.length || r.total !== inCode.size);
if (stated.length === 0) {
  log('SETUP FAILED: README.md states no "N of M coordinator functions" ratio.');
  log('  This check gates that sentence, so its absence means the sentence moved');
  log('  or was reworded, and the count has gone unmeasured again.');
  log('');
} else if (wrongRatios.length > 0) {
  log('DRIFT — README.md states a surface count that is not the real one:');
  for (const r of wrongRatios) log(`  says "${r.text}", measured ${surfaced.length} of ${inCode.size}`);
  log('  Update the sentence to the measured figure. Do not hand-count — this');
  log('  check prints the number, and hand-counting is how it went wrong before.');
  log('');
}

// Printed on every run, green or red: the residue is what somebody has to
// have a reason for, and §9 itemises it. A list that appears only on failure
// is a list nobody reads while it is still correct.
log(`Unsurfaced (${residue.length}) — §9 carries a reason for each:`);
for (const f of residue) log(`  ${f}`);
log('');

// ---------------------------------------------------------------------------
// And that the sentence above is TRUE, which until now it merely claimed.
// Both directions fail differently, and the first is the one that actually
// happened: `get_protocol_version` sat unsurfaced and unaccounted for through
// three hand recounts of this residue.
// ---------------------------------------------------------------------------
const accounted = accountedFor(readFileSync(README, 'utf8'));
const unaccounted = accounted === null ? [] : residue.filter((f) => !accounted.has(f));
const staleRows = accounted === null
  ? []
  : [...accounted].filter((f) => !residue.includes(f)).sort();

if (accounted === null) {
  log('SETUP FAILED: README.md §9 has no "| Unsurfaced extern |" table.');
  log('  This check gates that table, so its absence means it moved or was');
  log('  reworded — and the residue has gone unaccounted for again, which is');
  log('  exactly how a function stayed off the books through three recounts.');
  log('');
} else {
  if (unaccounted.length > 0) {
    log('DRIFT — unsurfaced, and §9 gives no reason:');
    for (const f of unaccounted) log(`  ${f}`);
    log('  Each of these is a protocol surface with no screen and nothing saying');
    log('  why. Add a row to §9\'s table with the reason, or give it a surface.');
    log('');
  }
  if (staleRows.length > 0) {
    log('DRIFT — §9 accounts for functions that are not in the residue:');
    for (const f of staleRows) {
      log(`  ${f}  (${inCode.has(f) ? 'now surfaced' : 'not an extern'})`);
    }
    log('  A row explaining why something has no screen, for something that has');
    log('  one — or that no longer exists. Remove the row.');
    log('');
  }
}

// ---------------------------------------------------------------------------
// And the OTHER half of §9's surfacing claim. `accountedFor` above gates the
// functions it says have no screen; this gates the ones it says do. Two
// directions, failing differently:
//
//   Named as shipped with no call site: the sentence is stale, and it tells
//   the next person a screen exists when it does not — the error §9 records
//   costing a session's work, in the direction nobody goes looking in.
//
//   Named as shipped but not an extern at all: renamed or removed, and the
//   sentence outlived it.
// ---------------------------------------------------------------------------
const shipped = shippedNames(readFileSync(README, 'utf8'));
const shippedUnsurfaced = shipped === null ? [] : shipped.filter((f) => !sites.has(f));
const shippedPhantom = shipped === null ? [] : shipped.filter((f) => !inCode.has(f));

if (shipped === null) {
  log('SETUP FAILED: README.md §9 has no "Shipped so far:" sentence.');
  log('  This check gates that sentence, so its absence means it moved or was');
  log('  reworded — and the shipped half of the surfacing claim has gone');
  log('  unchecked again, which is the half nobody goes looking at.');
  log('');
} else {
  log(`§9 names ${shipped.length} functions as shipped; ${shipped.length - shippedUnsurfaced.length} have a call site.`);
  log('');
  if (shippedUnsurfaced.length > 0) {
    log('DRIFT — §9 says these are shipped, and nothing in mobile-ui calls them:');
    for (const f of shippedUnsurfaced) log(`  ${f}`);
    log('  Either the surface was removed and the sentence was not, or the call');
    log('  site was renamed. A sentence promising a screen that is not there is');
    log('  worse than one denying a screen that is, because nobody checks it.');
    log('');
  }
  if (shippedPhantom.length > 0) {
    log('DRIFT — §9 names these as shipped and they are not externs:');
    for (const f of shippedPhantom) log(`  ${f}`);
    log('  Renamed or removed in the zome, with the sentence left standing.');
    log('');
  }
}

// ---------------------------------------------------------------------------
// SPEC §5.2, and the first validation RULE this file checks rather than a name
// list. rustc already refuses a new entry type with no match arm; it cannot see
// whether the arm binds the author. That gap is where forgery would live.
// ---------------------------------------------------------------------------
const binding = authorBinding();
const unbound = binding === null ? [] : binding.filter((b) => b.status !== 'bound');

if (binding === null) {
  log('SETUP FAILED: no #[hdk_entry_helper] structs found in the integrity zome.');
  log('  The parser or the zome moved, so §5.2 has gone unchecked again.');
  log('');
} else {
  log(`§5.2 author binding: ${binding.length - unbound.length} of ${binding.length} entry types bind their author field to the action author.`);
  log('');
  if (unbound.length > 0) {
    log('DRIFT — an author-ish field that is not bound to the real action author:');
    for (const b of unbound) log(`  ${b.name}.${b.field}  (${b.fn}: ${b.status})`);
    log('  SPEC §5.2 requires that field to equal the authoring action\'s author.');
    log('  Unbound, an agent can author an entry attributed to somebody else, and');
    log('  rustc cannot catch it: the match arm exists, it just does not check.');
    log('');
  }
}

// ---------------------------------------------------------------------------
// SPEC §5.1 / Invariant #6. One line from refusing every deletion to permitting
// every deletion, and until now nothing would have noticed the difference.
// ---------------------------------------------------------------------------
const deletion = noDeletion();
const entryRefuses = deletion.entryArm === 'ValidateCallbackResult::Invalid';
const linkRefuses = deletion.linkArm === 'ValidateCallbackResult::Invalid';

if (deletion.entryArm === null || deletion.linkArm === null) {
  const missing = deletion.entryArm === null ? '`FlatOp::Delete`' : '`OpLink::DeleteLink`';
  log(`SETUP FAILED: no ${missing} arm found in the integrity zome.`);
  log('  Either the arm is gone — in which case those deletes now fall to');
  log('  whatever the catch-all does — or the arm stopped being a plain');
  log('  `=> Ok(ValidateCallbackResult::_)` and this parser no longer reads it.');
  log('  Both need a human.');
  log('');
} else {
  if (!entryRefuses) {
    log('DRIFT — the entry Delete arm no longer refuses:');
    log(`  it returns ${deletion.entryArm}, and §5.1 rejects any entry delete`);
    log('  outright, for every entry type without exception. rustc cannot see');
    log('  the difference, and no live probe can reach it: there is no delete');
    log('  extern to call.');
    log('');
  }
  if (!linkRefuses) {
    log('DRIFT — the DeleteLink arm no longer refuses:');
    log(`  it returns ${deletion.linkArm}, while §5.1 refuses every link delete`);
    log('  as of protocol_version 4. This arm returned Valid for versions 1-3,');
    log('  which is what made Invariant #6 true of entries and false of links;');
    log('  the version-4 fork closed it. Going back re-opens it AND disagrees');
    log('  with a protocol number that was bumped to record the change.');
    log('');
  }
  if (entryRefuses && linkRefuses) {
    log('§5.1 no-deletion: BOTH arms refuse — entry deletes and link deletes.');
    log('  Invariant #6 ("nothing is deleted") is therefore true without');
    log('  qualification, which it was not before protocol_version 4. Updates');
    log('  are still accepted; §5.1 says so rather than implying otherwise.');
  }
}

// ---------------------------------------------------------------------------
// Every "MUST be non-empty" §2 states. The gap this file's closing line has
// admitted on every green run: "the per-type rules in §2 are not" checked.
// ---------------------------------------------------------------------------
const nonEmpty = nonEmptyRules();
const nonEmptyBroken = nonEmpty
  .filter((r) => !r.guarded || !r.refuses)
  .map((r) => (!r.guarded
    ? `${r.type}.${r.field} (${r.fn}) is never checked for emptiness, and §2 says it MUST be non-empty`
    : `${r.type}.${r.field} (${r.fn}) is guarded by is_empty() but that branch does not return Invalid — it notices and permits`));
const nonEmptySetup = nonEmpty.length === 0
  ? ['no (type, field) pairs parsed from §2 at all — its tables or headings changed shape']
  : [];

if (nonEmptySetup.length > 0) {
  log('SETUP FAILED — §2 non-emptiness could not be read:');
  for (const m of nonEmptySetup) log(`  ${m}`);
  log('');
} else if (nonEmptyBroken.length > 0) {
  log('DRIFT — §2 requires a field to be non-empty and validation does not:');
  for (const m of nonEmptyBroken) log(`  ${m}`);
  log('  Each of these fields is what its entry exists to carry. A Critique with');
  log('  empty content still attaches to its target, still holds a link, still');
  log('  spends friction and still appears in every reader\'s stack — saying');
  log('  nothing. The rule is dull; dropping one is not.');
  log('');
} else {
  log(`§2 non-emptiness: ${nonEmpty.length} of ${nonEmpty.length} fields §2 requires non-empty are`);
  log('  guarded AND refused — parsed from §2\'s own tables, so adding a row');
  log('  extends this check rather than bypassing it.');
}

// ---------------------------------------------------------------------------
// SPEC §5.18 — only a membrane's founder may federate on its behalf. A
// governance rule neither §5.2's author binding nor §5.3's resolution reaches.
// ---------------------------------------------------------------------------
const fed = federationGovernance();
const fedBroken = [];
if (fed.missing) {
  fedBroken.push('validate_federation_record not found, or its parameter could not be read — '
    + '§5.18 describes a validator that is not there in a recognisable shape');
} else {
  if (!fed.fetches) fedBroken.push(`local_membrane is never fetched, so there is no Membrane to compare against`);
  if (!fed.downcasts) fedBroken.push(`the fetched entry is never resolved to a Membrane — §5.18 requires it resolve to a real one, not merely to something that deserialises`);
  if (!fed.compares) fedBroken.push(`the Membrane's creator is never compared to ${fed.binding}.author — ANY agent could then federate on ANY membrane's behalf, and §10.14 gives federation no temporal friction, so the forgery would be unrated too`);
  else if (!fed.refuses) fedBroken.push(`the creator comparison exists but its branch does not return Invalid — it detects the forgery and permits it`);
}

if (fedBroken.length > 0) {
  log('DRIFT — §5.18 federation governance:');
  for (const m of fedBroken) log(`  ${m}`);
  log('  "Only a membrane\'s own founder may declare federation on its behalf"');
  log('  is the same governance principle that gates founding the membrane at');
  log('  all. It holds only while this comparison does.');
  log('');
} else {
  log('§5.18 federation governance: local_membrane is fetched, resolved to a real');
  log('  Membrane, and its creator compared to the record author — with a refusal');
  log('  on mismatch. Only a founder can federate their own membrane.');
}

// ---------------------------------------------------------------------------
// SPEC §5.19 / §5.17 link-type counts. The set equality is the real check; the
// four integers keep the prose tied to it.
// ---------------------------------------------------------------------------
const links = linkTypeCounts();
const linkBroken = [];
if (links === null) {
  linkBroken.push('the LinkTypes enum or validate_create_link could not be read — '
    + '§5.17 and §5.19 describe a shape that is not there');
} else {
  for (const t of links.writtenUnvalidated) {
    linkBroken.push(`${t}: the coordinator writes it and validate_create_link has no branch for it — `
      + '§5.17 promises each link type "acquires a rule with its first writer", and this one did not');
  }
  for (const t of links.validatedUnwritten) {
    linkBroken.push(`${t}: has a validation branch but nothing writes it — either §5.17's list of `
      + 'unwritten types is stale, or a writer was removed and left its rule behind');
  }
  const stated = statedLinkCounts(readFileSync(SPEC, 'utf8'));
  const derived = {
    declared: links.declared.length,
    written: links.written.size,
    unconditional: links.unconditional.length,
    authorBound: links.authorBound.size,
  };
  for (const k of Object.keys(derived)) {
    if (stated[k] === null) {
      linkBroken.push(`§5.19 no longer states the ${k} count — the gate cannot check what the document does not commit to`);
    } else if (stated[k] !== derived[k]) {
      linkBroken.push(`${k}: SPEC §5.19 says ${stated[k]}, the zome says ${derived[k]}`);
    }
  }
  const named = (re) => {
    const m = re.exec(readFileSync(SPEC, 'utf8'));
    return m ? [...m[1].matchAll(/`([A-Za-z]+)`/g)].map((x) => x[1]).sort() : null;
  };
  const specUncond = named(/have no branch at all[^:]*\(§5\.17\): ([^\n]*?)\./)
    ?? named(/no branch \(§5\.17\): ([^\n]*?)\./);
  if (specUncond && specUncond.join() !== links.unconditional.join()) {
    linkBroken.push(`§5.19 names the unconditional types as [${specUncond.join(', ')}], the zome says [${links.unconditional.join(', ')}]`);
  }
  const specNotBound = named(/The remaining \*\*\d+\*\* written types — ([^—]*?)—/);
  if (specNotBound && specNotBound.join() !== links.notAuthorBound.join()) {
    linkBroken.push(`§5.19 names the validated-but-not-bound types as [${specNotBound.join(', ')}], the zome says [${links.notAuthorBound.join(', ')}]`);
  }
}

if (linkBroken.length > 0) {
  log('DRIFT — §5.17/§5.19 link-type accounting:');
  for (const m of linkBroken) log(`  ${m}`);
  log('  "Every link type anything writes is validated" is the claim these');
  log('  sections rest on, and it is a claim about two sets being equal.');
  log('  A count in prose is not held to the zome by anything else.');
  log('');
} else {
  log(`§5.17/§5.19 link types: ${links.declared.length} declared, ${links.written.size} written,`);
  log(`  and those ${links.written.size} are exactly the ones with a validate_create_link branch —`);
  log(`  checked both ways. ${links.authorBound.size} carry §5.19's base/author binding;`);
  log(`  ${links.unconditional.length} are written by nothing and have no rule (§5.17).`);
}

// ---------------------------------------------------------------------------
// Every constant SPEC names with its value. Four figures stated as fact in the
// document and defined independently in Rust.
// ---------------------------------------------------------------------------
const bounds = namedBounds();
const boundsBroken = bounds
  .filter((b) => b.spec === null || b.code === null || b.spec !== b.code)
  .map((b) => {
    if (b.spec === null) return `${b.name}: SPEC no longer states a value — the gate cannot check what the document does not commit to`;
    if (b.code === null) return `${b.name}: SPEC says ${b.spec} and no matching constant was found in either zome`;
    return `${b.name}: SPEC says ${b.spec}, the code says ${b.code}`;
  });

if (boundsBroken.length > 0) {
  log('DRIFT — a figure SPEC states is not the figure the code uses:');
  for (const m of boundsBroken) log(`  ${m}`);
  log('  A specification that states a number is making a promise a reader will');
  log('  rely on. HRR_DIM is the sharp one: §8.1 fixes the encoding at 512 x 4 =');
  log('  2048 bytes and calls the round-trip exact, so a different dimension');
  log('  silently mis-scores every resonance query against a stored trace.');
  log('');
} else {
  log(`Named bounds: ${bounds.length} of ${bounds.length} figures SPEC states match the code`);
  log(`  (${bounds.map((b) => `${b.name.replace(/ .*/, '')}=${b.spec}`).join(', ')}).`);
}

// ---------------------------------------------------------------------------
// SPEC §5.4/§5.5's target cross-check. An anti-forgery rule: the author's
// claimed target_type must be compared against the type the DHT actually holds.
// ---------------------------------------------------------------------------
const xcheck = targetCrossChecks();
const xcheckBroken = [];

if (xcheck.variants === null) {
  xcheckBroken.push('CritiqueTargetType could not be parsed — §3.4 names it as the authority '
    + 'on valid target kinds, so without it there is nothing to compare the validators against');
} else {
  for (const c of xcheck.checked) {
    if (c.missing) { xcheckBroken.push(`${c.fn} not found — §5.${c.fn.includes('critique') ? 4 : 5} describes a validator that is not there`); continue; }
    if (!c.fetches) {
      xcheckBroken.push(`${c.fn} does not fetch its target — §5.4 requires the validator to `
        + `"independently fetch" it, and without the fetch the author's claimed target_type is `
        + `simply believed`);
    }
    const missingKinds = xcheck.variants.filter((v) => !c.downcasts.includes(v));
    const extraKinds = c.downcasts.filter((d) => !xcheck.variants.includes(d));
    if (missingKinds.length > 0) {
      xcheckBroken.push(`${c.fn} cannot recognise ${missingKinds.join(', ')} — `
        + `CritiqueTargetType declares ${xcheck.variants.length} valid kinds and this validator `
        + `identifies ${c.downcasts.length}. It fails CLOSED, so the kind is refused while §3.4 `
        + `still advertises it as valid`);
    }
    if (extraKinds.length > 0) {
      xcheckBroken.push(`${c.fn} downcasts to ${extraKinds.join(', ')}, which is not a `
        + `CritiqueTargetType variant`);
    }
    if (!c.compares) {
      xcheckBroken.push(`${c.fn} never compares the derived type against ${c.binding}.target_type — `
        + `it may fetch and downcast and then act on neither, which is the one line that `
        + `actually refuses a forgery`);
    }
  }
}

if (xcheckBroken.length > 0) {
  log('DRIFT — §5.4/§5.5 target cross-check:');
  for (const m of xcheckBroken) log(`  ${m}`);
  log('  `target_type` is a field the AUTHOR fills in. Every reader that branches');
  log('  on it — the UI graph, N4L\'s alias prefixes (§9.2) — follows the label');
  log('  rather than the entry, so the typed-critique graph is only as sound as');
  log('  this comparison.');
  log('');
} else {
  log(`§5.4/§5.5 target cross-check: both validators fetch their target, recognise`);
  log(`  all ${xcheck.variants.length} CritiqueTargetType kinds, and compare the derived type`);
  log('  against the claimed one — so a mislabelled target cannot be published.');
}

// ---------------------------------------------------------------------------
// SPEC §5.3's referential integrity. The property is not "every field is
// checked" but "the exceptions are exactly the documented ones".
// ---------------------------------------------------------------------------
const ref = referentialIntegrity();
const refUndocumented = ref.found
  .filter((f) => !f.checked && !ref.exceptions.includes(`${f.type}.${f.field}`))
  .map((f) => `${f.type}.${f.field} (${f.fn}) is not cross-checked and §5.3 does not except it`);
const refStaleException = ref.exceptions
  .filter((e) => { const f = ref.found.find((x) => `${x.type}.${x.field}` === e); return f && f.checked; })
  .map((e) => `${e} IS cross-checked now, but §5.3 still lists it as the exception`);
const refSetupFailed = ref.found.length === 0
  ? ['no (type, field) pairs found at all — §5.3\'s field list or the entry structs changed shape']
  : [];

if (refSetupFailed.length > 0) {
  log('SETUP FAILED — §5.3 referential integrity could not be read:');
  for (const m of refSetupFailed) log(`  ${m}`);
  log('');
} else if (refUndocumented.length > 0 || refStaleException.length > 0) {
  log('DRIFT — §5.3 and the validators disagree about what resolves:');
  for (const m of refUndocumented) log(`  ${m}`);
  for (const m of refStaleException) log(`  ${m}`);
  log('  §5.3 grants exactly one exception and explains at length why it is');
  log('  safe. A second one nobody wrote down is a guarantee the document');
  log('  claims and the zome does not provide — and an exception that quietly');
  log('  became checked leaves §5.3 describing a zome that no longer exists.');
  log('');
} else {
  const n = ref.found.length;
  log(`§5.3 referential integrity: ${n - ref.exceptions.length} of ${n} reference fields`);
  const ex = ref.exceptions.length;
  log(`  resolve their target, and the ${ex} that ${ex === 1 ? 'does' : 'do'} not ${ex === 1 ? 'is' : 'are'} exactly what`);
  log(`  §5.3 excepts (${ref.exceptions.join(', ')}).`);
}

// ---------------------------------------------------------------------------
// SPEC §6's friction table, against the integrity zome and the coordinator.
// Ten literals in three files held equal by a comment until now.
// ---------------------------------------------------------------------------
const friction = frictionTable();
const frictionBroken = [];
const frictionUnparsed = [];

if (friction.length === 0) {
  frictionUnparsed.push('no rows parsed out of §6 at all — the table moved or changed shape');
} else {
  for (const r of friction) {
    const missing = Object.entries({
      'the §6 window': r.specWindow, 'the DHT window': r.dhtWindow, 'the DHT limit': r.dhtLimit,
      'the coordinator window': r.coordWindow, 'the coordinator limit': r.coordLimit,
    }).filter(([, v]) => v === null).map(([k]) => k);
    if (missing.length > 0) { frictionUnparsed.push(`${r.type}: could not read ${missing.join(', ')}`); continue; }

    if (r.dhtLimit !== r.limit || r.dhtWindow !== r.specWindow) {
      frictionBroken.push(`${r.type}: §6 says ${r.limit} per ${r.windowText} `
        + `(${r.specWindow}s), DHT enforces ${r.dhtLimit} per ${r.dhtWindow}s `
        + `— the DOCUMENTED cutoff is not the enforced one`);
    }
    if (r.coordLimit !== r.dhtLimit || r.coordWindow !== r.dhtWindow) {
      const dir = r.coordLimit > r.dhtLimit
        ? 'the client will let writes through that validation then refuses, so §5.21\'s "courtesy" becomes a lie'
        : 'the client refuses writes the protocol would accept, inventing a limit nobody specified';
      frictionBroken.push(`${r.type}: coordinator ${r.coordLimit} per ${r.coordWindow}s vs `
        + `DHT ${r.dhtLimit} per ${r.dhtWindow}s — ${dir}`);
    }
  }
}

if (frictionUnparsed.length > 0) {
  log('SETUP FAILED — §6 friction could not be read:');
  for (const m of frictionUnparsed) log(`  ${m}`);
  log('  A number this check cannot find is a number it is not guarding. Fix the');
  log('  parser or the shape it reads, rather than leaving it quietly unchecked.');
  log('');
}
if (frictionBroken.length > 0) {
  log('DRIFT — SPEC §6 and the code disagree about a rate limit:');
  for (const m of frictionBroken) log(`  ${m}`);
  log('  §6 says "Every row is an absolute cutoff. Nothing in this protocol can');
  log('  be bought past." That sentence is only true while these agree.');
  log('');
}
if (friction.length > 0 && frictionBroken.length === 0 && frictionUnparsed.length === 0) {
  log(`§6 friction: ${friction.length} of ${friction.length} rows agree across SPEC, the`);
  log('  integrity zome and the coordinator — window and ceiling both.');
}

const countDrift = ghosts.length > 0 || stated.length === 0 || wrongRatios.length > 0
  || accounted === null || unaccounted.length > 0 || staleRows.length > 0
  || shipped === null || shippedUnsurfaced.length > 0 || shippedPhantom.length > 0
  || binding === null || unbound.length > 0
  || deletion.entryArm === null || deletion.linkArm === null
  || !entryRefuses || !linkRefuses
  || frictionBroken.length > 0 || frictionUnparsed.length > 0
  || refUndocumented.length > 0 || refStaleException.length > 0 || refSetupFailed.length > 0
  || xcheckBroken.length > 0
  || boundsBroken.length > 0
  || linkBroken.length > 0
  || fedBroken.length > 0
  || nonEmptyBroken.length > 0 || nonEmptySetup.length > 0;

if (undocumented.length === 0 && phantom.length === 0 && !countDrift) {
  log('NO DRIFT: every extern is listed, every listed function exists, every UI');
  log('call names a real extern, README.md states the measured ratio, and every');
  log('unsurfaced extern has a reason in §9 — checked, not just claimed.');
  log('(§5.1, §5.2, §5.3, §5.4, §5.5, §5.6, §5.18, §6, the figures §8 states and');
  log(`§2's ${nonEmpty.length} non-emptiness rules are checked now — about ${9 + nonEmpty.length} of SPEC's ~105`);
  log('MUSTs. A call site is still reach, not proof a function is well surfaced.)');
  process.exit(0);
}
process.exit(1);
