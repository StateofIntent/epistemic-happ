# Anchors — externally witnessed checkpoints of this network's corpus

⛔ **What an anchor proves, and the half it cannot:** that these exact entry
hashes existed **no later than** a publicly witnessed Bitcoin block. It can
never prove they did not exist *before* — that is an absence, and no commitment
scheme witnesses one. It says nothing about whether a claim is true, who
authored it, or whether the anchoring chain can be rewritten.

**Why it exists.** Time-of-existence is the one quantity this protocol cannot
fix for itself: an entry's own timestamp is author-set, and SPEC §5.22 records
that no validation rule can repair that (`hdi` has no `sys_time`). So the
reference is **donated** from outside — which is exactly what the frame says a
system must do with a value it cannot generate internally. It does **not**
violate Invariant 1: the value is external rather than internal, and it orders
*existence*, not merit.

⛔ **Anchor proofs are EVIDENCE, never validation.** The integrity zome cannot
see an outside chain and must not pretend to.

## 2026-12-09-morphogenesis — 12 claims

| | |
|---|---|
| Merkle root | `d4c66b9619a000e1ba38c8304ca511cb50b06eaf10e1b7b2899f4dcddb6facfc` |
| Anchored payload (36 B) | `45524543325499ee7962ae02d7fb16b7c860e44b22f8571a3cb74a7445fe47b2d3481e5e` |
| SHA-256 of that payload | `0e49fda966491b9de837cc9a5d7e213f6dbbb44040a1ccd5ca60b567fccbc5e2` |
| Stamped | 2026-12-09, OpenTimestamps |
| Status | ✅ **IN BITCOIN** — blocks 979441, 979445, 979452, 979463 |

Built **live from the conductor**, not from the exported snapshot, and the two
agreed on the root.

Four independent calendars accepted it — `alice`, `bob`, `catallaxy`,
`eternitywall` — so no single calendar operator has to be trusted.

✅ **UPGRADED AND IN BITCOIN, 2026-12-10.** All four calendars returned real
attestations (`ots upgrade`, ~18 hours after stamping), and the committed
`.ots` is now the half that verifies against Bitcoin alone with no calendar in
the path. The four blocks are independent of each other: the earliest is the
one that bounds the time, the other three are redundancy against a single
calendar operator.

| Block | Merkle root | Block time (UTC) |
|---|---|---|
| 979441 | `8865549bfb79508792aa7cee89412626c86caad752f8b5a0f3a959efcb5cc53d` | 2026-12-09 15:59:33 |
| 979445 | `c273c0dbffe90abb710dff1b1844ef28406981e87da47527cdb696095c132ea5` | 2026-12-09 16:32:35 |
| 979452 | `9a6e466dcbf532c1add54f4bf5a97929e18a91c4cd2a2821220fa0c4238d21c1` | 2026-12-09 17:44:55 |
| 979463 | `e2879ff1a35f1734ebdd089eb0a172a1e5c909a7690616c95519dfe60c3b65b3` | 2026-12-09 19:38:40 |

So: **these 12 entry hashes existed no later than 2026-12-09 15:59:33 UTC.**

⛔ **The upgraded proof still carries its four PENDING attestations beside the
Bitcoin ones** — `ots upgrade` adds, it does not replace. A proof listing four
pending calendars is therefore *not* evidence that it is still pending, and
anything reporting these counts has to say which is which.

## 2026-12-10-identity — 1 claim (the key binding)

| | |
|---|---|
| Merkle root | `ef2e299bd047577fbd83e843f3cbbca50ec89167fac7962ce60a7d615f7d9ae8` |
| Anchored payload (36 B) | `455245436e1c4ef4ba180ff80fc09a7ad8dc1be498060da064a1f09a76085bc7c929e283` |
| SHA-256 of that payload | `7e936354a6bbe14d65d028e7a5681b1624cee3a7b1105efeb70caf0bd2c246aa` |
| Stamped | **2026-12-10**, OpenTimestamps, four independent calendars |
| Status | ✅ **IN BITCOIN** — blocks 979445, 979452, 979463, 979503 |

The claim it commits to is the post-quantum **key binding** (entry
`uhCEkuH0Md4T0Y-7l0t9o9eYPoq2sXiopXyfX1HjOjom3BBSGuyrd`, domain `identity`),
which carries an SLH-DSA public key and a signature over the agent key; the
Holochain action publishing it supplies the Ed25519 half.

✅ **IN BITCOIN, 2026-12-10 — the deadline is closed, and now by a block rather
than by a promise.** The earliest attesting block is **979445**, mined
**2026-12-09 16:32:35 UTC**, so the binding existed no later than that.

