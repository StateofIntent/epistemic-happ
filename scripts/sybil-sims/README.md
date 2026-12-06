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
