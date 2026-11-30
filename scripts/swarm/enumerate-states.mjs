#!/usr/bin/env node
// ============================================================================
// scripts/swarm/enumerate-states.mjs — the swarm's entire behaviour space, in
// one place.
//
// WHY THIS EXISTS. `check-dispositions-mechanical.mjs` built this table inline
// to prove the swarm's behaviour is finite and mechanical, and row 8.64 then
// asked for `N_eff` over the same 60 states. Two scripts enumerating the same
// space separately would be two chances to enumerate it differently, and the
// whole value of the table is that it is exhaustive — a second copy that
// drifted by one dimension would silently stop being the whole space while
// still reporting a number. So the enumeration moved here unchanged and both
// read it.
//
// `assess` reads exactly four things: the claim's confidence, whether
// `evidence_hashes` is empty, whether the content matches a literal
// method-word regex, and whether this disposition has already critiqued the
// target. The first three are finite and small, so the space is
// dispositions x confidences x evidence x method — 60 states, not a sample.
// ============================================================================
import { DISPOSITIONS, assess, statesMethod } from './dispositions.mjs';

export const CONFIDENCES = ['Hypothetical', 'Tentative', 'Moderate', 'High', 'Certain'];

/** The no-method fixture must contain NONE of statesMethod's words. A first
 *  version read "an assertion with no method words", which contains "method" —
 *  a fixture that fails its own predicate proves nothing, which is why
 *  `fixtureOk` below is returned rather than assumed. */
export const contentFor = (m) => (m
  ? 'measured by a stated protocol'
  : 'an assertion offered plainly, with nothing about how');

/**
 * Evaluate every state. Each row carries the disposition, the three inputs and
 * the decision; `twice` evaluates each state a second time so a caller can
 * check determinism without re-deriving the space.
 * @returns {{rows: Array, nondeterministic: number, fixtureOk: boolean, expected: number}}
 */
export function enumerate() {
  const rows = [];
  let nondeterministic = 0;
  let fixtureOk = true;
  for (const name of Object.keys(DISPOSITIONS)) {
    for (const confidence of CONFIDENCES) {
      for (const ev of [0, 1]) {
        for (const m of [false, true]) {
          const content = contentFor(m);
          if (statesMethod(content) !== m) { fixtureOk = false; break; }
          const claim = {
            confidence,
            evidence_hashes: Array.from({ length: ev }, (_, i) => `e${i}`),
            content,
          };
          const a = assess(name, claim);
          const b = assess(name, claim);
          if (JSON.stringify(a) !== JSON.stringify(b)) nondeterministic += 1;
          rows.push({ name, confidence, ev, m, act: !!a.act });
        }
      }
    }
  }
  const expected = Object.keys(DISPOSITIONS).length * CONFIDENCES.length * 2 * 2;
  return { rows, nondeterministic, fixtureOk, expected };
}

/** The decision vectors, one per disposition, in a single shared state order —
 *  which is what makes them comparable state for state. */
export function vectors() {
  const { rows } = enumerate();
  const byName = new Map();
  for (const r of rows) {
    if (!byName.has(r.name)) byName.set(r.name, []);
    byName.get(r.name).push(r.act ? 1 : 0);
  }
  return byName;
}
