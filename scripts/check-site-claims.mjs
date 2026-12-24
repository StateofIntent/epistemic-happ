#!/usr/bin/env node
// ============================================================================
// scripts/check-site-claims.mjs — docs/open-work.md row 7.39, public arm.
//
// EVERY COUNTED CLAIM ON THE PUBLIC PAGE, AGAINST THE THING THAT DETERMINES IT.
//
// WHY THIS EXISTS. `site/index.html` is the most outward-facing document in
// this repository — it is served at
// <https://stateofintent.github.io/epistemic-happ/> to anyone, with no login —
// and until this file existed **nothing re-measured a single number on it.**
// `check-prose-claims.mjs` reads an explicit six-document `FILES` list and the
// page was not in it; `check-outbound-claims.mjs` takes a named draft and is
// hand-run by design. So the one document strangers read was the one document
// no gate could see. That is row 7.39's hazard with a URL on it.
//
// WHY IT MAY BE IN CI WHEN `check-outbound-claims.mjs` MUST NOT BE. That file
// refuses CI for a stated reason: its inputs live in `docs/funding/`, which is
// in `.git/info/exclude`, so a CI job would grep an absent directory, find
// nothing and go green — the vacuous green this repository refuses. **That
// argument does not reach here, because `site/index.html` is tracked.** A
// runner that checks the repository out has the page. The one way this could
// still go vacuously green is the page being renamed or the figure grid
// rewritten, so both are asserted below and both exit 2 rather than 0.
//
// ---------------------------------------------------------------------------
// WHAT IT READS, AND WHY IT IS THE RENDERED TEXT RATHER THAN A DATA ATTRIBUTE
// ---------------------------------------------------------------------------
//
// The obvious build is `data-claim="integrity-lines" data-measured="4016"` on
// each cell, and it was rejected: an attribute and the visible number are two
// copies, and two copies drift — which is the entire subject of this file. So
// this reads **the digits a stranger actually sees**, out of the figure grid's
// own markup and out of the prose around it. There is one copy, and the gate
// reads it.
//
// ---------------------------------------------------------------------------
// WHY COMPARING AGAINST TOTALS IS SAFE HERE AND IS NOT SAFE IN README.md
// ---------------------------------------------------------------------------
//
// `check-prose-claims.mjs` measured the cost of adjudicating prose counts
// against totals and got **63 "stale" claims on prose that is entirely
// correct**, because "one harness does X" and "four harnesses cover Y" are
// contextual claims, not assertions about how many the suite holds. It
// therefore prints an inventory and exits zero.
//
// **The public page is a different corpus and that is a property of the page,
// not an optimism about it.** Its figures live in a block titled *"Counted, not
// estimated"* whose every cell is a total by construction, and the handful of
// repeats elsewhere restate the same totals. So the claims here CAN be
// adjudicated — and each one is adjudicated against a counter, never against
// another document. Local, contextual and rhetorical numbers on the page
// ("Five kinds of objection", "Nine layers", "ten thousand generated claims")
// are not in the table below and are not matched by anything in it; the ones
// that are countable but have no mechanical enumeration are named in
// UNCOVERED, so the gap is a statement rather than a silence.
//
// ---------------------------------------------------------------------------
// THE TIERS
// ---------------------------------------------------------------------------
//
// MEASURED (exits 1). A figure this repository determines. Read from the
// authority and never from another document: `callable` is parsed the way
// `check-spec-drift.mjs` parses it, because that is the gate which asserts set
// equality over SPEC §10 and it is therefore the authority on what a callable
// zome function is.
//
// LOWER BOUND (exits 1 only when the page claims MORE than exists). The merged
// pull request count only ever goes up, so a page saying 580 when 581 have
// merged is understating and is true; a page saying 600 is false. Red on
// overstatement only. Needs the network, so when the API is unreachable this
// reports CANNOT VERIFY and does not pass silently.
//
// CANNOT VERIFY (exits 2). The page is missing, the figure grid did not parse,
// or a claim below was not found on the page at all. **A claim this gate
// cannot locate is the failure mode it is least allowed**, because that is
// precisely how a check keeps passing after the thing it watched was reworded.
// Every MEASURED claim therefore asserts it matched at least once.
//
// ---------------------------------------------------------------------------
// WHAT THE FIRST RUN FOUND, which is why the comments above are not theory
// ---------------------------------------------------------------------------
//
// Three figures on the live public page were wrong, and two of the three are
// defects this repository has already found, fixed and written down elsewhere:
//
//   1. **77 live-conductor harnesses → 75.** `scripts/live-verify/` holds 77
//      `.mjs` files and two of them are shared modules, not harnesses.
//      `check-harness-counts.mjs:207` excludes exactly those two and measures
//      75, and `check-prose-claims.mjs`'s own header records making this same
//      mistake and correcting it: *"SHARED MODULES ARE NOT HARNESSES, and
//      counting them as such made this file measure 68 where
//      check-harness-counts measures 66 — two scripts in one repository
//      disagreeing about the artifact one of them ADJUDICATES."* The public
//      page was the third surface, and the only one a stranger reads.
//
//   2. **98 callable functions → 95.** `site/README.md` recorded the
//      instrument as `grep -c '#[hdk_extern]'`, and three of those 98 matches
//      are the string `#[hdk_extern]` written inside COMMENTS, at
//      coordinator lines 5667, 7533 and 8438. A fourth and fifth are
//      `#[hdk_extern(infallible)]` — `metabolic_tick`, which the host
//      schedules and no caller can call — which a looser pattern picks up for
//      100. The callable surface is 95. This is the `.check()` defect in a new
//      place: `check-prose-claims.mjs` records fixing a counter that matched
//      Playwright's `.check()` after a dot, and records measuring the
//      comment-match worry in `scripts/live-verify` and finding it
//      **unrealised there** — it is realised here.
//
//   3. **"15 — run on every change" → 11.** `scripts/check-*.mjs` holds 15
//      files, which is what was counted, but four of them are hand-run and are
//      in no workflow: `check-load-bearing`, `check-outbound-claims`,
//      `check-prose-claims` and `check-stale-blockers`. The number was right
//      and the verb was false. A page that says "run on every change" is
//      claiming enforcement, so enforcement is what gets counted here.
//
// The figure that prompted the audit had already been corrected once: the
// source draft said **21 document and spec gates**, which is
// `ls scripts/*.mjs | wc -l` — every top-level script, including a spike, a
// generator, a coverage reporter, a history reader, a corpus measurement and
// `ci-scope.mjs`, none of which gate anything. Correcting 21 to 15 moved the
// claim onto the right set of files and left it on the wrong verb, and nothing
// in the repository could see either version. That is this file's whole
// argument for existing.
//
// ---------------------------------------------------------------------------
// THIS GATE COUNTS ITSELF, AND THAT IS INTENDED
// ---------------------------------------------------------------------------
//
// `enforcedGates()` counts the gates wired into a workflow, and this file is
// one of them. So adding or removing a gate changes the figure the page must
// state, and the page goes red until it is updated. That is the correct
// direction: the alternative is a hand-maintained exclusion for this file,
// which is a stated number inside the tool that exists to find stated numbers.
// ============================================================================

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

