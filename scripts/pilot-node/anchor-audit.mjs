// THE ANCHOR AUDIT — what, if anything, sets the LEVEL of this discourse.
// READ-ONLY. Connects to the always-on conductor, reads the live network,
// writes nothing to the DHT. docs/anchor-classes.md is the full argument;
// docs/open-work.md rows 8.123+ record the transfer this implements.
//
// THE THEOREM THIS INSTRUMENT APPLIES arrived three times independently in
// the sibling biology inquiry, which is the strongest provenance anything in
// that corpus has (rows 8.110, 8.117, 8.120):
//
//   statistics  a readout built from CONTRASTS between sites is exactly blind
//               to any quantity shared by all of them (§11.219, Theorem 4)
//   economics   real fundamentals fix only RELATIVE prices; the PRICE LEVEL
//               needs a nominal anchor from outside the real economy (§11.226)
//   physics     local laws act on gradients and cannot see a uniform shift
//               (§11.229)
//
// APPLIED HERE: every instrument this protocol owns is a CONTRAST. A critique
// compares a claim with evidence or with another claim; a retraction compares
// an author's present position with their past one; `get_standing`
// (coordinator:9773) is claims -> critique closure -> causal heights, a pure
// graph function; `get_discourse_health` (coordinator:4950) reports a RATIO.
// The biology corpus's own form of this: a relational space is a graph, every
// invariant of a bare graph is a count, and a count carries no unit. So a
// discourse in which EVERY claim shares one bias is invisible to every one of
// those reads — the shared part is the common mode, and contrast instruments
// are blind to it BY THEOREM, not by implementation defect. No amount of
// critique volume fixes it, the same way no amount of relative-price data
// yields a price level.
//
// WHAT COULD ANCHOR THE LEVEL — the five classes from §11.226, mapped onto
// the shapes that actually exist in this DNA:
//
//   commodity    a fixed external standard. None exists for claims; the
//                biology's a0 has no epistemic analogue. Absent by nature.
//   quantity     a fixed issue of engagement tokens — the critique budget.
//                Enforced, but it anchors EFFORT, not validity.
//   rate         rate ceilings: control the flow, no validity target. The
//                biology's eight E. coli lines: the level drifts.
//   peg          import another system's level: Evidence.source_url
//                (integrity:294), EvidenceType::Measurement/Study,
//                ExternalCritique (integrity:540 — the handle is unverifiable,
//                only the importer is bound). A peg is as strong as the thing
//                pegged to, and A SINGLE SHARED PEG IS THE COMMON MODE WEARING
//                AN ANCHOR COSTUME — if every claim cites one source, the
//                discourse is anchored to that source's bias, which is why
//                this audit counts DISTINCT outward sources, not just pointers.
//   obligation   costs payable only in protocol-enforced acts: the author
//                binding, the 30-day attestation tenure, the constitution a
//                membrane founder must publish first, replication_attempted
//                bound at write time. ENFORCED rather than ESTIMATED, so this
//                class escapes the theorem's scope (it ranges over estimators)
//                — and it is the only class a validation layer can deliver.
//                But note what it anchors: COMMITMENT, never truth.
//
// AND THE PROTOCOL HAS ALREADY PAID ONCE FOR MISFILING A QUANTITY ACROSS THIS
// LINE. Row 1.24: the commitment index is described outward as
// validation-enforced and measured as coordinator convention —
// `validate_pre_registration` contains ZERO references to the link type the
// denominator counts. An obligation anchor that is actually an estimator is
// the exact failure class this taxonomy exists to name.
//
// WHAT THIS AUDIT REFUSES TO DO: it does not produce a credibility score.
// A score would be one more graph function. It reports which anchor classes
// are PRESENT, with counts, and says plainly when the level is unanchored.
// First live run, 2026-12-05 — and the pre-run draft of this header guessed
// UNANCHORED and was wrong, which is why the figure is quoted and not
// paraphrased: 12 claims, 4 contrasts, 3 outward pointers over 2 distinct
// sources (one a self-peg to this project's own repository), 0 membranes,
// foreign imports structurally unreachable -> PEGGED, thinly. The level
// hangs from two external sources and otherwise from nothing (row 7.51:
// the page is thin because the network is thin).
//
//   node scripts/pilot-node/anchor-audit.mjs                 live audit
//   node scripts/pilot-node/anchor-audit.mjs --selftest      classifier only,
//                                                            no conductor
//
// `node_modules` here is the same gitignored symlink convention as verify.mjs
// — WHICH CI DOES NOT HAVE, so both external imports are DYNAMIC and live-path
// only. The first version imported @msgpack/msgpack at top level and the
// selftest — a pure function over plain objects, needing nothing — failed on
// the runner with ERR_MODULE_NOT_FOUND before a single probe ran. A selftest
// that cannot load is indistinguishable from a selftest that failed, so the
// dependency boundary now matches the test boundary.

