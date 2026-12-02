// Hidden Jim mode: the hand-written multiple-choice bank, plus Jim's profile, store and Nut-Market.
// Every "what does it print?" question is compiled with g++ and run (skipped when g++ is missing).
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Problem } from '../src/types';
import { JIM_BANK, JIM_CAMP_BANDS, JimDeck, generateJimProblem, jimPool, jimProgram } from '../src/math/jim';
import { NUM_ZONES } from '../src/types';
import { makeRng } from '../src/math/rng';
import { isCorrectAnswer } from '../src/math/format';
import { createProfile, parseSave, save } from '../src/core/save';
import { oddJobGame, session } from '../src/core/session';
import { HAT_ITEMS, JIM_HAT_ITEMS, JIM_STORE_ITEMS, STORE_ITEMS, hatItemsFor, storeItemsFor } from '../src/core/store';
import { JIM_FLAVOR, JIM_LINES, JIM_VOICED, jimFlavorLine, themeText } from '../src/core/jimText';
import {
  ASSET_COUNT, BOND_FACE, BOND_TYPES, EARNINGS_EVERY, HISTORY_KEEP, INDEX_FUND, MARKET_TICK_MS, MAX_RATE, MIN_RATE, NEWS_STORIES, NUT_ASSETS, NUT_FUNDS, NUT_STOCKS,
  analystView, assetStats, cleanMarket, fedMeeting, fundPrice, newMarket, portfolioBreakdown, stepPrice, storyTargets, tickMarket, tickerItems, tickerLabel,
} from '../src/core/nutMarket';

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

