# Post-quantum attribution and hash-anchoring, under the frame

*Written 2026-12-09, after the Volume II capstone (§11.338–§11.360) landed and
after StaccOverflow's Triple Node material and his four direct answers on the
quantum question. This is the design, the frame's reading of it, and what is
already built.*

⛔ **NOTHING HERE IS SENT, AND SENDING IS NOT MINE TO DO.** The aichat relay is
HELD; the standing rule routes nothing to his stacks; the rule never to touch
Qwencoin/FUN tokens is untouched by anything below. **No money is spent by any
part of this design** — the one anchoring service it names is free.

## 0. What he actually said, and what is measured here

His four answers are unusually clean and the scope discipline is his own:

| his statement | reading |
|---|---|
| *"the current Schnorr spend path is BIP340/secp256k1. The hash circuit doesn't protect those keys from Shor"* | **conceded outright.** The weights work was never a signature defence |
| *"There's no post-quantum spend path in this release"* | SLH-DSA / ML-DSA would be separate work |
| *"The receipt commitment is hash-based. The chains still have their own signatures and finality rules"* | the honest scope: **the receipt is the quantum-resistant part, not the chain** |
| *"Hashes bind the bytes. An anchor gives you evidence those bytes existed by a particular checkpoint. Neither by itself proves who signed them, that an RPC told the truth, or that nobody can rewrite the anchor chain"* | this is the whole discipline in three clauses, and it is the same one this protocol runs on |
| *"the shipped batch CLI doesn't take arbitrary leaves... I'm building a separate hApp-entry mode so app claims can't be mislabeled as node-verified chain data"* | **the right call**, and the same principle as this protocol's typed evidence |
| Regtest anchors only; no mainnet anchor broadcast; EVM *"finalized"* is the provider's word | his own limits, stated unprompted |

Measured independently here, 2026-12-09, against the public repository: **no
post-quantum cryptography exists in it** — code search returns 0 for
`post-quantum`, `dilithium`, `falcon`, `sphincs`, `kyber`; `quantum` returns 2,
both in unrelated files. Signatures are secp256k1, exactly as he says. His
account and the repository agree, which is the second time a `[U]` claim of his
has matched something measured here.

**One independent agreement worth recording:** his synthetic 4,096-leaf test
reports a **12-hash membership path**. The implementation built here (§4) gives
a 12-step path for 4,096 leaves, arrived at from the tree construction rather
than from his figure. Same number, two implementations.

## 0b. ⛔ SUPERSEDED SAME DAY — he had already built it, and read-at-source found it

**Measured 2026-12-09 after §4 was written**, from `staccDOTsol/triple-node`.
Two statements above are now false and are corrected rather than removed:

- **The hApp-entry mode exists.** A whole `happ/` kit — `HAPP.md`, `happ.mjs`,
  `happ_key_binding_demo.mjs`, `test_happ.mjs`, a regtest harness — in a
  **separate HAP1 format**, reserved away from the node-observation CLI exactly
  as he said it would be.
- **He has anchored on mainnet.** The same synthetic 36-byte HAP1 checkpoint on
  **Bitcoin via OpenTimestamps (block 979,368)**, **Bitcoin directly by OP_RETURN
  (block 979,376, 200 sats)**, **Qwencoin mainnet (block 17,728)**, Solana
  mainnet and Arbitrum One.

**The §3 ordering is unchanged and he does the same thing independently** —
Bitcoin *and* Qwencoin, evidence separately typed, with his own warning that a
pending calendar promise is not Bitcoin inclusion.

**And he reached, independently, the two things this document treats as its
own:** *"Checkpoint the binding first. An independently witnessed date and
trusted agent key are what distinguish a pre-break binding from one fabricated
after a break"* — the key-binding deadline of §5; and *"a timestamp is an upper
bound ... not an exact wall-clock timestamp or proof of the claim's truth"* —
§2's direction. Two implementations, two derivations, the same answers.

### What reading his `batch.py` found, and both are ours to fix

⛔ **His construction is better than ours in two places and both are now
adopted** (`scripts/anchoring/epoch-commitment.mjs`, 25 probes):

