# SSTorytime local instance tooling

This directory resolves the four remaining `README.md` §9 Phase 2 checklist
items: a per-agent local SSTorytime instance, an N4L ingestion pipeline, the
graph visualization server, and cone-path navigation. All four turn out to be
mostly a deployment/wiring problem, not new algorithm or rendering code —
SSTorytime (Mark Burgess' reference implementation, see `README.md` §2.2)
already ships a real N4L compiler, an HTTP graph browser, and a cone-path
solver. What was missing was the glue connecting this repo's
`n4l/arrows-epistemic.sst` vocabulary and exported data to that toolchain,
and scripts to stand it up repeatably.

## Prerequisites

- `go` — https://go.dev/dl/
- A PostgreSQL server this agent controls (`psql` on `PATH`)
- `openssl` — for the visualization server's self-signed TLS cert

None of these are installed by these scripts — that's a real system-level
decision this project leaves to the operator, same as `README.md` §6.1's own
prerequisites list.

## Usage

```bash
# One-time (or after a version bump) — clone+build SSTorytime, merge our
# arrow vocabulary, create the sstoryline role/db if they don't exist yet.
sstorytime/setup.sh

# Load an N4L export into the local instance. Try the committed fixture
# first — it's the exact sample verified against the real N4L binary in
# README.md §5.2, so this proves the pipeline works without needing a live
# Holochain conductor.
sstorytime/ingest.sh sstorytime/fixtures/sample_export.n4l

# Visualize the ingested graph (§9's "3D graph visualization" — see the
# comment at the top of serve.sh for what "3D" actually refers to here).
sstorytime/serve.sh
# then open https://localhost:8443/ (self-signed cert warning is expected)

# Navigate a cone path between two ingested nodes (§9's "Local cone paths
# navigation"). -begin/-end match via full-text search against node text —
# use a short keyword, not the full sentence a node actually contains
# (confirmed directly: a full-sentence match silently fails at node lookup).
sstorytime/cone-path.sh -chapter "epistemic export" -begin "pelvic" -end "fascial"
```

## Ingesting real Holochain-exported data

Everything above is verified against `fixtures/sample_export.n4l`, a fixed
sample — not a live Holochain conductor. To ingest real data: call the
coordinator zome's `export_to_n4l` (see `README.md` §5.3) against a running
`hc` conductor, save its return string to a `.n4l` file, and pass that file
to `ingest.sh` instead of the fixture. That step needs the Holochain
toolchain (`hc` CLI, a running conductor) installed and working, which is a
separate, heavier prerequisite this pass deliberately did not take on — see
`README.md` §9 for that as its own open item.

## What's gitignored

`sstorytime/.local/` — the cloned SSTorytime source, built binaries, merged
config, and generated TLS cert. All rebuildable from `setup.sh`; nothing in
there is meant to be committed.

## §11 Decay: the count-driven clearance pass

`scripts/n4l-decay.mjs` is the immune-clearance half of the N4L corpus. It
deletes nothing. It decides, **at read time**, which notes are still reinforced
and writes `n4l/biology-distillation.n4l` — the surviving spine plus a derived
story composed from the source's own `(concludes)` sentences.

    node scripts/n4l-decay.mjs              report + regenerate the distillation
    node scripts/n4l-decay.mjs --dry        report only
    node scripts/n4l-decay.mjs --selftest   prove both arms of the filter can fire

Two signals, both exact integers, because a count is comparable between readers
and a tuned weight is not (open-work 8.61) and individuation never licenses a
magnitude (8.65): **reinforcement**, how many awake notes cite this one, and
**persistence**, how many committed revisions it has appeared in. Read-time and
not write-time for the same reason `get_effective_conductance` is (row 3.8:
reader-local dormancy, not removal).

**Clearance propagates.** Support from a cleared note is withdrawn, iterated to a
fixed point. This was a correction, and the measurement that forced it is worth
keeping: before propagation the derived story was 27 sentences at `MIN_CITES` of
1, 3 and 8 alike — a filter whose output does not move is decoration. With
propagation it is 11 at 1 and 3 at 2, and the self-supporting core runs
841 → 556 → 248 → 32 → 0 as the bar rises from 0 to 4.

Thresholds (`DECAY_MIN_CITES`, `DECAY_MIN_REVISIONS`, `DECAY_LOAD_BEARING`,
`DECAY_REINFORCED`) are **declared, not derived**, stated in one place, and never
tuned to make the output a pleasing length.

The after-image is the git diff: the findings files are generated, so the
history carries what each revision changed. The hand-written `@e_s_story` in
`n4l/ecm-synthesis.n4l` is marked superseded rather than removed.

## §12 The Object, as a runnable model

`scripts/the-object-model.mjs` implements the formalism from
`the-object.html` — a constructible sheaf of ℝ⁺-torsors over a stratified
boundary-cost axis — and runs its two stated tests against the N4L corpus.

    node scripts/the-object-model.mjs              everything
    node scripts/the-object-model.mjs --controls    synthetic calibration only
    node scripts/the-object-model.mjs --selftest    assert the score discriminates

**Read the header before reading a number.** The Object's tests are for
*biological* networks weighted by measured affinity. This repository holds a
*citation* graph. Running them here tests the instrument, not biology, and
nothing it prints is evidence about individuation in tissue. What the corpus
uniquely supplies is a **ground truth** the biological substrates do not: 116
specmap notes with 8 declared scale levels, never shown to the filtration.

### What running it established

| | outcome |
| --- | --- |
| Test 1, walls | **Not readable.** The score separates hierarchy from continuum at the controls' default density, and does **not** separate at the corpus's own density (avg degree 5.35 vs 14.85). Reported as unreadable rather than as the `CONTINUUM` it would otherwise print. |
| Ground truth | **ARI = −0.001.** The citation graph does not recover the declared scale ladder. Expected: notes cite by argument, not by scale. |
| Test 2, section | **Not runnable.** 7 of 841 notes carry both a unit-bearing length and a verdict; every stratum has n ≤ 3 against the ~300 pairs The Object's own power calculation requires. |
| The flow | Runs. 841 → 442 → 64 nodes in 2 coarse-grainings, long bars 378 → 271. |

### Six defects the data found, each fixed in place

1. **The weight was a function of the topology.** Cost was
   `1/(1+multiplicity+shared neighbours)`, so the block score — whose whole job
   is to check weights *against* topology — had no independent signal and
   collapsed under 3% contamination exactly like the statistic it replaces.
   Cost is now multiplicity only.
2. **Plain single linkage chains.** A handful of spurious strong edges fuses
   every tier, after which every weak edge is trivially "inside".
3. **Bridge removal does not reach a multi-edge intrusion.** 3% of 552 edges is
   ~17 edges over four tier-pairs, so two or three join each pair and none is a
   bridge. Only a **per-edge support filter** (≥ 2 shared neighbours) works.
4. **A degenerate null is not a huge z.** The first run printed
   `z = −905882352941.2` — a division by a zero sd, reported as overwhelming
   significance.
5. **"3% contamination" was implemented as 3% of cross *pairs***, which on 4×24
   nodes means 104 spurious edges against 552 real ones — a different graph, not
   a contaminated one.
6. **The separation test could pass vacuously.** At `SUPPORT=5` it reported
   SEPARATED on bands of −0.004…−0.001 against 0.000…0.000. It now requires a
   real gap *and* hierarchies actually scoring negative, and checks both
   densities.

The block score is a **reimplementation from The Object's prose description**,
so its absolute values are not comparable to the bands quoted on that page.
That is why the controls are mandatory rather than decorative.

### §12.1 Threshold robustness, and the root cause of Test 1's failure

`plateauFraction` adds The Object's third test — sweep the cut, ask whether the
count moves. It is the one coupling that survives refusing to merge an
agent-based model into the object: stratified adhesion gives module counts
1018/1018/1018 across three cuts (0.0% spread) against a flat control's
434/123/86 (162.5%), so **individuation structure buys a well-defined count,
not a precise one**.

It has a precondition of its own, measured here. With plain single-linkage
components it does **not** discriminate (clean hierarchy plateaus over 0.18 of
the sweep against a continuum's 0.08; a 3% contaminated hierarchy overlaps
outright). It separates only with bridges dropped and two shared neighbours
required per edge — the same repair the block score needs. Both statistics need
it or neither works. Even repaired, the gaps here are 0.04 dense and 0.09 sparse,
both under the declared 0.10 margin, so the script still calls it not separated.
That margin was **not** lowered to make the result pass.

**And the root cause of Test 1's unreadability is not density.** The filtration
axis takes **two values** on this corpus — 96.6% of pairs at multiplicity 1,
3.4% at 2. A filtration over two values is not a filtration; there is one
threshold and nothing to sweep. Density was the symptom. This is the more useful
diagnosis because a weight with range is obtainable (relation-type cost, context
overlap, co-citation counts) where density is not.

**`--selftest` now tests the instrument, not the substrate.** The first version
required the controls to separate at *both* densities and so reported a correct
implementation as failing on an unsuitable corpus. Those are two different
claims. The exit code tracks whether the implementation discriminates on
calibrated controls; substrate readability is printed as a finding either way.
