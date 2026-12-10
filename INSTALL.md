# Installing the Epistemic Resonance Protocol

This is for someone who wants to **run** it, not build it. If you want to work
on the code, read [README.md](README.md) §6 instead.

> ## ✅ THE PUBLISHED RELEASE NOW CARRIES THE PROTOCOL THIS REPOSITORY DESCRIBES
>
> *(If you are deciding whether to hand this to other people rather than to
> install it yourself, read [READINESS.md](READINESS.md) instead — it is one
> page and it answers that question directly.)*
>
> **`v0.3.8`, published 2026-12-11, is the one to install.** It carries
> `protocol_version: 11` — the version this repository actually describes,
> including SPEC.md §5.19's eighteen link validation rules, the refusal of
> entry updates, and all five autopoiesis stages. Building from source is not
> the only way to run the current protocol.
>
> ⛔ **ON macOS, UPDATES ARE BY HAND — PERMANENTLY, not temporarily.** The app
> may announce an update and the download may even finish; **the install is the
> part that cannot happen.** Measured on the shipped bundle: it carries no code
> signature seal, and macOS will only replace a running app with one satisfying
> the running app's signing identity. Treat any update notice as a prompt to
> come back and download the `.dmg` yourself. Windows and Linux auto-update
> normally. The detail is under *Updates on macOS are by hand* below.
>
> **WHAT `v0.3.8` ADDS, AND THE FIRST ITEM IS THE REASON TO TAKE IT.** The
> **default trust lens now counts direct attestation only.** The previous
> default counted one hop further than its own documentation said, and that hop
> could run through a link anybody can create for free: measured against
> synthetic attackers, **sixty of sixty passed at the old default and none at
> the new one.** ⛔ **It is the one change that does NOT arrive by installing
> over the top** — it lives in the coordinator, and an upgraded install keeps
> its existing coordinator, so a *fresh* install gets the new default and an
> upgraded one keeps the old walk until it is factory reset.
>
> The rest is interface and reaches an upgrade in place: **every claim on
> Browse says whether anyone has responded and what kind**, with no number
> (a count would sort a domain into much-argued-about and not); **"critique" is
> now "response"** for the two of five kinds that are not objections;
> **a small shape beside every agent name**, drawn from the key; **your own
> private names for other agents**, which stay in your browser and are never
> published; and the objection class on each critique. Plus a fix: the update
> dialog said *"about 194MB"* when the update was 2.7MB.
>
> **WHAT THE THREE RELEASES BEFORE IT ADDED**, all of it from the pilot's
> own reports: a **reply goes under the critique it answers**, and a critique
> can target another critique (`v0.3.5`); **you are told when somebody
> critiques your work** — opt-in, with no badge, count or ordering — and the
> app now says that **founding a domain is what makes it findable**
> (`v0.3.6`); and **every agent byline carries a two-word mnemonic derived
> from the key**, `folded-lantern · AbCd12…`, so two critiques by one person
> look alike and two by two people do not (`v0.3.7`). That last one was asked
> for three times by the same participant before it shipped.
>
> ⛔ **The version named here was `v0.3.4` until 2026-12-11, three releases
> stale (and `v0.3.7` for the few hours between that correction and 0.3.8's
> publish).** It is corrected rather than quietly updated because this file
> carries the one commitment made on 2026-10-25 — that the documentation tells
> the truth about what this does and does not do — and a stale install pointer
> is the simplest way to break it.
>
> **WHAT `v0.3.4` FIXES, AND IT IS THE FIRST RELEASE HERE CUT BECAUSE A
> PARTICIPANT ASKED FOR IT.** Four things, all reported in two messages on
> 2026-11-11 by the person who published the first critique on this protocol:
>
> - The Worldline tab's *Show what is in this window* button **opens the
>   records** instead of printing a count and discarding them. Their reading of
>   the button was right and the code's was wrong (open-work 6.17).
> - **A critique says who wrote it**, and says when the claim's own author is
>   the one answering. The byline leads to that agent's other claims, the way a
>   claim's byline already did. Before this, five people in one thread were five
>   blocks of text (6.18).
> - **Line breaks survive to the screen.** A claim or critique written as
>   paragraphs now reads as paragraphs — on the claim, the critique, a
>   retraction, a flag and an assessment's reasons (6.20).
> - **The box you write in grows to fit your draft**, so something permanent can
>   be read back before it is signed, capped so the button that signs it stays
>   on screen (6.20).
>
> **AND EVERY ONE OF THOSE REACHES AN UPGRADE IN PLACE, which is new here.**
> They are all UI, and the UI travels in the installer. The releases before this
> one each carried their headline fix in the coordinator, which an upgraded
> install keeps — see the upgrade note below, which for the first time is about
> something nobody complained about rather than about the main fix.
>
> **WHAT `v0.3.3` FIXED: a denominator that briefly under-counted your own
> newest commitment.** The foresight count is an enumeration of your source
> chain, which no client can skip. On a real multi-member network that chain is
> served by a remote authority, and the authority lags a write by about five
> seconds — so for those few seconds the count was SMALLER than your own index,
> at the one moment anyone looks: just after committing. It now prefers your own
> index whenever that index strictly contains what the authority served, and
> says which of the three sources answered. The screen no longer calls that case
> a floor, because a reader told to discount it would be discounting the
> commitment they had just made. Measured on a three-member network rather than
> reasoned about — open-work 1.25.
>
> **WHAT `v0.3.2` ADDED: the compose-time adversary.** Before you publish a
> claim, a model **on your own machine** reads the draft and says what it will
> be asked, while the objections are still free to answer. It writes nothing,
> is recorded nowhere, is attributed to nobody, and never appears beside a
> real critique — the objections exist only while the draft does. The draft
> does not leave your machine: the model is served locally, and the client
> refuses any endpoint that is not. **The ~2.1GB of weights are downloaded on
> first use rather than shipped in the installer**, so an install that never
> opens the compose form downloads nothing.
>
> **`v0.3.1`, `v0.3.2`, `v0.3.3` AND `v0.3.4` ARE PATCHES — so they behave
> unlike every bump before them.** All are the SAME network as `v0.3.0`: same
> `0.3.x` seed, same cell, same data directory, and the bundle's DNA hash is
> unchanged (verified identical across the releases by unpacking each artifact
> and hashing the DNA inside it, which is the only check that settles it). So a
> `v0.3.0`, `v0.3.1`, `v0.3.2` or `v0.3.3` install is not stranded and loses
> nothing by upgrading.
>
> **WHAT AN UPGRADE STILL DOES NOT GET — AND IN `v0.3.4` IT IS NO LONGER THE
> HEADLINE.** The app only installs the happ when there is no cell yet, so an
> upgraded install keeps its existing coordinator, and anything living there
> arrives only with a fresh install. In `v0.3.4` that is **one change nobody
> asked for**: an agent attesting themselves no longer counts. The four fixes
> above are all UI and all travel.
>
> **It was the other way round in every earlier patch, and those gaps persist
> on an upgraded install.** `v0.3.3`'s under-count fix is in the coordinator, so
> an install upgraded from `0.3.0`-`0.3.2` stops printing the word *floor* over
> a case that is not one while still counting from the authority's lagging view
> underneath — the wording improves and the number does not. `v0.3.2`'s
> coordinator addition, the denominator beside an assessment's past cone, is
> absent for the same reason and that line renders without its figure. **A
> fresh install gets all of it; if the foresight count is what you care about,
> install fresh. If what you want is the things a participant reported, an
> upgrade is enough.**
>
> **Upgrade anyway, and invitees should install `v0.3.4` rather than
> `v0.3.0`.** `v0.3.0` has no surface for publishing a promise: until item 6.7
> the only call to `publish_constitution` was inside the founding form, so the
> only way to promise anything was to found your own domain. The invitation
> asks every joiner for a published constitution, and on `v0.3.0` that ask is
> **unexecutable**. `v0.3.1` added a standalone *Your promises* section on the
> Domains tab, and `v0.3.2`, `v0.3.3` and `v0.3.4` carry it too.
>
> **Download the latest release and not `v0.2.0`.** `v0.2.0` (2026-10-12)
> carries `protocol_version: 9`; the integrity zome has forked twice since,
> so it is now two forks behind this repository rather than level with it.
> It remains available and it is not broken — it is an older network.
>
> **Every MINOR version is a different network, and always will be.** The DNA
> hash is computed over the integrity zome (README §11.1), so `0.1.x`, `0.2.x`
> and `0.3.x` are three separate DHTs and only peers sharing a hash gossip at
> all. **Auto-update will not move anyone across a minor** — electron-updater
> only offers semver-compatible releases, so anyone already running `0.1.x` or
> `0.2.x` must download `v0.3.4` by hand. They keep their old data directory;
> the versions install side by side.
>
> **A PATCH is the opposite case, and `v0.3.1` was the first one.** Within
> `0.3.x` the network, the seed and the data directory are identical, so
> auto-update *does* offer a newer patch to an older `0.3.x` install — it
> offered `v0.3.1` to `v0.3.0`, and offers `v0.3.4` to all four — and the upgrade
> happens in place, keeping the conductor, the keystore and the agent key.
> One thing it does not carry: the app installs the hApp only when the app id
> is absent, so an upgraded install runs the new UI against the
> already-installed coordinator. The new *Your promises* surface works
> regardless, because `publish_constitution` already existed in `v0.3.0`.
>
> **The hash in the release notes is the artifact's, not your cell's.** The
> desktop app installs the bundle with a network seed derived from its version
> (`Epistemic Resonance-0.3.x`), and the DNA hash covers that seed as well as
> the zome. So the cell any `0.3.x` install runs hashes to
> `uhC0kozxlYwR0REOn2iS4NswBOPzJ7I6kKsRV6o3WOEuoQOuEi-4o`, not to the
> `uhC0kb-i4…` the notes quote. Every desktop install derives the same seed, so
> they are all on one network — but a conductor you run yourself from this
> repository uses no seed and therefore **will not see desktop peers**, which
> looks exactly like broken propagation if you test one against the other.
>
> This notice has now been wrong in both directions, and the second way is the
> instructive one. For five weeks it told readers to download `v0.1.1` while
> describing a protocol that release did not implement. Then `v0.2.0` closed
> that gap and this notice was rewritten to say so — and stayed pointed at
> `v0.2.0` for a day after `v0.3.0` superseded it, because a release was cut
> and the file that tells strangers what to download was not re-read. The
> failure mode is permanent even though each particular wording is not, and §9
> treats a stale instruction as a defect rather than a detail.
>
> **AND IT HAPPENED A THIRD TIME, ON 2026-10-27.** `v0.3.1` was cut, published
> and installed on both machines while every line above still said `v0.3.0` —
> caught only because §1 was being read through before sending, and it told
> invitees to install the version on which its own central ask cannot be
> carried out. The prediction in the paragraph above is therefore no longer a
> prediction. **Cutting a release is not finished until this file and
> `docs/the-invitation.md` §1 name the new version.**
>
> **IT DID NOT HAPPEN A FOURTH TIME, ON 2026-11-02, AND THE REASON IS WORTH
> MORE THAN THE STREAK.** `v0.3.2` was cut and both files were updated in the
> same sitting — not because anybody remembered, but because the rule above
> was read off this file as part of doing the release rather than recalled
> afterwards. **NOR A FIFTH TIME, ON 2026-11-08**, for the same reason and with
> one addition: the sweep was run as `grep -rn '0\.3\.2'` across this file, the
> invitation, the README and READINESS rather than by reading for the headline,
> which is what turned up the nine references here against the one everybody
> would have looked at. The three failures were all the same shape: the version was
> bumped where the build reads it and nowhere a person reads it. **The fix
> that worked was treating this paragraph as a step.**
>
> **NOR A SIXTH TIME, ON 2026-11-11.** `grep -rn '0\.3\.3'` across the same four
> files returned **eleven** references — ten here and one in the invitation —
> against the single headline anybody would have checked. Six of them are
> history and were kept as history (*FIXES* became *FIXED*); the five that are
> instructions were followed, because naming a version and following it are
> different edits and this file has the scar to prove it.

