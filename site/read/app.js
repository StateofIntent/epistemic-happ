// The read-only surface. Fetches through /api/ on this same origin, decodes
// msgpack locally, renders. It can do nothing else: every write extern is
// refused by the gateway, by the proxy and by HTTP method.
import { decode } from './msgpack.js';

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
const hash = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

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

function renderClaim(row, extras) {
  const e = entryOf(row);
  const card = el('article', 'claim');

  const tags = e.semantic_tags ?? [];
  if (tags.includes('federation-import')) card.classList.add('imported');

  card.append(el('p', 'content', e.content));

  const meta = el('p', 'meta');
  meta.append(el('span', 'conf', `${e.confidence} confidence`));
  meta.append(el('span', 'sep', ' · '));
  meta.append(el('span', 'dom', e.domain));
  card.append(meta);

  const { critiques, retractions } = extras;
  if (retractions.length) {
    for (const r of retractions) {
      const rt = entryOf(r);
      const box = el('div', 'retracted');
      box.append(el('strong', null, 'Retracted by its author'));
      box.append(el('p', null, rt.reason ?? rt.content ?? ''));
      card.append(box);
    }
  }

  if (critiques.length) {
    const list = el('div', 'critiques');
    for (const c of critiques) {
      const ct = entryOf(c);
      const row2 = el('div', 'critique');
      row2.append(el('span', 'mode', String(ct.mode ?? ct.critique_mode ?? 'critique').toUpperCase()));
      row2.append(el('p', null, ct.content ?? ''));
      list.append(row2);
    }
    card.append(list);
  } else {
    // The protocol's own words, not a paraphrase.
    card.append(el('p', 'empty', 'No responses recorded. Reading leaves no record, so this is not agreement.'));
  }

  if (tags.length) {
    const t = el('p', 'tags');
    for (const tag of tags) t.append(el('span', 'tag', tag));
    card.append(t);
  }
  return card;
}

async function main() {
  const status = document.getElementById('status');
  const out = document.getElementById('claims');
  try {
    status.textContent = 'reading…';
    const claims = await call('get_claims_by_domain', DOMAIN);

    // Critiques and retractions are per-claim reads; do them in parallel.
    const extras = await Promise.all(claims.map(async (row) => {
      const h = entryHash(row);
      const [critiques, retractions] = await Promise.all([
        call('get_critiques_for', h).catch(() => []),
        call('get_retractions_for_claim', h).catch(() => []),
      ]);
      return { critiques, retractions };
    }));

    out.replaceChildren(...claims.map((row, i) => renderClaim(row, extras[i])));
    renderAnchors(claims, extras); // async; the panel fails closed on its own

    const nCrit = extras.reduce((a, x) => a + x.critiques.length, 0);
    const nRet = extras.reduce((a, x) => a + x.retractions.length, 0);
    const n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
    status.textContent = [n(claims.length, 'claim', 'claims'), n(nCrit, 'critique', 'critiques'),
      n(nRet, 'retraction', 'retractions'), `domain ${DOMAIN}`].join(' · ');
    document.getElementById('nocount').hidden = false;
  } catch (err) {
    status.textContent = '';
    out.replaceChildren(el('p', 'error',
      `Could not read: ${err.message}. The conductor or the gateway may not be running — `
      + 'which is a different thing from there being nothing to read.'));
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
async function renderAnchors(claims, extras) {
  const slot = document.getElementById('anchors');
  if (!slot) return;
  const say = (...nodes) => { slot.replaceChildren(...nodes); slot.hidden = false; };
  try {
    const membranes = await call('get_membranes', null);

    // Evidence hashes from the claims AND their critiques, deduplicated.
    const hashes = new Map(); // key -> number[]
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
    const verdict = outward === 0 ? 'unanchored' : sources.size === 1 ? 'single-peg' : 'pegged';
    const line = (k, v) => {
      const row = el('div', 'anchor-row');
      row.append(el('span', 'anchor-k', k), el('span', 'anchor-v', v));
      return row;
    };
    const head = el('h2', null, 'What anchors this discourse');
    const rows = [
      line('contrasts (critiques + retractions)', String(contrasts)),
      line('evidence resolved', `${resolved} of ${hashes.size}`),
      line('resolvable pointers out', `${outward}, to ${sources.size} distinct host${sources.size === 1 ? '' : 's'}`
        + (sources.size ? ` (${[...sources].join(', ')})` : '')),
      line('claimed world-contact, unresolvable', `${claimed} — not counted as anchors`),
      line('membranes (enforced constitutions)', String(membranes.length)),
    ];
    const why = el('p', 'anchor-why');
    if (verdict === 'unanchored') {
      why.textContent = 'Everything above the line is a comparison between entries on this network. '
        + 'A comparison cannot carry what every entry shares — that is a theorem, derived '
        + 'independently in statistics, economics and physics — so with no pointer out of the '
        + 'graph and no membrane, whether this discourse tracks anything is not measurable from '
        + 'here. Not a low score: the absence of the quantity a score would claim to be.';
    } else if (verdict === 'single-peg') {
      why.textContent = `Every resolvable pointer out of this graph goes to one host (${[...sources][0]}), `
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
    say(head, ...rows, el('p', 'anchor-verdict', `verdict: ${verdict}`), why);
  } catch (err) {
    say(el('p', 'anchor-why',
      'This panel could not read enough to determine what anchors the discourse '
      + `(${err.message}). That is different from there being no anchors, and the `
      + 'panel refuses to render the reassuring version of a failed read.'));
  }
}

// THE DISCLOSURE'S LAST SENTENCE IS A FACT ABOUT THE RUNNING PROCESS, so it is
// read from the process rather than written into the HTML. Hardcoding a tunnel
// operator would make the page lie on localhost; omitting one would make it lie
// behind a tunnel. The server answers /disclosure.json with whichever is true,
// and this renders the matching sentence. On a failure it says the UNKNOWN
// case -- never the reassuring one -- because a page that cannot tell whether
// it is exposed must not imply that it is not.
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
