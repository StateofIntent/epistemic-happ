# Sybil simulations behind Volume II §11.236, §11.243, §11.247, §11.248, §11.252

All use networkx (tested on 3.7): 300 honest accounts, each attesting 5 random others; 10 roots; a 60-sybil clique; g attack links from distinct honest accounts; means over 5 seeds (seed 1 only for ppr.py).

| script | result it produced | section |
|---|---|---|
| indep.py | naive independence rule = 59 at all g; dominator grouping collapses at g=2; vertex-disjoint routes κ ≤ g | §11.236 |
| ppr.py | swarm π equals ((1−α)/α) Σ π(u)/outdeg(u), unchanged for swarm size 10/60/600 | §11.243(1) |
| niche.py | ≈0.99 honest voice per random recruit at α=0.15 (theory 0.94); targeted ≈3× | §11.247 |
| hostdiv.py | targeting at reader A loses 66–79% of its advantage in reader B's lens | §11.248 |
| overlap.py | carry-over 32% / 54% / 77% / 94% / 100% at 0/3/5/8/10 shared roots | §11.252 |

Run: `python3 <script>.py`. indep.py's last rows (g ≥ 6) are slow; the recorded table stops at g = 4.
Synthetic random graphs only — no hubs; results on heavy-tailed graphs are item 637.

## The size-ledger / no-closed-reference sims (added 2026-12-08)

These are not graph sims — they are the Langevin and regression evidence behind
the biology arc's theorems (§11.293–§11.294, §11.296, §11.303). They need only
`numpy`. The four self-contained ones are reproduced in `REPRODUCED.md`; the two
regressions need external data files named in their own comments.

| script | result it produced | section |
|---|---|---|
| diode.py | stiffness ratio = 1/(2K) (coupling cancels); the K=0 bare counter is a SADDLE and runs away exponentially | §11.293 Lemmas 2–4 |
| recip2.py | response symmetry ∂⟨r⟩/∂h_x = ∂⟨x⟩/∂h_r to 0.2% (reading and disturbing are one matrix element), nonlinear well | §11.294 Lemma 2\* |
| attractor2.py | basin recovery rate = U″ to 1.5% over a 16× stiffness range; recovery time ×17 as the basin shallows (critical slowing) | §11.296 |
| slopes.py | the gate-compensation identity slope = 1 − γ; γ = 0/0.47/1.00 → slopes 1.000/0.531/−0.001 | §11.303 |
| tv_fit.py | own OLS on the 31-point Tomasetti–Vogelstein table (needs the 2015 transcription) | §11.304 |
| vincze_fit.py | own OLS on the 191-species Vincze 2022 table (needs `SupplementaryData.xls`) | §11.304 |