## Running two installs side by side (for release step 3's "against that build")

**Established 2026-10-23 by inspecting and launching the real `v0.2.0`
artifact.** Release step 3 still carries the clause *"against that build"*
because every cross-internet crossing measured so far used `hc sandbox`
conductors, which use no network seed and therefore cannot see desktop peers.
Closing it needs the packaged app. Here is what that actually takes, and what
stops it being automatable.

**The app does take the flags you need.** Hidden in the bundle, not documented
anywhere until now:

| flag | what it does |
|---|---|
| `-p, --profile <string>` | a **separate data store**, under `~/.config/org.stateofintent.epistemic-resonance/<version>/<profile>/` |
| `-n, --network-seed <string>` | overrides the derived seed, on first run of that profile |
| `-b, --bootstrap-url <url>` | not persisted across restarts |
| `--relay-url <url>`, `-s, --signal-url <url>`, `--ice-urls <csv>` | likewise |
| `ADMIN_PORT=<n>` (env) | pins the admin websocket; **without it a free port is chosen dynamically**, so there is nothing to connect a harness to |

So two installs CAN share one machine, with distinct profiles and pinned admin
ports. The `default` profile is untouched by this.

**The derived seed is confirmed, not merely asserted.** The bundle computes it
as `${productName}-${breakingAppVersion()}` → `Epistemic Resonance-0.2.x`, and
the release notes embedded in the artifact itself state both hashes exactly as
the notice above does: the packaged artifact at
`uhC0kUHSiD5aAt7BH6XJ3j7XGfdaxLL3oFUj6f-2OPU29caU0ZkxF`, and the cell a desktop
install actually runs at
`uhC0kozkSiLXO9mxkIAVWCRm6Qos6FYnyH65_gMkkP10hXUwtxVX0`.

