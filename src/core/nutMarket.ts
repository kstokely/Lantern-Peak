// Hidden Jim mode's Nut-Market: a pretend stock exchange paid in nuts. Jim is a day trader, so prices
// take one random step every time he levels up in Jim Lab, and again every MARKET_TICK_MS of play inside
// a level (a live ticker pops up over the HUD on each move). On top of the stocks there are index and
// mutual nut funds, staggered earnings reports, breaking news that jolts prices, nut bonds that pay the
// yield set by the Federal Nut Reserve, and the Reserve's own report at the end of each level, which
// sets the Nut Rate and nudges the whole market's outlook. Barnaby Baldwin, a bald squirrel in a suit,
// gives his view on every listing. Pure functions; session.ts owns the state on the profile and the
// purse moves. Every other profile never sees any of this.

export type Sector = 'Pantry' | 'Traps' | 'Services' | 'Auto';

export interface NutStock {
  ticker: string;
  name: string;
  /** Starting price in nuts. */
  base: number;
  /** Average move per trading day (0.02 = +2%). */
  drift: number;
  /** How wild a step can be: each move is drift +/- up to vol. */
  vol: number;
  sector: Sector;
  /** Fair price-to-earnings ratio: sets the analysts' earnings estimates. */
  pe: number;
  /** Dividend yield, in percent (shown in the stats). */
  div: number;
  /** Shares outstanding, in millions (for market cap and volume). */
  float: number;
  blurb: string;
}

// Keith's original eight come first (saves store prices by position), the newer listings after them.
export const NUT_STOCKS: readonly NutStock[] = [
  { ticker: 'TINS', name: 'Kipper & Sons Tinned Fish', base: 25, drift: 0.02, vol: 0.06, sector: 'Pantry', pe: 14, div: 3.2, float: 40, blurb: 'Herring in a tin since 1887. Jim eats it straight from the can.' },
  { ticker: 'SOUP', name: 'Canned Onion Soup Co.', base: 15, drift: 0.015, vol: 0.08, sector: 'Pantry', pe: 12, div: 4.0, float: 55, blurb: 'Canned onion soup for cold Michigan mornings.' },
  { ticker: 'BGL', name: 'Squirrel Meat Bagels', base: 12, drift: 0.04, vol: 0.45, sector: 'Pantry', pe: 35, div: 0, float: 18, blurb: 'Bagels with squirrel meat. Bold, volatile, possibly frowned upon.' },
  { ticker: 'NYQP', name: 'NyQuil Peanuts', base: 18, drift: 0.03, vol: 0.2, sector: 'Pantry', pe: 22, div: 1.1, float: 30, blurb: 'Peanuts that help squirrels, and day traders, get some sleep.' },
  { ticker: 'SNAP', name: 'Spring Trap Works', base: 30, drift: 0.03, vol: 0.14, sector: 'Traps', pe: 18, div: 1.8, float: 25, blurb: 'Classic spring traps. Snap!' },
  { ticker: 'LIVE', name: 'Humane Live Traps', base: 35, drift: 0.025, vol: 0.12, sector: 'Traps', pe: 20, div: 1.5, float: 22, blurb: 'Catch-and-release cages for the nuisance squirrel in your attic.' },
  { ticker: 'SQHC', name: 'Squirrel Healthcare', base: 45, drift: 0.02, vol: 0.25, sector: 'Services', pe: 28, div: 0, float: 35, blurb: 'Health cover for squirrels. Dental is extra, and they all need dental.' },
  { ticker: 'HOTS', name: 'Hot Sauce Holdings', base: 20, drift: 0.035, vol: 0.18, sector: 'Pantry', pe: 24, div: 0.8, float: 28, blurb: "Jim's favourite hot sauce. A splash on everything, herring included." },
  { ticker: 'GLNW', name: 'Great Lakes Nuisance Wildlife', base: 28, drift: 0.03, vol: 0.16, sector: 'Services', pe: 21, div: 0.9, float: 20, blurb: 'Licensed nuisance squirrel removal, all across Michigan.' },
  { ticker: 'DAWN', name: 'Dawn Patrol Commuter Coffee', base: 16, drift: 0.025, vol: 0.12, sector: 'Pantry', pe: 19, div: 2.1, float: 45, blurb: 'Brewed before 5 AM, so you can beat the traffic.' },
  { ticker: 'VRM', name: 'Aqua Blue Muscle Car Parts', base: 40, drift: 0.02, vol: 0.2, sector: 'Auto', pe: 16, div: 1.2, float: 15, blurb: 'Hood stripes, silver rims and V8 parts for the 2010 Camaro crowd.' },
  { ticker: 'ATIC', name: 'Attic Repair & Insulation', base: 22, drift: 0.03, vol: 0.13, sector: 'Services', pe: 17, div: 1.4, float: 24, blurb: 'Patches the holes the squirrels chew in your roof. Repeat business.' },
  { ticker: 'BAFL', name: 'Baffle Bros. Feeder Guards', base: 10, drift: 0.035, vol: 0.22, sector: 'Traps', pe: 26, div: 0, float: 12, blurb: 'Squirrel baffles for bird feeders. They mostly work.' },
  { ticker: 'MESH', name: 'Squirrel-Proof Wire Mesh', base: 14, drift: 0.03, vol: 0.17, sector: 'Traps', pe: 15, div: 2.5, float: 32, blurb: 'Galvanised mesh for vents, soffits and vegetable gardens.' },
  { ticker: 'ACRN', name: 'Acorn Agricorp', base: 32, drift: 0.02, vol: 0.1, sector: 'Pantry', pe: 13, div: 3.6, float: 60, blurb: 'Grows the acorns. Sells to everyone, even the squirrels.' },
];