1. **He anchors a domain-tagged preimage binding the LEAF COUNT, not a bare
   root** — `"TripleNode/batch/v1\0" || network || uint32be(count) || root`,
   published as `"TNB1" || sha256(preimage)`, which is where the 36 bytes come
   from. Ours anchored a bare root. Now ours binds a tag, the network and the
   count too, with a probe that forces the collision case rather than arguing it
   away.
2. **He sorts leaves**, so a root is independent of assembly order and two
   honest assemblers of the same set agree. Ours committed insertion order,
   which is the weaker default for an epoch whose completeness is not claimed
   anyway.

⛔ **And the question this document was going to put to him was already answered
in his own source** — his odd-node branch *does* duplicate the last hash, and the
CVE is closed three independent ways: distinct-leaf enforcement, a verifier
`require(s == d, "noncanonical odd-node path")`, and the leaf count inside the
anchored preimage. Asking it would have cost standing, which is exactly what the
outreach rule warns about. Read the source first; it was public the whole time.

**On the PQ choice his kit is now the reference:** ML-DSA-65 (3,309 bytes)
shipped, ML-DSA-44 (2,420) and SLH-DSA named, with *"profile the DHT storage
cost before choosing"* and *"keep PQ keys in a separate protected signer, not in
DHT entries."* H's open decision has an implementation to measure against.

**His own open question is the one we are best placed to answer**, and it is
§2's result pointed at his design: *"a root proves membership, not epoch
completeness; specify how clients discover competing roots and omitted
claims."* **Completeness is an absence, so no commitment can witness it.** The
answer is to stop trying to prove it and make competing roots first-class
comparable claims — which is what this protocol already is.

## 1. The frame's reading: an anchor is a DONATED reference

This is the part the frame contributes, and it is not decoration — it decides
the design.

Volume II §11.349's unified expression says a system has a **base** of
everything relational and dimensionless, which it can store, copy, check and
share, and a **fibre** of what the relations leave open — and **a point in the
fibre can only be donated from outside**. Theorem U (§11.350) puts the same
thing in M-Set: an internal, canonical, unmovable value is a *global point*, an
unanchored object has none, and *"donation is an element from outside M's
action."*

**Time-of-existence is a fibre coordinate for this protocol, and we have the
measurement to prove it.** An entry's own timestamp is author-set: the
clock-skew-reveal defect (SPEC §5.22, reproduced twice) showed a conductor's
clock moved backwards makes an expired commitment revealable, and that it
**cannot be fixed by a validation rule at all**, because `hdi` has no `sys_time`
— validation must be deterministic. Every repair the spec lists *names a clock*.
That is precisely a quantity the system cannot fix internally and can only
receive from outside.

So hash-anchoring is not a bolt-on. It is the frame's own prescription for a
fibre coordinate: **stop trying to generate the reference and accept a donated
one**, with the donor named in the open.

**And this is why anchoring does not violate Invariant 1.** A reader might
reasonably object that a public timestamp is a canonical ordering, which this
protocol refuses. It is not, for two separable reasons: the value is **external**
rather than internal, which is exactly what U1 permits a system to hold; and it
orders **existence**, not merit — it says *these bytes were here by then* and
nothing about whether a claim is good, who should be believed, or how anything
ranks. The refusal in Invariant 1 is of a canonical judgement, not of a clock.

## 2. ⛔ The one direction it proves — and the symmetric claim it cannot make

**This is the correctness point that governs everything else, and it is easy to
get backwards because both directions read alike in prose.**

An anchor proves bytes existed **no later than** checkpoint H. It cannot prove
bytes **did not exist before** H — that is an absence, and no commitment scheme
can witness one.

The consequences split cleanly:

- ✅ **The quantum use case needs exactly the direction anchoring gives.** "This
  entry existed while the old signature scheme was still sound" is an upper
  bound on creation time, which is what a hash commitment delivers. The design
  below is therefore sound for its stated purpose.
