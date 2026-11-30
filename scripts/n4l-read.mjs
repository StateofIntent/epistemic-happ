#!/usr/bin/env node
// ============================================================================
// scripts/n4l-read.mjs — one reader for the N4L biology corpus.
//
// Both scripts/n4l-decay.mjs and scripts/the-object-model.mjs need the same
// parse: notes, their fields, and the typed edges between them. This is that
// parse, in one place, so the two cannot drift into disagreeing about what the
// corpus says. N4L's own binary is the authority on whether a file is VALID;
// this is only a reader for the subset of the syntax these files use.
//
// WHAT COUNTS AS AN EDGE, and the distinction is load-bearing. A `$alias.N`
// token is an edge only in RELATION POSITION. The same alias appearing inside a
// quoted string is prose: N4L does not resolve it either, which is how the
// distinction was established rather than assumed.
// ============================================================================

import { readFileSync } from 'node:fs';

const SOURCE_FILES = [
  'n4l/specmap-findings.n4l',
  'n4l/specmap-synthesis.n4l',
  'n4l/ecm-findings.n4l',
  'n4l/ecm-synthesis.n4l',
];

/**
 * The corpus the readers default to: the four SOURCE files, which are the
 * notes and the analysis layer. The generated layers — biology-distillation.n4l
 * and ecm-object.n4l — are deliberately NOT in it, because both are DERIVED
 * FROM it and including a derivation in its own input is circular: the decay
 * pass would count its own distillation's citations as reinforcement, and the
 * object layer's 116 `on rung` edges would be read as corpus structure.
 *
 * `N4L_FILES` overrides it with a comma-separated list, so a caller can ask the
 * other question on purpose — what the tests say about the corpus WITH the
 * object layer in it — and have the circularity be a stated choice rather than
 * an accident.
 */
export const CORPUS = process.env.N4L_FILES
  ? process.env.N4L_FILES.split(',').map((f) => f.trim()).filter(Boolean)
  : SOURCE_FILES;

/**
 * @param {string[]} files
 * @returns {{notes: Map<string, any>, inDeg: Map<string, number>,
 *            concludes: Map<string, string>, narrows: Map<string, Set<string>>,
 *            relations: Array<{from: string, to: string, type: string}>}}
 */
export function readCorpus(files = CORPUS) {
  const notes = new Map();

  // Pass 1: the note heads, their chapter/context, and the typed property
  // values hanging off them. A note's fields are the continuation lines under
  // its head, which is why `subject` is tracked across lines.
  for (const file of files) {
    let context = '(none)';
    let subject = null;
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const ctx = line.match(/^:: (.+) ::$/);
      if (ctx) { context = ctx[1]; continue; }
      const head = line.match(/^@(\w+) "([^"]*)"/);
      if (head) {
        subject = head[1];
        notes.set(subject, {
          alias: subject,
          claim: head[2],
          file,
          context,
          fields: new Map(),           // relation type -> array of string values
          cites: new Set(),
          citeWeight: new Map(),
        });
      }
      if (!subject) continue;
      // Property values: `(type) "value"`, on the head line or a continuation.
      for (const m of line.matchAll(/\(([a-z][a-z ]*)\) "([^"]*)"/g)) {
        const f = notes.get(subject).fields;
        if (!f.has(m[1])) f.set(m[1], []);
        f.get(m[1]).push(m[2]);
      }
    }
  }

  // Pass 2: alias-to-alias edges, in relation position only.
  const inDeg = new Map([...notes.keys()].map((k) => [k, 0]));
  const narrows = new Map();
  const relations = [];
  const addEdge = (from, to, type) => {
    if (!notes.has(to) || !notes.has(from)) return;
    const n = notes.get(from);
    n.cites.add(to);
    n.citeWeight.set(to, (n.citeWeight.get(to) ?? 0) + 1);
    inDeg.set(to, (inDeg.get(to) ?? 0) + 1);
    relations.push({ from, to, type });
    if (type === 'narrows to') {
      if (!narrows.has(from)) narrows.set(from, new Set());
      narrows.get(from).add(to);
    }
  };

  for (const file of files) {
    let subject = null;
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const head = line.match(/^@(\w+) "[^"]*" \(([a-z][a-z ]*)\) (?:\$(\w+)\.\d+)?/);
      if (head) { subject = head[1]; if (head[3]) addEdge(subject, head[3], head[2]); continue; }
      const plain = line.match(/^@(\w+) "/);
      if (plain) { subject = plain[1]; continue; }
      const edge = line.match(/^\$(\w+)\.\d+ \(([a-z][a-z ]*)\) \$(\w+)\.\d+$/);
      if (edge) { addEdge(edge[1], edge[3], edge[2]); continue; }
      const cont = line.match(/^     " +\(([a-z][a-z ]*)\) \$(\w+)\.\d+$/);
      if (cont && subject) addEdge(subject, cont[2], cont[1]);
    }
  }

  // `(concludes)` is read separately because it is the one field the derived
  // story is composed from, and it is the FIRST one per note that counts.
  const concludes = new Map();
  for (const [alias, n] of notes) {
    const c = n.fields.get('concludes');
    if (c && c.length) concludes.set(alias, c[0]);
  }

  return { notes, inDeg, concludes, narrows, relations };
}

/** First value of a field, or null. */
export const field = (n, name) => (n.fields.get(name) ?? [null])[0];
