# Rung (c): the live read surface — two designs, both built, neither chosen

*Built 2026-12-09 on H's instruction to build **both** designs so the choice can
be made later, and under his constraint: **no money spent yet.** Nothing here
costs anything to run locally, and the one paid component of either design is
left as a runbook he executes if and when he wants it.*

Rung (c) is the rung that **kills the snapshot staleness**. Today the public
page renders a static export and says so, with a date; a live surface answers
from a running conductor and the timestamp disappears. Both designs below do
that. They differ only in **where the conductor lives and who stands in front of
it**, and they share every component beneath that.

⛔ **No operator is written into any config as the default.** `--tunnel
<operator>` is a parameter; `/disclosure.json` reports whatever the running
process was told; the page renders whichever sentence is true. H's standing
instruction, 2026-12-09: concentration is the failure mode, so a provider does
not get to be a default.

## What both designs share, and all of it is measured

| component | state |
|---|---|
| `hc-http-gw` **v0.4.0** (the release pinning conductor 0.7.0) | built, at `~/epi-gateway/gw040` |
| `~/epi-gateway/start-gateway.sh` | reads the allowlist from the gate's own file at run time |
| `scripts/read-surface.mjs` | one origin: serves the page, proxies `/api/`, logs nothing |
| `dna/gateway-read-allowlist.json` | **59** read externs, each proven unable to reach a commit |
| `scripts/read-surface/systemd/*.service` | two user units, no root, linger-capable |

**Measured end to end, 2026-12-09, against the always-on pilot node:**

- `get_claims_by_domain` through the gateway: **200**, 42,613 bytes — the real
  corpus, from the durable node.
- The four refusals, probed rather than assumed: a write extern **403**
  (allowlist), `POST` to an allowed read **405** (method), an unknown app id
  **404** (app-id), a non-allowlisted read **403**. A defect in any one layer is
  covered by the others.
- Through the one-origin server on `:8081`: page **200**, `lens.js` **200**,
  proxied read **200**, a write through the proxy **403**,
  `/disclosure.json` → `{"tunnel":null}` — the honest answer when none is running.
- In a real browser against that stack: the claims render, **and the lens
  computes live** (`lens A: 1.000` per claim once a root is chosen).

⛔ **A blocker recorded in 7.46 is GONE and the row should be read with that in
mind.** That row's point (4) said the one always-on conductor held only
`epistemic-pilot-node` and the pilot DNA, *"so pointing the gateway at the
durable machine serves the wrong network."* It now also holds
**`epistemic-net-a`** on DNA `uhC0kLSWui…`, which is exactly the DNA the read
page defaults to — so the durable node serves the right network and the
gateway was pointed at it successfully. That was the real blocker and it has
dissolved without anybody closing it.

### The live lens reads `proven-empty` today — and it is a HOT-SWAP away, not a migration

The live lens asks the cell for `get_attestation_grants`. **The pilot node's
installed cell predates that extern**, so the call fails and the panel falls
back — correctly — to the proof that does not need it: zero members means no
possible granter, by the thirty-day tenure rule. The panel says *"proved, not
assumed"* and that is true.

⛔⛔ **AN EARLIER DRAFT OF THIS SECTION SAID THIS COULD ONLY BE FIXED BY
MIGRATING THE CORPUS TO A NEW DNA, AND THAT WAS WRONG.** Corrected 2026-12-09
against this repository's own `SECURITY.md`:

> *"Coordinator zomes are **not part of the DNA hash** and are hot-swappable
> (`SPEC.md` §11.1). So the integrity zome is the only trust boundary."*

`get_attestation_grants` is **coordinator-only** — that is stated in its own
commit, *"coordinator-only (NO FORK)"* — so it can be swapped into the running
cell through the admin API's `updateCoordinators`, **with the DNA hash
unchanged, the network unchanged, the twelve claims unchanged and nothing
republished.** There is no migration decision here at all.

**How the error was made, because the shape of it recurs.** The DNA-hash scar in
this tree is real and load-bearing — the hash is not a function of the source,
and 53 lines of comments once forked the network — but it governs **integrity**
changes. It was applied to a **coordinator** change, which it does not govern,
and the contradicting fact was in this repository's own security document and in
the extern's own commit message. A remembered hazard was reasoned from where a
written fact was available: the recurring failure this tree records as *read
before reporting*.

