// Hidden Jim mode: every C++ question (and every CS question that carries a program) is compiled with
// g++ and run; what the program prints must equal the generated answer. Skipped when g++ is missing.
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Problem } from '../src/types';
import { JIM_REUSED_DAD_TOPICS, JIM_TOPICS, JimDeck, cdiv, cmod, generateJimProblem } from '../src/math/jim';
import { makeRng } from '../src/math/rng';
import { isCorrectAnswer } from '../src/math/format';
import { hintLeaks } from '../src/math/dad';
import { createProfile, parseSave, save } from '../src/core/save';
import { oddJobGame, session } from '../src/core/session';
import { HAT_ITEMS, JIM_HAT_ITEMS, JIM_STORE_ITEMS, STORE_ITEMS, hatItemsFor, storeItemsFor } from '../src/core/store';
import { JIM_FLAVOR, JIM_LINES, JIM_VOICED, jimFlavorLine } from '../src/core/jimText';

const hasGpp = (() => {
  try {
    execFileSync('g++', ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
})();

const data = (p: Problem) => {
  if (p.data.kind !== 'dad') throw new Error('not a Jim problem');
  return p.data;
};

/** Collect generated programs for each topic over a spread of levels and seeds. */
function samples(perTopic: number): { id: string; level: number; seed: number; src: string; answer: number }[] {
  const out: { id: string; level: number; seed: number; src: string; answer: number }[] = [];
  for (const t of JIM_TOPICS()) {
    for (let k = 0; k < perTopic; k++) {
      const level = 1 + ((k * 7) % 30);
      const seed = 1000 + k * 31 + t.id.length;
      const p = generateJimProblem(level, makeRng(seed), { topic: t.id });
      const src = data(p).params.src;
      if (typeof src === 'string') out.push({ id: t.id, level, seed, src, answer: Number(p.answer) });
    }
  }
  return out;
}

/** Wrap each program in its own namespace and run them all from one translation unit. */
function runAll(progs: { src: string }[]): string[] {
  const parts = progs.map((p, i) => {
    const body = p.src.replace('#include <bits/stdc++.h>\n', '').replace('int main() {', 'void run() {');
    return `namespace p${i} {\n${body}\n}`;
  });
  const main = ['int main() {', ...progs.map((_, i) => `  p${i}::run(); std::cout << "\\n@@\\n";`), '}'];
  const src = ['#include <bits/stdc++.h>', ...parts, ...main].join('\n');
  const dir = mkdtempSync(join(tmpdir(), 'jim-'));
  writeFileSync(join(dir, 'all.cpp'), src);
  execFileSync('g++', ['-std=c++17', '-O0', '-w', '-o', join(dir, 'all'), join(dir, 'all.cpp')], { stdio: 'pipe' });
  const out = execFileSync(join(dir, 'all'), { encoding: 'utf8' });
  return out.split('\n@@\n').slice(0, progs.length).map((s: string) => s.trim());
}

describe('Jim mode generator', () => {
  it('has C++ and CS topics at every tier 1..6', () => {
    const t = JIM_TOPICS();
    for (let tier = 1; tier <= 6; tier++) {
      expect(t.some((x) => x.tier === tier && x.category === 'cpp'), `cpp T${tier}`).toBe(true);
    }
    expect(t.filter((x) => x.category === 'cs').length).toBeGreaterThanOrEqual(8);
    expect(new Set(t.map((x) => x.id)).size).toBe(t.length);
  });

  it('every question is CS or C++ only (never radar), answerable and hint-safe', () => {
    for (let level = 1; level <= 30; level++) {
      for (let seed = 0; seed < 300; seed++) {
        const p = generateJimProblem(level, makeRng(seed * 977 + level));
        const d = data(p);
        expect(['cpp', 'cs']).toContain(d.category);
        expect(d.topic.startsWith('r_')).toBe(false);
        if (!d.topic.startsWith('s_')) expect(Number.isInteger(p.answer as number), `${d.topic} ${p.answer}`).toBe(true);
        expect(isCorrectAnswer(p, p.answer)).toBe(true);
        expect(p.choices).toContain(p.answer);
        expect(new Set(p.choices).size).toBe(p.choices.length);
        expect(hintLeaks(p.hint, p.answer as number), `${d.topic}: ${p.hint}`).toBe(false);
        if (d.visual?.kind === 'code') for (const l of d.visual.lines ?? []) expect(l.length, `${d.topic}: ${l}`).toBeLessThanOrEqual(56);
      }
    }
  });

  it('about half of the questions are C++ snippets', () => {
    let cppN = 0;
    const N = 2000;
    const rng = makeRng(42);
    for (let i = 0; i < N; i++) if (data(generateJimProblem(8, rng)).category === 'cpp') cppN++;
    expect(cppN / N).toBeGreaterThan(0.4);
    expect(cppN / N).toBeLessThan(0.6);
  });

  it('reuses only general software topics from Dad mode', () => {
    for (const id of JIM_REUSED_DAD_TOPICS) {
      expect(id.startsWith('s_')).toBe(true);
      const p = generateJimProblem(6, makeRng(3), { topic: id });
      expect(data(p).topic).toBe(id);
      expect(data(p).category).toBe('cs');
    }
  });

  it('JimDeck never repeats a topic back-to-back', () => {
    const deck = new JimDeck();
    const rng = makeRng(5);
    let last = '';
    for (let i = 0; i < 400; i++) {
      const t = data(deck.next(1 + (i % 20), rng)).topic;
      expect(t).not.toBe(last);
      last = t;
    }
  });

  it('C++ integer division helpers truncate toward zero', () => {
    expect(cdiv(-7, 2)).toBe(-3);
    expect(cmod(-7, 2)).toBe(-1);
    expect(cdiv(7, -2)).toBe(-3);
    expect(cmod(7, 3)).toBe(1);
  });

  it.skipIf(!hasGpp)('every generated program prints exactly the expected answer (compiled with g++)', () => {
    const progs = samples(12);
    expect(progs.length).toBeGreaterThan(150);
    const outs = runAll(progs);
    progs.forEach((p, i) => {
      expect(outs[i], `${p.id} L${p.level} seed ${p.seed}\n${p.src}`).toBe(String(p.answer));
    });
  }, 120_000);
});

describe('Jim mode profile, session and store', () => {
  it('save: jimMode is sanitised and never shares a profile with dadMode', () => {
    const raw = JSON.stringify({
      version: 2,
      profiles: [
        { id: 'a', name: 'Jim', grade: 4, jimMode: true, jim: { level: 7, streak: 1, misses: 0 } },
        { id: 'b', name: 'Kid', grade: 2, jimMode: 'yes' },
        { id: 'c', name: 'Dad', grade: 4, dadMode: true, jimMode: true },
      ],
    });
    const s = parseSave(raw);
    expect(s.profiles[0].jimMode).toBe(true);
    expect(s.profiles[0].jim).toEqual({ level: 7, streak: 1, misses: 0 });
    expect(s.profiles[1].jimMode).toBeUndefined();
    expect(s.profiles[1].jim).toBeUndefined();
    expect(s.profiles[2].dadMode).toBe(true);
    expect(s.profiles[2].jimMode).toBeUndefined();
  });

  it('session: Jim answers climb the Jim ladder; the squirrel trap replaces the bell', () => {
    save.profiles = [];
    const kid = createProfile('Ava', 2, 0)!;
    const jim = createProfile('Jim', 4, 1, { jimMode: true })!;
    expect(kid.jimMode).toBeUndefined();
    expect(jim.jimMode).toBe(true);
    session.select(jim.id);
    expect(session.jimMode).toBe(true);
    expect(session.flurryTool).toBe('squirrelTrap');
    for (let i = 0; i < 3; i++) session.recordJimAnswer(true);
    expect(session.p.jim?.level).toBe(2);
    expect(session.jimLevelIn(4)).toBe(4);
    expect(session.stock().some((e) => e.item.id === 'squirrelTrap')).toBe(true);
    expect(session.stock().some((e) => e.item.id === 'chimeBell')).toBe(false);
    session.p.purse = 100;
    expect(session.buy('squirrelTrap')).toBe('ok');
    expect(session.has(session.flurryTool)).toBe(true);
    session.select(kid.id);
    expect(session.jimMode).toBe(false);
    expect(session.flurryTool).toBe('chimeBell');
    expect(session.stock().some((e) => e.item.id === 'squirrelTrap')).toBe(false);
    save.profiles = [];
  });

  it('odd jobs in Jim mode are Jim Lab; the normal store is unchanged', () => {
    expect(oddJobGame(3, false, true)).toBe('jimLab');
    expect(oddJobGame(3, false)).not.toBe('jimLab');
    expect(storeItemsFor(false)).toBe(STORE_ITEMS);
    expect(STORE_ITEMS.some((s) => s.id === 'squirrelTrap')).toBe(false);
    expect(JIM_STORE_ITEMS.length).toBe(STORE_ITEMS.length);
  });
});

describe('Jim mode narration and cosmetics', () => {
  it('every flavor line has narration text and a recording id', () => {
    for (const id of JIM_FLAVOR) {
      expect(JIM_LINES[id]?.length, id).toBeGreaterThan(20);
      expect(JIM_VOICED.has(id)).toBe(true);
    }
  });

  it('flavor lines play each once per round and never twice in a row', () => {
    const rng = makeRng(9);
    let last = '';
    for (let round = 0; round < 20; round++) {
      const seen = new Set<string>();
      for (let i = 0; i < JIM_FLAVOR.length; i++) {
        const id = jimFlavorLine(rng);
        expect(id).not.toBe(last);
        seen.add(id);
        last = id;
      }
      expect(seen.size).toBe(JIM_FLAVOR.length);
    }
    while (jimFlavorLine(rng) === 'j_dnr');
    expect(jimFlavorLine(rng, 'j_dnr')).toBe('j_dnr');
    expect(jimFlavorLine(rng, 'j_dnr')).not.toBe('j_dnr');
  });

  it('the hat shelf is hot sauce in Jim mode only, with the same prices and unlocks', () => {
    expect(hatItemsFor(false)).toBe(HAT_ITEMS);
    expect(hatItemsFor(true)).toBe(JIM_HAT_ITEMS);
    JIM_HAT_ITEMS.forEach((h, i) => {
      expect(h.price).toBe(HAT_ITEMS[i].price);
      expect(h.litCamp).toBe(HAT_ITEMS[i].litCamp);
      expect(h.name).not.toBe(HAT_ITEMS[i].name);
    });
    expect(JIM_HAT_ITEMS.some((h) => /sauce/i.test(h.name))).toBe(true);
  });
});
