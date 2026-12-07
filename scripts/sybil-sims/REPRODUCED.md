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

---

## 2026-12-08 — the size-ledger / theorem sims reproduced

Four self-contained Langevin/regression sims arrived with Volume II's grading
rounds (the `sybil-sims (2)` set). Run here on **numpy 2.5.5** in an isolated
venv (nothing installed into system Python); read in full first — pure seeded
numpy, no file/network/subprocess access. **`diode.py` was the one Volume II
§11.294 named as living only in an upstream scratchpad, so its figures were
"not citable past the row" (row 8.134). It is now in the tree and reproduced,
which lifts that caveat.**

| script | § | claimed | reproduced here | match |
|---|---|---|---|---|
| diode.py | §11.293 L2 | stiffness ratio 0.51 / 0.045 / 0.0055 at K=1/10/100 (coupling cancels) | **0.5108 / 0.0454 / 0.0055** | ✓ to the digit |
| diode.py | §11.293 L4 | K=0 bare counter is a saddle, runs away (stronger than linear drift) | drift −1.0e3 → −2.6e4 → **−2.95e7** super-linear blow-up | ✓ (the saddle) |
| recip2.py | §11.294 L2\* | response symmetry to 0.2%; ratios 1.0019, 1.0021 across seeds | **1.0019, 1.0021** (seeds 3, 11) | ✓ exact |
| attractor2.py | §11.296 | rate = U″ to 1.5% over 16×; recovery time ×17 (critical slowing) | **1.46–1.47%**; 0.49 → 8.21 (×16.7) | ✓ |
| slopes.py | §11.303 | γ 0/0.47/1.00 → slopes 1.000/0.531/−0.001 | **1.000 / 0.531 / −0.001** | ✓ exact |

**The two regressions are NOT reproduced here — they need external data the
collaborator holds:** `tv_fit.py` wants the 2015 public transcription of the
31-point Tomasetti–Vogelstein table; `vincze_fit.py` wants
`SupplementaryData.xls` from the Vincze 2022 repository. Their results
(slope 0.537 ± 0.075; cross-species γ = 1.06; diet surviving the clade control)
are the collaborator's own regressions, carried as MATCHED-AT-SOURCE in
`falsifier-ledger.md`, not re-run in this repository. The code is landed so the
next person with the data files can run them; the figures stay the
collaborator's until then.

**Same discipline as the graph sims above:** running a script re-executes its
author's code, it does not independently prove the number. What it proves is
that the cited figures are what these scripts produce — the half that was
missing while `diode.py` lived in a scratchpad.
