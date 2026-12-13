# Metabolic Biosignalling Currency Layer — Design Brief v2

> ## STATUS: THE LAYER DESCRIBED BELOW WAS BUILT, VERIFIED, AND THEN REMOVED
>
> Everything from §2 onward describes a mutual-credit ledger —
> `MutualCreditTransfer`, `CreditBurn`, `get_credit_balance`, and a real
> countersigning flow — that no longer exists in this codebase, along
> with the graded attestation walk of §4.4 (`get_attestation_weight`),
> which was removed separately and for its own reason. The document is
> kept because what was learned building and removing them is more
> valuable than the code was, and because §7.1's three defects are a
> standing lesson about what unit tests cannot reach.
>
> **Why it was removed.** Three findings, in the order they landed:
>
> 1. The burn-to-extend tier coupling this ledger to `SynapticLink`
>    friction was **unreachable** by any honest client (§7.2), and worse
>    than inert — it granted ten extra links to the one client that
>    could reach it, for burns nothing funded. Removed first.
> 2. That left the ledger with **no consumer at all**. Nothing in the
>    protocol read `get_credit_balance` to make a decision.
> 3. `get_credit_balance` was a **canonical per-agent scalar**, identical
>    for every caller because the demurrage half-life is a protocol
>    constant, over an agent set any client can enumerate with
>    `get_membrane_members`. That is Invariant #1's leaderboard,
>    prevented only by the protocol declining to sort rather than by
>    construction — unlike `AttestationPolicy`, whose answers are
>    caller-scoped and so legitimately differ between observers.
>
> A defect with a fix argues for fixing; a defect in a mechanism with no
> consumer argues for removal. Points 2 and 3 are what decided it.
>
> Point 3's balance gap was *originally* recorded as a fourth reason and
> as structurally impossible on this substrate. That was overstated and
> has been corrected in §4.2: countersigning put every transfer on both
> parties' chains, so a balance here was a chain-local fold — the same
> shape as the friction limits that work fine. What remained was an
> unbounded walk nobody designed a bound for, plus fork exposure that
> friction shares. The removal stands on 2 and 3 without it.
>
> **A note on versions, since this project has moved since.** Everything
> below was written against Holochain 0.4.4 / hdk 0.4.4, and its API
> references should be read as a record of that release rather than as
> current. In particular, §6's statement that `hdk`'s
> `unstable-countersigning` feature "is now enabled in
> `dna/coordinator/Cargo.toml`" was true when written and is not true
> now: the feature went with the code it supported, and that file
> currently enables no hdk features at all. The project is on Holochain
> 0.7 as of this note. Countersigning itself is still real and still
> gated behind `unstable-countersigning`, so §6's warning to know what
> you are opting into before enabling it holds; only the claim that this
> repository has already enabled it does not.
>
> **What was proposed to replace it, and then rejected as well:
> non-transferable regenerating capacity.** One per-agent budget, spent
> at differing rates by differing acts, refilling over time, unable to
> move between agents. It dissolved every technical problem above rather
> than mitigating them — no transfers means no double-spend and no
> global balance question, each agent's own chain is authoritative and
> verifiable exactly as friction checks already are, and it never needs
> to answer a question about another agent, so it has no leaderboard
> surface at all.
>
> **The biology is why it was proposed, and it is diagnostic rather than
> decorative.** Cells do not trade ATP. Metabolic energy is local; what
> crosses a membrane is signal — and when ATP itself crosses one it
> *stops being energy and becomes signal* (purinergic signalling). Cells
> do share substrates, but through a circulatory commons, never as a
> bilateral debt: no cell owes another cell energy. This protocol's
> signalling layers — `SynapticLink` conductance, `Critique`,
> `AttestationGrant` — are the parts that work. The currency layer made
> energy itself transferable, the one thing metabolism does not do. The
> metaphor predicted the failure.
>
> **On how far that licenses the metaphor, see §5.1** — which records
> the limit (it may rule things out; it may not specify anything) and
> one live tension it creates, namely that the purinergic cascade
> *inverts* its signal while this protocol deliberately has no inverting
> signal at all.
>
> **It was nevertheless not built,** because the question it was made
> conditional on was then actually answered, and the answer was no.
> *Which act should cost more than another, that separately tuned flat
> caps cannot already express?* Nothing does:
>
> - **The differentiation already exists.** `AttestationGrant` at 5/week
>   plus a 30-day tenure bar against `Reinforcement` at 40/hour is
>   roughly a 1000× differential in sustained rate plus a hard
>   eligibility gate. Capacity would re-encode a working judgement.
> - **Its one genuine addition, substitutability, is a defect here.**
>   These caps do not ration a shared resource; each bounds a distinct
>   flooding surface at its own threshold — critique-flooding at
>   20/hour, conductance-farming at 40/hour. Under one budget, the
>   effective bound on any act becomes its own limit plus whatever the
>   agent declined to spend elsewhere. That weakens every limit at once,
>   and it is structurally the same failure as the burn tier: buying
>   past a limit undermines what the limit protected. Building it
>   immediately after removing that tier would have been the wrong
>   lesson.
> - **The finer pricing it enables is pricing this protocol should not
>   want.** The plausible within-type candidates — costlier cross-domain
>   critique, costlier critique of a `Constitution` — are exactly where
>   cost does most damage. Cross-domain critique is what
>   `get_cross_domain_critiques` exists to *reveal* as a lens that gates
>   nothing (Invariant #2), and taxing critique of governance chills it
>   where it matters most.
> - **Burst tolerance does not rescue it.** The one thing rolling
>   windows genuinely cannot express is a burst after idling. That is a
>   property of bucket shape, not of unified budgets: each existing cap
>   could become a token bucket independently, with no substitutability
>   at all. Worth doing only if someone reports actually hitting the
>   caps.
>
> **The cost model is therefore the one that already existed:** flat
> per-act caps, plus accountability (`Constitution`/`required_promises`),
> plus vouching (`AttestationGrant`). Accountability-not-cost is the
> stance this codebase took for domain creation, and it generalises.
>
> **One apparent asymmetry surfaced while answering the question, was
> investigated, and turned out not to be one.** `create_claim` carries
> no friction while `Critique` is capped at 20/hour. Stated as "the
> protocol rate-limits disagreement but not assertion" that sounds like
> a value judgement about speech acts, and it was briefly recorded that
> way — but the mechanism encodes a different and better rule. Friction
> applies to acts that write onto a base another agent owns, or that
> move a signal shared between agents, and to nothing else: `Critique`,
> `SynapticLink` and `AntibodyPattern` attach to someone else's target;
> `Reinforcement` moves a conductance value others read;
> `AttestationGrant` writes about another agent into a membrane's trust
> graph. `Claim`, `Mew`, `Retraction`, `Constitution` and `Evidence` are
> unlimited because each only extends its own author's anchor.
> `Critique`'s cap exists specifically to close a bypass of
> `SynapticLink`'s — every critique creates a conductance edge — not
> because critique is held to be costlier speech. **That is Invariant #2
> (no imposition) expressed as rate limits: fill your own shelf freely,
> writing on someone else's shelf is metered.** Left unchanged
> deliberately; see §8.

**Status:** supersedes an earlier, informal brief of the same name that
circulated outside this repository. This version is written *from* the
actual, compiling, tested code in `dna/coordinator/src/lib.rs` and
`dna/integrity/src/lib.rs` as of the commit this file ships in, not
written first and implemented later — every function name, constant, and
line of behavior below was checked against a real `cargo check`/`cargo
test` pass on both zomes, natively and for `wasm32-unknown-unknown`,
before this document was finalized. See §1 for exactly what was wrong in
the earlier version and why that matters.

---

## 1. What changed since the informal brief — and why this rewrite exists

An earlier brief, written before any of this was implemented, described a
four-part design (stigmergic conductance decay, demurrage-decaying
mutual credit, bounded burn coupling, an unchanged honesty layer) as
"implemented... unless marked NOT YET BUILT." When that claim was
checked against this actual repository, two things turned out to be
false:

1. **The described mutual-credit ledger and burn coupling
   (`MutualCreditTransfer`, `create_credit_transfer`,
   `get_credit_balance`, `SYNAPTIC_LINK_HARD_CEILING`,
   `CREDIT_PER_EXTRA_ACTION`) did not exist anywhere in this repository**
   — not on `main`, not on any other branch, not anywhere in git history
   (`git log --all -S"MutualCreditTransfer"` and equivalent searches for
   every named identifier returned nothing).
2. **The described conductance-decay constants and function names didn't
   match what was actually shipped.** The real, working, already-tested
   Phase 1 mechanism (`decay_factor`/`compute_effective_conductance`,
   `dna/coordinator/src/lib.rs`) uses a 30-day half-life, not the 7 days
   the informal brief stated, and is structurally richer than described
   — it decays the base conductance from creation *and* separately sums
   independently-decaying contributions from every historical
   reinforcement event, not one shared decay clock.

Neither of these was a small transcription error; the informal brief's
central claim ("implemented... unless marked NOT YET BUILT") was false
for its two largest sections. This document exists so that claim doesn't
get made again: everything below is stated as *built* only where a real
`cargo test` pass backs it up, and everything deferred is named as
deferred, in its own section (§6), the same way this codebase's own
README already flags "VERIFICATION STATUS" and "KNOWN GAP" rather than
letting an unverified claim sit undistinguished from a verified one.

---

## 2. Research trail

Before building anything, real prior art was researched for systems that
already solve some version of "value or trust that cascades through a
network, decaying as it goes" — the property the informal brief's
single-hop burn coupling didn't actually have. Findings, kept separate by
what was actually adopted:

**Circles UBI** — live, ~200k accounts. Individualized currencies over a
trust graph, with a pathfinder algorithm routing payments transitively
through chains of trust rather than requiring a direct bilateral
relationship for every exchange, plus a real, running 7%/year demurrage.
Real, working precedent for multi-hop cascading value flow, each hop
capacity-bounded by that edge's own limit. **Not built this pass** — see
§6.1 for why.

**SourceCred** — Cred flows backward through a contribution graph via a
modified PageRank, with recency-weighted decay, converting into a real
spendable currency ("Grain") minted proportional to Cred. **Explicitly
NOT adopted** — a single canonical score per contributor/node is exactly
what this codebase's Invariant #1 (§3) rules out.

**EigenTrust** — the academic ancestor of SourceCred's approach:
PageRank-style transitive trust propagation for P2P networks, aggregating
local trust into a global trust value per peer. **Explicitly NOT
adopted**, same reason as SourceCred: a *global* score, not a
*personalized* one.

**MeritRank** (arXiv 2207.09950, BRAINS 2022) — argues a reputation
system can't simultaneously be generalizable, trustless, and
Sybil-proof, and so aims at Sybil *tolerance* instead: rather than
preventing Sybil attacks, it bounds what an attacker gains from them, by
decaying the perceived value of their contributions. It defines **three**
decay mechanisms, not two:

- **transitivity decay** — an attestation matters less the more hops it
  crossed;
- **connectivity decay** — contributions from a tightly-clustered group
  weakly connected to the rest of the graph are discounted, which is
  what actually catches a Sybil cluster. ⛔ **THE COMPUTATION, read at
  source 2026-12-13 and NOT inferable from the property above:** it is
  **local node connectivity `κ(i,j)`** — *"the minimum number of nodes
  (excluding i and j) whose removal would disconnect i from j"*,
  equivalently *"the maximum number of node-independent paths between i
  and j"* — entering through an indicator, `(1−β)` applied when
  `κ(i,j) ≤ t`, with **t fixed at 1 throughout their experiments** and κ
  itself **estimated by random walks** rather than computed. **It is a
  vertex-cut/path count and NOT a normalised conductance cut**, which is
  what §4.4's note turns on;
- **epoch decay** — older contributions matter less.

Validated on real MakerDAO interaction data. Two details matter for
anything downstream of this paper, and an earlier version of this
section got both wrong by describing MeritRank as a two-knob design:
the paper's evaluation finds that **transitivity and connectivity decay
together** are what deliver sufficient Sybil tolerance, and that **epoch
decay actively worsens it** — an attacker gains least when there is no
epoch decay, and gains more as it increases.

**Partially adopted, and the divergence is larger than "reshaped"** —
see §4.4 for exactly what was and wasn't taken, since what shipped keeps
transitivity decay, omits connectivity decay, and adds epoch decay.
⛔ **That omission describes `WeightedAttestationPolicy` ONLY, and it is no
longer the state of the tree: the cluster-detection job was built twice since
(rows 1.45 and 1.51) and the conductance form was refuted by measurement —
see §4.4's 2026-12-13 note before citing this as a gap.** The
one framing genuinely carried over intact is that MeritRank is
*personalized* (computed relative to a caller-chosen root set), which is
exactly compatible with this codebase's existing `AttestationPolicy`
pattern.

**hREA** — a real, multi-year, community-maintained Holochain hApp
implementing REA/ValueFlows economic coordination, explicitly built for
mutual-credit and mutual-aid networks, already running on this project's
exact stack (Holochain). **Not built or integrated this pass** — see
§6.2 for why.

**Physarum polycephalum flow-network algorithms** — real, extensively
published: tube diameter adapts to flux (`dD/dt = f(flow) − decay·D`),
unused paths shrink to zero, loaded paths thicken. Structurally close to
what this codebase's already-shipped `decay_factor` does, but flux-
coupled rather than pure half-life decay. **Not built this pass** — a
refinement to Phase 1 code, named in §6.3 as a real, scoped follow-on.

**Arthur Brock / MetaCurrency** — Holochain's own co-founder wrote the
philosophical root of everything here: biomimicry-based "flow accounting"
currency design, explicitly rejecting blockchain tokenization
("Beyond Blockchain: Simple Scalable Cryptocurrencies"). Named here as
the primary source this whole layer is downstream of, whether or not
it's cited elsewhere in this codebase.

No published work was found combining hormone/enzyme-cascade biology
directly with tokenomics by name — the graph-propagation systems above
(Circles, SourceCred, EigenTrust, MeritRank) are the closest real
analogues, not a ready-made "biosignalling token" that already exists.

---

## 3. Invariant #1 — the constraint that reshaped this design

`README.md`'s Appendix A states nine invariants and one declared aspiration (relabelled 2026-10-26; it read *ten invariants* when this was written) which this codebase holds as
binding, not aspirational. The first is load-bearing for everything in
this document:

> **Never compute or expose a canonical, comparative reputation score.**
> Raw promise-keeping history stays open and queryable — nothing is
> hidden or deleted. But no karma, no stars, no trust index, and no
> sorted "top agents" or "top species" leaderboard. Interpretation of
> that history stays local to the observer, per Promise Theory's
> subjective-trust model.

This directly rules out a SourceCred/EigenTrust-style single canonical
score per agent — exactly the shape a first draft of "cascading trust"
for this layer would naturally reach for. The codebase already had the
correct alternative pattern built and tested before this pass started:
`AttestationPolicy`/`count_attestations_pure`/`is_agent_attested`
(Phase 1) answer trust questions only ever *for one caller-supplied root
set, on request* — never stored, never a default, never comparable
across agents. `ConductancePolicy` (Phase 1) does the same for
connection strength. This layer's own "cascading" extension
(`WeightedAttestationPolicy`, §4.3) is built as a third instance of
exactly that same shape, not a new pattern.

---

## 4. The finalized design — what is actually built

All of the following is implemented in `dna/coordinator/src/lib.rs` and
`dna/integrity/src/lib.rs`, compiles clean (`cargo check`/`cargo build`,
native and `wasm32-unknown-unknown`, both zomes), and is covered by 22
new unit tests (13 coordinator, 9 integrity) on top of the 74 that
already existed — 96 total, all passing — and is verified live against
a real two-agent conductor. See §7 for exactly what that covers, and
§7.1 for the three defects the live pass found that the unit tests could
not.

### 4.1 Fast signal layer — unchanged

`SynapticLink.conductance` decay (`decay_factor`,
`compute_effective_conductance`) is real, already-shipped Phase 1 code.
Nothing in this pass touched it. `CONDUCTANCE_HALF_LIFE_SECS = 30 days`.
See §1 for the earlier brief's incorrect description of this mechanism.

### 4.2 Slow reserve layer — demurrage-decaying mutual credit

Two new integrity-zome entry types (`dna/integrity/src/lib.rs`,
"METABOLIC BIOSIGNALLING CURRENCY" section):

```rust
pub struct MutualCreditTransfer {
    pub from: AgentPubKey,
    pub to: AgentPubKey,
    pub amount: f32,
    pub reason: String,   // open, non-authoritative, like expertise_tags
    pub timestamp: u64,   // MICROSECONDS — SPEC §5.23. The removed
                          // implementation said "Unix seconds"; corrected
                          // 2026-10-27 because this brief is a design
                          // somebody may rebuild from, and 3.4 leaves that
                          // open. The record of what the deleted code did is
                          // this comment, not a wrong example.
}

pub struct CreditBurn {
    pub agent: AgentPubKey,
    pub amount: f32,
    pub reason: String,
    pub timestamp: u64,   // micros, as above
}
```

**Why two entry types, not one, and why this differs from the informal
brief's single-`MutualCreditTransfer`-with-a-`credit_to_burn`-parameter
design:** a transfer moves standing *between* two agents, so both must
consent; a burn destroys *your own* standing, so it needs no one else's
consent. Splitting them is also what makes burns independently
verifiable by DHT validation at all (§4.4) — a `credit_to_burn: f32`
function parameter with no backing entry, as the informal brief proposed,
can't be checked by anyone; a real, separately validated `CreditBurn`
entry can.

**`MutualCreditTransfer` requires countersigning — the informal brief's
top stated gap, now closed.** Real reference precedent:
`holochain-open-dev/community-mutual-credit` and a minimal implementation
by `vanarchist` both document countersigning as the fix for a
Holochain-specific attack: because Holochain has no global consensus, an
agent could otherwise roll back their own local chain and double-spend.
The mechanism, concretely:

- `validate` (integrity zome) intercepts `Op::StoreEntry` for
  `MutualCreditTransfer` **before** calling `.flattened()` — flattening
  discards the raw `Entry::CounterSign(session_data, ...)` envelope down
  to just the decoded app struct, which is the one piece of information
  needed to tell a genuinely countersigned commit apart from a plain,
  single-signer `Entry::App` that happens to decode to the same struct.
  A plain commit is rejected unconditionally, regardless of content.
  A countersigned commit is checked: `session_data.preflight_request
  .signing_agents` must be exactly `{from, to}`, no one else, no more,
  no fewer.
- Coordinator-side flow (`propose_credit_transfer` /
  `accept_credit_transfer` / `finalize_credit_transfer` /
  `link_credit_transfer`) implements the real HDK 0.4.4 countersigning
  protocol: build a `PreflightRequest`, have both `from` and `to`
  independently accept it (locking each of their own chains for the
  session window), exchange the two signed `PreflightResponse`s, then
  have each party commit their own half — passing **both** responses,
  since a countersigned entry embeds the whole session and neither side
  can build its half from its own response alone. Getting the
  `PreflightRequest`/`PreflightResponse`s from one agent's client to the
  other's is left as a client/transport concern (`call_remote`, a
  signal, an out-of-band channel), the same way this codebase never
  prescribes how a UI moves a claim's hash between screens.
  **This paragraph described a different, non-working mechanism until a
  real conductor run corrected it** — see §7.1 for what was wrong and
  what it cost, since the correction is more instructive than the final
  design.
