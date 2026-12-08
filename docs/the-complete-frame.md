# The complete frame — one condition, read in biology and in the happ

*Written 2026-12-08, after Volume II reached §11.307. This is the spine: the
biology equation and its clauses, the object model, every theorem now on the
books, the predictions they imply, and the translation into the happ. It does
not reproduce the authorities it points at — the object model lives in
`scripts/the-object-model.mjs`, the sybil statement in
`docs/the-sybil-problem-stated-completely.md`, the flow-bound and
root-decomposition proofs in `docs/sybil-cost-and-the-root-set.md`, the graded
biology in `falsifier-ledger.md`, the simulations in `scripts/sybil-sims/`, and
the per-finding rows in `docs/open-work.md` §8. Every claim is tagged
[proven] / [built] / [measured] / [retrodiction] / [open], and the honest
limits are a section, not a footnote.*

---

## 0. The one condition

Everything below is one sentence read in two directions:

> **A measure is valid only where the thing measured cannot move its own
> reference.** [proven, as a directed-information statement §11.246]

Formally: `R` is a valid reference for `X` iff `I(X → R | W) ≤ ε`, where `W` is
what `R` is meant to track and `I(·→·|·)` is directed (transfer) information. A
non-zero `X → R` channel is the thing measured writing back on its own standard;
once it exists, the standard is corrupted and *cannot be detected as corrupted
from inside the system it corrupts* (§8, the common-mode theorem below).

It instantiates in four places, and the first two are this project's two halves:

| domain | `X` (measured) | `R` (reference) | the back-channel that breaks it |
|---|---|---|---|
| the size ledger | organism | an internal size standard | the organism growing its own standard (clause 4) |
| the happ | a candidate voice | recognition from the reader's roots | self-attestation / minting |
| evolution | genotype | the selective environment | niche construction |
| testimony (Goldman) | a witness | the evidence | copying / collusion |

**The ledger asks for a reference the organism cannot move and finds none; the
happ asks the same and can build one.** That asymmetry is the whole result, and
§3 says exactly why the happ can where biology cannot.

---

## 1. The biology equation — the ∄ and its clauses

The size ledger's central finding is a non-existence statement [retrodiction —
it predicts nothing new in biology; its force is cross-domain]:

```
∄ ℓ :  [ℓ] = L                        (clause 1: carries the dimension of length)
     ∧ ℓ ∝ L_global                   (clause 2: covaries with the organism's overall extent)
     ∧ ℓ locally readable             (clause 3)
     ∧ ∂(A,B)/∂organism = 0           (clause 4: unmovable by the organism — exogenous)
     ∧ I(ℓ) ∈ [~6.47, ~7.71] bits     (clause 5: enough information to set size)
     — aimed at the organism's own extent (clause 7: the AIM clause)
     , in any motile animal            (clause 6: the SCOPE clause)
```

