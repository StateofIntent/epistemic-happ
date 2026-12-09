// The read-only surface. Tries the live gateway on /api/ first; when that is
// unreachable — which is ALWAYS, on the public static deployment, because
// GitHub Pages serves files and proxies nothing — it falls back to
// data/snapshot.json, a corpus export made by
// scripts/publish/export-read-snapshot.mjs, and SAYS SO with the export
// timestamp. A static page that reads as live costs more credibility than a
// visible timestamp ever will. It can write nothing either way: every write
// extern is refused by the gateway, by the proxy and by HTTP method, and the
// snapshot is a file.
import { decode } from './msgpack.js';
import { lensReport } from './lens.js';

const DNA = new URLSearchParams(location.search).get('dna')
  || 'uhC0kLSWui-W1qOhEEnakaRJhO7JVwdftYigMZXuuoUkLTk2oNrpI';
const APP = new URLSearchParams(location.search).get('app') || 'epistemic-net-a';
const DOMAIN = new URLSearchParams(location.search).get('domain') || 'morphogenesis';
const ZOME = 'epistemic_coordinator';

// PADDING IS KEPT, AND THAT IS NOT A STYLE CHOICE -- hc-http-gw REJECTS
// unpadded base64 with `400 Invalid base64 encoding`. Stripping `=` is the
// usual base64url convention and it is wrong here. It went unnoticed because
// the only payload this page sent was "morphogenesis", which encodes to
// exactly 20 characters and so needs no padding: the bug was invisible for
// the one call that existed. Measured -- "Methodological" and "Experiential"
// both 400 when stripped and both 200 when padded, while "Phenomenological"
// works either way because its length is already a multiple of four. So two
// payloads in three would have failed as soon as this page read anything
// beyond a domain name. `encodeURIComponent` is what makes a trailing `=`
// survive the query string.
const b64url = (s) => btoa(JSON.stringify(s)).replace(/\+/g, '-').replace(/\//g, '_');
// ⛔ THE LEADING `u` IS NOT DECORATION — IT IS WHAT MAKES THE TWO PATHS AGREE.
// Holochain's own `encodeHashToBase64` emits `u` + base64url, and the exporter
// uses it, so every hash in the static snapshot carries the prefix. This
// function omitted it, which meant the SAME claim got one id on the live path
// and another on the snapshot path: a permalink copied from a live read did
// not resolve on the static page, and the lens's author keys were a third
// encoding again. Measured in a browser against the running gateway, 2026-12-09.
// Keep the prefix; it is the protocol's own spelling of a hash.
const hashB64 = (u8) => `u${btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;

async function call(fn, payload) {
  const q = payload === undefined ? '' : `?payload=${encodeURIComponent(b64url(payload))}`;
  const res = await fetch(`/api/${DNA}/${APP}/${ZOME}/${fn}${q}`);
  if (!res.ok) throw new Error(`${fn}: ${res.status} ${await res.text()}`);
  return res.json();
}

const entryOf = (row) => decode(Uint8Array.from(row.entry.Present.entry));
const entryHash = (row) => row.signed_action.hashed.content.data.entry_hash;

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

// One view shape for both data paths. Live records are converted into it;
// the snapshot already is it.
function viewOfRecord(row, extras) {
  const e = entryOf(row);
  return {
    hash: hashB64(Uint8Array.from(entryHash(row))),
    author: hashB64(Uint8Array.from(row.signed_action.hashed.content.header.author)),
    content: e.content,
    confidence: e.confidence,
    domain: e.domain,
    tags: e.semantic_tags ?? [],
    critiques: extras.critiques.map((c) => {
      const ct = entryOf(c);
      return { mode: String(ct.mode ?? ct.critique_mode ?? 'critique'), content: ct.content ?? '' };
    }),
    retractions: extras.retractions.map((r) => {
      const rt = entryOf(r);
      return { reason: rt.reason ?? rt.content ?? '' };
    }),
  };
}

function renderClaim(v) {
  const card = el('article', 'claim');
  // The entry hash is the permalink identity: stable across deploys, derived
  // from content, and already what the protocol uses to address the claim.
  card.id = v.hash;
  // The author key is what a reader's lens weighs (a claim inherits its
  // author's share); kept on the card so the lens can find it.
  if (v.author) card.dataset.author = v.author;

  if (v.tags.includes('federation-import')) card.classList.add('imported');

  const content = el('p', 'content', v.content);
  const anchor = el('a', 'permalink', '¶');
  anchor.href = `#${v.hash}`;
  anchor.title = 'link to this claim';
  content.prepend(anchor);
  card.append(content);

  const meta = el('p', 'meta');
  meta.append(el('span', 'conf', `${v.confidence} confidence`));
  meta.append(el('span', 'sep', ' · '));
  meta.append(el('span', 'dom', v.domain));
  card.append(meta);

  for (const r of v.retractions) {
    const box = el('div', 'retracted');
    box.append(el('strong', null, 'Retracted by its author'));
    box.append(el('p', null, r.reason));
    card.append(box);
  }

  if (v.critiques.length) {
    const list = el('div', 'critiques');
    for (const c of v.critiques) {
      const row2 = el('div', 'critique');
      row2.append(el('span', 'mode', c.mode.toUpperCase()));
      row2.append(el('p', null, c.content));
      list.append(row2);
    }
    card.append(list);
  } else {
    // The protocol's own words, not a paraphrase.
    card.append(el('p', 'empty', 'No responses recorded. Reading leaves no record, so this is not agreement.'));
  }

  if (v.tags.length) {
    const t = el('p', 'tags');
    for (const tag of v.tags) t.append(el('span', 'tag', tag));
    card.append(t);
  }
  return card;
}

