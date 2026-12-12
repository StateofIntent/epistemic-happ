# Pre-registration — the decay shape of maturity stages (row 8.158's [M])
# Written BEFORE the run. 2026-12-12.

## What 8.158 claims
The register law (Kramers x Hopfield) gives error ~ e^(-n*delta/D) with n
INDEPENDENT checking stages, so sybil weight should fall EXPONENTIALLY in n;
linear decay would mean the stages are not independent.

## The objection I am testing, stated first
That law describes stages that are PROBABILISTIC FILTERS: each stage rejects
with some probability, independently, so survival is a product and the fall is
exponential. The happ's stage as row 1.51 defines it is NOT a filter — it is a
HARD requirement: an edge matures only when the voucher is reached by >= n
VERTEX-DISJOINT paths from the reader's roots. A hard constraint and a
probabilistic filter do not share a decay shape.

## Predictions, ranked
H1 (control, probabilistic stages): attacker weight falls as q^n. EXPONENTIAL.
   If this fails, the harness is wrong, not the theory.
H2 (the happ's actual mechanism): weight does NOT fall exponentially. It
   tracks the HONEST GRAPH'S VERTEX-CONNECTIVITY DISTRIBUTION from the roots —
   a threshold-like fall that collapses to zero once n exceeds what the
   captured accounts' connectivity supplies, with no exponential regime.
H3 (dependence): if the attacker may reuse ONE captured hub for every
   confirmation, weight is FLAT in n — the stages buy nothing.

## What would falsify H2
A straight line on a log plot across n = 1..6 with R^2 > 0.95 for the
disjoint-path mechanism. Then 8.158's exponential claim stands as written and
this objection is wrong.

## Why it matters either way
If H2 holds, 8.158's "exponentially in n" is an imported law applied to a
mechanism that does not implement it, and the row needs correcting rather than
confirming. The decay shape would then be a property of the honest graph, not
of the design -- which is not tunable by choosing n.
