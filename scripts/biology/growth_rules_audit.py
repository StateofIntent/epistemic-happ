#!/usr/bin/env python3
"""Audit of growth_rules_sim.py — the five-rule growth model from §11.230.

PROVENANCE. `growth_rules_sim.py` beside this file is VENDORED BYTE-IDENTICALLY
from the upstream chat that writes `ecm-synthesis-volume-II.md`:

    sha256 6c229c00738c93d1b4ac719cca9849a8859931ee7405cfcd3f9f11f78d05f9f6

It is deliberately NOT forked. `scripts/the-object-model.mjs` forked
`the-object.html` and bought a co-dependent loop whose back-flow leg has still
not closed; the model here is small enough that vendor-plus-audit costs nothing
and leaves the upstream re-droppable. If the hash above stops matching, the
upstream was revised and these numbers are unverified until this runs again.

WHAT §11.230 CLAIMS. Five rules — (1) size = unit x divisions done, (2) stop at
counter exhaustion or deadline, (3) rate slows as the counter runs down, (4) a
body-wide signal scales every rate, (5) parts in a region share a supply — run
against three published experiments:

    rabbit     deficit 17.4 mm -> 1.6 mm                      [three parameters fitted]
    mouse      left 0.92, right 0.92, body 0.92               [signal drop fitted]
    butterfly  forewing +18% (1 removed), +44% (2 removed)    [supply shortfall chosen]

and the document's own verdict: "Consistent with all three, confirmed by none:
every quantitative match used a fitted or chosen parameter."

WHAT THIS AUDIT ADDS, AND WHY IT IS NOT A RESTATEMENT. All nine published
figures reproduce exactly — verified below. But "every match used a fitted
parameter" prices the three scenarios as if they were alike, and they are not.
Measured here, they fail in three different ways:

  RABBIT is zero degrees of freedom. Three parameters, three observations.
    Nothing could have come out differently, so the agreement carries no
    information at all. §11.230 says this.

  MOUSE IS WORSE THAN FITTED — THE FIT REMOVES THE INDEPENDENT VARIABLE.
    `kappa = 0.111 / (f / 3)` and the arrested fraction IS f/3, so
    `kappa * arrested = 0.111` identically for every arrest fraction f. The
    three MOUSE lines in §11.230's table are ONE data point printed three
    times. Hold kappa fixed and a dose-response appears at once
    (0.972 / 0.959 / 0.946), so the row is evidence neither for nor against
    the dose-independence it appears to show.

  AND LEFT-RIGHT SYMMETRY COMES FROM A SECOND CANCELLATION, NOT FROM RULE 4.
    The arrested limb has `active = 1 - f`, which multiplies its own rate; but
    its region's pool gives `u = min(u_max, 1/(1-f))`, so `u * active = 1`
    EXACTLY while `1/(1-f) <= u_max`. The arrest's local effect is nullified by
    rule 5 and the whole ~10% shortfall arrives through the body-wide signal.
    That holds only for `f <= 1 - 1/u_max = 2/3` — and the published arrest
    range is 1/3 to 2/3, so THE TOP OF THE TESTED RANGE SITS EXACTLY ON THE
    CLIFF. One step past it (f = 0.7) and symmetry breaks to 0.92.

  BUTTERFLY IS THE ONE THAT CARRIES WEIGHT. Its supply shortfall was chosen,
    but every qualitative result survives the choice: swept over thoracic
    supply 3-8, the gain stays positive, stays dose-dependent, leaves head and
    abdomen untouched, and the deadline prediction still collapses. The
    magnitudes move (two removed: +49.3% at supply 3, +29.3% at supply 8); the
    structure does not. This is the only scenario whose prediction the
    parameters did not choose.

  ONE STRUCTURAL CAVEAT THAT IS NOT IN THE DOCUMENT. Head and abdomen reading
    exactly 0% is an INPUT, not a result: they are assigned single-member
    regions, so no hindwing removal can reach them. The region map encodes the
    observation it is credited with reproducing.

  AND PREDICTION (i) CANNOT COME OUT OTHERWISE. "Mouse limbs and body reach
    full size if growth runs to completion" follows from rules 1 and 3 for any
    finite kappa: the rate falls to zero only as d -> limit, so with no
    deadline every part asymptotes to its limit. It is still falsifiable by
    experiment — the mouse may stay short — but no parameter choice could make
    the model say so, which is a different thing from a prediction.

    node/python scripts/biology/growth_rules_audit.py --selftest

Exits nonzero if any pinned figure moves. See docs/open-work.md rows 8.114 and
8.118, and `n4l/ecm-synthesis.n4l`'s `$ecm_11_230` analysis.
"""
import os
import sys