export interface NutFund {
  ticker: string;
  name: string;
  kind: 'Index' | 'Mutual';
  /** Starting price in nuts. */
  base: number;
  /** Stock tickers the fund holds. */
  holdings: string[];
  /** Relative weight per holding (equal when left out). */
  weights?: number[];
  /** Expense ratio in percent: a tiny drag on the price every trading day. */
  fee: number;
  manager: string;
  blurb: string;
}

export const NUT_FUNDS: readonly NutFund[] = [
  { ticker: 'NUTX', name: 'Nut-Market 15 Index Fund', kind: 'Index', base: 100, holdings: NUT_STOCKS.map((s) => s.ticker), fee: 0.05, manager: 'Nobody: it just tracks the whole market', blurb: 'Owns an equal slice of every stock on the Nut-Market.' },
  { ticker: 'TRAP', name: 'Pest Control Mutual Fund', kind: 'Mutual', base: 60, holdings: ['SNAP', 'LIVE', 'MESH', 'BAFL', 'GLNW'], weights: [3, 2, 2, 1, 2], fee: 0.85, manager: 'Gus Gnawsworth', blurb: 'Traps, mesh, baffles and removal crews. Everything a squirrel hates.' },
  { ticker: 'PNTR', name: "Jim's Pantry Mutual Fund", kind: 'Mutual', base: 50, holdings: ['TINS', 'SOUP', 'HOTS', 'ACRN', 'DAWN'], weights: [3, 2, 2, 2, 1], fee: 0.6, manager: 'Marlow the shopkeeper', blurb: 'Herring, onion soup, hot sauce and coffee. The breakfast of champions.' },
  { ticker: 'RISE', name: 'Early Riser Growth Fund', kind: 'Mutual', base: 80, holdings: ['DAWN', 'VRM', 'SQHC', 'BGL', 'NYQP'], weights: [2, 2, 2, 1, 1], fee: 1.1, manager: 'Cornelius Nutt', blurb: 'High-growth picks for traders who are up before the traffic.' },
];

export interface NutAsset {
  ticker: string;
  name: string;
  kind: 'Stock' | 'Index' | 'Mutual';
  blurb: string;
  /** Sector for stocks; "Index fund" or "Mutual fund" for funds. */
  sector: string;
  stock?: NutStock;
  fund?: NutFund;
}

/** Everything that trades: the stocks, then the funds. Market arrays are indexed in this order. */
export const NUT_ASSETS: readonly NutAsset[] = [
  ...NUT_STOCKS.map((s): NutAsset => ({ ticker: s.ticker, name: s.name, kind: 'Stock', blurb: s.blurb, sector: s.sector, stock: s })),
  ...NUT_FUNDS.map((f): NutAsset => ({ ticker: f.ticker, name: f.name, kind: f.kind, blurb: f.blurb, sector: `${f.kind} fund`, fund: f })),
];
export const ASSET_COUNT = NUT_ASSETS.length;
/** Index of the whole-market index fund (the Fed watches it, and the portfolio is compared with it). */
export const INDEX_FUND = NUT_STOCKS.length;
export const isFund = (i: number) => i >= NUT_STOCKS.length;
export const assetIndex = (ticker: string) => NUT_ASSETS.findIndex((a) => a.ticker === ticker);

/** Listings shown per page of the Nut-Market tab. */
export const STOCKS_PER_PAGE = 4;
/** Price points in the little sparkline on the Nut-Market tab. */
export const MARKET_HISTORY = 12;
/** Price points kept per listing for the full-history chart. */
export const HISTORY_KEEP = 240;
export const MAX_SHARES = 99;
/** Play time inside a level between market moves (on top of the Jim Lab level-up moves). */
export const MARKET_TICK_MS = 40_000;
export const MAX_PRICE = 9999;
/** Each stock reports earnings every this many trading days (staggered so a couple report each day). */
export const EARNINGS_EVERY = 8;
/** Earnings reports kept per stock. */
export const EARNINGS_KEEP = 8;
/** Chance of a breaking-news story on any trading day. */
export const NEWS_CHANCE = 0.18;
export const NEWS_KEEP = 14;
export const FED_KEEP = 8;
export const START_RATE = 4;
export const MIN_RATE = 0.25;
export const MAX_RATE = 10;

export interface BondType {
  name: string;
  /** Trading days until it pays out. */
  term: number;
  /** Extra yield over the Nut Rate, in percentage points. */
  premium: number;
}
export const BOND_TYPES: readonly BondType[] = [
  { name: 'Acorn Bill', term: 5, premium: 0 },
  { name: 'Nut Note', term: 12, premium: 3 },
  { name: 'Oak Bond', term: 25, premium: 7 },
];
/** Nuts per bond (paid back at maturity with the yield on top). */
export const BOND_FACE = 50;
export const MAX_BONDS = 20;

export interface EarningsReport {
  /** Trading day of the report. */
  day: number;
  /** Earnings per share, in nuts. */
  eps: number;
  /** What the analysts expected. */
  est: number;
  /** Quarterly revenue, in millions of nuts. */
  rev: number;
}

export interface NewsItem {
  day: number;
  /** Index into NEWS_STORIES. */
  t: number;
  /** The jolt it gave its stocks, in whole percent. */
  pct: number;
}

export interface FedReport {
  day: number;
  /** Nut Rate before and after the meeting, in percent. */
  prev: number;
  rate: number;
  /** Market outlook after the report (-1 bearish .. 1 bullish). */
  outlook: number;
  /** Index into the chair's quotes for the action taken. */
  q: number;
}

export interface Bond {
  /** Index into BOND_TYPES. */
  type: number;
  /** Yield locked in at purchase, in percent of BOND_FACE. */
  yld: number;
  bought: number;
  matures: number;
}

