# Pre-registration — superadditive scoring over conserved shares
# Written BEFORE the run. 2026-12-13. Row 8.159 / 1.53.

## The imported characterization (§11.413 revision, item 678)
"A scoring function over conserved shares resists splitting IFF it is
superadditive; nonnegative-coefficient polynomials qualify, any strictly
concave component (sqrt, log) is subadditive and provably exploitable."
⛔ The record itself grades this as STATED, not matched to a proof (its own
round-3 list: 'superadditivity "[proven]" — point at a proof or match the
other entries'). So it is treated here as a claim to TEST, not to rely on.

## What the happ ships today
w = lambda*pi + (1-lambda)*h, LINEAR, with a selftest that reds if anyone
introduces sqrt or log. Linear is the BOUNDARY case: f(a+b) = f(a)+f(b).

## Predictions
H1 Concave (sqrt) is exploitable: splitting one share into k parts RAISES the
   scored total, growing with k. Expect gain ~ sqrt(k).
H2 Linear is exactly neutral: splitting changes the scored total by 0 to
   floating-point error, for every k.
H3 Strictly superadditive (x^2, and x + x^2) PENALISES splitting: the scored
   total FALLS with k. This is strictly stronger than what the happ ships.
H4 ⛔ THE COST, which is why this is not a free upgrade: superadditivity
   amplifies CONCENTRATION. Expect the top share's fraction of total score to
   RISE under x^2 versus linear, by a margin that grows with how unequal the
   share distribution already is.

## What would falsify the recommendation
If H3 holds but H4's concentration increase is small (< 10% relative on a
realistic share distribution), superadditive scoring is a cheap upgrade.
If H4 is large, it trades sybil resistance for monoculture, which is the
reference-capture risk the throne-watch exists to measure -- and then the
honest answer is that the happ's linear combiner is already the right choice
and the characterization buys nothing here.

## Why it matters either way
Item 678 claims a COMPLETE characterization of sybil-safe scores. If true, the
happ's linear combiner is provably on the safe boundary but strictly
suboptimal, and the reason not to move off it would be concentration rather
than sybil resistance -- a trade nobody has measured.