# Importable from the repo root, which is where CI runs it from.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import growth_rules_sim as g  # noqa: E402

U_MAX = 3.0          # the model's default regional pool ceiling
REG3 = {'L': 1.0, 'R': 1.0, 'B': 1.0}


def mouse_parts(arrested_fraction):
    """The §11.230 mouse scenario: a fraction of left-limb cells cannot divide."""
    return {
        'left limb': dict(region='L', limit=1.0, r=1.0, unit=1.0, start=0.0,
                          active=1 - arrested_fraction),
        'right limb': dict(region='R', limit=1.0, r=1.0, unit=1.0, start=0.0),
        'body': dict(region='B', limit=1.0, r=1.0, unit=1.0, start=0.0),
    }


def butterfly_parts(n_removed, with_head=True):
    """The §11.230 butterfly scenario; `with_head` isolates the region-map point."""
    p = {
        'forewing': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0),
        'forewing2': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0),
        'hindwing': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0,
                         removed=n_removed >= 1),
        'hindwing2': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0,
                          removed=n_removed >= 2),
        'thorax+forelegs': dict(region='thorax', limit=1.0, r=1.0, unit=1.0, start=0.0),
    }
    if with_head:
        p['head'] = dict(region='head', limit=1.0, r=1.0, unit=1.0, start=0.0)
        p['abdomen'] = dict(region='abdomen', limit=1.0, r=1.0, unit=1.0, start=0.0)
    return p


FAILURES = []


def check(label, got, want, tol):
    ok = abs(got - want) <= tol
    if not ok:
        FAILURES.append(f'{label}: got {got!r}, want {want!r} +/- {tol}')
    print(f'  {"ok  " if ok else "FAIL"} {label}: {got:.4f} (want {want} +/- {tol})')


def published_figures():
    """Every number §11.230's table prints, reproduced from the vendored rules."""
    print('PUBLISHED FIGURES (§11.230) — all nine must reproduce')
    r = g.rabbit()
    check('rabbit deficit at 5 wk (mm)', r[5], 17.4, 0.05)
    check('rabbit deficit at 21 wk (mm)', r[21], 1.6, 0.05)
    check('rabbit recovered (%)', 100 * (1 - r[21] / r[5]), 91.0, 0.5)
    for f in (1 / 3, 1 / 2, 2 / 3):
        m = g.mouse(f)
        for part in ('left limb', 'right limb', 'body'):
            check(f'mouse f={f:.2f} {part}', m[part], 0.92, 0.005)
    b1, b2 = g.butterfly(1), g.butterfly(2)
    check('butterfly 1 removed, forewing (%)', 100 * (b1['forewing'] - 1), 18.4, 0.5)
    check('butterfly 2 removed, forewing (%)', 100 * (b2['forewing'] - 1), 44.5, 0.5)
    check('butterfly 1 removed, head (%)', 100 * (b1['head'] - 1), 0.0, 1e-9)
    check('butterfly 2 removed, abdomen (%)', 100 * (b2['abdomen'] - 1), 0.0, 1e-9)


def probe_mouse_fit_cancels_dose():
    """kappa = 0.111/(f/3) multiplies an arrested fraction that IS f/3."""
    print('\nPROBE 1 — the mouse fit removes its own independent variable')
    for f in (1 / 3, 1 / 2, 2 / 3, 0.9):
        kappa = 0.111 / (f / 3)
        check(f'kappa*arrested at f={f:.3f}', kappa * (f / 3), 0.111, 1e-12)
    print('  -> identical for every f, so the three published MOUSE rows are one point.')
    print('\n  and with kappa HELD FIXED a dose-response appears:')
    ctrl = g.run(mouse_parts(0.0), REG3, 0.5)
    for f, want in ((1 / 3, 0.972), (1 / 2, 0.959), (2 / 3, 0.946)):
        exp = g.run(mouse_parts(f), REG3, 0.5, kappa=0.333)
        check(f'kappa=0.333, f={f:.2f} body', exp['body'] / ctrl['body'], want, 0.002)


