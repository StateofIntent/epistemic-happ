# Promise Theory and the reference/gate side

**Written down 2026-12-22.** On 2026-12-20 H told Andras Gerlits, publicly, that
a first pass existed "mapping some of Mark's pieces (autonomy axiom + downstream
principle, calibration critique) onto the reference/gate side of what I'm working
on." **It was not in this repository.** This file is that mapping, written against
the tree rather than from memory, so the claim is checkable. Every citation below
was read at source on 2026-12-22; a line that moves in a refactor makes this file
wrong, not the code.

⛔ **STATUS, STATED FIRST, because the repo's own standard demands it.**
`README.md:473` already rules on exactly this kind of framing:

> **This is articulation, not derivation.** Invariant #1 (no canonical
> comparative score), Invariant #4 (every critique is typed, never flattened to
> one bit), and the prohibition on deletion were all built and justified before
> this framing was written down … **The framework explains and reinforces what
> exists; it is not evidence for adding anything.**

That applies here. **Nothing below is offered as a derivation of this protocol
from Promise Theory.** The invariants came first; Promise Theory names what they
already are, supplies the vocabulary, and — in three places recorded here —
decides a tension that was genuinely open.

⛔ **AND THERE IS AN UNSETTLED TENSION IN OUR OWN TEXT.** `SPEC.md:846` says
"this protocol derives most of its invariants from it"; `README.md:473` says
articulation, not derivation. **Both are in the shipped documents.** The honest
reading is that the SPEC sentence overstates and the README sentence is the
standard — but this file does not get to settle it by preference, so it is
flagged as open. ⛔ **Do not quote "core framing" outward without deciding which
of the two is the project's position.**

---

## 1. The three pieces, and where each one already lands

### 1a. The autonomy axiom → a validation rule, not a principle

Promise Theory's axiom is that no agent can make a promise on behalf of another.
In this protocol that is not a design posture; **it is enforced in validation and
it decided a real argument.**

- **`SPEC.md:452`** — the tag's encoded agent MUST equal the creating action's
  real author: *"membership can only be recorded by the agent joining themselves,
  never by a third party on their behalf (Promise Theory's voluntary-membership
  requirement made a real constraint, not …)"*.
- **`SPEC.md:862`** — the axiom settled the durable-or-ephemeral dilemma for
  Invariant 9's "death": *"a durable atrophy verdict would be a NEW promise about
  somebody else's entry, made by an agent who is not its author"*. The dilemma
  "dissolves, because it assumed the consequence must be durable to count."
- **`dna/integrity/src/lib.rs`** — chain-local validation is the same axiom in
  the substrate: `count_recent_actions_since_checkpoint(author, prev_action, …)`
  reads **the author's own chain and nothing else** (recorded at row 8.50).

⛔ **AND THE SHARPEST THING IN OUR TEXT IS A LIMIT ON THE AXIOM, NOT A USE OF
IT.** `README.md:173` resolves the no-imposition axiom and then refuses to lean
on it:

> an agent's behavior is autonomous by construction, so no other agent can
> literally force an outcome, only issue a promise (including a threatening one)
> that the target agent then chooses how to respond to. **This is why a dictator
> doesn't formally violate the axiom either**: compliance under threat is still a
> choice, just one with an engineered cost attached. **That means "no imposition"
> cannot, by itself, be the thing that distinguishes this protocol's design from
> a dictator's — something more specific has to do that work.**

What does the work instead: Invariants 1, 2 and 6 — nobody can force what content
exists, force a claim to disappear, or force a reader's interpretation. **The
protocol shapes which choices are cheap or expensive, never which choice an agent
is permitted to make.** This is the part of the mapping worth showing Andras
first, because it is a place where the framework was applied and found
*insufficient*, and the gap was named rather than papered over.

### 1b. The downstream/assessment side → effect exists only in assessment

**`SPEC.md:858`** is the clearest statement, and it is already load-bearing:

> **A promise with no assessor has no effect** — not because it has been
> destroyed, but because **effect exists only in assessment.**

This is what lets Invariant 9's "death is required" coexist with Invariant 6's
"nothing is deleted": atrophy is a **read-time** standing rule, computed by the
asker. `get_effective_conductance` recomputes `decay_factor` when asked and
writes nothing (`SPEC.md:856`).

The same principle is the browser lens (row 7.52): **a weight exists only
relative to a root set**, and a lens with no roots returns an empty report
(`roots.is_empty() → empty report`, in the extern and in the port). Row 8.143
found the categorical form of this independently — `Hom(M,F) ≅ F`, "every
absolute value is relative to a frame" — and recorded that the lens shipped
hours before that section was read.