⛔ **WHAT THE SWAP ACTUALLY COSTS, STATED SO IT IS NOT UNDERSOLD.** The pilot
cell is many coordinator revisions behind, so a swap brings **every** coordinator
change since it was installed, not one extern — including the two-ratchet, which
deliberately changes read-layer conductance. That is probably what is wanted (a
node serving current reads), but it is a behavioural change to a durable service
and it is not "add one function."

⛔ **AND ROLLBACK IS NOT GUARANTEED TODAY**: the exact coordinator wasm currently
installed is inside the conductor's own database and is not on disk, so there is
no artifact to swap back to if the new one misbehaves. **That, and not the DNA
hash, is the real reason this waits for H** — and it is cheap to remove by
extracting or rebuilding the installed revision before swapping.

## Design A — the home node behind a tunnel

The conductor, the gateway and the page all run on this machine; something
terminates TLS in front and forwards to `:8080`.

**Build state: complete.** Install the two units, start them, and the surface is
live on localhost. Exposing it is one command with whatever tunnel you choose,
and the operator's name goes on the page from the process rather than from HTML.

```
cp scripts/read-surface/systemd/*.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now epistemic-gateway epistemic-read-surface
loginctl enable-linger $USER
```

Then, to expose it, restart the surface with `--tunnel <operator>` so the
disclosure is true, and point the tunnel at `127.0.0.1:8080`.

**What it costs:** nothing, if the tunnel is a free ephemeral one. **What it
spends instead:** your machine's uptime, and one operator who can see every
request — which is the concentration argument, and is why the page names them.

⛔ **The address dies with the process** on an ephemeral tunnel. 7.50 recorded a
hostname that was dead within the hour, which is why the *measurement* is the
artifact and the address never is.

## Design B — a second node, somewhere else

A second always-on conductor runs off-site, joined to the same network. It
**gossips** the corpus to itself — protocol-native replication, no tunnel home,
no proxy to this house — and the gateway and page run beside *it*.

**Why this is the better shape, derived rather than preferred:** it uses the
DHT's own redundancy instead of renting a CDN's. Your home machine stops being
the single origin and can be off. The remaining middleman is one provider you
chose, named in the disclosure, replaceable in an afternoon — and its failure
modes are uncorrelated with GitHub Pages', so the static snapshot and the live
read are two pegs rather than one.

**Build state: provable locally, and that is where it stops without a host.**
`scripts/network.sh` already brings up a multi-node network on this machine, so
the property that matters — *a second conductor serves a corpus it did not
author* — is demonstrable here with no spend. ⛔ **Do not join a throwaway node
to the real pilot network to try it**: genesis is a permanent write, and an
abandoned agent is a permanent member.

**The runbook, for whenever a host exists.** Provider-agnostic; every step is
H's to run.

1. Any small VM (~2 GB is ample; the pilot node idles near 100 MB).
2. Install Holochain 0.7.0 and **the released `.happ`** — ⛔ never rebuild from
   source on the host: a different compiler or path gives a different DNA hash
   and silently joins a different network.
3. Stand the node up on the pilot-node pattern: its own key, its own root, a
   systemd unit, linger on. ⛔ It **publishes nothing** and that is measured
   every run, exactly as `epistemic-pilot-node` is.
4. Copy the two unit files, pointing `ADMIN` at that node's admin port.
5. TLS from the host's own certificate (Let's Encrypt), on a domain you control.
   Start the surface with `--tunnel <provider>` so the page names whoever
   terminates it.
6. Point the page at it, or leave the static snapshot as the fallback — the
   page already prefers live and falls back by itself.

## How to choose, when the time comes

| | Design A | Design B |
|---|---|---|
| cost today | none | a VM |
| exposes your home IP / uptime | yes, unless a tunnel hides it | no |
| middleman | the tunnel operator | the VM provider |
| survives this machine being off | no | yes |
| redundancy | none — one origin | the DHT's own, two conductors |
| reversible | entirely | entirely, but a joined node is a permanent member |

**Neither is chosen here.** Both are built to the last step that costs nothing,
and the static snapshot keeps working either way — which is the property that
makes this a choice rather than a commitment.