| Block | Merkle root | Block time (UTC) |
|---|---|---|
| 979445 | `c273c0dbffe90abb710dff1b1844ef28406981e87da47527cdb696095c132ea5` | 2026-12-09 16:32:35 |
| 979452 | `9a6e466dcbf532c1add54f4bf5a97929e18a91c4cd2a2821220fa0c4238d21c1` | 2026-12-09 17:44:55 |
| 979463 | `e2879ff1a35f1734ebdd089eb0a172a1e5c909a7690616c95519dfe60c3b65b3` | 2026-12-09 19:38:40 |
| 979503 | `1b933b4aa720d3b5d2d2522370eb78f198afb6836b40486eb880797a8d777e6d` | 2026-12-10 03:44:40 |

⛔ Three of these blocks (979445, 979452, 979463) attest to **both** epochs,
because the calendars aggregate many stamps into one transaction. That is
normal and costs nothing: each epoch's own Merkle path from its payload to the
block root is separate, and each is in its own proof.

**What exactly this witnesses, and why the entry hash is enough.** `Claim.author`
is a field **of the entry**, so it is inside the entry hash; and `validate_claim`
refuses any claim whose author differs from the action's author, so that field
cannot lie. The anchored hash therefore commits to **(agent, post-quantum key)**
as an inseparable pair. That is precisely the fact that gets contested once
Ed25519 breaks — *which PQ key did this agent claim, and when*. A forger can mint
a rival binding naming their own key; what they cannot do is obtain an **early
anchor** for it.

⛔ The Ed25519 signature lives on the ACTION, not the entry, so it is not inside
what was anchored. That is fine and is the point: the action signature is what
makes the binding authentic *now*, and the anchor is what makes it *early*.
Neither alone is sufficient; together they are.

## Epoch signatures

The morphogenesis evidence bundle now carries a `pq_signature`: **one**
SLH-DSA signature over the 36-byte anchored payload, covering all 12 entries.
Signing the root rather than each entry keeps the cost flat — 7,856 bytes
whether the epoch holds 12 claims or 100 — and per-claim authorship is still
recovered through the Merkle path, which is what the tree is for. Verify with:

```
node scripts/anchoring/pq-identity.mjs verify-epoch anchors/<epoch>.evidence.json
```

## Verifying any of this, with no client and no Bitcoin node

⛔ **`ots verify` could not be run on this machine, and that is a finding
rather than an inconvenience.** The OpenTimestamps client (v0.8.0) verifies by
talking to a local `bitcoind` over RPC and has no fallback, so with no node it
exits 1 having checked nothing. The point of an anchor is that *others* can
check it — the same objection that decided the PQ signature choice, where a
scheme is weakened by a verifier nobody has. So the dependency was deleted:

```
node scripts/anchoring/verify-anchor.mjs anchors/<epoch>.bin.ots \
     --payload anchors/<epoch>.bin            # offline: parse and replay
node scripts/anchoring/verify-anchor.mjs anchors/<epoch>.bin.ots \
     --payload anchors/<epoch>.bin --blocks   # plus the block lookup
```

That script parses the proof and replays its operations itself. It needs no
`ots` client, no node, and for the offline half no network at all.

**The two halves have different trust models and are reported apart:**

1. **Offline, no trust required.** Parse the proof, replay its operations, and
   derive the `(block height, Merkle root)` pairs — plus the binding that
   matters most: the proof carries the sha256 of the file it stamps, and if
   that is not the sha256 of *our* 36 bytes the proof is about something else.
   This is where the cryptography is, and it is checkable by anyone offline.
2. **The block lookup — external, and named rather than trusted.** Each
   derived root is compared against the real block header. Here that was done
   against **blockstream.info and mempool.space**, which agreed on every block
   hash and every Merkle root for all eight attestations; a disagreement
   between sources is a refusal, never a majority vote. ⛔ A reader with their
   own node should use it instead. Two public explorers are weaker evidence
   than one `getblock`, and the bundles say so in their own `block_confirmation`
   field.

Cross-checked against the reference implementation: this parser and the Python
`opentimestamps` library independently produce the same four heights and the
same four Merkle roots for each epoch.

`scripts/anchoring/verify-anchor.mjs <evidence.json> --against-bundle` is the
CI gate: it re-derives each bundle's recorded attestations **from the proof
itself**, offline, so the written record can never drift from the proof it
describes. Probed against four tampering cases (a height moved by one, a root
altered by one nibble, the payload bytes swapped, an attestation invented) —
each one reds it.

## Files

- `*.json` — the epoch: the sorted entry hashes it commits to
- `*.bin` — the exact 36 bytes that were published
- `*.bin.ots` — the OpenTimestamps proof, **upgraded**: it carries the Bitcoin
  block attestations and verifies with no calendar in the path
- `*.evidence.json` — root, per-claim Merkle paths, and what it does not prove

Regenerate or verify any of it with `scripts/anchoring/stamp-epoch.mjs`.