- ⛔ **Deadline enforcement needs the other direction, so anchoring does NOT
  close SPEC §5.22's gap**, and nothing here reopens the decision taken
  2026-10-19 not to audit foresight commitments. An anchor sitting beside a
  backdated reveal is *consistent with* the backdating; it refutes nothing. The
  only thing that would refute it is the absence of an earlier anchor, which is
  unprovable.

That distinction is written into the code and into every artifact it emits, so a
proof that outlives this repository still carries its own scope.

⛔ A related boundary from §5.22 that must hold: **anchor proofs are evidence, never
validation.** The integrity zome cannot see an outside chain and must not pretend
to; and the spec's own warning about what would reopen the clock decision — *any
surface that grants this timestamp authority* — applies here in full. An anchor
may inform a reader. It may not gate a write, weight a voice, or order a feed
(Invariant 1, row 1.39).

## 3. The no-gate theorem decides the anchor ordering

Volume II §11.357, reproduced in this repository: at equilibrium — nothing
spent, no sustained flow — **nothing rectifies, leads, senses, or responds
one-way**, and that holds even for an observer who sees only part of the system.
One-wayness is bought with continuous expenditure.

Applied to "where should a root be anchored", this turns a matter of taste into
a derivation. **The security of an inclusion proof is the dissipation standing
behind the chain that holds it.**

- **Bitcoin** spends energy continuously and irreversibly, and no key-minting
  resets it. It is the strongest available donor of this exact quantity.
- **Qwencoin today** is, by his own statement, regtest-only with no mainnet
  anchor broadcast, and (from his earlier thread) has had periods with a single
  machine mining. A chain near that state is near equilibrium, and the theorem
  says a near-equilibrium gate rectifies nearly nothing. This is not a criticism
  of the design — it is the correct reading of a beta network, and he says the
  same thing in plainer words.

**So the ordering is Bitcoin first and Qwencoin second, as an independent
witness, never as the sole one** — and that ordering is derived rather than
preferred. Dual-anchoring is strictly better than either alone for the frame's
own reason: two donors with uncorrelated failure modes, which is the same
two-peg argument the read page already makes about static-versus-live hosting.

**OpenTimestamps is the free Bitcoin path and it changes nothing structurally.**
Bitcoin does not carry the literal 32 bytes; a calendar aggregates many
submissions into one tree and commits that root, and the `.ots` file holds the
path from our bytes to it. Two honest consequences: a fresh stamp is *pending*
until the calendar's transaction confirms, so the completed proof must be fetched
and kept; and the calendars are an operator in the path, which is why they are
named and why several are used.

## 4. ✅ What is built, today, and it needed nobody's permission

`scripts/anchoring/epoch-commitment.mjs` — the pure core, **18 probes green**,
no network, no keys, no money, no dependency on him or on anything being
decided. It computes a deterministic Merkle commitment over an epoch's entry
hashes and verifies membership proofs against the root alone.

**⛔ The leaf is the entry hash, and that deletes the hardest requirement.**
Every anchoring design has a canonical-bytes problem: a record must serialise to
identical bytes every time or proofs break *silently*. This repository has the
scar that proves the hazard — the DNA hash is not a function of the source, and
53 lines of **comments** once forked the network. **We do not have that problem,
because Holochain is content-addressed**: the entry hash *is* the canonical
digest, computed by the host, identical for every agent holding it. So a leaf is
the entry hash and **nothing is re-serialised at all**. This is the one place
where the protocol's own architecture makes a standard hard problem disappear,
and it should be said to him, because his design advice assumed the general case.

The construction, with the reasons:

- **SHA-256, binary, domain-separated** — leaves hashed under a `0x00` prefix and
  internal nodes under `0x01`, so no leaf can ever be read as an internal node.
  Checked in the selftest, not asserted.
- **An odd node is PROMOTED, never duplicated.** Duplicating the last hash is the
  Bitcoin Merkle flaw (CVE-2012-2459), where two distinct trees share a root. The
  selftest proves a 3-leaf tree and a 4-leaf tree with a duplicated last entry
  give **different** roots.
- **Order is part of the commitment** and is preserved as supplied, never sorted —
  sorting would silently change the root for the same set. The proof carries
  left/right bits so a verifier never needs the ordering rule.