export interface MarketState {
  /** Number of moves the market has seen (the "trading day"). */
  day: number;
  /** Current price per listing (whole nuts, >= 1), in NUT_ASSETS order. */
  prices: number[];
  /** Price history per listing, oldest first, ending with the current price (up to HISTORY_KEEP). */
  history: number[][];
  /** Shares owned per listing. */
  shares: number[];
  /** Nuts paid for the shares still held, per listing (for profit and loss). */
  cost: number[];
  /** The Federal Nut Reserve's Nut Rate, in percent. */
  rate: number;
  /** Market mood: -1 bearish .. +1 bullish. Moves with the Fed and big news, fades a little each day. */
  outlook: number;
  /** Earnings reports per stock (NUT_STOCKS order), oldest first. */
  earnings: EarningsReport[][];
  /** Breaking news, oldest first. */
  news: NewsItem[];
  /** Federal Nut Reserve reports, oldest first. */
  fed: FedReport[];
  /** Bonds still held. */
  bonds: Bond[];
  /** Profit (or loss) locked in by selling shares. */
  realized: number;
  /** Interest earned from matured bonds. */
  interest: number;
  /** What Jim's investments (shares and bonds) were worth after each trading day. */
  worth: number[];
}

/** What one trading day did, for the HUD (ticker, breaking news, Fed report) and the purse. */
export interface MarketEvent {
  day: number;
  news: NewsItem[];
  /** NUT_STOCKS indexes that reported earnings today. */
  earnings: number[];
  /** Nuts paid out by bonds that matured today (session adds them to the purse). */
  matured: number;
  maturedCount: number;
  fed: FedReport | null;
}

// ---------------------------------------------------------------- breaking news

export interface NewsStory {
  headline: string;
  /** Tickers hit, "sector:<Sector>", or "ALL". */
  hits: string[];
  /** Typical price jolt (+0.2 = up 20%); each time it runs it lands somewhere between 0.6x and 1.4x. */
  shock: number;
}

export const NEWS_STORIES: readonly NewsStory[] = [
  // good news
  { headline: 'Michigan DNR declares a bumper nuisance-squirrel season. Trap makers soar!', hits: ['sector:Traps', 'GLNW'], shock: 0.16 },
  { headline: 'Jim beats rush-hour traffic for the 100th day running. Commuter coffee demand spikes!', hits: ['DAWN'], shock: 0.2 },
  { headline: 'Nut Institute of Medicine declares hot sauce a health food.', hits: ['HOTS'], shock: 0.22 },
  { headline: 'Biggest North Sea herring haul in decades. Tinned fish margins balloon.', hits: ['TINS'], shock: 0.15 },
  { headline: 'Squirrels discover attics are warm. Roof repair orders flood in!', hits: ['ATIC', 'GLNW'], shock: 0.18 },
  { headline: 'Doctors prescribe NyQuil peanuts for squirrel insomnia.', hits: ['NYQP'], shock: 0.24 },
  { headline: 'Squirrel Healthcare wins a giant government contract.', hits: ['SQHC'], shock: 0.22 },
  { headline: 'Aqua Blue named colour of the year. Camaro parts fly off the shelves.', hits: ['VRM'], shock: 0.2 },
  { headline: 'Record acorn harvest across the Great Lakes!', hits: ['ACRN'], shock: 0.18 },
  { headline: 'Celebrity chef puts squirrel meat bagels on the brunch menu.', hits: ['BGL'], shock: 0.3 },
  { headline: 'Bird feeder sales double as winter arrives. Baffles and mesh sell out.', hits: ['BAFL', 'MESH'], shock: 0.17 },
  { headline: 'Onion soup goes viral as the ultimate cold-morning breakfast.', hits: ['SOUP'], shock: 0.18 },
  { headline: 'Bull run on Nut Street! Day traders everywhere cheer.', hits: ['ALL'], shock: 0.08 },
  { headline: 'Squirrel population boom reported in every county. Pest control stocks rally.', hits: ['sector:Traps', 'sector:Services'], shock: 0.1 },
  // bad news
  { headline: 'Squirrels learn to open spring traps. Spring Trap Works plunges!', hits: ['SNAP'], shock: -0.24 },
  { headline: 'Herring tin recall: some tins found to contain sardines.', hits: ['TINS'], shock: -0.18 },
  { headline: 'Pepper crop fails. Nationwide hot sauce shortage!', hits: ['HOTS'], shock: -0.2 },
  { headline: 'Squirrel union demands dental cover. Healthcare costs soar.', hits: ['SQHC'], shock: -0.18 },
  { headline: 'Animal welfare group sues the trap makers.', hits: ['sector:Traps'], shock: -0.12 },
  { headline: 'Mild winter: the squirrels stay outdoors and attic repairs dry up.', hits: ['ATIC', 'GLNW'], shock: -0.15 },
  { headline: 'Road construction season begins. Nobody beats the traffic now.', hits: ['DAWN'], shock: -0.17 },
  { headline: 'Squirrels raid the Acorn Agricorp warehouse overnight!', hits: ['ACRN'], shock: -0.2 },
  { headline: 'Health inspectors visit the squirrel meat bagel factory.', hits: ['BGL'], shock: -0.34 },
  { headline: 'Gas prices spike. Muscle car parts stall in the driveway.', hits: ['VRM'], shock: -0.2 },
  { headline: 'NyQuil peanuts blamed for squirrels sleeping through their alarms.', hits: ['NYQP'], shock: -0.2 },
  { headline: 'Panic on Nut Street! Squirrels dump everything.', hits: ['ALL'], shock: -0.09 },
  { headline: 'Dented onion soup tins on every shelf. Shoppers walk away.', hits: ['SOUP'], shock: -0.14 },
  { headline: 'Squirrels chew through the new wire mesh in record time.', hits: ['MESH', 'BAFL'], shock: -0.2 },
];

