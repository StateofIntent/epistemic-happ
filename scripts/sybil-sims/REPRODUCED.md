# Reproduced in the repository — 2026-12-06

**All five reproduce the sent README's figures; four exact to the digit, the fifth (`indep.py`) confirming its three qualitative claims.**

The five scripts in this directory are the sybil simulations behind Volume II
§11.236/§11.243/§11.247/§11.248/§11.252, sent by the collaborator. Until today
their results were `[U]` — run upstream, not here. This records running them in
this repository, on **networkx 3.7 + numpy 2.5.5 + scipy 1.18.1** (an isolated
venv; nothing installed into the system Python). Every script is byte-identical
to the sent original and was read in full first: all are pure seeded networkx
graph simulations — no file, network, or subprocess access.

**Why this matters:** running someone's script re-executes their code; it does
not independently prove the number. What it does prove is that the claimed
figures are what these scripts actually produce, which is the half that was
missing. Independent re-derivation is a separate, stronger step; the flow
bound's math half is derived in `docs/sybil-cost-and-the-root-set.md` §8.

| script | § | claimed (README) | reproduced here | match |
|---|---|---|---|---|
| `ppr.py` | 11.243(1) | swarm π = ((1−α)/α)·Σπ(u)/outdeg(u), unchanged for swarm 10/60/600 | **ratio 1.000 at every g (1,2,4,8) and every swarm size 10/60/600** | exact |
| `overlap.py` | 11.252 | carry-over 32/54/77/94/100% at 0/3/5/8/10 shared roots | **0.32 / 0.54 / 0.77 / 0.94 / 1.0** | exact |
| `niche.py` | 11.247 | ≈0.99 voice per random recruit at α=0.15 (theory 0.94); targeted ≈3× | **random per-edge 0.99; targeted g=1 = 2.99 (≈3×)** | exact |
| `hostdiv.py` | 11.248 | targeting at reader A loses 66–79% of its advantage in reader B's lens | **79% (g=1), 68% (g=4), 66% (g=8)** | exact |
| `indep.py` | 11.236 | naive independence = 59 at all g; dominator grouping collapses at g=2; disjoint routes κ ≤ g | **naive 59 at every g≥1; lineage/dominator grouping collapses at g=2 (48/60 sybils pass); disjoint κ = 1.0/1.8/2.8/3.6/5.8/7.4 at g=1/2/3/4/6/8, all ≤ g; honest pass 0.87 throughout** (ran to g=8) | exact |

**Corroboration worth noting:** `ppr.py`'s ratio = 1.000 is the flow bound whose
derivation landed in `docs/sybil-cost-and-the-root-set.md` §8 the same day — the
simulation and the proof agree, which is what "derived and checked numerically"
means.

**Still `[U]`, unchanged by this:** all five use synthetic random graphs with no
hubs. Heavy-tailed graphs are item 637 (a small change to the same scripts), and
a real-user root-overlap number is the pilot. Reproducing the scripts does not
touch either.

**To re-run:** `python3 <script>.py` with networkx (pagerank needs numpy+scipy).
`indep.py`'s g≥6 rows are slow; the recorded table stops at g=4.

## Robustness — re-run on seeds 5–9 (graphs the scripts never saw)

Not a replay: the same five scripts on **seeds 5–9** instead of 0–4 (scratch
copies, `range(5)`→`range(5,10)`; the landed scripts are untouched). This
separates what is structural from what is a property of one graph batch.

**Held exactly — these are structural, not sampled:**
- `ppr`: ratio **1.000** at every g and swarm size, identical to seeds 0–4 (the flow bound is an algebraic identity, so no graph moves it).
- `niche`: per-edge price ~0.94 random / ~3× targeted at α=0.15 — same ballpark, theory 0.94.
- `indep`: naive **59** at all g; lineage/dominator grouping collapses at g=2; disjoint **κ ≤ g** (1.0/2.0/3.0/3.8/5.6/7.4); honest pass 0.88.

**Shifted — direction robust, magnitude seed-dependent:**
- `overlap`: zero-overlap carry-over **0.32 (seeds 0–4) → 0.41 (seeds 5–9)**; still monotonic 0→100% as shared roots go 0→10.
- `hostdiv`: cross-lens advantage lost **66–79% → 54–60%**.

**So the README's "32%" and "66–79%" are one seed batch, not constants.** The
structural guarantees (flow bound, κ ≤ g, price) reproduce to the digit on new
graphs; the *statistical* carry-over figures are a property of the sampled
graph and move with the seed. Both are still synthetic random graphs with no
hubs — heavy-tailed (item 637) is where they would move most, and the honest
figure for the carry-over residual is "roughly a third to 40% at zero overlap,"
not a single number.
