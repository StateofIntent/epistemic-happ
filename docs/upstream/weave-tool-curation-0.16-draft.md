# Draft: weave-tool-curation submission (0.16 line) — DRAFTED, NOT SENT

**Status 2026-12-07: draft only. H sends; upstream filing is H's.** Blocked on a
released `.webhapp` artifact (see "Build rule" — the pinned recipe, not a dev
build) and on Moss 0.16 reaching an official release (the `0.16/` curation
lists are provisional and say so in their own README).

## Where this goes

A PR to `lightningrodlabs/weave-tool-curation`, editing
`0.16/modify/tool-list-0.16.ts`, then `npm run write-lists` and `npm run test`
in that directory (their own instructions, `0.16/README.md`). The generated
lists deploy to `https://lightningrodlabs.org/weave-tool-curation/0.16/…` and
populate Moss 0.16's Tool Library.

## The entry (sketch for `tool-list-0.16.ts`)

- `id`: `epistemic-resonance` — and `versionBranch` starts at the protocol's
  breaking line (versions in one branch are assumed compatible; our own
  `breakingVersion` discipline maps onto this: a seed-breaking release is a NEW
  `versionBranch`, never a version appended to the old one).
- `title`: Epistemic Resonance
- `.webhapp` URL: a GitHub Release asset on `StateofIntent/epistemic-happ` —
  MUST be a release URL, never a branch artifact (the list stores hashes; a
  mutable URL whose content drifts from its hash bricks installs).
- hashes: computed with **`weave hash-webhapp [version] [webhapp]`**
  (`@theweave/cli`) — their README is explicit that a manual sha256 may NOT
  match what Moss computes; the webhapp, happ and UI hashes are stored in each
  group's DNA so members can verify they installed the same Tool.

### Description (their enforced shape: `## Overview` + `## Features`, level-2 only)

```markdown
## Overview

A protocol for claims that can be disagreed with. Publish a claim, file a
typed critique against it, retract by naming a replacement — nothing can be
deleted, and no global score exists anywhere. Weight is per-reader: your
chosen roots vouch, vouches carry a conserved share, and the same claim can
weigh differently through different readers' lenses.

## Features

- Claims, typed critiques, and retractions that name their replacements
- No score, ranking or total — reader-relative weighing only
- Claims and critiques appear in Moss's create menu; claims are linkable
  assets from other Tools
- Critique notices arrive in the group's Activity Feed (never a badge or dot)

## Status

Experimental. The DNA may still change; groups should expect to upgrade
together across breaking versions.
```

### Changelog (first entry; no headings, their rule)

```
First release packaged as a Weave Tool, for Moss 0.16 (@theweave/api
0.7.0-rc.5, @holochain/client 0.21.0 (overridden tree-wide; 0.21.1+ breaks against the 0.7.0 conductor), Holochain 0.7). New network: this is the
first Tool-distributed line, compatible with no earlier distribution's DHT.
```

## Build rule (⛔ before any URL goes in the entry)

The listed `.webhapp` is group-installed and hash-verified per group member.
**The DNA hash is a function of source AND compiler AND home-prefix**
(`dna-hash-is-not-a-function-of-the-source`): the artifact must come from the
pinned release recipe, its DNA hash checked with `hc dna hash` against the
intended line before `weave hash-webhapp` is run, and the release tagged. A
dev-built webhapp listed here would hand every installing group a fork.

## Root-bootstrapping rule (recorded with the entry so the UI work inherits it)

Group co-membership may SUGGEST roots in the lens builder; it must NEVER
default them. A Moss group's member list as a default root set is a shared
root list — the monoculture, with carry-over now proved exactly linear in
overlap (row 8.133) — and item 674 names every shared default a residual
throne. Outbreeding comes from members who sit in multiple groups, not from
the group itself.
