# The conserved engagement half: h under unit budgets (item 636)

*The design pass, 2026-12-09. A design for H to decide on, not a build — five
decisions below are marked `[D]` and none is taken here. The definition is
Stacc's (3.11r(2)); the constraint is §11.251(3)'s via 3.11m; the measured
motivation is 3.11v's flood residual.*

## 1. What this is for, in one measured sentence

The flash-attack sim (3.11v) left exactly one surface open: **the fresh-base
flood captures 83.2% of conductance-weighted attention at 20 keys, with or
without the two-ratchet**, because spread-thin bursts are base weight no
reinforcement cap can reach. The sim's output names this residual's owner: the
flow bound and the h budgets. This document is the h half.

## 2. The definition (Stacc's, verbatim in structure)

Give every engager `u` a **unit budget**: over whatever engagement events `u`
has authored, `b(u→v)` is the fraction of `u`'s total engagement that went to
`v`, so `Σ_v b(u→v) ≤ 1`. Then

```
h(v) = Σ_u π(u) · b(u→v)
```

where `π` is the reader's conserved share (the gated PPR of 3.11q, this
reader's roots, this membrane).

## 3. Why this one definition closes three attacks at once

- **Splitting the engager buys nothing.** N keys each get a unit budget, but
  their `π` is flow-bound-conserved: `Σ π(u_i)` after a split ≤ `π(u)` before.
  Products and sums of conserved shares only LOSE under splitting
  (`a₁b₁ + a₂b₂ ≤ (a₁+a₂)(b₁+b₂)`, 3.11r(2), checked).
- **Swarm self-engagement falls out structurally, with no activity
  classifier.** 3.11m's constraint was "h counts only activity outsiders
  engage with" — and under this definition no one has to *decide* who an
  outsider is: a swarm's mutual engagement is weighted by the swarm's own
  `π`, which is ≈0 in any gated lens that hasn't vouched it. The π-weighting
  IS the outsider filter, and it is reader-relative like everything else.
- **The flash amplification step is removed by the normalization itself.**
  40 reinforcements from one key on one target are worth at most `b = 1` of
  that key's budget — one key's π, not 40 units. (The two-ratchet stays: it
  protects the *conductance* read, which exists independently of h.)

⛔ **The one rule that must survive every refactor: no concave transform may
touch any share before combining.** `√a₁ + √a₂ > √(a₁+a₂)` reopens the
splitting attack at the last step. The combiner is linear or the whole
conservation argument is void — this belongs in a unit test asserting the
combiner's linearity, not in a comment.

## 4. Where it lives

Read layer, beside `get_conserved_share` (3.11q), consuming the same gated π.
No new entry type, no link type, no validation change — **no fork surface**
(same structural argument as 3.11t: a cross-author aggregate is a read-time
question). The natural shape is either a sibling extern
(`get_engagement_share`) or an opt-in flag on the existing report; `[D5]`.

## 5. ⛔ The hard point: the denominator, and the fail-open trap

`b(u→v)` needs `u`'s TOTAL engagement as its denominator. **An under-measured
denominator INFLATES b — fail-open.** An engager mostly active outside the
measured scope would look concentrated inside it, handing weight to exactly
the accounts a partial view sees least of.

- Links in Holochain are queried by BASE, not by author, so "everything u
  engaged with" cannot be assembled from link queries over targets.
- The authoritative denominator is `u`'s own source chain —
  `get_agent_activity` from the coordinator, the same instrument validation
  already trusts (`must_get_agent_activity`). Complete by construction.
- Cost: one activity query per engager in the reachable set — the same cost
  shape as the conserved share's bounded walk, so it takes the same
  discipline: a reach ceiling, route-preserving behavior, and a
  `coverage_incomplete` flag when the ceiling binds. ⛔ When coverage is
  incomplete the honest direction is to report h as POSSIBLY OVERSTATED
  (denominators may be too small) — the mirror image of 3.11q's
  `pruned_mass` direction, and it must be a flag on the report, never a
  silent assumption.

## 6. The engagement edge set — `[D1]`, the decision that shapes everything

Candidate events authored by `u` toward `v` (v = the author of the engaged
thing):

| event | engagement? | note |
| --- | --- | --- |
| Reinforcement of v's SynapticLink | yes, obviously | the attention signal the protocol already has |
| SynapticLink from u's content to v's | yes | linking is engagement |
| Critique of v's claim | `[D3]` | adversarial attention is still reach; it spends u's budget and carries u's π, so critique-as-attack is self-limiting — but counting it means a hostile review raises standing, which is a statement about what w MEANS and is H's to make |
| Assessment of v's claim | plausible | same shape as critique |
| Evidence attached to v's claim | plausible | |

Recommendation: start with the three link-shaped ones (Reinforcement,
SynapticLink, Critique-if-D3-yes) and enumerate the rest explicitly as
excluded, so the edge set is a stated list rather than an impression.

## 7. Combining π and h — `[D2]`

`w = λ·π + (1−λ)·h` with λ ∈ [0,1]. A convex combination of two conserved
shares is conserved and splitting-neutral; anything non-linear is forbidden
by §3. λ is a reader policy (the row 3.1 doctrine — the reader is the
promiser), with a protocol default to pick: λ = 1 ships today's behavior
(h off, pure π) and is the conservative default; λ = 0.5 makes engagement
matter on day one. Recommendation: **default λ = 1, h visible as its own
column first** — let the pilot SEE h beside π before any reader weighs with
it, the same ship-the-measurement-first order the throne-watch set.

## 8. What this deliberately does not do

- Does not rank or hide anything — h is a weight; `check-share-weights-only`
  extends to it (1.39's gate, not a new rule).
- Does not touch conductance or the two-ratchet; those protect a different
  read.
- Does not decay or epoch-batch — 3.11n's warm-up/batching levers layer on
  later and stay undecided.
- Does not claim to price the flood at zero: it prices it at the swarm's π,
  which a gated lens sets ≈0. An ungated lens (no roots) keeps today's
  exposure — stated, not solved.

## 9. Verification plan (when built)

1. Pure Rust property tests: engager-split conserves h exactly; target-split
   only loses (superadditivity); **a linearity test on the combiner that
   fails if anyone introduces √ or log**; denominator-shortfall flagged.
2. The flash sim gains arm (e): the 83.2% flood remeasured under
   `w = λπ + (1−λ)h` with an ungated swarm (π≈0) — pre-registered
   expectation: captured share collapses toward (1−λ)·0 + residual, i.e.
   the flood stops paying at any λ < 1 in a gated lens.
3. A conductor harness in the reinforcement-ratchet pattern: budgets real,
   denominators from real chains, injection = denominator computed from the
   visible subgraph instead of the chain (the fail-open trap, watched
   failing).

## 10. The five `[D]`s, collected

| # | decision | recommendation |
| --- | --- | --- |
| D1 | the engagement edge set | the three link-shaped events, rest enumerated as excluded |
| D2 | λ default and ownership | reader-supplied, default 1 (h as visible column first) |
| D3 | do critiques count as engagement | lean yes (self-limiting under budget+π), but it defines what w means — H's |
| D4 | denominator source | agent-activity chains with reach ceiling + overstatement flag; never the visible subgraph alone |
| D5 | sibling extern vs flag on `get_conserved_share` | sibling extern (`get_engagement_share`), keeping 3.11q's published surface untouched |