- A countersigned commit must construct `Entry::CounterSign(session_data,
  bytes)` explicitly and commit it through `create(CreateInput { .. })`.
  The ordinary `create_entry` helper can only ever produce a plain
  `Entry::App`: the session lives in the *entry body*, not in ambient
  chain state the host splices in on the app's behalf.
- The index link tying a transfer to each party's own agent anchor is a
  separate zome call (`link_credit_transfer`), made after the session
  releases the chain. A chain inside a countersigning session accepts
  the session entry and nothing else, so `finalize_credit_transfer`
  cannot write its own index link. The consequence, stated plainly: a
  transfer whose finalize succeeded but whose link call never happened
  is a real, valid entry on both chains that simply doesn't show up in
  that agent's `get_credit_balance` until the link call is retried. The
  link is an index, not the record.
- `hdk`'s `unstable-countersigning` feature is now enabled in
  `dna/coordinator/Cargo.toml` — real and shipped as of hdk 0.4.4, but
  still labeled unstable by the Holochain project itself. Worth knowing
  before bumping the hdk pin.

**Reading a countersigned entry back needs its own care.**
`RecordEntry::to_app_option` — how every other read in this zome decodes
an app entry — matches `Entry::App` alone and returns `Ok(None)` for
`Entry::CounterSign`, silently. Since every valid `MutualCreditTransfer`
is countersigned by construction, `get_credit_balance` decodes through a
`transfer_from_record` helper that handles both variants. Using the
ordinary helper made every balance read a flat 0 — see §7.1.