**AND IT CANNOT BE DRIVEN HEADLESS, which is the real reason this item needs
hands rather than only two machines.** `passwordMode` is `password-optional`, so
the app opens a **Setup** screen — *Setup With Password* / *Setup Without
Password* — and **the Holochain conductor does not launch until somebody
clicks**. Measured on a fresh profile: the profile directory, `data/conductor`
and `data/keystore` are all created, `data/.pw` is **not**, the pinned
`ADMIN_PORT` never listens, and the app's own log file stays empty at zero
bytes. There is no CLI path past that screen.

So the procedure is: launch twice with different `--profile` and `ADMIN_PORT`,
**click through Setup in each window by hand**, and only then can a harness
attach to the two admin ports and check that a claim written in one appears in
the other.

**THE PROTOCOL ITSELF WORKS ON THE PACKAGED BUILD, verified 2026-10-23 against
a running `v0.2.0` install.** This is the half of step 3 that does not need two
machines, and it is now done rather than assumed:

- the cell the install runs hashes to
  `uhC0kozkSiLXO9mxkIAVWCRm6Qos6FYnyH65_gMkkP10hXUw…` — **the seeded desktop
  hash this file records, confirmed live rather than quoted**;
- the zome reports `declared_version: 9, implemented_version: 9`, so the
  artifact's protocol version is confirmed from the cell and not from the
  release notes;
