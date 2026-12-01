// Jim mode's Nut Exchange: the pages behind the Nut-Market tab. A listing's full price history with
// earnings and news markers, its stats and earnings reports, and Barnaby Baldwin's (the bald squirrel
// in a suit) take on it; Jim's portfolio breakdown; the Federal Nut Reserve with the bond desk; and the
// breaking-news wire. Opened over the paused Store (Store.openExchange); Back returns to the Nut-Market.
import Phaser from 'phaser';
import { TEX, TEX2, hatKey, toolKey } from '../art/keys';
import { JIM_EXCHANGE_CAST, JIM_STOCK_ICONS } from '../art/jim';
import { syncTheme } from '../art/theme';
import { session } from '../core/session';
import { marketVoice } from '../core/marketVoice';
import { audio } from '../core/audio';
import { JIM_LINES, lineText } from '../core/jimText';
import { makeButton, makeIconButton, makeMuteButton, textStyle } from '../core/ui';
import { makeBubble } from '../minigames/widgets';
import {
  ANALYST, ASSET_COUNT, BOND_FACE, BOND_TYPES, EARNINGS_EVERY, FED_CHAIR, INDEX_FUND, MAX_BONDS, MarketState, NUT_ASSETS, NUT_STOCKS,
  analystView, assetStats, bondPayout, bondYield, changeOver, fedAction, fedHeadline, fedQuote, fundHoldings, isFund, newsHeadline,
  outlookLabel, portfolioBreakdown, quarterLabel, storyTargets, NEWS_STORIES,
} from '../core/nutMarket';

export type ExchangeView = 'market' | 'detail' | 'portfolio' | 'fed' | 'news';

const INK = '#1d1a3a';
const SUB = '#4a4368';
const UP = '#2f8f57';
const DOWN = '#d8352a';
const FLAT = '#6d6690';
const GOLD = '#ffc93c';
const SECTOR_COLOURS: Record<string, number> = {
  Pantry: 0xe8823a, Traps: 0x2f8f57, Services: 0x3b6fd8, Auto: 0x2aa7c9, 'Index fund': 0x8e5ad8, 'Mutual fund': 0xd85a9a, Bonds: 0xc89a2a,
};

/** Logo for listing i: shop art for a few of Keith's originals, the exchange icon sheet for the rest. */
export function assetIcon(i: number): [string, number] {
  const orig: [string, number][] = [
    [toolKey('cocoa'), 0], [JIM_STOCK_ICONS, 0], [JIM_STOCK_ICONS, 1], [JIM_STOCK_ICONS, 2],
    [JIM_STOCK_ICONS, 3], [toolKey(session.flurryTool), 0], [JIM_STOCK_ICONS, 4], [hatKey(2), 0],
  ];
  return i < orig.length ? orig[i] : [JIM_STOCK_ICONS, Math.min(15, i - orig.length + 5)];
}