import { readFileSync } from 'node:fs';

const ADMIN = Number(arg('--admin', '9499'));
const APP_ID = arg('--app-id', 'epistemic-net-a');
const DOMAIN = arg('--domain', 'morphogenesis');

function arg(name, dflt) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : dflt;
}

const entryHashOf = (record) => record.signed_action.hashed.content.data.entry_hash;

// ---------------------------------------------------------------------------
// THE CLASSIFIER — a pure function over decoded entries, so the selftest
// exercises the SAME code the live path runs (the applet-view lesson: a check
// that tests a reimplementation certifies nothing).
// ---------------------------------------------------------------------------
// A TYPE LABEL IS NOT AN ANCHOR, AND THE FIRST VERSION OF THIS COUNTED IT AS
// ONE. `EvidenceType::{Measurement, Study, CaseReport}` with no `source_url`
// is an ASSERTION that world-contact happened, authored by a participant and
// stored in this graph — a reader cannot follow it anywhere. By the theorem's
// own logic an anchor has to come from OUTSIDE the system, and an unresolvable
// claim that a study exists has exactly the outward reach of the claim it
// supports, which is none.
//
// Counting it as outward also collapsed differently: two entirely different
// unresolvable studies (diatomic spectroscopic constants; a reaction-diffusion
// circuit) both bucketed to the single identity "type:Study", so the same
// figure over-counted anchoring and under-counted diversity at once. A number
// wrong in two directions is not interpretable, which is worse than a number
// that is simply low.
//
// So resolvable pointers and claimed world-contact are now counted SEPARATELY,
// the verdict is computed from resolvable pointers only, and the claimed kind
// is still reported — it is real information about what the discourse is
// reaching for, and hiding it would be its own distortion.
const WORLD_TYPES = new Set(['Measurement', 'Study', 'CaseReport']);

export function classify({ claims, critiquesByClaim, retractionsByClaim, evidenceByHash, membranes }) {
  const perClaim = [];
  const outwardSources = new Set();
  let contrasts = 0;
  let evidenceRefs = 0;
  let evidenceResolved = 0;
  let outwardPointers = 0;
  let claimedWorldContact = 0;

  for (const claim of claims) {
    const critiques = critiquesByClaim.get(claim.key) ?? [];
    const retractions = retractionsByClaim.get(claim.key) ?? [];
    contrasts += critiques.length + retractions.length;

    let outward = 0;
    const hashes = [
      ...(claim.entry.evidence_hashes ?? []),
      ...critiques.flatMap((c) => c.evidence_hashes ?? []),
    ];
    evidenceRefs += hashes.length;
    for (const h of hashes) {
      const ev = evidenceByHash.get(String(h));
      if (!ev) continue; // unresolved: counted, never classified
      evidenceResolved += 1;
      const url = (ev.source_url ?? '').trim();
      if (url) {
        outward += 1;
        outwardPointers += 1;
        outwardSources.add(hostOf(url)); // one identity per host, not per pointer
      } else if (WORLD_TYPES.has(String(ev.evidence_type))) {
        claimedWorldContact += 1; // asserted, unresolvable — see the note above
      }
    }
    perClaim.push({
      key: claim.key,
      content: String(claim.entry.content ?? '').slice(0, 72),
      critiques: critiques.length,
      retractions: retractions.length,
      outward,
      anchored: outward > 0,
    });
  }

  const anchoredClaims = perClaim.filter((c) => c.anchored).length;
  const distinct = outwardSources.size;
  // The three-valued verdict, and the middle case is the trap this exists for:
  // pointers without diversity is a peg to one foreign system's bias.
  const verdict = outwardPointers === 0
    ? 'UNANCHORED'
    : distinct === 1
      ? 'SINGLE-PEG'
      : 'PEGGED';

  return {
    claims: perClaim.length,
    contrasts,
    evidenceRefs,
    evidenceResolved,
    outwardPointers,
    claimedWorldContact,
    anchoredClaims,
    distinctOutwardSources: distinct,
    outwardHosts: [...outwardSources],
    membranes: membranes.length,
    perClaim,
    verdict,
  };
}