/** NUT_STOCKS indexes a story moves. */
export function storyTargets(s: NewsStory): number[] {
  const out = new Set<number>();
  for (const h of s.hits) {
    NUT_STOCKS.forEach((st, i) => {
      if (h === 'ALL' || h === st.ticker || h === `sector:${st.sector}`) out.add(i);
    });
  }
  return [...out].sort((a, b) => a - b);
}

export const newsHeadline = (n: NewsItem) => NEWS_STORIES[n.t]?.headline ?? '';

// ---------------------------------------------------------------- the Federal Nut Reserve

export const FED_CHAIR = 'Chair Hazel Acornsworth';
const FED_QUOTES: Record<'hike' | 'cut' | 'hold', readonly string[]> = {
  hike: [
    'Acorn prices are running hot. We must cool this nut economy down.',
    'Too many nuts chasing too few acorns. Rates go up.',
    'Squirrels are hoarding. We are taking away the punch bowl.',
    'The market has gone nuts. Literally. We are tightening.',
  ],
  cut: [
    'The nut economy needs a helping paw. Cheaper money for everyone.',
    'Traders are nervous. We are cutting rates to calm the market.',
    'Acorn prices are falling. We will not let the market freeze.',
    'Times are lean. Borrow, spend, and bury a few nuts for later.',
  ],
  hold: [
    'The nut economy is in balance. We are holding steady.',
    'No change today. Patience is a virtue, even for squirrels.',
    'We will keep watching the acorn data closely.',
    'Steady as a squirrel on a power line. Rates stay where they are.',
  ],
};

export function fedAction(r: FedReport): 'hike' | 'cut' | 'hold' {
  return r.rate > r.prev ? 'hike' : r.rate < r.prev ? 'cut' : 'hold';
}

export function fedHeadline(r: FedReport): string {
  const a = fedAction(r);
  const rate = `${r.rate.toFixed(2)}%`;
  if (a === 'hike') return `The Federal Nut Reserve RAISES the Nut Rate to ${rate}`;
  if (a === 'cut') return `The Federal Nut Reserve CUTS the Nut Rate to ${rate}`;
  return `The Federal Nut Reserve HOLDS the Nut Rate at ${rate}`;
}

export function fedQuote(r: FedReport): string {
  const qs = FED_QUOTES[fedAction(r)];
  return qs[((r.q % qs.length) + qs.length) % qs.length];
}

export function outlookLabel(o: number): string {
  if (o <= -0.5) return 'Bearish';
  if (o <= -0.15) return 'Cautious';
  if (o < 0.15) return 'Neutral';
  if (o < 0.5) return 'Optimistic';
  return 'Bullish';
}

// ---------------------------------------------------------------- state

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round2 = (v: number) => Math.round(v * 100) / 100;
const quarter = (v: number) => Math.round(v * 4) / 4;