- a `Claim` written through the app's own conductor was **indexed by domain and
  rendered in the app's UI**, with the author shown as the same agent the window
  reports as connected, and the grounding read correctly flagging it *"Not
  grounded — no cited evidence chain reaches a source"* for a claim citing no
  evidence;
- a `Retraction` against it was written, linked to the claim, and **the UI then
  showed the claim as retracted by its author** — while the claim itself
  **remained readable by hash**. Invariant 6 behaving as designed: a retraction
  adds provenance, it does not remove the record.

The conductor is reachable for this: admin on the port the app logs as
`###ADMIN_PORT:…###` with origin `kangaroo`, and the app interface with origin
`webhapp://webhappwindow` (both from `conductor-config.yaml`'s
`allowed_origins`). So a harness CAN attach to a running install without
driving the GUI — which is what makes the two-machine test automatable once two
installs are up.

**WHAT STILL NEEDS HANDS IS NARROWER THAN THE ROW SUGGESTS.** Not the protocol
work — that is scriptable through the conductor, as above. Only two things: the
Setup click on first run of each profile, and the second machine.

> **AND IT HAS NOW BEEN DONE: TWO PACKAGED `v0.3.0` INSTALLS EXCHANGED A CLAIM,
> 2026-10-26.** Machine 1's running cell was read live through the admin
> interface and hashes to
> `uhC0kozxlYwR0REOn2iS4NswBOPzJ7I6kKsRV6o3WOEuoQOuEi-4o`, the documented
> `0.3.x` hash. A `Claim` published on machine 1 into domain `xnet-1026-a`
> appeared on machine 2 **on its first `Load claims`** — and the reverse was
> then measured separately: a claim published on machine 2 into a fresh domain
> `xnet-1026-b`, which machine 1 had loaded and seen empty first, appeared on
> machine 1. **Both directions, between two packaged installs.** Both reached
> `Conductor ready.` with dynamically chosen admin ports (42253 and 33239), and
> the two origins above are confirmed — `kangaroo` on admin,
> `webhapp://webhappwindow` on the app interface, whose port
> `listAppInterfaces` reports.
>
> **Two things this run established that are worth not re-deriving.**
> **Founding a domain is NOT a prerequisite for publishing into one** —
> `validate_claim` requires only that `domain` be non-empty, and
> `create_claim` writes the by-domain index link unconditionally, so a claim
> into a never-founded domain is indexed and readable. Founding writes a
> permanent `Constitution` under your key and is a different act with a
> different purpose. And **a zome call from outside the app window cannot be
> made read-only**: it needs signing credentials, and authorising them writes
> a cap grant to your source chain, so a harness that "just looks" is not
> free. The admin API's state dump is the read-only route.

~~**ONE THING TO SETTLE BEFORE DOING IT.**~~ **SETTLED BY THE RELEASE, NOT BY A
DECISION.** This paragraph asked whether a two-install test against `v0.2.0`
— `protocol_version: 9` against `main`'s 11 — validated the packaging of the
protocol this repository describes or of an artifact two forks behind it.
`v0.3.0` shipped on 2026-10-24 at `protocol_version: 11`, so the question has
no subject any more: **run the test against `v0.3.0`**, where the packaged
artifact and `main` are the same protocol and *"against that build"* means the
build the repository documents.

**WHAT CARRIES OVER TO `v0.3.0` AND WHAT DOES NOT.** The flags, the pinned
`ADMIN_PORT`, the Setup-click block and the two admin origins are properties of
the Kangaroo wrapper rather than of the protocol, so they carry. Three things
change with the version and must not be copied from above:

- the derived seed becomes `Epistemic Resonance-0.3.x`, so the cell a running
  install hashes to
  `uhC0kozxlYwR0REOn2iS4NswBOPzJ7I6kKsRV6o3WOEuoQOuEi-4o`, while the release
  notes quote the artifact's `uhC0kb-i4w7LvWd-pzqG3Wmm76P0U4pFZ3yGXhWzp-aRCpinsVDdh`;
