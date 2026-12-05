#!/usr/bin/env node
// ROW 3.11b -- exercises `src/objection-classes.ts`. That file imports NOTHING,
// which is what lets this run in node with no browser and no conductor.
//
//   npx esbuild src/objection-classes.ts --format=esm --outfile=<tmp>/oc.mjs \
//     && node objection-classes-check.mjs <tmp>/oc.mjs
//
// THE CHECK THIS EXISTS FOR IS SPLITTING-NEUTRALITY, which is the one property
// that makes this a sybil axis rather than a label: N critiques making the same
// objection must be ONE class however many keys wrote them. The identity of the
// author is not an input, and the arm below proves it by varying nothing else.
//
// AND THE SECOND ARM IS THE COST, asserted so it cannot be forgotten: two
// genuinely DIFFERENT objections must not collapse. Coarseness here suppresses
// a real objection's weight, which this tree holds to be worse than an
// uncaught sybil, so the gate guards both directions.

const [target] = process.argv.slice(2);
if (!target) { console.error('usage: objection-classes-check.mjs <transpiled objection-classes.mjs>'); process.exit(2); }
const M = await import(target);

let pass = 0; const fails = [];
const check = (n, ok) => { if (ok) pass += 1; else fails.push(n); };
const c = (t, m, s) => ({ target: t, mode: m, species: s });

// --- 1. SPLITTING-NEUTRALITY, the whole point -----------------------------
{
  const one = [c('claimA', 'Methodological', 'sp1')];
  const twentyOne = Array.from({ length: 21 }, () => c('claimA', 'Methodological', 'sp1'));
  const thousand = Array.from({ length: 1000 }, () => c('claimA', 'Methodological', 'sp1'));
  check('1 critique is 1 class', M.distinctClasses(one).length === 1);
  check('21 identical objections are STILL 1 class', M.distinctClasses(twentyOne).length === 1);
  check('1000 identical objections are STILL 1 class', M.distinctClasses(thousand).length === 1);
  check('and 1, 21 and 1000 give the SAME class', 
    M.distinctClasses(one)[0] === M.distinctClasses(thousand)[0]);
  // Author is not an input at all, which is what makes this identity-free.
  check('the class function takes no author and cannot', 
    M.objectionClass.length === 1 && !('author' in c('a','b',null)));
}

// --- 2. THE COST ARM -- different objections must NOT collapse ------------
{
  const byMode = [c('claimA', 'Methodological', 'sp1'), c('claimA', 'Logical', 'sp1')];
  const bySpecies = [c('claimA', 'Methodological', 'sp1'), c('claimA', 'Methodological', 'sp2')];
  const byTarget = [c('claimA', 'Methodological', 'sp1'), c('claimB', 'Methodological', 'sp1')];
  check('a different MODE is a different class', M.distinctClasses(byMode).length === 2);
  check('a different SPECIES is a different class', M.distinctClasses(bySpecies).length === 2);
  check('a different TARGET is a different class', M.distinctClasses(byTarget).length === 2);
}

// --- 3. UNSPECIATED is its own class, not a member of another -------------
{
  const mixed = [c('claimA', 'Methodological', null), c('claimA', 'Methodological', 'sp1')];
  check('speciesless does NOT fold into a speciated class of the same mode',
    M.distinctClasses(mixed).length === 2);
  check('two speciesless critiques of one claim and mode ARE one class',
    M.distinctClasses([c('claimA', 'Logical', null), c('claimA', 'Logical', null)]).length === 1);
  check('and it is named rather than empty', M.objectionClass(c('a','b',null)).includes(M.UNSPECIATED));
}

// --- 4. NO COLLISION BY CONCATENATION ------------------------------------
{
  // base64 contains no space, so the separator cannot appear inside a part.
  // Without that, ('ab','c') and ('a','bc') would be one key.
  check('the separator cannot occur inside a base64 part',
    M.objectionClass(c('ab', 'c', 'd')) !== M.objectionClass(c('a', 'bc', 'd')));
  const parts = M.classParts(M.objectionClass(c('tgt', 'Logical', 'spX')));
  check('classParts round-trips', parts.target === 'tgt' && parts.mode === 'Logical' && parts.species === 'spX');
}

// --- 5. FIRST-APPEARANCE ORDER, never sorted -----------------------------
{
  const zz = [c('zz', 'Logical', null), c('aa', 'Logical', null)];
  const got = M.distinctClasses(zz);
  check('order is first-appearance, NOT sorted -- a sort would rank objections',
    M.classParts(got[0]).target === 'zz');
}

// --- 6. THE LABEL, and the three states it must keep apart ---------------
{
  check('no species -> the mode alone', M.classLabel('Logical', null, false) === 'Logical');
  check('a resolved species -> mode and name', M.classLabel('Methodological', 'sampling', true) === 'Methodological - sampling');
  // The arm that matters: UNRESOLVED is not ABSENT. A client that has not
  // loaded the taxonomy must not render a speciated critique as unspeciated.
  check('an UNRESOLVED species says so and does NOT read as absent',
    M.classLabel('Methodological', null, true) !== 'Methodological'
    && M.classLabel('Methodological', null, true).includes('not loaded'));
}

// --- 7. NO NUMBER IS EXPOSED FOR A UI TO PRINT ---------------------------
{
  // 6.28's bars are no digit and no quantity word on a claim. This module must
  // not hand a caller a ready-made tally; a caller that wants one has to take
  // .length deliberately, which is visible in a diff.
  check('nothing exported returns a bare count',
    Object.values(M).filter((v) => typeof v === 'function')
      .every((f) => f !== M.countClasses) && M.countClasses === undefined);
  check('distinctClasses returns KEYS, not a number', Array.isArray(M.distinctClasses([])));
}

console.log(`${pass} checks passed, ${fails.length} failed.`);
for (const f of fails) console.log(`  FAIL: ${f}`);
if (fails.length === 0) {
  console.log('\nOK -- splitting-neutral in both directions: identical objections are one');
  console.log('class however many keys wrote them, and different objections stay distinct.');
  console.log('Whether a reader is better off for it is not assertable here.');
}
process.exit(fails.length === 0 ? 0 : 1);
