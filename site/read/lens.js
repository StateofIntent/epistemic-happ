// ============================================================================
// site/read/lens.js — the reader-relative conserved share, in the browser.
//
// A FAITHFUL PORT, NOT A REIMPLEMENTATION. This mirrors, rule for rule,
// `conserved_share_pure` and `bounded_conserved_share` in
// dna/coordinator/src/lib.rs (items 614/616, open-work 3.11q): personalized
// PageRank from the reader's roots over GATED edges only, dangling weight and
// outside-set flow returning TO THE ROOTS (§8.1 — never uniform, which hands
// a dangling swarm share in proportion to its size), targets deduped before
// the TRUE out-degree is counted, self-edges dropped (1.27), reader-reachable
// scope with a route-preserving prune that never fails globally. The port is
// pinned to the Rust by scripts/check-lens-mirror.mjs, which re-runs the Rust
// selftests' property fixtures on this code and cross-checks tiny graphs
// against an independent exact linear solve — drift from the Rust semantics
// is a CI red, not a quiet divergence (the flash-sim mirror's pattern).
//
// WHY THE SHARE IS COMPUTED HERE AT ALL. The public page renders a static
// snapshot (no conductor), and a reader-relative lens cannot be precomputed:
// the whole point is that the ROOTS ARE THE READER'S, chosen after the export.
// So the export carries the raw gated edge list (public DHT links) and this
// file computes the lens the reader chose, in the reader's own browser.
//
// ⛔ 1.39 HOLDS HERE TOO: these functions return WEIGHTS and flags, nothing
// else — no rank, no visibility. What the page does with them is the page's
// act, labeled as the reader's own lens, never the protocol's verdict.
//
// Agent keys are strings (base64); the Rust's AgentPubKey equality maps to
// string equality. Constants mirror the Rust values by name.
// ============================================================================

export const MAX_SHARE_NODES = 2000;
export const SHARE_REACH_CEILING = 50000;
export const SHARE_MAX_ITER = 200;
export const SHARE_TOL = 1e-9;
export const SHARE_ALPHA_DEFAULT = 0.15;

/**
 * Mirror of `conserved_share_pure`. `outAttests(key) -> string[]` returns whom
 * `key` attests (weight flows attester -> attested). `dangling` is 'toRoots'
 * in production; 'uniform' exists ONLY so the selftest can prove it breaks
 * splitting-neutrality, exactly as the Rust enum does.
 * Returns { shares: Map<string,number>, converged, iterations }.
 */
export function conservedSharePure(roots, nodes, alpha, outAttests, dangling, maxIter, tol) {
  const empty = () => ({ shares: new Map(), converged: true, iterations: 0 });
  const n = nodes.length;
  if (n === 0) return empty();
  const idx = new Map(nodes.map((a, i) => [a, i]));

  // Per node: dedupe targets, drop self-edges, THEN count the TRUE out-degree,
  // THEN split in-set from outside — the review-fix order the Rust states is
  // load-bearing (truncating to in-set targets would shrink the denominator
  // and loosen the flow bound exactly where the bounding happens).
  const inTargets = Array.from({ length: n }, () => []);
  const trueOutdeg = new Array(n).fill(0);
  nodes.forEach((a, i) => {
    const seen = new Set();
    for (const v of outAttests(a)) {
      if (v === a || seen.has(v)) continue;
      seen.add(v);
      trueOutdeg[i] += 1;
      const j = idx.get(v);
      if (j !== undefined) inTargets[i].push(j);
    }
  });

  // Personalization e_R: uniform over the roots present. No root in `nodes`
  // means no lens — empty, never an invented uniform one.
  const rootIdx = roots.map((r) => idx.get(r)).filter((i) => i !== undefined);
  if (rootIdx.length === 0) return empty();
  const er = 1.0 / rootIdx.length;
  const e = new Array(n).fill(0);
  for (const ri of rootIdx) e[ri] = er;
  const uniform = 1.0 / n;

  let pi = e.slice();
  let converged = false;
  let iterations = 0;
  for (let it = 0; it < maxIter; it += 1) {
    iterations += 1;
    const next = new Array(n).fill(0);
    for (let i = 0; i < n; i += 1) next[i] += alpha * e[i]; // teleport to roots
    // Weight that returns to the roots: a dangling node's whole (1−α) share,
    // PLUS every node's portion aimed at targets OUTSIDE the bounded set.
    let toRoots = 0;
    for (let i = 0; i < n; i += 1) {
      if (trueOutdeg[i] === 0) {
        toRoots += (1 - alpha) * pi[i];
        continue;
      }
      const per = (1 - alpha) * pi[i] / trueOutdeg[i];
      for (const j of inTargets[i]) next[j] += per;
      toRoots += per * (trueOutdeg[i] - inTargets[i].length);
    }
    if (dangling === 'toRoots') {
      for (let i = 0; i < n; i += 1) next[i] += toRoots * e[i];
    } else {
      for (let i = 0; i < n; i += 1) next[i] += toRoots * uniform;
    }
    let diff = 0;
    for (let i = 0; i < n; i += 1) diff += Math.abs(next[i] - pi[i]);
    pi = next;
    if (diff < tol) { converged = true; break; }
  }
  return { shares: new Map(nodes.map((a, i) => [a, pi[i]])), converged, iterations };
}

/**
 * Mirror of `bounded_conserved_share`: reader-reachable scope, candidates
 * forced in (an unreachable one reports no-gated-path, never silent absence),
 * route-preserving prune that NEVER fails globally (a loud failure at a cap is
 * an attacker-flippable off-switch for every reader's lens, 3.11l).
 * `outEdges` is a Map<string, string[]>. Returns { shares, reachable,
 * understated, prunedMass, converged, coverageIncomplete }.
 */