- **An empty epoch has no commitment** (`null`), which is distinct from a
  commitment to nothing.
- **Every emitted artifact states its own scope** — a `does_not_prove` list
  travels with the root.

Run against the real published corpus (the 12 claims on the public read page):

```
epoch 2026-12-09-morphogenesis: 12 entries
  root b9c42cb497688e1085526f4151b45a840d902ceb6719d3b4c1cb8c2227fbbba4
```

## 5. The design, and which parts are blocked on whom

His point 5 is a good design and this adopts most of it, with the frame's
amendments marked.

| step | status |
|---|---|
| Canonical record bytes | ✅ **not needed** — the entry hash is already the canonical digest (§4). His advice assumed a general app; ours is content-addressed |
| Merkle root per epoch | ✅ **BUILT**, 18 probes |
| Membership proofs kept per entry | ✅ **BUILT** |
| Stamp the root with OpenTimestamps, upgrade once confirmed, keep the `.ots` | ✅ **TOOLING BUILT** (`scripts/anchoring/stamp-epoch.mjs`, 12 probes) — ⛔ **dry run by default; the stamp itself is one unrun command awaiting H**, see §7b |
| Anchor proofs stored as **evidence entries**, never validation | ⬜ design settled (§2), entry type not written |
| Dual-anchor the same root into Qwencoin | ⛔ **blocked on him**: the hApp-entry mode is unbuilt, and the mainnet path is unproven by his own statement. Bitcoin first regardless (§3) |
| PQ-sign each entry at the app layer | ⛔ **H's decision** — see below |
| Key-binding entry signed by both the Ed25519 agent key and the PQ key, anchored first | ⛔ **the ordering constraint is real**: it must be anchored while Ed25519 is still sound, or it proves nothing later. This is the one item with a deadline nobody controls |

**The PQ signature decision, stated as a trade rather than a recommendation to
skip:** ML-DSA signatures run ~2.4 KB; SLH-DSA ~8–50 KB but rests only on hash
functions, which is the conservative choice. **Every entry is replicated across
the DHT**, so this is a bandwidth-and-storage decision for every participant,
not only the author — which is the sort of cost this project has a rule about
paying visibly. And Holochain's keystore (Lair) holds Ed25519, not PQ keys, so a
second store is required with all the custody questions that implies.

⛔ **The honest sequencing point:** the key-binding entry is the only piece with
a real deadline, and it is cheap. Everything else can wait for evidence; that one
cannot, because its whole value is being witnessed *before* the scheme it binds
is broken.

## 7b. The anchor is ready to be taken, and one command is deliberately unrun

`scripts/anchoring/stamp-epoch.mjs` completes the chain: it assembles an epoch,
writes the exact bytes, and drives the OpenTimestamps client. **Everything
except the irreversible step has been run.**

⛔ **DRY RUN IS THE DEFAULT AND `--stamp` IS THE ONLY WAY PAST IT.** Stamping
submits a hash to public calendars that aggregate it into a Bitcoin
transaction: permanent, public, and there is no unstamp. A tool that can do an
irreversible thing on its default path will eventually do it by accident.

**What has been verified, without publishing anything:**

- The real corpus assembles. The 12 published claims give Merkle root
  `d4c66b96…` and the 36-byte payload `45524543 3254…`.
- **All 12 membership proofs verify against that root**, the payload recomputes
  from root + leaf count alone, and a claim from outside the epoch is rejected.
- The client wiring works: `ots` was invoked, its error on a missing proof file
  was captured into the evidence bundle as `unverified` rather than crashing.
- Leaves are **sorted at this layer**, so two people assembling the same epoch
  get the same root — adopted from his `batch.py`. The primitive still commits
  to the order it is given; the policy lives here, and the selftest proves two
  orderings agree.
- A duplicate entry hash is **refused**, not silently de-duplicated: a quiet
  drop hides the upstream bug that produced it.