function hostOf(url) {
  try { return new URL(url).host || url; } catch { return url; }
}

// ---------------------------------------------------------------------------
// SELFTEST — both arms of every verdict observed, no conductor required.
// ---------------------------------------------------------------------------
async function selftest() {
  const mk = (claims, evidence) => classify({
    claims: claims.map((c, i) => ({ key: `k${i}`, entry: c })),
    critiquesByClaim: new Map(),
    retractionsByClaim: new Map(),
    evidenceByHash: new Map(Object.entries(evidence)),
    membranes: [],
  });
  const t = [];
  const probe = (name, got, want) => t.push({ name, ok: got === want, got, want });

  // Arm 1: no evidence at all -> UNANCHORED.
  probe('bare graph is UNANCHORED', mk(
    [{ content: 'a', evidence_hashes: [] }, { content: 'b', evidence_hashes: [] }], {},
  ).verdict, 'UNANCHORED');

  // Arm 2: evidence exists but none points outward -> still UNANCHORED.
  probe('inward-only evidence is UNANCHORED', mk(
    [{ content: 'a', evidence_hashes: ['e1'] }],
    { e1: { evidence_type: 'Text', source_url: null } },
  ).verdict, 'UNANCHORED');

  // Arm 3: every claim pegged to ONE host -> SINGLE-PEG, the common mode in
  // an anchor costume. This is the case a bare pointer count calls healthy.
  const single = mk(
    [{ content: 'a', evidence_hashes: ['e1'] }, { content: 'b', evidence_hashes: ['e2'] }],
    {
      e1: { evidence_type: 'Text', source_url: 'https://one.example/x' },
      e2: { evidence_type: 'Text', source_url: 'https://one.example/y' },
    },
  );
  probe('one shared host is SINGLE-PEG', single.verdict, 'SINGLE-PEG');
  probe('...with 2 pointers', single.outwardPointers, 2);
  probe('...and 1 distinct source', single.distinctOutwardSources, 1);

  // Arm 4: two RESOLVABLE hosts -> PEGGED.
  const pegged = mk(
    [{ content: 'a', evidence_hashes: ['e1'] }, { content: 'b', evidence_hashes: ['e2'] }],
    {
      e1: { evidence_type: 'Study', source_url: 'https://one.example/a' },
      e2: { evidence_type: 'Text', source_url: 'https://two.example/z' },
    },
  );
  probe('two resolvable hosts are PEGGED', pegged.verdict, 'PEGGED');
  probe('...with 2 distinct sources', pegged.distinctOutwardSources, 2);

  // Arm 4b: A TYPE LABEL IS NOT AN ANCHOR. Measurement/Study/CaseReport with
  // no source_url is an unresolvable assertion of world-contact: counted and
  // reported, never treated as a pointer out of the graph. This arm is the
  // one that changed the LIVE verdict from PEGGED to SINGLE-PEG, so it is
  // asserted rather than assumed.
  const claimed = mk(
    [{ content: 'a', evidence_hashes: ['e1'] }, { content: 'b', evidence_hashes: ['e2'] }],
    {
      e1: { evidence_type: 'Study', source_url: null },
      e2: { evidence_type: 'Measurement', source_url: null },
    },
  );
  probe('bare types do not anchor', claimed.verdict, 'UNANCHORED');
  probe('...they contribute no pointers', claimed.outwardPointers, 0);
  probe('...and are counted separately', claimed.claimedWorldContact, 2);
  // and they must not be silently mistaken for diversity alongside a real host
  const mixed = mk(
    [{ content: 'a', evidence_hashes: ['e1'] }, { content: 'b', evidence_hashes: ['e2'] }],
    {
      e1: { evidence_type: 'Study', source_url: null },
      e2: { evidence_type: 'Text', source_url: 'https://only.example/z' },
    },
  );
  probe('one host plus a bare type is SINGLE-PEG', mixed.verdict, 'SINGLE-PEG');
  probe('...claimed contact still reported', mixed.claimedWorldContact, 1);

  // Arm 5: unresolved evidence is counted and never classified — a fetch
  // failure must not masquerade as an anchor or as its absence.
  const unresolved = mk([{ content: 'a', evidence_hashes: ['missing'] }], {});
  probe('unresolved evidence stays unresolved', unresolved.evidenceResolved, 0);
  probe('...and does not anchor', unresolved.verdict, 'UNANCHORED');
  probe('...but the reference is counted', unresolved.evidenceRefs, 1);

  // Arm 6: THE READ PAGE'S PANEL MUST FAIL CLOSED, and this is asserted here
  // because the claim was made before it was tested. The panel shares this
  // file's classification but not its code, so what is checked is the
  // INVARIANT both must hold: a failed read renders NO verdict and NO figures.
  // Checked against the real source in site/read/app.js, not a copy of it.
  // (The first version of this probe reported a false positive: it grepped for
  // "no anchors" and matched the panel's own disclaimer — "that is different
  // from there being no anchors" — so the detector was flagging the honest
  // sentence as the dishonest one. It now asks whether a verdict element was
  // emitted at all, which cannot be satisfied by prose.)
  // (The page split its panel in two when it gained the static-snapshot path:
  // renderAnchorsLive computes from the gateway and DELEGATES its success
  // path to renderAnchorsFromData, which renders precomputed numbers. The
  // probe therefore extracts from renderAnchorsFromData onward so the
  // delegate is in scope, and drives renderAnchorsLive — the arm whose reads
  // can fail. This probe is what caught the rename: it failed CI on #718 with
  // "renderAnchors is not defined", which is the gate doing its job.)
  try {
    const src = readFileSync(new URL('../../site/read/app.js', import.meta.url), 'utf8');
    const body = src.slice(src.indexOf('function renderAnchorsFromData'), src.indexOf('// THE DISCLOSURE'));
    for (const failOn of ['get_membranes', 'get_evidence']) {
      const slot = { hidden: true, children: [], replaceChildren(...n) { this.children = n; } };
      globalThis.document = { getElementById: (id) => (id === 'anchors' ? slot : null) };
      globalThis.el = (tag, cls, text) => ({ tag, cls, textContent: text ?? '', children: [], append(...k) { this.children.push(...k); } });
      globalThis.entryOf = () => ({ evidence_hashes: [[1, 2, 3]] });
      globalThis.call = async (f) => { if (f === failOn) throw new Error('simulated read failure'); return []; };
      // eslint-disable-next-line no-new-func
      await new Function(`${body}; return renderAnchorsLive;`)()([{}], [{ critiques: [], retractions: [] }]);
      const has = (c) => slot.children.some((n) => (n.cls ?? '') === c);
      probe(`panel emits no verdict when ${failOn} fails`, has('anchor-verdict'), false);
      probe(`panel emits no figures when ${failOn} fails`, has('anchor-row'), false);
    }
  } catch (e) {
    probe('panel fail-closed probe could run', String(e.message), '(readable)');
  }

  for (const r of t) {
    console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} ${r.name}: ${JSON.stringify(r.got)}`
      + (r.ok ? '' : ` (want ${JSON.stringify(r.want)})`));
  }
  const bad = t.filter((r) => !r.ok);
  console.log(bad.length
    ? `\nSELFTEST FAILED — ${bad.length} of ${t.length}`
    : `\nSELFTEST OK — ${t.length} probes; all three verdicts, the unresolved arm and the page's two fail-closed paths`
      + ' were each observed, so no verdict is reachable only in prose.');
  process.exit(bad.length ? 1 : 0);
}

