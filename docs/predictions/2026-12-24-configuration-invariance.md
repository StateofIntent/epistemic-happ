# Pre-registration — is the conserved share blind to the swarm's internal shape? Configuration invariance, the dangling exception, and the price of camouflage
# Written BEFORE the instrument exists. 2026-12-24.

## What is being measured, and why now

The twelfth ECM revision (items 1409–1520, §11.624–§11.707) is entirely the
physics leg — causal sets × Connes noncommutative geometry. One of its results
is a **boundedness theorem** that this tree's own sybil work has been circling
empirically for two weeks without ever stating:

> **Item 1492 (§11.664), derivation.** A heat-trace weight `Tr f(D²/Λ²)` with
> `0 ≤ f ≤ 1` is **at most N** per causal set. It therefore cannot overcome the
> `e^{N² ln2 / 4}` entropy of Kleitman–Rothschild orders. The dominance
> mechanism has to come from the a₂ part, whose causal-set surrogate is the
> Benincasa–Dowker **count**.

Read structurally, with nothing about physics in it: **a penalty bounded by the
number of parts cannot suppress a class of configurations whose count grows
super-extensively in the number of parts.** The suppression must come from a
term that is not bounded that way.

That is this tree's row 1.67 with a reason attached. 1.67 measured that a second
gate does not multiply, and attributed it to the stages not being independent.
Item 1492 says something **independent of and stronger than** that: even with
independence granted for free, a bounded per-identity penalty is asymptotically
powerless, because the attacker's configuration space grows as `e^{Θ(n²)}` and
the total penalty available grows as `O(n)`.

So the question this file asks is the one the physics makes askable: **is the
conserved share a bounded penalty, or is it the other kind of thing?** The
answer decides whether the existing design survives the theorem or falls to it.

⛔ **AND THE SECOND, SMALLER REASON THIS RUNS NOW.** Item 1496 (§11.668) found
that an **un**-normalised weight drove the 2D quantum sum toward **chain-like**
(tall, thin) orders, and that bounding the weights at the count scale restored
manifold-like behaviour. Every sybil simulation in this repository uses a
**clique** swarm — `attack()` in `strategic-attacker-sweep.mjs:215` wires
"every key to every other" and says so. The chain-shaped swarm has never been
run here. If the share concentrates on chains the way the unnormalised Dirac
weight did, there is an attack shape in this tree that no arm has looked at.

## The derivation, written out before the run, so the arithmetic is the prediction

`gatedShare` (`flash-attack-sim.mjs:190`) is personalised PageRank with
dangling weight returned to the roots. Let `S` be the swarm. Suppose

- (a) no edge leaves `S`, and
- (b) no node of `S` is dangling (every swarm node has ≥ 1 out-edge inside `S`).

Then every node `f ∈ S` distributes exactly `(1−α)·π_t(f)` along its out-edges,
all of which land inside `S`. Mass reaches `S` from outside only through the
attack edges. So the total in `S` obeys

```
π_{t+1}(S) = (1−α) · [ π_t(S) + in_t(S) ],     in_t(S) = Σ_{u∉S} π_t(u)·P(u,S)
```

and `in_t(S)` is itself independent of `S`'s internal wiring, because no edge
runs from `S` back to any honest node, so honest `π` never sees inside `S`.

**This recursion contains only aggregates.** The internal topology of `S` does
not appear in it — not in the fixed point and not at any finite iteration
count. Its fixed point is

```
π*(S) = (1−α)/α · in(S)
```

which is the flow bound **with equality**, as §11.243(1) says.

So the prediction is not "approximately invariant" or "invariant in the limit".
It is: **bit-identical up to floating-point summation order, at the shipped
60 iterations, for every wiring that satisfies (a) and (b).**

## Hypotheses

**H1 — CONFIGURATION INVARIANCE (derived above; exact).**
Across eight internal topologies of a 100-key swarm holding the same attack
edges — clique, cycle, two-regular ring, random 5%-density digraph, random
50%-density digraph, bipartite complete, a 3-layer Kleitman–Rothschild order
(the physics' own dominant degenerate class), and a chain **closed into a cycle
at the tail** — `π(S)` is **identical**.

- Registered: spread over the eight arms **≤ 1e-12**.
- Registered: every arm's `π(S)/bound` within **1e-3** of 1.0 (the 60-iteration
  truncation is ~`0.85^60 ≈ 5.6e-5`, so this is slack, not a knife-edge).