export function newMarket(): MarketState {
  const prices = NUT_ASSETS.map((a) => (a.stock ? a.stock.base : a.fund!.base));
  return {
    day: 0,
    prices,
    history: prices.map((p) => [p]),
    shares: NUT_ASSETS.map(() => 0),
    cost: NUT_ASSETS.map(() => 0),
    rate: START_RATE,
    outlook: 0,
    earnings: NUT_STOCKS.map(() => []),
    news: [],
    fed: [],
    bonds: [],
    realized: 0,
    interest: 0,
    worth: [0],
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

/**
 * One price step. Prices drift back up when they crash far below their start, so nothing dies at 1.
 * bias = the market-wide push for the day (outlook and the Nut Rate); 0 for a plain step.
 */
export function stepPrice(price: number, stock: NutStock, u: number, bias = 0): number {
  const floorPull = price < stock.base / 3 ? 0.15 : 0;
  const ceilPull = price > stock.base * 12 ? -0.15 : 0;
  const move = stock.drift + bias + floorPull + ceilPull + stock.vol * (u * 2 - 1);
  return clampPrice(price * (1 + move));
}

const clampPrice = (p: number) => Math.max(1, Math.min(MAX_PRICE, Math.round(p)));

/** A fund's price from its holdings' prices: weighted growth since listing, less its fee for each day. */
export function fundPrice(fund: NutFund, prices: readonly number[], day: number): number {
  const w = fund.weights ?? fund.holdings.map(() => 1);
  const total = w.reduce((a, b) => a + b, 0);
  let growth = 0;
  fund.holdings.forEach((t, k) => {
    const i = NUT_STOCKS.findIndex((s) => s.ticker === t);
    if (i >= 0) growth += (w[k] / total) * (prices[i] / NUT_STOCKS[i].base);
  });
  const drag = Math.pow(1 - fund.fee / 2000, day);
  return clampPrice(fund.base * growth * drag);
}

function pushCapped<T>(arr: T[], v: T, keep: number) {
  arr.push(v);
  if (arr.length > keep) arr.splice(0, arr.length - keep);
}

/** Price n trading days ago (or the oldest kept). */
function priceAgo(m: MarketState, i: number, n: number): number {
  const h = m.history[i];
  return h[Math.max(0, h.length - 1 - n)];
}

/** Fractional change over the last n trading days. */
export function changeOver(m: MarketState, i: number, n: number): number {
  const then = priceAgo(m, i, n);
  return then > 0 ? (m.prices[i] - then) / then : 0;
}

/**
 * Advance the market by one trading day: every stock steps (with the outlook and the Nut Rate leaning
 * on it), breaking news and earnings jolt some of them, the funds follow their holdings, bonds that are
 * due pay out, and (fed: true, at the end of a level) the Federal Nut Reserve meets. Mutates m.
 */
export function tickMarket(m: MarketState, seed: string, opts: { fed?: boolean } = {}): MarketEvent {
  m.day++;
  const ev: MarketEvent = { day: m.day, news: [], earnings: [], matured: 0, maturedCount: 0, fed: null };
  const rng = marketRng(seed, m.day);
  const bias = m.outlook * 0.04 - (m.rate - START_RATE) * 0.003;
  const next = NUT_STOCKS.map((s, i) => stepPrice(m.prices[i], s, rng(), bias));

  // breaking news: now and then a story jolts a stock, a sector, or the whole market
  const nr = marketRng(`${seed}/news`, m.day);
  if (m.day >= 2 && nr() < NEWS_CHANCE) {
    const t = Math.floor(nr() * NEWS_STORIES.length) % NEWS_STORIES.length;
    const story = NEWS_STORIES[t];
    const shock = story.shock * (0.6 + nr() * 0.8);
    for (const i of storyTargets(story)) next[i] = clampPrice(next[i] * (1 + shock));
    if (story.hits.includes('ALL')) m.outlook = clamp(m.outlook + Math.sign(shock) * 0.25, -1, 1);
    const item: NewsItem = { day: m.day, t, pct: Math.round(shock * 100) };
    pushCapped(m.news, item, NEWS_KEEP);
    ev.news.push(item);
  }

  // earnings season is staggered: stock i reports when (day + i) is a multiple of EARNINGS_EVERY
  NUT_STOCKS.forEach((s, i) => {
    if ((m.day + i) % EARNINGS_EVERY !== 0) return;
    const er = marketRng(`${seed}/earn:${s.ticker}`, m.day);
    const est = Math.max(0.01, round2((m.prices[i] / s.pe / 4) * (0.94 + er() * 0.12)));
    const momentum = clamp(changeOver(m, i, EARNINGS_EVERY), -0.3, 0.3);
    const surprise = (er() * 2 - 1) * 0.28 + momentum * 0.4 + m.outlook * 0.08;
    const eps = Math.max(0.01, round2(est * (1 + surprise)));
    const rev = Math.max(1, Math.round(eps * s.float * (8 + er() * 4)));
    pushCapped(m.earnings[i], { day: m.day, eps, est, rev }, EARNINGS_KEEP);
    next[i] = clampPrice(next[i] * (1 + clamp((eps - est) / est, -0.4, 0.4) * 0.5));
    ev.earnings.push(i);
  });

  next.forEach((p, i) => {
    m.prices[i] = p;
    pushCapped(m.history[i], p, HISTORY_KEEP);
  });
  NUT_FUNDS.forEach((f, k) => {
    const i = NUT_STOCKS.length + k;
    m.prices[i] = fundPrice(f, m.prices, m.day);
    pushCapped(m.history[i], m.prices[i], HISTORY_KEEP);
  });
  m.outlook = Math.round(m.outlook * 0.9 * 1000) / 1000;

  // bonds that are due pay their face value plus the yield locked in when they were bought
  m.bonds = m.bonds.filter((b) => {
    if (b.matures > m.day) return true;
    const pay = bondPayout(b);
    ev.matured += pay;
    ev.maturedCount++;
    m.interest += pay - BOND_FACE;
    return false;
  });

  if (opts.fed) ev.fed = fedMeeting(m, seed);
  pushCapped(m.worth, investedValue(m), HISTORY_KEEP);
  return ev;
}

/**
 * The Federal Nut Reserve meets (end of each level): it hikes when the index has been running hot, cuts
 * when it has been sliding, and now and then surprises everyone. Hikes sour the outlook, cuts sweeten it.
 */
export function fedMeeting(m: MarketState, seed: string): FedReport {
  const r = marketRng(`${seed}/fed`, m.day);
  const heat = changeOver(m, INDEX_FUND, 8);
  let move = heat > 0.12 ? 0.5 : heat > 0.04 ? 0.25 : heat < -0.1 ? -0.5 : heat < -0.03 ? -0.25 : 0;
  const roll = r();
  if (roll < 0.2) move += 0.25;
  else if (roll < 0.4) move -= 0.25;
  const prev = m.rate;
  m.rate = clamp(quarter(prev + move), MIN_RATE, MAX_RATE);
  const delta = m.rate - prev;
  const mood = delta > 0 ? -(0.2 + delta * 0.6) : delta < 0 ? 0.2 - delta * 0.6 : 0.1;
  m.outlook = Math.round(clamp(m.outlook + mood + (r() - 0.5) * 0.2, -1, 1) * 1000) / 1000;
  const rep: FedReport = { day: m.day, prev, rate: m.rate, outlook: m.outlook, q: Math.floor(r() * 4) };
  pushCapped(m.fed, rep, FED_KEEP);
  return rep;
}

// ---------------------------------------------------------------- bonds

/** Yield on a new bond of this type today, in percent. */
export function bondYield(m: MarketState, type: number): number {
  return round2(m.rate + (BOND_TYPES[type]?.premium ?? 0));
}

/** Nuts a bond pays back at maturity. */
export function bondPayout(b: Bond): number {
  return BOND_FACE + Math.round((BOND_FACE * b.yld) / 100);
}

/** Adds a bond of this type (the caller takes BOND_FACE nuts from the purse first). */
export function addBond(m: MarketState, type: number): Bond | null {
  const t = BOND_TYPES[type];
  if (!t || m.bonds.length >= MAX_BONDS) return null;
  const b: Bond = { type, yld: bondYield(m, type), bought: m.day, matures: m.day + t.term };
  m.bonds.push(b);
  return b;
}

// ---------------------------------------------------------------- ticker and values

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

/** One entry per listing for the live ticker tape. */
export function tickerItems(m: MarketState): TickerItem[] {
  return NUT_ASSETS.map((s, i) => ({ ticker: s.ticker, price: m.prices[i], change: lastChange(m, i) }));
}

/** "TINS 27 ▲8%" style label: up, down, or flat. */
export function tickerLabel(it: TickerItem): string {
  const pct = Math.round(Math.abs(it.change) * 100);
  const mark = it.change > 0 ? `▲${pct}%` : it.change < 0 ? `▼${pct}%` : '–';
  return `${it.ticker} ${it.price} ${mark}`;
}

/** What all held shares (stocks and funds) are worth right now. */
export function portfolioValue(m: MarketState): number {
  return m.shares.reduce((sum, n, i) => sum + n * m.prices[i], 0);
}

/** Nuts paid for all held shares. */
export function portfolioCost(m: MarketState): number {
  return m.cost.reduce((a, b) => a + b, 0);
}

/** Face value of the bonds still held. */
export function bondsValue(m: MarketState): number {
  return m.bonds.length * BOND_FACE;
}

/** Shares plus bonds. */
export function investedValue(m: MarketState): number {
  return portfolioValue(m) + bondsValue(m);
}

/** Records a sale's profit against its average cost (call before the share leaves m.cost). */
export function realize(m: MarketState, i: number, price: number): number {
  const avg = m.shares[i] > 0 ? Math.round(m.cost[i] / m.shares[i]) : price;
  const gain = price - avg;
  m.realized += gain;
  return avg;
}

// ---------------------------------------------------------------- stats for the detail page

export interface AssetStats {
  price: number;
  change: number;
  change10: number;
  /** Change since the start of the kept history. */
  changeAll: number;
  high: number;
  low: number;
  /** Market cap (stocks) or assets under management (funds), in millions of nuts. */
  cap: number;
  /** Trailing four reports' earnings per share; null before any report (and for funds). */
  ttmEps: number | null;
  pe: number | null;
  div: number;
  beta: number;
  /** Shares traded today, in thousands. */
  volume: number;
  /** Fund expense ratio in percent (0 for stocks). */
  fee: number;
}

const AVG_VOL = NUT_STOCKS.reduce((a, s) => a + s.vol, 0) / NUT_STOCKS.length;

function fundStocks(f: NutFund): number[] {
  return f.holdings.map((t) => NUT_STOCKS.findIndex((s) => s.ticker === t)).filter((i) => i >= 0);
}

export function assetStats(m: MarketState, i: number): AssetStats {
  const a = NUT_ASSETS[i];
  const h = m.history[i];
  const price = m.prices[i];
  const vr = marketRng(`${a.ticker}/vol`, m.day);
  const change = lastChange(m, i);
  if (a.stock) {
    const s = a.stock;
    const reps = m.earnings[i] ?? [];
    const last4 = reps.slice(-4);
    const ttmEps = last4.length ? round2((last4.reduce((x, r) => x + r.eps, 0) * 4) / last4.length) : null;
    return {
      price,
      change,
      change10: changeOver(m, i, 10),
      changeAll: h[0] > 0 ? (price - h[0]) / h[0] : 0,
      high: Math.max(...h),
      low: Math.min(...h),
      cap: Math.round(price * s.float),
      ttmEps,
      pe: ttmEps && ttmEps > 0 ? Math.round((price / ttmEps) * 10) / 10 : null,
      div: s.div,
      beta: round2(s.vol / AVG_VOL),
      volume: Math.round(s.float * 30 * (0.5 + vr()) * (1 + Math.abs(change) * 8)),
      fee: 0,
    };
  }
  const f = a.fund!;
  const held = fundStocks(f);
  const div = round2(held.reduce((x, k) => x + NUT_STOCKS[k].div, 0) / Math.max(1, held.length));
  const beta = round2(held.reduce((x, k) => x + NUT_STOCKS[k].vol, 0) / Math.max(1, held.length) / AVG_VOL);
  return {
    price,
    change,
    change10: changeOver(m, i, 10),
    changeAll: h[0] > 0 ? (price - h[0]) / h[0] : 0,
    high: Math.max(...h),
    low: Math.min(...h),
    cap: Math.round(price * (f.kind === 'Index' ? 40 : 12)),
    ttmEps: null,
    pe: null,
    div,
    beta,
    volume: Math.round((f.kind === 'Index' ? 900 : 200) * (0.5 + vr())),
    fee: f.fee,
  };
}

/** Holdings of a fund with their weight, as [stock index, weight fraction]. */
export function fundHoldings(f: NutFund): [number, number][] {
  const w = f.weights ?? f.holdings.map(() => 1);
  const total = w.reduce((a, b) => a + b, 0);
  return f.holdings.map((t, k) => [NUT_STOCKS.findIndex((s) => s.ticker === t), w[k] / total] as [number, number]).filter(([i]) => i >= 0);
}

/** "Q3 Y2" label for an earnings report of stock i (each stock runs its own fiscal calendar). */
export function quarterLabel(i: number, day: number): string {
  const n = Math.max(0, Math.floor((day + i) / EARNINGS_EVERY) - 1);
  return `Q${(n % 4) + 1} Y${Math.floor(n / 4) + 1}`;
}

// ---------------------------------------------------------------- Barnaby Baldwin, the bald squirrel in a suit

export const ANALYST = 'Barnaby Baldwin';
export type Rating = 'Strong Buy' | 'Buy' | 'Hold' | 'Sell' | 'Strong Sell';

export interface AnalystView {
  rating: Rating;
  /** Price target, in nuts. */
  target: number;
  /** His report, a few short sentences. */
  lines: string[];
}

const pick = <T>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length) % xs.length];
const pctText = (v: number) => `${Math.round(Math.abs(v) * 100)}%`;

