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

## 11. Decisions taken — 2026-12-09 (H, delegated, decided on the cross-domain frame)

All five resolved. The thread running through every one of them is the
project's own reference principle: **the only admissible reference is one the
attacker cannot mint and the protocol need not canonicalise** (8.134's ∄
theorem; Invariant 1). Each decision is the reading that keeps h anchored to
that and nothing else.

### D1 — the engagement edge set: **SynapticLinks and Reinforcements only; Critique is counted *as* its SynapticLink; Assessment and Evidence excluded for v1.**

An engagement event `u→v` is: (a) a **SynapticLink** authored by `u` whose
target is a Claim authored by `v`, or (b) a **Reinforcement** authored by `u`
on such a SynapticLink. Nothing else in v1, and the exclusions are enumerated
rather than implied.

- **The Digital Reference Principle (8.135) picks these two.** An internal
  reference exists only for a *digital* — discrete, committed, countable —
  quantity. SynapticLinks and Reinforcements are exactly that: discrete,
  attributable DHT writes the protocol already treats as the attention
  primitives (the Hebbian pair — the connection, and "I resonate with this
  connection"). Assessment and Evidence are real acts but are not discrete
  attention events of the same kind, and counting them would stretch h past
  the quantity it can conserve.
- **The gradient-blindness lesson (remedy 191 / Cramér–Rao) forbids
  double-counting.** `create_critique` ALREADY emits a SynapticLink. Counting
  both "critique" and "SynapticLink" as separate engagement would count one
  act twice, and a component present in every critique by construction carries
  no information about *which* critique mattered — a readout invariant under a
  uniform add cannot measure anything. So Critique is not a separate category:
  it is counted through the SynapticLink it already makes. This also resolves
  D3 structurally rather than by fiat.
- **It inherits the flash defences for free.** SynapticLink and Reinforcement
  are the two surfaces the conductance decay and the two-ratchet aggregate cap
  (3.11t) already govern. Build h on them and h is flash-defended the day it
  lands; build it on Assessment/Evidence and h would need its own ratchet
  first. Minimal, already-defended surface is the conservative first cut.
- Assessment and Evidence stay enumerated as excluded and revisitable — a
  later, separately-measured addition, not a silent omission.

### D2 — λ in `w = λ·π + (1−λ)·h`: **reader-promised ConductancePolicy field; protocol default λ = 1 (h ships visible but weight-inert).**

- **λ is a promise, so it cannot be a protocol constant (row 3.1, Invariant
  1).** A dial that decides how much engagement counts against attestation is a
  threshold turning a signal into a decision; it needs an agent behind it. It
  is a `ConductancePolicy` field like `half_life_secs` and the reinforcement
  ratchet, with `describe_method` naming it so no reading hides which λ
  produced it. This half is forced, not chosen.
- **Default λ = 1 — measure before you re-anchor.** This is the discipline the
  entire biology programme runs on (measure at source first; the fired
  falsifier; ship the throne-watch before it has anything to measure) and the
  gradient-blindness lesson again: blend h into the weight before you know h
  carries information *independent of π* and you can never tell whether it
  helped. λ = 1 is **pure π — today's behaviour exactly — with h computed and
  shown as its own column but contributing zero weight.** The conserved-share
  extern (3.11q) is untouched on landing; nothing any existing reader sees
  moves. The pilot watches whether h and π actually diverge on real data, and
  only then is a λ < 1 default proposed — itself a recorded decision, never a
  tuning. **What resolving it changed:** λ = 1 ships h as observation; any
  λ < 1 would have moved every reader's weight on an unobserved quantity.

### D3 — do critiques count as engagement: **yes, via their SynapticLink, with no valence distinction.**

Resolved by D1 (a critique is a SynapticLink), but the valence question is
decided on its own merits:

- **Excluding adversarial engagement would require the protocol to judge
  valence — which Invariant 1 forbids.** Deciding that a Supports-SynapticLink
  is "real" engagement and a Disputes one is not is a canonical, comparative
  judgement about stances. The only admissible judge is the reader's own π
  weighting. So every SynapticLink counts regardless of the critique mode
  riding it.
- **Budget + π make adversarial inflation self-limiting.** A swarm critiquing a
  target to inflate it pays its own π (≈ 0 in any gated lens that has not
  vouched it) and splits one unit budget across the attack; superadditivity
  (`a₁b₁+a₂b₂ ≤ (a₁+a₂)(b₁+b₂)`) means the split only loses. The attack is
  bounded by the same conservation as everything else.
- **It matches the protocol's settled stance** (1.39: collapse voices, never
  content; 3.11f: the reflector must not gate). A claim worth disputing is a
  claim worth weight, and *who* finds it worth disputing — their π — is what
  scales it. The valence lives in the content a reader reads, not in whether
  the engagement counts.