function renderAll(views, statusText, sourceNote) {
  const status = document.getElementById('status');
  const out = document.getElementById('claims');
  out.replaceChildren(...views.map(renderClaim));
  status.textContent = statusText;
  const src = document.getElementById('source');
  if (src && sourceNote) { src.textContent = sourceNote; src.hidden = false; }
  document.getElementById('nocount').hidden = false;
  // A permalinked arrival lands on its claim; done after render because the
  // browser's own hash-scroll ran before the cards existed.
  if (location.hash.length > 1) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) { target.scrollIntoView(); target.classList.add('linked'); }
  }
}

const statusLine = (views, domain = DOMAIN) => {
  const nCrit = views.reduce((a, v) => a + v.critiques.length, 0);
  const nRet = views.reduce((a, v) => a + v.retractions.length, 0);
  const n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
  return [n(views.length, 'claim', 'claims'), n(nCrit, 'critique', 'critiques'),
    n(nRet, 'retraction', 'retractions'), `domain ${domain}`].join(' · ');
};

async function main() {
  const status = document.getElementById('status');
  const out = document.getElementById('claims');
  try {
    status.textContent = 'reading…';
    const claims = await call('get_claims_by_domain', DOMAIN);
    const extras = await Promise.all(claims.map(async (row) => {
      const h = entryHash(row);
      const [critiques, retractions] = await Promise.all([
        call('get_critiques_for', h).catch(() => []),
        call('get_retractions_for_claim', h).catch(() => []),
      ]);
      return { critiques, retractions };
    }));
    const views = claims.map((row, i) => viewOfRecord(row, extras[i]));
    renderAll(views, `${statusLine(views)} · live read`);
    renderAnchorsLive(claims, extras); // async; the panel fails closed on its own
    renderLensLive(views); // async; says "unknown" rather than zero on any failure
  } catch {
    // The live path is unreachable — on the public static deployment, always.
    // Fall back to the exported snapshot and date it.
    try {
      const res = await fetch('data/snapshot.json');
      if (!res.ok) throw new Error(`snapshot: ${res.status}`);
      const snap = await res.json();
      const when = (snap.exported_at ?? '').slice(0, 10) || 'an unrecorded date';
      renderAll(
        snap.claims,
        // The snapshot's own domain, not the URL default — a sandbox export
        // served through this page once read "domain morphogenesis" over
        // claims from another domain entirely.
        `${statusLine(snap.claims, snap.domain ?? DOMAIN)} · static snapshot`,
        `This is a static snapshot of the network, exported ${when}. A live read needs a running `
        + 'conductor, which this static host does not have — anything published since the export '
        + 'date is not shown here.',
      );
      renderAnchorsFromData(snap.anchors);
      renderLens(snap);
    } catch (err) {
      status.textContent = '';
      out.replaceChildren(el('p', 'error',
        `Could not read: ${err.message}. Neither the live gateway nor the exported snapshot `
        + 'answered — which is a different thing from there being nothing to read.'));
    }
  }
}

