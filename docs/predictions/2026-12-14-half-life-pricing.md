# Pre-registration — what the conductance half-life costs the quiet participant, and what it costs the attacker

Row **1.60** opened the question: two unrelated sources say this tree's one
shipped forgetting schedule is priced on the wrong quantity. MeritRank v2 §VI-D,
measured and published — *"epoch decay has minimal impact on the attacker's gain,
regardless of whether it is applied to reputation values or graph weights"*,
*"does not enhance Sybil tolerance and can even be counterproductive"*, the
circumvention being to keep **one attack edge** and add **fresh Sybil nodes each
epoch**. And Will Glynn's *Economic Theory of Mind*, a theory and not a
measurement: rent is the right price for what a bounded mind keeps, recency the
wrong one.

Row **8.8** decided the honest side of the same knob on 2026-11-24 —
intermittent participation must not cost standing, conductance gets a neutral
off — and booked it as a concession. **Row 4.11 now carries that change in §4.**

## ⛔ FIRST FINDING, BEFORE ANY NUMBER: THE INSTRUMENT ROW 1.60 NAMED IS THE WRONG ONE

1.60 proposes sweeping the half-life in `scripts/strategic-attacker-sweep.mjs`.
**That script has no time dimension.** It is a static personalized-PageRank
model over grant edges — `honestGraph`, `honestPi`, `chooseTargets`, `attack` —
and the quantity it computes is the **conserved share**. The half-life does not
appear in it and could only be added by inventing an edge-age axis the share
model does not have, which would measure an invented model rather than the
shipped one. **Recorded here rather than discovered after running, because the
row that proposed it is the row this pre-registration serves.**

**What carries the question is the shipped formula**,
`compute_effective_conductance_ratcheted` (`dna/coordinator/src/lib.rs`):

    total = base × 2^(-age/H)  +  Σ  REINFORCE_WEIGHT × 2^(-age_i/H)
                                 i admitted under cap_per_epoch

with `H = CONDUCTANCE_HALF_LIFE_SECS = 30 days` and the per-epoch aggregate cap
admitting at most `cap_per_epoch` reinforcements per epoch bucket. Conductance
is read through `ConductancePolicy::min_effective_conductance`: **a critique is
counted only if its link clears that threshold.** So the adversarial question is
not *what score does an attacker get* but **can an attacker hold links above the
threshold cheaply, and does the half-life change that cost relative to what it
charges an honest participant who goes quiet.**

## Hypotheses, written before the numbers

- **H1 — the half-life charges the QUIET HONEST participant more than the
  capped-reinforcement attacker.** The attacker refreshes every epoch; the quiet
  participant does not, so only one of them is decaying.
  **Falsified if** the attacker's steady-state conductance falls faster, as a
  fraction of its starting value, than the quiet participant's as `H` shortens.
- **H2 — an attacker reinforcing at the per-epoch cap reaches a STEADY STATE,
  and that steady state clears any threshold an honest link clears.** Decay is
  then a cost the attacker pays once and never again.
  **Falsified if** some `H` puts the capped steady state below the conductance a
  single un-reinforced honest link retains over the same span.
- **H3 — therefore shortening `H` has no adversarial benefit and a monotone
  honest cost, so 8.8's concession was free** (1.60's own hypothesis).
  **Falsified if** H1 or H2 is falsified.
- **H4 — THE ARM THAT CAN KILL ROW 1.60, and it is stated first-class rather
  than as a caveat.** If at some `H` the attacker's retained conductance falls
  faster than the honest participant's, recency is doing work here that it did
  not do for MeritRank, and **1.60 closes in favour of what ships.**

## What this CANNOT measure, stated before running

- **Anything about the conserved share or the PPR model.** Different object; see
  the first finding above. Row 1.44's 16.66× is a *weight* figure and does not
  transfer to conductance.
- **Whether a real attacker would bother.** This prices a mechanism, not a
  motive, and there is no graph with gated vouch edges on it to check against
  (item 616's empirical half, still open).
- **The production value of `cap_per_epoch` or of `min_effective_conductance`.**
  Both are caller-promised and deliberately not comparable across policies, so
  every result is a statement about one forgetting schedule and never about the
  protocol.
- **MeritRank's own result.** Its epoch decay discounts a per-agent reputation
  score; this discounts a per-link reader-relative conductance. The transfer is
  `[A]` and nothing measured here may be reported as confirming their finding.

## The refusal that makes the result readable

The model reimplements the Rust formula. ⛔ **A reimplementation that silently
disagrees with its original is the defect row 4.10 recorded — a verifier is
never restated, only imported — and that is not avoidable here, because the Rust
cannot be called from node.** The mitigation is an arm that pins the
reimplementation against hand-computed values at the two points where the Rust
is unambiguous: `elapsed <= 0` returns exactly 1.0, and one half-life returns
exactly 0.5. **If those two disagree, no other number in the run may be read.**
