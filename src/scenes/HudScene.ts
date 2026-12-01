// HUD overlay for the World.
// Top "pack bar": home, gem purse, cocoa flasks, owned tools, bell button, mute.
// Bottom wood bar: move buttons, 6 lantern slots with the "4 lights the camp" marker, frost gems, hint, jump.
import Phaser from 'phaser';
import { TEX, TEX2, ToolId, toolKey } from '../art/keys';
import { GEMS_PER_ZONE, GAME_H, GAME_W, HUD_H, LANTERNS_TO_LIGHT, PRESENTS_PER_ZONE } from '../types';
import { session } from '../core/session';
import { audio } from '../core/audio';
import { controls } from '../core/controls';
import type { HeroId } from '../art/keys';
import { heroPortrait } from '../core/heroArt';
import { addPanel, addText, makeIconButton, makeMuteButton, starBurst, textStyle } from '../core/ui';
import { FED_CHAIR, MarketEvent, NUT_STOCKS, fedAction, fedHeadline, fedQuote, newsHeadline, outlookLabel, storyTargets, NEWS_STORIES, tickerItems, tickerLabel } from '../core/nutMarket';
import { JIM_EXCHANGE_CAST, JIM_STOCK_ICONS } from '../art/jim';

export const HUD_TOP = GAME_H - HUD_H; // 840
/** World taps above this line belong to the pack bar. */
export const PACK_BOTTOM = 140;
/** Jim mode: the round Nut-Market button under the home button (World taps there belong to the HUD). */
export const MARKET_BTN = { x: 80, y: 214, r: 58 };
const BAR_Y = GAME_H - HUD_H / 2;
const PACK_Y = 80;
const SLOT_X0 = 322;
const SLOT_DX = 50;
/** Tools shown as pack icons (the Chime Bell is the bell button itself). */
const PACK_TOOLS: ToolId[] = ['springHooves', 'glowLantern', 'iceChisel', 'swiftScarf', 'gemMagnet', 'silverBell', 'trailMap', 'gripHooves', 'cloudBoots', 'featherCape'];

export class HudScene extends Phaser.Scene {
  private zone = 0;
  private area = 0;
  private lanternText!: Phaser.GameObjects.Text;
  private gemText!: Phaser.GameObjects.Text;
  private purseText!: Phaser.GameObjects.Text;
  private cocoaText!: Phaser.GameObjects.Text;
  private gemIcon!: Phaser.GameObjects.Image;
  private purseIcon!: Phaser.GameObjects.Image;
  private cocoaIcon!: Phaser.GameObjects.Image;
  private slots: Phaser.GameObjects.Image[] = [];
  private star!: Phaser.GameObjects.Image;
  private toolIcons: Phaser.GameObjects.Image[] = [];
  private toolSig = '';
  private bell: ReturnType<typeof makeIconButton> | null = null;
  private bubble: Phaser.GameObjects.Container | null = null;
  private bubbleTimer: Phaser.Time.TimerEvent | null = null;
  private anchor = { x: 640, y: 400 };
  /** Jim mode: the live Nut-Market ticker tape currently on screen (and whether one waits for a resume). */
  private tickerObjs: Phaser.GameObjects.GameObject[] = [];
  private tickerPending = false;
  /** Breaking news and a Fed report that arrived while the HUD was paused, shown on resume. */
  private pendingEvent: MarketEvent | null = null;
  private newsObjs: Phaser.GameObjects.GameObject[] = [];
  private fedObj: Phaser.GameObjects.Container | null = null;
  /** Set by the World: called when the hint button is tapped. */
  onHint: (() => void) | null = null;
  /** Set by the World: opens a Nut Exchange page (Jim mode's always-on Nut-Market button and news banner). */
  onMarket: ((view: 'market' | 'detail' | 'news', asset?: number) => void) | null = null;
  private marketBtn: ReturnType<typeof makeIconButton> | null = null;
  /** Set by the World: called when the bell button is tapped. */
  onBell: (() => void) | null = null;

  constructor() {
    super('Hud');
  }

