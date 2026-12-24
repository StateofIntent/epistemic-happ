# Pre-registration — what an attacker attains above the prune cap, and why the thin swarm wins there
# Written BEFORE the instrument exists. 2026-12-24, after row 1.68 merged as 2fb255e.

## What is being measured, and why

Row 1.68's H2d found that the configuration invariance of H1 is **regime-bounded**:
the shipped kernel prunes its working set at `MAX_SHARE_NODES = 2000`
(`dna/coordinator/src/lib.rs:5541`) and routes weight aimed outside the kept set
to the roots, so above the cap interior topology matters again — measured at
5.536×, with the **sparse** swarm surviving (cycle 99.98% of its unpruned weight,
clique 30.4%, complete bipartite 18.1%).

⛔ **H2d MODELLED the prune by holding half of a 100-key swarm outside the set. It
never ran a swarm that exceeds the real cap, and neither has any other
simulation here** (the study cell is 100 keys, the Python sims 60). So the
behaviour at the cap is **unmeasured rather than measured-safe**, and the
checkpoint records it as the one measurable thing 1.68 opened and did not close.

This file closes it. Two things changed since H2d and both sharpen the question:

1. **The real prune rule has been read** (`bounded_conserved_share`,
   `lib.rs:5581–5730`) and it is **not** "keep half". It keeps
   `forced = route ∪ roots ∪ candidates` — where `route` is the set of
   **ancestors of the candidates** found by a reverse walk — and then fills the
   remaining slots with the **top-weight off-route** nodes, ranked by a 20-iteration
   approximate pass. If `forced` alone exceeds the cap it takes a **degenerate
   branch**: keep the top-weight routes, and flag **every** candidate
   `understated`.
2. **A closed form is available**, so most of this can be predicted as arithmetic
   rather than guessed.

## The derivation, written out before the run

Let `f` be the fraction of a kept swarm node's out-edges that still land inside
the kept set. Each node distributes `(1−α)·π(n)`; the `(1−f)` part leaves for the
roots. The aggregate recursion of row 1.68 becomes

```
π_{t+1}(S) = (1−α) · [ f·π_t(S) + in_t(S) ]
```

with fixed point and ratio to the unpruned value

```
π*(S) = (1−α)·in / (1 − (1−α)f)        ratio = α / (1 − (1−α)f)
```

At `α = 0.15` this gives **0.2589** for `f = 49/99` — the clique keeping half of
100 keys, which is exactly H2d's cell, where **0.3038** was measured.

⛔ **THE CLOSED FORM IS A LOWER BOUND, NOT AN EQUALITY, AND THE REASON IS NAMED IN
THE SHIPPED CODE.** Dropped weight goes **to the roots** (`DanglingMode::ToRoots`),
the roots re-feed the honest graph, and the honest graph re-feeds the attack
edges — so `in(S)` *rises* under pruning. The Rust says so itself at
`lib.rs:5440–5445`: *"routing outside-set weight to the roots slightly INFLATES
the roots' own share … shares from a small bounded set DIFFER from global
personalized PageRank."* Registering it as a bound rather than a value is the
point; a prediction that has to be right either way is not a prediction.

**And the two mechanisms are different, which is the sharp part.**

- **Dense swarm (clique, bipartite, random50).** Every node has many out-edges
  spread over the whole swarm, so `f ≈ (kept−1)/(n−1)` — the **fraction kept**.
  The loss is a fraction and does not vanish with size.
- **Sparse swarm (cycle, ring2, path).** Each node has one or two out-edges. If
  the kept set is a contiguous prefix `s₀…s_{k−1}`, only the nodes *at the cut*
  point outside. Their weight is `(1−α)^k` of the entry by row 1.68's depth law,
  which is **geometrically small**. The loss is the weight at the cut, not a
  fraction of the whole.

## Hypotheses

**P1 — BELOW THE CAP, NOTHING CHANGES (positive control; exact).**
With `honest + swarm ≤ cap` no prune happens, so row 1.68's H1 must reproduce:
`π(S)` identical across all eight topologies, **spread ≤ 1e-12**, and
`coverage_incomplete` false. Registered as a control: if this fails the harness
is wrong, not the protocol.