**`get_credit_balance(agent) -> f32`** (coordinator) replays one named
agent's own transfer-and-burn history — found via their own anchor's
`AgentToCreditTransfer`/`AgentToCreditBurn` links (both parties to a
transfer link it from their own anchor, so an agent's own anchor always
carries every transfer they were party to) — applying demurrage decay
**per individual transaction**, not to a running total, so one very old
transaction can't distort how fast the whole balance fades:

```
decayed = amount * 2^(-elapsed_secs / CREDIT_DEMURRAGE_HALF_LIFE_SECS)
CREDIT_DEMURRAGE_HALF_LIFE_SECS = 30 days
```

Reference precedent: Silvio Gesell's 1906 Freigeld design, tested at
Wörgl, Austria in 1932, still running today as the German Chiemgauer —
currency that loses value the longer it sits unspent. `get_credit_balance`
**always answers for one specific, named agent, on request** — never a
sorted list, never a comparison, per Invariant #1 (§3).

**A deliberate property, not a bug: burns fade too.** Because demurrage
is applied per-transaction to *both* credits and debits (including
`CreditBurn`), a burn's effect on the balance recovers over time, the
same way real metabolic capacity regenerates rather than staying
permanently scarred. This wasn't stated as a design goal by the informal
brief but falls directly out of the "decay each transaction individually"
choice it did make, and reads as a genuine, thematically apt property of
a *metabolic* currency rather than a financial one: it models
regeneration, not debt.