const sign = (n: number) => (n > 0 ? `+${n}` : String(n));
const pct = (f: number, digits = 0) => {
  const v = Math.round(f * 100 * 10 ** digits) / 10 ** digits;
  return `${v > 0 ? '+' : ''}${v.toFixed(digits)}%`;
};
const colourOf = (v: number) => (v > 0 ? UP : v < 0 ? DOWN : FLAT);
/** 1234 -> "1.2B", 56 -> "56M" (values in millions). */
const millions = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}B` : `${v}M`);

export class ExchangeScene extends Phaser.Scene {
  private viewName: ExchangeView = 'detail';
  private asset = 0;
  private onClose: (() => void) | null = null;
  private objs: Phaser.GameObjects.GameObject[] = [];
  private purseText!: Phaser.GameObjects.Text;
  private bubble: Phaser.GameObjects.Container | null = null;
  private bubbleTimer: Phaser.Time.TimerEvent | null = null;
  private closing = false;

  constructor() {
    super('Exchange');
  }

  init(data: { view?: ExchangeView; asset?: number; onClose?: () => void }) {
    this.viewName = data.view ?? 'detail';
    this.asset = Math.max(0, Math.min(ASSET_COUNT - 1, data.asset ?? 0));
    this.onClose = data.onClose ?? null;
    this.objs = [];
    this.bubble = null;
    this.closing = false;
    this.page = 0;
  }

  create() {
    if (!session.market) {
      this.close();
      return;
    }
    syncTheme(this, session.jimMode);
    // a dark trading-floor backdrop with a faint grid
    this.add.rectangle(640, 480, 1280, 960, 0x14122b);
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x2e2a5c, 0.6);
    for (let x = 0; x <= 1280; x += 40) grid.lineBetween(x, 0, x, 960);
    for (let y = 0; y <= 960; y += 40) grid.lineBetween(0, y, 1280, y);
    makeIconButton(this, 80, 80, TEX.iconBack, () => this.close(), 104);
    const pill = this.add.graphics();
    pill.fillStyle(0x1d1a3a, 0.8).fillRoundedRect(900, 36, 220, 88, 30);
    pill.lineStyle(3, 0xffc93c, 0.8).strokeRoundedRect(900, 36, 220, 88, 30);
    this.add.image(950, 80, TEX2.purse).setDisplaySize(72, 72);
    this.purseText = this.add.text(992, 80, '', textStyle(48, { color: '#fff1a8' })).setOrigin(0, 0.5);
    makeMuteButton(this);
    this.input.keyboard?.on('keydown-ESC', () => this.close());
    this.input.keyboard?.on('keydown-LEFT', () => this.viewName === 'detail' && this.step(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.viewName === 'detail' && this.step(1));
    this.show(this.viewName, this.asset);
  }

  /** Switch page (and listing for the detail page). */
  show(view: ExchangeView, asset = this.asset) {
    this.viewName = view;
    this.asset = Math.max(0, Math.min(ASSET_COUNT - 1, asset));
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
    const m = session.market!;
    if (view === 'market') this.marketList(m);
    else if (view === 'detail') this.detail(m, this.asset);
    else if (view === 'portfolio') this.portfolio(m);
    else if (view === 'fed') this.fedPage(m);
    else this.newsPage(m);
    this.nav();
    this.purseText.setText(String(session.purse));
    // the narrator speaks once per opening of the market, on whichever page comes first
    if (!marketVoice.spoken) {
      const intro = view === 'market' ? this.moodLine(m) : ({ detail: 'j_barnaby', portfolio: 'j_market_open', fed: 'j_fed', news: 'j_news' } as const)[view];
      if (marketVoice.take()) this.time.delayedCall(300, () => this.narrate(intro));
    }
  }

  /** Whether the market opened, rose or fell since the last move. */
  private moodLine(m: MarketState): 'j_market_open' | 'j_market_up' | 'j_market_down' {
    if (m.day === 0) return 'j_market_open';
    const avg = NUT_STOCKS.reduce((a, _s, i) => a + (m.history[i].length > 1 ? m.prices[i] / m.history[i][m.history[i].length - 2] - 1 : 0), 0) / NUT_STOCKS.length;
    return avg >= 0 ? 'j_market_up' : 'j_market_down';
  }

  private step(d: number) {
    audio.sfx('click');
    this.show('detail', (this.asset + d + ASSET_COUNT) % ASSET_COUNT);
  }

  // ---------- drawing helpers

  private keep<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.objs.push(o);
    return o;
  }

  private panel(x: number, y: number, w: number, h: number, title?: string) {
    const g = this.keep(this.add.graphics());
    g.fillStyle(0x000000, 0.3).fillRoundedRect(x + 6, y + 8, w, h, 22);
    g.fillStyle(0xfff8ea, 1).fillRoundedRect(x, y, w, h, 22);
    g.lineStyle(5, 0x1d1a3a, 1).strokeRoundedRect(x, y, w, h, 22);
    if (title) this.txt(x + 22, y + 26, title, 28, INK);
    return g;
  }

  private txt(x: number, y: number, s: string, size: number, color = INK, ox = 0, maxW = 0) {
    const t = this.keep(this.add.text(x, y, s, textStyle(size, { color, stroke: '#fff8ea', strokeThickness: 2, align: ox === 0 ? 'left' : ox === 1 ? 'right' : 'center' })).setOrigin(ox, 0.5));
    if (maxW > 0 && t.width > maxW) t.setScale(maxW / t.width);
    return t;
  }

  /** White-on-navy text for the dark backdrop. */
  private label(x: number, y: number, s: string, size: number, color = '#fff8ea', ox = 0, maxW = 0) {
    const t = this.keep(this.add.text(x, y, s, textStyle(size, { color, align: ox === 0 ? 'left' : 'center' })).setOrigin(ox, 0.5));
    if (maxW > 0 && t.width > maxW) t.setScale(maxW / t.width);
    return t;
  }

  private wrap(x: number, y: number, s: string, size: number, width: number, color = INK) {
    return this.keep(this.add.text(x, y, s, textStyle(size, { color, stroke: '#fff8ea', strokeThickness: 2, align: 'left', wordWrap: { width, useAdvancedWrap: true } })).setOrigin(0, 0));
  }

  private button(x: number, y: number, w: number, h: number, s: string, fn: () => void, size = 28, tint?: number) {
    const b = makeButton(this, x, y, w, h, s, fn, size, tint);
    this.keep(b.root);
    return b;
  }

  /**
   * A line chart of values (oldest first) in the box, with min/max/mid labels and optional markers:
   * gold E dots for earnings, green/red triangles for news (k = index into values).
   */
  private chart(x: number, y: number, w: number, h: number, values: number[], opts: { markers?: { k: number; kind: 'earn' | 'up' | 'down' }[]; firstDay?: number; lastDay?: number; unit?: string } = {}) {
    const g = this.keep(this.add.graphics());
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const pad = Math.max(1, Math.round((hi - lo) * 0.08));
    const vlo = Math.max(0, lo - pad);
    const vhi = hi + pad;
    const left = x + 64;
    const right = x + w - 14;
    const top = y + 14;
    const bottom = y + h - 34;
    g.fillStyle(0xf1e9d6, 1).fillRoundedRect(left - 8, top - 6, right - left + 16, bottom - top + 12, 10);
    g.lineStyle(1.5, 0xc9bfa6, 1);
    for (let k = 0; k <= 4; k++) {
      const yy = top + ((bottom - top) * k) / 4;
      g.lineBetween(left, yy, right, yy);
      const v = Math.round(vhi - ((vhi - vlo) * k) / 4);
      this.txt(left - 12, yy, String(v), 20, SUB, 1);
    }
    const px = (k: number) => (values.length === 1 ? left : left + (k / (values.length - 1)) * (right - left));
    const py = (v: number) => (vhi === vlo ? (top + bottom) / 2 : bottom - ((v - vlo) / (vhi - vlo)) * (bottom - top));
    const trend = values[values.length - 1] - values[0];
    const col = trend > 0 ? 0x2f8f57 : trend < 0 ? 0xd8352a : 0x6d6690;
    // soft fill under the line, then the line itself
    g.fillStyle(col, 0.14);
    g.beginPath();
    g.moveTo(px(0), bottom);
    values.forEach((v, k) => g.lineTo(px(k), py(v)));
    if (values.length === 1) g.lineTo(right, py(values[0]));
    g.lineTo(values.length === 1 ? right : px(values.length - 1), bottom);
    g.closePath();
    g.fillPath();
    g.lineStyle(values.length > 120 ? 3 : 4, col, 1);
    g.beginPath();
    values.forEach((v, k) => (k === 0 ? g.moveTo(px(k), py(v)) : g.lineTo(px(k), py(v))));
    if (values.length === 1) g.lineTo(right, py(values[0]));
    g.strokePath();
    for (const mk of opts.markers ?? []) {
      if (mk.k < 0 || mk.k >= values.length) continue;
      const mx = px(mk.k);
      const my = py(values[mk.k]);
      if (mk.kind === 'earn') {
        g.fillStyle(0xffc93c, 1).fillCircle(mx, my, 7);
        g.lineStyle(2, 0x1d1a3a, 1).strokeCircle(mx, my, 7);
      } else {
        const up = mk.kind === 'up';
        g.fillStyle(up ? 0x2f8f57 : 0xd8352a, 1);
        const ty = up ? my - 16 : my + 16;
        g.fillTriangle(mx, up ? ty - 7 : ty + 7, mx - 7, up ? ty + 5 : ty - 5, mx + 7, up ? ty + 5 : ty - 5);
      }
    }
    // the latest price, dotted on the end of the line
    g.fillStyle(col, 1).fillCircle(px(values.length - 1), py(values[values.length - 1]), 6);
    if (opts.firstDay !== undefined && opts.lastDay !== undefined) {
      this.txt(left, bottom + 20, `Day ${opts.firstDay}`, 20, SUB, 0);
      this.txt(right, bottom + 20, `Day ${opts.lastDay}`, 20, SUB, 1);
    }
  }

  // ---------- the bottom bar

  private nav() {
    const y = 905;
    const tabs: [ExchangeView, string][] = [['market', 'Market'], ['portfolio', 'Portfolio'], ['fed', 'Fed & Bonds'], ['news', 'News']];
    const x0 = this.viewName === 'detail' ? 610 : this.viewName === 'market' ? 400 : 300;
    const w = this.viewName === 'detail' ? 158 : this.viewName === 'market' ? 200 : 210;
    tabs.forEach(([v, s], k) => {
      const active = v === this.viewName;
      const b = this.button(x0 + k * (w + 10), y, w, 92, s, () => {
        audio.sfx('click');
        this.show(v);
      }, 26, active ? 0xffc93c : 0xb8a0d8);
      b.root.setScale(active ? 1.04 : 0.96);
    });
  }

  // ---------- every listing at a glance (the always-on Nut-Market)

  private page = 0;

  private marketList(m: MarketState) {
    const per = 6;
    const pages = Math.ceil(ASSET_COUNT / per);
    this.page = Math.max(0, Math.min(pages - 1, this.page));
    this.label(500, 70, 'Nut-Market', 46, '#fff8ea', 0.5);
    this.label(500, 112, `Day ${m.day} · Nut Rate ${m.rate.toFixed(2)}% · Outlook ${outlookLabel(m.outlook)}`, 22, '#cfc6ff', 0.5, 600);
    const latest = m.news[m.news.length - 1];
    if (latest && m.day - latest.day <= 3) {
      const g = this.keep(this.add.graphics());
      g.fillStyle(latest.pct >= 0 ? 0x2f8f57 : 0xd8352a, 1).fillRoundedRect(40, 140, 1200, 48, 14);
      this.label(60, 164, `BREAKING (day ${latest.day}): ${newsHeadline(latest)}`, 22, '#fff8ea', 0, 1160);
      const z = this.keep(this.add.zone(640, 164, 1200, 48).setInteractive({ useHandCursor: true }));
      z.on('pointerup', () => this.show('news'));
    }
    const first = this.page * per;
    for (let r = 0; r < per && first + r < ASSET_COUNT; r++) {
      const i = first + r;
      const a = NUT_ASSETS[i];
      const y = 250 + r * 100;
      const g = this.keep(this.add.graphics());
      g.fillStyle(0x000000, 0.3).fillRoundedRect(46, y - 40, 1190, 88, 18);
      g.fillStyle(0xfff8ea, 1).fillRoundedRect(40, y - 46, 1190, 88, 18);
      g.lineStyle(4, 0x1d1a3a, 1).strokeRoundedRect(40, y - 46, 1190, 88, 18);
      const [ik, ifr] = assetIcon(i);
      this.keep(this.add.image(90, y - 2, ik, ifr).setDisplaySize(68, 68));
      this.txt(140, y - 20, `${a.ticker} ›`, 30);
      this.txt(140, y + 16, a.name, 20, SUB, 0, 300);
      this.txt(470, y - 18, String(m.prices[i]), 34, '#b8860b');
      const ch = m.history[i].length < 2 ? 0 : (m.prices[i] - m.history[i][m.history[i].length - 2]) / m.history[i][m.history[i].length - 2];
      this.txt(470, y + 18, m.history[i].length < 2 ? 'new' : `${ch > 0 ? '▲' : ch < 0 ? '▼' : ''} ${pct(ch, 1)}`, 20, colourOf(ch));
      // a sparkline of the last 20 days
      const h = m.history[i].slice(-20);
      const lo = Math.min(...h);
      const hi = Math.max(...h);
      const sp = this.keep(this.add.graphics());
      sp.fillStyle(0xe9e1cf, 1).fillRoundedRect(590, y - 34, 200, 64, 10);
      sp.lineStyle(4, h[h.length - 1] > h[0] ? 0x2f8f57 : h[h.length - 1] < h[0] ? 0xd8352a : 0x6d6690, 1);
      sp.beginPath();
      h.forEach((v, k) => {
        const px = h.length === 1 ? 600 : 600 + (k / (h.length - 1)) * 180;
        const py = hi === lo ? y - 2 : y + 22 - ((v - lo) / (hi - lo)) * 48;
        if (k === 0) sp.moveTo(px, py);
        else sp.lineTo(px, py);
      });
      if (h.length === 1) sp.lineTo(780, y - 2);
      sp.strokePath();
      const own = m.shares[i];
      this.txt(812, y - 18, `Own ${own}`, 26);
      if (own > 0) {
        const pl = own * m.prices[i] - m.cost[i];
        this.txt(812, y + 18, sign(pl), 20, colourOf(pl));
      }
      const z = this.keep(this.add.zone(470, y - 2, 860, 88).setInteractive({ useHandCursor: true }));
      z.on('pointerup', () => this.show('detail', i));
      this.button(1030, y - 2, 104, 70, 'Buy', () => this.listTrade(i, 'buy'), 26, 0x8fd18a);
      this.button(1146, y - 2, 104, 70, 'Sell', () => this.listTrade(i, 'sell'), 26, own > 0 ? 0xffc93c : 0xb8a0d8);
    }
    this.button(130, 905, 200, 92, `Page ${this.page + 1}/${pages} ▶`, () => {
      audio.sfx('click');
      this.page = (this.page + 1) % pages;
      this.show('market');
    }, 24, 0xb8a0d8);
  }

  /** Buy or sell one share from the market list. */
  listTrade(i: number, kind: 'buy' | 'sell'): string {
    const r = kind === 'buy' ? session.marketBuy(i) : session.marketSell(i);
    const a = NUT_ASSETS[i];
    if (r === 'ok') audio.sfx(kind === 'buy' ? 'buy' : 'loose_gem');
    else {
      audio.sfx('wrong');
      const m = session.market!;
      if (r === 'poor') this.talk(`One ${a.ticker} share costs ${m.prices[i]} nuts. Jim needs ${m.prices[i] - session.purse} more.`, null);
      else if (r === 'max') this.talk(`That's all the ${a.ticker} the exchange will sell Jim!`, null);
      else this.talk(`Jim has no ${a.ticker} shares to sell.`, null);
    }
    this.show('market');
    return r;
  }

  // ---------- one listing's page

  private detail(m: MarketState, i: number) {
    const a = NUT_ASSETS[i];
    const st = assetStats(m, i);
    const title = this.label(500, 78, `${a.ticker}  ${a.name}`, 40, '#fff8ea', 0.5);
    if (title.width > 640) title.setScale(640 / title.width);
    // header row: arrows, logo, price and the day's move
    this.button(90, 168, 100, 64, '◀', () => this.step(-1), 30, 0xb8a0d8);
    this.button(1190, 168, 100, 64, '▶', () => this.step(1), 30, 0xb8a0d8);
    const [ik, ifr] = assetIcon(i);
    this.keep(this.add.image(190, 168, ik, ifr).setDisplaySize(76, 76));
    this.keep(this.add.image(258, 168, TEX2.purse).setDisplaySize(48, 48));
    const price = this.label(288, 166, String(st.price), 50, GOLD);
    const chX = 300 + price.width + 10;
    this.label(chX, 166, m.history[i].length < 2 ? 'new listing' : `${st.change > 0 ? '▲' : st.change < 0 ? '▼' : ''} ${pct(st.change, 1)} today`, 30, st.change > 0 ? '#a8f0b4' : st.change < 0 ? '#ffb4a8' : '#fff8ea');
    this.label(1130, 168, `${a.sector} · Day ${m.day}`, 26, '#cfc6ff', 1, 420);

    // full price history with earnings and news markers
    const h = m.history[i];
    const firstDay = m.day - (h.length - 1);
    const markers: { k: number; kind: 'earn' | 'up' | 'down' }[] = [];
    if (!isFund(i)) {
      for (const r of m.earnings[i] ?? []) markers.push({ k: h.length - 1 - (m.day - r.day), kind: 'earn' });
      for (const n of m.news) if (storyTargets(NEWS_STORIES[n.t]).includes(i)) markers.push({ k: h.length - 1 - (m.day - n.day), kind: n.pct >= 0 ? 'up' : 'down' });
    }
    this.panel(40, 212, 770, 330, `Full price history · ${h.length} trading day${h.length === 1 ? '' : 's'}`);
    this.chart(44, 252, 762, 288, h, { markers, firstDay, lastDay: m.day });
    if (!isFund(i)) {
      const lg = this.keep(this.add.graphics());
      lg.fillStyle(0xffc93c, 1).fillCircle(560, 238, 7);
      lg.lineStyle(2, 0x1d1a3a, 1).strokeCircle(560, 238, 7);
      this.txt(574, 238, 'earnings', 20, SUB);
      lg.fillStyle(0x2f8f57, 1).fillTriangle(680, 231, 673, 243, 687, 243);
      lg.fillStyle(0xd8352a, 1).fillTriangle(700, 245, 693, 233, 707, 233);
      this.txt(714, 238, 'news', 20, SUB);
    }

    // key stats
    this.panel(830, 212, 410, 330, 'Key stats');
    const rows: [string, string, string?][] = a.stock
      ? [
          ['Market cap', `${millions(st.cap)} nuts`],
          ['P/E ratio', st.pe === null ? '—' : String(st.pe)],
          ['EPS (TTM)', st.ttmEps === null ? '—' : st.ttmEps.toFixed(2)],
          ['Dividend yield', `${st.div.toFixed(1)}%`],
          ['Beta', st.beta.toFixed(2)],
          ['Volume', `${st.volume}K`],
          ['All-time high', String(st.high)],
          ['All-time low', String(st.low)],
          ['10-day change', pct(st.change10, 1), colourOf(st.change10)],
        ]
      : [
          ['Fund type', `${a.kind} fund`],
          ['Assets', `${millions(st.cap)} nuts`],
          ['Expense ratio', `${st.fee.toFixed(2)}%`],
          ['Dividend yield', `${st.div.toFixed(1)}%`],
          ['Beta', st.beta.toFixed(2)],
          ['Volume', `${st.volume}K`],
          ['All-time high', String(st.high)],
          ['All-time low', String(st.low)],
          ['10-day change', pct(st.change10, 1), colourOf(st.change10)],
        ];
    rows.forEach(([k, v, c], r) => {
      const yy = 266 + r * 30.5;
      this.txt(852, yy, k, 23, SUB);
      this.txt(1218, yy, v, 24, c ?? INK, 1);
    });

    // earnings reports (stocks) or holdings (funds)
    this.panel(40, 560, 600, 290, a.stock ? 'Earnings reports' : 'What the fund owns');
    if (a.stock) {
      const reps = (m.earnings[i] ?? []).slice(-5).reverse();
      const next = EARNINGS_EVERY - ((m.day + i) % EARNINGS_EVERY || EARNINGS_EVERY);
      this.txt(618, 586, next === 0 ? 'Reports today' : `Next report in ${next === 0 ? EARNINGS_EVERY : next} day${next === 1 ? '' : 's'}`, 20, SUB, 1);
      if (reps.length === 0) this.wrap(64, 620, `No earnings yet. ${a.ticker} reports every ${EARNINGS_EVERY} trading days, and a beat or a miss moves the price.`, 24, 550, SUB);
      else {
        const cols = [64, 184, 268, 352, 440, 534];
        ['Quarter', 'Day', 'EPS', 'Est.', 'Result', 'Revenue'].forEach((s, k) => this.txt(cols[k], 622, s, 20, SUB));
        reps.forEach((r, row) => {
          const yy = 658 + row * 36;
          const beat = r.eps >= r.est * 1.03;
          const miss = r.eps <= r.est * 0.97;
          this.txt(cols[0], yy, quarterLabel(i, r.day), 22);
          this.txt(cols[1], yy, String(r.day), 22);
          this.txt(cols[2], yy, r.eps.toFixed(2), 22);
          this.txt(cols[3], yy, r.est.toFixed(2), 22, SUB);
          this.txt(cols[4], yy, beat ? 'Beat' : miss ? 'Miss' : 'In line', 22, beat ? UP : miss ? DOWN : FLAT);
          this.txt(cols[5], yy, millions(r.rev), 22);
        });
      }
    } else {
      const f = a.fund!;
      this.wrap(64, 600, `Managed by ${f.manager}.`, 22, 550, SUB);
      fundHoldings(f).slice(0, 7).forEach(([k, w], row) => {
        const yy = 652 + row * 28;
        const ch = changeOver(m, k, 10);
        this.txt(64, yy, NUT_STOCKS[k].ticker, 22);
        this.txt(160, yy, NUT_STOCKS[k].name, 20, SUB, 0, 250);
        this.txt(470, yy, `${Math.round(w * 100)}%`, 22, INK, 1);
        this.txt(600, yy, pct(ch), 22, colourOf(ch), 1);
      });
      if (f.holdings.length > 7) this.txt(64, 652 + 7 * 28, `…and ${f.holdings.length - 7} more`, 20, SUB);
    }

    // Barnaby Baldwin's report
    const view = analystView(m, i);
    this.panel(660, 560, 580, 290);
    this.keep(this.add.image(752, 846, JIM_EXCHANGE_CAST, 0).setOrigin(0.5, 1).setScale(0.98));
    const ratingCol = view.rating.includes('Buy') ? 0x2f8f57 : view.rating.includes('Sell') ? 0xd8352a : 0x6d6690;
    const badge = this.keep(this.add.graphics());
    badge.fillStyle(ratingCol, 1).fillRoundedRect(860, 574, 200, 48, 16);
    badge.lineStyle(3, 0x1d1a3a, 1).strokeRoundedRect(860, 574, 200, 48, 16);
    this.label(960, 597, view.rating.toUpperCase(), 26, '#fff8ea', 0.5, 184);
    this.txt(1074, 588, 'Target', 18, SUB);
    this.txt(1074, 610, `${view.target} nuts`, 24, colourOf(view.target - st.price));
    this.txt(668, 586, ANALYST, 18, SUB, 0, 180);
    const words = this.wrap(860, 634, view.lines.join(' '), 21, 362);
    if (words.height > 206) words.setScale(206 / words.height);
    const hit = this.keep(this.add.zone(752, 700, 180, 290).setInteractive({ useHandCursor: true }));
    hit.on('pointerup', () => this.talk(`${view.rating}, ${view.target} nut target. ${view.lines[view.lines.length - 1]}`, null));

    // trade bar
    const own = m.shares[i];
    const pl = own * st.price - m.cost[i];
    this.button(90, 905, 120, 92, 'Buy', () => this.trade(i, 'buy'), 30, 0x8fd18a);
    this.button(222, 905, 120, 92, 'Sell', () => this.trade(i, 'sell'), 30, own > 0 ? 0xffc93c : 0xb8a0d8);
    this.label(300, 886, `Own ${own}`, 30);
    if (own > 0) this.label(300, 924, `avg ${Math.round(m.cost[i] / own)} · ${sign(pl)}`, 22, pl > 0 ? '#a8f0b4' : pl < 0 ? '#ffb4a8' : '#fff8ea', 0, 200);
  }

  /** Buy or sell one share from the detail page. */
  trade(i: number, kind: 'buy' | 'sell'): string {
    const r = kind === 'buy' ? session.marketBuy(i) : session.marketSell(i);
    const a = NUT_ASSETS[i];
    if (r === 'ok') audio.sfx(kind === 'buy' ? 'buy' : 'loose_gem');
    else {
      audio.sfx('wrong');
      const m = session.market!;
      if (r === 'poor') this.talk(`One ${a.ticker} share costs ${m.prices[i]} nuts. Jim needs ${m.prices[i] - session.purse} more.`, null);
      else if (r === 'max') this.talk(`That's all the ${a.ticker} the exchange will sell Jim!`, null);
      else this.talk(`Jim has no ${a.ticker} shares to sell.`, null);
    }
    this.show('detail', i);
    return r;
  }

  // ---------- portfolio

  private portfolio(m: MarketState) {
    const b = portfolioBreakdown(m, session.purse);
    this.label(500, 78, "Jim's Portfolio", 46, '#fff8ea', 0.5);
    // headline numbers
    const totalPl = b.unrealized + b.realized + b.interest;
    const cards: [string, string, string?][] = [
      ['Net worth', `${b.netWorth}`],
      ['Nut purse', `${b.purse}`],
      ['Stocks', `${b.stocks}`],
      ['Funds', `${b.funds}`],
      ['Bonds', `${b.bonds}`],
      ['Total gain', sign(totalPl), colourOf(totalPl)],
    ];
    cards.forEach(([k, v, c], n) => {
      const x = 40 + n * 203;
      this.panel(x, 140, 190, 104);
      this.txt(x + 95, 170, k, 22, SUB, 0.5);
      this.txt(x + 95, 212, v, n === 0 ? 40 : 34, c ?? (n === 0 ? '#b8860b' : INK), 0.5, 170);
    });

    // allocation bar by sector
    this.panel(40, 262, 1200, 130, 'Where the nuts are');
    const bar = this.keep(this.add.graphics());
    const bx = 64;
    const bw = 1152;
    const total = b.purse + b.invested;
    const parts: [string, number][] = [...b.sectors, ['Cash', b.purse]];
    let x = bx;
    parts.forEach(([s, v]) => {
      if (v <= 0 || total <= 0) return;
      const w = (v / total) * bw;
      bar.fillStyle(s === 'Cash' ? 0xb8a0d8 : SECTOR_COLOURS[s] ?? 0x999999, 1).fillRect(x, 304, w, 34);
      x += w;
    });
    bar.lineStyle(3, 0x1d1a3a, 1).strokeRect(bx, 304, bw, 34);
    let lx = 64;
    parts.forEach(([s, v]) => {
      if (v <= 0) return;
      bar.fillStyle(s === 'Cash' ? 0xb8a0d8 : SECTOR_COLOURS[s] ?? 0x999999, 1).fillRect(lx, 356, 18, 18);
      const t = this.txt(lx + 26, 365, `${s} ${Math.round((v / Math.max(1, total)) * 100)}%`, 20, INK);
      lx += 26 + t.width * t.scaleX + 26;
    });

    // holdings table
    this.panel(40, 410, 720, 440, 'Holdings');
    if (b.holdings.length === 0) this.wrap(64, 450, 'No shares yet. Tap Market, pick a stock or a fund, and buy low (one hopes).', 26, 660, SUB);
    else {
      const cols = [64, 176, 268, 380, 486, 600, 736];
      ['Ticker', 'Shares', 'Avg cost', 'Value', 'Gain', 'Gain%', 'Weight'].forEach((s, k) => this.txt(cols[k], 472, s, 20, SUB, k === 6 ? 1 : 0));
      b.holdings.slice(0, 10).forEach((hd, r) => {
        const yy = 506 + r * 33;
        this.txt(cols[0], yy, NUT_ASSETS[hd.i].ticker, 24);
        this.txt(cols[1], yy, String(hd.shares), 24);
        this.txt(cols[2], yy, String(Math.round(hd.cost / hd.shares)), 24, SUB);
        this.txt(cols[3], yy, String(hd.value), 24);
        this.txt(cols[4], yy, sign(hd.pl), 24, colourOf(hd.pl));
        this.txt(cols[5], yy, pct(hd.cost > 0 ? hd.pl / hd.cost : 0), 22, colourOf(hd.pl));
        this.txt(cols[6], yy, `${Math.round(hd.weight * 100)}%`, 24, INK, 1);
        const z = this.keep(this.add.zone(400, yy, 700, 32).setInteractive({ useHandCursor: true }));
        z.on('pointerup', () => this.show('detail', hd.i));
      });
      if (b.holdings.length > 10) this.txt(64, 506 + 10 * 33, `…and ${b.holdings.length - 10} more`, 20, SUB);
    }

    // Jim's investments over time, and how they compare with the index fund
    this.panel(780, 410, 460, 440, "Jim's investments");
    const w = m.worth.length > 1 ? m.worth : [m.worth[0] ?? 0, m.worth[0] ?? 0];
    this.chart(784, 450, 452, 222, w, { firstDay: m.day - (m.worth.length - 1), lastDay: m.day });
    const lines: [string, string, string][] = [
      ['On paper', sign(b.unrealized), colourOf(b.unrealized)],
      ['Locked in (sold)', sign(b.realized), colourOf(b.realized)],
      ['Bond interest', sign(b.interest), colourOf(b.interest)],
      [`${NUT_ASSETS[INDEX_FUND].ticker} index`, pct(b.indexChange, 1), colourOf(b.indexChange)],
    ];
    lines.forEach(([k, v, c], r) => {
      this.txt(804, 700 + r * 34, k, 22, SUB);
      this.txt(1216, 700 + r * 34, v, 24, c, 1);
    });
  }

  // ---------- Federal Nut Reserve and the bond desk

  private fedPage(m: MarketState) {
    this.label(500, 78, 'Federal Nut Reserve', 46, '#fff8ea', 0.5);
    this.panel(40, 140, 620, 420);
    this.keep(this.add.image(150, 552, JIM_EXCHANGE_CAST, 2).setOrigin(0.5, 1).setScale(0.95));
    this.txt(270, 176, 'The Nut Rate', 26, SUB);
    this.txt(270, 230, `${m.rate.toFixed(2)}%`, 64, '#b8860b');
    this.txt(270, 290, 'Market outlook', 22, SUB);
    const ol = outlookLabel(m.outlook);
    this.txt(640, 290, ol, 26, m.outlook > 0.15 ? UP : m.outlook < -0.15 ? DOWN : FLAT, 1);
    // outlook meter, bearish to bullish
    const g = this.keep(this.add.graphics());
    const mx = 270;
    const mw = 370;
    for (let k = 0; k < mw; k += 4) {
      const t = k / mw;
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(0xd8352a), Phaser.Display.Color.ValueToColor(0x2f8f57), 100, t * 100);
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1).fillRect(mx + k, 316, 4, 18);
    }
    g.lineStyle(3, 0x1d1a3a, 1).strokeRect(mx, 316, mw, 18);
    const nx = mx + ((m.outlook + 1) / 2) * mw;
    g.fillStyle(0x1d1a3a, 1).fillTriangle(nx, 314, nx - 9, 300, nx + 9, 300);
    const last = m.fed[m.fed.length - 1];
    if (last) {
      this.wrap(270, 352, fedHeadline(last) + '.', 22, 370);
      this.wrap(270, 420, `"${fedQuote(last)}" ${FED_CHAIR}`, 20, 370, SUB);
    } else this.wrap(270, 352, `${FED_CHAIR} reports at the end of every level: when Jim levels up in Jim Lab, and when he lights a camp. She sets the Nut Rate and the market's mood.`, 21, 370, SUB);

    // recent reports
    this.panel(680, 140, 560, 420, 'Recent reports');
    if (m.fed.length === 0) this.wrap(704, 190, 'No reports yet. Finish a level to hear from the Fed.', 24, 510, SUB);
    [...m.fed].reverse().slice(0, 7).forEach((r, k) => {
      const yy = 214 + k * 48;
      const act = fedAction(r);
      const d = r.rate - r.prev;
      this.txt(704, yy, `Day ${r.day}`, 22, SUB);
      this.txt(810, yy, act === 'hike' ? '▲ Hike' : act === 'cut' ? '▼ Cut' : '● Hold', 24, act === 'hike' ? DOWN : act === 'cut' ? UP : FLAT);
      this.txt(1080, yy, `${r.rate.toFixed(2)}%${d ? ` (${d > 0 ? '+' : ''}${d.toFixed(2)})` : ''}`, 22, INK, 1);
      this.txt(1216, yy, outlookLabel(r.outlook), 22, r.outlook > 0.15 ? UP : r.outlook < -0.15 ? DOWN : FLAT, 1);
    });

    // bond desk
    this.panel(40, 578, 760, 272, `Bond desk · ${BOND_FACE} nuts a bond, paid back with the yield`);
    BOND_TYPES.forEach((t, k) => {
      const x = 60 + k * 248;
      const card = this.keep(this.add.graphics());
      card.fillStyle(0xf1e9d6, 1).fillRoundedRect(x, 620, 232, 214, 16);
      card.lineStyle(3, 0x1d1a3a, 1).strokeRoundedRect(x, 620, 232, 214, 16);
      const y = bondYield(m, k);
      this.txt(x + 116, 646, t.name, 28, INK, 0.5);
      this.txt(x + 116, 684, `${t.term} trading days`, 20, SUB, 0.5);
      this.txt(x + 116, 720, `${y.toFixed(2)}% yield`, 28, UP, 0.5);
      this.txt(x + 116, 754, `pays ${bondPayout({ type: k, yld: y, bought: 0, matures: 0 })} nuts`, 20, SUB, 0.5);
      this.button(x + 116, 800, 180, 54, `Buy ${BOND_FACE}`, () => this.buyBond(k), 24, 0x8fd18a);
    });
    this.panel(820, 578, 420, 272, `Jim's bonds (${m.bonds.length}/${MAX_BONDS})`);
    if (m.bonds.length === 0) this.wrap(844, 620, 'No bonds yet. Safe and steady, like a tin of herring.', 22, 370, SUB);
    m.bonds.slice(0, 5).forEach((bd, k) => {
      const yy = 650 + k * 40;
      const left = bd.matures - m.day;
      this.txt(844, yy, `${BOND_TYPES[bd.type].name.split(' ')[1]} ${bd.yld.toFixed(1)}%`, 21, INK, 0, 110);
      this.txt(1030, yy, `${left}d → ${bondPayout(bd)}`, 21, SUB, 0.5, 130);
      this.button(1170, yy, 112, 36, 'Cash out', () => this.cashOut(k), 18, 0xffc93c);
    });
    if (m.bonds.length > 5) this.txt(844, 650 + 5 * 40, `…and ${m.bonds.length - 5} more`, 20, SUB);
  }

  buyBond(type: number): string {
    const r = session.bondBuy(type);
    if (r === 'ok') {
      audio.sfx('buy');
      if (marketVoice.take()) this.narrate('j_bonds');
    } else {
      audio.sfx('wrong');
      this.talk(r === 'poor' ? `A bond costs ${BOND_FACE} nuts. Jim needs ${BOND_FACE - session.purse} more.` : r === 'max' ? `Jim already holds ${MAX_BONDS} bonds.` : 'Hmm, that did not work.', null);
    }
    this.show('fed');
    return r;
  }

  cashOut(k: number): string {
    const r = session.bondCashOut(k);
    if (r === 'ok') {
      audio.sfx('loose_gem');
      this.talk(`Cashed out early: ${BOND_FACE} nuts back, no interest.`, null);
    }
    this.show('fed');
    return r;
  }

  // ---------- breaking news and the earnings wire

  private newsPage(m: MarketState) {
    this.label(500, 78, 'Nut-Market News', 46, '#fff8ea', 0.5);
    this.panel(40, 140, 780, 710, 'Breaking news');
    const news = [...m.news].reverse().slice(0, 7);
    if (news.length === 0) this.wrap(64, 190, 'Quiet on Nut Street so far. Breaking news can strike on any trading day, good or bad.', 26, 720, SUB);
    news.forEach((n, k) => {
      const yy = 180 + k * 95;
      const good = n.pct >= 0;
      const g = this.keep(this.add.graphics());
      g.fillStyle(good ? 0x2f8f57 : 0xd8352a, 1).fillRoundedRect(60, yy, 10, 80, 4);
      this.txt(84, yy + 14, `Day ${n.day}`, 20, SUB);
      const tg = storyTargets(NEWS_STORIES[n.t]);
      const tickers = tg.length === NUT_STOCKS.length ? 'whole market' : tg.length > 4 ? `${tg.length} stocks` : tg.map((i) => NUT_STOCKS[i].ticker).join(', ');
      this.txt(796, yy + 14, `${tickers} ${good ? '▲' : '▼'} ${Math.abs(n.pct)}%`, 20, good ? UP : DOWN, 1, 420);
      const t = this.wrap(84, yy + 30, newsHeadline(n), 22, 700);
      if (t.height > 54) t.setScale(54 / t.height);
    });
    this.panel(840, 140, 400, 710, 'Earnings wire');
    const wire = NUT_STOCKS.flatMap((s, i) => (m.earnings[i] ?? []).map((r) => ({ i, r }))).sort((a, b) => b.r.day - a.r.day || a.i - b.i).slice(0, 12);
    if (wire.length === 0) this.wrap(864, 190, `Every stock reports every ${EARNINGS_EVERY} trading days. Watch this space.`, 24, 350, SUB);
    wire.forEach(({ i, r }, k) => {
      const yy = 196 + k * 52;
      const beat = r.eps >= r.est * 1.03;
      const miss = r.eps <= r.est * 0.97;
      this.txt(864, yy, `Day ${r.day}`, 18, SUB);
      this.txt(950, yy, NUT_STOCKS[i].ticker, 22);
      this.txt(1050, yy, `${r.eps.toFixed(2)} v ${r.est.toFixed(2)}`, 18, SUB);
      this.txt(1222, yy, beat ? 'Beat' : miss ? 'Miss' : 'In line', 22, beat ? UP : miss ? DOWN : FLAT, 1);
      const z = this.keep(this.add.zone(1040, yy, 380, 46).setInteractive({ useHandCursor: true }));
      z.on('pointerup', () => this.show('detail', i));
    });
  }

  // ---------- talking and leaving

  private narrate(id: keyof typeof JIM_LINES & string) {
    this.talk(JIM_LINES[id], id);
  }

  private talk(text: string, voice: string | null) {
    this.bubble?.destroy();
    this.bubbleTimer?.remove();
    if (voice) audio.voice(voice);
    text = lineText(voice, text);
    const b = makeBubble(this, 640, 480, text, 880, 32).setDepth(60);
    this.bubble = b;
    b.setScale(0.6);
    this.tweens.add({ targets: b, scale: 1, duration: 200, ease: 'Back.easeOut' });
    b.setInteractive(new Phaser.Geom.Rectangle(-440, -100, 880, 200), Phaser.Geom.Rectangle.Contains).on('pointerup', () => {
      if (this.bubble === b) {
        this.bubble = null;
        b.destroy();
      }
    });
    this.bubbleTimer = this.time.delayedCall(Math.max(3000, 1200 + text.length * 50), () => {
      if (this.bubble === b) {
        this.bubble = null;
        b.destroy();
      }
    });
  }

  close() {
    if (this.closing) return;
    this.closing = true;
    audio.stopVoice();
    audio.sfx('click');
    const cb = this.onClose;
    this.scene.stop();
    cb?.();
  }

  // ---------- debug

  debugState() {
    return { view: this.viewName, asset: this.asset, ticker: NUT_ASSETS[this.asset].ticker };
  }
}