// THE ANCHOR PANEL — the measured "why" behind the footer's "no score, no
// ranking, no total". One result arrived three times in fields that share no
// methods: statistics (a readout built from contrasts between sites is
// exactly blind to anything all sites share), economics (relative prices
// never yield the price level), physics (local laws act on gradients and
// cannot see a uniform shift). Every read this page makes is a contrast —
// critiques and retractions compare entries with entries — so whether the
// WHOLE discourse tracks anything is not computable from anything this page
// can reach. What CAN be read is which anchor classes are present: pointers
// out of the graph (evidence with a source, or evidence that claims a
// measurement), and membranes, whose founding constitution is an enforced
// commitment rather than an estimated one. docs/anchor-classes.md in the
// repository carries the full argument; scripts/pilot-node/anchor-audit.mjs
// is the same classification run against the conductor directly.
//
// FAILS CLOSED, like the tunnel disclosure: on any fetch error this panel
// says it could not determine the anchors — never that there are none. And
// the verdict is three-valued on purpose: outward pointers that all resolve
// to ONE source are not diversification, they are a peg to a single foreign
// system's level, bias included — the common mode outsourced, not removed.
//
// The static path renders the SAME panel from numbers the exporter computed
// with the same classification — a type label is still not an anchor there.
function renderAnchorsFromData(a) {
  const slot = document.getElementById('anchors');
  if (!slot || !a) return;
  const line = (k, v) => {
    const row = el('div', 'anchor-row');
    row.append(el('span', 'anchor-k', k), el('span', 'anchor-v', v));
    return row;
  };
  const head = el('h2', null, 'What anchors this discourse');
  const rows = [
    line('contrasts (critiques + retractions)', String(a.contrasts)),
    line('evidence resolved', `${a.evidence_resolved} of ${a.evidence_total}`),
    line('resolvable pointers out', `${a.outward}, to ${a.hosts.length} distinct host${a.hosts.length === 1 ? '' : 's'}`
      + (a.hosts.length ? ` (${a.hosts.join(', ')})` : '')),
    line('claimed world-contact, unresolvable', `${a.claimed_world_contact} — not counted as anchors`),
    line('membranes (enforced constitutions)', String(a.membranes)),
  ];
  const why = el('p', 'anchor-why');
  if (a.verdict === 'unanchored') {
    why.textContent = 'Everything above the line is a comparison between entries on this network. '
      + 'A comparison cannot carry what every entry shares — that is a theorem, derived '
      + 'independently in statistics, economics and physics — so with no pointer out of the '
      + 'graph and no membrane, whether this discourse tracks anything is not measurable from '
      + 'here. Not a low score: the absence of the quantity a score would claim to be.';
  } else if (a.verdict === 'single-peg') {
    why.textContent = `Every resolvable pointer out of this graph goes to one host (${a.hosts[0]}), `
      + 'so the discourse inherits that host’s level and its bias whole. A single peg is the '
      + 'shared part outsourced, not removed — and if that host belongs to this project, the '
      + 'peg is circular and anchors nothing at all.';
  } else {
    why.textContent = 'The level of this discourse hangs from the external sources named above — '
      + 'it is as grounded as they are, and no more. Everything else on this page is a '
      + 'comparison between entries, and comparisons cannot carry what all entries share: '
      + 'that is a theorem, derived independently in statistics, economics and physics, and '
      + 'it is the reason the footer’s “no score” is a refusal, not a gap.';
  }
  slot.replaceChildren(head, ...rows, el('p', 'anchor-verdict', `verdict: ${a.verdict}`), why);
  slot.hidden = false;
}