**KNOWN GAP, stated explicitly rather than silently assumed away:**
neither `validate_credit_transfer` nor `validate_credit_burn` checked
that the spender actually had sufficient balance. An unbounded negative
balance was possible, and this was demonstrated by accident — the
burn-friction verification took an agent from `0` to `-50` and nothing
objected.

**A correction to how this gap was originally described, because the
first version overstated it into an impossibility.** It was recorded
here, and echoed into `SPEC.md` and `README.md`, as structural: that an
agent-centric, partition-tolerant DHT simply cannot check a balance,
because a transfer between B and A is authored on *B's* chain, so
validating A's spend would need an unbounded set of other agents'
chains that may not have propagated. That reasoning is correct for
ordinary mutual credit. **It is wrong about the design actually built
here, because countersigning puts every transfer on *both* parties'
chains.** The live pass showed it directly: a single transfer produced
two distinct action hashes, one committed by each party, which is also
why `get_credit_balance` read `-10` and `+10` from each agent's *own*
anchor. There is an irony in it — countersigning was added to close the
double-spend hole, and incidentally would have made balances chain-local
too.

So a balance here was a fold over the agent's own chain: countersigned
transfers where they are `from` or `to`, plus their own single-signer
burns. That is the same *shape* as SWO temporal friction (§5.10), which
is enforceable on exactly this substrate — bounded to one chain,
walkable deterministically by `must_get_agent_activity`, and unhideable
by the author.

What genuinely remained was narrower than "impossible", and worth
stating precisely so nobody concludes from this document that balances
can never be enforced on Holochain:

1. **An unbounded fold.** Friction bounds its walk with a
   `WorldlineTrace` checkpoint plus a flat fallback cap; a balance has
   no such bound and would walk to genesis, which is a real DoS surface
   and is why every other walk in this codebase is bounded. The known
   answer is to carry a running total in each balance-affecting entry
   and validate it inductively against the immediately preceding one,
   making each check O(1). That is standard technique and real design
   work, and nobody did it. It was never attempted or measured here, so
   this is stated as a known approach rather than a verified one.
2. **Fork-based double-spend.** An agent forks their chain and spends
   the same standing on each branch. This genuinely does require global
   consensus to *prevent*, which the substrate deliberately refuses.
   But **SWO friction has identical exposure** — fork the chain, get two
   budgets — so forks do not distinguish a balance from a limit. Both
   rest on forks being detectable after the fact rather than prevented.

The honest summary is therefore: the balance check was **not designed**,
not impossible. The alternative named at the time — per-pair credit
limits checked against both parties' chains via `must_get_agent_activity`
— remains a real option, and buys a bilateral bound rather than a
balance. None of this changes the removal decision (see the status
banner): the ledger went for having no consumer and for exposing a
canonical per-agent scalar, neither of which this correction touches.

### 4.3 Coupling to SWO friction — built, then removed

**This section previously described a shipped, working burn-to-extend
tier. It no longer exists.** SynapticLink creation is once again a plain
absolute limit of 20 per rolling hour, with no way to buy past it:

```rust
SYNAPTIC_LINK_MAX_PER_WINDOW = 20   // absolute; unchanged from original SWO
```

What was removed: a two-tier design where creation stayed free below 20,
cost `5.0` of verified `CreditBurn` per action between 20 and a hard
ceiling of 30, and was refused at 30 regardless of burn. It was real,
correctly implemented, and independently enforced DHT-side — the
integrity zome re-derived every claimed burn via
`must_get_agent_activity`/`must_get_valid_record` rather than trusting
the client. Enforcement was never the problem.