### 1c. The calibration critique → this is the join, and it is already cited in code

**Quantitative Promise Theory's result, as the spec states it** (`SPEC.md:1182`):

> **an agent cannot normalise over a population it cannot see, so aggregation
> requires a NAMED aggregator.** The objection to a canonical score is that it
> claims a view from nowhere; an attributed reading claims a view from somewhere,
> which makes it a promise like any other and critiquable by anyone who disputes
> the method — **strictly stronger than a protocol-computed score, because a
> protocol's arithmetic cannot be argued with.**

The decision that follows (taken 2026-10-20): **two agents MAY publish
contradictory readings of the same discourse and this protocol MUST NOT
adjudicate between them.** A conforming implementation MUST carry the method in
the published content, because **"a figure that does not say which lens produced
it is a lensed number presented as a neutral one."**

⛔ **That is a calibration argument, stated in calibration's own terms: there is
no view from nowhere, so every number must name its calibrator.**

**And the critique is cited in the code, by name, including Andras's own** —
`scripts/live-verify/ordering-policy.mjs:18-24`, repeated at
`dna/coordinator/src/lib.rs:2630`:

> … and **Burgess & Gerlits** derive their invariant global ordering from a
> hierarchy whose parent nodes are **"a single point of calibration"**, which
> **this DNA does not have**. What `order_records` promises is narrower and
> checkable: every observer handed the same set computes the same sequence, and
> causality is never violated. That is enough to make settlement a pure function
> of (policy, input set) — **which is what makes two aggregators disagreeing
> VISIBLE rather than hidden.**

⛔ **This is the sentence to put in front of Andras, because he co-authored the
work it declines.** The refusal is specific, it is in the shipped code rather
than in an essay, and it states what is bought with it.

---

## 2. What "reference" and "gate" mean on this side

The reference/gate vocabulary is this repository's, from the no-closed-reference
theorem (row 8.134, imported from Volume II §11.293–§11.294):

- **A reference is donated, or it is not a reference.** In a finite closed
  energy-based system any internal quantity is exactly one of: **disconnected**
  (unreadable — zero equilibrium Fisher information), **reachable** (some party
  can move it within the free-energy budget), or **protected by the constants
  alone (donated)**. There is no fourth case, so nothing internal is a reference
  simpliciter.
- **A gate is what holds the reference outside the counted party's reach.** The
  transfer is a maintenance condition: *a counter is a diode only while its gate
  is powered and held outside the counted party's reach.* **The happ's share is a
  gated integrator whose power and custody are OTHER AGENTS** — an open boundary
  by construction. One line for why the happ escapes where biology cannot:
  **digital systems get near-free verification held by others; thermodynamic
  systems cannot check without touching.**
- **A reference can be produced rather than stored.** Row 8.7, from the growth
  plate: *"Final length = divisions remaining × length gained per division, and
  neither factor knows the product. Nothing is compared, nothing stores the
  answer."* **That is Invariant 1's problem solved in tissue** — an absolute
  magnitude determined without being specified.
- **A reference must be slower than the loop, or conserved by it** (§11.261),
  which yields the design rule **roots must change slowly**.

## 3. The join, as one proposition

> **Promise Theory's autonomy axiom forbids a canonical calibrator; the
> no-closed-reference theorem says a system without one has no internal
> reference; and both resolve the same way — the reference is donated from
> outside, and the gate is other agents.**

Read in Burgess's terms, the gate is the assessor: a promise has effect only in
assessment (`SPEC.md:858`), and the assessor is by construction not the promiser.
Read in the theorem's terms, the assessor is the open boundary that makes the
share a diode rather than a saddle. **They are the same structural requirement
reached from two directions** — one from the autonomy of agents, one from the
thermodynamics of measurement — and neither needs the other to stand.

**What the protocol pays for refusing the centre, and what it buys:** it gives up
a single global order and any canonical score; it gets **disagreement that is
visible rather than hidden**, and readings that are themselves `Claim`s, signed,
attributed, and critiquable by the same typed `CritiqueMode` machinery as
anything else (`SPEC.md:1182`).

---

## 4. ⛔ Where it does not port — twice, for one reason

**This is the honest half and it must travel with the rest.** Row 7.43 records
that **a Burgess mechanism has now failed to port here twice, for the same
reason**, and the reason is his own stated premise rather than an incompatibility
to engineer around.