const SIGN_OFFS = [
  "Not financial advice. I'm a squirrel in a suit.",
  "I've been bald since the great acorn crash. Trust me.",
  'Buy the rumour, sell the news, then go beat the traffic.',
  'Never invest more nuts than you can bury.',
  'Put a splash of hot sauce on it and hold.',
  'I lost my fur, not my touch.',
];

/** Barnaby's view of listing i today: deterministic per listing and day. */
export function analystView(m: MarketState, i: number): AnalystView {
  const a = NUT_ASSETS[i];
  const st = assetStats(m, i);
  const r = marketRng(`${a.ticker}/barnaby`, m.day);
  const lines: string[] = [];
  const mom = clamp(st.change10, -0.4, 0.4);
  let score = mom * 0.9 + m.outlook * 0.25 + (r() - 0.5) * 0.25;

  if (mom > 0.15) lines.push(pick(r, [`Up ${pctText(mom)} in ten days. It's climbing like a squirrel up a downspout.`, `Up ${pctText(mom)} lately. Momentum like that makes my scalp tingle.`]));
  else if (mom > 0.03) lines.push(pick(r, ['Steady gains lately. I like what I am seeing.', `Up ${pctText(mom)} in ten days. Slow and steady, like Jim on the early commute.`]));
  else if (mom > -0.03) lines.push(pick(r, ["It's been going sideways, like a squirrel on a power line.", 'Flat as a tin of herring lately.']));
  else if (mom > -0.15) lines.push(pick(r, [`It slipped ${pctText(mom)} lately. Could be a bargain, could be a trap. Literally.`, `Down ${pctText(mom)} in ten days. I would wait for it to find its feet.`]));
  else lines.push(pick(r, [`Down ${pctText(mom)} in ten days. I lost the last of my fur on a chart like this.`, `A ${pctText(mom)} drop. The squirrels are selling and I don't blame them.`]));

  if (a.stock) {
    const s = a.stock;
    if (st.pe !== null) {
      const rich = st.pe / s.pe;
      score += clamp(1 - rich, -0.3, 0.3) * 0.4;
      if (rich > 1.4) lines.push(`At ${st.pe} times earnings it's priced like a golden acorn.`);
      else if (rich < 0.75) lines.push(`Only ${st.pe} times earnings. That's cheap, folks.`);
      else lines.push(`Fairly priced at ${st.pe} times earnings.`);
    }
    const last = m.earnings[i]?.[m.earnings[i].length - 1];
    if (last && m.day - last.day <= EARNINGS_EVERY * 2) {
      const surprise = (last.eps - last.est) / last.est;
      score += clamp(surprise, -0.3, 0.3) * 0.6;
      if (surprise >= 0.03) lines.push(`They beat earnings: ${last.eps.toFixed(2)} a share against ${last.est.toFixed(2)} expected.`);
      else if (surprise <= -0.03) lines.push(`They missed earnings, ${last.eps.toFixed(2)} against ${last.est.toFixed(2)}. Not great.`);
      else lines.push(`Earnings came in right on target at ${last.eps.toFixed(2)} a share.`);
    }
    const news = [...m.news].reverse().find((n) => m.day - n.day <= 6 && storyTargets(NEWS_STORIES[n.t]).includes(i));
    if (news) {
      score += clamp(news.pct / 100, -0.3, 0.3) * 0.5;
      lines.push(news.pct > 0 ? 'And that breaking news? A big tailwind.' : 'That breaking news hurt. I want to see a recovery first.');
    }
  } else {
    const f = a.fund!;
    lines.push(`It spreads your nuts across ${f.holdings.length} companies. Less exciting, fewer heart attacks.`);
    if (f.fee < 0.2) {
      score += 0.08;
      lines.push(`A ${f.fee}% fee? Practically free. I love an index fund.`);
    } else lines.push(`A ${f.fee}% fee every year. ${f.manager} is not working for free.`);
  }

  if (m.rate >= 6) lines.push(`With the Nut Rate at ${m.rate.toFixed(2)}%, bonds look tasty too.`);
  else if (m.rate <= 2) lines.push(`The Fed has money cheap at ${m.rate.toFixed(2)}%. Stocks love that.`);
  lines.push(pick(r, SIGN_OFFS));

  const rating: Rating = score > 0.22 ? 'Strong Buy' : score > 0.07 ? 'Buy' : score > -0.07 ? 'Hold' : score > -0.22 ? 'Sell' : 'Strong Sell';
  const target = clampPrice(st.price * (1 + clamp(score * 0.6 + 0.03, -0.35, 0.5)));
  return { rating, target, lines };
}