def probe_pool_cancels_arrest():
    """u * active == 1 exactly while 1/(1-f) <= u_max, so rule 5 undoes the arrest."""
    print('\nPROBE 2 — left=right is rule 5 cancelling rule 3, and 2/3 is the cliff')
    for f in (1 / 3, 1 / 2, 2 / 3):
        u = min(U_MAX, 1.0 / (1 - f))
        check(f'u*active at f={f:.3f} (inside the cliff)', u * (1 - f), 1.0, 1e-12)
    for f, want in ((0.7, 0.9), (0.8, 0.6), (0.9, 0.3)):
        u = min(U_MAX, 1.0 / (1 - f))
        check(f'u*active at f={f:.2f} (past the cliff)', u * (1 - f), want, 1e-9)
    print(f'  -> cancellation holds iff f <= 1 - 1/u_max = {1 - 1 / U_MAX:.4f};')
    print('     the published arrest range is 1/3 to 2/3, ending ON that value.')
    print('\n  symmetry within one run, kappa fixed, across the cliff:')
    for f, want in ((1 / 3, 1.0), (2 / 3, 1.0), (0.7, 0.9195), (0.9, 0.3489)):
        e = g.run(mouse_parts(f), REG3, 0.5, kappa=0.333)
        check(f'left/right at f={f:.2f}', e['left limb'] / e['right limb'], want, 0.002)


def probe_butterfly_is_robust():
    """The one scenario whose structure survives its chosen parameter."""
    print('\nPROBE 3 — the butterfly result does not depend on the chosen supply')
    for supply in (3.0, 4.0, 6.0, 8.0):
        ctrl = g.run(butterfly_parts(0), {'thorax': supply}, 0.6)['forewing']
        g1 = g.run(butterfly_parts(1), {'thorax': supply}, 0.6)['forewing']
        g2 = g.run(butterfly_parts(2), {'thorax': supply}, 0.6)['forewing']
        gain1, gain2 = 100 * (g1 / ctrl - 1), 100 * (g2 / ctrl - 1)
        ok = gain2 > gain1 > 0
        if not ok:
            FAILURES.append(f'butterfly dose-dependence lost at supply {supply}')
        print(f'  {"ok  " if ok else "FAIL"} supply={supply:.1f}: '
              f'1 removed {gain1:+.1f}%, 2 removed {gain2:+.1f}% (ordered, positive)')
    print('\n  and the deadline prediction collapses at every supply:')
    for supply in (4.0, 6.0, 8.0):
        gains = []
        for T in (0.6, 2.0, 8.0):
            c = g.run(butterfly_parts(0), {'thorax': supply}, T)['forewing']
            x = g.run(butterfly_parts(2), {'thorax': supply}, T)['forewing']
            gains.append(100 * (x / c - 1))
        ok = gains[0] > gains[1] > gains[2] and gains[2] < 1.0
        if not ok:
            FAILURES.append(f'deadline collapse lost at supply {supply}: {gains}')
        print(f'  {"ok  " if ok else "FAIL"} supply={supply:.1f}: '
              f'x1 {gains[0]:+.1f}%  x3.3 {gains[1]:+.1f}%  x13.3 {gains[2]:+.1f}%')


def probe_region_map_is_an_input():
    """Head and abdomen read 0% because they were given their own regions."""
    print('\nPROBE 4 — head/abdomen = 0% is encoded, not derived')
    ctrl = g.run(butterfly_parts(0, with_head=False), {'thorax': 4.0}, 0.6)
    exp = g.run(butterfly_parts(2, with_head=False), {'thorax': 4.0}, 0.6)
    moved = 100 * (exp['forewing'] / ctrl['forewing'] - 1)
    ok = moved > 1.0
    if not ok:
        FAILURES.append('removing head/abdomen changed the thoracic result')
    print(f'  {"ok  " if ok else "FAIL"} deleting head and abdomen leaves the thoracic '
          f'gain at {moved:+.1f}% — they never participated.')


def probe_completion_is_forced():
    """Prediction (i) is a consequence of rules 1 and 3, not a parameter choice."""
    print('\nPROBE 5 — "reaches full size given time" is forced for any finite kappa')
    for kappa in (0.0, 0.666, 5.0):
        out = g.run(mouse_parts(0.5), REG3, 12.0, kappa=kappa)
        check(f'T=12, kappa={kappa}: body', out['body'], 1.0, 0.005)
    print('  -> no kappa in this range yields a permanent shortfall, so the model')
    print('     cannot express the alternative the experiment could still show.')