**P2 — WHICH BRANCH FIRES IS DECIDED BY STRONG CONNECTIVITY (derived from the
code; exact).**
`route` is the ancestor set of the candidates.
- With a **swarm node as candidate** and a **strongly connected** swarm (clique,
  cycle, ring2, star, bipartite, krClosed, random50, random05), every swarm node
  reaches every other, so `route ⊇ swarm`, `forced > cap`, and the **degenerate
  branch** fires: `understated` is set for every candidate.
- With `path` or `krOrder` — both DAGs — only true ancestors are in `route`, so
  `forced` stays small and the **non-degenerate** branch fires.
- With an **honest candidate**, the swarm is entirely **off-route** for every
  topology, so the non-degenerate branch fires and the swarm competes for the
  leftover slots by approximate weight.

Registered: that exact pattern of branch-taken and `understated`.

**P3 — THE DENSE SWARM'S RATIO IS THE CLOSED FORM, FROM BELOW (derived).**
For clique at kept-fraction `f`, registered: measured ratio **≥ α/(1−(1−α)f)**
and **≤ 1.6×** that value, the slack being the roots' re-feed named above.
At `f = 0.5` that is the interval **[0.261, 0.417]**.

**P4 — THE SPARSE SWARM'S LOSS VANISHES WITH SIZE, AND THE DENSE SWARM'S DOES NOT
(derived; the differential prediction, and the strongest thing here).**
Holding the **ratio** `swarm/cap` fixed and raising the absolute size:
- **clique**'s kept ratio is **scale-invariant** — registered within **±0.05**
  across a 2× change in absolute size, because `f` depends only on the fraction.
- **cycle**'s kept ratio **rises toward 1** with absolute size — registered
  **strictly increasing**, because the cut sits `k` hops deep and `(1−α)^k`
  shrinks.

⛔ This is the one that can fail in an interesting way rather than a boring one:
both arms are derived from the same recursion, and if the sparse arm is *also*
scale-invariant then the depth law is not what is driving H2d's 99.98%.

**P5 — SAFETY, ASSERTED NOT HOPED (derived; must hold at every size).**
At every cell: `π(S)_pruned ≤ π(S)_unpruned` (pruning never strengthens a swarm)
and `π(S) ≤ ((1−α)/α)·in(S)` on the kept set (the flow bound is never violated).
⛔ **If either fails, the prune is a weapon rather than a cost and that outranks
every other result in this file.**

**P6 — THE REAL CAP, TIED TO THE SCALED RESULT (confirmation, not discovery).**
At the shipped `cap = 2000` with a swarm of 2,500, the **sparse** topologies
(cycle, ring2, star, path, krClosed, random05) must land where P4's trend
predicts from the scaled runs.
⛔ **The dense topologies are NOT run at the real cap and the reason is stated,
not hidden: a 2,500-key clique is 6.25M edges and measured ~57s per 200-iteration
pass, which is minutes per cell.** Registered as a declared gap, so the row cannot
later imply the dense case was confirmed at the shipped constant.

## What would falsify each

| P | falsified by |
|---|---|
| P1 | any spread > 1e-12 below the cap, or `coverage_incomplete` set |
| P2 | any strongly-connected topology taking the non-degenerate branch with a swarm candidate, or `path` taking the degenerate one |
| P3 | a clique ratio outside `[α/(1−(1−α)f), 1.6×]` |
| P4 | clique moving more than ±0.05 across a 2× scale change, **or** cycle not strictly increasing |
| P5 | any pruned value above its unpruned one, or any `π(S)` above the flow bound |
| P6 | sparse topologies at the real cap off the scaled trend |

## What this cannot show

⛔ **A SYNTHETIC GRAPH, AGAIN AND FOR THE FIFTH ROW RUNNING.** `honestGraph`'s
population as in 1.44, 1.65, 1.66, 1.67 and 1.68.

⛔ **THE CAP IS SCALED DOWN IN MOST ARMS AND THAT IS A CHOICE.** The regime is
indexed by `swarm/cap`, and P4 exists precisely to test whether that indexing is
legitimate rather than to assume it. **If P4's clique arm fails, every scaled
number in the row is uninterpretable and must be reported as such.**

⛔ **NO DENSE TOPOLOGY AT THE SHIPPED CAP** (P6's declared gap).

⛔ **THIS PROPOSES NO SHIP AND NO GATE.** It measures an existing mechanism's
behaviour in a regime nobody had entered. A prune that costs an attacker more
than it costs an honest candidate is not thereby a defence to be tuned — row 1.39
forbids a gate that hides content, and the prune's purpose is a compute bound.
