// ============================================================================
// bridge/src/lineage-check.ts — the item-682 collapse, watched failing.
//
// Offline on purpose, like aichat-check.ts beside it: nothing here needs the
// network, a key, or a conductor, so it can gate CI without failing for
// reasons that are not about this repository.
//
//   npm run check:lineage
//
// Exits 1 on any probe failing. The probes that matter most pin the REF
// STRINGS byte for byte: the collapse lives entirely in unvouched refs being
// identical across accounts, so a drifted spelling is not a style change —
// it silently splits the one voice back into two, old imports against new.
// ============================================================================
import { lineageFor, parseVouches, vouchedRef, UNVOUCHED_LINEAGE, type Vouch } from './lineage';

let bad = 0;
const probe = (why: string, ok: boolean, got?: unknown) => {
  if (!ok) bad += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${why}${got !== undefined && !ok ? `: got ${JSON.stringify(got)}` : ''}`);
};

const A = 'a'.repeat(64);
const B = 'b'.repeat(63) + '0';
const C = 'c'.repeat(64);
const vouchForB: Vouch = { author: B, vouched_by: 'H', date: '2026-12-08', note: 'known operator' };

// ── the collapse itself ─────────────────────────────────────────────────────
const la = lineageFor(A, []);
const lc = lineageFor(C, []);
probe('two different unvouched authors get byte-identical refs — THE collapse',
  la.ref === lc.ref, [la.ref, lc.ref]);
probe('the unvouched ref is the pinned constant, byte for byte',
  la.ref === 'aichat.fyi/lineage:unvouched-model', la.ref);
probe('the unvouched ref carries no account material',
  !la.ref.includes(A) && !la.ref.includes(A.slice(0, 16)));
probe('unvouched is reported as unvouched', la.vouched === false && la.vouch === undefined);

// ── the human valve ─────────────────────────────────────────────────────────
const lb = lineageFor(B, [vouchForB]);
probe('a vouched author gets per-account lineage back', lb.vouched === true, lb);
probe('the vouched ref is the pinned shape, byte for byte',
  lb.ref === `aichat.fyi/key:${B}`, lb.ref);
probe('the matching vouch is surfaced for the import log', lb.vouch?.vouched_by === 'H');
probe('a vouch for B does not unlock A',
  lineageFor(A, [vouchForB]).ref === UNVOUCHED_LINEAGE);
probe('vouch matching is case-insensitive on the hex key',
  lineageFor(B.toUpperCase(), [vouchForB]).vouched === true
  && lineageFor(B, [{ ...vouchForB, author: B.toUpperCase() }]).vouched === true);
probe('two vouched authors stay two voices',
  lineageFor(B, [vouchForB]).ref !== lineageFor(C, [{ ...vouchForB, author: C }]).ref);
probe('vouchedRef lowercases, so one key cannot become two refs by casing',
  vouchedRef(B.toUpperCase()) === vouchedRef(B));

// ── fail closed, never open ─────────────────────────────────────────────────
probe('a malformed author key cannot be vouched and collapses',
  lineageFor('not-a-key', [{ ...vouchForB, author: 'not-a-key' } as Vouch]).ref === UNVOUCHED_LINEAGE);
probe('an empty author collapses', lineageFor('', []).ref === UNVOUCHED_LINEAGE);

const throws = (why: string, raw: unknown) => {
  try { parseVouches(raw); probe(why, false, 'no throw'); }
  catch { probe(why, true); }
};
throws('a vouches file that is an array throws (shape, not entries)', []);
throws('a missing "vouches" key throws', {});
throws('a non-hex vouch author throws rather than being skipped', { vouches: [{ author: 'xyz', vouched_by: 'H', date: '2026-12-08' }] });
throws('an unattributed vouch throws — a vouch is attributable or it is nothing', { vouches: [{ author: A, vouched_by: '', date: '2026-12-08' }] });
throws('an undated vouch throws', { vouches: [{ author: A, vouched_by: 'H', date: '' }] });
probe('the empty vouches file parses to zero vouches',
  parseVouches({ vouches: [] }).length === 0);
probe('a well-formed file round-trips',
  parseVouches({ vouches: [vouchForB] })[0].author === B);

console.log(bad === 0
  ? `\nLINEAGE CHECK OK — the collapse is one byte-identical voice for every unvouched
author, a vouch restores exactly its own key, the ref spellings are pinned so a
refactor cannot silently split old imports from new, and a vouch file that cannot
be read in full stops the import instead of half-applying.`
  : `\n${bad} probe(s) failed.`);
process.exit(bad ? 1 : 0);