- Registered: the internal edge count varies over **≥ 90×** across the arms
  (clique `100·99 = 9900`, cycle `100`) while `π(S)` does not move.

**H2 — THE DANGLING NODE IS THE ONLY INTERNAL CHOICE THAT MATTERS, AND IT COSTS
THE ATTACKER (derived; direction exact, magnitude measured).**
The **open path** `s0→s1→…→s99` violates (b): `s99` has no out-edge, so
`(1−α)·π(s99)` is returned to the reader's roots every step. Registered:
`π(S)_path < π(S)_cycle` **strictly**, and the deficit is a leak to the roots,
not a redistribution. The magnitude is **not** registered — it depends on how
much mass reaches the tail in 60 steps — and will be reported as measured.

⛔ Registered as the load-bearing sign check: **a dangling swarm node makes the
attack WEAKER, never stronger.** If any arm shows a dangling topology beating a
non-dangling one, the share leaks weight into a region that should be returning
it, and this whole family of results is wrong rather than merely incomplete.

**H3 — THE PRICE OF SHAPE CAMOUFLAGE IS EXACTLY ZERO (follows from H1; stated
as its consequence so it cannot be read as a separate discovery).**
Any detector reading `S`'s internal structure — internal density, conductance,
clustering, degree profile — can be evaded by rewiring `S`, and H1 says the
rewiring costs the attacker **nothing** in share. Registered: a conductance-style
internal-density statistic varies by **≥ 90×** across the H1 arms at a share
cost of **≤ 1e-12**, i.e. zero to the precision of the instrument.

This is the same shape as row 1.43's free evasion and is registered as a
**consequence**, not as news.

**H4 — THE BOUNDEDNESS ARITHMETIC, THIS TREE'S OWN NUMBERS (derivation, 0 bits,
no run).** Digraphs on `n` labelled nodes number `2^{n(n−1)}`. At `n = 100`
that is `2^9900 ≈ 10^2980`. A gate that assigns at most one unit of penalty per
identity has at most `n = 100` units to spend, so it can reweight the
attacker's configuration space by at most `e^100 ≈ 10^43`.

Registered as arithmetic: the shortfall is **≥ 10^2900 orders of magnitude**.
Item 1492's `N` against `e^{N² ln2/4}` is the same inequality.

⛔ Registered conclusion, to be stated whether or not H1 passes: **the conserved
share is not a penalty of that kind at all.** Its bound quantifies over the
boundary only, so the entire `2^{n(n−1)}` is quotiented away rather than
out-paid. If H1 passes, that is the mechanism by which it survives item 1492.

## What would falsify each

| H | falsified by |
|---|---|
| H1 | any spread > 1e-12 across the eight no-dangling arms |
| H2 | a dangling topology scoring ≥ a non-dangling one |
| H3 | internal-density spread < 90× (the arms would be too alike to test it) |
| H4 | nothing — it is arithmetic; it is registered so it cannot be restated later as a measurement |

## What this cannot show

⛔ **A SYNTHETIC GRAPH AGAIN.** The honest population is `honestGraph`'s, as in
rows 1.44, 1.65, 1.66 and 1.67. What transfers is the **invariance** and the
**derivation**, both of which are properties of the recursion rather than of the
generator. The absolute `π(S)` is one cell.

⛔ **THIS MEASURES NO NEW DEFENCE.** H1 passing means the existing design has a
property nobody had checked; it does not add a gate, and nothing here proposes
a ship. The honest residual of
`docs/the-sybil-problem-stated-completely.md` §IV is untouched — in particular
H3 makes residual 3 (renting real people) **harder**, not easier, by ruling out
the cheapest class of detector.

⛔ **THE n² ENTROPY IS THE ATTACKER'S WIRING SPACE, NOT ITS COST.** Counting
configurations is not claiming the attacker can afford to search them. H4 is an
upper bound on what a bounded gate can do, not a lower bound on what an attacker
will do.