export function boundedConservedShare(roots, candidates, outEdges, alpha,
  cap = MAX_SHARE_NODES, collectCeiling = SHARE_REACH_CEILING) {
  // Forward reachability from the roots (LIFO, as the Rust walks it). The
  // ceiling is NOT the prune cap: reachability must find an honest candidate's
  // route even when a swarm inflates the graph.
  const reachable = new Set();
  const frontier = roots.slice();
  let hitCeiling = false;
  while (frontier.length) {
    const u = frontier.pop();
    if (reachable.has(u)) continue;
    if (reachable.size >= collectCeiling) { hitCeiling = true; break; }
    reachable.add(u);
    for (const v of outEdges.get(u) ?? []) if (!reachable.has(v)) frontier.push(v);
  }

  // Route nodes = reachable ancestors of the candidates, plus roots and the
  // candidates themselves — kept unprunable so an honest minority's few
  // low-weight intermediaries are never what the prune drops first (631).
  const reverse = new Map();
  for (const [u, outs] of outEdges) {
    if (!reachable.has(u)) continue;
    for (const v of outs) {
      if (reachable.has(v)) {
        if (!reverse.has(v)) reverse.set(v, []);
        reverse.get(v).push(u);
      }
    }
  }
  const route = new Set();
  const rfrontier = candidates.filter((c) => reachable.has(c));
  while (rfrontier.length) {
    const v = rfrontier.pop();
    if (route.has(v)) continue;
    route.add(v);
    for (const u of reverse.get(v) ?? []) if (!route.has(u)) rfrontier.push(u);
  }
  for (const r of roots) route.add(r);

  let nodeSet = [...reachable];
  for (const c of candidates) if (!reachable.has(c)) nodeSet.push(c);
  const outClosure = (a) => outEdges.get(a) ?? [];

  let coverageIncomplete = hitCeiling;
  const understated = new Set();
  let prunedMass = 0;
  if (nodeSet.length > cap) {
    coverageIncomplete = true;
    const prePrune = nodeSet.slice();
    // Approximate pass to rank off-route nodes AND to bound the rerouted mass.
    const approx = conservedSharePure(roots, nodeSet, alpha, outClosure, 'toRoots', 20, 1e-6);
    const w = (a) => approx.shares.get(a) ?? 0;
    const forced = new Set([...route, ...roots, ...candidates]);
    if (forced.size <= cap) {
      // Routes fit: keep them all, top up with the heaviest off-route nodes.
      const kept = [...forced];
      const offRoute = nodeSet.filter((a) => !forced.has(a)).sort((a, b) => w(b) - w(a));
      kept.push(...offRoute.slice(0, cap - forced.size));
      nodeSet = kept;
    } else {
      // Degenerate: even the routes exceed the cap. Keep the heaviest routes
      // (always roots + candidates) and FLAG every candidate — a possibly
      // understated share is reported, never silently reduced.
      const ranked = [...forced].sort((a, b) => w(b) - w(a));
      const kept = ranked.slice(0, cap);
      const keptSet = new Set(kept);
      for (const k of [...roots, ...candidates]) if (!keptSet.has(k)) kept.push(k);
      nodeSet = kept;
      for (const c of candidates) understated.add(c);
    }
    const keptNow = new Set(nodeSet);
    for (const a of prePrune) if (!keptNow.has(a)) prunedMass += w(a);
  }

  const res = conservedSharePure(roots, nodeSet, alpha, outClosure, 'toRoots', SHARE_MAX_ITER, SHARE_TOL);
  return {
    shares: res.shares,
    reachable,
    understated,
    prunedMass,
    converged: res.converged,
    coverageIncomplete,
  };
}

/**
 * Mirror of `weighted_share_pure`: w = λ·π + (1−λ)·h, λ clamped to [0,1].
 * ⛔ LINEAR BY CONTRACT — a concave transform (√, log) on either share before
 * combining reopens the splitting attack at the last step (√a₁+√a₂ > √(a₁+a₂));
 * check-lens-mirror.mjs's additivity arm reds if this stops being linear.
 */
export function weightedShare(pi, h, lambda) {
  const l = Math.min(1, Math.max(0, lambda));
  return l * pi + (1 - l) * h;
}

/**
 * The report `get_conserved_share` would assemble, from snapshot data: per
 * requested candidate — share, hasGatedPath (reachable over gated edges from
 * the reader's roots; distinguishes "no gated path" from a genuine zero), and
 * mayBeUnderstated (631's honest-minority flag). `grantEdges` is the exported
 * [granter, grantee] list; multiplicity and self-edges are handled exactly as
 * the extern handles the raw links.
 */
export function lensReport(grantEdges, roots, candidates, alpha = SHARE_ALPHA_DEFAULT) {
  if (!(alpha > 0 && alpha < 1)) throw new Error(`alpha must be in (0,1), got ${alpha}`);
  if (roots.length === 0) {
    // No roots means no lens (the extern's rule), never an invented one.
    return { shares: [], converged: true, coverageIncomplete: false, prunedMass: 0 };
  }
  const outEdges = new Map();
  for (const [granter, grantee] of grantEdges) {
    if (granter === grantee) continue; // 1.27, as the extern drops them
    if (!outEdges.has(granter)) outEdges.set(granter, []);
    outEdges.get(granter).push(grantee);
  }
  const b = boundedConservedShare(roots, candidates, outEdges, alpha);
  return {
    shares: candidates.map((c) => ({
      agent: c,
      share: b.shares.get(c) ?? 0,
      hasGatedPath: b.reachable.has(c),
      mayBeUnderstated: b.understated.has(c),
    })),
    converged: b.converged,
    coverageIncomplete: b.coverageIncomplete,
    prunedMass: b.prunedMass,
  };
}