// The two simulations whose figures this gate adjudicates. Imported as modules
// rather than spawned, so a throw here is a RED on this gate rather than a
// subprocess exit code nobody reads — `an-exit-code-is-not-a-measurement`.
// Both are pure and seeded: no clock, no network, no filesystem.
import * as superadd from './superadditive-scoring.mjs';
import * as sweep from './strategic-attacker-sweep.mjs';
import * as fa from './flash-attack-sim.mjs';
import * as sta from './strategic-timing-attack.mjs';
import * as cc from './capacity-ceiling.mjs';
import * as gc from './gate-composition.mjs';
import * as ci from './configuration-invariance.mjs';
import * as apc from './above-the-prune-cap.mjs';
import * as rp from './relation-pricing.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
// EVERY PUBLIC PAGE, NOT ONE. `site/how-it-works.html` was added 2026-11-26
// and carries more counted claims than the landing page does — which is
// exactly how the original hazard happened: a second outward-facing surface
// nothing re-measures. A page added to `site/` and NOT added here is ungated,
// so `assertEveryPageCovered()` below fails the run rather than leaving that
// to be noticed.
const PAGES = ['site/index.html', 'site/how-it-works.html', 'site/where-it-sits.html'];

// --------------------------------------------------------------- the counters
// Each MEASURES. A counter that is itself a hand-written number would put this
// file in the class of defect it exists to catch.

const integrity = () => read('dna/integrity/src/lib.rs');
const coordinator = () => read('dna/coordinator/src/lib.rs');
const lines = (s) => s.split('\n').length - 1;

const protocolVersion = () => {
  const m = integrity().match(/PROTOCOL_VERSION[^=\n]*=\s*(\d+)/);
  if (!m) throw new Error('dna/integrity/src/lib.rs declares no PROTOCOL_VERSION');
  return Number(m[1]);
};

const enumBody = (src, name) => {
  const m = src.match(new RegExp(`pub enum ${name}\\s*\\{([\\s\\S]*?)\\n\\}`));
  if (!m) throw new Error(`dna/integrity/src/lib.rs has no \`pub enum ${name}\``);
  return m[1];
};
// TEXT-TAKING FORMS, SO THE SHARED PRODUCERS CAN BE TESTED ON FIXTURES RATHER
// THAN ON THE LIVE FILE. `variantsOf` backs three adjudicated claims and
// `constInt` two, and agreement between a helper's dependents cannot test the
// helper — which is how `enforcedGates` stayed wrong while every claim resting
// on it passed. A fixture is the only thing that tests a parser.
const variantsOfIn = (src, name) =>
  (enumBody(src, name).match(/^\s+[A-Z][A-Za-z]*\s*,/gm) || []).length;
const variantsOf = (name) => variantsOfIn(integrity(), name);

/** A named `const NAME: ty = <int>;` in the integrity zome. */
const constIntIn = (src, name) => {
  const m = src.match(new RegExp(`${name}[^=\\n]*=\\s*([0-9*\\s]+);`));
  if (!m) throw new Error(`dna/integrity/src/lib.rs declares no ${name}`);
  // the tenure constant is written `30 * 24 * 3600`, so evaluate the product
  return m[1].split('*').map((x) => Number(x.trim())).reduce((a, b) => a * b, 1);
};
const constInt = (name) => constIntIn(integrity(), name);