### D4 — denominator source for `b(u→v)`: **the engager's own source chain via `get_agent_activity`, with the 3.11q reach ceiling and a coverage-incomplete → "h possibly overstated" flag. Never the visible subgraph.**

- **Conservation demands a complete denominator.** `b` is a conserved unit
  budget (`Σ_v b(u→v) ≤ 1`); the whole splitting-resistance proof rests on that
  bound. An under-measured total makes the parts sum past 1 and reopens the
  split. The denominator must be *complete*, and on this substrate the only
  complete, authoritative record of everything `u` did is `u`'s own append-only
  signed chain — the ∄ theorem's exact point: there is no canonical global
  count, and the one closed reference for "all of u's engagement" is the chain
  u cannot under-report without it showing (Invariant 6 makes it permanent).
- **The failure mode is fail-open, which is why the visible subgraph is
  refused.** An under-counted denominator *inflates* `b`, handing weight to
  exactly the accounts a partial view sees least of — it would reward hiding
  engagement. So when the reach ceiling binds, h is reported **possibly
  overstated** (the mirror of 3.11q's `pruned_mass` overstatement bound), never
  silently trusted. Cost is one activity query per engager in the
  reader-reachable set — the same bounded-walk shape the conserved share
  already pays.

### D5 — surface: **a sibling extern `get_engagement_share` (h + flags); `get_conserved_share` untouched; the convex combiner is a pure, unit-tested coordinator function exposed as a thin `get_weighted_share`.**

- **Don't touch a published surface** (the `get_effective_conductance`
  discipline from 3.11t): `get_conserved_share` has an agent-sdk-consumed shape
  and stays exactly as it is. h is a different computation with a different
  cost (an activity query per engager), so it earns its own extern that pays
  that cost only when called.
- **The linearity invariant must live in the protocol, not in clients.** "No
  concave transform touches any share before combining" (√/log reopen the
  split at the last step) is protocol integrity, not a client courtesy. So the
  combiner `w = λ·π + (1−λ)·h` is a pure coordinator function with a unit test
  that FAILS if anyone introduces a transform, exposed as a thin
  `get_weighted_share(π-inputs, engagement-inputs, λ)`. Three single-
  responsibility pieces: π (unchanged), h (new sibling), and their linear
  combination (new, invariant-guarded) — rather than one extern that silently
  does all three and a client that might bend the last step.

**With these taken, the build is unblocked**: §9's verification plan stands as
written, the default (λ = 1) makes it a behaviour-preserving landing, and the
first thing the pilot learns is whether h carries anything π does not.

## 12. Build status

**Pure core landed 2026-12-09 (row 3.11aa), behaviour-preserving.** `engagement_share_pure` and `weighted_share_pure` are in the coordinator with 8 property tests proving the decisions' math: an engager contributes at most its own π across all targets (the budget cap); h(v) is bounded by the π-mass of v's engagers; **an unvouched swarm (π 0) contributes 0 however it floods or splits** (the 3.11v flood priced at its π); a split engager cannot exceed its combined π; zero/missing totals never divide or grant free weight; and the combiner is linear — its additivity test reds if anyone introduces √ or log. Coordinator-only, NO FORK. The two functions carry `#[allow(dead_code)]` with a pointer because their externs — `get_engagement_share` (host I/O per D4: π, the SynapticLink/Reinforcement events, and each engager's total from its own chain via `get_agent_activity`) and `get_weighted_share` (the λ combiner) — land next WITH a conductor harness, because DHT I/O is not something an exit code measures (the reinforcement-ratchet / attestation-grant precedent).