describe('Jim mode question bank', () => {
  it('is big, has unique ids, and covers quiz, bug and output questions at every tier', () => {
    expect(JIM_BANK.length).toBeGreaterThanOrEqual(150);
    expect(new Set(JIM_BANK.map((q) => q.id)).size).toBe(JIM_BANK.length);
    for (let tier = 1; tier <= 6; tier++) {
      const t = JIM_BANK.filter((q) => q.tier === tier);
      expect(t.length, `T${tier}`).toBeGreaterThanOrEqual(20);
      for (const kind of ['quiz', 'bug', 'output'] as const) expect(t.some((q) => q.kind === kind), `T${tier} ${kind}`).toBe(true);
    }
    // the start is mostly plain quiz and find-the-bug, not tracing code
    const t1 = JIM_BANK.filter((q) => q.tier === 1);
    expect(t1.filter((q) => q.kind === 'output').length / t1.length).toBeLessThan(0.25);
  });

  it('every question has four distinct choices that fit the buttons, and a fair hint', () => {
    for (const q of JIM_BANK) {
      const opts = [q.a, ...q.wrong];
      expect(new Set(opts).size, q.id).toBe(4);
      for (const o of opts) expect(o.length, `${q.id}: ${o}`).toBeLessThanOrEqual(40);
      expect(q.why.length, q.id).toBeGreaterThan(10);
      if (q.hint && q.a.length > 2) expect(q.hint.includes(q.a), q.id).toBe(false);
      if (q.kind !== 'quiz') expect(q.code?.length, q.id).toBeGreaterThan(0);
      if (q.kind === 'quiz') expect(q.q, q.id).toBeTruthy();
      for (const l of [...(q.top ?? []), ...(q.code ?? [])]) expect(l.length, `${q.id}: ${l}`).toBeLessThanOrEqual(56);
    }
  });

  it('builds multiple-choice problems: answer among the shuffled choices, tagged C++ or BUG', () => {
    for (let level = 1; level <= 30; level++) {
      for (let seed = 0; seed < 60; seed++) {
        const p = generateJimProblem(level, makeRng(seed * 977 + level));
        const d = data(p);
        expect(['cpp', 'bug']).toContain(d.category);
        expect(p.choices).toHaveLength(4);
        expect(p.choices).toContain(p.answer);
        expect(isCorrectAnswer(p, p.answer)).toBe(true);
        for (const c of p.choices) if (c !== p.answer) expect(isCorrectAnswer(p, c)).toBe(false);
        expect(p.explain).toContain(String(p.answer));
      }
    }
  });

  it('early levels only ask tier 1; a level never asks above its tier', () => {
    expect(jimPool(1).every((q) => q.tier === 1)).toBe(true);
    expect(jimPool(2).every((q) => q.tier === 1)).toBe(true);
    for (let level = 1; level <= 14; level++) {
      const T = level <= 10 ? Math.max(1, Math.ceil(level / 2)) : 6;
      const rng = makeRng(level);
      for (let i = 0; i < 200; i++) expect(Number(data(generateJimProblem(level, rng)).tier)).toBeLessThanOrEqual(T);
    }
  });

  it('a question id can be forced (debug)', () => {
    const p = generateJimProblem(1, makeRng(3), { topic: 'b6_init_order' });
    expect(data(p).topic).toBe('b6_init_order');
  });

  it('JimDeck asks every question open to the level before repeating one', () => {
    const deck = new JimDeck();
    const rng = makeRng(5);
    const n = jimPool(1).length;
    const seen = new Set<string>();
    for (let i = 0; i < n; i++) seen.add(data(deck.next(1, rng)).topic);
    expect(seen.size).toBe(n);
    // then it starts over without getting stuck
    for (let i = 0; i < 3 * n; i++) deck.next(1 + (i % 12), rng);
  });

  it.skipIf(!hasGpp)('every "what does it print?" question prints exactly its answer (compiled with g++)', () => {
    const outs = JIM_BANK.filter((q) => q.kind === 'output');
    expect(outs.length).toBeGreaterThanOrEqual(30);
    const res = runAll(outs.map((q) => ({ src: jimProgram(q) })));
    outs.forEach((q, i) => expect(res[i], `${q.id}\n${jimProgram(q)}`).toBe(q.a));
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
    expect(session.jimLevelIn(0)).toBe(2);
    expect(session.jimLevelIn(4)).toBe(9);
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

describe('Jim mode trading post and Nut-Market', () => {
  it('Jim shop: a tin of herring and a shotgun, the Camaro in the hints; normal names unchanged', () => {
    const jim = (id: string) => JIM_STORE_ITEMS.find((s) => s.id === id)!;
    const kid = (id: string) => STORE_ITEMS.find((s) => s.id === id)!;
    expect(jim('cocoa').name).toBe('Tin of Herring');
    expect(jim('iceChisel').name).toBe('Shotgun');
    expect(jim('iceChisel').price).toBe(kid('iceChisel').price);
    expect(kid('cocoa').name).toBe('Cocoa Flask');
    expect(kid('iceChisel').name).toBe('Ice Chisel');
    expect(themeText("Let's take the lanterns to the sled!", true)).toBe("Let's take the lanterns to the Camaro!");
    expect(themeText("Let's take the lanterns to the sled!", false)).toBe("Let's take the lanterns to the sled!");
    expect(themeText('You can carry 3 flasks. Use one first!', true)).toBe('You can carry 3 tins. Use one first!');
    expect(JIM_LINES.v_cocoa).toMatch(/herring/i);
    expect(JIM_LINES.v_need_chisel).toMatch(/shotgun/i);
  });

  it('market moves are deterministic per seed and day, stay whole and positive, keep the full history', () => {
    const a = newMarket();
    const b = newMarket();
    for (let d = 0; d < 40; d++) {
      tickMarket(a, 'jim-1');
      tickMarket(b, 'jim-1');
    }
    expect(a).toEqual(b);
    expect(a.day).toBe(40);
    const c = newMarket();
    for (let d = 0; d < 40; d++) tickMarket(c, 'jim-2');
    expect(c.prices).not.toEqual(a.prices);
    for (const m of [a, c]) {
      m.prices.forEach((p, i) => {
        expect(Number.isInteger(p) && p >= 1).toBe(true);
        expect(m.history[i].length).toBe(41);
        expect(m.history[i][40]).toBe(p);
      });
    }
    // both directions happen: some steps go up and some go down
    const moves = a.history.flatMap((h) => h.slice(1).map((v, k) => Math.sign(v - h[k])));
    expect(moves).toContain(1);
    expect(moves).toContain(-1);
    // a crashed stock recovers instead of sticking at 1
    expect(stepPrice(1, NUT_STOCKS[0], 0.5)).toBeGreaterThanOrEqual(1);
    expect(stepPrice(2, NUT_STOCKS[3], 1)).toBeGreaterThan(2);
  });

  it('session: buy and sell shares with nuts; each Jim level-up is a trading day; kids have no market', () => {
    save.profiles = [];
    const kid = createProfile('Ava', 2, 0)!;
    const jim = createProfile('Jim', 4, 1, { jimMode: true })!;
    session.select(kid.id);
    expect(session.market).toBeNull();
    expect(session.marketBuy(0)).toBe('none');
    expect(session.p.market).toBeUndefined();
    session.select(jim.id);
    const m = session.market!;
    expect(m.day).toBe(0);
    session.p.purse = 0;
    expect(session.marketBuy(0)).toBe('poor');
    session.p.purse = 100;
    const price = m.prices[0];
    expect(session.marketBuy(0)).toBe('ok');
    expect(session.marketBuy(0)).toBe('ok');
    expect(session.purse).toBe(100 - 2 * price);
    expect(m.shares[0]).toBe(2);
    expect(m.cost[0]).toBe(2 * price);
    expect(session.marketSell(1)).toBe('none');
    for (let i = 0; i < 3; i++) session.recordJimAnswer(true);
    expect(session.p.jim?.level).toBe(2);
    expect(m.day).toBe(1);
    const before = session.purse;
    expect(session.marketSell(0)).toBe('ok');
    expect(session.purse).toBe(before + m.prices[0]);
    expect(m.shares[0]).toBe(1);
    expect(m.cost[0]).toBe(price);
    save.profiles = [];
  });

  it('Jim levels follow the camps: each camp keeps the ladder inside its own band', () => {
    save.profiles = [];
    const jim = createProfile('Jim', 4, 1, { jimMode: true })!;
    session.select(jim.id);
    // a long first-try streak in camp 1 tops out at Lv 2 (no more level-ups, no runaway)
    let ups = 0;
    for (let i = 0; i < 30; i++) if (session.recordJimAnswer(true, 0) === 1) ups++;
    expect(ups).toBe(1);
    expect(session.jimLevelIn(0)).toBe(2);
    // moving on to camp 2 starts at its band floor, and climbs to its top
    expect(session.jimLevelIn(1)).toBe(3);
    for (let i = 0; i < 9; i++) session.recordJimAnswer(true, 1);
    expect(session.jimLevelIn(1)).toBe(4);
    // two missed problems drop a level, never below the camp's floor
    for (let i = 0; i < 8; i++) session.recordJimAnswer(false, 1);
    expect(session.jimLevelIn(1)).toBe(3);
    // an old save far up the ladder is pulled back into the camp's band
    session.p.jim = { level: 40, streak: 0, misses: 0 };
    expect(session.jimLevelIn(0)).toBe(2);
    expect(session.jimLevelIn(4)).toBe(12);
    expect(JIM_CAMP_BANDS.length).toBe(NUM_ZONES);
    save.profiles = [];
  });

  it('in-level trading: the market moves every MARKET_TICK_MS of play and tells the live ticker', () => {
    save.profiles = [];
    const kid = createProfile('Ava', 2, 0)!;
    const jim = createProfile('Jim', 4, 1, { jimMode: true })!;
    const seen: number[] = [];
    const unsub = session.onMarketTick((mk) => seen.push(mk.day));
    session.select(kid.id);
    expect(session.marketPlay(MARKET_TICK_MS * 2)).toBe(false);
    expect(seen).toEqual([]);
    session.select(jim.id);
    const m = session.market!;
    const day0 = m.day;
    let moved = 0;
    for (let t = 0; t < MARKET_TICK_MS * 3; t += 50) if (session.marketPlay(50)) moved++;
    expect(moved).toBe(3);
    expect(m.day).toBe(day0 + 3);
    expect(seen).toEqual([day0 + 1, day0 + 2, day0 + 3]);
    // a Jim Lab level-up is a market move too, so the ticker hears about it
    for (let i = 0; i < 3; i++) session.recordJimAnswer(true);
    expect(seen.length).toBe(4);
    unsub();
    session.marketPlay(MARKET_TICK_MS);
    expect(seen.length).toBe(4);
    save.profiles = [];
  });

  it('ticker tape: one entry per stock, arrows and whole percentages', () => {
    const m = newMarket();
    expect(tickerItems(m).map((t) => t.ticker)).toEqual(NUT_ASSETS.map((s) => s.ticker));
    expect(tickerLabel({ ticker: 'TINS', price: 27, change: 0.08 })).toBe('TINS 27 \u25b28%');
    expect(tickerLabel({ ticker: 'BGL', price: 9, change: -0.254 })).toBe('BGL 9 \u25bc25%');
    expect(tickerLabel({ ticker: 'SOUP', price: 15, change: 0 })).toBe('SOUP 15 \u2013');
    tickMarket(m, 'jim');
    tickerItems(m).forEach((t, i) => {
      expect(t.price).toBe(m.prices[i]);
      expect(t.change).toBeCloseTo((m.history[i][1] - m.history[i][0]) / m.history[i][0]);
    });
  });

  it('save: the market is sanitised and only kept on Jim profiles', () => {
    const raw = JSON.stringify({
      version: 2,
      profiles: [
        { id: 'a', name: 'Jim', grade: 4, jimMode: true, market: { day: 3, prices: [5, -2, 'x', 1e9, 10, 10, 10, 10], shares: [1, 500, 0, 2, 0, 0, 0, 0], cost: [9, 9, 9, 9, 0, 0, 0, 0], history: [[4, 5], 'bad', [], [1, 2, 3], [], [], [], []] } },
        { id: 'b', name: 'Kid', grade: 2, market: { day: 3, prices: [1, 1, 1, 1, 1, 1, 1, 1], shares: [9, 9, 9, 9, 9, 9, 9, 9], cost: [0, 0, 0, 0, 0, 0, 0, 0], history: [[], [], [], [], [], [], [], []] } },
        { id: 'c', name: 'Jim2', grade: 4, jimMode: true, market: 'junk' },
      ],
    });
    const s = parseSave(raw);
    const m = s.profiles[0].market!;
    expect(m.day).toBe(3);
    expect(m.prices[0]).toBe(5);
    expect(m.prices[1]).toBe(1);
    expect(m.prices[2]).toBe(NUT_STOCKS[2].base);
    expect(m.prices[3]).toBeLessThanOrEqual(9999);
    expect(m.shares[1]).toBe(99);
    expect(m.cost[2]).toBe(0);
    m.history.forEach((h, i) => expect(h[h.length - 1]).toBe(m.prices[i]));
    expect(s.profiles[1].market).toBeUndefined();
    expect(s.profiles[2].market).toEqual(cleanMarket(undefined));
    // an old eight-stock save gains the new listings and funds, with fund prices worked out from the stocks
    expect(m.prices.length).toBe(ASSET_COUNT);
    expect(m.shares.slice(8)).toEqual(new Array(ASSET_COUNT - 8).fill(0));
    expect(m.prices[INDEX_FUND]).toBe(fundPrice(NUT_FUNDS[0], m.prices, 3));
  });

  it("Keith's eight Nut-Market stocks come first, then the new listings and the funds: unique tickers, sane prices", () => {
    expect(NUT_STOCKS.slice(0, 8).map((s) => s.ticker)).toEqual(['TINS', 'SOUP', 'BGL', 'NYQP', 'SNAP', 'LIVE', 'SQHC', 'HOTS']);
    expect(NUT_STOCKS.length).toBe(15);
    expect(NUT_FUNDS.map((f) => f.kind)).toContain('Index');
    expect(NUT_FUNDS.filter((f) => f.kind === 'Mutual').length).toBeGreaterThanOrEqual(2);
    expect(new Set(NUT_ASSETS.map((s) => s.ticker)).size).toBe(ASSET_COUNT);
    for (const st of NUT_STOCKS) expect(st.base).toBeGreaterThan(0);
    for (const f of NUT_FUNDS) for (const t of f.holdings) expect(NUT_STOCKS.some((s) => s.ticker === t)).toBe(true);
    for (const n of NEWS_STORIES) expect(storyTargets(n).length).toBeGreaterThan(0);
    expect(NEWS_STORIES.some((n) => n.shock > 0) && NEWS_STORIES.some((n) => n.shock < 0)).toBe(true);
  });

  it('funds follow their holdings; earnings, news and the Fed show up over a long run', () => {
    const m = newMarket();
    let news = 0;
    let earnings = 0;
    for (let d = 0; d < 300; d++) {
      const ev = tickMarket(m, 'jim-long', { fed: d % 10 === 9 });
      news += ev.news.length;
      earnings += ev.earnings.length;
      NUT_FUNDS.forEach((f, k) => expect(m.prices[NUT_STOCKS.length + k]).toBe(fundPrice(f, m.prices, m.day)));
    }
    expect(m.history[0].length).toBe(HISTORY_KEEP);
    expect(news).toBeGreaterThan(20);
    // every stock reports once every EARNINGS_EVERY days
    expect(Math.abs(earnings - (300 * NUT_STOCKS.length) / EARNINGS_EVERY)).toBeLessThanOrEqual(NUT_STOCKS.length);
    m.earnings.forEach((r) => r.forEach((e) => expect(e.eps).toBeGreaterThan(0)));
    expect(m.fed.length).toBeGreaterThan(0);
    expect(m.rate).toBeGreaterThanOrEqual(MIN_RATE);
    expect(m.rate).toBeLessThanOrEqual(MAX_RATE);
    expect(m.outlook).toBeGreaterThanOrEqual(-1);
    expect(m.outlook).toBeLessThanOrEqual(1);
    // stats and Barnaby's view exist for every listing
    for (let i = 0; i < ASSET_COUNT; i++) {
      const st = assetStats(m, i);
      expect(st.high).toBeGreaterThanOrEqual(st.price);
      expect(st.low).toBeLessThanOrEqual(st.price);
      const v = analystView(m, i);
      expect(['Strong Buy', 'Buy', 'Hold', 'Sell', 'Strong Sell']).toContain(v.rating);
      expect(v.target).toBeGreaterThan(0);
      expect(v.lines.length).toBeGreaterThanOrEqual(2);
      expect(analystView(m, i)).toEqual(v);
    }
  });

  it('the Federal Nut Reserve hikes into a hot market and cuts into a slump', () => {
    const hot = newMarket();
    hot.history[INDEX_FUND] = [50, 50, 50, 50, 50, 50, 50, 50, 50, 100];
    hot.prices[INDEX_FUND] = 100;
    const cold = newMarket();
    cold.history[INDEX_FUND] = [100, 100, 100, 100, 100, 100, 100, 100, 100, 50];
    cold.prices[INDEX_FUND] = 50;
    let hikes = 0;
    let cuts = 0;
    for (let k = 0; k < 20; k++) {
      const h = { ...hot, rate: 4, fed: [], day: k };
      const c = { ...cold, rate: 4, fed: [], day: k };
      if (fedMeeting(h, 'fed').rate > 4) hikes++;
      if (fedMeeting(c, 'fed').rate < 4) cuts++;
    }
    expect(hikes).toBe(20);
    expect(cuts).toBe(20);
  });

  it('session: funds trade like stocks, bonds pay the locked-in yield, the Fed reports at the end of a level', () => {
    save.profiles = [];
    const jim = createProfile('Jim', 4, 1, { jimMode: true })!;
    session.select(jim.id);
    const m = session.market!;
    session.p.purse = 1000;
    expect(session.marketBuy(INDEX_FUND)).toBe('ok');
    expect(m.shares[INDEX_FUND]).toBe(1);
    expect(session.bondBuy(0)).toBe('ok');
    expect(session.purse).toBe(1000 - m.prices[INDEX_FUND] - BOND_FACE);
    const bond = m.bonds[0];
    expect(bond.yld).toBe(m.rate);
    const evs: (string | null)[] = [];
    const unsub = session.onMarketTick((_mk, ev) => evs.push(ev.fed ? 'fed' : null));
    // a Jim Lab level-up is a market move but not a Fed report
    for (let i = 0; i < 3; i++) session.recordJimAnswer(true);
    expect(evs).toEqual([null]);
    expect(m.fed.length).toBe(0);
    // lighting a camp is the end of a level: the Fed reports (once per camp)
    session.deliver(0);
    expect(evs).toEqual([null, 'fed']);
    expect(m.fed.length).toBe(1);
    session.deliver(0);
    expect(evs).toEqual([null, 'fed']);
    const purse = session.purse;
    for (let d = m.day; d < bond.matures; d++) session.marketTick();
    expect(m.bonds.length).toBe(0);
    expect(session.purse).toBeGreaterThanOrEqual(purse + BOND_FACE);
    expect(m.interest).toBe(Math.round((BOND_FACE * bond.yld) / 100));
    // cashing out early gives the nuts back without interest
    session.bondBuy(BOND_TYPES.length - 1);
    const before = session.purse;
    expect(session.bondCashOut(0)).toBe('ok');
    expect(session.purse).toBe(before + BOND_FACE);
    // selling locks in the gain against the average cost
    const paid = m.cost[INDEX_FUND];
    session.marketSell(INDEX_FUND);
    expect(m.realized).toBe(m.prices[INDEX_FUND] - paid);
    const b = portfolioBreakdown(m, session.purse);
    expect(b.netWorth).toBe(session.purse);
    unsub();
    save.profiles = [];
  });
});

describe('Jim mode Nut-Market narration', () => {
  it('plays at most one line per opening of the market', async () => {
    const { marketVoice } = await import('../src/core/marketVoice');
    marketVoice.open();
    expect(marketVoice.take()).toBe(true);
    // switching pages, trading, buying bonds: all quiet now
    expect(marketVoice.take()).toBe(false);
    expect(marketVoice.take()).toBe(false);
    marketVoice.open();
    expect(marketVoice.take()).toBe(true);
  });
});