  init(data: { zone: number; area?: number }) {
    this.zone = data.zone ?? 0;
    this.area = data.area ?? 0;
    this.bubble = null;
    this.bubbleTimer = null;
    this.slots = [];
    this.toolIcons = [];
    this.toolSig = '';
    this.bell = null;
    this.tickerObjs = [];
    this.tickerPending = false;
  }

  create() {
    controls.reset();
    // ---- bottom bar ----
    addPanel(this, GAME_W / 2, BAR_Y + 4, GAME_W + 40, HUD_H + 12);
    this.holdButton(90, BAR_Y, TEX.iconLeft, 'left');
    this.holdButton(225, BAR_Y, TEX.iconRight, 'right');
    this.holdButton(GAME_W - 95, BAR_Y, TEX.iconJump, 'jump');
    for (let i = 0; i < PRESENTS_PER_ZONE; i++) {
      const x = SLOT_X0 + i * SLOT_DX + (i >= LANTERNS_TO_LIGHT ? 16 : 0);
      this.slots.push(this.add.image(x, BAR_Y, TEX.lantern, 0).setDisplaySize(44, 59));
    }
    // marker after the 4th slot: 4 lanterns light the camp
    const mx = SLOT_X0 + (LANTERNS_TO_LIGHT - 0.5) * SLOT_DX + 8;
    const mk = this.add.graphics();
    mk.fillStyle(0x1d1a3a, 1).fillRoundedRect(mx - 5, BAR_Y - 44, 10, 88, 5);
    mk.fillStyle(0xffc93c, 1).fillRoundedRect(mx - 3, BAR_Y - 42, 6, 84, 3);
    this.lanternText = this.add.text(SLOT_X0 + (PRESENTS_PER_ZONE - 1) * SLOT_DX + 54, BAR_Y, '', textStyle(40)).setOrigin(0, 0.5);
    this.gemIcon = this.add.image(762, BAR_Y, TEX.iconGem).setDisplaySize(68, 68);
    this.gemText = this.add.text(800, BAR_Y, '', textStyle(40)).setOrigin(0, 0.5);
    this.star = this.add.image(940, BAR_Y, TEX2.starGold).setDisplaySize(80, 80).setVisible(false);
    makeIconButton(this, 1052, BAR_Y, TEX.iconHint, () => this.onHint?.(), 104);

    // ---- top pack bar ----
    const g = this.add.graphics();
    g.fillStyle(0x1d1a3a, 0.5).fillRoundedRect(146, 30, 860, 100, 30);
    makeIconButton(this, 80, 80, TEX.iconBack, () => this.goHome(), 104);
    // Jim mode: the Nut-Market is always one tap away, so Jim can trade the moment news breaks
    this.marketBtn = null;
    if (session.jimMode) {
      this.marketBtn = makeIconButton(this, MARKET_BTN.x, MARKET_BTN.y, JIM_STOCK_ICONS, () => this.onMarket?.('market'), 100, 16);
      const lb = this.add.text(0, 50, 'Market', textStyle(20, { color: '#ffc93c' })).setOrigin(0.5);
      this.marketBtn.root.add(lb);
    }
    this.purseIcon = this.add.image(200, PACK_Y, TEX2.purse).setDisplaySize(78, 78);
    this.purseText = this.add.text(244, PACK_Y, '', textStyle(48, { color: '#fff1a8' })).setOrigin(0, 0.5);
    this.cocoaIcon = this.add.image(410, PACK_Y, toolKey('cocoa')).setDisplaySize(66, 66);
    this.cocoaText = this.add.text(446, PACK_Y, '', textStyle(40)).setOrigin(0, 0.5);
    makeMuteButton(this);

    this.refresh(false);
    const unsub = session.onChange(() => this.refresh(true));
    // Jim mode: a live ticker pops up on every Nut-Market move (held back while the HUD is paused)
    const unsubMarket = session.onMarketTick((_m, ev) => {
      if (this.sys.isActive()) {
        this.showTicker();
        this.showMarketEvent(ev);
      } else {
        this.tickerPending = true;
        const p = this.pendingEvent;
        this.pendingEvent = p ? { ...ev, news: [...p.news, ...ev.news], fed: ev.fed ?? p.fed } : ev;
      }
    });
    const onResume = () => {
      if (!this.tickerPending) return;
      this.tickerPending = false;
      const ev = this.pendingEvent;
      this.pendingEvent = null;
      this.time.delayedCall(400, () => {
        this.showTicker();
        if (ev) this.showMarketEvent(ev);
      });
    };
    this.events.on(Phaser.Scenes.Events.RESUME, onResume);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsub();
      unsubMarket();
      this.events.off(Phaser.Scenes.Events.RESUME, onResume);
      controls.reset();
    });
  }

  /** All counters (pulse = little bounce when a number changed). */
  refresh(pulse = true) {
    if (!this.lanternText) return;
    const p = session.profile;
    const zp = p?.zones[this.zone];
    const lan = zp ? zp.presents.filter(Boolean).length : 0;
    const gems = zp ? zp.gems.filter(Boolean).length : 0;
    const lt = `${lan}/${PRESENTS_PER_ZONE}`;
    const gt = `${gems}/${GEMS_PER_ZONE}`;
    const pt = String(p?.purse ?? 0);
    const ct = `${p?.cocoa ?? 0}`;
    if (pulse && gt !== this.gemText.text) this.pop(this.gemIcon);
    if (pulse && pt !== this.purseText.text) this.pop(this.purseIcon);
    if (pulse && ct !== this.cocoaText.text) this.pop(this.cocoaIcon);
    this.slots.forEach((s, i) => {
      const lit = i < lan;
      if ((String(s.frame.name) === '1') !== lit) {
        s.setFrame(lit ? 1 : 0).setDisplaySize(44, 59);
        if (pulse && lit) this.pop(s);
      }
    });
    this.lanternText.setText(lt);
    this.gemText.setText(gt);
    this.purseText.setText(pt);
    this.cocoaText.setText(ct);
    this.cocoaIcon.setAlpha(p && p.cocoa > 0 ? 1 : 0.45);
    this.cocoaText.setAlpha(p && p.cocoa > 0 ? 1 : 0.6);
    this.star.setVisible(lan >= PRESENTS_PER_ZONE);
    this.syncTools();
  }

  /** Rebuilds the tool icons and the bell button when the owned tools change. */
  private syncTools() {
    const owned = PACK_TOOLS.filter((t) => session.has(t));
    const sig = owned.join(',') + (session.has(session.flurryTool) ? '+bell' : '');
    if (sig === this.toolSig) return;
    this.toolSig = sig;
    this.toolIcons.forEach((i) => i.destroy());
    // up to 10 tools: squeeze the spacing (and size) so they stay inside the pack bar (530..990)
    const step = owned.length > 7 ? Math.floor(460 / (owned.length - 1)) : 68;
    const size = Math.min(62, step - 4);
    this.toolIcons = owned.map((t, i) => this.add.image(530 + i * step, PACK_Y, toolKey(t)).setDisplaySize(size, size));
    if (session.has(session.flurryTool) && !this.bell) {
      this.bell = makeIconButton(this, 1068, PACK_Y, toolKey(session.flurryTool), () => this.onBell?.(), 112);
      this.bell.root.setScale(0.3);
      this.tweens.add({ targets: this.bell.root, scale: 1, duration: 300, ease: 'Back.easeOut' });
    }
  }

  private pop(o: Phaser.GameObjects.Image) {
    this.tweens.killTweensOf(o);
    if (o.getData('baseScale') === undefined) o.setData('baseScale', [o.scaleX, o.scaleY]);
    const [s, sy] = o.getData('baseScale') as [number, number];
    o.setScale(s, sy);
    this.tweens.add({ targets: o, scaleX: s * 1.35, scaleY: sy * 1.35, duration: 140, yoyo: true, onComplete: () => o.setScale(s, sy) });
  }

  /** Screen position of a counter (for fly-in animations). */
  target(kind: 'gem' | 'lantern' | 'purse') {
    if (kind === 'purse') return { x: this.purseIcon.x, y: this.purseIcon.y };
    if (kind === 'gem') return { x: this.gemIcon.x, y: this.gemIcon.y };
    const n = session.profile?.zones[this.zone].presents.filter(Boolean).length ?? 1;
    const s = this.slots[Math.max(0, Math.min(this.slots.length - 1, n - 1))];
    return { x: s.x, y: s.y };
  }

  /** Flies an icon from a screen position into its counter, then refreshes. */
  flyIn(kind: 'gem' | 'lantern' | 'purse', sx: number, sy: number, texture: string, frame: number | undefined, size: number) {
    if (!this.purseIcon) return;
    const t = this.target(kind);
    const img = this.add.image(sx, sy, texture, frame).setDisplaySize(size, size * (kind === 'lantern' ? 4 / 3 : 1)).setDepth(50);
    const sc = img.scaleX;
    const scy = img.scaleY;
    this.tweens.add({
      targets: img,
      x: t.x,
      y: t.y,
      scaleX: sc * 0.6,
      scaleY: scy * 0.6,
      duration: kind === 'purse' ? 550 : 700,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        img.destroy();
        this.refresh(true);
      },
    });
  }

  /** Jim mode: a stock-ticker tape under the pack bar, scrolling every Nut-Market price once. */
  showTicker() {
    const m = session.market;
    if (!m) return;
    this.tickerObjs.forEach((o) => o.destroy());
    this.tickerObjs = [];
    const y = 176;
    const h = 56;
    const left = 146;
    const width = 860;
    const tapeX = 352;
    const bg = this.add.graphics().setDepth(45);
    bg.fillStyle(0x1d1a3a, 0.9).fillRoundedRect(left, y - h / 2, width, h, 18);
    bg.lineStyle(3, 0xffc93c, 0.9).strokeRoundedRect(left, y - h / 2, width, h, 18);
    const label = this.add.text(left + 18, y, 'NUT-MARKET', textStyle(26, { color: '#ffc93c' })).setOrigin(0, 0.5).setDepth(46);
    // the tape: one text per stock, green up, red down, cream flat; clipped to the bar
    const tape = this.add.container(left + width, y).setDepth(46);
    let x = 0;
    for (const it of tickerItems(m)) {
      const color = it.change > 0 ? '#a8f0b4' : it.change < 0 ? '#ffb4a8' : '#fff8ea';
      const t = this.add.text(x, 0, tickerLabel(it), textStyle(28, { color })).setOrigin(0, 0.5);
      tape.add(t);
      x += t.width + 44;
    }
    const maskG = this.make.graphics({}, false);
    maskG.fillStyle(0xffffff).fillRect(tapeX, y - h / 2, left + width - tapeX - 12, h);
    const mask = maskG.createGeometryMask();
    tape.setMask(mask);
    const all = [bg, label, tape];
    this.tickerObjs = [...all, maskG];
    all.forEach((o) => o.setAlpha(0));
    this.tweens.add({ targets: all, alpha: 1, duration: 250 });
    // scroll from the right edge until the last stock has passed the label
    const travel = left + width - tapeX + x;
    const duration = (travel / 190) * 1000;
    this.tweens.add({
      targets: tape,
      x: tapeX - x,
      duration,
      onComplete: () => {
        this.tweens.add({
          targets: all,
          alpha: 0,
          duration: 300,
          onComplete: () => {
            if (this.tickerObjs[0] !== bg) return;
            this.tickerObjs.forEach((o) => o.destroy());
            this.tickerObjs = [];
            mask.destroy();
          },
        });
      },
    });
    audio.sfx('tick');
  }

  /** Jim mode: a breaking-news banner and/or the Federal Nut Reserve's report card for one market move. */
  showMarketEvent(ev: MarketEvent) {
    const n = ev.news[ev.news.length - 1];
    if (n) this.showNews(n.t, n.pct);
    if (ev.fed) this.time.delayedCall(n ? 5200 : 300, () => this.showFed(ev.fed!));
  }

  /** A red BREAKING NEWS banner under the ticker tape for a few seconds. */
  showNews(t: number, pctMove: number) {
    this.newsObjs.forEach((o) => o.destroy());
    this.newsObjs = [];
    const story = NEWS_STORIES[t];
    if (!story) return;
    const y = 262;
    const good = pctMove >= 0;
    const g = this.add.graphics().setDepth(47);
    g.fillStyle(0x1d1a3a, 0.94).fillRoundedRect(146, y - 52, 860, 104, 18);
    g.fillStyle(0xd8352a, 1).fillRoundedRect(146, y - 52, 220, 104, { tl: 18, bl: 18, tr: 0, br: 0 });
    g.lineStyle(3, 0xffc93c, 0.9).strokeRoundedRect(146, y - 52, 860, 104, 18);
    const tag = this.add.text(256, y - 14, 'BREAKING\nNEWS', textStyle(28, { color: '#fff8ea', align: 'center' })).setOrigin(0.5).setDepth(48);
    const tg = storyTargets(story);
    const tickers = tg.length === NUT_STOCKS.length ? 'Whole market' : tg.length > 4 ? `${tg.length} stocks` : tg.map((i) => NUT_STOCKS[i].ticker).join(' ');
    const mv = this.add.text(256, y + 34, `${tickers} ${good ? '\u25b2' : '\u25bc'}${Math.abs(pctMove)}%`, textStyle(18, { color: good ? '#a8f0b4' : '#ffe0d8' })).setOrigin(0.5).setDepth(48);
    if (mv.width > 200) mv.setScale(200 / mv.width);
    const head = this.add
      .text(384, y, newsHeadline({ day: 0, t, pct: pctMove }), textStyle(26, { color: good ? '#d8ffe0' : '#ffe0d8', align: 'left', wordWrap: { width: 600, useAdvancedWrap: true } }))
      .setOrigin(0, 0.5)
      .setDepth(48);
    if (head.height > 96) head.setScale(96 / head.height);
    const hint = this.add.text(990, y + 36, 'Tap to trade \u25b6', textStyle(18, { color: '#ffc93c' })).setOrigin(1, 0.5).setDepth(48);
    const hit = this.add.zone(576, y, 860, 104).setInteractive({ useHandCursor: true }).setDepth(49);
    hit.on('pointerup', () => this.onMarket?.(tg.length === 1 ? 'detail' : 'news', tg[0]));
    const all = [g, tag, mv, head, hint];
    this.newsObjs = [...all, hit];
    if (this.marketBtn) this.tweens.add({ targets: this.marketBtn.root, scale: 1.18, duration: 260, yoyo: true, repeat: 5 });
    all.forEach((o) => o.setAlpha(0));
    this.tweens.add({ targets: all, alpha: 1, duration: 220 });
    this.tweens.add({ targets: tag, scale: 1.08, duration: 380, yoyo: true, repeat: 3 });
    audio.sfx('bell');
    this.time.delayedCall(5000, () => {
      if (this.newsObjs[0] !== g) return;
      hit.destroy();
      this.tweens.add({ targets: all, alpha: 0, duration: 300, onComplete: () => all.forEach((o) => o.destroy()) });
    });
  }

  /** The Federal Nut Reserve's report at the end of a level: the new Nut Rate, the chair's words, the outlook. */
  showFed(rep: import('../core/nutMarket').FedReport) {
    this.fedObj?.destroy();
    const c = this.add.container(GAME_W / 2, 486).setDepth(72);
    const w = 960;
    const h = 320;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 8, -h / 2 + 10, w, h, 30);
    g.fillStyle(0xfff8ea, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 30);
    g.lineStyle(8, 0xc89a2a, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 30);
    g.fillStyle(0x6b2f4a, 1).fillRoundedRect(-w / 2, -h / 2, w, 56, { tl: 30, tr: 30, bl: 0, br: 0 });
    const chair = this.add.image(-w / 2 + 120, h / 2 - 6, JIM_EXCHANGE_CAST, 2).setOrigin(0.5, 1).setScale(0.88);
    const title = this.add.text(70, -h / 2 + 28, 'FEDERAL NUT RESERVE REPORT', textStyle(30, { color: '#ffd76a' })).setOrigin(0.5);
    const act = fedAction(rep);
    const ink = { color: '#1d1a3a', stroke: '#fff8ea', strokeThickness: 2, align: 'left' as const };
    const head = this.add.text(-w / 2 + 250, -58, fedHeadline(rep), textStyle(30, { ...ink, color: act === 'hike' ? '#b0291f' : act === 'cut' ? '#23784a' : '#1d1a3a', wordWrap: { width: 680 } })).setOrigin(0, 0.5);
    if (head.width > 680) head.setScale(680 / head.width);
    const quote = this.add.text(-w / 2 + 250, 30, `"${fedQuote(rep)}"\n${FED_CHAIR}`, textStyle(24, { ...ink, color: '#4a4368', wordWrap: { width: 680, useAdvancedWrap: true } })).setOrigin(0, 0.5);
    const out = this.add.text(-w / 2 + 250, 116, `Market outlook: ${outlookLabel(rep.outlook)}`, textStyle(28, { ...ink, color: rep.outlook > 0.15 ? '#23784a' : rep.outlook < -0.15 ? '#b0291f' : '#4a4368' })).setOrigin(0, 0.5);
    c.add([g, chair, title, head, quote, out]);
    this.fedObj = c;
    c.setScale(0.5).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 300, ease: 'Back.easeOut' });
    audio.voice('j_fed');
    const hit = this.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true });
    c.add(hit);
    const close = () => {
      if (this.fedObj !== c) return;
      this.fedObj = null;
      this.tweens.add({ targets: c, alpha: 0, scale: 0.9, duration: 250, onComplete: () => c.destroy() });
    };
    hit.on('pointerup', close);
    this.time.delayedCall(8000, close);
  }

  /** Big celebratory toast (a hero was unlocked): panel, optional hero portrait, stars. */
  toast(text: string, hero?: HeroId) {
    const c = this.add.container(GAME_W / 2, 330).setDepth(70);
    const t = this.add.text(0, 0, text, textStyle(44, { color: '#1d1a3a', stroke: '#fff8ea', strokeThickness: 2, align: 'center', wordWrap: { width: 780 } })).setOrigin(0.5);
    const w = Math.max(900, t.width + 260);
    const h = Math.max(190, t.height + 80);
    const g = this.add.graphics();
    g.fillStyle(0x1d1a3a, 0.35).fillRoundedRect(-w / 2 + 6, -h / 2 + 10, w, h, 36);
    g.fillStyle(0xfff8ea, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 36);
    g.lineStyle(8, 0xffc93c, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 36);
    c.add([g, t]);
    t.x = 70;
    const portrait = hero ? heroPortrait(this, hero) : null;
    if (portrait) c.add(this.add.image(-w / 2 + 120, 0, portrait).setDisplaySize(150, 150));
    else c.add(this.add.image(-w / 2 + 120, 0, TEX.star).setTint(0xffc93c).setScale(3));
    c.setScale(0.4).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 320, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, y: 290, delay: 4200, duration: 500, onComplete: () => c.destroy() });
    audio.sfx('camp');
    for (let i = 0; i < 3; i++) this.time.delayedCall(i * 250, () => starBurst(this, GAME_W / 2 + (i - 1) * 260, 330, 0xffc93c, 71, 12));
  }

  /** Area name shown big for a moment on entering. */
  banner(text: string) {
    const t = addText(this, GAME_W / 2, 210, text, 56, { color: '#fff1a8' }).setDepth(30).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, y: 196, duration: 300 });
    this.tweens.add({ targets: t, alpha: 0, delay: 2400, duration: 500, onComplete: () => t.destroy() });
  }

  /** Juniper speech bubble near `anchor` (screen coords, updated by the World each frame). */
  say(text: string, voice?: string, ms = 3200) {
    ms = Math.max(ms, 1200 + text.length * 45);
    if (voice) audio.voice(voice);
    this.bubble?.destroy();
    this.bubbleTimer?.remove();
    const c = this.add.container(this.anchor.x, this.anchor.y).setDepth(40);
    // Jim mode is narrated (a wildlife documentary), so its bubbles read as italic captions
    const narrated = session.jimMode && !!voice;
    const t = this.add.text(0, 0, text, textStyle(38, { color: '#1d1a3a', stroke: '#fff8ea', strokeThickness: 2, fontStyle: narrated ? 'bold italic' : 'bold', wordWrap: { width: text.length > 70 ? 700 : 520 } })).setOrigin(0.5, 1);
    const w = t.width + 50;
    const h = t.height + 30;
    const g = this.add.graphics();
    g.fillStyle(0xfff8ea, 1).fillRoundedRect(-w / 2, -h - 22, w, h, 26);
    g.lineStyle(5, 0x1d1a3a, 1).strokeRoundedRect(-w / 2, -h - 22, w, h, 26);
    const tail = this.add.graphics();
    tail.fillStyle(0xfff8ea, 1).fillTriangle(-18, -25, 18, -25, 0, 2);
    tail.lineStyle(5, 0x1d1a3a, 1).lineBetween(-18, -22, 0, 2).lineBetween(18, -22, 0, 2);
    t.y = -37;
    const box = this.add.container(0, 0, [g, t]);
    c.add([box, tail]);
    c.setData('box', box).setData('halfW', w / 2).setData('h', h + 22);
    c.setScale(0.5);
    this.tweens.add({ targets: c, scale: 1, duration: 200, ease: 'Back.easeOut' });
    this.bubble = c;
    this.placeBubble();
    this.bubbleTimer = this.time.delayedCall(ms, () => {
      if (this.bubble === c) {
        this.bubble = null;
        this.tweens.add({ targets: c, alpha: 0, duration: 200, onComplete: () => c.destroy() });
      }
    });
  }

  /** Text of the bubble currently shown (debug). */
  bubbleText(): string | null {
    const box = this.bubble?.getData('box') as Phaser.GameObjects.Container | undefined;
    const t = box?.list.find((o) => o instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text | undefined;
    return t?.text ?? null;
  }

  /** Anchor = the point the bubble tail touches (above Juniper's head). The box shifts to stay on screen. */
  setAnchor(x: number, y: number) {
    this.anchor.x = Phaser.Math.Clamp(x, 40, GAME_W - 40);
    this.anchor.y = Math.max(220, y);
    if (this.bubble) this.placeBubble();
  }

  private placeBubble() {
    const c = this.bubble;
    if (!c) return;
    // keep the whole box on screen (below the pack bar) even when Juniper is high up on a ledge
    c.setPosition(this.anchor.x, Math.max(this.anchor.y, (c.getData('h') as number) + PACK_BOTTOM));
    const half = c.getData('halfW') as number;
    const boxX = Phaser.Math.Clamp(this.anchor.x, half + 20, GAME_W - half - 20);
    (c.getData('box') as Phaser.GameObjects.Container).x = boxX - this.anchor.x;
  }

  goHome() {
    this.scene.stop('World');
    this.scene.start('Map');
  }

  /** A hold-to-press button for movement; tracks pointer ids so several fingers can press at once. */
  private holdButton(x: number, y: number, icon: string, key: 'left' | 'right' | 'jump') {
    const size = 116;
    const face = this.add.image(x, y, TEX.buttonRound, 0).setDisplaySize(size, size);
    const ic = this.add.image(x, y - 3, icon).setDisplaySize(size * 0.62, size * 0.62);
    const ids = new Set<number>();
    const sync = () => {
      const on = ids.size > 0;
      controls[key] = on;
      face.setFrame(on ? 1 : 0).setDisplaySize(size, size);
      ic.y = on ? y + 2 : y - 3;
    };
    face.setInteractive();
    face.on('pointerdown', (p: Phaser.Input.Pointer) => {
      ids.add(p.id);
      if (key === 'jump') controls.jumpQueued = true;
      audio.unlock();
      sync();
    });
    face.on('pointerout', (p: Phaser.Input.Pointer) => {
      ids.delete(p.id);
      sync();
    });
    const up = (p: Phaser.Input.Pointer) => {
      ids.delete(p.id);
      sync();
    };
    face.on('pointerup', up);
    this.input.on('pointerup', up);
    this.input.on('gameout', () => {
      ids.clear();
      sync();
    });
  }
}