1. **Invariant global ordering (Burgess & Gerlits)** needs *"a single point of
   calibration"* — cited and declined at `ordering-policy.mjs:20` ("which this DNA does not
   have"), and named in row 7.43 as **"the centralization this DNA does not have
   and will not have."**
2. **The immune side-channel for AI agents** (*The Second Smartest "Reasoning
   Model" In The Infants*, ~2026-11-21) turns on *"The more we trust, the less we
   need to look"* — trust setting a **sampling rate**. Barred twice over:
   **(a) normatively**, a check-rate derived from an agent's history is a
   canonical per-agent scalar the network computes and acts on, which is
   Invariant 1's object even unrendered; **(b) structurally**, his monitor must
   see all the agents to sample across them — **that is a spleen, and row 8.29
   derived that this protocol is thymus-shaped and cannot be spleen-shaped,
   before the article was read.**

**His own words name the axis:** *"The purpose of centralisation (like a brain)
is for calibration of measure and intent."* ⛔ **So the disagreement is clean and
should be stated as such: calibration of measure requires a centre, and this
protocol refuses the centre. Everything else in this file follows from that one
divergence.**

✅ **AND THE READER-SIDE FORM IS ALREADY SHIPPED, WHICH IS THE BORROWABLE RULE**
(7.43, from 8.7's resolution — *the reader is the governor*):

> **Trust-modulated checking is legitimate when the READER sets the rate, and
> forbidden when the NETWORK does.**

*The more **I** trust, the less **I** look* is the same mechanism with the rate
chosen by the reader. Burgess's own remedy has that shape too — *"a human
configurable response matrix."* **This also upgraded row 8.31 from a property to
a necessity:** all six counted limits are trust-blind, and re-measurement
confirmed no standing, attestation or history term reaches any cap. *We never
considered it* and *we are barred from it twice over* are different states, and
this is the second.

---

## 5. ⛔ The Friston half is NOT done

Andras's actual ask (2026-12-15, clarified) is **to normalise Mark's work with
Friston's** — not to translate this project's work into either. **Nothing in this
file does that**, and it should not be presented as if it did.

Two things have to be settled before that work starts:

1. ⛔⛔ **THE TERMINOLOGY TRAP. This repository's "free energy" is
   THERMODYNAMIC, not Friston's.** It is Landauer cost, a finite energy budget,
   the reachable/donated trichotomy, `det = −g²` for a bare counter in reciprocal
   contact. **Friston's is VARIATIONAL free energy.** Same words, different
   object. `docs/positional-information-and-what-this-protocol-borrows.md:99`
   already states the borrowing as **"no free energy, no Markov blankets, no
   top-down precision"** — so the overlap in vocabulary is, as of today,
   entirely coincidental.
2. ⛔⛔ **THIS PROJECT HAS ALREADY RECORDED AN OBJECTION TO FRISTON THAT ANY
   ALIGNMENT MUST ANSWER.** `docs/noesis-and-the-worth-blind-graph.md:409`:
   *"a formalism that fits at every scale is not evidence that the mechanism is
   the same at every scale. He asserts the fold; he does not show the
   mechanism."*

⛔ **AND THAT IS THE SAME OBJECTION THIS PROJECT MAKES AGAINST ITS OWN CANCER
MAPPING** — `docs/the-sybil-problem-stated-completely.md:111`: *"coherence, not
evidence — a frame that fits everything known is also what tailoring produces."*
**Fits-everything is the tell in both, two documents apart.** A Promise
Theory ↔ FEP normalisation that merely shows the two formalisms can be written in
each other's notation would be exactly the thing both of those lines refuse.
**The bar it has to clear is a mechanism, or a prediction that differs from what
either framework predicts alone.**

⛔ **Andras's AGI claim is his.** *"I think if you can further normalise Mark's
work with Friston's, we're looking at AGI take-off"* is his ambition, recorded as
his, and **must never be restated as this project's result.**

---

## 6. What would change this file

- **The derivation-vs-articulation tension** (`SPEC.md:846` against
  `README.md:473`) is unsettled and is the first thing to decide.
- **The autonomy axiom's insufficiency** (`README.md:173`) is the strongest claim
  here and the easiest to lose: if a later draft leans on "no imposition" as the
  distinguishing property, this file is being misread.
- **The two non-ports are load-bearing.** If a future mechanism imports a
  trust-derived network-side rate or a global calibrator, §4 is false and
  Invariant 1 has been breached, not reinterpreted.
- **Nothing here is measured against a real population.** The sybil results that
  motivate the gate ran on a generated graph, and row 8.161/1.67's
  honest-population question is open.
