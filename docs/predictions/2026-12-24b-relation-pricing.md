# Pre-registration — can a sybil defence charge RELATIONS the way the Benincasa–Dowker action does? The one alternative physics uses, tested here
# Written BEFORE the instrument exists. 2026-12-24 (second pass), after row 1.69 merged as 3d2c8d3.

## What is being measured, and why

Row 1.68 concluded with a classification: **a sybil defence is either a
conservation law or asymptotically useless**, because a penalty bounded per
identity has `O(n)` to spend against `e^{Θ(n²)}` of wiring choices (item 1492's
inequality in this tree's units; shortfall `10^2937` at n = 100).

**The thirteenth ECM revision supplies the alternative that classification did
not have.** Item 1526 (§11.713) measures the 4D Benincasa–Dowker action on the
degenerate class:

> The 4D Benincasa–Dowker action gives Kleitman–Rothschild orders
> **A/N = N/8 − 1 exactly** (98.9 and 199.0), against **O(1)** for sprinkled
> intervals. Derived condition: the Euclidean 4D sum beats the KR entropy when
> **β(l/l_p)² > 0.85.**

So physics does suppress its own `e^{Θ(N²)}` degenerate class — not by
conserving anything and not by a bounded penalty, but by a penalty that is
**super-extensive on the fake class and O(1) on the real one.** The action
charges per *relation*, and KR orders are dense in relations while manifold-like
orders are not. There is even a threshold coupling at which it starts to win.

**That is a third option, and this tree should either adopt it or say exactly
why it cannot.** The happ already gates *attestation edges* rather than keys, so
a relation-priced defence is not hypothetical here — it is a short step from what
ships.

## The derivation, written out before the run

Price a region `S` by its **internal relations per identity** — the BD shape.
Then for a swarm of `n` keys:

| wiring | internal edges | per identity |
|---|---|---|
| clique | `n(n−1)` | `n−1` |
| Kleitman–Rothschild 3-layer (n/4, n/2, n/4) | `n²/4` | `n/4` |
| cycle | `n` | **1** |

An honest member in this tree's study cell makes `grants = 4` attestations, so an
honest identity carries **4**.

⛔ **And row 1.68's H1 says the attacker is indifferent between those wirings:**
`π(S)` is identical across every non-dangling topology, to 1.2e-15. So the
attacker minimises any relation-priced charge at **no cost in share.**

**The prediction that follows is not that the price is weak. It is that the
price is INVERTED:** a cycle-wired swarm carries **1** relation per identity
against an honest member's **4**, so a relation-priced gate charges the attacker
**less than it charges an honest participant.**

## Hypotheses

**P1 — THE BD SHAPE IS REPRODUCED EXACTLY (derivation; arithmetic).**
At n = 100: clique 9,900 internal edges (99 per identity), KR 2,500 (25 per
identity), cycle 100 (1 per identity). Registered as exact integers.

**P2 — THE PRICE IS INVERTED, NOT MERELY EVADABLE (the load-bearing one).**
Registered: the cycle-wired swarm's relations-per-identity is **strictly less
than an honest member's**, i.e. `1 < 4` at the shipped study cell. A
relation-priced gate therefore charges the attacker's optimal wiring **less per
identity than it charges honest participants**, at identical `π(S)`.

⛔ If this fails — if the attacker's cheapest non-dangling wiring costs it *more*
per identity than honest behaviour — then relation pricing is worth building and
this row should say so.

**P3 — AND THE EVASION IS FREE, RE-ASSERTED NOT ASSUMED (inherited from 1.68 H1).**
Registered: `π(S)` across clique, KR-closed and cycle agrees to **≤ 1e-12** in
the same harness, so the 99× swing in relations buys the attacker nothing and
costs it nothing.

**P4 — THE GAP PHYSICS RELIES ON IS THE GAP THE ATTACKER STEPS AROUND (derivation).**
The entropy-dominant class carries `n²/4` relations and the attacker's optimum
carries `n`. Registered: the ratio is **n/4**, i.e. **25× at n = 100**, and it
**grows linearly in n** — so the separation the BD mechanism depends on widens
with scale while the attacker sits on the wrong side of it by choice.

**P5 — WHY, STATED AS THE GENERAL FORM (derivation, 0 bits, registered so it
cannot later be presented as a measurement).**
A super-extensive penalty suppresses a class **in a sum over all
configurations**: every configuration is weighted, and the dense ones that
dominate by count are charged most. A security bound is not a sum — it is a
**maximisation over one configuration the adversary selects.** Registered
conclusion: *the same inequality that suppresses an integral's dominant class
says nothing about a maximiser's choice*, so the BD resolution cannot transfer
while the attacker chooses its own wiring, and row 1.68's classification stands
with its one apparent alternative closed rather than merely unexplored.

## What would falsify each

| P | falsified by |
|---|---|
| P1 | any count differing from the stated integers |
| P2 | the cycle costing ≥ an honest member per identity |
| P3 | any spread > 1e-12 |
| P4 | a ratio other than n/4, or one that does not grow in n |
| P5 | nothing — it is a derivation, registered to prevent it being restated as a finding |

## What this cannot show

⛔ **IT DOES NOT TEST A BUILT GATE.** No relation-priced gate exists here; this
prices one on paper against the measured invariance. P2 failing would be a reason
to build one, not a measurement of one.

⛔ **THE HONEST MEMBER'S `4` IS THIS CELL'S `grants`, NOT A FACT ABOUT PEOPLE.**
A population that vouched once each would sit at 1 and the inversion would
vanish, so **P2's margin is a property of the study cell and the DIRECTION is
what transfers.** Row 1.44 measured grants-per-member as one of the strongest
levers, which is why the parameter is not incidental.

⛔ **A SYNTHETIC GRAPH FOR THE SIXTH ROW RUNNING.**

⛔ **AND IT PROPOSES NO SHIP.** Closing an alternative is not adding a defence.
