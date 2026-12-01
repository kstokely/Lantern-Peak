// Hidden Jim mode's Nut-Market: a tiny pretend stock market paid in nuts. Jim is a day trader, so
// prices take one random step every time he levels up in Jim Lab, and again every MARKET_TICK_MS of
// play inside a level (a live ticker pops up over the HUD on each move). Pure functions; session.ts owns the
// state on the profile and the purse moves. Every other profile never sees any of this.

export interface NutStock {
  ticker: string;
  name: string;
  /** Starting price in nuts. */
  base: number;
  /** Average move per level-up (0.02 = +2%). */
  drift: number;
  /** How wild a step can be: each move is drift +/- up to vol. */
  vol: number;
}

export const NUT_STOCKS: readonly NutStock[] = [
  { ticker: 'TINS', name: 'Kipper & Sons Tinned Fish', base: 25, drift: 0.02, vol: 0.06 },
  { ticker: 'SOUP', name: 'Canned Onion Soup Co.', base: 15, drift: 0.015, vol: 0.08 },
  { ticker: 'BGL', name: 'Squirrel Meat Bagels', base: 12, drift: 0.04, vol: 0.45 },
  { ticker: 'NYQP', name: 'NyQuil Peanuts', base: 18, drift: 0.03, vol: 0.2 },
  { ticker: 'SNAP', name: 'Spring Trap Works', base: 30, drift: 0.03, vol: 0.14 },
  { ticker: 'LIVE', name: 'Humane Live Traps', base: 35, drift: 0.025, vol: 0.12 },
  { ticker: 'SQHC', name: 'Squirrel Healthcare', base: 45, drift: 0.02, vol: 0.25 },
  { ticker: 'HOTS', name: 'Hot Sauce Holdings', base: 20, drift: 0.035, vol: 0.18 },
];

/** Stocks shown per page of the Nut-Market tab. */
export const STOCKS_PER_PAGE = 4;

/** Price points kept per stock for the little chart. */
export const MARKET_HISTORY = 12;
export const MAX_SHARES = 99;
/** Play time inside a level between market moves (on top of the Jim Lab level-up moves). */
export const MARKET_TICK_MS = 40_000;
export const MAX_PRICE = 9999;

export interface MarketState {
  /** Number of level-ups the market has seen (the "trading day"). */
  day: number;
  /** Current price per stock (whole nuts, >= 1). */
  prices: number[];
  /** Recent prices per stock, oldest first, ending with the current price. */
  history: number[][];
  /** Shares owned per stock. */
  shares: number[];
  /** Nuts paid for the shares still held, per stock (for profit and loss). */
  cost: number[];
}

export function newMarket(): MarketState {
  return {
    day: 0,
    prices: NUT_STOCKS.map((s) => s.base),
    history: NUT_STOCKS.map((s) => [s.base]),
    shares: NUT_STOCKS.map(() => 0),
    cost: NUT_STOCKS.map(() => 0),
  };
}

/** Small deterministic hash -> [0, 1) generator, so a given profile and day always move the same way. */
export function marketRng(seed: string, day: number): () => number {
  let h = 2166136261 >>> 0;
  for (const ch of `${seed}#${day}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  let a = h;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One price step. Prices drift back up when they crash far below their start, so nothing dies at 1. */
export function stepPrice(price: number, stock: NutStock, u: number): number {
  const floorPull = price < stock.base / 3 ? 0.15 : 0;
  const ceilPull = price > stock.base * 12 ? -0.15 : 0;
  const move = stock.drift + floorPull + ceilPull + stock.vol * (u * 2 - 1);
  return Math.max(1, Math.min(MAX_PRICE, Math.round(price * (1 + move))));
}

/** Advance the market by one trading day (called on each Jim Lab level-up). Mutates and returns m. */
export function tickMarket(m: MarketState, seed: string): MarketState {
  m.day++;
  const rng = marketRng(seed, m.day);
  NUT_STOCKS.forEach((s, i) => {
    m.prices[i] = stepPrice(m.prices[i], s, rng());
    m.history[i].push(m.prices[i]);
    if (m.history[i].length > MARKET_HISTORY) m.history[i].splice(0, m.history[i].length - MARKET_HISTORY);
  });
  return m;
}

/** Change since the previous price point, as a fraction (0.1 = +10%). 0 before the first move. */
export function lastChange(m: MarketState, i: number): number {
  const h = m.history[i];
  if (h.length < 2) return 0;
  const prev = h[h.length - 2];
  return prev > 0 ? (h[h.length - 1] - prev) / prev : 0;
}

export interface TickerItem {
  ticker: string;
  price: number;
  /** Change since the previous price point, as a fraction. */
  change: number;
}

/** One entry per stock for the live ticker tape. */
export function tickerItems(m: MarketState): TickerItem[] {
  return NUT_STOCKS.map((s, i) => ({ ticker: s.ticker, price: m.prices[i], change: lastChange(m, i) }));
}

/** "TINS 27 \u25b28%" style label: up, down, or flat. */
export function tickerLabel(it: TickerItem): string {
  const pct = Math.round(Math.abs(it.change) * 100);
  const mark = it.change > 0 ? `\u25b2${pct}%` : it.change < 0 ? `\u25bc${pct}%` : '\u2013';
  return `${it.ticker} ${it.price} ${mark}`;
}

/** What all held shares are worth right now. */
export function portfolioValue(m: MarketState): number {
  return m.shares.reduce((sum, n, i) => sum + n * m.prices[i], 0);
}

/** Nuts paid for all held shares. */
export function portfolioCost(m: MarketState): number {
  return m.cost.reduce((a, b) => a + b, 0);
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const cleanInt = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d;

/** Validate a saved market; anything malformed falls back to a fresh market (never throws). */
export function cleanMarket(v: unknown): MarketState {
  const fresh = newMarket();
  if (!isObj(v)) return fresh;
  const n = NUT_STOCKS.length;
  const arr = (x: unknown) => (Array.isArray(x) && x.length === n ? x : null);
  const prices = arr(v.prices);
  const shares = arr(v.shares);
  const cost = arr(v.cost);
  const history = arr(v.history);
  const out: MarketState = {
    day: cleanInt(v.day, 0, 1e6, 0),
    prices: prices ? prices.map((p, i) => cleanInt(p, 1, MAX_PRICE, NUT_STOCKS[i].base)) : fresh.prices,
    shares: shares ? shares.map((s) => cleanInt(s, 0, MAX_SHARES, 0)) : fresh.shares,
    cost: cost ? cost.map((c) => cleanInt(c, 0, MAX_SHARES * MAX_PRICE, 0)) : fresh.cost,
    history: [],
  };
  out.history = NUT_STOCKS.map((_, i) => {
    const h = history && Array.isArray(history[i]) ? (history[i] as unknown[]) : [];
    const clean = h.slice(-MARKET_HISTORY).map((p) => cleanInt(p, 1, MAX_PRICE, out.prices[i]));
    // the chart always ends at the current price
    if (clean.length === 0 || clean[clean.length - 1] !== out.prices[i]) clean.push(out.prices[i]);
    return clean.slice(-MARKET_HISTORY);
  });
  out.shares.forEach((s, i) => {
    if (s === 0) out.cost[i] = 0;
  });
  return out;
}
