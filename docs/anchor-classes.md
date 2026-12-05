# Anchor classes — what sets the level of a discourse, and what provably cannot

**Opened 2026-12-05.** The transfer this records is rows 8.123–8.124 in
`docs/open-work.md`; the instrument is `scripts/pilot-node/anchor-audit.mjs`;
the biology provenance is rows 8.110, 8.117 and 8.120, from §11.219, §11.226
and §11.229 of the sibling inquiry's Volume II.

## The theorem, and why it is about this protocol

One result arrived three times, in fields that share no methods:

| field | form |
|---|---|
| statistics | a readout built from **contrasts** between sites is exactly blind to any quantity shared by all of them (the common-mode floor, Cramér–Rao: `τ² + σ²/n`, and averaging removes only the `σ²/n`) |
| economics | real fundamentals determine only **relative prices**; the **price level** needs a nominal anchor from outside the real economy |
| physics | local laws act on **gradients** and cannot see a uniform shift |

⛔ **THIS IS ONE FACT IN THREE NOTATIONS, NOT THREE WITNESSES, AND THE
SENTENCE THAT STOOD HERE SAID OTHERWISE.** It read: *"Three independent
derivations is the strongest provenance anything in the sibling corpus has —
stronger than any single proof, because the arrivals share no assumptions to
be wrong together."* **Corrected 2026-12-05 under H's own remedy 191**, which
`n4l/ecm-synthesis.n4l` already applies twice to refuse exactly this move —
*"they are one inequality, so the corroboration fails."*

All three rows are the same mathematical statement: **a readout invariant
under a uniform shift cannot measure the shift.** Cramér–Rao, monetary
neutrality and gradient-blindness are that fact in the vocabularies of
statistics, economics and physics. **Three fields finding it shows REACH — the
fact is not an artefact of one formalism — and reach is not corroboration.**
There is one assumption here, not three that could fail independently, so the
provenance is exactly that of one well-established result.

What the three arrivals do buy is narrower and still worth having: the
*applicability* is wide, so a reader who distrusts the biological framing can
check the claim in whichever of the three they already know.

**Every instrument this protocol owns is a contrast.** A critique compares a
claim with evidence or with another claim. A retraction compares an author's
present position with their past one. `get_standing`
(`dna/coordinator/src/lib.rs:9773`) is claims → critique closure → causal
heights: a pure graph function, and its own doc comment already says what it
refuses to say. `get_discourse_health` (`lib.rs:4950`) reports a **ratio**.
The sibling corpus's form of the same fact: *a relational space is a graph,
every invariant of a bare graph is a count, and a count carries no unit.*

So the theorem's application here is exact, not metaphorical:

> **A discourse in which every claim shares one bias is invisible to every
> read this protocol has — by theorem, not by implementation defect.** The
> shared part is the common mode. No volume of critique reaches it, the same
> way no quantity of relative-price data yields a price level, and no number
> of cells beats `τ²`.

This is not an argument against critique. Contrasts are what resolve
*everything else* — the sibling inquiry's "solved — the weight-0 sector" is
exactly the set of questions contrasts answer. It is an argument about the
**one quantity** contrasts cannot carry: the level.

## The five anchor classes, mapped onto this DNA

From §11.226's catalogue of monetary anchors, each mapped to the shape that
actually exists here, with the verdict the mapping forces:

| class | in an economy | in this protocol | what it anchors |
|---|---|---|---|
| **commodity** | gold | a fixed external standard for claims | **absent by nature** — the biology's a₀ has no epistemic analogue |
| **quantity** | fixed token issue | the critique budget | **effort**, not validity |
| **rate** | inflation targeting, level drifts | rate ceilings | **flow**, not validity — the eight diverging *E. coli* lines |
| **peg** | import another currency's anchor | `Evidence.source_url` (integrity:294) and `ExternalCritique` (integrity:540). ⛔ **NOT a bare `EvidenceType::{Measurement, Study, CaseReport}`** — with no URL that is an unresolvable assertion authored inside this graph, and it anchors nothing | the **other system's level**, bias included — as strong as what is pegged to, and no stronger |
| **obligation** | taxes payable only in the unit | the author binding; the 30-day attestation tenure; the constitution a Membrane founder must publish first; `replication_attempted` bound at write time | **commitment** — and this is the only class a validation layer can deliver, because it is *enforced rather than estimated*, which places it outside the theorem's scope (the theorem ranges over estimators) |

Two consequences of the table that are measurements rather than opinions:

1. **A single shared peg is the common mode wearing an anchor costume.** If
   every claim's outward pointer resolves to one source, the discourse
   inherits that source's level *and its bias* whole. This is why the audit
   reports **distinct outward sources**, not pointer counts, and why its
   middle verdict is `SINGLE-PEG`.

2. **The protocol has already paid once for misfiling a quantity across the
   enforced/estimated line.** Row 1.24: the commitment index is described
   outward as validation-enforced and measured as coordinator convention —
   `validate_pre_registration` contains zero references to the link type the
   denominator counts. In this taxonomy: **an obligation anchor that is
   actually an estimator**, which is precisely the failure the class
   distinction exists to name. The taxonomy did not discover 1.24; it says
   *which kind of error 1.24 is*, and that the kind recurs.

## The design rule this yields

> **Every outward-facing credibility quantity must name its anchor class.
> Estimator-class quantities are contrasts and must be rendered as
> comparisons, never as levels.**

`StandingReport` already does the second half in spirit — it publishes
per-claim figures "so the verdict is checkable rather than merely asserted"
and brackets what it refuses to say. The theorem supplies the *why*, and the
why is load-bearing: it converts "we chose not to compute a score" from a
design taste into a refusal with a proof behind it. A credibility score
computed from the claim graph would not be conservative; it would be a
number whose defining quantity is absent from its inputs.

## What the live network measures as, 2026-12-05

`node scripts/pilot-node/anchor-audit.mjs` — read-only, against
`epistemic-net-a`, domain `morphogenesis`:

```
contrasts (critiques + retractions)   4  over 12 claims
evidence references                   4 (4 resolved)
resolvable pointers out (peg class)   1, 1 distinct host: github.com
claimed world-contact, unresolvable   2 (typed Study, no URL — NOT counted as anchors)
claims with any outward anchor        1 of 12
membranes (constitution anchors)      0
foreign imports                       unreadable — the read resolves through a Membrane and none exists
VERDICT: SINGLE-PEG
```

⛔ **AND THE SINGLE HOST IS THIS PROJECT'S OWN REPOSITORY, SO THE PEG IS
CIRCULAR.** One claim of twelve carries a resolvable pointer out, and it
resolves to `github.com/StateofIntent/epistemic-happ`. Eleven float. There are
no obligation anchors in force beyond the author binding, because no membrane
exists. In anchor terms that is row 7.51 restated at its sharpest: **the page
is thin because the network is thin, and the one thread out of the graph loops
back to the graph's own author.**

**THE FIRST VERSION OF THIS AUDIT REPORTED `PEGGED` AND IT WAS WRONG IN THE
REASSURING DIRECTION** — the correction is recorded rather than quietly
applied, because it is the taxonomy catching its own instrument. It counted
`EvidenceType::{Measurement, Study, CaseReport}` with **no `source_url`** as a
pointer out. It is not one: an unresolvable assertion that a study exists was
authored inside this graph like any other entry, and a reader cannot follow it
anywhere. By this file's own argument an anchor must come from outside the
system, so a type label cannot be one. The same bucket also collapsed two
*different* unresolvable studies into one identity, so the figure
simultaneously over-counted anchoring and under-counted diversity — **wrong in
two directions at once, which is worse than simply low.** Resolvable pointers
and claimed world-contact are now counted and reported separately, and the
verdict is computed from resolvable pointers only.

*(Measured in passing: the live network holds **two** critiques and **two**
retractions — the well-depth claim and the environmental-route claim each
carry one of each. The 2026-12-04 checkpoint's "12 claims, 1 critique,
1 retraction" undercounted by half.)*

## What this reframes, and deliberately does not decide

**The membrane decision.** Founding a Membrane requires publishing a
constitution first (integrity:299–307) — in this taxonomy, installing the
protocol's first obligation-class anchor: an enforced commitment the level
can be read against. That is a stronger reason to found one than "it unlocks
four reads" — and the same permanent-write caution applies unchanged. The
decision stays H's; this file only renames what the decision is about.

**ForeignCritique (held PR #350).** A critique from another network is a
contrast whose *author* sits outside this graph's common mode. It is the
only critique class that can even in principle touch what all local claims
share — the "unconsulted adjacency" detector from §8.0's preamble, as an
entry type. The hold stays; this is the anchor-theoretic reason the entry
type matters when it is next considered.

**What no anchor class delivers: truth.** A peg imports another system's
level; an obligation anchors commitment; quantity and rate anchor effort and
flow. The theorem's lesson, carried honestly, is that the protocol should
keep *refusing* to mint a truth-number — and now it can say why in one line:
**the quantity is not computable from the inputs this system has, and a
system that computes it anyway has estimated its own common mode and called
the estimate a measurement.**