- the profile path is under `<version>`, so `0.3.x` profiles are a fresh tree
  and a machine that has run both carries both;
- ~~**the launch milestone string changed.** `v0.2.0` logged `Conductor ready.`;
  `v0.3.0` logs `Connected to admin websocket.` and `Attached app interface
  port` instead (`READINESS.md` §1). Do not grep for the old string and
  conclude the conductor never came up.~~ **THIS WAS WRONG, AND BACKWARDS —
  corrected 2026-10-26 by measuring instead of repeating.** `Conductor ready.`
  appears in the log of every installed profile, **`0.3.x` included**;
  `Connected to admin websocket.` and `Attached app interface port` appear in
  **none** of them. The old string is the right one to look for, and this note
  would have had you conclude a working conductor had failed. The milestone to
  check, on the machine in question:

  ```
  grep -ao 'Conductor ready\.\|###ADMIN_PORT:[0-9]*###' \
    ~/.config/org.stateofintent.epistemic-resonance/0.3.x/default/logs/Epistemic_Resonance.log
  ```

  Two lines back means the conductor launched and the admin interface is
  listening; the port is dynamic and changes every launch. Nothing back means
  **Setup was not completed** — check for `data/.pw` in that same profile
  directory, which is absent until somebody clicks, and the log stays at zero
  bytes until then. (On macOS the profile lives under
  `~/Library/Application Support/`, on Windows under `%APPDATA%`.)

## Installing

