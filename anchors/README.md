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
| Status | **PENDING** — see below |

Built **live from the conductor**, not from the exported snapshot, and the two
agreed on the root.

Four independent calendars accepted it — `alice`, `bob`, `catallaxy`,
`eternitywall` — so no single calendar operator has to be trusted.

⛔ **A PENDING CALENDAR PROMISE IS NOT BITCOIN INCLUSION.** Until the
calendars' transaction confirms, this proof commits to nothing on-chain. To
complete it, once confirmed (typically hours):

```
ots upgrade anchors/epoch-2026-12-09-morphogenesis.bin.ots
ots verify  anchors/epoch-2026-12-09-morphogenesis.bin.ots
```

Then **keep the upgraded `.ots`** — it is the half that verifies against
Bitcoin alone, with no calendar in the path.

## 2026-12-10-identity — 1 claim (the key binding)

| | |
|---|---|
| Merkle root | `ef2e299bd047577fbd83e843f3cbbca50ec89167fac7962ce60a7d615f7d9ae8` |
| Anchored payload (36 B) | `455245436e1c4ef4ba180ff80fc09a7ad8dc1be498060da064a1f09a76085bc7c929e283` |
| SHA-256 of that payload | `7e936354a6bbe14d65d028e7a5681b1624cee3a7b1105efeb70caf0bd2c246aa` |
| Stamped | **2026-12-10**, OpenTimestamps, four independent calendars |
| Status | **PENDING** — `ots upgrade` once the calendars' transaction confirms |

The claim it commits to is the post-quantum **key binding** (entry
`uhCEkuH0Md4T0Y-7l0t9o9eYPoq2sXiopXyfX1HjOjom3BBSGuyrd`, domain `identity`),
which carries an SLH-DSA public key and a signature over the agent key; the
Holochain action publishing it supplies the Ed25519 half.

✅ **STAMPED 2026-12-10 — the deadline is closed.** The binding is now witnessed,
and the witness is the half that cannot be obtained later.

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

## Files

- `*.json` — the epoch: the sorted entry hashes it commits to
- `*.bin` — the exact 36 bytes that were published
- `*.bin.ots` — the OpenTimestamps proof (upgrade it once confirmed)
- `*.evidence.json` — root, per-claim Merkle paths, and what it does not prove

Regenerate or verify any of it with `scripts/anchoring/stamp-epoch.mjs`.