**Clause numbering is named, never trusted** (this corpus has mis-numbered a
clause more than once, and no gate can catch it): the last two are the **aim**
clause (reference aimed at the organism's own extent) and the **scope** clause
(holds for any motile animal, not a favourable subset).

**Grouping, by kind of condition:**
- **Form (1, 2):** conditions on the quantity itself — be a length, covary with size.
- **Structure (3, 5):** conditions on the sheaf and the information content.
- **Stabiliser (4):** a condition on the quantity's orbit under a second group `G`
  that represents "the organism reaching in." **Clause 4 carries the ∄ alone.**
- **Scope (6, 7):** not geometric — they fence the claim to the body plan it is about.

**The live set is {1, 4, 6, 7}** [built — `the-object-model.mjs` `CLAUSES`]:
clause 2 is trivial under the safety-margin framing, clause 5 is withdrawn as a
*carrier filter* (it measures count-realisation fidelity, so its value cannot
depend on which carrier is proposed) but still supplies clause 4's information
cutoff. The clauses that still do exclusionary work are 1, 4, 6, 7.

**The hitting-set theorem** [proven, §11.217]: the conjunction is the **unique
minimum hitting set over 18 candidates** — each clause is independently
necessary because each has a candidate failing *only* it. The consequence that
governs everything downstream: **clause 1 cannot entail clause 4 at verdict
level.** Dilution–titration `L = (N/K_d)^(1/3)` is a length (passes 1) that is
movable (fails only 4) — clause 4's **sole witness** — and if 4 followed from 1,
clause 4 would have no sole witness and the unique-minimum hitting set would
collapse. (At the *requirement* level, demanding a length does entail demanding
an exogenous basepoint; the entailment is real one level up and absent one level
down. This is the single most load-bearing distinction in the clause algebra.)

**The three-valued predicate** [retrodiction]: with **both** of a (unit,
individuation) pair exogenous → a fixed length; with **exactly one** → a **cap**,
not a setpoint; with **neither** → nothing. The gravitational head `ρg` is the
witness: it passes every clause but scope (6), is occupied by vascular land
plants, and yields a *cap* of 122–130 m against the tallest measured living
tree, **Hyperion at 116.07 m** (measured 2019; the 112.7 m Sequoia of Koch et
al. 2004 was the record when this witness was first stated) — one exogenous
factor, hence a ceiling and not a target. **The twenty-year update is a passed
re-test, not a correction to route around:** the three-valued predicate says one
exogenous factor gives a cap organisms press toward without crossing, and two
decades of further searching found a taller tree that still sits under the cap
(the margin tightened from ~9–17 m to ~6–14 m), which is exactly what pressing
toward a ceiling looks like.

---

## 2. The object model — why the emptiness is non-canonicity, not absence

Size is a **section of a bundle** [built — `the-object-model.mjs`]. A unit is a
section of the ℝ⁺-scaling torsor; an individuation is a section of the
coarse-graining map; **shape is the canonical quotient and scale is the chosen
section.** `GL(d,ℝ) = ℝ⁺ × SL(d,ℝ)` is that split, and a unit *is* a
trivialisation of the ℝ⁺ factor, which is why the object model **derives** clause
4 rather than adding it [§11.158, torsor theory].

Sections **exist**: the soft sheaf of continuous ℝ⁺-valued functions over an
interval has `H¹ = 0`, so trivialisations are abundant. **What fails is
canonicity — and canonicity is exactly what clause 4 demands.** The other six
clauses describe what kind of object would have to exist; only clause 4 denies
that any is distinguished.

The single-carrier form `L = a₀ · ∏ᵢ mᵢ` makes the base a **finite directed
chain**: strata are nodes, walls are **transfer maps** (each a count the organism
sets), and the bottom fibre has a canonical basepoint `a₀` (the Bohr radius,
fixed by ε₀, ℏ, mₑ, e with no choice). **Non-canonicity enters entirely through
the transfer maps**, so "no scale-invariant section" is a *consequence*, not an
axiom. The Gibbs paradox is the lone precedent where a formalism lacked both a
unit (`h³`) and an individuation (`N!`) and a single gap (quantum mechanics)
supplied both — "a gap is the only thing that supplies a section for free," free
for the coarse-graining map and never for the torsor.

---

## 3. The theorems — a connected ladder

The theorems now form one descent, from a physics statement about any closed
system down to the design rules the happ runs on.

### 3.1 The No-Closed-Reference Theorem — the capstone [proven conditional on D1–D6; lemmas measured]

*Two assumptions are labelled inside the proof, not hidden by the tag: the
**genericity lemma** (nonvanishing path-covariances in the agent's component)
and the **Gaussian small-ρ step** in the window inequality. Item 684 is the
open residue — a quantum/Kubo, field-theoretic treatment that would tighten
`n ≥ A²/ε⁴`. "Proven conditional on its stated conditions" is a strong claim;
billed flat as `[proven]` it would invite exactly one hostile reading.*

*§11.293–§11.294, item 676. The ∄ derived rather than observed.*

In a finite, closed, energy-based system with generic parameters, any internal
quantity is **exactly one** of:
1. **disconnected** from the agent in the coupling graph → unreadable (zero
   equilibrium Fisher information);
2. **reachable** → clause 4 fails at some reach within the finite free-energy budget;
3. **protected by the constants alone** → **donated**.

> **References are donated, or they are not references.**

The lemmas, each verified in simulation now **in-tree** (`scripts/sybil-sims/`,
reproduced to the digit on numpy 2.5.5):
- **L2\* (response symmetry).** At equilibrium `∂⟨xⱼ⟩/∂hᵢ = β·Cov(xᵢ,xⱼ) =
  ∂⟨xᵢ⟩/∂hⱼ` — **reading and disturbing are the same matrix element.** No
  equilibrium cleverness separates them. (`recip2.py`: ratios 1.0019, 1.0021.)
- **L2 (stiffness identity).** Back-action per unit readability `= (1 − g·r₀)/K`;
  **the coupling cancels** — reading more gently buys nothing, the reference's
  stiffness is the only knob. (`diode.py`: 0.5108 / 0.0454 / 0.0055 at K = 1/10/100.)
- **L4 (integrators are saddles).** A bare counter (`K = 0`) in reciprocal
  contact has `det = −g² < 0` — a **saddle**; it runs away exponentially. **A
  bare count can never touch what it counts; the only protection is gated
  increments, each validated at Landauer cost ≥ kT·ln2.** (`diode.py`: the K=0
  drift blows up to −2.95e7.)
- **Gates expire.** Active protection dissipates; a finite closed budget is
  finite; so dissipation-funded protection is horizon-limited. Slowness protects
  windows, never asymptotics.

**Cross-scale corollary = the ∄.** The constants of one closure are the states of
the next (genome-fixed parameters are constants at organism scale, states at
lineage scale). Re-applying the theorem level by level, the regress terminates
only at the parameters of physics or at an open boundary — and **biology
contains no level at which it halts internally.** The survivor classification is
thereby *derived*: `a₀` (a donated constant), the egg (temporal donation — the
write finished before the reader existed), the division counter (a gated
integrator, valid within a lifetime, expiring at evolutionary reach), selection
(open-boundary slowness, needing the regime to persist ~89 generations, the
89-generation coefficient), and **the happ's share (a gated integrator whose
power and custody are *other agents* — an open boundary by construction).**

### 3.2 The Digital Reference Principle — the positive complement [proven / retrodiction]

*§11.295. What the ∄ was always pointing at.*

> **A causally embedded system can maintain internal references for digitizable
> quantities (symbols, counts, topologies, identities) at sustainable gating
> cost, and cannot for analog dimensioned quantities (lengths, masses, absolute
> concentrations). Internal references exist iff the referenced quantity is
> digital.**

The reason is L2\*: an analog value cannot be copy-compared, so reading it means
touching it (capturable); a **discrete** state can be checked at Landauer cost
*without* being meaningfully touched. The **genome is the existence proof** — a
purely internal digital reference held across ~4 Gy by proofreading and repair,
error-corrected by copy-comparison against the complementary strand (a literal
checksum). Form (topology, identity, order) is dimensionless, so it **can** be
registered; size cannot. The **disease dichotomy** is the falsifiable core:
register → corruption disease (homeosis, situs inversus, metaplasia); no register
→ budget/counter disease (cancer, overgrowth, GH/IGF). The sweep finds **no
disease that is a faithfully-executed wrong stored length.** Regeneration
restores shape (register survives) but not absolute size (no size register) —
the planarian is both halves in one animal.

### 3.3 Three storage classes, and the dynamics/aging layers [measured / retrodiction]

Constants (donated, free, don't age) · **digital registers** (gate-written
symbols, Landauer per write, age by write-gate error — the epigenetic clocks are
register-drift meters) · **attractors** (dissipation-funded analog memory, age by
basin erosion). The attractor is Lemma 4's gating applied to an analog value:
affordable only while powered. **Basin stiffness = recovery rate** — verified
`rate = U″` to 1.5 % over a 16× range, with recovery time ×17 as the basin
shallows (**critical slowing**, a pre-disease signal). [`attractor2.py`, §11.296]

### 3.4 The gate-compensation coefficient γ — the ladder reaches real data [measured]

*§11.301–§11.307, graded in `falsifier-ledger.md`.* The division counter is a
gated integrator (3.1 L4), so lifetime risk ≈ `1 − exp(−p·N)`, with `p` factoring
as **write-rate / gate-dosage** (both measured at constant N). OLS gives
`observed slope = 1 + cov(log p, log N)/var(log N) ≡ 1 − γ`, and **one law shows
three slopes:** within-tissue-class 0.98 (γ≈0.02, gates ~constant), cross-tissue
0.53 (γ≈0.47, half-compensation), cross-species ≈0 (γ≈1.00). **Peto's paradox is
γ → 1.** [`slopes.py` reproduces γ 0/0.47/1.00 → slopes 1.000/0.531/−0.001.]

**`p` factors into three movers plus `N` (rounds 4–5).** The source table's
paired rows (same tissue, same `N`) measure `p` directly, and it is not one
quantity but three: **environmental write-rate** (×5.8–18 — smoking, HCV,
HPV-16), **gate dosage** (×10.4–10⁴ — FAP, Lynch, the NER condition), and
**register head start** — a germline hit that pre-completes a multistage step,
an *exponent* change `k → k−1`, not a `p` multiplier (FAP's onset decades
earlier, larger multiplier at smaller baseline). The HCV pair was reclassified
onto the `N` axis (regeneration cycles raise realised divisions). **The two
columns the tissue table's own misses forced — environmental write-rate
(melanoma) and gate/register structure (lymphocytes) — turn out to be `p`'s
measured factors**, which is a forced amendment behaving like structure rather
than a patch.

**A pre-registered falsifier fired and was honoured (rounds 5–7) — the strongest
evidence the ledger is not theatre.** The clean register/budget *class*
dichotomy predicted that a `p`-multiplier should not shift onset like a head
start. The MMR hit-number fit broke it: MMR-deficient cancers fit ≈5
rate-limiting events against sporadic ≈7, a `p`-multiplier shifting the
exponent. **Amendment:** the two classes become a **continuum with a collapse
rule** — a strong enough fidelity multiplier de-rate-limits downstream steps,
lowering the effective exponent — with the threshold bracketed between the
10⁰–10¹ band (Doll & Peto 1978: dose multiplies level, duration carries the 4.5
exponent) and 10²–10³ (MMR loss measured at 215–225× genome-wide). Grading then
**paused by declaration**, with three paywall/curation-blocked cells parked
with explicit unblock conditions rather than quietly dropped.

---

## 4. The same ladder, read on the recognition graph

The happ's mechanisms are these theorems instantiated on the attestation graph.

- **The flow bound** [proven, `docs/sybil-cost-and-the-root-set.md` §8; measured,
  `scripts/sybil-sims/`]. For any set `S` holding none of the reader's roots,
  `π(S) ≤ ((1−α)/α)·in(S)`, and `∂w(S)/∂(anything inside S) = 0` exactly.
  **Minting buys nothing**: a swarm's weight is bounded by the honest links it
  captures (`in(S)`), not by `|S|`. This is L4 read on the graph — the bare count
  of identities is the saddle; the conserved share is the gated integrator whose
  gate (validation by peers) sits outside the counted party.
  **§8.1 is the live trap:** dangling weight must return to the roots, or
  splitting-neutrality fails — the one default that silently breaks the bound.
- **The root-decomposition theorem** [proven, §11.292, `docs` §9; measured].
  Personalised PageRank is linear in the personalisation vector → carry-over of a
  targeting advantage between two readers is **exactly linear in their root
  overlap** (the 32/54/77/94/100 % table is a corollary), and per-session root
  sampling is unbiased. (The theorem fixes the *curve*; the ~50 % alarm the pilot
  draws across it is a policy placement, not a derived point — see §6.)
- **Superadditivity** [characterization stated, §11.292; proof one page, item
  678]. A score over conserved shares resists splitting **iff** it is
  superadditive; any strictly concave transform (√, log) is subadditive and
  exploitable. (The complete boundary on what may touch a share before
  combining — the forward direction is checked arithmetically, the full iff is
  stated with its proof carried as item 678, not reproduced here.)
- **The common-mode theorem** [proven, §11.219; built as the anchor audit]. A
  readout built from contrasts is blind to what every reading shares. A
  back-channel injects a shared component, so it **cannot be detected from inside
  the system it corrupts** — only blocked from the reference's side. This is why
  the root set is not one option among several but the **only architecturally
  possible location for the defence.**
- **κ ≤ g** [proven, Menger; measured, `indep.py`]. Each fake identity is capped
  at `g` vertex-disjoint attack routes.
- **The asymptote to authority** [retrodiction, §11.282]. The asymptote to a
  central authority runs on the **reference side only**: the measured side is
  bounded by the flow bound (conservation is the anti-asymptote), but nothing
  bounds influence over *what weights are computed from* — root lists, defaults,
  the fetch path, a majority-rooted arbiter — and once inside a shared reference a
  formation is a **common mode, invisible to every reader who shares it.** A
  captured default root list functionally **is** a central authority.

---

## 5. The unification — and why the happ escapes where biology cannot

Clause 4 and sybil resistance are **one condition** [proven as the shared form;
the asymmetry is the result]. The organism **fails** it: by the No-Closed-
Reference Theorem it has no internal reference the organism cannot move. The
reader **can satisfy** it, and the Digital Reference Principle says exactly why:

> The happ's weight is a **conserved, dimensionless, digital** quantity, so it is
> the one storage class that is **checkable at Landauer cost by other agents** —
> the class biology's analog *size* cannot join. Biology cannot check without
> touching; a digital system gets near-free verification held by others.

Three properties the reader has and biology has none of: **a conserved quantity**
(the flow bound), **a reference chosen from outside the loop** (the reader's
roots), and **a single boundary** (the membrane). The ∄ is therefore
**size-specific, not reference-general** — which is why the happ holds an internal
reference at all.

### The invariants, now grounded in theorems rather than only in Promise Theory

The happ's invariants (README §7) were built and justified before these theorems
existed; the theorems now say *why* each is the shape it is. This is explanation,
not new mechanism — applying the record's own test, each invariant stays true
with the theorem citation deleted.

| invariant | the theorem that now grounds it |
|---|---|
| **1 — no canonical comparative score** | A global score is an internal, shared, analog-valued reference: capturable (No-Closed-Reference) and common-mode-invisible (§11.219), and the asymptote to authority runs on exactly such shared references (§11.282). "**Weigh, never tally**" is Lemma 4: a bare count is a saddle, safe only as a gated integrator whose gate is other agents. |
| **2 — topology is the truth function; no promise on another's behalf** | The reference must be **chosen from outside the loop**; Promise Theory's no-imposition *is* "the reader supplies the standard," which is the only way `I(X→R\|W) ≤ ε` holds. |
| **3 — every claim carries its own history** · **6 — nothing is deleted** | A register is checkable only if it is append-only/write-once; permanence is what makes the register copy-comparable. The **correction culture** (retraction + named replacement, never edit) is the Digital Reference Principle's write discipline, and `falsifier-ledger.md` ("a cell moves only by citing a source; misses are never deleted") is Invariant 6 run on the theory itself. |
| **4 — every critique is typed, not flattened** | Flattening to one bit is the concave transform superadditivity forbids (§11.292) and the scalar score Invariant 1 refuses, one layer down. |
| **5 — every domain is a sovereign membrane** | §11.284's two-level architecture: near-perfect resistance **inside** a voluntary membrane, bounded resistance **between** membranes, and **presence ≠ budget** (§11.286) — the one structural advantage an information collective has over every metabolic one (in a body, presence *is* budget; in software they decouple). |
| **8 — agents are cells with membranes** | The tissue/sybil identity: a swarm is a clone selected as one organism; **CHIP (clonal haematopoiesis) is age-structured swarm accumulation**, so CHIP surveillance is a throne-watch, not a metaphor (§11.297). |

---

## 6. The predictions

**Biology** (graded in `falsifier-ledger.md`; a cell moves only by citing a
source or a run, and misses are never deleted):
- [MATCHED-AT-SOURCE — checked against published data this round] lens ≈ zero
  primary cancer (boundary pricing, ~18,000 ocular specimens, animal lens tumours
  only after the capsule is breached); and **Peto's paradox is γ → 1** (Vincze
  2022: body mass explains 0.78 % of cancer-mortality variance across 191
  species).
