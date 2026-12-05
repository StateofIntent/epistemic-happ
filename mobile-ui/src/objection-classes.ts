/** THE OBJECTION CLASS OF A CRITIQUE -- open-work 3.11b, and the only sybil
 *  axis that works at this network's current size.
 *
 *  WHY IT EXISTS. A sybil's advantage in this protocol is MULTIPLICITY: one
 *  controller mints keys so that one objection reads as many. The two other
 *  axes considered both need something this network does not have. A conserved
 *  share needs a social graph with mixing and community structure, which a
 *  dozen agents and five roots is not. Anchor diversity needs an outward
 *  pointer, which a `Logical` critique -- "this contradicts itself because" --
 *  correctly does not have.
 *
 *  This one needs neither. It reads NO identity at all: two critiques making
 *  the same objection are the same objection whether or not their authors are
 *  related, so minting keys buys nothing unless the attacker also writes
 *  genuinely different objections. Which is the protocol's own thesis -- a
 *  specific, aimed, attributable objection is the only thing still scarce.
 *
 *  THE SHAPE COMES FROM BUDISH, CRAMTON & SHIM (QJE 130:4, 2015) by way of a
 *  correspondent's batch-auction design: orders clear in batch at one uniform
 *  price, so being first confers nothing -- the advantage is removed by
 *  construction rather than detected. The transfer is identity rather than
 *  time. AND his own correction is why this module exists rather than a port
 *  of his: his clearing needs NO equivalence relation, because a pair's units
 *  make every intent commensurable. Objections are not commensurable, so the
 *  relation has to be supplied, and supplying it is the whole difficulty.
 *
 *  WHY NOT TEXT OR EMBEDDINGS, WHICH ARE THE TWO OBVIOUS ANSWERS. Text
 *  matching is paraphrased around for free, and a language model does it for
 *  nothing. An embedding similarity needs a THRESHOLD -- a free parameter
 *  chosen from the thing it bounds, which row 8.117 names as the shape that is
 *  not an explanation -- and it makes this a semantic judgement, which is the
 *  "receiver, not truth engine" line this protocol does not cross.
 *
 *  So the relation is STRUCTURAL and parameter-free: a critique's class is
 *  `(target, mode, species)`, all three already on the entry. Coarse by
 *  construction -- two genuinely distinct methodological objections to one
 *  claim fall in one class -- and coarse errs toward treating real objections
 *  as one, which is the cost named below.
 *
 *  WHAT THIS MODULE DELIBERATELY DOES NOT DO, AND IT IS NOT A GAP.
 *
 *  It does not count, display or order anything, because three decisions
 *  already closed those routes and none is mine to reopen:
 *
 *    - A DIGIT ON A CLAIM is barred. Row 6.28 shipped a typed presence signal
 *      -- mode names, no count, no quantity word -- and `critiqued-flag-ui.mjs`
 *      holds both bars. "3 objection classes from 21 critiques" is two digits
 *      on a claim card.
 *    - A SET ON A CLAIM would reverse 6.28's accepted trade. That row accepted
 *      a bounded exposure on the explicit ground that a mode set is BOUNDED AT
 *      FIVE where a count was unbounded. Species is runtime-extensible, so
 *      `(mode, species)` sets are unbounded again.
 *    - GROUPING THE LIST is barred twice: H's decision of 2026-12-05 is
 *      collapse voices and never order content, and `reading-a-thread.mjs`
 *      already asserts the critique list stays in the order the DHT returned
 *      it, against a fixture whose wire order is deliberately not grouped.
 *
 *  So what ships is the one thing that violates nothing: the class made
 *  LEGIBLE PER CRITIQUE, in the list the reader has already opened, order
 *  untouched and no number anywhere. `species` is stored on every critique and
 *  was rendered NOWHERE in this UI before this change -- so twenty-one
 *  critiques all reading `Methodological` now read `Methodological - sampling`
 *  or `Methodological - confounding`, and a reader sees for themselves which
 *  are the same objection. The reader does the clearing; the protocol states
 *  no verdict about it.
 *
 *  THE COST, WHICH IS WORSE HERE THAN AN UNCAUGHT SYBIL. Treating two distinct
 *  objections of one class as one suppresses a real objection's apparent
 *  weight, and a specific aimed objection is the scarce good this protocol
 *  exists to keep. That is why nothing here collapses anything a reader can
 *  see, and why any future use of these classes must be for counting
 *  independence only.
 *
 *  THIS FILE IMPORTS NOTHING, for the reason `key-mnemonic.ts` imports
 *  nothing: a harness can transpile and run it in node with no browser and no
 *  conductor. */

/** The parts of a critique this reads. Structural, so a caller passes plain
 *  values rather than a decoded record and the module stays dependency-free. */
export interface ClassInput {
  /** base64 of the critique's target hash. */
  target: string;
  /** the fixed five-variant axis, e.g. `Methodological`. */
  mode: string;
  /** base64 of the species entry hash, or null when the author named none. */
  species: string | null;
}

/** What a critique with no species is classed as.
 *
 *  UNSPECIATED IS ITS OWN CLASS AND NOT A MEMBER OF ANY OTHER. Folding a
 *  speciesless critique in with a speciated one of the same mode would make
 *  two authors who said different things look like one. Folding every
 *  speciesless critique of a claim together is the honest coarse reading, and
 *  it is named here rather than left to a `?? ''` somewhere. */
export const UNSPECIATED = 'unspeciated';

/** A critique's objection class: a stable, opaque key.
 *
 *  OPAQUE ON PURPOSE, and the separator is why. base64 contains no space, so
 *  no two distinct inputs can collide by concatenation -- the defect that
 *  makes naive key-joining unsafe. Callers compare keys and must not parse
 *  them; `classParts` exists for the one caller that has to display them. */
export function objectionClass(c: ClassInput): string {
  return `${c.target} ${c.mode} ${c.species ?? UNSPECIATED}`;
}

/** The distinct classes among some critiques, in FIRST-APPEARANCE order.
 *
 *  FIRST-APPEARANCE AND NEVER SORTED. A sort would be an ordering of
 *  objections, and an ordering invites being read as a ranking, which is what
 *  Invariant 1 refuses. Insertion order is a property of the input rather than
 *  a judgement about it. */
export function distinctClasses(critiques: readonly ClassInput[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const c of critiques) {
    const k = objectionClass(c);
    if (!seen.has(k)) { seen.add(k); out.push(k); }
  }
  return out;
}

/** The three parts back out of a key, for a caller that must render them. */
export function classParts(key: string): { target: string; mode: string; species: string } {
  const [target, mode, species] = key.split(' ');
  return { target, mode, species };
}

/** The label for one critique's class, as the critique list shows it.
 *
 *  `speciesName` is the resolved taxonomy name, or null when the species is
 *  unknown to this client -- which is NOT the same as absent, so the two
 *  render differently. An unresolved species says so rather than silently
 *  reading as unspeciated, because those are different facts and only one of
 *  them is about the critique. */
export function classLabel(mode: string, speciesName: string | null, hasSpecies: boolean): string {
  if (!hasSpecies) return mode;
  return speciesName ? `${mode} - ${speciesName}` : `${mode} - species not loaded`;
}