async function renderAnchorsLive(claims, extras) {
  const slot = document.getElementById('anchors');
  if (!slot) return;
  try {
    const membranes = await call('get_membranes', null);
    const hashes = new Map();
    const harvest = (entry) => {
      for (const h of (entry?.evidence_hashes ?? [])) {
        const arr = Array.from(h);
        hashes.set(arr.join(','), arr);
      }
    };
    claims.forEach((row) => harvest(entryOf(row)));
    extras.forEach((x) => x.critiques.forEach((row) => harvest(entryOf(row))));

    // A TYPE LABEL IS NOT AN ANCHOR. Evidence typed Measurement/Study/
    // CaseReport with no source_url asserts that world-contact happened; a
    // reader cannot follow it anywhere, and it was authored inside this graph
    // like any other entry. Counting it as a pointer out once made this page
    // report PEGGED when the truth was SINGLE-PEG — generous in exactly the
    // direction a reader should not be reassured in. Counted and shown, never
    // treated as an anchor.
    const WORLD = new Set(['Measurement', 'Study', 'CaseReport']);
    const sources = new Set();
    let outward = 0;
    let claimed = 0;
    let resolved = 0;
    for (const arr of hashes.values()) {
      const ev = await call('get_evidence', arr);
      if (!ev) continue;
      resolved += 1;
      const url = (ev.source_url ?? '').trim();
      if (url) {
        outward += 1;
        let host = url;
        try { host = new URL(url).host; } catch { /* keep the raw string */ }
        sources.add(host);
      } else if (WORLD.has(String(ev.evidence_type))) {
        claimed += 1;
      }
    }
    const contrasts = extras.reduce((a, x) => a + x.critiques.length + x.retractions.length, 0);
    renderAnchorsFromData({
      contrasts,
      evidence_resolved: resolved,
      evidence_total: hashes.size,
      outward,
      hosts: [...sources],
      claimed_world_contact: claimed,
      membranes: membranes.length,
      verdict: outward === 0 ? 'unanchored' : sources.size === 1 ? 'single-peg' : 'pegged',
    });
  } catch (err) {
    slot.replaceChildren(el('p', 'anchor-why',
      'This panel could not read enough to determine what anchors the discourse '
      + `(${err.message}). That is different from there being no anchors, and the `
      + 'panel refuses to render the reassuring version of a failed read.'));
    slot.hidden = false;
  }
}

// THE LENS — the product's central act, computable at last: two readers with
// different chosen roots see the same claim with different weight. The
// snapshot carries the gated edge list (grants are public DHT links) and the
// reader's share is computed HERE, in the reader's own browser, by
// lens.js — a port of the Rust conserved share, pinned to it by
// scripts/check-lens-mirror.mjs. It could not be precomputed: the roots are
// the reader's, chosen after the export.
//
// HONESTY RULES, UNCHANGED FROM THE PANEL THIS REPLACES. The vouch state is
// PROVED when it can be (zero members of the one membrane means no possible
// granter, by the 30-day tenure rule), read when the cell can list grants,
// and declared unknown when neither holds — never guessed, never simulated.
// With zero vouches the lens still computes something TRUE rather than a
// demo: a root carries share because the reader chose it (that choice is the
// reader's trust, not the protocol's), and weight flows no further because
// there are no grant edges for it to flow along. The panel says exactly that.
//
// ⛔ 1.39 AT THE PAGE LAYER: the share weights voices, it never orders a feed
// and never hides content. The DEFAULT order stays the network's. The one
// reordering this page can do — the comparison view — is the reader's own two
// lenses disagreeing, invoked by the reader, labeled as the reader's act,
// reversible, and it hides nothing.
const shortKey = (k) => `${k.slice(0, 10)}…`;
const fmt = (x) => (x === 0 ? '0' : x.toFixed(3));

