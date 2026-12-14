# Pre-registration — the strategic attacker against the conductance model (row 1.44's re-measure)
# Written BEFORE the run. 2026-12-14.

## What row 1.44 claims, and what is still owed

1.44 measured a STRATEGIC attacker against the SHARE (personalised PageRank)
and found `derived / random = 16.66x` per captured edge. Its headline is wider
than its evidence: "EVERY SIMULATION IN THIS TREE USED A RANDOM ATTACKER ...
SO EVERY SYBIL PERCENTAGE RECORDED HERE UNDERSTATES THE ATTACKER BY MORE THAN
AN ORDER OF MAGNITUDE." The sweep covers the PPR model only. The CONDUCTANCE
model — decay_factor plus the two-ratchet, measured in row 3.11v by
`flash-attack-sim.mjs` — was never re-run against a strategic attacker, and
3.11v's figures are the ones quoted.

The figures at risk, all from 3.11v:
- flood capture 55.3% at 5 keys rising to 90.8% at 40 keys;
- decay ON 83.2% vs decay OFF 64.3% (decay helps the attacker by ~19 points);
- the two-ratchet pinning the CONCENTRATION attack FLAT at 41.0 across every
  key count — 200.9 / 400.8 / 800.7 / ... collapsing to ~41 once ratcheted.

## What "strategic" means in THIS model, derived before coding

`effectiveConductance` buckets reinforcements by ABSOLUTE epoch
(`Math.floor(t / 3600)`) and admits at most `cap = 40` per epoch per link,
oldest-first. Both existing generators place every event inside the final
~3000s, i.e. ONE or TWO absolute buckets:

    floodBurst:          createdAt and reinforcements at now - 1 - rnd()*3000
    concentrationBurst:  40N reinforcements on one link, all within 2900s

So the recorded attacks are SAME-HOUR attacks. The cap's bite is a function of
how many epochs the attacker is willing to spread over, and nothing in the
protocol imposes a deadline (row 1.46's finding, in its own words: "a dilation
is only a price if something expires").

The strategic attacker therefore spends the SAME event budget over E epochs,
filling each epoch exactly to the cap, and pays only decay for the delay. With
a 30-day half-life, waiting E hours costs `2^(-E/720)`.

## Predictions, ranked, registered before the run

H1 (the headline). Against the CONCENTRATION attack the two-ratchet's "flat at
   41.0 across every key count" HOLDS ONLY FOR A SAME-HOUR ATTACKER. Spreading
   40N reinforcements across N hourly epochs admits ~40N instead of ~40, so the
   recorded flatness is a property of the generator, not of the mechanism.

H2 (the price is negligible, which is what makes H1 bite). The decay cost of
   the delay is `2^(-E/720)` per epoch waited. At E = 40 that is ~0.96, so the
   attacker keeps ~96% of the weight it would have had instantly while
   multiplying admitted events by ~40. I predict the strategic concentration
   weight at N keys exceeds the ratcheted same-hour figure by more than 10x at
   N >= 20, and that the decay loss is under 10%.

H3 (the flood moves much less). `floodBurst` spreads its reinforcements
   round-robin over nKeys*20 links, so the per-link cap rarely binds and the
   flood is ALREADY near its ceiling. I predict strategic timing improves the
   flood by LESS THAN 5 percentage points of captured share — i.e. 3.11v's
   55.3%/90.8% figures are approximately right and do NOT understate by an
   order of magnitude.

H4 (direction of the decay arm is unchanged). Prediction (b) of 3.11v — decay
   OFF reduces the attacker's share — still holds under strategic timing,
   because it is a statement about the honest history decaying, not about the
   attacker's schedule.

## What would falsify each

H1: the ratcheted concentration weight stays flat (within 5%) as the attacker
    spreads across epochs. Then the cap is on the cross-key sum in a way this
    mirror does not express, and the mirror is wrong rather than the row.
H2: decay loss above 10% at the epoch counts where H1's gain appears, which
    would mean the delay IS a real price and the ratchet degrades gracefully.
H3: strategic timing moves the flood by more than 5 points, which would mean
    1.44's "order of magnitude" headline DOES reach the conductance model and
    3.11v's quoted percentages need correcting.
H4: decay OFF raising the attacker's share under strategic timing.

## Why it matters either way

If H1 holds, row 3.11v's arm (d) — "the reinforcement ratchet is now proven to
close exactly what it claimed and nothing more" — is quoting a number that only
describes an impatient attacker, and the row needs the qualifier. If H1 fails,
the ratchet is stronger than 1.44's headline implies and 1.44's "EVERY
simulation" claim is too broad and should be narrowed to the PPR model.

⛔ Either way the honest reading is bounded by this being a MIRROR over
SYNTHETIC populations: the Rust in `dna/coordinator/src/lib.rs` is the
authority, and whether real graphs sit at these shares is unmeasured.
