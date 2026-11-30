#!/usr/bin/env node
// ============================================================================
// scripts/ecm-object-layer.mjs — The Object, applied to the biology notes
// rather than described beside them.
//
// `the-object.html` states the representation the inquiry arrived at: a
// constructible sheaf of R+-torsors over a stratified boundary-cost axis. That
// page is prose and SVG. The findings it was derived from are in
// n4l/ecm-findings.n4l and n4l/specmap-findings.n4l as 841 typed notes. This
// generator writes the axis, the strata, the mechanisms and the stalks as N4L
// so the two are ONE GRAPH — which means a question like *which findings sit on
// a rung that is actually enforced, and which sit in the gap-free band* becomes
// a query rather than a reading.
//
// A FIFTH FILE, NOT AN EDIT TO THE OTHERS, and the reason is the alias rule.
// N4L aliases are FILE-SCOPED: a `$alias.N` reference resolves only within one
// file, which is why sstorytime/bundle.sh exists. ecm-synthesis.n4l already
// references ecm-findings.n4l's aliases and is bundled for ingestion; this
// follows the same pattern, so the findings stay regenerable on their own and
// diff independently.
//
// ---------------------------------------------------------------------------
// WHAT IS VERIFIED HERE AND WHAT IS NOT — read before citing a magnitude
// ---------------------------------------------------------------------------
//
// The RUNG STRUCTURE is derived: the eight levels come from the corpus's own
// `at scale level` field, and the per-rung finding counts are counted from it.
//
// The INDIVIDUATION STATUS per rung is MAPPED BY HAND from The Object's scale
// survey onto those level names, and the two vocabularies are close but not
// identical — the survey says "covalent bond / protein / assembly / organelle /
// cell / somite / organ / region", the corpus says "ATOMIC / MOLECULAR /
// SUBCELLULAR / CELL / TISSUE / ORGAN / ORGANISM / EXTERNAL". The mapping is a
// judgement and is marked as one in the output.
//
// The GAP MAGNITUDES are the weakest part and are labelled accordingly.
// Measured against the local synthesis on 2026-12-01: `20 k_BT` appears 6
// times and `bending modulus` twice, so the ~20 k_BT plateau is supported
// there. The later ladder's other rung values — 510, the potato radius, the
// Landau length — return ZERO occurrences in that file, because the local copy
// predates the revision that produced them (its §11.178-180 are absent too).
// So only the plateau is attached as supported; the rest is named as
// unverifiable here rather than quietly included.
//
//   node scripts/ecm-object-layer.mjs
//   sstorytime/bundle.sh out.n4l n4l/specmap-findings.n4l ... n4l/ecm-object.n4l
// ============================================================================

import { writeFileSync } from 'node:fs';
import { readCorpus, field, CORPUS } from './n4l-read.mjs';

const OUT = 'n4l/ecm-object.n4l';

/** The three mechanisms of The Object's §1, with the move each one costs. All
 *  three are dimensionless; the first two interconvert by Landauer at 0.693. */
const MECHANISMS = [
  ['obj_m_gap', 'gap — the cost of merging two components',
    'dissociation energy, in k_BT', 'ITC, SPR, force spectroscopy'],
  ['obj_m_blanket', 'blanket — the cost of predicting across the boundary',
    'I(inside; outside | boundary), in bits', 'inference from data'],
  ['obj_m_topo', 'topology — the cost of changing the genus',
    'fusion or fission barrier, in k_BT', 'pore-opening and pulling assays'],
];

/**
 * Per-rung individuation status, MAPPED from The Object's scale survey onto the
 * corpus's own level names. `enforced` is the survey's verdict; `by` is which
 * mechanism carries it; `note` is what the survey says does the enforcing.
 * Order is ascending scale, which is the axis.
 */
const RUNGS = [
  ['ATOMIC', 'objective', 'obj_m_gap', 'bond energy far above k_BT'],
  ['MOLECULAR', 'objective', 'obj_m_gap', 'folding and chain termination'],
  ['SUBCELLULAR', 'partial', 'obj_m_gap', 'interfaces at a few to tens of k_BT; a membrane that fissions and fuses'],
  ['CELL', 'mostly', 'obj_m_topo', 'a closed membrane — but syncytia, plasmodesmata and gap junctions'],
  ['TISSUE', 'post hoc', null, 'sharp only AFTER it forms'],
  ['ORGAN · limb segment', 'imposed', null, 'nothing enforces it'],
  ['ORGANISM', 'observer-supplied', null, 'nothing enforces it'],
  ['EXTERNAL / OPERATOR', 'outside the system', null, 'the operator is not individuated by the system at all'],
];

