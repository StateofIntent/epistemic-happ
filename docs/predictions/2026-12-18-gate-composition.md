# Pre-registration — does a second gate multiply? The admission brake, its placement, and whether a delay is a gate at all
# Written BEFORE the instrument exists. 2026-12-18.

## What is being measured, and why now

The eleventh ECM revision (§11.617, §11.622) states two laws this tree has
never applied to its own defences:

1. **Fidelity multiplies across INDEPENDENT discriminating stages** — error
   ≈ ε₀^(n_eff), §11.617 step 4, P353. The stages must be independent; a
   reading written by its own source is contaminated (the reference condition
   I(X→R|W) ≤ ε) and contributes nothing.
2. **Register (stock) and engine (flow) are different things, linked by
   maintenance closure — order exists only while paid** (§11.622's "the failure
   explained (1349): stock versus flow"). A cost paid ONCE is a purchase the
   attacker holds forever; only a RE-PAID cost is a gate.

This tree has been hardening ONE gate at a time (the share, then the decay
clock). Law 1 says that is the wrong axis: the win comes from ADDING an
independent stage. Law 2 says which candidate stages are real.

The candidate is already built and deliberately left unconsumed.
`scripts/pilot-node/first-sight-log.mjs` records when THIS READER first saw
each action, and its header already contains this tree's own version of law 2,
written before the law arrived: a reader who admits a captured attack edge only
after holding it for a while "turns that bound from a STOCK into a RATE". It
changes no weight anywhere and says so, because the consumer "waits on the
strategic-attacker sweep (row 8.117)". That sweep now exists
(`strategic-attacker-sweep.mjs`), so the blocker has lifted.

⛔ The same header also records the NEGATIVE that bounds this entire
measurement, and it is why the question below is about PLACEMENT rather than
adoption: **observed age is not conserved under splitting** — a thousand keys
accrue one reader's observation time in parallel, which is exactly the
parallelism that made the 30-day tenure bar free. So observed time can never be
a SOURCE of weight. The only open question is whether it works as a brake on
`in(S)`, the boundary flow, and that is what is being measured.

## The model, fixed before the run

Graph and attacker are IMPORTED from `strategic-attacker-sweep.mjs` — the same
`honestGraph`, `honestPi`, `chooseTargets`, `attack` — so every arm below is a
POSITIVE CONTROL against the recorded sweep rather than a near-reproduction.
Constants are `PAGE_CELL`: 200 members, 3 roots, 4 grants, spread 0.8,
α = 0.15, keys = 100, 8 graphs, graphSeed 250, targetSeed 350.

The attacker captures `E` honest members, **one per epoch, in its strategy's
own best-first order** (a strategic attacker takes its best target first).

- **Observed-time brake, one-time:** at horizon `H` with delay `d`, an edge
  captured at epoch `t` counts only if it has been observed `d` epochs, so the
  vested set is the first `v = clamp(H − d, 0, E)` captures — the EARLIEST,
  which for a best-first attacker are its BEST.
- **Observed-time brake, maintained:** admission lapses if the vouch is not
  continuously present; with per-epoch lapse probability `q` the expected
  vested fraction is `(1 − q)^d`, independent of `H`.
- **Claimed-timestamp bar (the contamination control):** the same bar reading
  the AUTHOR's stamp. Measured fact, not a model: the 30-day bar is satisfiable
  in zero seconds (`check_prev_timestamp` bounds a timestamp from below only),
  so the attacker stamps every capture at `t = 0` and `v = E` at every `H`.

## Derived before running (the arithmetic is the prediction)

- Flow bound: π(S) ≤ ((1−α)/α)·in(S), in(S) = Σ_targets π(t)/outdeg(t). With
  the swarm linking nowhere outside S the bound is tight, so **π(S) is
  approximately linear in the admitted edge weight** — which is the reason a
  brake on `in(S)` is expected to act as a multiplicative factor at all.
- Maintained factor at q = 0.01, d = 30: 0.99³⁰ = **0.739700**.
- One-time factor at H = 10d: v/E with E = 8, d = 30, H = 300 → v = 8 = E, so
  the factor is **exactly 1.000000** — the brake has expired.

## Predictions, ranked, with falsifiers

**H1 (the stages are NOT independent, and the direction is against the
defender).** The composition law requires independence, and these two stages do
not have it: the brake drops the attacker's LAST captures, and a best-first
strategic attacker's last captures are its WORST edges. So the brake costs a
strategic attacker LESS than a random one. Prediction: at H = 20, d = 16,
E = 8, `brakeFactor(derived) > brakeFactor(random)` by **at least 10%
relative**, and the composite gain therefore EXCEEDS the product of the two
stages' separate gains (the defence is weaker than law 1 would suggest).
FALSIFIER: `brakeFactor(derived) ≤ brakeFactor(random)`, or the two within 2%
relative — then the stages compose multiplicatively and law 1 applies here
unmodified.

**H2 (contamination collapses a stage to exactly 1 — positive control, answer
known in advance).** Run the claimed-timestamp bar through the identical
harness. Prediction: its factor is **exactly 1.000000** at every H and every d,
to the last digit, because the input is author-written; the observed-time brake
in the SAME harness gives < 1 wherever H < E + d. FALSIFIER: any departure from
1.000000 in the claimed-stamp arm — that would mean the harness is not actually
reading the author's stamp where it claims to.

**H3 (placement decides it, and the repo's own negative is the reason).**
- Per-AGENT brake (observed age gates each KEY): defeated by splitting, because
  100 keys accrue observation in parallel and vest together. Prediction: π(S)
  equals the no-brake π(S) to **≤ 1e-12**.
- Per-EDGE-ADMISSION brake (observed age gates the boundary FLOW): splitting-
  neutral. Prediction: at a fixed vested edge count, π(S) at keys = 1 and
  keys = 100 agree to **≤ 1e-9**, the same splitting-neutrality the share has.
FALSIFIER: either arm outside its tolerance. The per-agent arm failing to be
vacuous would overturn the first-sight log's own recorded negative.

**H4 (a delay is not a gate unless it is re-paid — the imported clause, applied
to this tree's own candidate).** Prediction: the one-time brake's factor rises
to **exactly 1.000000 by H = 10d** (the attacker pays the delay once and then
holds the position forever — a purchase, not a gate), while the maintained
brake's factor is **flat in H at 0.739700** (q = 0.01, d = 30) to ≤ 1e-9.
FALSIFIER: the one-time factor still below 0.9 at H = 10d, or the maintained
factor varying with H beyond tolerance.

## What this cannot show, stated before the run

- **A synthetic graph again.** The honest population is the generator's, as in
  1.65/1.66. What transfers is the ORDERING and the exact arms (the 1.000000s),
  never the percentages.
- **No claim that the brake should ship.** 1.39 forbids a gate that hides
  content, the 2026-12-11 decision declined the forward-stamp penalty on
  exactly those grounds, and a brake that delays admission is a CENSORING
  BOUNDARY on newcomers by construction. Pricing that cold-start is H4's
  business and the decision is H's.
- **n_eff is not computed here.** Law 1's exponent needs a per-stage ε₀ this
  tree has no principled value for; H1 tests the multiplicativity the exponent
  presumes, which is the part that can fail.
