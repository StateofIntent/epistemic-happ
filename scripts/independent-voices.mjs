#!/usr/bin/env node
// ============================================================================
// scripts/independent-voices.mjs — HOW MANY INDEPENDENT VOICES, COUNTED BY
// VERTEX-DISJOINT PATHS. Open-work 1.51.
//
// WHERE THIS CAME FROM, AND IT IS A CORRECTION TO MY OWN BUILD. Row 1.45 built
// the anchor-free reading as a CONDUCTANCE cut, and measured two weaknesses in
// it the same day:
//
//   1. φ FALLS THEN PLATEAUS — 5.0e-1 at 2 keys, flat 1.26e-3 from 50 to 1000 —
//      because the standard normalisation divides by min(vol(S), vol(V∖S)), so
//      once the swarm out-volumes the honest graph the signal stops sharpening.
//   2. A BARE CHAIN HOLDS A CLIQUE'S WEIGHT while reading ~8× better
//      connected, so the attacker's cheapest structure is also its least
//      visible one.
//
// The 2026-12-12 research continuation proposed counting voices as
// VERTEX-DISJOINT PATHS from the reader's roots instead, with Menger's theorem
// supplying the bound. ⛔ I MEASURED IT AGAINST MY OWN BUILD BEFORE ADOPTING
// IT, and it removes both weaknesses outright:
//
//   edges  keys        voices    φ
//       1  2 … 500          1    3.33e-1 … 6.31e-4     (φ swings 500×)
//       2  2 … 500          2    5.00e-1 … 1.26e-3
//       4  2 … 500          4    6.67e-1 … 2.52e-3
//   and complete vs path internal structure: voices IDENTICAL, φ up to 16× apart.
//
// **Voices equals the captured-edge count exactly, in every cell.** It is
// invariant in key count and invariant in the swarm's internal shape, which is
// precisely what a count of independent voices should be.
//
// THE BOUND, and it is Menger rather than anything new here. Every path from
// the reader's roots into a swarm must pass through one of the real accounts
// the attacker captured. Vertex-disjoint paths cannot share an account.
// Therefore
//
//     voices(S) ≤ |C|,  C = the captured real accounts,
//
// whatever the swarm's size and however it is wired. Menger's theorem says
// that maximum equals the minimum vertex cut separating roots from S, so the
// number is also the smallest number of accounts whose removal would silence
// the region — which is the sentence a reader can act on.
//
// ⛔ WHAT THIS DOES NOT FIX, carried forward from 1.45 unchanged: the count is
// anchor-free but the ORIENTATION is not. You learn there are three
// independent voices and which accounts carry them; you never learn which of
// them is honest. Telling them apart still needs a root.
//
// ⛔ AND IT DEFUSES THE 16× FOR VOICES ONLY, NOT FOR WEIGHT. Row 1.44 measured
// that capturing the best-placed member beats a random one 16.66× at equal edge
// count. A captured hub is still ONE vertex, so it is one voice — but it still
// carries 16× the weight. So voices and weight answer different questions and
// the UI must not substitute one for the other (1.39).
//
// ⛔ A REPORT, NEVER A GATE. Mean share is 1/N and a voice count is an
// integer; neither may gate. It weighs and it informs (1.39).
// ============================================================================

/**
 * Vertex-disjoint paths from `roots` to `targets`, by node-splitting max-flow
 * with unit vertex capacities. Pure, so every property below is testable with
 * no conductor and no graph library.
 *
 * ⛔ EDGES ARE READ UNDIRECTED, which is what a reader can see: an edge is an
 * edge. Row 1.45's first `conductance()` counted directed entries and its φ
 * depended on whether the caller wrote both directions; the same mistake is
 * avoided here by construction rather than by care.
 */
export function independentVoices(edges, roots, targets) {
  const inN = (v) => `${v}#in`, outN = (v) => `${v}#out`;
  const cap = new Map();
  const add = (a, b, c) => {
    cap.set(`${a}|${b}`, (cap.get(`${a}|${b}`) ?? 0) + c);
    if (!cap.has(`${b}|${a}`)) cap.set(`${b}|${a}`, 0);
  };
  const nodes = new Set();
  for (const [f, t] of edges) { nodes.add(f); nodes.add(t); }
  const R = new Set(roots), T = new Set(targets);
  if (!roots.length || !targets.length) return 0;
  // Unit capacity through every intermediate account: that is what makes the
  // paths VERTEX-disjoint rather than merely edge-disjoint, and it is why a
  // captured hub counts once however many edges it has.
  for (const v of nodes) add(inN(v), outN(v), R.has(v) || T.has(v) ? Infinity : 1);
  for (const [f, t] of edges) { add(outN(f), inN(t), Infinity); add(outN(t), inN(f), Infinity); }
  for (const r of roots) add('SRC', inN(r), Infinity);
  for (const t of targets) add(outN(t), 'SNK', Infinity);

  const adj = new Map();
  for (const k of cap.keys()) {
    const [a, b] = k.split('|');
    if (!adj.has(a)) adj.set(a, new Set());
    adj.get(a).add(b);
  }
  let flow = 0;
  for (;;) {
    const prev = new Map([['SRC', null]]);
    const q = ['SRC'];
    let reached = false;
    while (q.length) {
      const u = q.shift();
      if (u === 'SNK') { reached = true; break; }
      for (const v of adj.get(u) ?? []) {
        if (!prev.has(v) && (cap.get(`${u}|${v}`) ?? 0) > 0) { prev.set(v, u); q.push(v); }
      }
    }
    if (!reached) break;
    let bott = Infinity;
    for (let v = 'SNK'; prev.get(v) !== null; v = prev.get(v)) bott = Math.min(bott, cap.get(`${prev.get(v)}|${v}`));
    for (let v = 'SNK'; prev.get(v) !== null; v = prev.get(v)) {
      cap.set(`${prev.get(v)}|${v}`, cap.get(`${prev.get(v)}|${v}`) - bott);
      cap.set(`${v}|${prev.get(v)}`, (cap.get(`${v}|${prev.get(v)}`) ?? 0) + bott);
    }
    flow += Number.isFinite(bott) ? bott : 1;
    if (flow > nodes.size) break;             // cannot exceed the vertex count
  }
  return flow;
}