function renderLens(snap) {
  const slot = document.getElementById('lens');
  if (!slot || !snap.vouches) return;
  const v = snap.vouches;
  const lens = snap.lens;
  const authors = [...new Set((snap.claims ?? []).map((c) => c.author).filter(Boolean))];

  // The two states where no honest lens can be computed: the vouch graph is
  // UNKNOWN (edges unreadable), or the snapshot predates the author export.
  if (!lens || !lens.grants || lens.grants.edges === null || authors.length === 0) {
    const head = el('h2', null, 'Why there is no weight column yet');
    const p = el('p', 'lens-why');
    p.textContent = authors.length === 0
      ? 'This protocol weighs voices per reader, through the reader’s chosen roots. This '
        + 'snapshot predates the lens export (it carries no author keys and no grant edges), '
        + 'so there is nothing true to compute from — a weight column would be decoration. '
        + 'A re-export enables it.'
      : 'This protocol weighs voices per reader, through vouches from the reader’s '
        + `chosen roots. Whether this network holds vouches could not be determined at export time `
        + `(${v.proof}), so no weight column is shown — unknown is rendered as unknown, not as zero.`;
    slot.replaceChildren(head, p);
    slot.hidden = false;
    return;
  }

  const edges = lens.grants.edges;
  // Every agent the snapshot knows about, with what it knows about each —
  // the material a reader picks roots from.
  const roles = new Map();
  const role = (k) => {
    if (!roles.has(k)) roles.set(k, { claims: 0, member: false, grants: 0, vouched: 0 });
    return roles.get(k);
  };
  for (const c of snap.claims ?? []) if (c.author) role(c.author).claims += 1;
  for (const m of lens.members ?? []) role(m).member = true;
  for (const [granter, grantee] of edges) { role(granter).grants += 1; role(grantee).vouched += 1; }
  const agents = [...roles.keys()];

  const head = el('h2', null, 'Your lens — choose roots, weigh voices');
  const intro = el('p', 'lens-why');
  if (edges.length === 0) {
    const proved = lens.grants.status === 'proven-empty'
      ? ` — proved, not assumed: ${snap.members} members have joined this network's membrane, a vouch requires thirty days of membership first, and no member means no possible granter`
      : ' — read from the grant list itself';
    intro.textContent = 'This protocol weighs voices per reader: you choose roots, vouches carry '
      + 'a conserved share outward from them, and the same claim weighs differently through '
      + `different readers’ lenses. This network holds zero vouches today${proved}. `
      + 'So the lens below computes something true but minimal: a root you choose carries '
      + 'share because YOU chose it — that trust is yours, not the protocol’s — and with no '
      + 'grant edges the share flows no further. Everyone you do not root weighs zero, '
      + 'with “no gated path” saying why.';
  } else {
    intro.textContent = `This network holds ${edges.length} vouch${edges.length === 1 ? '' : 'es'} `
      + '(read from the grant list itself). Choose roots below; the conserved share flows from '
      + 'your roots along grant edges — computed in your browser, because the roots are yours. '
      + 'The same claim weighs differently through different readers’ lenses, and that is the '
      + 'protocol working, not a bug between you and another reader.';
  }

  // ── the two root pickers ──
  const makePicker = (label) => {
    const box = el('fieldset', 'lens-picker');
    box.append(el('legend', null, label));
    const inputs = [];
    for (const k of agents) {
      const r = roles.get(k);
      const parts = [];
      if (r.claims) parts.push(`author of ${r.claims} claim${r.claims === 1 ? '' : 's'}`);
      if (r.member) parts.push('member');
      if (r.grants) parts.push(`vouches ${r.grants}`);
      if (r.vouched) parts.push(`vouched ${r.vouched}×`);
      const line = el('label', 'agent-row');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = k;
      inputs.push(cb);
      line.append(cb, el('code', 'agent-key', shortKey(k)),
        el('span', 'agent-roles', parts.join(' · ') || 'seen only in the grant graph'));
      box.append(line);
    }
    return { box, roots: () => inputs.filter((i) => i.checked).map((i) => i.value) };
  };
  const A = makePicker('Lens A — your roots');
  const B = makePicker('Lens B — a second lens, to compare (optional)');

  const note = el('p', 'lens-note');
  const compare = el('button', 'lens-compare', 'Order my view by lens disagreement');
  compare.type = 'button';
  compare.hidden = true;
  let compared = false;
  const networkOrder = [...document.querySelectorAll('#claims .claim')];

  const caveat = el('p', 'lens-why');
  caveat.textContent = 'The weight shown on each claim is its author’s share through your lens '
    + '— weights only: nothing here is hidden, filtered or ranked by the protocol, and the '
    + 'default order stays exactly what the network returned.';

  const restoreOrder = () => {
    document.getElementById('claims').replaceChildren(...networkOrder);
    compared = false;
    compare.textContent = 'Order my view by lens disagreement';
  };

  const update = () => {
    const rootsA = A.roots();
    const rootsB = B.roots();
    const repA = lensReport(edges, rootsA, authors);
    const repB = lensReport(edges, rootsB, authors);
    const byAgent = (rep) => new Map(rep.shares.map((s) => [s.agent, s]));
    const mA = byAgent(repA);
    const mB = byAgent(repB);

    // Panel-level caveats the Rust report would carry.
    const flags = [];
    if (repA.coverageIncomplete || repB.coverageIncomplete) {
      flags.push(`this lens was pruned to its cap: every share may be overstated by at most ${
        fmt(Math.max(repA.prunedMass, repB.prunedMass))} (and flagged ones understated)`);
    }
    note.textContent = flags.join(' · ');

    for (const card of document.querySelectorAll('#claims .claim')) {
      let line = card.querySelector('.lensline');
      const author = card.dataset.author;
      if (!author || (rootsA.length === 0 && rootsB.length === 0)) {
        if (line) line.remove();
        continue;
      }
      if (!line) {
        line = el('p', 'lensline');
        card.querySelector('.meta')?.after(line);
      }
      const seg = (name, rep, m) => {
        if (rep.shares.length === 0) return null;
        const s = m.get(author);
        const qualifiers = [];
        if (!s.hasGatedPath && s.share === 0) qualifiers.push('no gated path from your roots');
        if (s.mayBeUnderstated) qualifiers.push('may be understated');
        return `${name} ${fmt(s.share)}${qualifiers.length ? ` (${qualifiers.join(', ')})` : ''}`;
      };
      const parts = [seg('lens A:', repA, mA), seg('lens B:', repB, mB)].filter(Boolean);
      if (rootsA.length && rootsB.length) {
        const d = Math.abs((mA.get(author)?.share ?? 0) - (mB.get(author)?.share ?? 0));
        parts.push(`disagreement ${fmt(d)}`);
      }
      line.textContent = parts.join(' · ');
      card.dataset.divergence = rootsA.length && rootsB.length
        ? String(Math.abs((mA.get(author)?.share ?? 0) - (mB.get(author)?.share ?? 0)))
        : '';
    }

    compare.hidden = !(rootsA.length && rootsB.length);
    if (compared && compare.hidden) restoreOrder();
    if (compared && !compare.hidden) orderByDivergence();
  };

  const orderByDivergence = () => {
    const cards = [...document.querySelectorAll('#claims .claim')];
    cards.sort((a, b) => Number(b.dataset.divergence || 0) - Number(a.dataset.divergence || 0));
    document.getElementById('claims').replaceChildren(...cards);
  };

  compare.addEventListener('click', () => {
    if (compared) { restoreOrder(); return; }
    compared = true;
    compare.textContent = 'Restore network order';
    orderByDivergence();
  });
  const compareWhy = el('p', 'lens-why');
  compareWhy.textContent = 'The comparison view reorders YOUR view by how differently your two '
    + 'chosen lenses weigh each claim’s author — your own act of comparison, not a protocol '
    + 'ranking. Nothing is hidden by it, and the network order is one click back.';

  slot.addEventListener('change', update);
  slot.replaceChildren(head, intro, A.box, B.box, caveat, note, compare, compareWhy);
  slot.hidden = false;
}

