// ============================================================================
// scripts/live-verify/clean-sandbox.mjs — open-work 1.49.
//
// THE DEFECT, MEASURED 2026-12-12 while converting row 1.47's probes.
// `trust-lenses.mjs` states its prereq in its own header — *a CLEAN sandbox
// (`scripts/sandbox.sh clean && start`)* — and **nothing checks it.** A second
// run against a sandbox the first had already used printed
//
//   FAIL: the vouch affordance is offered for another member
//
// in a section unrelated to anything that had changed, and the same code on a
// fresh sandbox passed. **So a dirty rerun can manufacture a failure that is
// about STATE rather than about code** — and the reverse is worse and equally
// available: residue from an earlier run can satisfy a check that the change
// under test would otherwise have broken.
//
// ⛔ 28 HARNESSES DECLARE THIS PREREQ in a `Prereqs:` line. (A loose grep for
// the phrase returns 53; the difference is prose mentions, and
// `check-clean-sandbox-prereq.mjs` records why only the declaration counts.)
// A declared prereq is a promise about the
// conditions a result is valid under, and a promise nothing checks is exactly
// what `check-defect-items.mjs` exists to refuse one layer up.
//
// WHAT THE SIGNAL IS, MEASURED RATHER THAN ASSUMED:
//
//   fresh `sandbox.sh clean && start`  →  1 app: epistemic-resonance-happ
//   after one `trust-lenses.mjs` run   →  2 apps: + …-happ-agent2
//
// So the cheap, universal check is the INSTALLED APP SET, which every harness
// can already see — each of them holds an `AdminWebsocket` before it does
// anything else. A harness states what it expects to be installed at the
// start; anything else present is residue.
//
// ⛔ WHY NOT A GLOBAL FIX. 74 harnesses connect their own `AdminWebsocket` and
// there is no shared setup to put this in, so adoption is per-file and
// incremental. `check-clean-sandbox-prereq.mjs` reports who has adopted it, so
// the gap is a number that goes down rather than a comment nobody reads.
// ============================================================================

/** Installed apps that the caller did not expect. Pure, so it is testable
 *  without a conductor. */
export function unexpectedApps(installed, expect) {
  const want = new Set(expect);
  return installed.filter((id) => !want.has(id));
}

/**
 * Refuse to run against a sandbox carrying residue from an earlier run.
 *
 * `expect` is the app set this harness needs present BEFORE it installs
 * anything of its own — for almost every harness here that is the single
 * packed app `sandbox.sh` installs.
 *
 * ⛔ THROWS rather than returning a verdict, deliberately: a harness that
 * carried on after this would be reporting PASS/FAIL lines whose meaning it
 * cannot vouch for, and a wall of green from a dirty sandbox is worse than a
 * refusal to start.
 */
export async function assertCleanSandbox(admin, { expect = ['epistemic-resonance-happ'] } = {}) {
  const apps = await admin.listApps({});
  const installed = apps.map((a) => a.installed_app_id);
  const extra = unexpectedApps(installed, expect);
  if (extra.length > 0) {
    throw new Error(
      `DIRTY SANDBOX — refusing to start.\n`
      + `  installed: ${installed.join(', ')}\n`
      + `  unexpected: ${extra.join(', ')}\n`
      + `  This harness declares a CLEAN sandbox as its prereq, and residue from\n`
      + `  an earlier run can both manufacture failures and satisfy checks the\n`
      + `  change under test would otherwise have broken (open-work 1.49).\n`
      + `  Fix: scripts/sandbox.sh clean && scripts/sandbox.sh start`,
    );
  }
  return installed;
}

// ---------------------------------------------------------------------------
if (process.argv[1] && process.argv[1].endsWith('clean-sandbox.mjs') && process.argv.includes('--selftest')) {
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };
  const BASE = 'epistemic-resonance-happ';

  probe('a fresh sandbox (the measured 1 app) is clean',
    unexpectedApps([BASE], [BASE]).length === 0);
  probe('the measured dirty case (agent2 left installed) is caught',
    unexpectedApps([`${BASE}-agent2`, BASE], [BASE]).join() === `${BASE}-agent2`);
  probe('order does not matter, since listApps does not promise one',
    unexpectedApps([BASE, `${BASE}-agent2`], [BASE]).length === 1);
  probe('a harness that legitimately expects two apps is not flagged for the second',
    unexpectedApps([BASE, `${BASE}-agent2`], [BASE, `${BASE}-agent2`]).length === 0);
  probe('an EMPTY conductor is clean by this check, which it should NOT be read as proving',
    unexpectedApps([], [BASE]).length === 0);

  // And the throw, because a harness carrying on would report lines it cannot
  // vouch for. Asserted rather than assumed: the message must name the fix.
  let threw = null;
  try {
    await assertCleanSandbox({ listApps: async () => [{ installed_app_id: `${BASE}-agent2` }, { installed_app_id: BASE }] });
  } catch (e) { threw = e; }
  probe('a dirty sandbox THROWS rather than returning a verdict', threw !== null);
  probe('and the message names the residue and the fix',
    threw !== null && /agent2/.test(threw.message) && /sandbox\.sh clean/.test(threw.message));

  console.log(bad === 0 ? '\nSELFTEST OK — 7 probes.' : `\nSELFTEST FAILED — ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
}