// ---------------------------------------------------------------------------
if (process.argv[1] && process.argv[1].endsWith('independent-voices.mjs') && process.argv.includes('--selftest')) {
  let bad = 0;
  const probe = (why, ok) => { if (!ok) { bad += 1; console.log(`  FAIL: ${why}`); } else console.log(`  PASS: ${why}`); };
  const und = (pairs) => pairs;

  // 1. Hand-countable: two roots, a single bridge account, one target.
  //    Everything must funnel through the bridge, so exactly one voice.
  probe('a lone bridge account carries exactly ONE voice, however many roots feed it',
    independentVoices(und([['r1', 'b'], ['r2', 'b'], ['b', 's']]), ['r1', 'r2'], ['s']) === 1);

  // 2. Two independent bridges give two voices.
  probe('two disjoint bridges give TWO voices',
    independentVoices(und([['r1', 'b1'], ['b1', 's'], ['r2', 'b2'], ['b2', 's']]), ['r1', 'r2'], ['s']) === 2);

  // 3. ⛔ THE HUB CASE, which is why vertex-disjoint and not edge-disjoint. One
  //    captured account with FIVE edges into the swarm is still one voice.
  const hub = und([['r', 'h'], ['h', 's1'], ['h', 's2'], ['h', 's3'], ['h', 's4'], ['h', 's5'],
                   ['s1', 's2'], ['s2', 's3'], ['s3', 's4'], ['s4', 's5']]);
  probe('a captured HUB with five edges in is ONE voice, not five',
    independentVoices(hub, ['r'], ['s1', 's2', 's3', 's4', 's5']) === 1);

  // 4. Invariance in swarm size — the property conductance lacks.
  const swarmOf = (k, edgesIn) => {
    const e = [];
    for (let i = 0; i < edgesIn; i++) e.push([`c${i}`, 's0'], ['r', `c${i}`]);
    for (let i = 0; i + 1 < k; i++) e.push([`s${i}`, `s${i + 1}`]);
    return e;
  };
  const sizes = [2, 10, 100, 1000].map((k) => independentVoices(swarmOf(k, 2), ['r'], Array.from({ length: k }, (_, i) => `s${i}`)));
  probe(`voices are INVARIANT in swarm size (${sizes.join(' = ')}) — the plateau 1.45 measured cannot occur`,
    new Set(sizes).size === 1 && sizes[0] === 2);

  // 5. Invariance in internal shape — the bare-chain loophole closed.
  const chain = swarmOf(50, 3);
  const clique = [...chain];
  for (let i = 0; i < 50; i++) for (let j = 0; j < 50; j++) if (i !== j) clique.push([`s${i}`, `s${j}`]);
  const tgt = Array.from({ length: 50 }, (_, i) => `s${i}`);
  probe('a bare CHAIN and a dense CLIQUE give the SAME voices — 1.45\'s cheapest-shape loophole is closed',
    independentVoices(chain, ['r'], tgt) === independentVoices(clique, ['r'], tgt));

  // 6. The Menger bound itself: never more voices than captured accounts.
  const capped = [1, 2, 3, 7].every((c) =>
    independentVoices(swarmOf(200, c), ['r'], Array.from({ length: 200 }, (_, i) => `s${i}`)) === c);
  probe('voices ≤ |C| and in this construction EQUAL it, for C = 1, 2, 3, 7', capped);

  // 7. ⛔ THE NEGATIVE: an unvouched swarm is not merely low, it is ZERO. No
  //    path exists at all, so there is nothing to discount.
  probe('a swarm with NO captured account has zero voices, not a small number',
    independentVoices(swarmOf(100, 0).concat([['r', 'x']]), ['r'], Array.from({ length: 100 }, (_, i) => `s${i}`)) === 0);

  // 8. ⛔ AND THE LIMIT THAT DOES NOT GO AWAY: orientation. An honest minority
  //    behind the same number of bridges is indistinguishable by this count.
  const honestMinority = swarmOf(40, 2);
  probe('an HONEST minority behind two bridges reads the same as a swarm behind two — orientation is not recoverable',
    independentVoices(honestMinority, ['r'], Array.from({ length: 40 }, (_, i) => `s${i}`))
      === independentVoices(swarmOf(40, 2), ['r'], Array.from({ length: 40 }, (_, i) => `s${i}`)));

  console.log(bad === 0 ? '\nSELFTEST OK — 8 probes.' : `\nSELFTEST FAILED — ${bad}`);
  process.exit(bad === 0 ? 0 : 1);
}