// THE LENS ON THE LIVE PATH. The snapshot path gets its vouch graph from the
// exporter; a live reader has to fetch it, and the two must end up at the same
// panel with the same honesty rules rather than at two implementations that
// drift. So this gathers the same three facts the exporter gathers — the
// membrane, its members, and the gated edge list — assembles the SAME shape
// `renderLens` takes, and hands it over.
//
// ⛔ IT FAILS TO "UNKNOWN", NEVER TO ZERO. An older cell, a narrower gateway
// allowlist, or a membrane that cannot be read all produce the same honest
// outcome: the panel says the vouch state could not be determined. Rendering
// an empty graph as "no vouches" would be asserting an absence that was never
// measured — the one thing this page must not do. The one case where zero IS
// asserted is the one the exporter proves: zero members means no possible
// granter, by the thirty-day tenure rule.
async function renderLensLive(views) {
  const slot = document.getElementById('lens');
  if (!slot) return;
  const claims = views.map((v) => ({ author: v.author }));
  try {
    const membranes = await call('get_membranes', null);
    const first = membranes[0];
    if (!first) {
      // No membrane at all: there is nothing a grant could be scoped to, and
      // that is a measured zero rather than an unknown.
      renderLens({
        claims,
        members: 0,
        vouches: { count: 0, proof: 'this network has no membrane, so there is no base an AttestationGrant could be written to' },
        lens: { membrane: null, members: [], grants: { status: 'proven-empty', edges: [] } },
      });
      return;
    }
    const membraneHash = Array.from(first.signed_action.hashed.content.data.entry_hash);
    const members = await call('get_membrane_members', membraneHash).catch(() => null);
    let grants;
    let vouches;
    try {
      const edges = await call('get_attestation_grants', membraneHash);
      grants = { status: 'read', edges: edges.map((e) => [hashB64(Uint8Array.from(e.granter)), hashB64(Uint8Array.from(e.grantee))]) };
      vouches = { count: grants.edges.length, proof: 'read live from get_attestation_grants: the gated edge list itself' };
    } catch (e) {
      // The extern is absent from this cell or from the gateway's allowlist.
      // Fall back to the proof the exporter uses, and only where it holds.
      if (Array.isArray(members) && members.length === 0) {
        grants = { status: 'proven-empty', edges: [] };
        vouches = { count: 0, proof: 'zero members: AttestationGrant requires >=30-day membership tenure in the same membrane, so no member means no possible granter' };
      } else {
        grants = { status: 'unknown', edges: null };
        vouches = { count: null, proof: `the grant list could not be read live (${e.message})` };
      }
    }
    renderLens({
      claims,
      members: Array.isArray(members) ? members.length : 0,
      vouches,
      lens: {
        membrane: hashB64(Uint8Array.from(membraneHash)),
        members: Array.isArray(members) ? members.map((m) => hashB64(Uint8Array.from(m))) : [],
        grants,
      },
    });
  } catch (err) {
    renderLens({
      claims,
      members: 0,
      vouches: { count: null, proof: `the vouch graph could not be read live (${err.message})` },
      lens: { membrane: null, members: [], grants: { status: 'unknown', edges: null } },
    });
  }
}

