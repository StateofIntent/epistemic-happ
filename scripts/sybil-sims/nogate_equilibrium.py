#!/usr/bin/env python3
# ============================================================================
# nogate_equilibrium.py — the No-Gate-at-Equilibrium theorem, REPRODUCED
# INDEPENDENTLY (Volume II §11.357).
#
# THE THEOREM. For a stationary Markov process with stationary distribution pi
# these are equivalent: (1) detailed balance pi(a)k(a->b) = pi(b)k(b->a);
# (2) every steady-state current is zero; (3) for all observables f, g and all
# lags t, <f(0)g(t)> = <g(0)f(t)>; (4) entropy production is zero. When they
# hold, a GATE is impossible — G1 rectification, G2 leading, G3 sensing, G4
# one-way response — for any observables, INCLUDING ones that see only part of
# the system.
#
# ⛔ WHY THIS FILE EXISTS RATHER THAN A COPY OF THEIRS. The source names its
# script `nogate.py`; it was not supplied with the prose. REPRODUCED.md's own
# standard is that re-running someone's script does not independently prove a
# number, so this is written from the theorem statement. Pure Python — no
# numpy — so it runs anywhere, including where the reproduction venv has been
# swept off tmpfs (which is why the earlier venv is gone).
#
# WHAT IS REPRODUCED, AND WHAT IS DELIBERATELY NOT.
#   reproduced: (1)<=>(2)<=>(3)<=>(4) numerically on random chains, the
#     G2-impossibility (lead-lag symmetry at every lag) including on COARSE
#     observables that see only part of the state (the hidden-parts clause),
#     and the positive control that irreversible chains ARE detectable.
#   NOT reproduced: the quantitative bound |chi| <= tanh(F_c/2n)/tan(pi/n)
#     (Ohga, Ito and Kolchinsky, PRL 131 077101). The prose calls chi "the
#     normalised short-time lead-lag asymmetry" without giving the
#     normalisation, and guessing one would manufacture agreement rather than
#     test it. That row stays CITED, not reproduced.
#
# Deterministic: a fixed-seed LCG, no external RNG, no sampling of results.
#
# Run: python3 nogate_equilibrium.py
# ============================================================================
import math

# --------------------------------------------------------------- plumbing ---
# One LCG so a run is bit-reproducible anywhere, and (the lesson from the
# reflector-watch fixtures) ONE stream rather than nearby seeds, because
# nearby-seed LCG streams are correlated.
class LCG:
    def __init__(self, seed=20261209):
        self.s = seed & 0xFFFFFFFF

    def u(self):
        self.s = (1664525 * self.s + 1013904223) & 0xFFFFFFFF
        return self.s / 4294967296.0


def matmul(A, B):
    n, m, p = len(A), len(B), len(B[0])
    return [[sum(A[i][k] * B[k][j] for k in range(m)) for j in range(p)]
            for i in range(n)]


def expm(K, t):
    """exp(K t) by scaling and squaring with a Taylor series. Small n only."""
    n = len(K)
    norm = max(sum(abs(x) for x in row) for row in K) * abs(t)
    s = max(0, int(math.ceil(math.log(norm + 1e-300, 2))) + 4) if norm > 0 else 0
    scale = t / (2 ** s)
    A = [[K[i][j] * scale for j in range(n)] for i in range(n)]
    # Taylor
    E = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]
    term = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]
    for k in range(1, 20):
        term = matmul(term, A)
        term = [[x / k for x in row] for row in term]
        E = [[E[i][j] + term[i][j] for j in range(n)] for i in range(n)]
    for _ in range(s):
        E = matmul(E, E)
    return E


def reversible_chain(rng, n):
    """A chain satisfying detailed balance BY CONSTRUCTION.

    Pick pi > 0 and a symmetric S >= 0; set k(a->b) = S(a,b)/pi(a) for a != b.
    Then pi(a)k(a->b) = S(a,b) = S(b,a) = pi(b)k(b->a).
    """
    pi = [0.2 + rng.u() for _ in range(n)]
    tot = sum(pi)
    pi = [p / tot for p in pi]
    S = [[0.0] * n for _ in range(n)]
    for a in range(n):
        for b in range(a + 1, n):
            v = 0.05 + rng.u()
            S[a][b] = S[b][a] = v
    K = [[0.0] * n for _ in range(n)]
    for a in range(n):
        for b in range(n):
            if a != b:
                K[a][b] = S[a][b] / pi[a]
        K[a][a] = -sum(K[a][b] for b in range(n) if b != a)
    return pi, K


def driven_chain(rng, n):
    """A ring with a net drive: k(i->i+1) = a_i, k(i->i-1) = b_i, a != b.

    Stationary pi is found by power iteration on the embedded jump chain's
    master equation (uniform start), which is enough for n small.
    """
    K = [[0.0] * n for _ in range(n)]
    for i in range(n):
        fwd = 1.0 + 2.0 * rng.u()
        bwd = 0.1 + 0.2 * rng.u()          # deliberately asymmetric: a drive
        K[i][(i + 1) % n] = fwd
        K[i][(i - 1) % n] = bwd
    for i in range(n):
        K[i][i] = -sum(K[i][j] for j in range(n) if j != i)
    # stationary distribution: pi P_t -> pi for large t
    P = expm(K, 50.0)
    pi = [sum(P[a][b] for a in range(n)) / n for b in range(n)]
    tot = sum(pi)
    pi = [p / tot for p in pi]
    return pi, K