It was removed because §7.2's live pass established two things. It was
**unreachable**: `create_critique` is the only caller of
`create_synaptic_link`, `Critique` creation carries its own hard 20/hour
cap with no burn tier, and that cap is checked first, so the paid tier
opened at exactly the count where making another `Critique` had already
become impossible. And it was **a net loss**: the one client that could
reach it — one hand-crafting `CreateLink` actions outside
`create_critique` — got ten extra links from it, paid for with burns
that nothing funded, since `validate_credit_burn` performed no balance
check at all (§4.2's KNOWN GAP). A plain hard limit is strictly stricter against that
client, and simpler: two constants and a burn-summing chain scan came
out of each zome.

**What this deliberately does not do is retreat from the idea of a real
cost layer.** The ledger is untouched — `MutualCreditTransfer`,
`CreditBurn`, countersigning, and `get_credit_balance` all remain, all
live-verified (§7), and remain the substrate a real coupling would be
rebuilt on. The prerequisite is §8's per-pair credit limits: until a
burn costs something, any tier built on burns is a toll booth with no
gate. Rebuilding this coupling once that lands is a reasonable thing to
want; rebuilding it before then is not.

**A consequence worth stating rather than leaving to be inferred: the
currency layer now has no consumer.** Nothing in this protocol reads
`get_credit_balance` to make a decision. That was already true in
practice — the coupling was unreachable — so removing it revealed the
situation rather than creating it. But the honest description of this
layer today is a working, verified ledger awaiting a mechanism that
needs it.

### 4.4 The "cascading" property — `WeightedAttestationPolicy` (ALSO REMOVED)

> **Status: removed.** `get_attestation_weight` and
> `WeightedAttestationPolicy` no longer exist. The decisive reason was
> not this section's fidelity problems (below) but a defect found by
> re-reading the traversal: `weighted_direct_attesters_of` collected
> attesters in unsorted `get_links` order, and the shared,
> first-path-wins `visited` set then decided which paths contributed at
> all. So the function could return **different numbers to two callers
> passing identical inputs**. That is undeclared nondeterminism, and it
> is a different and worse thing than the deliberate caller-scoping this
> section is proud of: `is_agent_attested` differs between observers
> because they *chose different roots*, which is exactly what Invariant
> #1 intends; this differed for reasons nobody declared, which invites a
> caller to treat the number as stable when it is not.
>
> It was fixable — sort the traversal, memoize per (node, depth) so all
> paths contribute deterministically — so this was a judgement about
> unused code rather than a condemnation. The function had no caller,
> had never been run against a conductor, and existed to serve this
> layer's cascading-trust story, which was itself removed. The fix, plus
> a live verification pass, plus a re-decision on the MeritRank framing,
> would all have been spent on code nobody called. `is_agent_attested`
> still answers the trust question in a form that is used, correct, and
> genuinely caller-scoped.
>
> **If a graded variant is wanted later**, build it for the caller that
> wants it, and make it deterministic for fixed inputs from the start.
> The rest of this section is kept as the record of what it was and what
> was wrong with it.


This is what the informal brief's single-hop burn coupling didn't have,
and what the research pass (§2) was aimed at finding a real precedent
for. Given Invariant #1 (§3), it's built as an extension of the
*existing* `AttestationPolicy`/`count_attestations_pure` web-of-trust
walk (Phase 1), not a new graph or a new canonical score:

```rust
pub struct WeightedAttestationPolicy {
    pub roots: Vec<AgentPubKey>,
    pub max_depth: u8,
    pub transitivity_decay: f32,     // per-hop multiplier, clamped [0,1]
    pub epoch_half_life_secs: f64,   // per-edge age decay
}
```

`get_attestation_weight` walks the same two attestation sources
`direct_attesters_of` already reads (free SynapticLink-derived
attestation, and costed `AttestationGrant`-derived vouching), now paired
with each edge's own creation timestamp, through the same bounded,
cycle-safe recursive shape `count_attestations_pure` already uses
(`MAX_ATTESTATION_SEARCH_NODES` visit cap, a `visited` set as both cycle
guard and cap). Each attestation's contribution to the final weight is
its own age-decayed strength (`epoch_decay_factor`), multiplied by
`transitivity_decay` once per hop crossed to reach it — computed on
request, for one caller-named root set, never stored.

**What this is not, stated precisely, because "MeritRank-inspired" reads
as a stronger claim than the code supports.** Three divergences, none of
which is a bug in what was built, all of which matter to anyone reading
the label rather than the function:

1. **No connectivity decay** (§2). What shipped keeps one of the two
   mechanisms the paper credits with Sybil tolerance, drops the other,
   and adds the one the paper says *reduces* it. So this has MeritRank's
   shape without the property MeritRank exists to provide. That is
   survivable only because nothing here claims Sybil resistance —
   this codebase treats that as an open problem addressed nowhere
   (README §2.3), and `get_attestation_weight` is not an attempt at it.

   > ⛔ **STALE AS A STATEMENT OF THE TREE, CORRECTED 2026-12-13. The
   > sentence above is still true of `WeightedAttestationPolicy`, which is
   > what this section documents — but it has been read since as *this
   > project has no cluster-detection mechanism*, and that is no longer
   > the case. THE MECHANISM WAS BUILT TWICE, INDEPENDENTLY, AND THE
   > FIRST FORM WAS REFUTED BY MEASUREMENT.**
   >
   > **`docs/open-work.md` row 1.45 built the rootless reader's number as
   > a CONDUCTANCE CUT** — which is connectivity decay's stated property,
   > *a tightly-clustered group weakly connected to the rest of the graph* —
   > **and found two holes in it the same day.** φ **plateaus**: 5.0e-1 at
   > 2 keys, then **flat 1.26e-3 from 50 keys to 1000**, because the
   > normalisation divides by `min(vol(S), vol(V∖S))`, so the signal stops
   > sharpening exactly when the swarm gets large. And a **bare chain holds
   > a clique's weight while reading ~8× better connected** — the attacker's
   > cheapest structure was also its least visible.
   >
   > **Row 1.51 replaced it with VERTEX-DISJOINT PATHS from the reader's
   > roots, and that count has neither property, measured:** voices equal
   > the captured-edge count **exactly** (1→1, 2→2, 4→4), **invariant in
   > swarm size** (2, 10, 100, 500 keys identical, where φ swings 500×) and
   > **invariant in internal shape** (complete = path, where φ differs up to
   > 16×). The bound is **Menger and nothing new** — every path from the
   > reader's roots into a swarm passes through one of the real accounts the
   > attacker captured, so `voices(S) ≤ |C|` whatever the swarm's size and
   > however it is wired; and the maximum equals the minimum vertex cut, so
   > the number doubles as *the smallest set of accounts whose removal would
   > silence this region.* **Built as `scripts/independent-voices.mjs`, 8
   > selftest arms in CI, no graph library and no conductor.**
   >
   > ⛔ **THREE LIMITS TRAVEL WITH IT AND ARE NOT CLOSED BY THIS NOTE.**
   > The count is anchor-free about *how many* voices and *which accounts*
   > carry them — **which one is honest still needs a root** (Theorem U).
   > A captured **hub** is ONE voice but still carries **16.66×** the weight
   > of a random capture (row 1.44), so **voices and weight answer different
   > questions and must never be substituted for one another.** And an
   > honest minority behind two bridges **reads identically** to a swarm
   > behind two. It is a **report, never a gate.**
   >
   > ✅ **RESOLVED THE SAME DAY BY READING THE PAPER AT SOURCE, AND IT
   > RESOLVES AGAINST THE FIRST HALF OF THIS NOTE.** The block above
   > originally left a conditional — *if the estimator is a normalised cut,
   > 1.45 priced it; if it is a path count, 1.45 does not reach it* — and
   > the answer is the second. **arXiv 2207.09950 v2 (21 Apr 2025) defines
   > local node connectivity `κ(i,j)` as *"the minimum number of nodes
   > (excluding i and j) whose removal would disconnect i from j"* and, in
   > the same sentence, *"equivalently, κ(i,j) is the maximum number of
   > node-independent paths between i and j"*.** That is row 1.51's
   > quantity, with Menger stated by the authors, motivated by
   > **cut-vertices** where 1.51 motivates it by the accounts whose removal
   > silences a region.
   >
   > ⛔ **SO THE HONEST ACCOUNT IS NOT A GAP AND NOT A NOVELTY — IT IS A
   > CONVERGENCE, AND IT IS A BETTER RESULT THAN EITHER.** 1.45 refuted the
   > **conductance form this tree invented**, which the paper never
   > proposed; 1.51 then re-derived, from that measured failure, the form
   > the paper already had. **Row 1.51 carries the three differences
   > measured against the text** — the paper uses κ only through an
   > indicator (`(1−β)` applied when `κ(i,j) ≤ t`, with **t fixed at 1 in
   > every experiment**) where 1.51 reports the integer; the paper
   > **estimates** κ by random walks because computing it directly *"can be
   > computationally intensive for large networks"* where
   > `independent-voices.mjs` computes it exactly; and the paper makes it a
   > **penalty on a score**, which Invariant #1 forbids here, so the same
   > number is a report and never a gate.
   >
   > ⛔ **VERSION, BECAUSE IT CHANGES WHAT "THE PAPER SAYS" MEANS:** the
   > reading above is **v2, 21 Apr 2025**. §2 of this brief cites
   > **BRAINS 2022**, so the earlier reading was of v1 and any claim
   > sourced to §2 alone should be re-checked against v2 before it is
   > quoted outward.
2. **Not normalized.** MeritRank is random-walk/PageRank-derived and
   yields a normalized distribution. `compute_attestation_weight` is an
   unnormalized additive sum over decayed path products, so an agent
   with fifty attesters simply scores higher, without bound. It is a
   decayed reachability sum, not a MeritRank score.
3. **Order-dependent.** The `visited` set is inserted into before
   recursing and never unwound, so the first path to reach a node claims
   it and every other path through that node contributes zero. Inherited
   from `count_attestations_pure`, where it is harmless — a binary
   "are there N distinct attesters" question doesn't care about order.
   Summing weights does: the result depends on link iteration order,
   which is exactly what a PageRank-family algorithm is defined to avoid.
   Reusing the existing walk's shape carried over a cycle guard whose
   semantics don't survive the change from counting to weighting.

The honest description of what `get_attestation_weight` computes is a
caller-scoped, age- and distance-decayed reachability sum over the
attestation graph. That is a reasonable thing to offer, and it satisfies
Invariant #1 by construction. It is not MeritRank, and the two should
not be conflated when deciding whether some future mechanism can lean on
it for Sybil tolerance — it cannot.

**Verification status, since this differs from the rest of §4:**
`compute_attestation_weight` is covered by unit tests over an in-memory
fixture graph (§7) and has **never been exercised against a real
conductor** — unlike the credit flow, whose live pass found three
defects unit tests could not (§7.1). Nothing here has been run against
real DHT data.

**Deliberately not built:** anything resembling a single number attached
to an agent that means the same thing to every caller — that is precisely
what Invariant #1 forbids, and precisely what SourceCred/EigenTrust's own
canonical-score designs are. `get_attestation_weight` means something
only relative to the `roots`/decay parameters the specific caller passed
in, exactly like `is_agent_attested` already does for the binary version.

### 4.5 Honesty layer — unchanged

Correlative Witness stays exactly as it was — a non-binding witness
record, never an enforceable contract. Nothing in this pass touched it.

---

## 5. Explicit exclusions — guardrails carried forward

The original research (not repeated in full here) investigated a real
person's OpenZoo ecosystem for design patterns and found real, useful
engineering alongside content that must never be reintroduced. Restated
because a future session that only sees "biosignalling-inspired design"
without this context could otherwise reintroduce it:

1. **No project token, no external tradable asset, ever, as a required
   gate for participation.** Everything runs on the internal mutual-
   credit ledger built in this pass.
2. **No recursive/percentage-cascading revenue share of any kind.**
   Burning credit to extend your own friction ceiling is a one-time,
   bounded, self-directed spend — never a payout that flows to a third
   party by virtue of who introduced whom.
3. **No autonomous agent with standing financial, credential, or
   social-account access instructed to run without human checkpoints.**
4. **No metering-circumvention or traffic-interception tooling**, for
   this protocol's own inference use or anyone else's product.
5. **No claim of legal enforceability for any external correlation** —
   Correlative Witness stays a witness, never a contract.
6. **No canonical, comparative reputation or balance ranking of any
   kind** (Invariant #1, §3) — new for this pass specifically, since
   none of the research sources that motivated §1–5 above raised this
   risk the way SourceCred/EigenTrust's own designs directly do.

### 5.1 On the metaphor's authority, and the one tension it creates

The biological metaphor earned real credit in this work: it *predicted*
the currency layer's failure. Energy is local, what crosses a membrane
is signal, and the layer that made energy itself transferable is the one
that broke. That is a genuine diagnostic result, not decoration.

It is also exactly the point at which a metaphor becomes dangerous,
because the next move — letting it *propose* a mechanism rather than
rule one out — is how the burn tier happened in the first place. SWO's
burn-to-deploy is an Arbitrum L3 pattern that was applied here by
analogy, and unwinding it took the better part of this document. **The
metaphor has earned the right to rule things out. It has not earned the
right to specify anything.** Every removal recorded here was licensed by
empirical harm, with the metaphor only setting direction; that split
should hold.

**The concrete test case, recorded because a future session will hit
it.** The purinergic story is sharper than "ATP becomes signal." Once
outside the cell, ATP is enzymatically degraded *as it travels* — CD39
hydrolyses ATP→ADP→AMP, CD73 converts AMP→adenosine — and adenosine acts
on an entirely different receptor family (P1, not P2), with effects that
often **oppose** ATP's: pro-inflammatory ATP becomes immunosuppressive
adenosine. So the biological signal does not merely fade with distance
and time. It *inverts*.

This protocol deliberately has **no inverting signal.** The "synaptic
plasticity" roadmap item (README §9) considered exactly that — an
explicit "this doesn't resonate" link, the LTD-like inverse of
`reinforce_synaptic_link` — and rejected it: wired into the same
effective-conductance computation, it would function as a disguised
downvote on a critique's *strength* rather than its *content*, which is
the canonical comparative signal Invariant #1 rules out. The typed
`Critique` mechanism is this protocol's answer to "I disagree"
(Invariant #4: every critique is typed, never flattened to a single
bit), and a second untyped one-bit channel that also moves a number
would undercut it.

So biology inverts and this protocol refuses to. **That tension is
recorded as an observation and is explicitly not a reason to revisit the
decision.** The refusal was reasoned from an invariant; a biological
analogy does not override an invariant, and noticing a correspondence is
not evidence for building one. Anyone who arrives here reasoning "the
biology says signals invert, so we should have a negative signal" has
made precisely the move this section exists to prevent — and would owe,
at minimum, the independent Invariant #1 analysis that README §9 already
says such a revisit would require.

---

## 6. What was researched and deliberately NOT built this pass

### 6.1 Circles-style multi-hop atomic payment routing

Circles' pathfinder (§2) routes a payment transitively through chains of
existing trust/credit relationships — real, live, capacity-bounded by
construction. Not built here because atomic settlement across more than
two parties, on a substrate with no global consensus, is its own hard
distributed-systems problem: Holochain's countersigning (§4.2) gives a
real, correct two-party atomic commit, but chaining several such commits
into one atomic multi-hop transfer needs its own protocol (something in
the shape of a hashed-timelock relay) that wasn't attempted. What's
built handles direct bilateral transfers correctly; multi-hop transitive
settlement is a real, well-scoped future increment, not a silent gap.

### 6.2 hREA integration

A real, existing, multi-year Holochain hApp for REA/ValueFlows economic
coordination, explicitly built for mutual-credit networks, running on
this project's exact stack. Not integrated this pass because doing so
properly means either becoming a multi-DNA hApp with cross-DNA bridge
calls to hREA's own DNAs, or vendoring/depending on hREA's zome crates
directly inside this project's existing zomes (which they aren't
designed for — they're built to run as their own DNA) — a materially
larger architectural commitment than what this pass's `MutualCreditTransfer`
/`CreditBurn` addition required, and disproportionate to the actual gap
being closed. Worth a dedicated scoping spike of its own before deciding,
not a default "wire it in" pass — specifically worth checking whether
hREA already has its own answer to the countersigning/double-commit
problem §4.2 solved here, since if so that's a real argument for
migrating onto it later rather than maintaining a parallel
implementation.

### 6.3 Physarum flux-coupled decay refinement

`decay_factor`/`compute_effective_conductance` (§4.1, Phase 1, already
shipped and untouched by this pass) use pure elapsed-time half-life
decay. Physarum polycephalum's real, published tube-adaptation model
(`dD/dt = f(flow) − decay·D`) couples decay rate to current traversal
load — a link under active use would decay slower, an idle one faster,
closer to real vascular/slime-mold adaptation. This is a refinement to
already-working Phase 1 code, not part of the credit/burn layer this
pass actually needed to build, and touching tested, shipped decay math
without a specific need to was avoided on purpose. Named here as a real,
scoped follow-on rather than silently dropped.

---

## 7. Verification status

**Verified live, against a real conductor with two real agents.**
`scripts/live-verify/credit-transfer.mjs` drives the complete flow
against an `hc sandbox` conductor hosting two agents of this DNA:
a plain, non-countersigned commit is rejected by DHT-side validation;
the real propose → accept (both sides) → exchange responses → finalize
(both sides) → index → `get_credit_balance` round trip succeeds; and a
single-signer `CreditBurn` debits the balance. All checks pass.
Countersigning needs both signers reachable on the same network, which
two cells of one DNA on one conductor already are — so unlike
federation's own two-sandbox verification, this deliberately uses one
conductor and two agents rather than two conductors.

Concretely, the live pass ends with agent 1 at a balance of `-10`, agent
2 at `+10` from a countersigned transfer neither could have committed
alone, and agent 1 at `-13` after burning 3.

### 7.1 What the live pass found — three real defects unit tests could not

This section is the most useful thing in this document, so it is kept in
full rather than folded into a changelog. Everything below passed
`cargo check`, `cargo build` for `wasm32-unknown-unknown`, and 96 unit
tests, in the state described by an earlier version of §4.2 that
asserted the mechanism worked.

1. **`create_entry` can never produce a countersigned entry.** The
   original `finalize_credit_transfer` took only the transfer payload
   and called `create_entry`, on the stated reasoning that "HDK
   recognizes the already-accepted session for that entry's hash" and
   that "`CreateInput` carries no countersigning field." Both halves are
   false. `CreateInput.entry` is a full `Entry`, whose `CounterSign`
   variant is exactly the field claimed not to exist, and the app must
   build it: collect every party's signed `PreflightResponse`, assemble
   a `CounterSigningSessionData`, wrap the app bytes in
   `Entry::CounterSign`, and commit via `create`. What actually happened
   live is worth stating precisely, because it is the failure mode a
   test suite is least likely to model: the commit *succeeded* as a
   plain single-signer entry, and was then caught by this DNA's own
   integrity `validate`. The countersigning requirement held. The
   mechanism meant to satisfy it never ran.
2. **A chain in a countersigning session accepts the session entry and
   nothing else.** `finalize_credit_transfer` also wrote its own
   `AgentToCreditTransfer` index link, which fails with "Attempted to
   write anything other than the countersigning session entry at the
   same time as the session entry." Split into `link_credit_transfer`,
   called once the session releases the chain (§4.2).
3. **`to_app_option` silently drops countersigned entries.** It matches
   `Entry::App` alone and returns `Ok(None)` — not an error — for
   `Entry::CounterSign`. With defects 1 and 2 fixed, transfers committed
   and validated correctly and *every balance still read exactly 0*,
   indistinguishable from an agent who had never transacted. Fixed with
   the `transfer_from_record` helper (§4.2).

The through-line: all three defects live precisely where this codebase's
pure, host-call-free unit tests cannot reach — in what the *host* does
with an entry, not in what the app computes. The unit tests covering
decay math and validation content were correct, passing, and blind to
all three, and the earlier version of this document called the
countersigning flow this pass's "highest-risk, most novel piece" while
recording it as built. It was the right risk call; the fix was to go run
it.

The rest of this section describes the unit-test coverage, which stands
unchanged.

**Compiled and unit-tested, and now also run through a real `hc`
conductor.**
`cargo check`/`cargo build`/`cargo test --lib` all pass clean, both
zomes, both natively and for `wasm32-unknown-unknown`. 22 new unit tests
(13 coordinator: `credit_decay_factor`/`epoch_decay_factor`'s decay math,
`compute_attestation_weight`'s weighted walk against an in-memory fixture
graph mirroring `count_attestations_pure`'s own test shape; 9 integrity:
`validate_credit_transfer`/`validate_credit_burn`'s content checks
against a fixture `Create` action) join the 74 that already existed
(64 coordinator + 10 integrity before this pass) — 96 total, all passing.

This is real coverage of the pure logic, and §7.1 is the standing
evidence for what it does not cover.

### 7.2 The burn-extension tier is unreachable — found by verifying it

The `SynapticLink` burn-extension path (§4.3) has now also been driven
live, by `scripts/live-verify/burn-friction.mjs`. It does not work as
this document described it, for a structural reason that no amount of
testing the mechanism itself would have surfaced — the mechanism is
correct; nothing can reach it.

`create_critique` is the only caller of `create_synaptic_link`, so a
`SynapticLink` can only ever be created alongside a `Critique` entry.
Both carry a 20-per-hour budget, and a single `create_critique` call
advances both, so the two saturate on the same call. But
`create_critique` checks the *Critique* budget first, and the Critique
budget is a hard 20 with no burn tier of its own. The `SynapticLink`
burn tier begins at exactly 20 — precisely the count at which creating
another Critique has already become impossible.

Measured live, against a clean conductor: 20 critiques succeed, creating
20 `SynapticLink`s. The 21st is refused by the Critique budget, not the
`SynapticLink` one. Burning 50 credit tagged `burn_friction` — ten times
the 5.0 the 21st link would cost — changes nothing: the 21st critique is
refused again, by the same Critique budget, with the same message.

**So the 20–29 tier and its `CREDIT_PER_EXTRA_ACTION` price cannot be
reached through this zome's API by any sequence of calls, paid or
unpaid. Burning credit buys an agent nothing they can spend.** §4.3's
claim that the two-tier design is "now actually enforced" is true and
was the wrong thing to check: enforcement was never the weak point.

This does **not** make the integrity-side burn check pointless, and the
distinction is worth stating precisely rather than collapsing into "dead
code." That check still governs a client that hand-crafts `SynapticLink`
`CreateLink` actions without going through `create_critique` — exactly
the bypassing client DHT-side validation exists for. But such a link is
a `SynapticLink` attached to no `Critique`, which under §2.13's own
definition (a critique's target → that critique) has no meaning in this
protocol. The enforcement is real; what it governs is the creation of
structurally meaningless links. The *feature* — buy headroom, then use
it — is unreachable.

**Decision: the tier was dropped** (§4.3). Four options were weighed and
they were not equivalent:

1. Give `Critique` creation its own burn tier — makes the feature
   reachable, but extends credit-buys-throughput to entry creation,
   which needs its own Invariant #1 analysis.
2. Lower the `SynapticLink` free tier below 20 so the paid tier opens
   before the Critique cap closes.
3. Drop the tier.
4. Keep it as bypass-only DHT enforcement and document it as such.

Option 2 was rejected outright on inspection: because the Critique cap
of 20 is what actually binds, lowering the free tier cannot give anyone
a single extra link. It can only move part of the existing free
allowance behind a paywall — a *subtractive* change presented as a
feature, and directly against this codebase's repeated, deliberate
stance that participation is made accountable rather than costly.
Option 1 is the additive shape of the same idea and remains available
later, but shares option 4's blocker.

That blocker decided it: every option that keeps or extends the tier
assumes a burn is a cost, and it isn't. No balance check was implemented
(§4.2's KNOWN GAP — and note that gap was narrower than first recorded),
so a burn is free to issue — verified accidentally by this very test, which took an agent
from a balance of `0` to `-50` with nothing objecting. Keeping the tier
therefore preserved a ten-link loophole for the only party able to reach
it while offering honest agents nothing. Option 3 is strictly stricter
against that party and removes two constants and a burn-summing chain
scan from each zome.

The idea is deferred, not abandoned: §8's per-pair credit limits are the
prerequisite, and option 1 is the shape to revisit once burns cost
something.

---

## 8. What remains open

**Everything this section previously listed is moot.** Its four items —
per-pair credit limits, finding the ledger a consumer, multi-hop
transitive settlement, and an hREA migration spike — were all work on or
around the mutual-credit ledger, which no longer exists. They are
recorded here as closed-by-removal rather than deleted, so that a reader
who remembers them knows they were answered rather than forgotten.

Both items below are now decided. Neither was currency work, and neither
needed building:

1. ~~**The claim/critique friction asymmetry.**~~ **Decided: not a
   defect, left unchanged.** `create_claim` carries no friction while
   `Critique` is capped at 20 per hour, which was recorded here as
   "the protocol rate-limits disagreement but not assertion" — a true
   description carrying a false implication. Investigating the
   mechanism rather than the description showed a consistent rule
   underneath: **friction applies to acts that write onto a base
   another agent owns, or that move a signal shared between agents, and
   to nothing else.**

   Every frictioned act qualifies. `Critique` and `AntibodyPattern`
   attach to someone else's target; `SynapticLink` does the same while
   carrying conductance; `Reinforcement` moves a conductance value
   others read; `AttestationGrant` writes about another agent into a
   membrane's trust graph. Every unfrictioned act — `Claim`, `Mew`,
   `Retraction`, `Constitution`, `Evidence` — only extends its own
   author's anchor. `Critique`'s cap exists explicitly to close a
   bypass of `SynapticLink`'s (its own section comment says so: every
   critique creates a conductance edge), never as a judgement that
   critique is costlier speech.

   That rule is Invariant #2 — no imposition — expressed as rate
   limits, and it is already applied consistently. Capping claims would
   break it, and would rate-limit the generative act this protocol most
   wants abundant, to address a flood nobody has reported on a network
   nobody has deployed. **Residual acknowledged:** claim-flooding is
   possible and would pollute the unfiltered `get_claims_by_domain`
   listing. If that ever matters, the correct shape is a read-layer
   lens there — the containment strategy README §2.3 already describes
   for floods generally — not friction on `create_claim`.

2. ~~**Whether burst tolerance is wanted.**~~ **Decided: no, and the
   premise was wrong.** This item claimed rolling-window caps "bound
   burst and sustained throughput at the same number." They do not.
   `count_recent_actions_since_checkpoint` counts matching actions at or
   after `window_start` and rejects at the limit, so **an agent may
   already spend all 20 in a single second** and then go quiet. Burst is
   fully available today.

   What a token bucket with capacity above its refill rate would
   actually add is *banking*: accumulating unused allowance across
   windows so that a later single hour can exceed 20. That is not a
   neutral convenience — **it is the flooder's pattern.** Idle quietly,
   accumulate, dump at once. The one behaviour the change enables is the
   one a flood limit exists to prevent, and it belongs to the same
   family as the substitutability that ruled out unified capacity (§7.2
   / status banner): an agent converting inactivity into extra reach on
   someone else's surface.

   It would also cost a data-model change. Sound banking needs carried
   per-agent state — each action recording its post-spend bucket level,
   validated inductively against the previous one, the same technique
   §4.2 identifies for the balance fix — which is DNA-breaking across
   four budgets in two zomes. Against that, if a cap ever genuinely felt
   tight, **raising a constant is one line.** Twenty thoughtful
   critiques in an hour is roughly one every three minutes, already past
   plausible sustained output, and no one has reported hitting any cap.

**Nothing in this document is now open.** Both items resolved the same
way and for the same reason: investigating the mechanism rather than the
description showed the existing design was already correct, and in both
cases the description was what needed fixing. Item 1 turned an apparent
defect into a rule worth stating and keeping; item 2 turned a claimed
limitation into a property the current design already has, plus one it
deliberately should not.

That is the lesson the rest of this document exists to record, arrived
at from the other direction: the discipline that stops a mechanism being
built without a felt need also, applied honestly, keeps finding that the
felt need is not there.