// ---------------------------------------------------------------- portfolio breakdown

export interface Holding {
  i: number;
  shares: number;
  value: number;
  cost: number;
  /** Unrealised profit or loss in nuts. */
  pl: number;
  /** Share of the invested total (0..1). */
  weight: number;
}

export interface Breakdown {
  purse: number;
  stocks: number;
  funds: number;
  bonds: number;
  /** Purse plus everything invested. */
  netWorth: number;
  invested: number;
  unrealized: number;
  realized: number;
  interest: number;
  holdings: Holding[];
  /** Value held per sector (funds counted as their own group). */
  sectors: [string, number][];
  /** The index fund's change since Jim's first trading day kept, to compare against. */
  indexChange: number;
}

export function portfolioBreakdown(m: MarketState, purse: number): Breakdown {
  let stocks = 0;
  let funds = 0;
  const holdings: Holding[] = [];
  const sectors = new Map<string, number>();
  m.shares.forEach((n, i) => {
    if (n <= 0) return;
    const value = n * m.prices[i];
    if (isFund(i)) funds += value;
    else stocks += value;
    const sec = NUT_ASSETS[i].sector;
    sectors.set(sec, (sectors.get(sec) ?? 0) + value);
    holdings.push({ i, shares: n, value, cost: m.cost[i], pl: value - m.cost[i], weight: 0 });
  });
  const bonds = bondsValue(m);
  if (bonds > 0) sectors.set('Bonds', bonds);
  const invested = stocks + funds + bonds;
  holdings.forEach((h) => (h.weight = invested > 0 ? h.value / invested : 0));
  holdings.sort((a, b) => b.value - a.value);
  return {
    purse,
    stocks,
    funds,
    bonds,
    netWorth: purse + invested,
    invested,
    unrealized: holdings.reduce((a, h) => a + h.pl, 0),
    realized: m.realized,
    interest: m.interest,
    holdings,
    sectors: [...sectors.entries()].sort((a, b) => b[1] - a[1]),
    indexChange: changeOver(m, INDEX_FUND, HISTORY_KEEP),
  };
}

