// Hidden Jim mode: multiple-choice C++ questions drawn from a hand-written bank (src/math/jimBank.ts):
// general C++ quiz questions, "find the bug" snippets and a few light "what does this print?" ones.
// No graphs and no number crunching. Pure: all randomness comes from the Rng passed in.
// Ladder: tier T1 = Jim levels 1-2, T2 = 3-4, ... T6 = 11+ (same tiers as Dad mode). A level asks
// mostly from its own tier, sometimes from the tiers below, never from above, so the first visits
// stay on plain syntax and vocabulary. The Jim level is tied to the camp (game level) being played:
// each camp has its own band of two Jim levels (JIM_CAMP_BANDS), and the ladder only moves inside it,
// so Jim can't race ahead of the camps he has actually cleared.

import type { Problem, ProblemData, Rng } from '../types';
import { shuffle, weighted } from './rng';
import { dadTier } from './dad';
import { JIM_BANK, JIM_KIND_TITLE, JimQ } from './jimBank';

export { JIM_BANK } from './jimBank';
export type { JimQ, JimKind } from './jimBank';

/** Ladder tier of a level (same as Dad mode). */
export const jimTier = dadTier;

/** Jim levels each camp allows, [lowest, highest]: camp 1 = Lv 1-2 (tier 1) ... camp 5 = Lv 9-12 (tiers 5-6). */
export const JIM_CAMP_BANDS: readonly (readonly [number, number])[] = [
  [1, 2],
  [3, 4],
  [5, 6],
  [7, 8],
  [9, 12],
];

/** The Jim level band of a camp (zone index 0..4; out-of-range zones use the nearest camp). */
export function jimBand(zone: number): readonly [number, number] {
  const z = Math.max(0, Math.min(JIM_CAMP_BANDS.length - 1, Math.floor(zone) || 0));
  return JIM_CAMP_BANDS[z];
}

/** A saved Jim level moved into a camp's band. */
export function jimLevelForCamp(level: number, zone: number): number {
  const [lo, hi] = jimBand(zone);
  return Math.max(lo, Math.min(hi, Math.floor(level) || 1));
}

const ASK: Record<JimQ['kind'], string> = {
  quiz: 'Pick the right answer.',
  bug: "What's the bug?",
  output: 'Pick the exact output.',
};

const DEFAULT_HINT: Record<JimQ['kind'], string> = {
  quiz: 'Rule out the answers you know are wrong first.',
  bug: 'Read it line by line, the way the compiler would. Which line would it trip over?',
  output: 'Trace it one line at a time and write down what each variable holds.',
};

/** Lines shown in the code box for a question (output questions: top-level code, then main's body). */
export function jimCodeLines(q: JimQ): string[] | undefined {
  if (!q.code) return undefined;
  if (q.kind === 'output' && q.top?.length) return [...q.top, '', '// in main():', ...q.code];
  return q.code;
}

/** A complete C++17 program for an 'output' question (tests compile and run these). */
export function jimProgram(q: JimQ): string {
  return ['#include <bits/stdc++.h>', ...(q.top ?? []), 'int main() {', ...(q.code ?? []).map((l) => '    ' + l), '}'].join('\n');
}

/** Turn one bank entry into a Problem with its four choices shuffled. */
export function jimProblem(q: JimQ, level: number, rng: Rng): Problem {
  const question = q.q ?? (q.kind === 'output' ? 'What does this C++ print?' : '');
  const lines = jimCodeLines(q);
  const data: ProblemData = {
    kind: 'dad',
    topic: q.id,
    category: q.kind === 'bug' ? 'bug' : 'cpp',
    params: {},
    unit: '',
    decimals: 0,
    tier: q.tier,
    title: JIM_KIND_TITLE[q.kind],
    question,
    given: [],
    ask: ASK[q.kind],
    ...(lines ? { visual: { kind: 'code' as const, lines } } : {}),
  };
  return {
    strand: 'word',
    level,
    prompt: [question, ASK[q.kind]].filter(Boolean).join(' '),
    answer: q.a,
    choices: shuffle(rng, [q.a, ...q.wrong]),
    hint: q.hint ?? DEFAULT_HINT[q.kind],
    explain: `Answer: ${q.a}. ${q.why}`,
    data,
  };
}

export interface JimOpts {
  /** Ask this question (by bank id) instead of picking one. */
  topic?: string;
  /** Never pick these question ids (the deck passes what it has already asked). */
  avoid?: ReadonlySet<string>;
}

function weightAt(tier: number, T: number): number {
  if (tier === T) return 4;
  if (tier === T - 1) return 2;
  return 1;
}

/** The questions a level can ask: its own tier and the ones below. */
export function jimPool(level: number): JimQ[] {
  const T = jimTier(Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1);
  return JIM_BANK.filter((q) => q.tier <= T);
}

/** One Jim-mode question at `level` (>= 1, unbounded). */
export function generateJimProblem(level: number, rng: Rng, opts: JimOpts = {}): Problem {
  const L = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  if (opts.topic) {
    const q = JIM_BANK.find((x) => x.id === opts.topic);
    if (q) return jimProblem(q, L, rng);
  }
  const T = jimTier(L);
  const all = jimPool(L);
  const fresh = opts.avoid ? all.filter((q) => !opts.avoid!.has(q.id)) : all;
  const pool = fresh.length ? fresh : all;
  const q = weighted(rng, pool.map((x) => [x, weightAt(x.tier, T)] as const));
  return jimProblem(q, L, rng);
}

/**
 * Picks questions without repeats: nothing comes back until every question open to the current
 * level has been asked. Shared across Jim Lab visits (module-level `jimDeck`) so going in and out
 * of the lab doesn't replay the same few questions.
 */
export class JimDeck {
  private seen = new Set<string>();
  next(level: number, rng: Rng): Problem {
    const ids = jimPool(level).map((q) => q.id);
    if (ids.every((id) => this.seen.has(id))) this.seen.clear();
    const p = generateJimProblem(level, rng, { avoid: this.seen });
    if (p.data.kind === 'dad') this.seen.add(p.data.topic);
    return p;
  }
}

/** The deck Jim Lab draws from for the whole session. */
export const jimDeck = new JimDeck();
