# Pre-registration — the ratchet's stock ceiling, the neutral off's price, and what patience buys after it stops (row 8.161's [M])
# Written BEFORE the run. 2026-12-15.

## What is being measured, and why now

Row 8.161 imported the capacity/currency denomination: the two-ratchet admits
a RATE (cap = 40 per epoch per link) but the read integrates it into an AMOUNT
under decay, so the rate converts to a stock. Row 1.65 measured the patient
attacker exploiting that conversion (38.4x at 40 keys, 3.8% decay cost) and
proposed no fix. Row 1.60 measured the half-life's adversarial value as ~nil
("the concession was free") against a SAME-HOUR capped attacker — it predates
1.65's patient attacker. Row 4.11 then shipped the neutral off (Some(0) = no
decay, per reader). Nobody has measured what the neutral off does to the
patient attacker, and 8.161 says the answer may re-price 1.60 a second time.

All in `flash-attack-sim.mjs`'s mirror (the Rust is the authority; the mirror
is pinned to the Rust tests' values). Honest population: the sim's own
50 links / 180 days / seed 42 at NOW = 86400*365 — the same constants as
3.11v and 1.65, so the shares compose with the recorded ones.

## Derived before running (the arithmetic is the prediction)

Per-epoch decay ratio r = 2^(-3600/2592000) = 2^(-1/720) ≈ 0.9990382.
Stock of ONE link fed at exactly cap per epoch for E epochs, read at the
feed's end: S(E) ≈ base·r^E + cap·(1-r^E)/(1-r).
Ceiling: cap/(1-r) ≈ 40/9.6176e-4 ≈ 41,590 (within rounding of 8.161's
~41,560; this file's figure is the derivation, 8.161's was slide-rule).

## Predictions, ranked, with falsifiers

H1 (the ceiling is real and on the half-life clock). With decay ON, the
   patient single-link stock saturates: at E = 5000 epochs the measured stock
   is within 2% of cap/(1-r), and at E = 720 (one half-life of feeding) it is
   within 2% of half the ceiling. FALSIFIER: >5% off either figure — then the
   mirror's integration differs from the closed form and 8.161's tau is wrong.

H2 (the neutral off removes the bound, exactly linearly). With decay OFF
   (the 4.11 Some(0) lens), the same schedule reads S(E) = base + cap·E
   exactly: 200,001 at E = 5000, unbounded. FALSIFIER: any deviation — the
   ratchet would be dropping events it should admit (one cap-full per epoch).

H3 (the share question — the one that decides whether 1.60 is re-priced).
   Against the recorded honest population, the attacker's share at the ON
   ceiling is ALREADY near-total. I predict share ≥ 0.95 with decay ON at
   E = 5000, and the OFF-vs-ON share difference at the same E under 5 points.
   READING IF H3 HOLDS (expected): the ceiling is real arithmetic but NOT a
   share defence, so at the concentration margin the neutral off costs almost
   nothing EXTRA — 1.60's "the concession was free" SURVIVES the patient
   attacker in share terms, and 8.161's worry is retired by measurement, not
   argument. READING IF H3 FAILS (share ON materially below OFF): the decay
   clock is the binding defence at realistic horizons and 1.60 is re-priced.

H4 (the real price of the neutral off is PERSISTENCE, not the ceiling).
   After the feed STOPS, the ON stock halves every 720 epochs (at 720 epochs
   post-stop: 50% ± 2% retained; at 2160: 12.5% ± 2%), while the OFF stock
   retains 100% forever. In the imported frame's own words: decay keeps an
   attack in the MAINTAINED PRESENT (it must keep paying to persist); the
   neutral off lets it freeze into PAST — a one-time purchase that never
   expires. FALSIFIER: ON retention off the half-life curve by >5 points.

## What this does NOT measure

The conserved share (gated edges — the flood never touches it, 3.11v arm (c));
any reader-lens composition beyond decay on/off; the real pilot graph. The
honest population is synthetic and the limitation travels with every figure.

## Why it matters either way

Either 1.60 survives its second re-pricing and the neutral off's documented
cost stays "one input value changes meaning" — or the off position acquires a
measured adversarial price and ConductancePolicy's docs must carry it. H4 is
the clause that goes to the field docs regardless, because persistence-after-
stopping is a property no same-hour simulation could ever have seen.