// THE DISCLOSURE'S LAST SENTENCE IS A FACT ABOUT THE RUNNING PROCESS, so it is
// read from the process rather than written into the HTML. Hardcoding a tunnel
// operator would make the page lie on localhost; omitting one would make it lie
// behind a tunnel. The server answers /disclosure.json with whichever is true,
// and this renders the matching sentence. On a failure it says the UNKNOWN
// case -- never the reassuring one -- because a page that cannot tell whether
// it is exposed must not imply that it is not. On the static deployment there
// is no /disclosure.json and no gateway behind the page at all, so the
// unknown-case sentence is the true one there too.
async function renderDisclosure() {
  const slot = document.getElementById('tunnel');
  if (!slot) return;
  let tunnel;
  try {
    tunnel = (await (await fetch('/disclosure.json')).json()).tunnel;
  } catch {
    slot.textContent = 'This page could not determine whether it is reached over a tunnel. '
      + 'If it is, whoever terminates TLS can see requests too.';
    return;
  }
  if (!tunnel) {
    slot.textContent = 'If the page is reached over a tunnel, whoever terminates TLS can see '
      + 'requests too, and should be named here when one is in use.';
    return;
  }
  const lead = el('strong', null, `This page is reached over a tunnel operated by ${tunnel}.`);
  slot.replaceChildren(lead, document.createTextNode(
    ` ${tunnel} terminates TLS, so it can see every request this page makes — which claims were `
    + 'read, and when. That is one more party than the sentence above describes, and it is named '
    + 'here because it is the one thing about your reading that you cannot see from the browser.'));
}

main();
renderDisclosure();