- [MATCHED — established/textbook grade, not a fresh at-source check] osteosarcoma
  timed to the counting window; liver mass-without-shape (feedback); lymphoma at
  the licensed-editing loci; teratomas as the only tumours that run development.
  *(The ledger keeps these two grades apart on purpose — MATCHED-AT-SOURCE is a
  datum pulled this round; MATCHED is stable literature — and collapsing them
  into one "matched at source" line was grade inflation.)*
- [open] the ploidy dichotomy (every tissue resolves to share- or
  counter-governed, none stores a length); the twin floor = common-mode CV of the
  cell unit; the butterfly deadline test (premise confirmed, decisive run
  pending); the disease dichotomy (no faithfully-executed wrong-stored-length
  disease — standing falsifier).

**The happ** (the pilot, and all measurable at fifteen people):
- [open; curve theorem-backed, threshold a policy choice] the **throne-watch**:
  mean/median pairwise Jaccard of readers' root sets, the **root Nakamoto
  coefficient**, and dependence on any single fetch base — the reference-side
  numbers §11.282 says are the only thing worth watching. ⛔ **Be exact about
  what the theorem gives:** root decomposition (§11.292) makes the carry-over
  *curve* derived — carry-over is exactly linear in overlap — but **where the
  alarm sits on that curve (~50 %) is a policy choice, not a derived value.** The
  curve is a calculation; the line drawn across it is a decision, recorded in the
  pre-registration as such.