def probe_ploidy_refutes_the_fixed_counter():
    """Fankhauser's polyploid newts, run against rules 1 and 2.

    SOURCED 2026-12-04 (two independent reviews, both citing Fankhauser 1945,
    J Exp Zool 100:445-455; primary still unread): polyploid salamanders have
    larger cells and fewer of them, and animal size stays "roughly constant" —
    kidney tubule diameter is unchanged, and at 5n a tubule circumference is
    "often spanned by just a single cell".

    THE REFUTATION LANDS ON RULE 2, NOT RULE 1, and the distinction decides
    what has to change. Rule 1 is the FORM size = unit x count, which is
    agnostic about which factor is controlled. Rule 2 makes the stopping rule a
    DIVISION COUNT with a fixed limit — and that predicts polyploids scale with
    ploidy, measured exactly below. Let the limit adjust as total/unit instead
    and the same form conserves size exactly. So the form survives and the
    division-counter stopping rule does not, which is also §11.228's headline.
    """
    print('\nPROBE 6 — a fixed division limit predicts polyploids scale with ploidy')
    def size(unit, limit, T=400.0):
        return g.run({'t': dict(region='R', limit=limit, r=1.0, unit=unit, start=0.0)},
                     {'R': 1.0}, T)['t']
    base = size(1.0, 100.0)
    for ploidy in (2.0, 3.0, 5.0):
        check(f'{ploidy:.0f}n with limit FIXED, size/base', size(ploidy, 100.0) / base,
              ploidy, 1e-9)
    print('  -> exact multiples of ploidy. Observed: roughly CONSTANT. Rule 2 fails.')
    print('\n  and the same form conserves size when the COUNT adjusts instead:')
    for ploidy in (2.0, 3.0, 5.0):
        check(f'{ploidy:.0f}n with limit = total/unit', size(ploidy, 100.0 / ploidy), 100.0, 0.05)
    print('  -> rule 1 is untouched; what fails is the limit being a fixed count.')


def probe_pool_is_a_rate_not_a_mass():
    """The escape offered for the newt result is NOT in this model.

    The standing explanation is fixed starting material: a larva is built from
    one egg's mass, so dividing a fixed mass into bigger cells gives fewer of
    them and the same total — "the shared-pool mechanism, with the egg as the
    pool". RULE 5 IS NOT THAT POOL. It sets u = min(u_max, supply/demand) and
    multiplies a RATE; demand counts dividing units, not mass. So doubling cell
    size doubles total tissue, measured exactly below.

    A mass-conserving pool would hold the total FIXED. This model has no
    conserved total anywhere in it, which is item 611's hole — nothing sets a
    part's division limit — seen from the other side. And the explanation is a
    stopping rule too: probe 6 shows it requires limit = total/unit, i.e. the
    organism effectively counting MASS rather than divisions.
    """
    print('\nPROBE 7 — rule 5 shares a RATE, so it cannot express a fixed mass budget')
    mk = lambda u: {
        'a': dict(region='R', limit=100.0, r=1.0, unit=u, start=0.0),
        'b': dict(region='R', limit=100.0, r=1.0, unit=u, start=0.0)}
    base = sum(g.run(mk(1.0), {'R': 1.0}, 400.0).values())
    for u in (2.0, 5.0, 10.0):
        total = sum(g.run(mk(u), {'R': 1.0}, 400.0).values())
        check(f'unit={u:.0f}, fixed supply, total/base', total / base, u, 1e-9)
    print('  -> total tissue scales 1:1 with unit size. A fixed-MASS pool would hold it')
    print('     constant, so the model does not contain the escape it is credited with.')


def main():
    print(__doc__.split('\n')[0])
    print(f'rules module: {g.__file__}\n')
    published_figures()
    probe_mouse_fit_cancels_dose()
    probe_pool_cancels_arrest()
    probe_butterfly_is_robust()
    probe_region_map_is_an_input()
    probe_completion_is_forced()
    probe_ploidy_refutes_the_fixed_counter()
    probe_pool_is_a_rate_not_a_mass()
    print()
    if FAILURES:
        print(f'FAILED ({len(FAILURES)}):')
        for f in FAILURES:
            print(f'  - {f}')
        return 1
    print('All pinned figures and all seven probes hold.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
