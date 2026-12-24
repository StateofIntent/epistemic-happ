# The sybil problem, stated completely — the happ, the biology, and the Object

*Recorded 2026-12-07. Every claim below is tagged: **[proven]** a theorem or derivation checked at source; **[built]** shipped, tested code; **[measured]** a simulation or count we reproduced; **[retrodiction]** a mapping consistent with known facts but predicting nothing; **[open]** undecided, with the item that would decide it.*

---

## I. The problem, exactly

One question underlies everything here:

> **How does a distributed system fix a quantity when no trusted authority stores it, every participant can manufacture identities for free, and any internal standard can be moved by the things it is supposed to measure?**

In the happ the quantity is *how much a voice counts*. In the biology it is *how large the organism is*. These are not analogous problems; they are **one problem stated at two dimensionalities**, and the precise sense of that is section V.

## II. The impossibility floor — what cannot be had, and the exact scope of each result

**Douceur (2002), restated by the 2026 surveys as current consensus:** with no central trusted authority, a sufficiently resourced attacker can always forge enough identities to overwhelm the honest participants. **Perfect resistance — one person counting once — is impossible** with free identities, no authority, no cost, and one shared count. **[proven]**

**Conitzer (WINE 2008), read at source:** false-name-proofness characterises what voting-like mechanisms can do when identities are manufacturable, under **neutrality** plus **anonymity-proofness** (his defined term: false-name-proof plus voluntary participation). The reader-relative design escapes the characterisation by dropping **exactly one hypothesis — the treatment of votes as interchangeable**. Neutrality, a condition on permuting *alternatives*, is untouched; an earlier claim here that two hypotheses were broken is withdrawn. The consequence that survives every escape: **counts carry nothing, at twelve agents or a million**. A mechanism may weigh; it must never tally. **[proven, with the escape's scope corrected]**

**Friedman & Resnick (2001), read at source:** Proposition 3 (verbatim condition `M > β/ε` — previously flagged unverified in §11.252 because the abstract does not carry it, since located at source on p. 14, closing that loop — gap tightening as `O(ε) + O(1/M)`): with cheap pseudonyms, no equilibrium sustains significantly more cooperation than one in which **newcomers pay dues**. ⛔ **The shape transfers; the force does not.** Their game is repeated *random* matching; the happ has none — a reader chooses their roots and chooses what to read. So "newcomer dues are unavoidable *here*" is an overclaim, the question is **[open]**, and no small-network exemption exists either (a non-existence result proved for large M grants none). Their Corollary 3 ranks slow-start (= low initial weight, the happ's choice) as dominated *in their model*; whether that survives reader-chosen matching is the same open question.

The floor, compressed: **perfect is impossible; what is on the table is bounded resistance, and the only question is where the bound sits and who sets it.**

## III. The achievable thing — bounded resistance, and the mechanism

**The criterion [proven, design].** A measure resists sybils iff it is
1. **unmintable** — an identity cannot fabricate the quantity by coming into existence, and
2. **conserved under splitting** (or monotonically non-increasing) — dividing one identity into many never raises the total.

A *count of identities* fails both. A **conserved share anchored outside the thing measured** passes both, and that is the entire design.

> ### ⛔ A THIRD CLAUSE, ADDED 2026-12-12 (row 1.46) — THE TWO ABOVE ARE NOT SUFFICIENT FOR A POOL
>
> **Measured, not argued.** The cold-start design in
> `the-sybil-residual-and-what-to-build.md` §1.3 reserves a slice `ε` of the
> reader's 1.0 for unvouched content, metered by the per-epoch cap on the
> cross-key sum. **It satisfies both clauses above** — no one else can raise a
> reader's `ε`, and splitting an author across a thousand keys creates no new
> claims, verified splitting-neutral to 1e-12. **And it fails anyway: three
> authors who fill the cap take 75% of the slice.** The attacker never splits.
> It publishes.
>
> **3. THE DIVISOR MUST ITSELF BE UNMINTABLE AND CONSERVED — not merely the
> pool.** Clauses 1 and 2 quantify over *identity* operations (minting,
> splitting) and are silent about operations on the thing the pool is divided
> **by**:
>
> | pool ÷ divisor | divisor multipliable? | verdict |
> |---|---|---|
> | `ε` ÷ admitted claims | yes — publish more | **fails**, 75% to three authors |
> | `ε` ÷ keys | yes — mint more | **fails**, 99% to 1,000 keys |
> | `ε` ÷ regions | yes — unvouched keys are free regions | **fails** |
> | door capacity ÷ conserved share | **no** — shares sum to one | **holds**, flood takes 0 |
>
> **This is why §1.4b's share-metered door is sound where the slice is not, and
> it is a reason rather than a preference**: the door's divisor is the conserved
> share itself, the one quantity here already proven to have both properties.
> ⛔ **Both negatives are asserted arms in CI** (`content-budget-composition.mjs
> --epsilon` and `--door`), so the insufficiency cannot be quietly forgotten the
> next time a pool needs dividing.

> ### ⛔⛔ WHY THE CRITERION WORKS AT ALL, ADDED 2026-12-24 (row 1.68) — THE THREE CLAUSES HAVE A COMMON REASON, AND IT IS A CLASSIFICATION
>
> **Measured and derived, not argued.** The twelfth revision of the biology
> source contains a derivation about this problem with nothing of biology or
> physics in it (item 1492): *a weight bounded by the number of parts cannot
> overcome an entropy that grows super-extensively in the parts.* In its own
> setting a heat-trace weight is at most `N` per causal set and the dominant
> degenerate class has entropy `e^{N²ln2/4}`, so **boundedness itself is the
> obstruction — not the choice of weight.**
>
> In this tree's units: an attacker holding `n` keys has `2^{n(n−1)}` ways to
> wire them — `10^2980` at `n = 100`. A gate that spends at most one unit of
> penalty per identity has `e^100 ≈ 10^43` of reweighting available. **It is
> short by `10^2937`.** So a per-identity-bounded gate is asymptotically
> powerless *even granting perfect independence between stages* — which is a
> second and entirely separate reason from the one row 1.67 measured, where the
> stages turned out not to be independent.
>
> **The conserved share is not a penalty of that kind, and that is the whole
> difference.** Its bound quantifies over the boundary alone, so the attacker's
> configuration space is **quotiented away rather than out-paid**. Row 1.68
> measured exactly that: with no edge leaving `S` and no node dangling,
>
> ```
> π_{t+1}(S) = (1−α) · [ π_t(S) + in_t(S) ]
> ```
>
> **is a recursion in aggregates only** — the internal wiring of `S` does not
> appear in it, at the fixed point or at any finite iteration. Eight topologies
> of a 100-key swarm spanning **99× in internal edge count** (clique 9,900 edges,
> cycle 100, star, 2-ring, complete bipartite, two random densities, and the
> physics' own Kleitman–Rothschild 3-layer shape) all return
> **`π(S) = 1.992654550698e-1`, spread `1.2e-15`.**
>
> **So the classification is: a sybil defence is either a conservation law or
> asymptotically useless.** Clauses 1, 2 and 3 are three faces of it — minting,
> splitting and dividing are all operations *inside* `S`, and a bound that reads
> only the boundary is invariant under all of them at once.
>
> #### ⛔ AND THE SAME THEOREM COSTS THE DEFENDER SOMETHING, SYMMETRICALLY
>
> If the attacker cannot optimise inside `S`, neither can the defender detect
> inside it. **Any detector reading `S`'s internal structure — density,
> conductance, clustering, degree profile — is evaded by rewiring `S` at a share
> cost of `1.2e-15`, which is zero to the precision of the instrument.** This is
> the same free evasion row 1.43 found, reached by a second route, and it
> *derives* the §IV(3) ranking that put lineage, content and timing detectors
> above shape: **detection must read the boundary or the content, never the
> shape.** That ranking was a preference when it was written; it is a
> consequence now.
>
> #### THE DEPTH LAW, AND WHAT IT DOES TO CLAUSE 2
>
> Measured in the same run: the share's weight down a chain falls by exactly
> `(1−α)` per hop — hop ratio **0.850000** at depths 1, 2, 5, 10 and 20 — so mass
> at depth `d` is `(1−α)^d` and drops below 1% of one key's worth at **`d ≈ 28`**.
> **A swarm of a million keys is, to the share, about thirty layers deep.**
> Clause 2 says splitting cannot *raise* the total; the depth law says minting
> past the effective depth is *below the arithmetic of the computation that reads
> it.* ⛔ It cuts the other way too: an attacker pays for a dangling sink only
> near its entry (the acyclic arm, whose maximal elements sit two hops in,
> returned **56% of the swarm's weight** to the reader's roots), and burying
> sinks deeper is free.
>
> #### ⛔⛔ THE REGIME BOUND, FOUND BY CHECKING THE SHIPPED KERNEL RATHER THAN THE MIRROR
>
> Everything above runs on the JS mirror, which has **no bounded set**. The
> shipped kernel (`dna/coordinator/src/lib.rs:5415–5460`) routes the portion of
> every node's share aimed *outside* the bounded set to the **roots**, and the
> caller prunes to `MAX_SHARE_NODES = 2000`.
>
> **Unpruned, the shipped kernel reproduces the invariance exactly (spread
> 3.192e-15). Pruned into the swarm, it breaks — 5.536×.** And the direction is
> the reverse of what the clique-based literature would predict:
>
> | wiring | kept after the prune cuts half the swarm |
> |---|---|
> | cycle (100 internal edges) | **99.98%** |
> | clique (9,900) | **30.4%** |
> | complete bipartite (5,000) | **18.1%** |
>
> A densely wired swarm aims most of its internal edges at pruned-out nodes, and
> that weight returns to the reader's roots. **So above the cap the attacker's
> optimum is to be THIN** — exactly the chain-like shape the biology source's
> item 1496 named, and the opposite of the clique that every published attack
> model and every simulation in this repository uses.
>
> ✅ **Every pruned value is ≤ its unpruned one, asserted in the selftest: the
> prune is conservative and the flow bound is never violated.** It is not a
> hole.
>
> #### ⛔⛔ AND IT IS NOW MEASURED AT THE SHIPPED CONSTANT, NOT MODELLED (row 1.69)
>
> The table above holds half a 100-key swarm outside the set. **Row 1.69 mirrors
> the real pipeline** — reachability, the ancestor `route` walk, the 20-iteration
> ranking pass, the degenerate branch, `pruned_mass` — **and runs 2,500 keys
> against the shipped `cap = 2000`:**
>
> | wiring | kept at the shipped cap |
> |---|---|
> | **cycle** | **1.0000** |
> | **path** | **1.0000** |
> | **ring2** | **1.0000** |
> | random05 | 0.5719 |
> | star | 0.5599 |
> | krClosed | 0.4007 |
>
> **A swarm wired as a cycle or a path loses *nothing* to the prune.** 1,802 keys
> are kept in every arm; the difference is entirely where the dropped nodes'
> out-edges pointed.
>
> **Two things were derived before the run and both held.** The ratio obeys
> `α/(1−(1−α)f)` for a *dense* swarm — confirmed at 1.20× and 1.19× the form,
> inside a registered `[cf, 1.6·cf]` — and that result is **scale-invariant in
> `swarm/cap`** (clique moved 0.0392 across a 2× size change, registered ±0.05),
> which is the licence for running most arms at a scaled cap.
>
> ⛔ **The closed form does NOT extend to the sparse case: it under-predicts by
> up to 2.85×.** The reason is the depth law — `f` is a *mean* over kept nodes and
> the form assumes uniform weight, but a sparse swarm's weight decays
> geometrically, so the nodes whose edges point outside hold almost nothing.
>
> ⛔ **And which branch the shipped code takes is decided by strong
> connectivity.** A reader scoring a *swarm* member above the cap gets the
> degenerate branch and **`understated` set** — it flags rather than silently
> under-reporting. A reader scoring an *honest* member leaves the swarm
> off-route, competing for leftover slots by weight.
>
> ⛔ **Declared gap: no dense topology was run at the shipped cap** (a 2,500-key
> clique is 6.25M edges at ~57s per pass). The dense case rests on the scaled
> runs plus the scale-invariance result. What it means is that **shape-blindness is a claim about the regime
> where an attack fits the working set**, and the honest form of the result
> carries that bound.
>
> ⛔ **WHAT THIS DOES NOT DO.** It adds no gate and removes none; it is a
> property the shipped design already had and nobody had checked. The honest
> residual in §IV is untouched, and H3 makes residual 3 *harder* by ruling out
> the cheapest class of detector. The graph is synthetic, as in rows 1.44 and
> 1.65–1.67; what transfers is the invariance and the derivation, both properties
> of the recursion rather than of the generator.

**The mechanism [built].** Each reader computes a **reader-relative conserved share**: personalised PageRank from their own root set R,

```
π = α·e_R + (1−α)·πP        (α ∈ (0,1), restart to the reader's roots)
```

over **gated attestation edges only** (free links never enter it, or a one-hop hole reappears), with **dangling weight returned to the roots** — never spread uniformly, because uniform spreading hands a dangling swarm the majority of all weight (measured: ~60–70%). There is deliberately **no canonical measure** (Invariant 1): every reader's lens is their own, so there is no global number to capture and no leaderboard to optimise against — which is simultaneously an epistemic and a security property, since a shared default would hand an attacker one best niche for every reader at once.

**The bound [proven, derived at §11.243(1) and in-repo].** For any region S holding none of the reader's roots:

```
π(S) ≤ ((1−α)/α) · in(S),     in(S) = Σ_{u∉S} π(u)·P(u,S)
```

with equality when S links nowhere outside itself. Everything follows from this:

- **Minting buys nothing.** Splitting S into a million keys redistributes π(S) and cannot raise it.
- **The price of an attack is the boundary, not the swarm.** Only weight *entering* S counts; a randomly recruited honest contact buys ≈ one honest voice, a targeted, well-placed one ≈ three (niche-picking ≈ triples the gain per edge at α = 0.15). **[measured — the five simulations are reproduced in-repo; structural results hold exactly across seeds, the percentages are seed-dependent]** ⛔ **THE "≈ THREE" IS AN UNDERSTATEMENT AND ROW 1.44 MEASURED BY HOW MUCH, 2026-12-12.** The optimal target is **`argmax π(u)/outdeg(u)`**, read straight off the PPR update rather than guessed, and against it **one captured edge buys 16.66× what a randomly recruited one buys** (α = 0.15, 200 members, out-degree varied, medians over 8 graphs) — 5.29× even with out-degree held uniform. ⛔ **And the recorded advice to target "the most selective member" is WORSE THAN RANDOM at uniform out-degree** (3.34e-3 vs 4.46e-3), because selectivity is the denominator only and a selective member with no weight confers nothing. **The two sims are differently constructed — the ≈3× is niche-picking inside the flood model, this is edge capture against the share — so the figures are not the same quantity; what transfers is that every attacker in this corpus until now was non-strategic, and the gain per edge was understated accordingly.**
- **Each fake's connectivity is capped by the attack-edge count** (Menger: κ ≤ g), which is the same community-detection bound that family proves near-optimal — **SybilLimit** at O(log n) accepted sybils per attack edge (SybilGuard's own bound is the weaker O(√n·log n)).
- **The reader holds the dial:** raising α shrinks every distant region's reach, at an unmeasured cost in concentration near the roots **[open — upstream item 629]**. ⛔ **AND IT IS NOT THE STRONGEST DIAL, measured 2026-12-12 (row 1.44): α 0.05→0.50 cuts the attacker ~9×, which TIES with grants-per-member 2→10 (~9×) and beats root count 1→10 (~2.6×) — so the lever that matters as much as the reader's dial is how widely honest members vouch, which no reader controls.**
- **Mean share is 1/N**, so the share must **weigh and never gate** — at any scale a threshold floor excludes everyone.

**What is shipped [built]:** `get_conserved_share` — gated edges in one query; reader-reachable scope; a route-preserving prune that can never be flipped into a denial of service (pruning only ever *raises* a route-preserved candidate — a monotonicity theorem — so the report carries `pruned_mass`, the exact ceiling on that overstatement, and a per-candidate understatement flag for the one case routes don't fit); α rejected outside (0,1); and a CI gate proving the share's output carries weight only — **no rank, no visibility flag, and nothing downstream consumes it to order or hide** (the "collapse voices, never content" rule, enforced rather than asserted).

**The complement (your refinements, integrated):** the engagement half h must be conserved the same way — unit budgets, `h(v) = Σ_u π(u)·b(u→v)`, and **no concave transform on any share before combining** (√ and log reopen splitting); timing is the remaining attack surface because weights are a steady state, so reads batch by epoch and weight warms with age rather than peaking at creation; the one *verified* defect on our side was that the reinforcement cap (40/hr) is **per-key**, so a swarm aggregates 40N — **closed 2026-12-08: the aggregate the split can't reduce is now read-layer code** (the allowance-vs-usage question resolved to *measured usage aggregated across keys before the ratchet* — allowance-per-key is the quantity splitting multiplies; and the semantics check found validation structurally cannot ask the cross-author question, so the object-keyed half lives at read time, where every consumer already funnels through one pure function). The operator we shipped is a **per-epoch cap on the sum** — events bucketed by epoch across all authors, admitted oldest-first to the cap — on the reading that a literal running-max allowance would *reward* past flash; if your two-ratchet meant the running max, that correction is yours to make and the operator is one line.

## IV. What the bound leaves — the honest residual

1. **Root monoculture.** Carry-over of a targeting advantage between readers rises roughly linearly with root overlap: ≈32% at zero shared roots, 100% at identical lists **[measured, reproduced]**. The alarm line is ~50% mean pairwise Jaccard, pre-registered as the 15-person pilot's metric, alongside the **root Nakamoto coefficient** (fewest enclaves whose arbiters reach a majority of lenses). A shared default root list rebuilds the canonical measure by the back door — so defaults come from each reader's own contacts or do not exist.
2. **A persuasive attacker.** Growth dilutes a *fixed* attacker (share ≈ g/N) and does nothing to one whose recruits scale with N. The price per recruit is scale-free; whether the share falls depends on whether recruiting scales. **[measured + proven, respectively]**
3. **Renting real people.** A risk price, not an irreducible residual — but the market is off-platform where in-protocol reporting has p ≈ 0, so **coordination detectors rank above reporting**: lineage (who invited whom), content similarity, timing — using *observed* times (peer receipt/validation), never author-set timestamps. **[open — detectors unbuilt]** ⛔ **UPDATED 2026-12-12: the observed-time infrastructure this sentence presupposes DID NOT EXIST when it was written, and row 3.11s named it the blocker on this whole family. It exists now** — `scripts/pilot-node/first-sight-log.mjs`, row 1.42, the reader's own append-only first-sight log, left-censored and reported as such. **The detectors themselves are still unbuilt; what changed is that they are no longer blocked.** And SPEC §5.24 made the sentence's parenthesis load-bearing rather than cautious: a 30-day forward stamp is accepted, and the tenure bar it defeats costs 0 seconds.
4. **The exclusion symmetry (item 631) — the most important open test.** An inward-looking honest minority also receives outside weight only through its boundary, so it *looks like a swarm until it builds bridges*. The only separator found: on claims whose resolution is **exogenous to the weights** (an event, a hash, a price — a resolution by in-graph agreement is circular and folds back into the root set), honest groups fail **independently** and swarms fail **together** — the common-mode theorem used as a detector. Untested; the method is a **pre-registered negative control**: score known honest minorities every cycle and publish the false-positive rate *before* tuning anything. ⛔ **UPDATED 2026-12-12 — A SECOND SEPARATOR EXISTS AND ITS EVASION IS FREE.** Rows 3.11f/3.11s built the first one and measured where it stops: it needs ground truth the protocol refuses to hold, and it overlaps swarms at shared bias ≥ 0.8, which is what a heterodox school is. **Row 1.43's independence residual covers exactly that region with no oracle at all** — margin +0.257 at bias 0.80, power floor ~10 claims — **and a strategic swarm evades it at 0% cost to its line** (30% filler, line strength 1.000 on the claims it cares about). Row 1.46 then priced that camouflage in the one conserved currency: **1.43× throughput dilation, which is slower and not dearer, because this protocol imposes no deadline.** So §IV(4) stays the most important open test; what is now known is that two independent statistics separate the populations and neither prices the evasion.
5. **Newcomer dues** — open, per §II. Paid here, if paid, in visible content, low initial weight, and time; never punishment.

## V. The biology — the same problem with one clause restored

The biological inquiry proved a negative, the **∄**: *no organism-aimed, exogenous, locally-readable length exists* — across an 18-candidate catalogue, no tissue holds a ruler that (among the clauses) has the dimension of length, covaries with the body, and cannot be moved by the organism's own accessible variation.

**The identity [proven as a structural fact about the catalogue]:** the sybil problem **is this ∄ with clause 1 deleted** — the requirement that the answer be a *length*. In the catalogue exactly one candidate fails *only* clause 1: the budget/pool ("passes clause 4 and fails only clause 1", verbatim). Remove the dimension and the pooled budget is fully admissible — and it is precisely the conserved share. Restore the dimension with a physical unit and you get biology's working answer:

```
size = conserved dimensionless share × exogenous unit      (= unit × count where counting governs)
```

**Each field keeps the opposite half of the refused measure.** The happ keeps the anchored flow and discards the count (it weighs voices and stores no tally). Counter-governed tissue keeps the count and discards the dimension. Each is weak on exactly the half it discarded — which is why the transfer was always tight and slightly crossed.

**Two regimes, one discriminating test [open — the ploidy sweep, item 662; the Fankhauser primary read is item 605].** *Share-governed* tissue holds absolute size when cell size changes (fewer, larger cells — the fly-wing compartment, verified at source — Neufeld et al. 1998, *Cell* 93:1183, PMID 9657151: dE2F/RBF manipulations moved cell number over a 4–5× range with little effect on compartment size; the classic polyploid-amphibian organ results are still secondary-source only, flagged, primary unread). *Counter-governed* tissue (the growth plate counts divisions) scales with cell volume — and since **a count is exact but mintable by division**, counter-governed tissue is the overgrowth-prone regime unless capped by a share or a boundary. Strong falsifiable form: **no tissue stores a length; every tissue resolves to one regime or the other.**

**Cancer is the sybil failure of tissue — [retrodiction, flagged as such].** Self-sufficiency in growth signals = self-attestation; angiogenesis = recruiting the boundary (the flow bound's in(S) — avascular tumours stall at ~1–2 mm at the oxygen-diffusion limit until they recruit supply — Folkman's rabbit-eye dormancy experiments, verified at source); immune escape = evading the reporters. Every hallmark maps onto a breached sybil defence. This is coherence, not evidence — a frame that fits everything known is also what tailoring produces — and the only *predictive* claim in the mapping is the ploidy test above. (Independently, Levin's December definition of life — scaling up parts into a being with top-down control — is this identity stated from inside biology: to scale up, the whole must stop any part multiplying its own say, and the alignment of parts without command is promise-keeping, not imposition.)

**The two newest results close the loop from both ends [recorded this week]:**
- **The genome has no length dimension** (§11.260): regulation is rates [1/time], concentrations [amount/volume], and dimensionless counts — from which you can form times, ratios, and counts, but never a length. A length enters only where physics donates one: λ = √(D/k), down to a₀. That is clause 1 derived from inside the regulator — the genome supplies the counter, physics the unit.
- **A reference must be slower than the loop, or conserved by it** (§11.261): where measurer and measured are coupled and swap roles, nothing internal is a reference *simpliciter*. Two rescues exist — timescale separation (the slow variable; biology's is the generational clock selection checks size against) and conservation (what the loop cannot move from inside; the happ's flow total). This makes the exogeneity clause **window-dependent** — `I(measured→reference) ≤ ε, ε ~ τ_meas/τ_ref` — and yields the happ design rule that falls out of biology rather than security analysis: **roots must change slowly** (rate-limit root edits; per-session *sampling* of a stable set is fine), the same timescale logic as batching reads by epoch.

## VI. The Object — where the mechanism sits in the equation

The Object is the inquiry's formalisation: **a constructible sheaf of ℝ⁺-torsors over a stratified boundary-cost axis, with no canonical trivialisation**. Lengths at each stratum form a torsor — the scaling group acts freely and transitively, so there is no distinguished element — and **a unit is a choice of basepoint in an orbit that has none**. Choosing one from inside is the circularity; only an exogenous donation pins it (the only pinned node in the whole chain is a₀).

The clauses of the ∄, with their current status: the exclusionary work is done by **{1, 4, 6, 7}** (clause 2 is trivial under the safety-margin framing; clause 5 is withdrawn as a carrier filter and survives as clause 4's cutoff). Clause 1 ([ℓ] = L) is a theorem — dimensionless local rules compose to dimensionless quantities at any depth. **Clause 1 motivates clause 4 at the requirement level** — a length needs a basepoint the system cannot move, because a stalk has no distinguished point — **but as filters on candidates they are independent, and each retains its sole witness**: dilution–titration L = (N/K_d)^⅓ *is* a length (passes 1) and *is* movable by the organism (fails only 4, §11.217). If clause 4 followed from clause 1 at verdict level it could have no sole witness and the unique-minimum hitting set would collapse. Clause 4 (exogeneity: the orbit of the reference under the organism's accessible variation is narrow — ∂(A,B)/∂organism = 0 in the strict limit) **carries the entire ∄**, is unreachable by any test internal to the formalism (the genome is not in the representation), and is now graded by the timescale window above.

**The dictionary, exactly:**

| Object / ∄ | happ |
|---|---|
| no canonical trivialisation of the torsor | Invariant 1 — no canonical measure, no global score |
| a unit = an exogenous basepoint the system cannot move | the reader's own roots — slow, chosen, outside what they weigh |
| clause 1 (must be a length) | **deleted** — weight is deliberately dimensionless |
| clause 4 (exogeneity; strict form ∂/∂organism = 0) | the no-back-channel condition: measured things must not move the reference; graded by τ_meas/τ_ref; enforced by conservation (the flow total) and slow roots |
| clause 6 / 7 (aim and scope: own extent, never referred to by number / aimed inward) | the share is reader-aimed and never self-aimed: no identity can raise what *it* weighs in others' lenses |
| the boundary-cost stratification | the flow bound: a region's weight is priced entirely at its boundary, in(S) |
| a section of the sheaf | one reader's lens — local, real, never global |

And the one-way of it: the cross-domain transfer **changed nothing in the source negative** — not one character of the ∄ moved. It sharpened what clause 4 *is* (a directed-information condition with a timescale window) without supplying the witness the ledger lacks. A transfer that had moved the negative would have been evidence the negative was never load-bearing.

## VII. The whole thing in one paragraph

Perfect sybil resistance and a stored biological size are impossible for the same reason: both would require a canonical, self-certifying measure inside a system whose parts can mint, split, and move anything internal — a torsor asked to name its own basepoint. What is achievable in both is the same bounded construction: **conserve a dimensionless share, anchor it to a reference the system cannot fabricate or move — exogenous physics in the organism, each reader's own slow roots in the happ — and let the price of any takeover be paid at the boundary, where the flow bound sets it**. Biology multiplies the share by a physical unit because it needs a length; the happ deliberately never does, because a canonical magnitude is exactly the thing it refuses to mint. Cancer is what the failure looks like in tissue; a captured default root list is what it would look like here. And the residual is identical in both: the mechanism bounds *regions*, so a small, well-placed, persuasive infiltrator is invisible to it — biology answers with reporters it pays (immune surveillance), and the happ's analogue, detectors ranked above reporting with a pre-registered false-positive rate on honest minorities, is the most important thing still untested.

## VIII. What would change this document

- **Item 631 / the negative control:** if honest minorities cannot be separated from swarms at an acceptable published FPR, the design over-excludes dissent and the weighting family is weaker in practice than its proofs.
- **The pilot overlap metric:** median pairwise root-set Jaccard > ~50% at fifteen people means monoculture is the default human behaviour, and the defaults question becomes first-order.
- **The ploidy sweep (item 662), the Fankhauser primary read (item 605), and δ_env (item 525):** the biology's share/counter split and the exogeneity of the molecular unit are the two unverified legs of the size account.
- **The two-ratchet operator** — the allowance-vs-usage question is answered and the aggregate cap is coded (2026-12-08, per-epoch cap on the cross-key sum); what would change it now is word that the intended operator was the literal running-max allowance instead, or a measured case where the fixed-window 2× boundary burst matters in practice.
- **The configuration-invariance result (row 1.68)** would be changed by a
  measurement on a *non-synthetic* graph where `π(S)` moves with the swarm's
  internal shape. The recursion says it cannot without an edge leaving `S` or a
  node dangling, so such a measurement would mean the shipped share is not
  computing the recursion the derivation describes — which is the more likely
  failure and the one worth looking for.
- **Local push + multi-base fetch (item 641)** before the membrane opens past invited participants — the current extern is pilot-only by recorded blocker.