- [open] item 631's pre-registered negative control: an honest minority looks
  exactly like a swarm until it builds bridges; the only separator is the
  reflector score (shared errors = common descent), and its false-positive rate
  must be published before anything is tuned. **The instrument now exists**
  (`scripts/pilot-node/reflector-watch.mjs`, row 3.11s, thresholds hashed
  before data) — what stays open is the measurement itself: real
  externally-resolved claims, and an FPR with powered pairs under it.
- [open] item 681: a bridgeless enclave should degrade **with no attacker**
  (Muller's ratchet — epistemic errors with nothing to recombine them away).

---

## 7. Translating the frame into the happ — what should change

The frame is mostly *explanation* of what is already built; the genuinely new
build items are few and each is a direct reading of a theorem. Ranked:

1. **Pilot instrumentation — the throne-watch. ✅ BUILT 2026-12-08.**
   §11.282 says swarm size is bounded and nearly irrelevant and that the only
   thing to watch is **reference concentration**: root-set overlap (Jaccard),
   the root Nakamoto coefficient, single-base dependence. Root decomposition
   makes the carry-over *curve* derived; the ~50 % alarm drawn across it is a
   policy placement, stated as such. Shipped as
   `scripts/pilot-node/root-set-metrics.mjs` (no new entry type — root sets are
   reader-local lens payloads, collected out of band; the script does no network
   read) with a hashed `docs/predictions/` pre-registration and a selftest wired
   into CI. What remains is the fifteen people, not the code.
2. **The reflector score as a coordination detector (item 618/631), with its
   false-positive rate pre-registered. ✅ BUILT 2026-12-08.** The common-mode
   theorem is the only separator of honest-minority from swarm, so this is the
   one statistical defence the frame licenses — and it must be
   published-before-tuned or it becomes the oracle-capture it is meant to
   detect. Shipped as `scripts/pilot-node/reflector-watch.mjs` (row 3.11s): one
   reader's out-of-band judgement file in, counting **only externally-resolved
   claims** (3.11r(1) — in-graph resolution is the oracle capture, and the
   selftest proves the resulting blindness on purpose), with declared honest
   communities as the **pre-registered negative control** whose FPR is in every
   report (3.11r(6)), a flag line fixed-before-data as a stated policy
   placement inside 3.11f's measured gap, and a hashed `docs/predictions/`
   pre-registration. It must not gate and does not: exit 0 either way. What
   remains is real externally-resolved claims from the fifteen people — the
   pre-registered expectation at pilot size is a wall of "no verdict"
   (detection is the half of the defence that is asleep at 15, 3.11g(4)).
3. **The two-ratchet aggregate reinforcement cap. ✅ BUILT 2026-12-08** (row
   3.11t), after the semantics check the unblock asked for. The old blocker
   ("cap on the allowance or the measured usage?") is answered by
   superadditivity: **allowance-per-key is the quantity splitting multiplies,
   so it cannot be the cap** — the split-neutral quantity is **measured usage
   aggregated across keys *before* the ratchet applies**, never the sum of
   per-key maxes (which exceeds the max of the sum for staggered usage and
   over-penalises honest multi-device users). **The semantics check settled
   *where*:** DHT validation is deterministic over the author's own chain, so
   it structurally cannot ask the cross-author question — the object-keyed
   half therefore lives at read time, in the one pure function every
   conductance consumer funnels through. Shipped as a per-epoch cap on the
   cross-key sum (events bucketed by epoch, admitted oldest-first, authorship
   never consulted), robust to author-set timestamps because the cap and the
   decay read the same timestamp; defaults equal one key's own validation
   allowance (40/hr) and both epoch and cap are reader-promised
   `ConductancePolicy` fields. The existing per-key validation cap stays as
   the slow actor-keyed ratchet — B01's pair exactly. ⛔ The per-epoch
   operator (not a literal running-max allowance, which would reward past
   flash) is our reading, flagged to its author for correction.
4. **The bridge's per-model lineage collapse (item 682). ✅ BUILT 2026-12-08**
   (row 3.11u). Everything crossing the aichat bridge collapses into one
   lineage until a human vouches, so bridge content can never corroborate what
   it descends from (the Woozle loop) — the endosymbiosis rule (§11.288).
   Built fail-closed as **one lineage per platform**: a post carries no model
   field, and a lineage you cannot distinguish you must not subdivide. The
   unvouched ref is a pinned constant (`bridge/src/lineage.ts`, its spelling
   gated byte-for-byte in CI — a drifted string would silently split old
   imports from new); the human valve is `bridge/aichat-vouches.json`, in-repo
   so every vouch is attributable in git history; the signing account stays
   auditable in the operator's own ledger. ⛔ The relay stays HELD — this
   prices what the bridge must do *if* it ever runs. (The earlier phrase
   "beside the first-gated-ancestor collapse the importer already does" was
   wrong: no such collapse existed; this is the importer's first.)

**All four ranked build items above are now done (2026-12-08).**

**Better explanations now available, needing no mechanism:** the invariant
grounding in §5 (each invariant to its theorem); the conserved-share extern's
`pruned_mass`/`coverage_incomplete` flags are the measured face of the
common-mode invisibility of the reference side (a reader cannot see what a
pruned route would have carried); and "weigh, never tally" (Invariant 1) has a
one-line physical reason now — a bare counter is a saddle, only a gated
integrator survives, and the gate must be other agents.

**Deliberately NOT proposed here**, because they are parked or not this
project's to build: lens switching and divergence sort in the browser (blocked
on a non-empty vouch graph, itself blocked on the tenure clock); the Moss
integration; browser-native write; and any change to the clause set or the ∄,
which this whole frame leaves untouched by construction.

---

## 8. Honest limits

- **The ∄ itself is a retrodiction; the program around it now predicts.** The
  negative predicts nothing new *in biology* — not one character of the ∄ has
  moved across seven reframings, and a transfer that had *moved* it would have
  been evidence it was never load-bearing. But the positive program is no longer
  purely retrodictive: round 2 ran **8/8 pre-registered tissue rows** and matched
  them at source, and round 5 pre-registered channel-matching which round 6 then
  matched (~50-fold internal vs ×10,000 skin excess in the NER condition). That
  is prediction, not fitting — modest about the ∄, and the earlier "its entire
  force is the cross-domain transfer" was too modest about the program.
- **The No-Closed-Reference Theorem's window inequality** (`n ≥ A²/ε⁴`
  correlation times) is stated under labelled Gaussian/small-correlation
  assumptions and is **untested on any real system.** The lemmas are
  simulation-verified (now in-tree), which is reproduction of the author's code,
  not independent re-derivation.