**What publishing would disclose, stated before rather than after:** the
payload is 36 bytes — a tag plus a SHA-256 over (domain tag ‖ network ‖ leaf
count ‖ root). No claim text, no author key, no recoverable entry hash. An
observer learns that *somebody anchored an epoch of 12 entries, and when*. The
count is in there deliberately — it is what makes two differently-sized epochs
anchor differently.

**The one command, and it has now been run:**

```
node scripts/anchoring/stamp-epoch.mjs <epoch.json> --stamp --ots <path-to-ots>
```

⛔ The client is **not** vendored and **not** installed by the script — it is an
operator-reviewed dependency on the path to a permanent public write, so
installing it is a separate, deliberate act (`pip install
opentimestamps-client` in a venv; v0.8.0).

✅ **DONE, AND CONFIRMED IN BITCOIN 2026-12-10** (row 7.57). Both epochs were
stamped, then `--upgrade`d ~18 hours later: all four calendars returned real
attestations on each, eight Bitcoin block-header attestations in total. The
morphogenesis epoch is in blocks 979441/979445/979452/979463 and the identity
binding in 979445/979452/979463/979503. **A pending calendar promise is not
Bitcoin inclusion** — his warning, carried inside the bundle itself — and it no
longer applies to either of these, though ⛔ the upgraded proofs still *list*
their pending calendars beside the Bitcoin ones, because `ots upgrade` adds
rather than replaces.

⛔ **VERIFICATION DOES NOT GO THROUGH `ots verify`, and that is a finding.**
The client verifies by talking to a local `bitcoind` over RPC and has no
fallback, so without a node it exits 1 having checked nothing — the same
verifier-availability objection that decided the post-quantum signature
choice, arriving in the tool that reads the evidence. Use instead:

```
node scripts/anchoring/verify-anchor.mjs anchors/<epoch>.bin.ots \
     --payload anchors/<epoch>.bin [--blocks]
```

which parses the proof and replays its operations in-process: no client, no
node, and for the offline half no network. See `anchors/README.md` for the two
halves of verification and their different trust models.

## 6. What the frame says about his receipt design

Three readings he may or may not find useful, each derived rather than offered
as opinion:

1. **Source / binding / inclusion is the right decomposition, and the frame
   names why.** Binding is a *digital* reference — bytes to digest, exactly
   copyable and checkable. Source is an *attestation*: "a node saw this" is a
   claim by whoever ran the node, and to everyone else it is `[U]`. Inclusion is
   a *donated* reference. Those are three different epistemic kinds, and his
   decision to let each fail separately is what keeps a correct hash of a lie
   from reading as a verified block. That test — *hash a lie correctly* — is the
   best single thing in the design.
2. **A receipt is an attestation, not a proof, and that is not a flaw.** It is
   the same shape as a claim in this protocol: checkable in its mechanics,
   unforced in its content. The right home for his receipts here is as **typed
   evidence** with the source check named, open to critique — which is what this
   protocol is for.
3. ⛔ **"The SHA-256 circuit lives in the model weights" is a mining claim, not a
   verification claim**, and he says as much (*"an ordinary SHA-256
   implementation can check the exact same bytes"*). The frame's Digital
   Reference Principle is what makes that separation load-bearing: a consensus
   digest must be bit-exact for every verifier, and ordinary SHA-256 is. If
   verification is ever pinned to a specific numeric path instead, **that
   implementation becomes a consensus rule and its version becomes a consensus
   parameter** — a silent-fork hazard, which is the worst kind, and the same
   lesson this repository learned from its own DNA hash.

## 7. The two questions worth asking him, if H ever sends anything

Both are short, neither requires him to accept the frame, and both are things
only he can answer:

1. **The exact byte layout of the 36-byte commitment, and the input format the
   hApp-entry mode will take.** Everything up to the Qwencoin anchor is built
   without it; the dual-anchor step needs it and nothing else does.
2. **Whether the hApp-entry mode will carry a provenance label distinguishing an
   app claim from a node-verified observation** — he says it will, and if that
   label is machine-readable it can be preserved as the evidence type here
   rather than re-derived.

⛔ Sending remains H's call, the relay remains HELD, and nothing in this design
requires a reply to proceed.
