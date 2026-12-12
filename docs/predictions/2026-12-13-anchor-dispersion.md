# Pre-registration — anchor dispersion against the window it would anchor

Row **8.93** names this measurement and does not take it: *"an anchor's own
dispersion must beat the requirement it anchors. A rate-limit window needs an
edge good to well inside 3600 s, which NTP meets with room to spare and a
public-chain timestamp may not — and neither has been measured here, so this
row names the measurement rather than taking the repair."*

Row **8.93's `[D]` is H's and is NOT touched by this.** Ranking §5.22's three
repairs is a decision; measuring whether a candidate anchor can even carry the
requirement is not. Nothing in `dna/` changes either way.

## The requirement, read from the zome and not from prose (8.117)

`CRITIQUE_WINDOW_SECS_VALIDATION = 3600` in `dna/integrity/src/lib.rs:1687`,
and the same 3600 appears for the antibody-pattern and synaptic-link windows.
A rate limit counts actions inside a window whose edge is placed by a
timestamp, so **the anchor must localise an event to well inside 3600 s.**

## Hypotheses, written before the numbers

- **H1 — Bitcoin fails on GRANULARITY.** A chain timestamp localises an event
  only to the block it lands in. Predicted mean inter-block interval ~600 s on
  the observed sample, so the resolution is of the same order as the window.
  **Falsified if** the observed mean is under 60 s (a 60× margin).
- **H2 — Bitcoin fails on PERMITTED SKEW, and by RULE rather than by luck.**
  Consensus permits a block timestamp up to **+7200 s** ahead of
  network-adjusted time, and requires only that it exceed the median of the
  previous 11 blocks (MTP) — so it may also run *backwards* against its own
  predecessor. **Falsified if** either bound is under 3600 s.
- **H3 — NTP clears it by orders of magnitude.** **Falsified if** NTP's own
  carried dispersion can exceed 3600 s in normal operation.
- **H4 — the two failures are INDEPENDENT.** Fixing granularity (wait for
  confirmations) does not fix skew, and vice versa. **Falsified if** either
  bound implies the other.

## What this CANNOT measure here, stated before running

- **NTP's achieved dispersion on the pilot's machines.** Not measured; no
  reading was taken. H3 rests on the protocol's own bound, not on a sample.
- **A large Bitcoin block sample.** There is no node and no network here
  (see `anchors-are-in-bitcoin`), so the empirical side is **5 blocks from
  the two anchors this repository already holds** — reported with its size,
  never as an estimate of the distribution.
- **Whether a repair should be adopted.** That is 8.93's `[D]`.

## The decisive form

H2 is a statement about what the rules PERMIT and needs no sample at all; a
sample can only show what happened. If H2 holds, the verdict does not depend
on the 5-block sample, and the sample is corroboration rather than evidence.
