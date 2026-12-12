# The sybil residual, and what to build — five problems, in dependency order

*Written 2026-12-12, after Paul d'Aoust's two design messages of the same day
and the reply sent to him. The companion to `the-sybil-problem-stated-completely.md`,
which states the problem and the achieved bound; this file takes that document's
§IV residual and §VIII falsifier list and asks what, concretely, closes each.*

*Tags as in the companion: **[proven]** derivation checked at source;
**[built]** shipped, tested code read for this file; **[measured]** a run we
reproduced; **[open]** undecided; **[proposal]** mine, unbuilt, with its
falsifier attached.*

---

## 0. Three corrections first, because two of them change what is true

**(a) The 1.39 enforcement gate EXISTS, and I said it did not.** I told H on
2026-12-12 that the "weights but never orders" rule was asserted and not
enforced, citing the 12-05 decision's open item 5. **That is stale by five
days.** `scripts/check-share-weights-only.mjs` is **[built]** and wired into
`live-verify.yml` (lines 153–154, both the selftest and the real run): it
allow-lists the fields of `CandidateShare` and `ConservedShareReport`, fails on
any field name reading as an order (`rank|order|index|position|sort|priority|
ordinal|seq`) or a visibility (`visib|hidden|show|suppress|mute|block|filter|
dedup|collapse`), and fails if the share result is ever an *input* to another
function — so a consumer cannot be added silently. Its selftest runs four
injections and all four go red. **So the sentence sent to Paul — *"that line is
in the code rather than in my intentions"* — was accurate as sent, and the
qualification I warned H to hold ready is not needed.**