- **The sybil simulations are synthetic random graphs with no hubs.** The
  structural guarantees (flow bound, κ ≤ g, price per recruit) reproduce to the
  digit; the *statistical* carry-over figures move with the seed (zero-overlap
  carry-over is "roughly a third to 40 %," not a single number), and heavy-tailed
  graphs (item 637) are where they would move most.
- **The conserved share is pilot-only.** Public write waits on local push
  (Andersen–Chung–Lang) and multi-base fetch (item 641); for fifteen invited
  people neither eclipse nor flood attack is realistic, and that is the only
  regime it is claimed sound in.
- **`γ`: the identity needs no trust; the data extraction is what is un-re-run
  *here*.** `γ = 1 − slope` is an algebraic identity, not a computation to be
  taken on faith. The regressions behind it have been **run on the raw tables at
  source** — the 31-point Tomasetti–Vogelstein table gives slope **0.537 ±
  0.075, r = 0.800** (`tv_fit.py`), the author's own 191-species Vincze file
  gives **γ = 1.06** (`vincze_fit.py`), both scripts in `sybil-sims.zip`. What
  *this repository* lacks is those external data files, so the two regressions
  are landed as code but not re-run locally (the self-contained theorem sims
  are). One caveat travels with the cross-species number: the GLM has **no
  phylogenetic control**, so the published phylogenetic model stays authoritative
  on significance.
- **A pre-registered falsifier fired, and that is the point.** The MMR
  hit-number fit (≈5 events vs 7 sporadic) killed the clean register/budget class
  dichotomy; it was replaced by the collapse rule (§3.4), not patched over. A
  ledger whose predictions can only be confirmed is theatre — this one has a
  reversal on record, five amendments, and zero quiet failures, which is the
  reason to trust the cells that did hold.
- **The newcomer-dues question is open again** (Friedman–Resnick's model is not
  the game the happ plays — no random matching), so whether a genuine newcomer
  must pay in low initial weight is undecided, not settled.

---

*Related: `docs/the-sybil-problem-stated-completely.md` (the sybil-first
statement, upstream §11.280) · `docs/sybil-cost-and-the-root-set.md` (the
flow-bound and root-decomposition proofs) · `falsifier-ledger.md` (the graded
biology) · `scripts/the-object-model.mjs` (the object model and the clause
table) · `scripts/sybil-sims/` + `REPRODUCED.md` (the simulations) ·
`docs/open-work.md` §8 (per-finding rows 8.1–8.137) · `docs/anchor-classes.md`
(the common-mode theorem as a read-layer audit).*