/** The one magnitude the local synthesis supports. See the header. */
const PLATEAU = {
  value: '~20 k_BT',
  levels: ['SUBCELLULAR', 'CELL'],
  why: 'the hydrophobic effect closing a lipid sheet on itself — membrane bending '
    + 'modulus about 20 k_BT, per-lipid desorption about 25',
};

const esc = (t) => String(t).replace(/"/g, "'").replace(/\s+/g, ' ').trim();

const corpus = readCorpus(CORPUS);

// --- derived: which notes sit on which rung --------------------------------
const byLevel = new Map(RUNGS.map(([l]) => [l, []]));
let unmapped = 0;
for (const n of corpus.notes.values()) {
  const lvl = field(n, 'at scale level');
  if (!lvl) continue;
  if (byLevel.has(lvl)) byLevel.get(lvl).push(n.alias);
  else unmapped += 1;
}
const total = [...byLevel.values()].reduce((a, b) => a + b.length, 0);

const out = [];
out.push('# GENERATED by scripts/ecm-object-layer.mjs — do not hand-edit, regenerate.');
out.push('#');
out.push('# The Object applied to these findings: the boundary-cost axis, its strata, the');
out.push('# three mechanisms and the stalks, as N4L, so the representation and the findings');
out.push('# it came from are one graph.');
out.push('#');
out.push('# PROVENANCE, in three tiers, because they are not equally well supported:');
out.push(`#   DERIVED   the eight rungs and their ${total} findings, counted from the corpus's`);
out.push("#             own `at scale level` field. Reproducible from this tree.");
out.push('#   MAPPED    the per-rung individuation status, taken by hand from The Object\'s');
out.push('#             scale survey onto these level names. The two vocabularies are close');
out.push('#             but not identical, so this is a judgement, not a measurement.');
out.push('#   UNVERIFIED the gap magnitudes. Only the ~20 k_BT plateau is supported in the');
out.push('#             local synthesis (`20 k_BT` 6 hits, `bending modulus` 2). The later');
out.push('#             ladder\'s other rung values return ZERO there, so they are named');
out.push('#             as absent rather than quietly carried in.');
out.push('');
out.push('- biology as the object');
out.push('');

out.push(':: the base — one axis, three moves ::');
out.push('');
// `(measured as)` not `(properties)` — the latter is a SECTION HEADER in
// arrows-biology.sst and not a declared arrow at all. The real N4L binary
// refused the whole file on it; no validator here would have noticed.
out.push('@obj_base "boundary cost, the single axis" (measured as) "dimensionless throughout: energy over k_BT, or bits"');
out.push('     "                (holds because) "Landauer converts the first two mechanisms at 1 bit = ln2 k_BT = 0.693 k_BT"');
out.push('     "                (evidence note) "A filtration is a CHOICE OF MOVE, which is why each mechanism below names the move it costs rather than only a currency."');
out.push('');
for (const [alias, claim, unit, how] of MECHANISMS) {
  out.push(`@${alias} "${esc(claim)}" (measured as) "${esc(unit)}"`);
  out.push(`     "                (evidence note) "measured by ${esc(how)}"`);
  out.push(`     "                (is band of) $obj_base.1`);
  out.push('');
}
out.push('@obj_topo_not_separate "topology is not a separate kind of thing" (holds because) "it is the gap criterion applied to the topology-changing move rather than the component-merging move"');
out.push('     "                (bounds) $obj_m_topo.1');
out.push('');

out.push(':: the strata — the rungs, and where they stop ::');
out.push('');
for (const [level, status, mech, why] of RUNGS) {
  const alias = `obj_rung_${level.replace(/[^A-Za-z]+/g, '_').toLowerCase()}`;
  const notes = byLevel.get(level) ?? [];
  out.push(`@${alias} "rung: ${esc(level)}" (at scale level) "${esc(level)}"`);
  out.push(`     "                (has verdict) "${esc(status)}"`);
  out.push(`     "                (evidence note) "MAPPED, not measured: ${esc(why)}"`);
  out.push(`     "                (fan in) "${notes.length} finding(s) in this corpus sit at this level"`);
  if (mech) out.push(`     "                (individuated by) $${mech}.1`);
  else out.push('     "                (fails because) "no mechanism on the axis enforces this level"');
  if (PLATEAU.levels.includes(level)) {
    out.push(`     "                (gap costs) "${esc(PLATEAU.value)} — supported in the local synthesis"`);
  } else {
    out.push('     "                (gap costs) "not verifiable in this tree — see the provenance header"');
  }
  out.push('');
  // The derived half: every finding at this level is ON this rung.
  for (const a of notes) out.push(`$${a}.1 (on rung) $${alias}.1`);
  if (notes.length) out.push('');
}

out.push(':: the plateau, and why it is one mechanism and not three ::');
out.push('');
out.push(`@obj_plateau "the plateau at ${esc(PLATEAU.value)} is ONE mechanism counted more than once" (holds because) "${esc(PLATEAU.why)}"`);
out.push('     "                (evidence note) "An organelle is not a stronger boundary than a vesicle; it is the same boundary with cargo. So the ladder has FEWER INDEPENDENT RUNGS than the level list implies, which weakens any argument that individuation accumulates with scale."');
for (const l of PLATEAU.levels) {
  const alias = `obj_rung_${l.replace(/[^A-Za-z]+/g, '_').toLowerCase()}`;
  out.push(`     "                (bounds) $${alias}.1`);
}
out.push('');

out.push(':: the inversion — what happens above the last wall ::');
out.push('');
out.push('@obj_inversion "above the cell, structure is built by punching holes in the last wall rather than by adding walls" (holds because) "a connexon spends structure to make two cytoplasms ONE diffusive compartment"');
out.push('     "                (evidence note) "So tissue has no gap of its own not because evolution failed to supply one, but because tissue-scale coupling is MADE OF defeating the only gap available. The step at the cell is not a gap that ran out; it is where the construction method reverses sign."');
out.push('     "                (relocates to) $obj_rung_cell.1');
out.push('');

out.push(':: the stalks — the units, and why no rung supplies one ::');
out.push('');
out.push('@obj_stalk "each stratum carries an R+-torsor: the lengths" (measured as) "a principal homogeneous space — the scaling group acts freely and transitively, so there is no canonical element"');
out.push('     "                (fails because) "a unit is a choice of basepoint in an orbit that has none"');
out.push('     "                (is band of) $obj_base.1');
out.push('');
out.push('@obj_depth_position "a potential well has a DEPTH and a POSITION and they are independent parameters" (measured as) "Morse: V(r) = D_e(1 - e^(-a(r-r_e)))^2, with D_e and r_e free of each other"');
out.push('     "                (holds because) "depth over k_BT is dimensionless and is the individuation; position is dimensionful and is the unit"');
out.push('     "                (eliminates) $obj_stalk.1');
out.push('     "                (evidence note) "EVERY mechanism on this axis reads the depth. NONE touches the position. That is the mechanical reason objective individuation does not rescue the unit."');
out.push('');
out.push('@obj_negative "the stratification provides no canonical trivialisation of the bundle" (holds because) $obj_depth_position.1');
out.push('     "                (evidence note) "CORRECTED phrasing: the bundle IS trivialisable — torsors under the soft sheaf of continuous R+-valued functions have H1 = 0 on a paracompact base, and R+ is contractible. Sections exist in abundance; what fails is CANONICITY."');
out.push('');

writeFileSync(OUT, `${out.join('\n')}\n`);
console.log(`Wrote ${OUT}`);
console.log(`  ${RUNGS.length} rungs, ${total} findings placed on them`
  + `${unmapped ? `, ${unmapped} at a level not in the rung list` : ''}`);
console.log(`  ${MECHANISMS.length} mechanisms, ${PLATEAU.levels.length} levels sharing the plateau`);
const enforced = RUNGS.filter((r) => r[2]).length;
console.log(`  ${enforced} of ${RUNGS.length} rungs have a mechanism; ${RUNGS.length - enforced} have none —`);
console.log('  which is the step, now queryable rather than only drawn.');