**(b) ⛔ BUT THE GATE IS BLIND TO TWO THIRDS OF THE SHARE, AND I VERIFIED IT.**
Its allow-list names exactly two types. The four types built **two days later**
(#733, 12-09) — `CandidateEngagement`, `EngagementShareReport`,
`CandidateWeight`, `WeightedShareReport` — **appear nowhere in the gate**
(`grep` returns nothing), and `get_engagement_share` / `get_weighted_share` are
not in its no-consumer rule either. Someone can add `rank` to `CandidateWeight`
tomorrow and CI stays green. **This is [[a-registry-gate-cannot-see-what-is-not-in-it]]
firing on a gate written the day after that lesson was recorded** — the gate is
a registry, nothing populates it mechanically, and the share grew. **Row 1.41
owns it, and it is FIXED in the same change as this document** — the gate now
**discovers** its own scope (every `#[hdk_extern]` whose name contains `share`,
the type each returns, every struct reachable from those by field), so an
unregistered type is a failure that names itself rather than an absence, and a
known extern renamed out of discovery's reach reds the gate instead of
shrinking it. ⛔ **And the first attempt at that fix carried its own hole:**
discovery spanned the parameter list as `[^)]*`, so an extern taking a unit or
tuple payload was skipped silently. **It surfaced because the new selftest arm
did not go red** — the only way that class of hole surfaces. Ten arms now,
all proven red.

**(c) The biology discipline, stated before it is used.** Every proposal below
carries an **independent warrant** — the two-part criterion, the flow bound, or
a statistical argument. The biology supplies the **shape of a mechanism and a
falsifier**, never the force. This is not modesty: §11.223's type error and
three recorded burns are what happens here when a biological result is asked to
*prove* a protocol claim. Where a transfer is only a shape, it is labelled
`[retrodiction]` the way the companion labels cancer.

---

## 1. The five problems, as the corpus actually leaves them

Read against the companion's §IV and §VIII, the open set is this — and two of
them are **not** where they were a week ago. **Each row below is treated in the
like-numbered subsection, which names the open-work row that owns it:**

| # | problem | who owns it | state |
|---|---|---|---|
| **P1** | **Per-edge freshness has no clock.** Every timing defence rests on author-set time, which is now measured free. | §5.24, rows 8.149–8.152; 3.11r(4) | **[measured]** hole, disclosure only |
| **P2** | **The statistical defence is asleep, and its one boundary is where a heterodox school lives.** | rows 3.11f / 3.11s, item 631 | **[built]** instrument, **[open]** coverage |
| **P3** | **Cold start.** Conservation is zero-sum, so a real newcomer is indistinguishable from a minted key. | companion §IV(5), §II | **[open]** |
| **P4** | **The anchor.** A reader with no roots gets nothing, and "who is the trust anchor" is conceded. | companion §IV(1), Invariant 1 | **[open]**, conceded |
| **P5** | **Three of four constants are unswept, against a strategic attacker nobody has simulated.** | 8.117, the targeting finding | **[open]**, and it gates P3/P4b |

⛔ **P2 moved and I nearly mis-stated it.** The separator item 631 asked for is
**[built]** — `scripts/reflector-score.mjs` (13 probes, 40×300 run, 25-cell
sweep) and `scripts/pilot-node/reflector-watch.mjs` (18 probes, pre-registered
flag line + hash, FPR in every report, `UNMEASURABLE` rather than 0 on zero
powered pairs). What is open is narrower and worse: **the statistic needs
ground truth the protocol refuses to hold, so at pilot size its own
pre-registered primary expectation is a wall of `no verdict`**, and its swept
envelope **overlaps swarms at shared-bias ≥ 0.8 — which 3.11f names as exactly
what a heterodox school is.**

---

### 1.1 P1 — per-edge freshness has no clock (rows 8.149–8.152, row 3.11s)

#### What is actually broken

`check_prev_timestamp` is `t2 >= t1` **[proven, at source]**: time is bounded
from below and **not from above**. Measured 2026-12-11 with controls green in
the same run: a stamp 30 days ahead is accepted, all five §6 rate windows
compute `action.timestamp() − WINDOW` against the author's own prior actions
(**both sides author-supplied**), the 30-day `AttestationGrant` tenure bar is
satisfied in **0 seconds**, and a forward stamp becomes the chain's **floor**.
The disclosure shipped (#751) and **bounds nothing** by its own header.

**The consequence nobody has written down yet, and it is the reason this is
build 1:** the companion §III says timing is the remaining attack surface and
that the answer is *"reads batch by epoch and weight warms with age rather than
peaking at creation"*. **Neither is built** — `h-budgets…md:115` says in terms
*"Does not decay or epoch-batch — 3.11n's warm-up/batching levers layer on"*,
and the memory records those levers as undecided. **So the warm-up lever is not
a defence that broke; it is a defence not yet designed, and the 12-11
measurement has now determined its design: built on author time it is free to
defeat on day one.** The two-ratchet already bounds the *aggregate* and is
documented `ROBUST TO AUTHOR-SET TIMESTAMPS` — ⛔ do not re-solve that — so
what is left is precisely **per-edge freshness**, and it has no clock.

Row 3.11s names the same blocker from the other end: the timing, lineage and
content detectors — *"the other 3.11r(6) features a swarm finds costly to fake
(independent creation times, onboarding, funding; engagement from diverse
roots)"* — **"stay blocked on observed-time infrastructure (peer validation
receipts, never author-set timestamps)".** That infrastructure does not exist:
`grep` for `first_seen` / receipt time across the zomes, bridge, scripts and UI
returns only an unrelated `witnessed_by` on correlations.

#### The build `[proposal]`

**A reader-local first-seen log, in the lens, outside the DHT.**

For every record the reader's node observes, append `(record hash, author,
my clock at first sight)` to an append-only local log. Not an entry type: ⛔ a
new entry type is an **integrity** change and forks the DNA with a live pilot
behind it, which is why §5.24's repair menu is read-layer only. Observed time
is **reader-relative by nature**, exactly like the share, so under Invariant 1
it was never DHT data in the first place. `SealedPrediction` proves private
entries exist if a future integrity bump ever wants the portable version
(`docs/integrity-bump-plan.md`); nothing here needs it.

**Why this is sound where the author's stamp is not — and this is the
load-bearing argument.** §5.22's table has four rows, each relocating an
unreachable outside fact into *some named agent's* promise, leaving the reader
to decide whether to trust that agent. **The observed-time log is a fifth row
and it is strictly stronger than the other four: the promising agent is the
reader themselves.** An attacker cannot make me have seen them earlier — the
quantity is monotone in my own clock, and a reader who forges their own log
fools only themselves. **That converts an adversarial-input problem into a
self-consistency problem**, which is the only class of time problem a system
with no shared clock can actually win.

**What it does and does not bound, precisely.** ⛔ Reader-observed tenure is
**not** conserved under splitting — a thousand keys accrue my observation time
in parallel, which is the same parallelism that killed the tenure bar, and if
anyone proposes observed time as a *source* of weight the criterion refuses it.
Its job is different: it is a **rate brake on `in(S)`**. The flow bound already
caps a region at `((1−α)/α)·in(S)`; the log makes a captured attack edge count
*only after the reader has held it for a while*, so the bound turns from a
**stock into a rate** — the attacker must hold the edge, not merely take it.
That prices flash acquisition, which is the one surface the companion names as
remaining and the surface the 83.2% fresh-base flood residual (3.11v) sits on.

⛔ **It must weight, never gate** (1.39), and it must not be wired into
conductance — the 12-11 decision **declined the penalty** precisely because
conductance gates and would hide content.

**Who runs the observer.** The honest cost: a reader who reinstalls loses their
history, so observed time is weakest for exactly the newest reader. **The
always-on pilot node is the natural observer of record** — full arc since
2026-11-09, publishes nothing, measured every run — and it is already storing
every record whose first sight this log would stamp. Starting the log there
costs one file and no protocol change. ⛔ And it must be disclosed: a node that
records *when it first saw your record* is new metadata about participants, and
`docs/the-invitation.md` currently has five obliged-to-tell items. It would be
six.

**Falsifier, and it already has a harness.** Re-run the forward-clock probe
(`FAKETIME_LIB=… INITIAL_OFFSET=-2592000 scripts/run-clock-skew-probe.sh`)
against a lens reading the log: **a chain stamped 30 days ahead must move no
weight, and the honest control must still move its weight in the same run.** If
a forward stamp still moves weight, the log is not wired in.

---

### 1.2 P2 — the statistical defence is asleep, and its boundary is a school (rows 3.11f, 3.11s)
*Owned by rows 3.11f and 3.11s — item 631's statistic and its pilot instrument. Both are built; what is open is coverage.*


#### The problem, exactly as 3.11f and 3.11s leave it

Two facts, both from the project's own instrument:

1. **The score needs ground truth and the protocol refuses to hold any.**
   `reflect(Y|X) = P(Y agrees | X wrong)/P(Y agrees | X right)` requires *X was
   wrong*. Read in the integrity zome: `Revelation` reveals what was predicted
   and never whether it was right; `SettlementStatus` is a named aggregator's
   reading, *"no judge and no registrar"*. So the input is an out-of-band
   reader judgement file, exogenously-resolved claims only, ≥20 per arm **per
   pair** — and the pre-registered primary expectation is therefore *"a wall of
   no verdict"*, with *"at pilot size the statistical half of the defence is
   asleep"* in the row's own words.
2. **Where it does run, it overlaps at shared-bias ≥ 0.8 for every accuracy**
   — *"a group following a shared premise on most claims is not distinguishable
   from a swarm by this statistic, AND THAT IS WHAT A HETERODOX SCHOOL IS"*
   **[measured, 25-cell sweep, worst margin −0.347]**. The row adds that a
   guru's sincere followers and a swarm are indistinguishable here *by
   construction* (Goldman's clones).

#### The reframe that makes half of (2) a correct verdict rather than a failure

The companion's §I says the quantity is **how much a voice counts** — never who
is a person. **Then key-minting and lockstep deference are the same failure,
and collapsing them is what the design is for.** A thousand keys behind one
operator and a thousand sincere followers who never evaluate independently are,
to a reader asking *how many independent judgements am I hearing*, **one voice
in both cases** — and Levin's formulation, already quoted in the companion, says
it from inside biology: to scale up, the whole must stop any part multiplying
its own say. **So the statistic is not wrong to decline to separate a lockstep
group from a swarm. It is wrong only about the heterodox school whose members
actually think** — and that is a narrower, attackable target.

#### The build `[proposal]` — response variance, not agreement level

**Measure the group's *response to an arriving event*, not the correlation of
its answers.**

For a candidate group `G` and an event `e` that bears on a claim members of `G`
had engaged — a critique landing, an `Evidence` entry, a `Retraction` by one
member — measure the **within-group dispersion of response**: who moved, how
far, and **how far apart in observed time** (P1's clock, never the author's).

- **Independent minds, shared framework:** members re-evaluate separately, so
  responses arrive spread out and disagree in magnitude; a landed critique
  *splits* the group before the group re-forms. **Dispersion high.**
- **One mind replicated** (keys behind an operator, or deference): responses are
  simultaneous and identical, or absent. **Dispersion ≈ 0.**

**Why this is a different test and not a second co-occurrence detector** — the
objection 3.11f correctly raises against activity correlation. `reflect()`
conditions on *the truth of X*; this conditions on *the arrival of a stimulus*.
Those are different conditionals over different data, so the two are plausibly
**conditionally independent**, and conjunction multiplies the false-positive
rates instead of adding coverage at a cost. **It needs no oracle at all**: the
inputs are `Critique`, `Evidence`, `Retraction` and the engagement links, all
of which the protocol already holds — which is why it can be awake at pilot
size, where `reflect()` is pre-registered to be asleep.

**The biological warrant, as a shape and nothing more `[retrodiction]`.** A
germinal centre is **clonal** — maximum shared framework — and it is
nonetheless the engine of adaptive immunity, because somatic hypermutation plus
selection makes the lineage **diversify under pressure**. A clone that does not
diversify produces no affinity maturation. The transferable shape: **shared
descent is not the signal; failure to diversify under selection is.** That is
the exact distinction a statistic conditioning on agreement *level* cannot
make and one conditioning on *response* can. ⛔ This warrants the design, not
the conclusion: the force comes from the sweep below or it does not come.

**And the second-key rule, also a shape, with an independent statistical
reason.** A T cell needs antigen **and** costimulus; antigen alone yields
tolerance, not attack. **Rule: flag only on conjunction — structurally
isolated (low-conductance cut) AND non-diversifying. One alone is tolerance.**
This is what resolves the companion's §IV(4) exclusion symmetry: a dissenting
honest minority **is** structurally isolated and *will* trip the first test
forever, which is why the first test must never flag alone.

**Falsifier, pre-registerable, on an existing harness.** `reflector-score.mjs`
is deterministic (no `Math.random` anywhere) and its statistic became importable
when 3.11s put the study behind an entry-point guard. Extend its 25-cell sweep
into the region where it is **measured to fail** — shared bias 0.65→0.95 across
accuracies — with the same populations plus one new arm: a **lockstep honest
group** (sincere followers). **Pre-register before running: response dispersion
separates the thinking school from the swarm across bias ≥ 0.8, and declines to
separate the lockstep group — which the reframe above says is correct.** If
dispersion does not separate at bias ≥ 0.8, **drop it**; the heterodox-school
boundary is then a property of the problem and not of the statistic, and that is
publishable as a negative in the same way the ∄ was.

⛔ Two inherited disciplines are non-optional: **it must not gate** (3.11f's
consequence is a rule, not a dial), and **no threshold may be chosen from the
thing it bounds** (8.117). ⛔ And it depends on P1: dispersion in *author-set*
time is forgeable by construction — an operator stamps their keys' responses
apart and buys dispersion for nothing.

---

### 1.3 P3 — cold start, where two designs fail the criterion and one does not (row 3.1, row 1.39)

The concession, in the message as sent: *"conservation is zero-sum, so a genuine
newcomer starts at zero and is indistinguishable from a minted key."* Verified
in code — `get_conserved_share` returns `shares: []` with **`converged: true`**
when `roots` is empty or a candidate has no gated path. (⛔ A report that says
`converged: true` while saying nothing is technically honest and reads as a
measurement. Worth a flag of its own.)

Friedman & Resnick's shape — newcomers pay dues — **does not transfer with
force**, per the companion §II: their game is repeated *random* matching and a
reader here **chooses**. So dues are not forced and the question is open. But
*nothing* is also a choice, and it is the one currently shipped.

**The obvious fix, and why it fails.** Reserve a slice `ε` of the reader's 1.0
for the unvouched, divided equally among them. ⛔ **This fails criterion 2 and
the arithmetic is immediate:** with 10 honest newcomers and an attacker minting
1,000, the attacker takes `1000ε/1010 ≈ 0.99ε` — **minting raised the
attacker's total from ~0 to nearly the whole slice.** Equal division per key is
a per-identity grant, and per-identity grants are paid in parallel.

**The second fix, and why it also fails.** Divide `ε` by *region* instead of by
key, using P4's anchor-free partition. ⛔ **Also fails:** an unvouched key has
no edges by definition, so 1,000 mutually-unlinked keys are 1,000 regions at
zero cost. Region-splitting is free precisely in the population this slice is
for.

**The version that passes `[proposal]`: attach the slice to CONTENT, metered by
the aggregate cap that is already built.** `ε` is divided across *unvouched
claims admitted by the per-epoch aggregate cap* — the cross-key sum operator
shipped in #725, which is the one quantity here already **proven splitting-proof
and documented robust to author-set timestamps**. Minting keys does not multiply
admitted content; the cap is on the sum across all authors, so the attacker's
1,000 keys compete for the same admitted slots as everyone else, and splitting
gains nothing because **the unit of weight is no longer the identity**.

**The biological shape `[retrodiction]`:** a naive lymphocyte repertoire is
maintained at **constant total cost** regardless of threat, and is allocated by
**antigen encounter** — by what shows up, never by the identity of what
presents it. Constant pool, content-triggered allocation. Same two properties.

⛔ **`ε` is a reader-promised dial and must never have a default** (D2 / row 3.1
— a weighting dial needs an agent behind it), and ⛔ **this carries a free
parameter, so 8.117 forbids adopting it before P5's strategic sim.** It is the
right answer to P3 and it is **third** in build order for that reason.

**Falsifier.** In the sim: with `ε` live, an attacker minting keys must not
raise their *total* unvouched weight above an attacker minting none. If it rises
with key count, the content-metering leaks and the design is back to version
one.

### ⛔⛔ RUN 2026-12-12 (row 1.46): THE FALSIFIER PASSED AND THE DESIGN FAILED ANYWAY

**The stated falsifier passed.** Splitting one author's twenty claims across
twenty keys changes their total to 1e-12. **And a third attack, which neither
clause of the criterion forbids, takes the slice: three authors who FILL THE
CAP take 75% of `ε`.** The attacker never splits — **it publishes.**

**So the criterion needed a third clause, and this is where it came from:**

> **A pool divided among entrants resists sybils only if the DIVISOR is itself
> unmintable and conserved — not merely the pool.** Clauses 1 and 2 quantify
> over *identity* operations and are silent about operations on the thing the
> pool is divided **by**. `ε ÷ admitted claims` fails because claims are
> multipliable; `capacity ÷ conserved share` holds because shares sum to one.

**WHAT SURVIVES, AS A DOWNGRADE STATED PLAINLY.** Spend `ε` as the reader's own
uniform sample of admitted unvouched content. An attacker's expected share of
exploration then equals its share of admitted content and no more:

> a real newcomer gets `ε/A` of the slice, and so does each sybil claim.

**That does not solve cold start. It PRICES it** — proportional dilution,
bounded by a cap the attacker must out-publish honest newcomers to fill. It is
strictly better than the shipped behaviour (zero, indistinguishable from a
minted key) and strictly weaker than this section first claimed.

### ⛔ THE REMAINING WORK IS A DECISION, NOT A BUILD

The pure cores are built and measured; what is **not** built is `ε` inside
`get_conserved_share` (a reader-promised payload field and a change to the share
math) or a door anybody runs. **Neither should be built on my judgement**,
because the measurements changed what they deliver:

- **`ε` is a `[D]` for H**: does a reader want a nonzero exploration slice whose
  dilution by sybil content is *proportional and admitted*, in exchange for a
  newcomer getting `ε/A` instead of zero? That is the same shape as the 12-05
  invariant decision — a reader-visible trade, not an implementation detail.
- **A door is a published default root list with a hostname**, so the
  monoculture alarm (median pairwise root Jaccard > ~50%, the root Nakamoto
  coefficient) applies to doors **before** it applies to readers. Running one is
  an outreach and governance act, not a merge.

---

### 1.4 P4 — the anchor, and what a rootless reader should get instead of nothing (row 3.7, row 1.39)
*Owned by row 3.7 — "the cheapest promise structure that makes sybil cost high enough, without creating a centre" — with the shape of the answer constrained by row 1.39.*


#### 4a. What a rootless reader should get instead of nothing `[proposal]`

"No roots means no lens" is correct for the **share** and wrong as the whole
answer, because the number a reader most needs for sybil resistance — **how many
independent voices am I hearing** — does not require an anchor at all. A swarm
is a dense region attached to the rest of the graph by few edges; that is a
**conductance** property of a cut, and it is computable with no personalisation
vector. The companion already cites the bound: Menger gives `κ ≤ g`, and the
community-detection family that this statement belongs to — **SybilLimit at
`O(log n)` accepted sybils per attack edge** — is proven near-optimal there.

So: report the **conductance of the cut around a critique set and the count of
well-separated regions inside it**, anchor-free, with the known
`g·O(log n)` bound attached. *"These 21 critiques sit in 3 regions; one of them
is attached to the rest of the graph by 2 edges"* is a sybil-relevant sentence a
reader with **zero** roots can be handed — and it is exactly the shape the 12-05
decision **permits** (a weight reported about a SET; the `anchored`/`unanchored`
split displayed) rather than the shape it forbids.

> ### ⛔ SUPERSEDED IN PART, 2026-12-12 (row 1.51): COUNT VERTEX-DISJOINT PATHS, NOT CONDUCTANCE
>
> This section built the anchor-free reading as a **conductance cut**, and
> measured two weaknesses in it the same day — φ **plateaus** once the swarm
> out-volumes the network, and a **bare chain** reads ~8× better connected than
> a clique while holding the same weight.
>
> **Counting VERTEX-DISJOINT PATHS from the reader's roots has neither
> weakness, measured against this very build:** voices equal the captured-edge
> count **exactly**, invariant in swarm size (2 → 1000 keys unchanged, where φ
> swings 500×) and invariant in internal shape (path = clique, where φ differs
> up to 16×). The bound is **Menger** — every path into a swarm passes through a
> captured account and disjoint paths cannot share one — so `voices(S) ≤ |C|`.
> ⛔ **The orientation limit below is UNCHANGED**, and a captured hub is one
> voice while still carrying row 1.44's **16× weight**, so voices and weight
> answer different questions and neither substitutes for the other.

⛔ **The honest limit, and it must travel with the number: the structure is
anchor-free, the ORIENTATION is not.** You learn there are three regions and
how thinly they are joined; you never learn *which one is yours*. Turing
patterning is the clean statement of why — a reaction–diffusion system needs no
positional anchor and fixes the **wavelength**, while the **phase** stays
arbitrary. Scale without a basepoint; and a basepoint is what the torsor has
none of (companion §VI). **This is the real answer to Paul's trust-anchor
question: there are two different quantities, and only the anchored one needs an
anchor.**

#### 4b. The door, done so the token satisfies the criterion `[proposal]`

Paul's bootstrap design is right in shape and its usual implementation is not:
a token whose condition is **elapsed time** is settled by the holder's own
stamp, which is P1. The reply sent to him proposed turning the token on *the
voucher's own share* instead. The mechanism:

**Admission budget = the voucher's conserved share in the DOOR's own lens ×
the door's capacity per epoch.**

- **Unmintable:** no voucher can raise their own share in someone else's lens
  (companion §VI, clause 6/7: the share is reader-aimed, never self-aimed).
- **Conserved under splitting:** splitting a voucher into ten keys cannot raise
  their total share, so it cannot raise their total admission budget. **A tenure
  token has neither property; this has both.**
- ⛔ **Not a share threshold.** Mean share is `1/N`, so a floor excludes
  everyone at scale — the recorded `min_attestations` trap. A *proportional
  budget* is scale-free where a threshold is not.

And the part that answers *who is the anchor* without a progenitor: **the door
is just another reader, and its root set is published.** Disagree with the door
and run your own; the **root-decomposition theorem** (companion §9, PPR linear
in the personalisation vector) then says exactly how much centralisation two
doors share — carry-over is linear in root overlap, ≈32% at zero shared roots,
100% at identical lists **[measured]**. ⛔ A door is also a **monoculture
risk by construction** — it is a default root list with a hostname — so the
pre-registered pilot alarm (median pairwise root Jaccard > ~50%, plus the root
Nakamoto coefficient) applies to doors before it applies to readers.

⛔ Carries a parameter (capacity). **Gated on P5.**

---

### 1.5 P5 — three unswept constants and no strategic attacker (row 8.117, row 3.11v)
*Owned by row 8.117 — a bound needing a parameter from the thing it bounds is not an explanation — and by row 3.11v, the flash simulation whose attacker was not strategic.*


**Three of four constants are unswept** — root count, grants per member, walk
depth; only the keep-fraction has been swept, and the one time an unswept
constant was read as data here it produced a false claim about concentration
growing with N (mean÷median at N=5,000: **37 at keep 0.5, 3.3 at 0.2, 1.4 at
0.05** — the skew was the choice, not the graph). **The attacker in every
simulation so far is non-strategic**, while the targeting finding says the
optimal target is the **most selective member** (dividing a member's share
among grantees means a member who vouched once confers their whole share).
8.117 is the standing rule: **a bound needing a parameter from the thing it
bounds is not an explanation** — so no parameter-carrying repair is adopted
before a strategic attacker is simulated.

**Build `[proposal]`:** extend the in-tree sims to a **strategic** attacker who
(i) picks targets by selectivity rather than at random, (ii) chooses when to
spend attack edges against the warm-up/epoch structure of P1, and (iii) is run
across the full 4-constant grid. Pre-register the predictions and the power
floor; publish the grid, not a headline. **Empirically this is also the open
half of item 616** — the flow bound tested on a real graph rather than a model —
and the pilot's own vouch graph is the first instance that exists.

#### The α idea I am deliberately ranking last, with its hazard

Morphogen gradients achieve **scale invariance** by expansion–repression: a
diffusible expander lengthens the morphogen's decay length and is repressed by
the morphogen, so the gradient scales with tissue size. The transfer is obvious
and tempting — **let α adapt so concentration is invariant in N**, which would
retire the keep-fraction as a hand-set constant and make a *relative*-share
statement meaningful across scales.

⛔ **And the corpus's own clause 4 refuses it as stated.** An adaptive α is a
**back-channel**: the measured things would move the reference, which is exactly
`∂(A,B)/∂organism = 0` violated, and §11.261 gives the window —
`I(measured→reference) ≤ ε, ε ~ τ_meas/τ_ref`. An attacker who can inflate
apparent graph size moves the reader's dial. **The only admissible form is the
timescale rescue:** α recomputed **only at slow epoch boundaries**, from the
reader's **own observed history** (P1 again), never per read — the same logic
that already yields *roots must change slowly*.

**Recommendation: do not build it until P5 says α matters more than the other
three constants.** It is the most elegant idea in this file and the most likely
to hand an attacker the reader's own dial.

⛔ **P5 RAN (2026-12-12, row 1.44) AND IT SAYS α IS NOT DOMINANT.** Against the
derived strategy: grants per member 2→10 cuts the attacker **~9×**, α 0.05→0.50
cuts it **~9×**, root count 1→10 only **~2.6×**. So the most effective lever
ties with a property of the network — how widely honest members vouch — which
no reader holds a dial for. **Adaptive α therefore buys a reader no more than
the honest graph's own density already does, at the cost of a back-channel into
their reference. It stays unbuilt, now for two independent reasons.**

---

## 2. Build order, and why each sits where it does

| | build | why here |
|---|---|---|
| **0** | ~~Extend `check-share-weights-only.mjs` to the four h/w types~~ ✅ **DONE 2026-12-12, row 1.41 — and done as mechanical discovery rather than four more names, because a hand-kept list is what failed** | a verified blind spot in the gate that enforces the 12-05 decision; no dependencies |
| **1** | ~~The reader-local observed-time log~~ ✅ **BUILT 2026-12-12, row 1.42** — live on the pilot node, 10 actions / 2 authors / 0 forward discrepancies, both censored on the first run by construction, and `publishes nothing: HOLDS` after the reads | **unblocked the named blocker for the whole detector family (3.11r(4))** and the undesigned warm-up lever. Needed no DNA change. ⛔ **P2 turned out not to need its clock** — the residual is a rank statistic over stances, not a timing one |
| **2** | ~~The diversification statistic + the two-key conjunction rule~~ ✅ **BUILT AND RUN 2026-12-12, row 1.43 — as the INDEPENDENCE RESIDUAL (rank, not level).** ⛔ **Outcome (b) at its floor: separation is clean where `reflect()` is blind (margin +0.257 at bias 0.80) and the price of evasion against a STRATEGIC attacker is 0%** | attacked item 631 at the boundary its instrument cannot cross, and is awake at pilot size (power floor ~10 claims) because it needs no oracle |
| **3** | ~~The strategic-attacker sweep across all four constants~~ ✅ **BUILT AND RUN 2026-12-12, row 1.44.** ⛔ **A strategic attacker gains 16.7× more per captured edge than the random one every prior sim here used; the flow bound is TIGHT (π/bound = 1.000); and α is NOT the dominant constant — it ties with grants-per-member at ~9×, against root count's ~2.6×** | 8.117 gated builds 4 and 5 on it. ⛔ **Item 616's empirical half is STILL OPEN** — this is a model, and the pilot graph has no gated vouch edges at all |
| **4** | ~~The anchor-free structural reading~~ ✅ **BUILT AND RUN 2026-12-12, row 1.45.** ⛔ **Both halves weaker than predicted: φ falls then PLATEAUS once the swarm out-volumes the network, and the pincer is shallow — a minimal PATH holds the same weight as a clique at ~8× the conductance** | still worth having: a rootless reader gets a measured number instead of `converged: true` over nothing. ⛔ **Not a detector, never flags alone** |
| **5** | ~~The content-metered exploration slice (`ε`) and the share-metered door~~ ✅ **PURE CORES BUILT AND MEASURED 2026-12-12, row 1.46** — and the slice came back **downgraded**: it satisfies both clauses of the criterion and **three authors who fill the cap still take 75% of it**, which is why the criterion now has a third clause. The door holds, because its divisor is the conserved share | both carried parameters and waited on build 3, which ran. ⛔ **WHAT IS LEFT IS A `[D]` FOR H, NOT A BUILD** — see below |

**Why 2 is above 3 even though 3 gates 4 and 5:** build 2's *statistic* can be
swept on synthetic populations today — that is how 3.11f was established — and
it carries no parameter into the protocol until a flag line is placed. Build 3
gates what ships, not what is measured.

---

## 3. What NOT to build, so nobody re-proposes it

- ⛔ **A default lens.** Refused; `mobile-ui/src/main.ts:496` makes *never on by
  default* rule 1 of three, and a harness was watched failing with five FAILs on
  exactly that.
- ⛔ **The progenitor pattern as the protocol's anchor.** The per-reader root
  set is the design; 4b gives a door its own root set without making it
  everyone's.
- ⛔ **A forward-stamp penalty in conductance.** Declined 2026-12-11: conductance
  **gates**, so a penalty would hide content, against the 12-05 decision.
- ⛔ **Read gating / a membrane that tries to keep sybils from reading.** The
  unlensed read hands back everything and takes no position. Bounding eyeballs
  was never the goal.
- ⛔ **Any share threshold as a gate.** Mean share is `1/N`; a floor excludes
  everyone at scale. Share weights; reachability and now structure gate.
- ⛔ **A concave transform anywhere before the combiner.** `√a₁+√a₂ > √(a₁+a₂)`
  reopens splitting at the last step; the selftest reds if anyone tries.

## 4. What would falsify this program — and the three that now have data

**Scored 2026-12-12, after the builds. Three of five have answers and one of
them FIRED, in a way the falsifier as written did not anticipate.**

1. ~~**Build 2's sweep fails at shared-bias ≥ 0.8.**~~ ✅ **DID NOT FAIL** —
   margin **+0.257** at bias 0.80, every school trial above every swarm trial,
   and the sweep reaches zero only at bias 1.00. ⛔ **But passing this falsifier
   bought less than it promised:** the statistic separates the populations and
   **prices the evasion at 0%** against a strategic attacker, so the exclusion
   risk is addressed while the *defence* is not. **A falsifier can be survived
   by a statistic that still does no work**, which is a lesson about how this
   list was written rather than about the statistic.
2. **The forward-clock probe still moves weight after build 1.** **STILL OPEN,
   AND NOT YET RUNNABLE** — nothing consumes the observed-time log yet, so
   there is no weighting path to probe. It becomes answerable the moment a
   consumer lands, and until then the log is an instrument rather than a
   defence, which is what row 1.42 says in its own status.
3. ⛔⛔ **~~The sim shows minting raises total unvouched weight under `ε`.~~
   THIS ONE FIRED — BY A ROUTE IT DID NOT NAME.** Minting does *not* raise the
   total (splitting-neutral to 1e-12, exactly as written). **FLOODING does:
   three authors who fill the per-epoch cap take 75% of `ε`.** So the
   content-metering holds against the attack the falsifier named and leaks
   against one it did not, which is where the criterion's **third clause** came
   from (row 1.46). ⛔ **A falsifier that names a mechanism rather than an
   outcome can be passed by an attacker who picks the other mechanism.**
4. **Pilot root-set Jaccard > ~50% at fifteen people.** **STILL OPEN AND
   THIRD-PARTY BLOCKED** — it needs fifteen people's root sets, which no
   instrument substitutes for.
5. ~~**A strategic attacker in build 3 beats the flow bound's prediction.**~~
   ✅ **DID NOT** — the bound held in every cell and is **tight**:
   `π(S)/bound = 1.000` at α ≥ 0.15 across the grid. ⛔ **But the clause "on the
   real graph" is NOT discharged**: this is a model, and item 616's empirical
   half still needs a vouch graph the pilot does not have.

*Related: `the-sybil-problem-stated-completely.md` (the problem and the bound),
`sybil-cost-and-the-root-set.md` §8/§8.1/§9 (the flow bound, the dangling rule,
root decomposition), `h-budgets-the-conserved-engagement-half.md` (the h half),
rows 3.11f / 3.11s (the reflector instruments), §5.24 and rows 8.149–8.152 (the
forward clock), `docs/funding/paul-daoust-sybil-reply-v2-SENT-2026-12-12.md` (the
message this file answers; v1 was withdrawn unread).*