Download the build for your system from the
[latest release](https://github.com/StateofIntent/epistemic-resonance-desktop/releases/latest):

| your system | file |
|---|---|
| Windows | `...-setup.exe` |
| macOS (Apple Silicon) | `...-arm64.dmg` |
| macOS (Intel) | `...-x64.dmg` |
| Linux | `....AppImage`, or the `.deb` |

The `.zip` and `.blockmap` files in that release are for the in-app updater;
you do not need them. **On macOS the in-app updater cannot install anything —
see *Updates on macOS are by hand* below.**

You do **not** need Rust, Node, a terminal, or a copy of this repository. The
app carries its own Holochain conductor. There is no account, no server to
sign up to, and no password to choose unless you want one — your identity is
a keypair the app generates and keeps on your own machine.

**Not the Holochain Launcher.** If you have used Holochain apps before, that
is the tool you would reach for, and it will not work here. Its most recent
release is v0.400.0 from March 2025 and bundles Holochain 0.4.1; this app is
on 0.7, and the app manifest format changed at 0.6, so the Launcher fails to
parse the bundle and reports an error about the manifest rather than about
versions. The desktop builds above replace it — each Holochain app now ships
its own conductor rather than sharing one installer.

## Phones: not yet, and the reason is upstream

There is no Android or iOS build, and the desktop builds above cannot become
one — they are [Kangaroo](https://github.com/holochain/kangaroo-electron)
builds, which is Electron, and Electron does not target mobile at all. A phone
build would be a **separate** packaging project on Tauri 2 plus
[`tauri-plugin-holochain`](https://github.com/darksoil-studio/tauri-plugin-holochain),
which is the Holochain ecosystem's mobile path.

The UI is not what is missing: `mobile-ui/` is already responsive and
PWA-installable, and already adapts to being hosted rather than configured, so a
mobile shell would load it unchanged.

What blocks it sits one step upstream of this repository, so everything below is
recorded with its date and its source — it is somebody else's work, and the first
account of it reached here wrong:

- **Holochain 0.7 itself is ready.** It added wasmer's wasmi interpreted
  backend, which satisfies Apple's rule against hot-loading binaries — the thing
  that kept Holochain off iOS for years.
- **darksoil's published plugin is still on 0.6.** As of **2026-09-12**,
  `tauri-plugin-holochain` pins `holochain_types = "0.6"`, its branches stop at
  `main-0.6.1`, and `main` was last updated on 2026-05-15 by merging `main-0.6`.
  These zomes pin `hdk = "=0.7.0"`, so a 0.6 conductor cannot run them.
- **And no 0.7 branch should be expected from them.** Per Paul d'Aoust on
  **2026-09-14**, darksoil have moved from building Holochain developer tools to
  building p2p applications full-time, and who maintains the shipyard tool is
  unconfirmed. `tauri-plugin-holochain` is thought — not confirmed — to be the
  core of p2p shipyard, and of iOS support too.
- **A 0.7-capable replacement exists, and the holdup is a name rather than a
  licence.** Holochain have **cleanroom-implemented** their own, and the one thing
  being asked of darksoil is permission to use the now-outdated library's name.
  **The earlier version of this page said otherwise** — that the plugin had been
  *forked* and distribution consent was pending — which came from a secondhand
  report its own author corrected on 2026-09-23. A fork needs a copyright licence
  to someone else's source; cleanroom work needs no such licence, and a name is a
  separate question that does not gate shipping code.
- **iOS has no official support, but it is not untried.** Android is supported;
  every official iOS reference says "in development" and that project's own iOS
  how-to page returns 404 — yet two people have it working independently, one
  with an LLM's help. Unpaved, not impossible.

README.md §9 tracks this, including how the first account of it turned out to be
wrong and what the distinction between a fork and a cleanroom build changes.

## Four things to know before you install

None of these are reasons not to try it. They are things you would otherwise
find out the hard way.

**The app is not code signed**, and that has a second consequence beyond the
quarantine below: **on macOS, updates are by hand, permanently.** This is not a
temporary state of the project. macOS will only replace a running app with a
new build that satisfies the running one's code-signing identity, and this app
has none — measured on the shipped `v0.3.6` bundle on 2026-11-18, which carries
no bundle signature at all and whose executable still holds the ad-hoc
signature Electron's linker produced. So no build we publish can ever be
accepted as an automatic update by an installed one, whatever the in-app
updater reports. **The app may still tell you an update is available, and the
download may still complete; the install is what cannot happen.** Until that
notice is removed, treat it as a prompt to come back here and download the new
`.dmg` yourself.

On **Linux** the AppImage does update itself, and that was measured end to end
on 2026-11-20 rather than assumed: a shipped v0.3.6 AppImage found v0.3.7,
fetched it and restarted itself on the new version. It needs only that the
AppImage sits somewhere you can write to — it replaces itself with a file named
for the new version and removes the old one, so the file you launch from will
change name. The download is a block-level delta against the copy you already
have, so it is usually a few megabytes rather than the full artifact, whatever
the dialog estimates. **Windows is untested; it is believed to update normally
and nobody has watched it.**

On **macOS 15 (Sequoia)** the app is also quarantined
when you open it, and the System Settings option that used to allow it has
been removed. You have to open Terminal and run:

```
xattr -r -d com.apple.quarantine "/Applications/Epistemic Resonance.app"
```

On Windows, SmartScreen will warn you; "More info" then "Run anyway".

**Two installs on different networks CAN find each other, and that is now
measured rather than hoped.** On 2026-10-22 four claims were crossed between
two separate households on two different ISPs, in both directions, all of
them in under seven seconds and two of them sub-second in transit — plus a
mobile-CGNAT pair with a negative control. This was the one case nobody had
been able to check, and it was the largest open question about whether this
is usable by two people at all. **This paragraph said "untested" for weeks
after it stopped being true**, which is worth knowing about a document you
are reading before you install something.

~~What is still unverified is **two desktop installs** specifically: every
crossing above used conductors run from the repository, not the packaged
app.~~ **THAT IS NO LONGER TRUE, AS OF 2026-10-26: two packaged `v0.3.0`
installs on two machines exchanged claims in BOTH directions** — the last
thing about this that had never been tested, because every earlier crossing
used conductors run from the repository, which declare no network seed and
therefore cannot see a desktop peer at all. A claim published on one appeared
on the other on its first refresh, and a second claim sent the other way
appeared in a domain the receiving machine had loaded and seen empty first.

So if you and a friend both install this and never see each other's claims,
that is now **unexpected** and worth reporting — check first that you are
both on exactly the same release, which is by far the likeliest cause.

**Peer discovery runs on `dev-test-bootstrap2.holochain.org`.** That is
Holochain's own development and testing infrastructure. It is not run by
this project and nobody has promised to keep it running. If it goes away,
installed copies stop finding each other.

**Your data will not survive an incompatible upgrade, and two have already
happened.** Each minor version has its own conductor and its own databases:
`0.1.x`, `0.2.x` and `0.3.x` are three separate networks that never gossip
with each other, and a machine that has run all three has three independent
data directories on it right now. `v0.3.0` (2026-10-24) carries
`protocol_version: 11`; `v0.2.0` carried 9 and `v0.1.1` predated the
versioning mechanism entirely.

So: **install the latest release and expect the next minor version to start
you fresh.** Auto-update will not offer it to you, by design — a patch
release would put a new interface in front of your old data, so breaking
changes are deliberately made visible as a manual download. Treat what you
publish with this build as impermanent *across upgrades*, while noting that
within one network nothing you write can ever be deleted. Those two facts
sound contradictory and are not: the network can be left behind, and the
record inside it cannot be edited.

> ### ⚠️ A THIRD BREAK IS PLANNED, NOT HYPOTHETICAL
>
> **Decided 2026-10-25.** The paragraph above says to expect the next minor
> version to start you fresh. That is not a general caution here: **a further
> integrity change is queued and intended**, and when it is cut, everything
> written on `protocol_version: 11` — every claim, critique, assessment and
> membrane — stays on a network that the new version will not join.
>
> **It is being told to you now because afterwards is too late.** Nothing in
> this protocol can be deleted (Invariant 6), and that cuts both ways: your
> record cannot be tampered with, and it also cannot be migrated, exported
> into the new network, or cleaned up. There is no in-place upgrade and there
> is no mechanism to build one. So knowing in advance is the only protection
> available, which is why it is written here rather than in a release note you
> would read afterwards.
>
> **What this is not**: it is not a warning that the software is unreliable,
> and it is not a prediction that your data will be lost by accident. The break
> is deliberate, scheduled by people, and the reason to accept it is that the
> alternative was to delay this release until three questions outside this
> project were answered. **The honest trade is: use it now, and treat what you
> write as a conversation rather than an archive.**
>
> **No date.** The bump waits on `docs/integrity-bump-plan.md`'s batch, three
> of whose four items wait on answers nobody here controls. It will not arrive
> as a silent auto-update — it cannot, since auto-update does not cross a minor
> bump — so it arrives as a download you choose.

## Finding other people

Everyone running the same release lands on the **same network**. The app
declares no network seed, so the bundle inside determines which network you
join: same version, same peers.

**And discovery is not anonymous — this is the one privacy fact here that has
nothing to do with permanence.** Running this reveals **your IP address** to the
peers you exchange data with, because direct machine-to-machine connections are
what a peer-to-peer app is, and to **two services neither you nor this project
operates**: the public bootstrap you find peers through
(`dev-test-bootstrap2.holochain.org`, Holochain's own dev/test infrastructure)
and, when your router gives no inbound path, the relay that carries the traffic
instead (an iroh canary relay). **None of it is written to the DHT**, so unlike
what you publish it is not permanent and not there for anyone to look up later
— it is the ordinary exposure of any peer-to-peer application, and the thing to
weigh if you would rather not expose your home connection to the other
participants. You can point the app at infrastructure you trust with
`-b/--bootstrap-url`, `-s/--signal-url` and `--relay-url`, with the caveat the
table above already states: those are not persisted across restarts.

One caveat repeated from above, because it is the one that will actually
bite, and three more — two of which are permanent and worth reading before
you write anything you would mind standing behind forever:

- **Peer discovery across the internet has not been tested.** Everything in
  this project has been verified with several conductors on one machine
  against local discovery services — real separate processes, real transport,
  real gossip, but one physical host. Whether two laptops behind different
  home routers find each other is the one thing nobody here had checked.

  **One crossing has now been measured, and it is not your case.**
  `.github/workflows/cross-internet.yml` ran two conductors on two different
  machines against this same public bootstrap, with the DHT as the only channel
  between them, and an entry crossed **inside five seconds** on
  each of two runs — peer discovery, NAT traversal through the relay, and gossip
  of one entry, between two hosts that had never heard of each other. (Five
  seconds is how often the test looked, not how long it took; both runs found it
  on the first look.) That is the first evidence this project has
  ever had that any of it works off one machine.

  **But those were two datacentre VMs with good connectivity, which is the easy
  version of the problem.** Two laptops behind different consumer routers is
  harder — residential NATs are the case relays exist for.

  **A consumer measurement now exists too, as of 2026-10-22: home broadband to
  a phone hotspot, and back.** One entry crossed each way through the same
  public bootstrap and relay — under two seconds in the direction where the
  receiving side was already watching, and a control run with mismatched
  network seeds saw nothing at all for ten minutes, which is what makes the
  other two readings worth anything. A phone hotspot is CGNAT, so that crossing
  had no inbound path and went through the relay entirely: closer to the worst
  case than to the easy one.

  **And then two actual home routers, the same evening.** One machine stayed on
  its home connection; the other was carried to a different household on a
  different ISP. Four records crossed, every one in under seven seconds — and
  the receiving machine's own log shows it processing the incoming data in the
  same second the other machine wrote it, so the time was spent filing the
  record locally rather than moving it between the houses.

  **A machine that comes back after being offline is a different story, and a
  worse one.** This was tested the same day: one machine was taken off the
  network for fourteen minutes while three records were written, then brought
  back. Fifteen minutes later it still had none of them — while a freshly
  installed machine, joining for the first time at that same moment, received
  all three within seconds of starting up.

  **It does catch up on its own, and the wait grows with how long you were
  away.** Two further runs measured it with nothing else on the network: about
  five minutes of catch-up after two and a half minutes offline, and about
  eleven and a half minutes after fifteen minutes offline. So expect minutes,
  not seconds — and more of them the longer you were gone.

  When it does catch up, it catches up **completely**. There is no half-synced
  state where some records arrive and others go missing quietly, which would be
  a worse problem than the waiting.
- **A node that has been offline is not current the moment it returns.**
  With only one other person on the network, a node that tried to reach a
  peer while it was down waits out a retry backoff before trying again;
  with a third person online it is usually seconds, since a returning node
  has no failure history against someone who stayed up.
- **Nothing you publish can ever be deleted — not by you, not by anyone.**
  This is the protocol's central design choice, not a missing feature: a record
  that can vanish cannot carry its own history, so validation refuses every
  delete, of entries and of links. You *can* publish a **retraction**, which is
  a new entry saying you withdraw an earlier claim and why. The original stays
  readable with the retraction attached to it. Other people can **flag** your
  claim with a typed objection, which likewise adds something rather than
  removing anything. There is no moderator, no takedown, and no administrator
  with a delete button — not as policy, but because the capability does not
  exist in the code.

  **So an erasure request cannot be honoured.** If you are considering running
  this for a group of people, that is a decision to make deliberately rather
  than discover: under GDPR and similar regimes a person may ask for their data
  to be erased, and this network has no mechanism that could comply. For a
  private group among people who understand that, fine. For a public deployment
  it is a real exposure, and it belongs in whatever you tell participants before
  they join.
- **If you lose your key, your writing stands forever and you can never take it
  back.** Your identity here is a cryptographic key held by the app on your own
  machine. There is no account, no password reset, no recovery phrase, and
  nobody who can issue you a replacement — lose it and that identity is simply
  gone. Everything it published stays on the network, because nothing is ever
  deleted, and **only the original author can retract a claim** — validation
  checks that the retraction's author matches the claim's, so a key you no
  longer hold is a claim nobody can ever withdraw. Others can still flag it;
  nobody can retire it. Two practical consequences: back up the app's keystore
  if you care about keeping your identity, and treat a first claim from a fresh
  install as permanent rather than as a draft.

  On Holochain 0.7 that wait is **about a minute**: two conductors taken
  offline, each having written history the other could not see, converged
  on both after rejoining in 65 and 60 seconds respectively. Ordinary
  propagation between two nodes that are both up is about two seconds.

  This page previously quoted five and a half minutes. That was accurate
  when written and was measured under Holochain 0.4's tx5/WebRTC
  transport, which 0.7 replaced with iroh QUIC — the figure improved by
  roughly five-fold with the transport, and neither number was a guess:
  both come from `scripts/live-verify/partition-rejoin.mjs`, which
  partitions a real network and waits out the real backoff.

## What you can do in it

Publish a claim with a declared confidence level. Critique someone else's
claim, choosing the *kind* of critique you are making. Attach evidence.
Retract something you no longer stand behind — which adds a record rather than
deleting anything. Found a domain, and join one.

Two things you will notice are missing, and both are deliberate:

- **There are no scores, rankings or reputation numbers anywhere**, for any
  agent, claim or critique. That is the project's first invariant and it is not
  an oversight — see Appendix A of the README.
- **Some actions are rate-limited on purpose.** Critiques are capped per hour.
  The limit is not a performance measure; it exists so that disagreement costs
  something.

## If something goes wrong

- **The app installs but shows nothing.** Load a domain first — the browse
  screen is empty until you name one. Try publishing a claim into a domain of
  your own to confirm writing works.
- **You cannot see a friend's claims.** First check you are both on the same
  release — different versions mean different networks and will not see each
  other at all — and since `0.1.x`, `0.2.x` and `0.3.x` are three separate
  networks, "different versions" includes anyone who has not upgraded. If you
  are on the same release, cross-network discovery is **measured working**
  (see the top of this page) **and so is the packaged app specifically, as of
  2026-10-26** — two installs on two machines exchanged claims both ways. That
  was the last unverified half, so a failure here is now unexpected rather
  than likely, and worth reporting.
- **It was working and now seems stale.** See the backoff note above.
- **The same release looks different on two of your machines** — a white page
  with muted green on one, a dark page with brighter green on the other. Both
  are the app working correctly: it follows each machine's light/dark
  preference by default, and the desktop builds embed a webview that reports
  whatever the OS says. On Windows that comes from Settings > Personalization
  > Colors > "Choose your default app mode" (the separate *Windows mode*
  setting only changes the taskbar and Start menu, not embedded webviews). If
  you would rather the app not follow the machine at all, the theme control in
  the top right of the app header pins it to Light or Dark; that choice is
  remembered per machine and never leaves it.
- **macOS refuses to open the app**, or offers no way to allow it. That is
  the code-signing quarantine described above, not a corrupt download — see
  the `xattr` command in "Four things to know".
- **You tried the Holochain Launcher and it rejected a `.webhapp`.** You do
  not need the Launcher; install one of the desktop builds instead. No
  released Launcher runs Holochain 0.7.

## Running an agent instead of a UI

If you want a program rather than a person to participate, use
[`agent-sdk/`](agent-sdk/README.md) — a typed client with the protocol's own
pacing rules built into its API.