def max_current(pi, K):
    n = len(pi)
    return max(abs(pi[a] * K[a][b] - pi[b] * K[b][a])
               for a in range(n) for b in range(n) if a != b)


def entropy_production(pi, K):
    n = len(pi)
    s = 0.0
    for a in range(n):
        for b in range(n):
            if a != b and K[a][b] > 0 and K[b][a] > 0:
                J = pi[a] * K[a][b] - pi[b] * K[b][a]
                s += 0.5 * J * math.log((pi[a] * K[a][b]) / (pi[b] * K[b][a]))
    return s


def lead_lag(pi, K, f, g, t):
    """<f(0)g(t)> - <g(0)f(t)>. Zero for all f,g,t iff detailed balance."""
    n = len(pi)
    P = expm(K, t)
    fg = sum(pi[a] * f[a] * P[a][b] * g[b] for a in range(n) for b in range(n))
    gf = sum(pi[a] * g[a] * P[a][b] * f[b] for a in range(n) for b in range(n))
    return fg - gf


def coarse(obs_vals, partition, n):
    """An observable that sees ONLY which block of the partition the state is
    in — the 'hidden parts' arm: it is still a function of the full state, so
    (3) applies to it."""
    return [obs_vals[partition[a]] for a in range(n)]


def main():
    rng = LCG()
    print('No-Gate-at-Equilibrium — reproduced from the theorem statement')
    print('(the source\'s own script was not supplied; see this file\'s header)\n')

    LAGS = (0.1, 1.0, 10.0)
    TRIALS = 200
    worst_cur = worst_asym = worst_sigma = 0.0

    # --- 1. reversible chains: currents, asymmetry, entropy production ------
    for _ in range(TRIALS):
        n = 4 + int(rng.u() * 3)                  # 4..6 states
        pi, K = reversible_chain(rng, n)
        f = [rng.u() * 2 - 1 for _ in range(n)]
        g = [rng.u() * 2 - 1 for _ in range(n)]
        worst_cur = max(worst_cur, max_current(pi, K))
        worst_sigma = max(worst_sigma, abs(entropy_production(pi, K)))
        for t in LAGS:
            worst_asym = max(worst_asym, abs(lead_lag(pi, K, f, g, t)))
    print(f'1. {TRIALS} reversible chains, random observables, lags {LAGS}')
    print(f'     max |current|            : {worst_cur:.3e}')
    print(f'     max |lead-lag asymmetry| : {worst_asym:.3e}')
    print(f'     max |entropy production| : {worst_sigma:.3e}')

    # --- 2. the same, on COARSE observables (the hidden-parts clause) -------
    worst_coarse = 0.0
    for _ in range(TRIALS):
        n = 4 + int(rng.u() * 3)
        pi, K = reversible_chain(rng, n)
        part = [int(rng.u() * 2) for _ in range(n)]     # 2 blocks
        f = coarse([rng.u(), rng.u()], part, n)
        g = coarse([rng.u(), rng.u()], part, n)
        for t in LAGS:
            worst_coarse = max(worst_coarse, abs(lead_lag(pi, K, f, g, t)))
    print(f'2. the same with observables on a coarse partition (partial view)')
    print(f'     max |lead-lag asymmetry| : {worst_coarse:.3e}')

    # --- 3. positive control: driven chains ARE detectable ------------------
    detected = 0
    sigmas = []
    for _ in range(TRIALS):
        n = 4 + int(rng.u() * 3)
        pi, K = driven_chain(rng, n)
        f = [rng.u() * 2 - 1 for _ in range(n)]
        g = [rng.u() * 2 - 1 for _ in range(n)]
        asym = max(abs(lead_lag(pi, K, f, g, t)) for t in LAGS)
        sig = entropy_production(pi, K)
        sigmas.append(sig)
        if asym > 1e-9 and sig > 1e-9:
            detected += 1
    print(f'3. {TRIALS} driven (irreversible) chains: asymmetry detectable')
    print(f'     detected                 : {detected} of {TRIALS}')
    print(f'     min entropy production   : {min(sigmas):.3f}')
    print(f'     all entropy production>0 : {all(s > 0 for s in sigmas)}')

    print()
    FLOOR = 1e-9
    ok = (worst_cur < FLOOR and worst_asym < FLOOR and worst_sigma < FLOOR
          and worst_coarse < FLOOR and detected == TRIALS
          and all(s > 0 for s in sigmas))
    print('VERDICT: at equilibrium every current, every lead-lag asymmetry')
    print('(full view AND partial view) and the entropy production vanish to')
    print('numerical zero, while every driven chain is detected — so G1 and G2')
    print(f'are impossible exactly where the theorem says. {"HOLDS" if ok else "FAILED"}')
    print()
    print('⛔ NOT reproduced here: the quantitative bound |chi| <= tanh(F_c/2n)')
    print('   /tan(pi/n). The prose does not give chi\'s normalisation, and')
    print('   inventing one would manufacture agreement. Cited, not checked.')
    return 0 if ok else 1


if __name__ == '__main__':
    raise SystemExit(main())
