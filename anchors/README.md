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

## Files

- `*.json` — the epoch: the sorted entry hashes it commits to
- `*.bin` — the exact 36 bytes that were published
- `*.bin.ots` — the OpenTimestamps proof (upgrade it once confirmed)
- `*.evidence.json` — root, per-claim Merkle paths, and what it does not prove

Regenerate or verify any of it with `scripts/anchoring/stamp-epoch.mjs`.