const entryTypes = () => (enumBody(integrity(), 'EntryTypes').match(/^\s+[A-Z][A-Za-z]*\(/gm) || []).length;
const linkTypes = () => (enumBody(integrity(), 'LinkTypes').match(/^\s+[A-Z][A-Za-z]*,/gm) || []).length;

// PARSED THE WAY `check-spec-drift.mjs:198` PARSES IT, deliberately and by
// copy. That script asserts set equality between these names and SPEC §10, so
// it is the authority on what counts as a callable zome function, and a second
// expression here that merely looked right is how three scripts came to report
// 95, 98 and 100 for one artifact. The agreement is asserted in main() rather
// than assumed, the way `check-prose-claims.mjs` asserts SHARED_MODULES
// against its source.
const CALLABLE_RE = /#\[hdk_extern\][^\n]*\n(?:\s*(?:\/\/[^\n]*|#\[[^\]]*\])\n)*\s*pub fn\s+([a-z_0-9]+)/g;
const callableNames = () => [...coordinator().matchAll(CALLABLE_RE)].map((m) => m[1]);
const callable = () => callableNames().length;

// SHARED MODULES ARE NOT HARNESSES. Duplicated from
// `check-harness-counts.mjs:207` rather than imported, because that script
// does not export it — and checked against it in main(), because a copy that
// drifts is what put 77 on the public page.
// ⛔ MIRRORS `check-harness-counts.mjs` AND IS ASSERTED AGAINST IT below:
// two scripts in one repository disagreeing about the artifact one of them
// adjudicates is the defect that header records. `observed-records.mjs` was
// missing from all three for a day after #755 shipped it.
const SHARED_MODULES = new Set(['chromium.mjs', 'declared-wait.mjs',
  'observed-records.mjs', 'clean-sandbox.mjs']);
const harnessFiles = () =>
  readdirSync(join(ROOT, 'scripts/live-verify'))
    .filter((f) => f.endsWith('.mjs') && !SHARED_MODULES.has(f));
const harnesses = () => harnessFiles().length;
const harnessLines = () =>
  harnessFiles().reduce((n, f) => n + lines(read(`scripts/live-verify/${f}`)), 0);

// THE GATES, AND THE DISTINCTION THE PAGE'S VERB TURNS ON. `gateFiles()` is
// how many exist; `enforcedGates()` is how many a workflow runs. The page
// claims the second and counted the first.
const gateFiles = () => readdirSync(join(ROOT, 'scripts')).filter((f) => /^check-.*\.mjs$/.test(f));
const workflowText = () =>
  readdirSync(join(ROOT, '.github/workflows'))
    .filter((f) => f.endsWith('.yml'))
    .map((f) => read(`.github/workflows/${f}`))
    .join('\n');
// MATCHED AS AN INVOCATION — `node scripts/<name>` — AND THIS LINE HAS NOW BEEN
// WRONG IN BOTH DIRECTIONS IN ONE SESSION. The history is the point.
//
// IT STARTED AS `wf.includes(\`scripts/${f}\`)`. I judged that wrong because
// three gates — check-load-bearing, check-outbound-claims, check-prose-claims —
// appear in the workflows without that prefix, and "fixed" it to a bare basename
// match. That raised enforcement from 14 to 17 and I edited the PUBLIC PAGE to
// match.
//
// THE FIX WAS THE ERROR. Those three appear ONLY IN COMMENTS — live-verify.yml
// lines 74, 242-277 and pages.yml line 12 discuss them; nothing runs them. A
// basename match counts a mention as an invocation, which is the same defect as
// the grep-over-prose sweeps row 8.88 records: matching where a thing is NAMED
// rather than where it is USED.
//
// AND IT WAS CAUGHT BY THE DIFFERENTIAL TEST BUILT ONE STEP LATER, not by
// review: deriving enforcement a second way — extracting `node scripts/X.mjs`
// invocations from the YAML — gave 14 against the basename rule's 17, and two
// derivations that disagree mean one is wrong. The original gate's own
// instruction said "fix the page, not this gate, UNLESS the counter is wrong",
// and I concluded it was wrong on the weaker of two available tests.
//
// SO THE FORM BELOW IS THE STRONGEST OF THE THREE: an invocation, not a path
// mention, not a basename. It is what the independent derivation used, and the
// two now agree BY CONSTRUCTION rather than by coincidence — which means this
// agreement carries no information either, and the selftest below is what
// actually tests it.
const enforcedGates = () => {
  const wf = workflowText();
  return gateFiles().filter((f) => wf.includes(`node scripts/${f}`));
};
const handRunGates = () => {
  const run = new Set(enforcedGates());
  return gateFiles().filter((f) => !run.has(f));
};

// Needs the network. Never a hard failure on unreachability — that is the
// CANNOT VERIFY tier, and a silent pass here would be the vacuous green.
const mergedPRs = () => {
  const out = execFileSync('gh', [
    'api', '-X', 'GET', 'search/issues',
    '-f', 'q=repo:StateofIntent/epistemic-happ is:pr is:merged',
    '--jq', '.total_count',
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000 });
  const n = Number(out.trim());
  if (!Number.isFinite(n) || n <= 0) throw new Error(`unreadable total_count: ${out.trim()}`);
  return n;
};

// ----------------------------------------------------------------- the claims
// `grid` is the <dt> label in the "Counted, not estimated" block, or null for a
// figure that appears only in prose. `sweep` finds every OTHER statement of the
// same figure on the page; each pattern must capture the number in group 1.
// A claim that matches nowhere is CANNOT VERIFY, never a pass.
const CLAIMS = [
  {
    id: 'protocol-version',
    what: 'protocol version',
    grid: 'Protocol version',
    sweep: [/protocol\s+v(\d+)\b/i, /protocol version\s+(\d+)\b/i],
    measure: protocolVersion,
    authority: 'PROTOCOL_VERSION in dna/integrity/src/lib.rs',
  },
  {
    id: 'integrity-lines',
    what: 'integrity zome lines',
    grid: 'Integrity zome',
    sweep: [/([\d,]+)\s+lines of it/i],
    measure: () => lines(integrity()),
    authority: 'wc -l dna/integrity/src/lib.rs',
  },
  {
    id: 'entry-types',
    what: 'entry types',
    grid: null,
    sweep: [/([\d,]+)\s+entry types/i],
    measure: entryTypes,
    authority: 'the EntryTypes enum in dna/integrity/src/lib.rs',
  },
  {
    id: 'link-types',
    what: 'link types',
    grid: null,
    sweep: [/([\d,]+)\s+link types/i, /typed links,\s+([\d,]+)\s+kinds/i],
    measure: linkTypes,
    authority: 'the LinkTypes enum in dna/integrity/src/lib.rs',
  },
  {
    id: 'coordinator-lines',
    what: 'coordinator zome lines',
    grid: 'Coordinator zome',
    sweep: [],
    measure: () => lines(coordinator()),
    authority: 'wc -l dna/coordinator/src/lib.rs',
  },
  {
    id: 'callable',
    what: 'callable zome functions',
    grid: null,
    sweep: [/([\d,]+)\s+callable functions/i],
    measure: callable,
    authority: "#[hdk_extern] pub fn in the coordinator, parsed as check-spec-drift.mjs parses it",
  },
  {
    id: 'harnesses',
    what: 'verification harnesses',
    grid: 'Verification harness',
    sweep: [/([\d,]+)<\/b>\s+live-conductor harnesses/i, /([\d,]+)\s+live-conductor harnesses/i],
    measure: harnesses,
    authority: 'scripts/live-verify/*.mjs less the two shared modules',
  },
  {
    id: 'harness-lines',
    what: 'verification harness lines',
    grid: null,
    sweep: [/([\d,]+)\s+lines<\/small>/i],
    measure: harnessLines,
    authority: 'wc -l over the harnesses, less the two shared modules',
  },
  {
    id: 'gates',
    what: 'document & spec gates run on every change',
    grid: 'Document &amp; spec gates',
    sweep: [],
    measure: () => enforcedGates().length,
    authority: 'scripts/check-*.mjs referenced by a file in .github/workflows/',
  },
  {
    // THE OTHER HALF OF THE SAME CLAIM, AND IT WAS UNWATCHED UNTIL 2026-11-30.
    // The grid cell reads "13 run on every change · 4 more by hand". Only the
    // first number was measured, so the second drifted: five check-*.mjs are in
    // no workflow (load-bearing, outbound-claims, prose-claims, rationale-drift,
    // stale-blockers) and the page said four. This gate's whole argument is that
    // a hand-stated figure on a page served to strangers goes stale with nothing
    // watching — asserting one half of a sentence and not the other is that
    // argument half-applied.
    id: 'gates-by-hand',
    what: 'document & spec gates that are hand-run',
    grid: null,
    sweep: [/(\d+)\s+more by hand/i],
    measure: () => gateFiles().length - enforcedGates().length,
    authority: 'scripts/check-*.mjs never INVOKED as `node scripts/<name>` in any \n'
      + 'workflow — a basename match counted comment mentions as invocations, 2026-12-02',
  },
  {
    id: 'critique-modes',
    what: 'critique modes',
    grid: null,
    sweep: [/([\d,]+)\s+critique modes/i, /one of ([\d,]+) modes/i],
    measure: () => variantsOf('CritiqueMode'),
    authority: 'the CritiqueMode enum in dna/integrity/src/lib.rs',
  },
  {
    id: 'evidence-types',
    what: 'evidence types',
    grid: null,
    sweep: [/([\d,]+)\s+evidence types/i],
    measure: () => variantsOf('EvidenceType'),
    authority: 'the EvidenceType enum in dna/integrity/src/lib.rs',
  },
  {
    id: 'settlement-states',
    what: 'settlement states',
    grid: null,
    sweep: [/([\d,]+)\s+settlement states/i],
    measure: () => variantsOf('SettlementState'),
    authority: 'the SettlementState enum in dna/integrity/src/lib.rs',
  },
  {
    id: 'critique-cap',
    what: 'critiques per window per agent',
    grid: null,
    sweep: [/([\d,]+)\s+critiques (?:an|per) hour/i, /([\d,]+)\s+critiques \/ hour/i, /cap of ([\d,]+) critiques per window/i],
    measure: () => constInt('CRITIQUE_MAX_PER_WINDOW_VALIDATION'),
    authority: 'CRITIQUE_MAX_PER_WINDOW_VALIDATION in dna/integrity/src/lib.rs',
  },
  {
    id: 'tenure-days',
    what: 'days of tenure before an attestation grant',
    grid: null,
    sweep: [/([\d,]+)\s+days of tenure/i],
    measure: () => constInt('ATTESTATION_GRANT_MIN_TENURE_SECS_VALIDATION') / 86400,
    authority: 'ATTESTATION_GRANT_MIN_TENURE_SECS_VALIDATION in dna/integrity/src/lib.rs',
  },
  // ------------------------------------------------------------------------
  // ADDED 2026-12-13, WITH THE SIMULATION RESULTS. Four figures went onto the
  // public page from two seeded simulations, and before this block nothing
  // re-measured them — the exact gap row 7.39 opened this file for, reopened
  // by new prose rather than by drift.
  //
  // ⛔ WHY THESE ARE ADJUDICABLE WHEN "two pilot operators" IS NOT. They are
  // statements about code in this tree, computed by functions in this tree,
  // from seeds that are parameters rather than clocks. `strategyMedians` and
  // `concentrationDelta` were factored out of their study blocks the same day
  // SO THAT this gate and the printed study call one implementation; a gate
  // holding its own copy of the formula would stop catching exactly the
  // changes it exists to catch.
  //
  // ⛔ WHAT THEY DO NOT CHECK, and it is the important half: that the
  // simulation MODELS the protocol. A green here means the page quotes the
  // sweep correctly. Whether the sweep's attacker resembles a real one is row
  // 1.44's subject, and no gate settles it.
  {
    id: 'concentration-50',
    what: 'concentration cost of the squared scorer on 50 shares (%)',
    grid: null,
    sweep: [/concentration by <strong>([\d.]+)%<\/strong> on fifty accounts/i],
    measure: () => Math.round(superadd.concentrationDelta('x^2', 50)),
    authority: 'concentrationDelta("x^2", 50) in scripts/superadditive-scoring.mjs',
  },
  {
    id: 'concentration-200',
    what: 'concentration cost of the squared scorer on 200 shares (%)',
    grid: null,
    sweep: [/<strong>([\d.]+)%<\/strong> on two\s*\n?\s*hundred/i],
    measure: () => Math.round(superadd.concentrationDelta('x^2', 200)),
    authority: 'concentrationDelta("x^2", 200) in scripts/superadditive-scoring.mjs',
  },
  {
    id: 'top-holder-share',
    what: "the squared scorer's top holder, as a share of all score (%)",
    grid: null,
    sweep: [/largest holder on <strong>([\d.]+)%<\/strong> of all score/i],
    measure: () => Math.round(superadd.topShareUnder('x^2', 50) * 100),
    authority: 'topShareUnder("x^2", 50) in scripts/superadditive-scoring.mjs',
  },
  {
    id: 'patient-gain',
    what: 'the patient attacker\'s gain over the recorded same-hour figure at 40 keys',
    grid: null,
    sweep: [/spread across epochs buys <strong>([\d.]+)&times;<\/strong>/i],
    measure: () => {
      const NOW = 86400 * 365;
      const rec = fa.concentrationBurst(40, NOW, 7)[0];
      const str = sta.strategicConcentration(40, NOW).links[0];
      const w = (l) => fa.effectiveConductance(l.base, l.createdAt, l.reinforcementTs, NOW, {});
      return Number((w(str) / w(rec)).toFixed(1));
    },
    authority: 'strategicConcentration(40) / concentrationBurst(40) under the shipped ratchet — row 1.65\'s own parameters',
  },
  {
    id: 'patient-ceiling',
    what: 'the decay clock\'s stock ceiling for one link fed at the ratchet\'s cap',
    grid: null,
    sweep: [/stock saturates at <strong>([\d,]+)<\/strong>/i],
    measure: () => Math.round(cc.stockCeiling()),
    authority: 'stockCeiling() in scripts/capacity-ceiling.mjs = cap/(1 − 2^(−epoch/halfLife)), row 1.66',
  },
  {
    // Row 1.67's two new public figures. Both are RECOMPUTED from the
    // instrument rather than compared against a stored copy, for the reason
    // this file's header gives: an attribute and the visible number are two
    // copies, and two copies drift.
    id: 'brake-strategy-penalty',
    what: 'how much less a second gate is worth against a strategic attacker',
    grid: null,
    sweep: [/worth <strong>(\d+)% less<\/strong>\s*against a strategic attacker/i],
    measure: () => {
      const H = 20; const d = 16; const E = 8;
      const r = gc.brakeFactor('random', { H, d, E }).factor;
      const dv = gc.brakeFactor('derived', { H, d, E }).factor;
      return Math.round(100 * (dv - r) / r);
    },
    authority: 'brakeFactor() in scripts/gate-composition.mjs at the prereg cell (H=20, d=16, E=8), row 1.67 H1',
  },
  {
    id: 'relation-price-attacker',
    what: 'relations per identity for the attacker\'s cheapest non-dangling wiring (row 1.70 P2)',
    grid: null,
    sweep: [/wired as a ring carry <strong>(\d\.\d\d)<\/strong> endorsements each/i],
    measure: () => Number(rp.relations('cycle').perIdentity.toFixed(2)),
    authority: 'relations(cycle) in scripts/relation-pricing.mjs, row 1.70 P2',
  },
  {
    id: 'relation-price-honest',
    what: 'relations per identity for an honest member, measured off the generator (row 1.70 P2)',
    grid: null,
    sweep: [/honest\s*\n?\s*participant in the same population carries <strong>(\d\.\d\d)<\/strong>/i],
    // ⛔ MEASURED, NOT THE `grants` PARAMETER ECHOED BACK: spread varies the
    // out-degree, so this is 4.18 and not 4.00, and a probe in the instrument
    // asserts the population is members − roots because the roots are a SUBSET.
    measure: () => Number(rp.honestPerIdentity().mean.toFixed(2)),
    authority: 'honestPerIdentity() in scripts/relation-pricing.mjs, row 1.70 P2',
  },
  {
    id: 'cap-thin-keeps',
    what: 'what a thinly wired attack keeps at the SHIPPED cap (row 1.69 P6)',
    grid: null,
    sweep: [/keeps <strong>(\d+\.\d\d)%<\/strong> of the weight it would have had/i],
    measure: () => Number((100 * apc.cell('cycle', { keys: 2500, cap: apc.SHIPPED_CAP }).ratio).toFixed(2)),
    authority: 'cell(cycle, 2500 keys vs MAX_SHARE_NODES) in scripts/above-the-prune-cap.mjs, row 1.69 P6',
  },
  {
    id: 'cap-hub-keeps',
    what: 'what a hub-and-spoke attack keeps at the SHIPPED cap (row 1.69 P6)',
    grid: null,
    sweep: [/hub-and-spoke arrangement keeps (\d+)%/i],
    measure: () => Math.round(100 * apc.cell('star', { keys: 2500, cap: apc.SHIPPED_CAP }).ratio),
    authority: 'cell(star, 2500 keys vs MAX_SHARE_NODES) in scripts/above-the-prune-cap.mjs, row 1.69 P6',
  },
  {
    id: 'cap-layered-keeps',
    what: 'what a layered attack keeps at the SHIPPED cap (row 1.69 P6)',
    grid: null,
    sweep: [/a layered one (\d+)%/i],
    // ⛔ THE EXPENSIVE ONE, ~19s: a 2,500-key three-layer shape is ~1.95M
    // internal edges. It is pinned anyway rather than left unchecked, because a
    // number on a page served to strangers with no authority behind it is the
    // exact defect this gate exists for. If gate runtime ever matters more than
    // this figure, delete the figure from the page — not the pin.
    measure: () => Math.round(100 * apc.cell('krClosed', { keys: 2500, cap: apc.SHIPPED_CAP }).ratio),
    authority: 'cell(krClosed, 2500 keys vs MAX_SHARE_NODES) in scripts/above-the-prune-cap.mjs, row 1.69 P6',
  },
  {
    id: 'cap-form-shortfall',
    what: 'how badly the dense-case formula under-predicts a thin attack (row 1.69)',
    grid: null,
    sweep: [/by up to <strong>(\d+\.\d\d)&times;<\/strong>/i],
    // ⛔ The WORST sparse cell, which is ring2 at the scaled cap. Computed, not
    // restated: a change to alpha or to the prune moves this and the page fails.
    measure: () => {
      const r = apc.cell('ring2', { keys: 600, cap: 300 });
      return Number((r.ratio / apc.closedForm(r.f)).toFixed(2));
    },
    authority: 'cell(ring2, 600 keys vs cap 300) / closedForm(f) in scripts/above-the-prune-cap.mjs, row 1.69',
  },
  {
    id: 'prune-loss-clique',
    what: 'the share a densely wired clique loses to the shipped prune',
    grid: null,
    sweep: [/densely wired clique loses about <strong>(\d+)%<\/strong>/i],
    measure: () => ci.prunedLoss('clique'),
    authority: 'prunedLoss() in scripts/configuration-invariance.mjs, row 1.68 H2d',
  },
  {
    id: 'prune-loss-bipartite',
    what: 'the share a two-sided split loses to the shipped prune',
    grid: null,
    sweep: [/two-sided split loses <strong>(\d+)%<\/strong>/i],
    measure: () => ci.prunedLoss('bipartite'),
    authority: 'prunedLoss() in scripts/configuration-invariance.mjs, row 1.68 H2d',
  },
  {
    id: 'shape-edge-span',
    what: 'the internal-edge span across the wirings the page says return the same weight',
    grid: null,
    sweep: [/spans a <strong>(\d+)&times;<\/strong>\s*\n?\s*range in internal connections/i],
    measure: () => {
      const e = ci.NO_DANGLE.map((t) => ci.TOPOLOGIES[t](Array.from({ length: 100 }, (_, i) => `s${i}`)).length);
      return Math.round(Math.max(...e) / Math.min(...e));
    },
    authority: 'TOPOLOGIES in scripts/configuration-invariance.mjs, row 1.68 H1',
  },
  {
    id: 'shape-depth-ratio',
    what: 'the per-hop weight ratio down a chain, which the page prints to six figures',
    grid: null,
    sweep: [/falls by exactly <strong>(0\.\d{6})<\/strong> per hop/i],
    // ⛔ THE PAGE PRINTS SIX FIGURES, SO THE GATE COMPARES SIX. It is (1-alpha)
    // by derivation, and the point of pinning it is that a change to the
    // shipped alpha default must change the page or fail here.
    measure: () => Number((1 - sweep.ALPHA_DEFAULT).toFixed(6)),
    authority: 'ALPHA_DEFAULT in scripts/strategic-attacker-sweep.mjs (= SHARE_ALPHA_DEFAULT), row 1.68 H2c',
  },
  {
    id: 'shape-effective-depth',
    what: 'the depth at which a buried key is worth under one percent of a key',
    grid: null,
    sweep: [/more than about <strong>(\d+)<\/strong> hops behind/i],
    measure: () => Math.round(Math.log(0.01) / Math.log(1 - sweep.ALPHA_DEFAULT)),
    authority: 'ln(0.01)/ln(1-alpha) at the shipped alpha, row 1.68 H2c',
  },
  {
    id: 'brake-gain-unbraked',
    what: 'the strategic attacker\'s gain over a random one, with no brake',
    grid: null,
    sweep: [/\((\d\.\d\d)&times; &rarr; \d\.\d\d&times;\)/i],
    measure: () => {
      const c = { H: 20, d: 16, E: 8 };
      return Number((gc.brakeFactor('derived', c).full / gc.brakeFactor('random', c).full).toFixed(2));
    },
    authority: 'brakeFactor() in scripts/gate-composition.mjs at the prereg cell, row 1.67 H1',
  },
  {
    id: 'brake-gain-braked',
    what: 'the strategic attacker\'s gain over a random one, under the brake',
    grid: null,
    sweep: [/\(\d\.\d\d&times; &rarr; (\d\.\d\d)&times;\)/i],
    measure: () => {
      const c = { H: 20, d: 16, E: 8 };
      return Number((gc.brakeFactor('derived', c).braked / gc.brakeFactor('random', c).braked).toFixed(2));
    },
    authority: 'brakeFactor() in scripts/gate-composition.mjs at the prereg cell, row 1.67 H1 — the brake RAISES the value of targeting, which is the finding',
  },
  {
    id: 'strategic-gain',
    what: 'the derived attacker\'s gain over a random one, per captured edge',
    grid: null,
    sweep: [/gains <strong>([\d.]+)&times; more per captured edge<\/strong>/i],
    measure: () => {
      const r = sweep.strategyMedians(sweep.PAGE_CELL);
      return Number((r.derived / r.random).toFixed(2));
    },
    authority: 'strategyMedians(PAGE_CELL) in scripts/strategic-attacker-sweep.mjs, ARM 1b\'s own parameters',
  },
  {
    // The one that motivated teaching num() words: this said "Three" above a
    // list of eight for an unknown span, and the gate could not see it because
    // the claim is spelled out. A count of <li> in the limits list is as
    // mechanical as an enum's variants, so there is no reason it was unwatched
    // except that nothing had looked.
    id: 'honest-limits',
    what: 'honest limits listed on the page',
    grid: null,
    sweep: [/<strong>\s*([A-Za-z]+|[\d,]+)\s+specific\s*\n?\s*weaknesses/i,
            /(?:^|[^<>])\b([A-Za-z]+|[\d,]+)\s+specific\s*\n?\s*weaknesses/i],
    measure: () => {
      const pg = readFileSync('site/index.html', 'utf8');
      const m = pg.match(/<ol class="limits">([\s\S]*?)<\/ol>/);
      if (!m) throw new Error('no <ol class="limits"> on the page — the limits list was restructured, so this claim is no longer being read.');
      return (m[1].match(/<li>/g) ?? []).length;
    },
    authority: 'the <li> count inside <ol class="limits"> in site/index.html',
  },
  {
    id: 'merged-prs',
    what: 'merged pull requests',
    grid: 'Merged pull requests',
    sweep: [/([\d,]+)<\/b>\s+merged PRs/i, /([\d,]+)\s+merged pull requests/i],
    measure: mergedPRs,
    lowerBound: true,
    network: true,
    authority: 'the GitHub search API',
  },
];

// Countable things the page states that this gate does NOT adjudicate, named so
// the gap is a statement rather than a silence. Each is a candidate.
const UNCOVERED = [
  ['18 self-declared timestamps',
   'the figure is an audit result (row 8.6), counting timestamp FIELDS across entry structs. `check-time-units.mjs` declares seven field NAMES and their units, which is a different denominator; a counter would have to enumerate struct fields by type and nothing does'],
  ['nine layers, first seven exist',
   'the layer model is prose in the funding draft and has no enumeration in the tree, so a counter would read a document rather than the thing'],
  // ['a cap of 20 per window'] WAS HERE AND IS NOW ADJUDICATED — see the
  // `critique-cap` claim above, added 2026-11-26 with `tenure-days`. The entry
  // said it was "worth adding as a value assertion rather than a cardinal",
  // which is what was done; leaving it in this list would be the stale
  // resolution this repository has a row about.
  ['26 recorded corrections, seven interlocutors',
   'figures about an EXTERNAL document (the ECM review appendix) that this repository does not hold and must not restate as its own measurement'],
  ['two pilot operators',
   'a fact about the world, not about the tree. It is the one figure on the page that no script can ever check, and it is the one most likely to change'],
];

// ============================================================================
// SELFTEST — THE SHARED PRODUCERS, TESTED DIRECTLY. Added 2026-12-02, and this
// file had NONE until then while four of its helpers each backed two or three
// adjudicated claims.
//
// WHY IT HAD TO EXIST, stated as the failure it would have caught. On
// 2026-12-02 `enforcedGates()` was wrong: it required the literal string
// `scripts/check-x.mjs` in a workflow, I judged that wrong because three gates
// appear without the prefix, and "fixed" it to a bare basename match. Those
// three appear ONLY IN COMMENTS — live-verify.yml:74, :242-277, pages.yml:12
// discuss them and nothing runs them — so the basename rule counted a MENTION
// as an INVOCATION, enforcement went 14 -> 17, and I edited the public page to
// match. A differential derivation caught it; nothing in this file did.
//
// THE STRUCTURAL REASON IT SURVIVED: `gates` and `gates-by-hand` BOTH call
// `enforcedGates()`, so they could not disagree about it. Agreement between a
// helper's dependents cannot test the helper, and every claim resting on it
// passed while it was wrong. Four helpers are shared this way — `variantsOf` by
// three claims, `lines`, `enforcedGates` and `constInt` by two each — and none
// had a direct test.
//
// SO THE ASSERTIONS BELOW TEST PRODUCERS, NOT CLAIMS, and the first is the one
// that would have fired: A GATE APPEARING ONLY IN A COMMENT MUST NOT COUNT AS
// ENFORCED.
if (process.argv.includes('--selftest')) {
  let ok = true;
  const say = (pass, msg) => { ok = ok && pass; console.log(`  ${pass ? 'ok  ' : 'FAIL'}  ${msg}`); };

  // --- enforcedGates: the negative control, which is the definitional test ---
  // These three are discussed in workflow COMMENTS and invoked nowhere. If any
  // appears in enforcedGates(), the counter is matching mentions again.
  const COMMENT_ONLY = ['check-load-bearing.mjs', 'check-outbound-claims.mjs', 'check-prose-claims.mjs'];
  const enforced = new Set(enforcedGates());
  const wrongly = COMMENT_ONLY.filter((f) => enforced.has(f));
  say(wrongly.length === 0,
    `a gate named only in a comment is NOT counted as enforced (${COMMENT_ONLY.length} such gates`
    + `${wrongly.length ? `, WRONGLY COUNTED: ${wrongly.join(', ')}` : ', none counted'})`);

  // And the positive control, so the assertion above cannot pass by counting
  // nothing at all — a negative control alone is satisfied by a broken helper
  // that returns the empty set.
  say(enforced.size > 0 && enforced.has('check-site-claims.mjs'),
    `enforcedGates() is non-empty and contains this file, which IS invoked (${enforced.size} enforced)`);

  // --- enforcedGates: a differential, derived by a different code path -------
  // Honest about what this does and does not test: it shares the DEFINITION
  // (an invocation) and differs in the CODE, so it tests the implementation and
  // not the rule. The negative control above is what tests the rule.
  const invoked = new Set(
    (workflowText().match(/node\s+scripts\/(check-[a-z0-9-]+\.mjs)/g) || [])
      .map((m) => m.replace(/.*\//, '')),
  );
  const onlyA = [...enforced].filter((f) => !invoked.has(f));
  const onlyB = [...invoked].filter((f) => !enforced.has(f));
  say(onlyA.length === 0 && onlyB.length === 0,
    `two derivations of enforcement agree (${enforced.size} vs ${invoked.size})`
    + `${onlyA.length || onlyB.length ? ` — DISAGREE on ${[...onlyA, ...onlyB].join(', ')}` : ''}`);

  // --- the parsers, against fixtures with known answers ---------------------
  const ENUM_FIX = ['pub enum Colour {', '    Red,', '    Green,', '    Blue,', '}'].join('\n');
  say(variantsOfIn(ENUM_FIX, 'Colour') === 3, 'variantsOf counts 3 variants in a 3-variant fixture');

  const ENUM_TRAP = ['pub enum Colour {', '    Red,', '    // Green,', '    Blue,', '}'].join('\n');
  say(variantsOfIn(ENUM_TRAP, 'Colour') === 2,
    'variantsOf does not count a COMMENTED-OUT variant — the same mention-versus-use'
    + ' distinction that broke enforcedGates, in a different helper');

  say(constIntIn('const N: u32 = 7;', 'N') === 7, 'constInt reads a plain integer');
  say(constIntIn('const T: u64 = 30 * 24 * 3600;', 'T') === 2592000,
    'constInt evaluates a product, which is how the tenure constant is written');

  say(lines('a\nb\nc\n') === 3, 'lines counts 3 for three newline-terminated lines');
  say(lines('') === 0, 'lines counts 0 for empty input rather than 1');

  console.log('');
  console.log(ok
    ? 'SELFTEST OK — every helper shared by two or more adjudicated claims is tested\n'
      + '  directly, because agreement between its dependents cannot test it.'
    : 'SELFTEST FAILED — a shared producer is wrong, so every claim resting on it is\n'
      + '  unverified regardless of whether the page matches.');
  process.exit(ok ? 0 : 1);
}


// --------------------------------------------------------------------- output
let hard = 0;
let cannot = 0;
// SPELLED-OUT NUMBERS, ADDED 2026-12-13. The page writes small counts as
// WORDS ("Nine specific weaknesses", "Five kinds of objection") because that is
// its prose register, and until now `num()` took digits only — so every
// word-written count on the page was unadjudicable BY THE PARSER rather than by
// anything about the claim. That is how "Three specific weaknesses" sat above a
// list of eight: no gate could read it, and I made it nine.
const WORD_NUM = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
};
const num = (s) => {
  const raw = String(s).trim();
  const w = WORD_NUM[raw.toLowerCase()];
  if (w !== undefined) return w;
  return Number(raw.replace(/,/g, ''));
};
const fmt = (n) => n.toLocaleString('en-US');

const fail = (claim, msg, fix) => {
  hard++;
  console.error(`FAIL  ${claim.id.padEnd(18)} ${msg}`);
  console.error(`      authority: ${claim.authority}`);
  if (fix) console.error(`      ${fix}`);
};
// STRUCTURAL: the page moved, a label was reworded, a grid stopped parsing.
// Exits 2, because a claim this gate cannot locate is how a check keeps passing
// after the thing it watched was renamed.
const unverifiable = (id, msg) => {
  cannot++;
  console.error(`CANNOT VERIFY  ${String(id).padEnd(18)} ${msg}`);
};

// ENVIRONMENTAL: the tree is fine and the runner could not reach the network.
// Loud, and does NOT change the exit code — which is not a softening, it is the
// precedent `check-outbound-claims.mjs` already set for this exact situation:
// when the desktop repo is unreachable it pushes a NOTE reading *"This is NOT a
// pass — re-run with network, or check by hand"* rather than a finding, because
// a transient DNS failure is not evidence about the document. The structural
// tier above is what must never be softened, and it is not.
let noted = 0;
const note = (id, msg) => {
  noted++;
  console.error(`NOTE           ${String(id).padEnd(18)} ${msg}`);
};

/** Every `<div class="fig"><dt>LABEL</dt><dd>NUMBER<small>…` cell, by label. */
function parseGrid(html) {
  const cells = new Map();
  const re = /<dt>([\s\S]*?)<\/dt>\s*<dd>\s*([\d,]+)\s*<small>([\s\S]*?)<\/small>/g;
  for (const m of html.matchAll(re)) {
    cells.set(m[1].trim(), { stated: num(m[2]), small: m[3].trim(), raw: m[2] });
  }
  return cells;
}

function main() {
  // EVERY .html IN site/ MUST BE LISTED, or it is a public page nothing reads.
  const onDisk = readdirSync(join(ROOT, 'site')).filter((f) => f.endsWith('.html')).map((f) => `site/${f}`);
  const unlisted = onDisk.filter((f) => !PAGES.includes(f));
  if (unlisted.length > 0) {
    unverifiable('page-coverage',
      `${unlisted.join(', ')} ${unlisted.length === 1 ? 'is' : 'are'} served from site/ and not listed in PAGES, so nothing re-measures the claims on ${unlisted.length === 1 ? 'it' : 'them'}. Add to PAGES, or this gate is reporting on a subset of the public surface while appearing to cover it.`);
    process.exit(2);
  }

  const pages = [];
  for (const f of PAGES) {
    if (!existsSync(join(ROOT, f))) {
      unverifiable(f, 'a listed public page is not at this path. It was renamed, moved or deleted — this gate cannot pass without reading it.');
      process.exit(2);
    }
    pages.push({ path: f, html: read(f) });
  }
  const html = pages.map((p) => p.html).join('\n');
  const grid = new Map();
  for (const pg of pages) for (const [k, v] of parseGrid(pg.html)) grid.set(k, v);

  if (grid.size === 0) {
    unverifiable('figure grid',
      'no <dt>…</dt><dd>N<small>…</small> cell parsed out of any listed page. The markup of the "Counted, not estimated" block changed; this gate is reading nothing and must not report a pass.');
    process.exit(2);
  }

  // Two counters duplicated from the scripts that own them. A silent drift in
  // either is how the figure this file corrects reached the public page.
  try {
    const src = read('scripts/check-harness-counts.mjs');
    const block = src.match(/const SHARED_MODULES = new Set\(\[([\s\S]*?)\]\)/);
    const theirs = new Set([...(block?.[1] ?? '').matchAll(/'([^']+\.mjs)'/g)].map((m) => m[1]));
    const same = theirs.size === SHARED_MODULES.size && [...theirs].every((f) => SHARED_MODULES.has(f));
    if (!same) {
      unverifiable('shared-modules',
        `SHARED_MODULES has drifted from check-harness-counts.mjs — there: ${[...theirs].sort().join(', ') || '(none parsed)'}; here: ${[...SHARED_MODULES].sort().join(', ')}. Until they agree, the harness figure below is not the gate's figure.`);
    }
  } catch {
    unverifiable('shared-modules', 'could not read check-harness-counts.mjs to confirm the shared-module list.');
  }
  try {
    const theirs = read('scripts/check-spec-drift.mjs');
    if (!theirs.includes(CALLABLE_RE.source)) {
      unverifiable('callable-parser',
        'the #[hdk_extern] pattern here is no longer byte-identical to the one in check-spec-drift.mjs, which is the authority on the callable set. Two expressions for one artifact is how 95, 98 and 100 all got written down.');
    }
  } catch {
    unverifiable('callable-parser', 'could not read check-spec-drift.mjs to confirm the callable-function pattern.');
  }

  console.log(`${pages.length} public page(s) — ${grid.size} figure cells, ${CLAIMS.length} adjudicated claims\n`);
  for (const pg of pages) console.log(`  · ${pg.path}`);
  console.log('');

  for (const claim of CLAIMS) {
    let measured;
    try {
      measured = claim.measure();
    } catch (e) {
      if (claim.network) {
        note(claim.id, `could not measure (${e.message.split('\n')[0]}). This is NOT a pass — the figure is unchecked on this run; re-run with network, or check by hand.`);
      } else {
        unverifiable(claim.id, e.message);
      }
      continue;
    }

    // Every place the page states this figure: the grid cell, then the sweep.
    const sites = [];
    if (claim.grid) {
      const cell = grid.get(claim.grid);
      if (!cell) {
        unverifiable(claim.id, `no figure cell labelled "${claim.grid}" on the page. The label was reworded, so this claim is no longer being read.`);
        continue;
      }
      sites.push({ where: `figure cell "${claim.grid}"`, stated: cell.stated });
      // The <small> under a cell carries further totals; sweep it too.
      for (const re of claim.sweep) {
        const m = cell.small.match(re);
        if (m) sites.push({ where: `"${claim.grid}" subtitle`, stated: num(m[1]) });
      }
    }
    for (const re of claim.sweep) {
      const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
      for (const pg of pages) {
        for (const m of pg.html.matchAll(g)) {
          const line = pg.html.slice(0, m.index).split('\n').length;
          sites.push({ where: `${pg.path}:${line}`, stated: num(m[1]) });
        }
      }
    }

    if (sites.length === 0) {
      unverifiable(claim.id,
        `measured ${fmt(measured)} but the page states this figure NOWHERE this gate can find. Either the claim was removed — in which case delete it here — or it was reworded and is now unwatched.`);
      continue;
    }

    const seen = new Set();
    let bad = 0;
    for (const s of sites) {
      const key = `${s.where}:${s.stated}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (claim.lowerBound) {
        if (s.stated > measured) {
          bad++;
          fail(claim, `${s.where} claims ${fmt(s.stated)} ${claim.what}; ${fmt(measured)} exist. A lower-bound figure may understate and may not overstate.`);
        }
      } else if (s.stated !== measured) {
        bad++;
        fail(claim, `${s.where} says ${fmt(s.stated)} ${claim.what}; measured ${fmt(measured)}.`,
          `fix the page, not this gate, unless the counter is wrong — and if it is, fix it where the artifact's own gate measures it.`);
      }
    }
    if (bad === 0) {
      const how = claim.lowerBound ? `≥ stated, measured ${fmt(measured)}` : `= ${fmt(measured)}`;
      console.log(`  ok  ${claim.id.padEnd(18)} ${how.padEnd(26)} ${seen.size} site(s) on the page`);
    }
  }

  console.log('\nenforcement, which is what the gates figure claims:');
  console.log(`  ${enforcedGates().length} of ${gateFiles().length} check-*.mjs are referenced by a workflow`);
  console.log(`  hand-run: ${handRunGates().join(', ')}`);

  console.log('\ncountable on the page and NOT adjudicated here, by design:');
  for (const [what, why] of UNCOVERED) console.log(`  ${what}\n      ${why}`);

  if (noted > 0) {
    console.error(`\n${noted} claim(s) could not be measured on this run for an environmental reason.`);
    console.error('They are UNCHECKED, not passed. The exit code below does not count them.');
  }
  if (cannot > 0 && hard === 0) {
    console.error(`\n${cannot} claim(s) CANNOT BE VERIFIED and none failed. That is not a pass: exiting 2.`);
    process.exit(2);
  }
  if (hard > 0) {
    console.error(`\n${hard} counted claim(s) on the public page do not match what this repository measures${cannot ? `, and ${cannot} could not be verified` : ''}.`);
    console.error('These pages are served to strangers at https://stateofintent.github.io/epistemic-happ/.');
    process.exit(1);
  }
  if (noted > 0) {
    // NOT "NO DRIFT". Saying every claim matches while one of them was never
    // measured is the overclaim this whole file exists to catch, and it would
    // be this file making it.
    console.log(`\nNO DRIFT among the ${CLAIMS.length - noted} claims measured on this run. ${noted} was not measured and is unchecked.`);
    return;
  }
  console.log('\nNO DRIFT: every counted claim on the public page matches the thing that determines it.');
}

main();