// ---------------------------------------------------------------------------
// LIVE PATH — read-only against the always-on conductor.
// ---------------------------------------------------------------------------
async function live() {
  const { AdminWebsocket, AppWebsocket, CellType } = await import('@holochain/client');
  const { decode } = await import('@msgpack/msgpack');
  const entryOf = (record) => {
    const e = record?.entry?.Present?.entry;
    return e ? decode(Uint8Array.from(e)) : null;
  };
  const admin = await AdminWebsocket.connect({
    url: new URL(`ws://localhost:${ADMIN}`), wsClientOptions: { origin: 'anchor-audit' },
  });
  const interfaces = await admin.listAppInterfaces();
  const port = interfaces[0]?.port
    ?? (await admin.attachAppInterface({ allowed_origins: 'anchor-audit' })).port;
  const { token } = await admin.issueAppAuthenticationToken({ installed_app_id: APP_ID });
  const app = await AppWebsocket.connect({
    url: new URL(`ws://localhost:${port}`), token, wsClientOptions: { origin: 'anchor-audit' },
  });
  const info = await app.appInfo();
  for (const cells of Object.values(info.cell_info)) {
    for (const c of cells) {
      if (c?.type === CellType.Provisioned) await admin.authorizeSigningCredentials(c.value.cell_id);
    }
  }
  const call = (fn, payload) => app.callZome(
    { role_name: 'epistemic', zome_name: 'epistemic_coordinator', fn_name: fn, payload }, 60000,
  );

  const membranes = (await call('get_membranes', null)) ?? [];
  const claimRecords = (await call('get_claims_by_domain', DOMAIN)) ?? [];

  const claims = [];
  const critiquesByClaim = new Map();
  const retractionsByClaim = new Map();
  const evidenceByHash = new Map();

  for (const record of claimRecords) {
    const entry = entryOf(record);
    if (!entry) continue;
    const key = String(entryHashOf(record));
    claims.push({ key, entry });

    const eh = entryHashOf(record);
    const critiques = ((await call('get_critiques_for', eh)) ?? [])
      .map(entryOf).filter(Boolean);
    const retractions = ((await call('get_retractions_for_claim', eh)) ?? [])
      .map(entryOf).filter(Boolean);
    critiquesByClaim.set(key, critiques);
    retractionsByClaim.set(key, retractions);

    const hashes = [
      ...(entry.evidence_hashes ?? []),
      ...critiques.flatMap((c) => c.evidence_hashes ?? []),
    ];
    for (const h of hashes) {
      const k = String(h);
      if (evidenceByHash.has(k)) continue;
      const ev = await call('get_evidence', h).catch(() => null);
      if (ev) evidenceByHash.set(k, ev);
    }
  }

  const r = classify({ claims, critiquesByClaim, retractionsByClaim, evidenceByHash, membranes });

  console.log(`ANCHOR AUDIT — app '${APP_ID}', domain '${DOMAIN}', read-only, ${new Date().toISOString().slice(0, 10)}`);
  console.log('');
  console.log(`  contrasts (critiques + retractions)   ${r.contrasts}  over ${r.claims} claims`);
  console.log(`  evidence references                   ${r.evidenceRefs} (${r.evidenceResolved} resolved)`);
  console.log(`  resolvable pointers out (peg class)   ${r.outwardPointers}, ${r.distinctOutwardSources} distinct host(s)`
    + (r.outwardHosts.length ? `: ${r.outwardHosts.join(', ')}` : ''));
  console.log(`  claimed world-contact, unresolvable    ${r.claimedWorldContact} (typed Measurement/Study/CaseReport, no URL — NOT counted as anchors)`);
  console.log(`  claims with any outward anchor        ${r.anchoredClaims} of ${r.claims}`);
  console.log(`  membranes (constitution anchors)      ${r.membranes}`);
  console.log(`  foreign imports                       ${r.membranes === 0 ? 'unreadable — the read resolves through a Membrane and none exists' : '(readable; not yet audited here)'}`);
  console.log('');
  for (const c of r.perClaim) {
    console.log(`    ${c.anchored ? 'pegged  ' : 'floating'}  c${c.critiques} r${c.retractions} e${c.outward}  ${c.content}`);
  }
  console.log('');
  console.log(`  VERDICT: ${r.verdict}`);
  if (r.verdict === 'UNANCHORED') {
    console.log('  Every quantity computable from this surface is a contrast or a count over');
    console.log('  the graph. By the common-mode theorem — derived independently in statistics,');
    console.log('  economics and physics — such readouts are exactly blind to anything all');
    console.log('  claims share. Whether this discourse tracks anything is NOT MEASURABLE from');
    console.log('  inside it, and this line is the honest rendering of that: not a low score,');
    console.log('  the absence of the quantity a score would claim to be.');
  } else if (r.verdict === 'SINGLE-PEG') {
    console.log('  All resolvable pointers go to ONE host. That is a peg to a single foreign');
    console.log('  system: the discourse inherits its level — and its bias — whole. The common');
    console.log('  mode has not been removed; it has been outsourced.');
    console.log(`  Host: ${r.outwardHosts.join(', ')}. If that host is this project's own, the`);
    console.log('  peg is CIRCULAR and anchors nothing at all — check before reading it as');
    console.log('  external contact.');
  } else {
    console.log('  Outward pointers exist and are diverse. The level is pegged to the systems');
    console.log('  they resolve to — as strong as those systems, and no stronger. Obligation-');
    console.log('  class anchors (tenure, constitution, author binding) bound COMMITMENT only;');
    console.log('  nothing in any class anchors truth. This report refuses to rank claims.');
  }

  await app.client.close();
  await admin.client.close();
}

if (process.argv.includes('--selftest')) await selftest();
else await live();