// ---------------------------------------------------------------- saves

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const cleanInt = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d;
const cleanNum = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;

/**
 * Validate a saved market; anything malformed falls back to fresh values (never throws). Saves from
 * before the exchange (Keith's eight stocks only) keep their prices and shares; the newer listings
 * start fresh, and fund prices are always recomputed from the stocks.
 */
export function cleanMarket(v: unknown): MarketState {
  const fresh = newMarket();
  if (!isObj(v)) return fresh;
  const n = ASSET_COUNT;
  const arr = (x: unknown) => (Array.isArray(x) && x.length > 0 && x.length <= n ? x : null);
  const prices = arr(v.prices);
  const shares = arr(v.shares);
  const cost = arr(v.cost);
  const history = arr(v.history);
  const day = cleanInt(v.day, 0, 1e6, 0);
  const out: MarketState = {
    ...fresh,
    day,
    prices: fresh.prices.map((d, i) => (prices && i < prices.length ? cleanInt(prices[i], 1, MAX_PRICE, d) : d)),
    shares: fresh.shares.map((_, i) => (shares && i < shares.length ? cleanInt(shares[i], 0, MAX_SHARES, 0) : 0)),
    cost: fresh.cost.map((_, i) => (cost && i < cost.length ? cleanInt(cost[i], 0, MAX_SHARES * MAX_PRICE, 0) : 0)),
    rate: quarter(cleanNum(v.rate, MIN_RATE, MAX_RATE, START_RATE)),
    outlook: cleanNum(v.outlook, -1, 1, 0),
    realized: cleanInt(v.realized, -1e7, 1e7, 0),
    interest: cleanInt(v.interest, 0, 1e7, 0),
  };
  NUT_FUNDS.forEach((f, k) => (out.prices[NUT_STOCKS.length + k] = fundPrice(f, out.prices, day)));
  out.history = NUT_ASSETS.map((_, i) => {
    const h = history && Array.isArray(history[i]) ? (history[i] as unknown[]) : [];
    const clean = h.slice(-HISTORY_KEEP).map((p) => cleanInt(p, 1, MAX_PRICE, out.prices[i]));
    // the chart always ends at the current price
    if (clean.length === 0 || clean[clean.length - 1] !== out.prices[i]) clean.push(out.prices[i]);
    return clean.slice(-HISTORY_KEEP);
  });
  out.shares.forEach((s, i) => {
    if (s === 0) out.cost[i] = 0;
  });
  const list = (x: unknown) => (Array.isArray(x) ? x.filter(isObj) : []);
  const earn = Array.isArray(v.earnings) ? v.earnings : [];
  out.earnings = NUT_STOCKS.map((_, i) =>
    list(earn[i])
      .slice(-EARNINGS_KEEP)
      .map((r) => ({
        day: cleanInt(r.day, 0, day, 0),
        eps: round2(cleanNum(r.eps, 0.01, 1e4, 0.01)),
        est: round2(cleanNum(r.est, 0.01, 1e4, 0.01)),
        rev: cleanInt(r.rev, 1, 1e8, 1),
      })),
  );
  out.news = list(v.news)
    .slice(-NEWS_KEEP)
    .map((x) => ({ day: cleanInt(x.day, 0, day, 0), t: cleanInt(x.t, 0, NEWS_STORIES.length - 1, 0), pct: cleanInt(x.pct, -99, 99, 0) }));
  out.fed = list(v.fed)
    .slice(-FED_KEEP)
    .map((x) => ({
      day: cleanInt(x.day, 0, day, 0),
      prev: quarter(cleanNum(x.prev, MIN_RATE, MAX_RATE, START_RATE)),
      rate: quarter(cleanNum(x.rate, MIN_RATE, MAX_RATE, START_RATE)),
      outlook: cleanNum(x.outlook, -1, 1, 0),
      q: cleanInt(x.q, 0, 3, 0),
    }));
  out.bonds = list(v.bonds)
    .slice(0, MAX_BONDS)
    .map((x) => {
      const type = cleanInt(x.type, 0, BOND_TYPES.length - 1, 0);
      const bought = cleanInt(x.bought, 0, day, day);
      return { type, yld: round2(cleanNum(x.yld, 0, 50, 0)), bought, matures: cleanInt(x.matures, bought, bought + BOND_TYPES[type].term, bought + BOND_TYPES[type].term) };
    });
  const worth = Array.isArray(v.worth) ? v.worth : [];
  out.worth = worth.slice(-HISTORY_KEEP).map((w) => cleanInt(w, 0, 1e8, 0));
  if (out.worth.length === 0) out.worth = [investedValue(out)];
  return out;
}
