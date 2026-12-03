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
