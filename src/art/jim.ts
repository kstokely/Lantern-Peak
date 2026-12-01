// Hidden Jim mode art: Jim (glasses, short graying brown hair, olive fleece, blue lanyard) on Juniper's
// exact sheet layout, a parametric cartoon squirrel used for every other character and for the
// Flurries, and nut-themed collectibles (nuts for gems, an acorn for loose gems, a nut sack purse,
// acorn-print presents). Nothing here is used unless the Jim theme is on (see theme.ts).
import {
  JUNIPER_FRAME, TEX, TEX2, TEX4, ANIM, GEM_COLOURS, PRESENT_COLOURS, FLURRY_KINDS, HERO_IDS, HeroId, SCARF_COLOURS,
  gemKey, presentKey, flurryKey, friendKey, heroKey, heroPortraitKey, juniperKey, hatKey, HAT_COUNT, toolKey,
} from './keys';
import { INK, INK2, SNOW, WARM, BERRY, WOOD, PINE, ICE, ROCK, CREAM, PINK, VIOLET, mix, hex, rgba } from './palette';
import {
  Ctx, SheetSpec, makeSheet, single, inked, fillPath, strokePath, clipped, ellipse, circle, roundRect, poly,
  groundShadow, star4, bandGlow, softGlow, lerp, TAU, smoothClosed, inkedLine,
} from './draw';
import { JUNIPER_FRAMES } from './juniper';
import { buildStall, buildShopBg } from './places';
import { drawLantern } from './items';
import { HeroPose, Ft, heroPoses, frameXf, upperXf, headXf, rotAbout, arm, openMouth, accentTail, accentTones } from './heroes';

const W = JUNIPER_FRAME.w;
const H = JUNIPER_FRAME.h;
const GY = H - 5;

/** Texture key of Jim's 160x160 bust portrait (profile card, create screen). Built at boot, never swapped. */
export const JIM_PORTRAIT_KEY = 'jim-portrait';

/** Names of the ten squirrels that replace the Flurries in Jim mode (same index = same slot). */
export const JIM_FLURRY_NAMES = ['Nutmeg', 'Hazel', 'Chestnut', 'Pecan', 'Cashew', 'Acorn', 'Walnut', 'Peanut', 'Almond', 'Pistachio'];

function sparkle(ctx: Ctx, x: number, y: number, r: number, a = 1): void {
  ctx.save();
  ctx.globalAlpha = a;
  inked(ctx, (c) => star4(c, x, y, r, 0.3), CREAM, 1.5, INK2);
  ctx.restore();
}

// ================================================================ Jim

const JIM = {
  skin: '#efc2a0',
  skinD: '#d79c7c',
  blush: '#e9917f',
  hair: '#80705f',
  hairD: '#5c4d40',
  gray: '#c2bcb2',
  fleece: '#626036',
  fleeceD: '#48462a',
  fleeceL: '#7a7748',
  tee: '#1f2a4f',
  mesh: '#8b8a83',
  jeans: '#3f4c6e',
  jeansD: '#2e3853',
  shoe: '#5a3e2b',
  shoeD: '#3d2a1e',
  lanyard: '#2b7fe6',
  lanyardD: '#1a5cb0',
  frames: '#8a5634',
};

const JIM_PIVOT: [number, number] = [100, 156];
const JIM_NECK: [number, number] = [110, 104];
const JIM_HEAD: [number, number] = [112, 70];

function jimLeg(ctx: Ctx, hx: number, hy: number, f: Ft, rest: number, near: boolean): void {
  const fx = rest + f.dx;
  const fy = GY - 9 - f.lift;
  const col = near ? JIM.jeans : mix(JIM.jeans, JIM.jeansD, 0.6);
  const path = (c: Ctx) => {
    c.moveTo(hx, hy);
    c.lineTo(fx, fy - 4);
  };
  strokePath(ctx, path, INK, 18 + 8);
  strokePath(ctx, path, col, 18);
  // shoe: rounded toe pointing right
  inked(ctx, (c) => {
    c.moveTo(fx - 11, fy + 6);
    c.lineTo(fx - 11, fy - 4);
    c.quadraticCurveTo(fx + 2, fy - 8, fx + 15, fy - 1);
    c.quadraticCurveTo(fx + 20, fy + 6, fx + 12, fy + 7);
    c.closePath();
  }, near ? JIM.shoe : JIM.shoeD, 4);
  fillPath(ctx, (c) => c.rect(fx - 11, fy + 4, 31, 3), rgba(CREAM, 0.35));
}

function honeycomb(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, col: string): void {
  ctx.fillStyle = col;
  for (let y = y0, row = 0; y < y1; y += 7, row++) {
    for (let x = x0 + (row % 2 ? 3.5 : 0); x < x1; x += 7) {
      ctx.beginPath();
      ctx.ellipse(x, y, 2.1, 1.7, 0, 0, TAU);
      ctx.fill();
    }
  }
}

function drawJimHead(ctx: Ctx, p: HeroPose): void {
  const [hx, hy] = JIM_HEAD;
  // ear (back of the head, three-quarter view)
  inked(ctx, (c) => ellipse(c, hx - 25, hy + 4, 7, 10), JIM.skinD, 4);
  fillPath(ctx, (c) => ellipse(c, hx - 25, hy + 5, 3.5, 6), mix(JIM.skinD, JIM.blush, 0.4));
  // face: wide and round
  const face = (c: Ctx) => {
    c.moveTo(hx - 24, hy - 14);
    c.bezierCurveTo(hx - 26, hy - 40, hx + 22, hy - 42, hx + 28, hy - 14);
    c.bezierCurveTo(hx + 34, hy + 6, hx + 30, hy + 30, hx + 8, hy + 36);
    c.bezierCurveTo(hx - 10, hy + 40, hx - 26, hy + 28, hx - 27, hy + 6);
    c.closePath();
  };
  inked(ctx, face, JIM.skinD, 5);
  clipped(ctx, face, () => {
    fillPath(ctx, (c) => ellipse(c, hx + 4, hy - 2, 30, 34), JIM.skin);
    fillPath(ctx, (c) => ellipse(c, hx - 18, hy + 12, 9, 22), rgba(JIM.skinD, 0.5));
  });
  // nose (bulb on the right edge)
  inked(ctx, (c) => ellipse(c, hx + 29, hy + 7, 7, 8), JIM.skin, 3);
  fillPath(ctx, (c) => ellipse(c, hx + 27, hy + 4, 2.5, 2), rgba(CREAM, 0.6));
  // cheeks
  fillPath(ctx, (c) => ellipse(c, hx + 18, hy + 17, 7, 4.5), rgba(JIM.blush, 0.45));
  fillPath(ctx, (c) => ellipse(c, hx - 6, hy + 16, 6, 4), rgba(JIM.blush, 0.3));
  // mouth
  const my = hy + 24;
  const mx = hx + 15;
  if (p.mouth === 'smile') {
    strokePath(ctx, (c) => {
      c.moveTo(mx - 11, my - 3);
      c.quadraticCurveTo(mx, my + 6, mx + 10, my - 4);
    }, INK, 3);
  } else if (p.mouth === 'o') {
    inked(ctx, (c) => ellipse(c, mx, my + 1, 4, 5), mix(BERRY[0], INK, 0.3), 1.5);
  } else {
    const big = p.mouth === 'open' ? 1.25 : 1;
    const m = (c: Ctx) => {
      c.moveTo(mx - 12, my - 4);
      c.quadraticCurveTo(mx, my - 1, mx + 11, my - 5);
      c.quadraticCurveTo(mx + 2, my + 9 * big, mx - 12, my - 4);
      c.closePath();
    };
    inked(ctx, m, mix(BERRY[0], INK, 0.3), 1.5);
    clipped(ctx, m, () => {
      fillPath(ctx, (c) => c.rect(mx - 12, my - 6, 23, 4.5), CREAM); // teeth
      fillPath(ctx, (c) => ellipse(c, mx, my + 6 * big, 6, 3), BERRY[2]);
    });
  }
  // hair: short, brown going gray, a little thin on top
  const hair = (c: Ctx) => {
    c.moveTo(hx - 29, hy + 2);
    c.bezierCurveTo(hx - 34, hy - 30, hx - 14, hy - 44, hx + 8, hy - 42);
    c.bezierCurveTo(hx + 24, hy - 41, hx + 32, hy - 30, hx + 30, hy - 18);
    c.quadraticCurveTo(hx + 22, hy - 26, hx + 10, hy - 26);
    c.quadraticCurveTo(hx - 6, hy - 25, hx - 16, hy - 16);
    c.quadraticCurveTo(hx - 20, hy - 6, hx - 19, hy + 2);
    c.closePath();
  };
  inked(ctx, hair, JIM.hairD, 4);
  clipped(ctx, hair, () => {
    fillPath(ctx, (c) => ellipse(c, hx - 2, hy - 30, 34, 16), JIM.hair);
    // gray at the temples and sides, flecks through the top
    fillPath(ctx, (c) => ellipse(c, hx - 23, hy - 8, 7, 11), mix(JIM.gray, JIM.hair, 0.35));
    fillPath(ctx, (c) => ellipse(c, hx + 26, hy - 22, 6, 6), mix(JIM.gray, JIM.hair, 0.3));
    ctx.strokeStyle = rgba(JIM.gray, 0.85);
    ctx.lineWidth = 2;
    for (let k = 0; k < 9; k++) {
      const x = hx - 22 + k * 6;
      ctx.beginPath();
      ctx.moveTo(x, hy - 40 + (k % 3) * 2);
      ctx.lineTo(x + 4, hy - 30 + (k % 2) * 3);
      ctx.stroke();
    }
  });
  // short, slightly ruffled fringe
  strokePath(ctx, (c) => {
    c.moveTo(hx - 4, hy - 25);
    c.quadraticCurveTo(hx + 6, hy - 22, hx + 12, hy - 26);
    c.quadraticCurveTo(hx + 18, hy - 22, hx + 26, hy - 21);
  }, JIM.hairD, 2.2);
  // eyebrows
  for (const [x, w] of [[hx + 1, 9], [hx + 21, 10]] as [number, number][]) {
    strokePath(ctx, (c) => {
      c.moveTo(x - w / 2, hy - 13);
      c.quadraticCurveTo(x, hy - 16, x + w / 2, hy - 12);
    }, mix(JIM.hairD, JIM.gray, 0.3), 3.2);
  }
  // eyes (smiling, a little squinty) behind the glasses
  const eyes: [number, number][] = [[hx + 1, hy - 3], [hx + 21, hy - 3]];
  for (const [x, y] of eyes) {
    if (p.eyes === 'open') {
      fillPath(ctx, (c) => ellipse(c, x, y, 3.4, 3.8), INK2);
      fillPath(ctx, (c) => circle(c, x - 1, y - 1.5, 1.3), CREAM);
    } else {
      const up = p.eyes === 'happy' ? -4 : 2.5;
      strokePath(ctx, (c) => {
        c.moveTo(x - 4.5, y + 1);
        c.quadraticCurveTo(x, y + up, x + 4.5, y + 1);
      }, INK, 2.6);
    }
  }
  // glasses: thin copper rectangles, bridge and the temple arm back to the ear
  const lens = (x: number, w: number) => (c: Ctx) => roundRect(c, x - w / 2, hy - 10, w, 14, 3);
  for (const [x, w] of [[hx + 1, 17], [hx + 22, 18]] as [number, number][]) {
    fillPath(ctx, lens(x, w), rgba(ICE[3], 0.22));
    strokePath(ctx, lens(x, w), JIM.frames, 2.6);
    strokePath(ctx, (c) => {
      c.moveTo(x - w / 2 + 3, hy - 7);
      c.lineTo(x - w / 2 + 7, hy - 9);
    }, rgba(CREAM, 0.8), 1.6);
  }
  strokePath(ctx, (c) => {
    c.moveTo(hx + 9.5, hy - 5);
    c.quadraticCurveTo(hx + 11.5, hy - 7, hx + 13, hy - 5);
    c.moveTo(hx - 7.5, hy - 6);
    c.lineTo(hx - 24, hy - 2);
  }, JIM.frames, 2.4);
}

/** Hero rigs swing creature arms well forward at rest; a person's arms hang closer to the body. */
const humanArm = (a: number) => (a < 1 ? a * 0.3 - 0.12 : a - 0.82);

function drawJimPose(ctx: Ctx, p: HeroPose): void {
  ctx.save();
  if (p.shadow > 0) groundShadow(ctx, W / 2, GY - 1, 44 * p.shadow, 8 * p.shadow);
  frameXf(ctx, p);
  // legs (far first)
  jimLeg(ctx, 94, 152, p.feet[0], 88, false);
  jimLeg(ctx, 108, 152, p.feet[1], 112, true);
  ctx.save();
  upperXf(ctx, p, JIM_PIVOT);
  // far arm behind the body
  const shF: [number, number] = [86, 114];
  const shN: [number, number] = [110, 114];
  arm(ctx, shF[0], shF[1], humanArm(p.arms[0]), 34, 16, mix(JIM.fleece, JIM.fleeceD, 0.6), JIM.skinD, 4);
  // torso: olive fleece over a comfortable belly
  const torso = (c: Ctx) => {
    c.moveTo(84, 104);
    c.quadraticCurveTo(108, 96, 128, 104);
    c.bezierCurveTo(140, 118, 144, 146, 134, 162);
    c.quadraticCurveTo(106, 170, 76, 162);
    c.bezierCurveTo(70, 140, 72, 116, 84, 104);
    c.closePath();
  };
  inked(ctx, torso, JIM.fleeceD, 5);
  clipped(ctx, torso, () => {
    fillPath(ctx, (c) => ellipse(c, 104, 128, 38, 40), JIM.fleece);
    fillPath(ctx, (c) => ellipse(c, 118, 120, 14, 22), rgba(JIM.fleeceL, 0.5));
    honeycomb(ctx, 70, 104, 146, 170, rgba(JIM.fleeceD, 0.45));
    // hem band
    fillPath(ctx, (c) => c.rect(70, 157, 80, 8), JIM.fleeceD);
    // zipper down the front
    strokePath(ctx, (c) => {
      c.moveTo(121, 104);
      c.quadraticCurveTo(126, 132, 124, 166);
    }, mix(INK, JIM.fleeceD, 0.3), 2.6);
  });
  // collar: navy tee in the open quarter-zip, grey mesh lining
  inked(ctx, (c) => poly(c, [104, 100, 132, 100, 122, 120]), JIM.mesh, 3);
  fillPath(ctx, (c) => poly(c, [109, 101, 128, 101, 120, 114]), JIM.tee);
  inked(ctx, (c) => poly(c, [96, 106, 104, 96, 114, 112, 104, 116]), JIM.fleece, 3);
  inked(ctx, (c) => poly(c, [122, 116, 132, 96, 138, 104, 128, 118]), JIM.fleece, 3);
  // lanyard: two blue straps from behind the neck down to a badge on the front of the fleece
  const strap = (pts: number[]) => (c: Ctx) => poly(c, pts, false);
  for (const pts of [[112, 102, 122, 120, 131, 136], [130, 101, 134, 118, 134, 136]]) {
    strokePath(ctx, strap(pts), INK, 8);
    strokePath(ctx, strap(pts), JIM.lanyard, 5);
  }
  strokePath(ctx, strap([116, 108, 120, 116]), rgba(CREAM, 0.85), 1.4);
  strokePath(ctx, strap([131, 108, 133, 116]), rgba(CREAM, 0.85), 1.4);
  inked(ctx, (c) => roundRect(c, 125, 134, 14, 18, 2), SNOW[2], 2.5);
  fillPath(ctx, (c) => c.rect(127, 137, 10, 4), JIM.lanyard);
  fillPath(ctx, (c) => c.rect(128, 144, 8, 1.6), rgba(INK, 0.5));
  fillPath(ctx, (c) => c.rect(128, 147, 5, 1.6), rgba(INK, 0.5));
  // near arm in front of the body (drawn before the head, so a raised arm passes behind it)
  arm(ctx, shN[0], shN[1], humanArm(p.arms[1]), 34, 16, JIM.fleece, JIM.skin, 4);
  // head
  ctx.save();
  headXf(ctx, p, JIM_NECK);
  drawJimHead(ctx, p);
  ctx.restore();
  ctx.restore();
  ctx.restore();
}

let jimPosesCache: HeroPose[] | null = null;
const jimPoses = () => (jimPosesCache ??= heroPoses('waddle'));

/** Jim's 19-frame sheet (Juniper's layout), drawn once; every accent-colour key shares the canvas. */
let jimSheetCanvas: HTMLCanvasElement | null = null;
function jimSheet(key: string): SheetSpec {
  if (!jimSheetCanvas) {
    const poses = jimPoses();
    jimSheetCanvas = makeSheet('jim-sheet', W, H, JUNIPER_FRAMES.count, (ctx, i) => drawJimPose(ctx, poses[i]), 10).canvas;
  }
  return { key, canvas: jimSheetCanvas, frameW: W, frameH: H, frames: JUNIPER_FRAMES.count, cols: 10 };
}

/** Hat placement on Jim (same contract as heroHatAnchor). */
export function jimHatAnchor(frame: number): { dx: number; dy: number; rot: number; scale: number } {
  const p = jimPoses()[Math.max(0, Math.min(JUNIPER_FRAMES.count - 1, frame))];
  let [x, y] = rotAbout(JIM_HEAD[0] + 2, JIM_HEAD[1] - 6, JIM_NECK[0], JIM_NECK[1], p.headTilt);
  y += p.bob;
  [x, y] = rotAbout(x, y, JIM_PIVOT[0], JIM_PIVOT[1], p.lean);
  y -= p.lift;
  x = W / 2 + (x - W / 2) * p.sx;
  y = GY + (y - GY) * p.sy;
  return { dx: x - W / 2, dy: y - H, rot: -0.06 + p.headTilt + p.lean, scale: 1.05 };
}

// ================================================================ squirrels

interface Fur {
  fur: string;
  dark: string;
  belly: string;
  tail?: string;
  /** chipmunk back stripes */
  stripes?: boolean;
  /** flying-squirrel gliding membrane */
  glider?: boolean;
  /** ear tufts (red squirrels) */
  tufts?: boolean;
  /** jacket sleeves over the arms (the squirrels in suits) */
  sleeve?: string;
}

export interface SquirrelPose {
  bob: number;
  lean: number;
  /** tail angle about its base (+ = swishes forward over the back) */
  tail: number;
  arms: [number, number];
  feet: [Ft, Ft];
  headTilt: number;
  eyes: 'open' | 'blink' | 'happy' | 'wide';
  mouth: 'smile' | 'open' | 'grin' | 'o';
  /** 0 normal .. 1 cheeks stuffed with nuts */
  cheeks: number;
  /** glider membrane spread 0..1 (glider fur only) */
  spread: number;
  /** grumpy brows */
  grump: boolean;
  /** holding an acorn in the front paws */
  acorn: boolean;
}

const SQ_BASE: SquirrelPose = {
  bob: 0, lean: 0, tail: 0, arms: [0.9, 0.7], feet: [{ dx: 0, lift: 0 }, { dx: 0, lift: 0 }], headTilt: 0,
  eyes: 'open', mouth: 'smile', cheeks: 0, spread: 0, grump: false, acorn: false,
};
const SQ = (o: Partial<SquirrelPose>): SquirrelPose => ({ ...SQ_BASE, ...o });

type Accessory = (ctx: Ctx, a: { neck: [number, number]; head: [number, number]; belly: [number, number] }) => void;

/** Acorn icon (shared with the nut art). cx, cy = centre of the nut; s = scale (1 => ~40 px tall). */
export function drawAcorn(ctx: Ctx, cx: number, cy: number, s: number, golden = false, lw = 3): void {
  const nut = golden ? WARM[3] : WOOD[2];
  const nutD = golden ? WARM[2] : WOOD[1];
  const cap = golden ? mix(WARM[2], WOOD[1], 0.4) : WOOD[0];
  const body = (c: Ctx) => {
    c.moveTo(cx - 13 * s, cy - 4 * s);
    c.bezierCurveTo(cx - 14 * s, cy + 12 * s, cx - 4 * s, cy + 20 * s, cx, cy + 22 * s);
    c.bezierCurveTo(cx + 4 * s, cy + 20 * s, cx + 14 * s, cy + 12 * s, cx + 13 * s, cy - 4 * s);
    c.closePath();
  };
  inked(ctx, body, nutD, lw);
  clipped(ctx, body, () => fillPath(ctx, (c) => ellipse(c, cx - 3 * s, cy + 4 * s, 12 * s, 17 * s), nut));
  fillPath(ctx, (c) => ellipse(c, cx - 6 * s, cy + 4 * s, 2.5 * s, 5 * s, 0.2), rgba(CREAM, 0.6));
  const capP = (c: Ctx) => {
    c.moveTo(cx - 16 * s, cy - 2 * s);
    c.bezierCurveTo(cx - 17 * s, cy - 16 * s, cx + 17 * s, cy - 16 * s, cx + 16 * s, cy - 2 * s);
    c.quadraticCurveTo(cx, cy + 3 * s, cx - 16 * s, cy - 2 * s);
    c.closePath();
  };
  inked(ctx, capP, cap, lw);
  clipped(ctx, capP, () => {
    ctx.strokeStyle = rgba(INK, 0.35);
    ctx.lineWidth = 1.4 * s;
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(cx + k * 5 * s - 6 * s, cy - 14 * s);
      ctx.lineTo(cx + k * 5 * s + 6 * s, cy + 2 * s);
      ctx.moveTo(cx + k * 5 * s + 6 * s, cy - 14 * s);
      ctx.lineTo(cx + k * 5 * s - 6 * s, cy + 2 * s);
      ctx.stroke();
    }
  });
  inked(ctx, (c) => roundRect(c, cx - 1.6 * s, cy - 19 * s, 3.2 * s, 7 * s, 1.5 * s), WOOD[0], Math.max(1.5, lw * 0.6));
}

/**
 * A cartoon squirrel standing on its hind legs, facing right. (x, y) = feet centre on the ground, s = scale
 * (1 => about 100 px from feet to ear tips, the tail reaching a little higher).
 */
export function drawSquirrel(ctx: Ctx, x: number, y: number, s: number, fur: Fur, p: SquirrelPose, acc?: { body?: Accessory; head?: Accessory }, lw = 4): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const L = lw / s;
  const tailCol = fur.tail ?? fur.fur;
  const tailD = mix(tailCol, fur.dark, 0.5);
  // body lean about the hips
  const hip: [number, number] = [0, -22];
  const bodyXf = () => {
    ctx.translate(hip[0], hip[1]);
    ctx.rotate(p.lean);
    ctx.translate(-hip[0], -hip[1] + p.bob);
  };

  // ---- glider membrane (behind everything) for flying squirrels
  if (fur.glider && p.spread > 0) {
    ctx.save();
    bodyXf();
    const sp = p.spread;
    inked(ctx, (c) => {
      c.moveTo(16, -58);
      c.quadraticCurveTo(46 + 20 * sp, -40, 30 + 24 * sp, -14);
      c.quadraticCurveTo(0, -6, -30 - 24 * sp, -14);
      c.quadraticCurveTo(-44 - 18 * sp, -40, -6, -58);
      c.closePath();
    }, mix(fur.fur, fur.dark, 0.35), L);
    ctx.restore();
  }

  // ---- tail: a bushy S-curve plume behind the body
  ctx.save();
  ctx.translate(-12, -18 + p.bob * 0.5);
  ctx.rotate(-p.tail);
  const plume = (k: number) => (c: Ctx) => {
    const pts: [number, number, number][] = [
      [-8, -4, 12], [-22, -16, 15], [-30, -34, 17], [-30, -54, 18], [-22, -72, 17], [-8, -82, 14], [6, -84, 10],
    ];
    for (const [px, py, r] of pts) circle(c, px, py, r * k);
  };
  inked(ctx, plume(1), tailD, L);
  clipped(ctx, plume(1), () => {
    ctx.save();
    ctx.translate(-4, -3);
    fillPath(ctx, plume(0.93), tailCol);
    ctx.restore();
    // fluffy fur strokes
    ctx.strokeStyle = rgba(fur.belly, 0.55);
    ctx.lineWidth = 2;
    for (let k = 0; k < 7; k++) {
      ctx.beginPath();
      const a = -0.3 - k * 0.38;
      ctx.moveTo(-18 + Math.cos(a) * 12, -46 + Math.sin(a) * 26);
      ctx.lineTo(-18 + Math.cos(a) * 22, -46 + Math.sin(a) * 36);
      ctx.stroke();
    }
  });
  ctx.restore();

  // ---- far hind foot and haunch
  const foot = (f: Ft, rest: number, col: string) => {
    inked(ctx, (c) => ellipse(c, rest + f.dx + 6, -5 - f.lift, 13, 5.5), col, L);
  };
  foot(p.feet[0], -6, fur.dark);

  ctx.save();
  bodyXf();
  // far arm
  const shF: [number, number] = [10, -54];
  const shN: [number, number] = [16, -52];
  const sqArm = (sh: [number, number], ang: number, col: string) => {
    const ex = sh[0] + Math.sin(ang) * 15;
    const ey = sh[1] + Math.cos(ang) * 15;
    const path = (c: Ctx) => { c.moveTo(sh[0], sh[1]); c.lineTo(ex, ey); };
    strokePath(ctx, path, INK, 8 + L * 2);
    strokePath(ctx, path, fur.sleeve ? (col === fur.dark ? mix(fur.sleeve, INK, 0.25) : fur.sleeve) : col, 8);
    inked(ctx, (c) => ellipse(c, ex, ey, 5, 4.5, ang), col, L * 0.8);
    return [ex, ey] as [number, number];
  };
  sqArm(shF, p.arms[0], fur.dark);
  // haunch + body
  const body = (c: Ctx) => {
    ellipse(c, 2, -42, 20, 28, 0.12);
    ellipse(c, -2, -20, 19, 18);
  };
  inked(ctx, body, fur.dark, L);
  clipped(ctx, body, () => {
    fillPath(ctx, (c) => { ellipse(c, -1, -45, 20, 28, 0.12); ellipse(c, -5, -22, 18, 17); }, fur.fur);
    fillPath(ctx, (c) => ellipse(c, 13, -38, 10, 21, 0.15), fur.belly);
    if (fur.stripes) {
      for (const [dx, col] of [[-12, INK2], [-7, fur.belly], [-2, INK2]] as [number, string][]) {
        fillPath(ctx, (c) => ellipse(c, dx, -42, 2.2, 22, 0.1), rgba(col, 0.75));
      }
    }
    strokePath(ctx, (c) => { c.moveTo(-6, -24); c.quadraticCurveTo(2, -12, 12, -10); }, rgba(fur.dark, 0.8), 2.2);
  });
  const head: [number, number] = [16, -74];
  acc?.body?.(ctx, { neck: [8, -60], head, belly: [12, -38] });
  // ---- head
  ctx.save();
  ctx.translate(10, -62);
  ctx.rotate(p.headTilt);
  ctx.translate(-10, 62);
  const [hx, hy] = head;
  // far ear
  inked(ctx, (c) => ellipse(c, hx - 9, hy - 16, 5.5, 9, -0.35), fur.dark, L);
  // head shape with snout
  const skull = (c: Ctx) => {
    ellipse(c, hx, hy, 19, 17);
    ellipse(c, hx + 14, hy + 4, 12, 10, 0.15);
    if (p.cheeks > 0) ellipse(c, hx + 6, hy + 9, 11 + 6 * p.cheeks, 8 + 5 * p.cheeks);
  };
  inked(ctx, skull, fur.dark, L);
  clipped(ctx, skull, () => {
    fillPath(ctx, (c) => { ellipse(c, hx - 2, hy - 2, 18, 16); ellipse(c, hx + 12, hy + 2, 12, 10, 0.15); }, fur.fur);
    fillPath(ctx, (c) => ellipse(c, hx + 12, hy + 10, 12 + 4 * p.cheeks, 7 + 4 * p.cheeks), fur.belly);
    if (p.cheeks > 0) fillPath(ctx, (c) => ellipse(c, hx + 4, hy + 6, 4, 3), rgba(CREAM, 0.5));
  });
  // near ear (with tuft)
  const ear = (c: Ctx) => {
    c.moveTo(hx - 6, hy - 10);
    c.quadraticCurveTo(hx - 6, hy - 30, hx + 2, hy - 32);
    c.quadraticCurveTo(hx + 7, hy - 20, hx + 5, hy - 10);
    c.closePath();
  };
  inked(ctx, ear, fur.fur, L);
  fillPath(ctx, (c) => ellipse(c, hx + 0.5, hy - 18, 2.6, 6), PINK);
  if (fur.tufts) inked(ctx, (c) => poly(c, [hx - 1, hy - 30, hx + 1, hy - 40, hx + 4, hy - 31]), fur.dark, L * 0.6);
  // eye
  const ex = hx + 6;
  const ey = hy - 3;
  if (p.eyes === 'open' || p.eyes === 'wide') {
    const k = p.eyes === 'wide' ? 1.25 : 1;
    fillPath(ctx, (c) => ellipse(c, ex, ey, 4.6 * k, 5.6 * k), INK2);
    fillPath(ctx, (c) => circle(c, ex - 1.4, ey - 2, 1.9 * k), CREAM);
    fillPath(ctx, (c) => circle(c, ex + 1.6, ey + 2, 0.9), CREAM);
  } else {
    const up = p.eyes === 'happy' ? -5 : 3;
    strokePath(ctx, (c) => { c.moveTo(ex - 5, ey + 1); c.quadraticCurveTo(ex, ey + up, ex + 5, ey + 1); }, INK, 2.6);
  }
  if (p.grump) strokePath(ctx, (c) => { c.moveTo(ex - 6, ey - 10); c.lineTo(ex + 5, ey - 6); }, INK, 2.8);
  // nose, whiskers, mouth and buck teeth
  inked(ctx, (c) => ellipse(c, hx + 26, hy + 1, 3.2, 2.6), mix(BERRY[0], INK, 0.4), 1.2);
  strokePath(ctx, (c) => {
    c.moveTo(hx + 22, hy + 6); c.lineTo(hx + 34, hy + 4);
    c.moveTo(hx + 22, hy + 7); c.lineTo(hx + 33, hy + 10);
  }, rgba(INK, 0.45), 1.2);
  const mx = hx + 20;
  const my = hy + 9;
  if (p.mouth === 'smile') {
    strokePath(ctx, (c) => { c.moveTo(mx - 6, my - 1); c.quadraticCurveTo(mx - 1, my + 3, mx + 4, my - 1); }, INK, 1.8);
    inked(ctx, (c) => roundRect(c, mx + 1, my - 0.5, 4, 4.5, 1), CREAM, 1);
  } else if (p.mouth === 'o') {
    inked(ctx, (c) => ellipse(c, mx, my + 2, 2.6, 3.2), mix(BERRY[0], INK, 0.3), 1.2);
  } else {
    openMouth(ctx, mx - 1, my + 1, p.mouth, 0.65);
    inked(ctx, (c) => roundRect(c, mx + 0.5, my - 1.5, 4.5, 5, 1), CREAM, 1);
  }
  acc?.head?.(ctx, { neck: [8, -60], head: [hx, hy], belly: [12, -38] });
  ctx.restore();
  // near arm (with an optional acorn held up)
  const paw = sqArm(shN, p.arms[1], fur.fur);
  if (p.acorn) drawAcorn(ctx, paw[0] + 3, paw[1] - 6, 0.38, false, 2.2);
  ctx.restore();
  // near hind foot
  foot(p.feet[1], 4, fur.fur);
  ctx.restore();
}

// ---------- squirrel cast: which squirrel replaces whom

const FURS: Record<'pip' | 'marlow' | 'odette' | 'bluster', Fur> = {
  pip: { fur: '#a7a4a8', dark: '#6f6a78', belly: '#efe8de', tail: '#b6b1b4' }, // eastern gray
  marlow: { fur: '#c8642e', dark: '#8e3f1c', belly: '#f6e3c4', tufts: true }, // red squirrel shopkeeper
  odette: { fur: '#5f5664', dark: '#3e3747', belly: '#cfc4c8', tail: '#6d6370' }, // dark gray, spectacles
  bluster: { fur: '#a98a66', dark: '#6e5638', belly: '#f2e6d0', glider: true }, // flying squirrel ringleader
};

/** Accessories per character, drawn in head space (spectacles, kerchief...). */
function headAcc(who: 'pip' | 'marlow' | 'odette' | 'bluster', accent: string): Accessory {
  return (ctx, a) => {
    const [hx, hy] = a.head;
    if (who === 'odette') {
      // little round spectacles
      strokePath(ctx, (c) => circle(c, hx + 7, hy - 3, 7), WOOD[0], 2);
      strokePath(ctx, (c) => { c.moveTo(hx, hy - 4); c.lineTo(hx - 14, hy - 2); }, WOOD[0], 1.6);
      fillPath(ctx, (c) => circle(c, hx + 7, hy - 3, 6), rgba(ICE[3], 0.25));
    }
    if (who === 'bluster') {
      // a mischievous bandit mask
      inked(ctx, (c) => {
        c.moveTo(hx - 6, hy - 9);
        c.quadraticCurveTo(hx + 8, hy - 13, hx + 16, hy - 6);
        c.quadraticCurveTo(hx + 8, hy + 2, hx - 6, hy - 1);
        c.closePath();
      }, rgba(INK2, 0.88), 1.4);
      fillPath(ctx, (c) => circle(c, hx + 6, hy - 4, 3), CREAM);
      fillPath(ctx, (c) => circle(c, hx + 6.5, hy - 3.5, 1.8), INK2);
    }
    if (who === 'marlow') {
      // flat shopkeeper's cap
      inked(ctx, (c) => {
        c.moveTo(hx - 16, hy - 10);
        c.quadraticCurveTo(hx - 4, hy - 26, hx + 14, hy - 14);
        c.lineTo(hx + 22, hy - 12);
        c.quadraticCurveTo(hx + 4, hy - 6, hx - 16, hy - 10);
        c.closePath();
      }, mix(PINE[1], INK, 0.2), 1.8);
    }
    void accent;
  };
}

/** Neck kerchief / apron in body space, drawn before the head. */
function bodyAcc(who: 'pip' | 'marlow' | 'odette' | 'bluster', accent: string): Accessory {
  return (ctx) => {
    const { dark } = accentTones(accent);
    if (who === 'marlow') {
      inked(ctx, (c) => {
        c.moveTo(6, -54);
        c.lineTo(20, -52);
        c.quadraticCurveTo(26, -34, 18, -14);
        c.lineTo(6, -16);
        c.closePath();
      }, mix(PINE[2], PINE[1], 0.4), 1.8);
      fillPath(ctx, (c) => roundRect(c, 10, -36, 8, 6, 1.5), mix(PINE[1], INK, 0.2));
    }
    // kerchief knotted at the neck in the accent colour
    inked(ctx, (c) => {
      c.moveTo(0, -60);
      c.quadraticCurveTo(12, -54, 24, -60);
      c.lineTo(16, -50);
      c.quadraticCurveTo(10, -48, 4, -52);
      c.closePath();
    }, accent, 1.8);
    fillPath(ctx, (c) => ellipse(c, 12, -52, 3, 2.4), dark);
  };
}

function withBodyAcc(who: 'pip' | 'marlow' | 'odette' | 'bluster', accent: string, p: SquirrelPose, x: number, y: number, s: number, ctx: Ctx, lw = 4): void {
  drawSquirrel(ctx, x, y, s, FURS[who], p, { body: bodyAcc(who, accent), head: headAcc(who, accent) }, lw);
}

/** Map a hero pose onto squirrel pose parameters. */
function fromHero(p: HeroPose): SquirrelPose {
  return SQ({
    bob: p.bob,
    lean: p.lean * 0.8,
    tail: p.tail + 0.25 * p.scarfLift + (p.lift > 0 ? 0.15 : 0),
    arms: [p.arms[0] * 0.9, p.arms[1] * 0.9],
    feet: p.feet,
    headTilt: p.headTilt,
    eyes: p.eyes,
    mouth: p.mouth,
    spread: p.wing,
  });
}

const HERO_SQ_SCALE = 1.28;

function drawSquirrelHero(ctx: Ctx, hero: Exclude<HeroId, 'juniper'>, p: HeroPose, accent: string): void {
  ctx.save();
  if (p.shadow > 0) groundShadow(ctx, W / 2, GY - 1, 40 * p.shadow, 7 * p.shadow);
  frameXf(ctx, p);
  withBodyAcc(hero, accent, fromHero(p), W / 2 + 6, GY - 2, HERO_SQ_SCALE, ctx);
  ctx.restore();
}

/** Squirrel hero sheet (Juniper's layout) for a non-Juniper hero in the Jim theme. */
export function buildJimHeroSheet(hero: Exclude<HeroId, 'juniper'>, scarf: number): SheetSpec {
  const accent = hex(SCARF_COLOURS[scarf % SCARF_COLOURS.length]);
  const poses = heroPoses(hero === 'pip' ? 'hop' : 'waddle');
  return makeSheet(heroKey(hero, scarf), W, H, JUNIPER_FRAMES.count, (ctx, i) => drawSquirrelHero(ctx, hero, poses[i], accent), 10);
}

/** Hat anchor for a squirrel hero (head top), same contract as heroHatAnchor. */
export function jimSquirrelHatAnchor(hero: Exclude<HeroId, 'juniper'>, frame: number): { dx: number; dy: number; rot: number; scale: number } {
  const poses = heroPoses(hero === 'pip' ? 'hop' : 'waddle');
  const p = poses[Math.max(0, Math.min(poses.length - 1, frame))];
  const k = HERO_SQ_SCALE;
  // head top in squirrel space (16, -90) -> frame space
  let x = W / 2 + 6 + 14 * k;
  let y = GY - 2 - 90 * k + p.bob * k;
  [x, y] = rotAbout(x, y, W / 2 + 6, GY - 2 - 22 * k, p.lean * 0.8);
  y -= p.lift;
  x = W / 2 + (x - W / 2) * p.sx;
  y = GY + (y - GY) * p.sy;
  return { dx: x - W / 2, dy: y - H, rot: -0.1 + p.headTilt + p.lean * 0.8, scale: 0.78 };
}

// ---------- friend sheets (200x220: idle, talk) and Bluster (220x180: idle a, idle b, puffing, happy)

function friendSheet(who: 'pip' | 'marlow' | 'odette'): SheetSpec {
  const accent = hex(SCARF_COLOURS[{ pip: 3, marlow: 4, odette: 5 }[who]]);
  return makeSheet(friendKey(who), 200, 220, 2, (ctx, i) => {
    groundShadow(ctx, 100, 212, 48, 8);
    withBodyAcc(who, accent, SQ({ mouth: i === 1 ? 'open' : 'smile', arms: i === 1 ? [1.2, 2.0] : [0.9, 1.6], acorn: who === 'marlow', tail: i === 1 ? 0.12 : 0 }), 104, 210, 1.45, ctx);
  });
}

interface GliderFace {
  eyes: 'open' | 'shut' | 'happy';
  mouth: 'smile' | 'grin' | 'o';
  /** bandit mask across the eyes (Bluster) */
  mask?: boolean;
  grump?: boolean;
  cheeks?: boolean;
}

/**
 * A flying squirrel in full glide, seen from above with its face turned to us: the furry membrane
 * stretched square between four paws, a flat tail behind and big eyes in front. (ox, oy) = body
 * centre; at s = 1 it spans about x -126..+98 and y -32..+32 (the top edge sits at oy - 31).
 */
function drawGlider(ctx: Ctx, ox: number, oy: number, s: number, fur: Fur, face: GliderFace, lw = 4): void {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  const L = lw / s;
  const tailC = fur.tail ?? fur.fur;
  // flat, feathery tail (flying squirrels steer with it)
  const tail = (c: Ctx) => {
    c.moveTo(-60, -9);
    const n = 9;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const x = -60 - t * 66;
      const w = 10 + Math.sin(t * Math.PI) * 9;
      c.lineTo(x - 3, -w - (k % 2 ? 3 : 0));
    }
    c.quadraticCurveTo(-134, 0, -126, 10);
    for (let k = n; k >= 0; k--) {
      const t = k / n;
      const x = -60 - t * 66;
      const w = 10 + Math.sin(t * Math.PI) * 9;
      c.lineTo(x - 3, w + (k % 2 ? 3 : 0));
    }
    c.lineTo(-60, 9);
    c.closePath();
  };
  inked(ctx, tail, tailC, L);
  clipped(ctx, tail, () => {
    fillPath(ctx, (c) => ellipse(c, -124, 0, 14, 22), fur.dark);
    strokePath(ctx, (c) => {
      for (const k of [-6, 0, 6]) {
        c.moveTo(-66, k * 0.8);
        c.lineTo(-112, k * 1.8);
      }
    }, rgba(INK, 0.25), 1.6);
  });
  // gliding membrane: concave edges between the paws, a pale fringe along the rim
  const wing = (c: Ctx) => {
    c.moveTo(-62, -33);
    c.quadraticCurveTo(0, -16, 60, -34);
    c.quadraticCurveTo(44, 0, 60, 34);
    c.quadraticCurveTo(0, 18, -62, 33);
    c.quadraticCurveTo(-48, 0, -62, -33);
    c.closePath();
  };
  inked(ctx, wing, fur.fur, L);
  clipped(ctx, wing, () => {
    ctx.strokeStyle = fur.belly;
    ctx.lineWidth = 7;
    ctx.beginPath();
    wing(ctx);
    ctx.stroke();
    // back stripe and soft shading
    fillPath(ctx, (c) => ellipse(c, 0, 0, 56, 12), mix(fur.fur, fur.dark, 0.4));
    fillPath(ctx, (c) => ellipse(c, -6, -3, 34, 4), rgba(CREAM, 0.25));
    // the legs stretching the membrane out to the paws
    strokePath(ctx, (c) => {
      c.moveTo(30, -6); c.lineTo(58, -32);
      c.moveTo(30, 6); c.lineTo(58, 32);
      c.moveTo(-34, -6); c.lineTo(-60, -31);
      c.moveTo(-34, 6); c.lineTo(-60, 31);
    }, rgba(fur.dark, 0.7), 5);
  });
  // paws at the four corners
  for (const [x, y] of [[-63, -33], [-63, 33], [61, -34], [61, 34]]) inked(ctx, (c) => ellipse(c, x, y, 7, 5), fur.dark, L * 0.7);
  // head, face turned to the viewer
  const hx = 74;
  for (const ex of [-13, 13]) {
    inked(ctx, (c) => ellipse(c, hx + ex, -18, 6.5, 8, ex * 0.03), fur.fur, L * 0.8);
    fillPath(ctx, (c) => ellipse(c, hx + ex, -18, 3, 4.5, ex * 0.03), PINK);
  }
  inked(ctx, (c) => circle(c, hx, 0, 22), fur.fur, L);
  if (face.mask) fillPath(ctx, (c) => ellipse(c, hx, -3, 19, 7), fur.dark);
  const muz = (c: Ctx) => {
    ellipse(c, hx, 9, 11, 8);
    if (face.cheeks) {
      circle(c, hx - 9, 9, 8);
      circle(c, hx + 9, 9, 8);
    }
  };
  fillPath(ctx, muz, fur.belly);
  for (const ex of [-7, 7]) {
    if (face.eyes === 'open') {
      fillPath(ctx, (c) => circle(c, hx + ex, -3, 5.5), INK);
      fillPath(ctx, (c) => circle(c, hx + ex + 1.6, -5, 1.8), CREAM);
    } else {
      strokePath(ctx, (c) => {
        if (face.eyes === 'happy') c.arc(hx + ex, -1, 4.5, Math.PI * 1.1, Math.PI * 1.9);
        else {
          c.moveTo(hx + ex - 5, -3);
          c.quadraticCurveTo(hx + ex, 0, hx + ex + 5, -3);
        }
      }, INK, 2.4);
    }
  }
  if (face.grump) {
    strokePath(ctx, (c) => {
      c.moveTo(hx - 13, -13);
      c.lineTo(hx - 3, -9);
      c.moveTo(hx + 13, -13);
      c.lineTo(hx + 3, -9);
    }, INK, 2.6);
  }
  fillPath(ctx, (c) => ellipse(c, hx, 5, 3.2, 2.4), PINK);
  if (face.mouth === 'o') fillPath(ctx, (c) => ellipse(c, hx, 12, 3, 3.5), INK);
  else {
    strokePath(ctx, (c) => {
      c.moveTo(hx - (face.mouth === 'grin' ? 6 : 4), 10);
      c.quadraticCurveTo(hx, face.mouth === 'grin' ? 16 : 13, hx + (face.mouth === 'grin' ? 6 : 4), 10);
    }, INK, 2);
  }
  // whiskers
  strokePath(ctx, (c) => {
    for (const d of [-1, 1]) {
      c.moveTo(hx + d * 10, 8);
      c.lineTo(hx + d * 24, 5);
      c.moveTo(hx + d * 10, 10);
      c.lineTo(hx + d * 24, 12);
    }
  }, rgba(INK, 0.45), 1.2);
  ctx.restore();
}

/** Bluster as a flying squirrel gliding across the sky (frames: glide, bob, puffed cheeks, happy). */
function blusterSheet(): SheetSpec {
  return makeSheet(TEX.bluster, 220, 180, 4, (ctx, i) => {
    const happy = i === 3;
    const puff = i === 2;
    const b = i === 1 ? 4 : 0;
    ctx.save();
    ctx.translate(112, 92 + b);
    ctx.rotate(i === 1 ? -0.12 : -0.06);
    drawGlider(ctx, 8, 0, 0.84, FURS.bluster, {
      eyes: happy ? 'happy' : 'open', mouth: happy ? 'grin' : puff ? 'o' : 'smile', mask: true, grump: !happy && !puff, cheeks: puff,
    });
    ctx.restore();
    if (happy) for (const [x, y, r] of [[30, 40, 7], [190, 36, 8], [178, 132, 6]]) sparkle(ctx, x, y, r);
  });
}

const HELPER_FUR: Fur = { fur: '#c79a6a', dark: '#8a6440', belly: '#f7ead6' };

/** The helper cloud's replacement: a friendly flying squirrel to ride (240x120, open / blink, flat top at y = 30). */
function helperGliderSheet(): SheetSpec {
  return makeSheet(TEX4.helperCloud, 240, 120, 2, (ctx, f) => {
    fillPath(ctx, (c) => ellipse(c, 122, 108, 92, 7), rgba(INK, 0.12));
    drawGlider(ctx, 134, 62, 0.95, HELPER_FUR, { eyes: f === 1 ? 'shut' : 'open', mouth: 'grin' });
  });
}

// ---------- Flurry replacements: ten squirrels (96x96: bob a, bob b, startled, happy)

const FLURRY_FURS: Fur[] = [
  { fur: '#a7a4a8', dark: '#6f6a78', belly: '#efe8de' }, // gray
  { fur: '#c8642e', dark: '#8e3f1c', belly: '#f6e3c4', tufts: true }, // red
  { fur: '#b07a45', dark: '#7a5230', belly: '#f3e0bd', stripes: true }, // chipmunk
  { fur: '#3b3540', dark: '#221e27', belly: '#6a6170' }, // black
  { fur: '#d89a52', dark: '#9c6430', belly: '#ffe7c2', tail: '#c98543' }, // fox squirrel
  { fur: '#efe9e2', dark: '#b9aea6', belly: '#fffaf4' }, // albino
  { fur: '#a98a66', dark: '#6e5638', belly: '#f2e6d0', glider: true }, // flying squirrel
  { fur: '#7a5a43', dark: '#4e3829', belly: '#d9c0a2' }, // brown
  { fur: '#d7b45a', dark: '#9c7d30', belly: '#fff0c4', tail: '#e2c06a' }, // golden
  { fur: '#8f9cb0', dark: '#5c677a', belly: '#e3e8f0', tufts: true }, // silver-blue
];

export function drawJimFlurry(ctx: Ctx, kind: number, frame: number, shadow = true): void {
  const fur = FLURRY_FURS[kind % FLURRY_FURS.length];
  if (shadow) groundShadow(ctx, 48, 92, 20, 4);
  const pose =
    frame === 0 ? SQ({ acorn: true, arms: [0.9, 2.1] })
    : frame === 1 ? SQ({ bob: 1.5, tail: 0.15, acorn: true, arms: [1, 2.3], headTilt: 0.06 })
    : frame === 2 ? SQ({ eyes: 'wide', mouth: 'o', tail: 0.5, lean: -0.2, arms: [2.4, 2.6], spread: 1, feet: [{ dx: -4, lift: 3 }, { dx: 4, lift: 5 }] })
    : SQ({ eyes: 'happy', mouth: 'grin', tail: 0.3, arms: [2.6, 2.8], spread: 0.6 });
  drawSquirrel(ctx, 56, 90, 0.66, fur, pose, undefined, 3);
}

export function jimFlurrySilhouette(kind: number, col = INK2): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawJimFlurry(ctx, kind, 0, false);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = col;
  ctx.fillRect(0, 0, 96, 96);
  return c;
}

// ================================================================ nuts (gems), loose acorn, purse, presents

/** Nut drawings for the six gem colours: acorn, walnut, hazelnut, peanut, pecan, golden acorn. */
function drawNut(ctx: Ctx, kind: number, cx: number, cy: number, s: number, lw = 3): void {
  const k = kind % GEM_COLOURS;
  if (k === 0) return drawAcorn(ctx, cx, cy - 2 * s, s * 1.15, false, lw);
  if (k === 5) return drawAcorn(ctx, cx, cy - 2 * s, s * 1.15, true, lw);
  if (k === 1) {
    // walnut: round, wrinkled shell with a seam
    const sh = (c: Ctx) => ellipse(c, cx, cy, 22 * s, 20 * s);
    inked(ctx, sh, WOOD[1], lw);
    clipped(ctx, sh, () => {
      fillPath(ctx, (c) => ellipse(c, cx - 3 * s, cy - 3 * s, 20 * s, 18 * s), WOOD[2]);
      ctx.strokeStyle = rgba(WOOD[0], 0.7);
      ctx.lineWidth = 2 * s;
      for (const [x0, y0, x1, y1] of [[-14, -6, -4, 2], [-8, 8, 2, 14], [6, -12, 14, -2], [8, 4, 16, 10], [-16, 6, -10, 14]]) {
        ctx.beginPath();
        ctx.moveTo(cx + x0 * s, cy + y0 * s);
        ctx.quadraticCurveTo(cx + ((x0 + x1) / 2 + 4) * s, cy + ((y0 + y1) / 2) * s, cx + x1 * s, cy + y1 * s);
        ctx.stroke();
      }
    });
    strokePath(ctx, (c) => { c.moveTo(cx, cy - 20 * s); c.quadraticCurveTo(cx + 4 * s, cy, cx, cy + 20 * s); }, WOOD[0], 2.4 * s);
    fillPath(ctx, (c) => ellipse(c, cx - 9 * s, cy - 9 * s, 4 * s, 2.5 * s, -0.6), rgba(CREAM, 0.7));
    return;
  }
  if (k === 2) {
    // hazelnut: round with a pale base
    const sh = (c: Ctx) => {
      c.moveTo(cx, cy - 22 * s);
      c.bezierCurveTo(cx + 26 * s, cy - 16 * s, cx + 24 * s, cy + 20 * s, cx, cy + 20 * s);
      c.bezierCurveTo(cx - 24 * s, cy + 20 * s, cx - 26 * s, cy - 16 * s, cx, cy - 22 * s);
      c.closePath();
    };
    inked(ctx, sh, mix(WOOD[1], WARM[1], 0.2), lw);
    clipped(ctx, sh, () => {
      fillPath(ctx, (c) => ellipse(c, cx - 3 * s, cy - 4 * s, 20 * s, 20 * s), mix(WOOD[2], WARM[2], 0.25));
      fillPath(ctx, (c) => ellipse(c, cx, cy + 18 * s, 22 * s, 10 * s), WOOD[3]);
      ctx.strokeStyle = rgba(WOOD[0], 0.35);
      ctx.lineWidth = 1.4 * s;
      for (const x of [-10, -3, 4, 11]) {
        ctx.beginPath();
        ctx.moveTo(cx + x * s, cy - 18 * s);
        ctx.quadraticCurveTo(cx + x * 1.3 * s, cy, cx + x * s, cy + 10 * s);
        ctx.stroke();
      }
    });
    inked(ctx, (c) => poly(c, [cx - 2 * s, cy - 21 * s, cx + 1 * s, cy - 28 * s, cx + 3 * s, cy - 21 * s]), WOOD[0], 2);
    fillPath(ctx, (c) => ellipse(c, cx - 9 * s, cy - 8 * s, 4 * s, 2.5 * s, -0.7), rgba(CREAM, 0.7));
    return;
  }
  if (k === 3) {
    // peanut: figure-eight shell
    const sh = (c: Ctx) => {
      ellipse(c, cx - 9 * s, cy - 8 * s, 14 * s, 12 * s, -0.6);
      ellipse(c, cx + 9 * s, cy + 8 * s, 14 * s, 12 * s, -0.6);
      ellipse(c, cx, cy, 9 * s, 10 * s, -0.6);
    };
    inked(ctx, sh, WOOD[2], lw);
    clipped(ctx, sh, () => {
      fillPath(ctx, (c) => { ellipse(c, cx - 11 * s, cy - 10 * s, 12 * s, 10 * s, -0.6); ellipse(c, cx + 7 * s, cy + 6 * s, 12 * s, 10 * s, -0.6); }, WOOD[3]);
      ctx.fillStyle = rgba(WOOD[1], 0.45);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        ctx.beginPath();
        ctx.arc(cx + (i * 6 + j * 3) * s, cy + (j * 6 - i * 3) * s, 1.3 * s, 0, TAU);
        ctx.fill();
      }
    });
    fillPath(ctx, (c) => ellipse(c, cx - 14 * s, cy - 14 * s, 4 * s, 2.5 * s, -0.6), rgba(CREAM, 0.8));
    return;
  }
  // pecan: long oval with dark stripes
  const sh = (c: Ctx) => ellipse(c, cx, cy, 15 * s, 24 * s, 0.35);
  inked(ctx, sh, mix(WOOD[1], WARM[0], 0.25), lw);
  clipped(ctx, sh, () => {
    fillPath(ctx, (c) => ellipse(c, cx - 2 * s, cy - 3 * s, 13 * s, 22 * s, 0.35), mix(WOOD[2], WARM[1], 0.2));
    ctx.strokeStyle = rgba(INK, 0.45);
    ctx.lineWidth = 2.4 * s;
    for (const t of [-14, -4, 6, 16]) {
      ctx.beginPath();
      ctx.moveTo(cx + (t * 0.35 - 12) * s, cy + t * s);
      ctx.quadraticCurveTo(cx + t * 0.35 * s, cy + (t - 6) * s, cx + (t * 0.35 + 12) * s, cy + t * s);
      ctx.stroke();
    }
  });
  fillPath(ctx, (c) => ellipse(c, cx - 7 * s, cy - 12 * s, 3 * s, 2 * s, -0.6), rgba(CREAM, 0.7));
}

const NUT_GLOW = [WOOD[3], WOOD[3], WARM[3], WOOD[3], WARM[2], WARM[4]];

function nutSheets(): SheetSpec[] {
  const out: SheetSpec[] = [];
  for (let g = 0; g < GEM_COLOURS; g++) {
    out.push(makeSheet(gemKey(g), 96, 96, 4, (ctx, i) => {
      groundShadow(ctx, 48, 88, 22, 5);
      const bob = [0, -1, -2, -1][i];
      bandGlow(ctx, 48, 46 + bob, 40, NUT_GLOW[g], 0.22, 4);
      drawNut(ctx, g, 48, 46 + bob, 0.95);
      const st = [
        [76, 20, [9, 5, 0, 3][i]],
        [18, 30, [0, 4, 8, 5][i]],
        [72, 64, [4, 0, 3, 8][i]],
      ];
      for (const [x, y, r] of st) if (r > 0) sparkle(ctx, x, y + bob, r);
    }));
  }
  return out;
}

function looseAcornSheet(): SheetSpec {
  return makeSheet(TEX2.looseGem, 48, 48, 4, (ctx, i) => {
    const bob = [0, -1, -1.5, -0.5][i];
    groundShadow(ctx, 24, 44, 10, 2.5);
    drawAcorn(ctx, 24, 22 + bob, 0.62, false, 2.2);
    const r = [4, 0, 2, 5][i];
    if (r) sparkle(ctx, 38, 10 + bob, r);
  });
}

function nutIcon(): SheetSpec {
  return single(TEX.iconGem, 96, 96, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    drawAcorn(ctx, 48, 44, 1.45, false, 4);
  });
}

function nutSack(): SheetSpec {
  return single(TEX2.purse, 96, 96, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    groundShadow(ctx, 48, 90, 30, 5);
    const sack = (c: Ctx) => {
      c.moveTo(34, 30);
      c.bezierCurveTo(14, 44, 12, 86, 48, 86);
      c.bezierCurveTo(84, 86, 82, 44, 62, 30);
      c.closePath();
    };
    inked(ctx, sack, mix(WOOD[2], WOOD[1], 0.5), 4);
    clipped(ctx, sack, () => {
      fillPath(ctx, (c) => ellipse(c, 44, 60, 30, 28), WOOD[3]);
      ctx.strokeStyle = rgba(WOOD[1], 0.35);
      ctx.lineWidth = 1.5;
      for (let y = 34; y < 90; y += 6) {
        ctx.beginPath();
        ctx.moveTo(14, y);
        ctx.lineTo(82, y);
        ctx.stroke();
      }
    });
    // nuts poking out of the top
    drawAcorn(ctx, 40, 22, 0.55, false, 2.5);
    drawAcorn(ctx, 56, 20, 0.5, true, 2.5);
    // tie
    inked(ctx, (c) => roundRect(c, 30, 28, 36, 8, 4), WARM[0], 3);
    // stamped acorn
    fillPath(ctx, (c) => ellipse(c, 48, 62, 10, 12), rgba(WOOD[0], 0.25));
  });
}

// presents: kraft-paper boxes with an acorn print and a green leaf ribbon

/** [box base, box dark, ribbon base, ribbon dark] */
const JIM_PRESENT_SCHEMES: string[][] = [
  [WOOD[2], WOOD[1], PINE[2], PINE[1]],
  [mix(WOOD[3], WOOD[2], 0.4), WOOD[1], WARM[1], WARM[0]],
  [mix(WOOD[1], WARM[0], 0.25), WOOD[0], WARM[3], WARM[2]],
  [mix(PINE[1], WOOD[1], 0.35), PINE[0], WOOD[3], WOOD[2]],
];

function jimPresentBox(ctx: Ctx, sc: string[], open: boolean): void {
  const L = 28;
  const R = 132;
  const T = 82;
  const B = 150;
  const body = (c: Ctx) => roundRect(c, L, T, R - L, B - T, 6);
  inked(ctx, body, sc[1], 4);
  clipped(ctx, body, () => {
    fillPath(ctx, (c) => roundRect(c, L - 6, T - 6, R - L - 8, B - T + 6, 6), sc[0]);
    ctx.save();
    ctx.globalAlpha = 0.45;
    for (const [dx, dy] of [[44, 104], [112, 100], [52, 134], [114, 136]]) drawAcorn(ctx, dx, dy, 0.32, false, 1.2);
    ctx.restore();
    fillPath(ctx, (c) => c.rect(72, T, 16, B - T), sc[2]);
    fillPath(ctx, (c) => c.rect(84, T, 4, B - T), sc[3]);
    if (open) fillPath(ctx, (c) => c.rect(L, T, R - L, 10), mix(sc[1], INK, 0.45));
  });
  if (open) {
    inked(ctx, (c) => ellipse(c, 80, T + 2, 52, 9), mix(sc[1], INK, 0.55), 4);
    // nuts peeking out
    drawAcorn(ctx, 66, T - 6, 0.5, false, 2.4);
    drawAcorn(ctx, 92, T - 9, 0.55, true, 2.4);
  }
}

function leafBow(ctx: Ctx, x: number, y: number, rib: string, ribD: string): void {
  for (const d of [-1, 1]) {
    const leaf = (c: Ctx) => {
      c.moveTo(x, y);
      c.quadraticCurveTo(x + d * 16, y - 22, x + d * 32, y - 8);
      c.quadraticCurveTo(x + d * 18, y + 6, x, y);
      c.closePath();
    };
    inked(ctx, leaf, rib, 3);
    strokePath(ctx, (c) => { c.moveTo(x, y); c.quadraticCurveTo(x + d * 16, y - 8, x + d * 28, y - 8); }, ribD, 2);
  }
  drawAcorn(ctx, x, y - 4, 0.42, false, 2.4);
}

function jimPresentLid(ctx: Ctx, sc: string[]): void {
  const lid = (c: Ctx) => roundRect(c, -58, -24, 116, 26, 7);
  inked(ctx, lid, sc[1], 4);
  clipped(ctx, lid, () => {
    fillPath(ctx, (c) => roundRect(c, -62, -28, 116, 26, 7), sc[0]);
    fillPath(ctx, (c) => c.rect(-8, -24, 16, 26), sc[2]);
    fillPath(ctx, (c) => c.rect(4, -24, 4, 26), sc[3]);
    fillPath(ctx, (c) => c.rect(-58, -22, 116, 4), rgba(CREAM, 0.3));
  });
  leafBow(ctx, 0, -26, PINE[3], PINE[1]);
}

function jimPresentSheets(): SheetSpec[] {
  const out: SheetSpec[] = [];
  for (let p = 0; p < PRESENT_COLOURS; p++) {
    const sc = JIM_PRESENT_SCHEMES[p];
    out.push(makeSheet(presentKey(p), 160, 160, 9, (ctx, i) => {
      const rot = [0, -0.035, -0.13, 0.13, -0.08, 0, 0, 0, 0][i];
      const hop = [0, 1, 4, 6, 3, 0, 0, 0, 0][i];
      const sq = [1, 0.985, 1, 1, 1, 0.9, 1.04, 1, 1][i];
      groundShadow(ctx, 80, 152, 56 - hop, 7);
      if (i >= 5) softGlow(ctx, 80, 70, [0, 0, 0, 0, 0, 60, 80, 78, 70][i], WARM[3], [0, 0, 0, 0, 0, 0.45, 0.85, 0.75, 0.6][i]);
      ctx.save();
      ctx.translate(80, 150 - hop);
      ctx.rotate(rot);
      ctx.scale(2 - sq, sq);
      ctx.translate(-80, -150);
      jimPresentBox(ctx, sc, i >= 6);
      if (i <= 4) {
        ctx.save();
        ctx.translate(80, 84);
        jimPresentLid(ctx, sc);
        ctx.restore();
      }
      ctx.restore();
      if (i === 5) {
        ctx.save();
        ctx.translate(80, 66);
        ctx.rotate(-0.08);
        jimPresentLid(ctx, sc);
        ctx.restore();
      }
      if (i === 6) {
        ctx.save();
        ctx.translate(98, 34);
        ctx.rotate(0.38);
        jimPresentLid(ctx, sc);
        ctx.restore();
        for (const [x, y, s] of [[26, 60, 0.4], [136, 70, 0.35], [60, 22, 0.3]]) drawAcorn(ctx, x, y, s, false, 2);
      }
      if (i === 7) {
        ctx.save();
        ctx.translate(130, 16);
        ctx.rotate(0.95);
        ctx.scale(0.8, 0.8);
        jimPresentLid(ctx, sc);
        ctx.restore();
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI / 2 + (k - 2) * 0.55;
          sparkle(ctx, 80 + Math.cos(a) * 58, 78 + Math.sin(a) * 58, 8 - Math.abs(k - 2));
        }
      }
      if (i === 8) for (const [x, y, r] of [[48, 40, 6], [112, 34, 7], [80, 22, 5]]) sparkle(ctx, x, y, r, 0.9);
    }, 9));
  }
  return out;
}

// ================================================================ portraits

const PORTRAIT = 160;

function portraitDisc(ctx: Ctx, draw: () => void, bg: string = SNOW[0]): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const r = PORTRAIT / 2 - 6;
  const disc = (c: Ctx) => circle(c, PORTRAIT / 2, PORTRAIT / 2, r);
  inked(ctx, disc, bg, 4);
  clipped(ctx, disc, () => {
    fillPath(ctx, (c) => ellipse(c, PORTRAIT / 2 - 18, PORTRAIT / 2 - 22, 46, 38), SNOW[1]);
    draw();
  });
  strokePath(ctx, disc, INK, 4);
}

function drawJimPortrait(ctx: Ctx): void {
  portraitDisc(ctx, () => {
    ctx.save();
    ctx.translate(PORTRAIT / 2, PORTRAIT / 2 + 8);
    ctx.scale(1.25, 1.25);
    ctx.translate(-112, -86);
    drawJimPose(ctx, { ...jimPoses()[0], shadow: 0, eyes: 'open', mouth: 'grin' });
    ctx.restore();
  }, mix(SNOW[0], WOOD[3], 0.35));
}

function squirrelPortrait(hero: Exclude<HeroId, 'juniper'>): SheetSpec {
  return single(heroPortraitKey(hero), PORTRAIT, PORTRAIT, (ctx) => {
    portraitDisc(ctx, () => {
      const accent = hex(SCARF_COLOURS[0]);
      ctx.save();
      ctx.translate(PORTRAIT / 2, PORTRAIT / 2);
      ctx.scale(1.25, 1.25);
      ctx.translate(-100, -100);
      withBodyAcc(hero, accent, SQ({ mouth: 'grin', arms: [0.9, 1.8], acorn: true }), 96, 175, 1.25, ctx);
      ctx.restore();
    });
  });
}

/** Boot-time extras for Jim mode that never collide with normal keys (Jim's portrait, Nut-Market icons). */
export function buildJimExtras(): { sheets: SheetSpec[] } {
  return { sheets: [single(JIM_PORTRAIT_KEY, PORTRAIT, PORTRAIT, drawJimPortrait), stockIcons(), exchangeCast()] };
}

/** Nut-Market logos, 96x96 frames: 0 onion soup, 1 squirrel meat bagel, 2 sleepy peanuts, 3 spring trap, 4 squirrel healthcare. */
export const JIM_STOCK_ICONS = 'jim-stocks';

function stockIcons(): SheetSpec {
  return makeSheet(JIM_STOCK_ICONS, 96, 96, 17, (ctx, i) => {
    if (i >= 5) return exchangeIcon(ctx, i);
    groundShadow(ctx, 48, 88, 34, 5);
    if (i === 0) {
      // a can of onion soup with a red and white label and an onion on it
      const can = (c: Ctx) => roundRect(c, 22, 14, 52, 70, 8);
      inked(ctx, can, '#c9ced6', 3.5);
      clipped(ctx, can, () => {
        fillPath(ctx, (c) => c.rect(20, 26, 56, 26), '#d8352a');
        fillPath(ctx, (c) => c.rect(20, 52, 56, 22), '#f6f1e6');
      });
      strokePath(ctx, (c) => { c.moveTo(22, 26); c.lineTo(74, 26); c.moveTo(22, 74); c.lineTo(74, 74); }, INK, 2.5);
      inked(ctx, (c) => ellipse(c, 48, 14, 26, 5), '#e4e8ee', 3);
      const onion = (c: Ctx) => { c.moveTo(48, 46); c.bezierCurveTo(34, 50, 36, 70, 48, 70); c.bezierCurveTo(60, 70, 62, 50, 48, 46); c.closePath(); };
      inked(ctx, onion, '#e8b36a', 2.5);
      strokePath(ctx, (c) => { c.moveTo(48, 46); c.lineTo(48, 40); c.moveTo(48, 50); c.quadraticCurveTo(42, 60, 48, 69); }, '#8a5a2a', 2);
      ctx.fillStyle = '#fff8ea';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SOUP', 48, 39);
    } else if (i === 1) {
      // a bagel sandwich with a slab of (squirrel) meat and a tail poking out
      const tail = (c: Ctx) => { c.moveTo(70, 52); c.bezierCurveTo(92, 44, 94, 16, 76, 14); c.bezierCurveTo(84, 26, 78, 40, 64, 46); c.closePath(); };
      inked(ctx, tail, '#9a9aa6', 3);
      inked(ctx, (c) => ellipse(c, 46, 62, 36, 14), '#d79a52', 3.5);
      inked(ctx, (c) => ellipse(c, 46, 54, 37, 7), '#b5544a', 3);
      fillPath(ctx, (c) => ellipse(c, 46, 54, 36, 3), '#7fbf5a');
      inked(ctx, (c) => ellipse(c, 46, 42, 36, 16), '#e0a75e', 3.5);
      inked(ctx, (c) => ellipse(c, 46, 38, 9, 4), '#b07a3a', 2.5);
      for (const [x, y] of [[26, 34], [34, 46], [60, 32], [66, 44], [46, 50], [52, 28]] as [number, number][]) fillPath(ctx, (c) => ellipse(c, x, y, 2.4, 1.3, 0.4), '#fff4d6');
    } else if (i === 2) {
      // a sleepy peanut under a night-time green glow, with a moon and Zzz
      softGlow(ctx, 44, 54, 40, '#5fe0a0', 0.45);
      const nut = (c: Ctx) => {
        c.moveTo(30, 26);
        c.bezierCurveTo(14, 30, 16, 52, 30, 52);
        c.bezierCurveTo(22, 64, 30, 84, 46, 82);
        c.bezierCurveTo(64, 80, 66, 60, 52, 52);
        c.bezierCurveTo(60, 40, 52, 22, 30, 26);
        c.closePath();
      };
      inked(ctx, nut, '#d9a865', 3.5);
      for (const [x, y] of [[30, 36], [38, 44], [36, 66], [46, 72], [50, 62]] as [number, number][]) fillPath(ctx, (c) => circle(c, x, y, 1.8), '#b07e45');
      // closed sleepy eyes
      strokePath(ctx, (c) => { c.moveTo(28, 60); c.quadraticCurveTo(32, 63, 36, 60); c.moveTo(42, 62); c.quadraticCurveTo(46, 65, 50, 62); }, INK, 2.5);
      // crescent moon: a disc with a bite taken out of it
      fillPath(ctx, (c) => circle(c, 72, 22, 12), '#f4e27a');
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      fillPath(ctx, (c) => circle(c, 79, 16, 11), '#000');
      ctx.restore();
      ctx.fillStyle = '#1f6f4a';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('Z', 60, 50);
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('z', 72, 42);
    } else if (i === 3) {
      // a spring trap: wooden base, steel bar and coil, a peanut on the trigger
      inked(ctx, (c) => roundRect(c, 10, 52, 76, 28, 5), '#c48a4a', 3.5);
      strokePath(ctx, (c) => { c.moveTo(16, 62); c.lineTo(80, 62); c.moveTo(16, 71); c.lineTo(80, 71); }, rgba('#7a4d22', 0.5), 2);
      strokePath(ctx, (c) => { c.moveTo(22, 56); c.lineTo(22, 30); c.lineTo(74, 30); c.lineTo(74, 56); }, INK, 7);
      strokePath(ctx, (c) => { c.moveTo(22, 56); c.lineTo(22, 30); c.lineTo(74, 30); c.lineTo(74, 56); }, '#c3c9d3', 3.5);
      for (let k = 0; k < 4; k++) inked(ctx, (c) => ellipse(c, 40 + k * 5, 56, 3, 6), '#9aa3b0', 2);
      inked(ctx, (c) => roundRect(c, 56, 54, 16, 6, 2), '#e9c46a', 2);
      inked(ctx, (c) => ellipse(c, 64, 50, 7, 4.5), '#d9a865', 2.5);
    } else {
      // squirrel healthcare: a first-aid shield with a red cross and a little tail
      const tail = (c: Ctx) => { c.moveTo(68, 70); c.bezierCurveTo(94, 64, 94, 30, 74, 28); c.bezierCurveTo(84, 42, 80, 56, 64, 62); c.closePath(); };
      inked(ctx, tail, '#c8642c', 3);
      const shield = (c: Ctx) => { c.moveTo(16, 18); c.lineTo(72, 18); c.lineTo(72, 50); c.quadraticCurveTo(72, 74, 44, 84); c.quadraticCurveTo(16, 74, 16, 50); c.closePath(); };
      inked(ctx, shield, '#fbfbfd', 3.5);
      fillPath(ctx, (c) => { c.rect(38, 28, 12, 40); c.rect(24, 42, 40, 12); }, '#d8352a');
      strokePath(ctx, (c) => { c.moveTo(38, 28); c.lineTo(50, 28); c.lineTo(50, 42); c.lineTo(64, 42); c.lineTo(64, 54); c.lineTo(50, 54); c.lineTo(50, 68); c.lineTo(38, 68); c.lineTo(38, 54); c.lineTo(24, 54); c.lineTo(24, 42); c.lineTo(38, 42); c.closePath(); }, INK, 2);
    }
  });
}


/** The trading-post interior with jars of nuts (and a nut on the counter) instead of gems. */
function jimShopBg(): SheetSpec {
  // the big one on the counter is a golden acorn; the jars hold plain ones
  return buildShopBg((ctx, x, y, s, _ramp, lw) => drawAcorn(ctx, x, s >= 0.5 ? y - 8 : y, s * 1.6, s >= 0.5, lw));
}

/** Marlow's trail stall with acorns painted over its gem emblem, sign and jar (same key and size). */
function jimStall(): SheetSpec {
  const base = buildStall().canvas;
  return single(TEX2.stall, 300, 280, (ctx) => {
    ctx.drawImage(base, 0, 0);
    // counter emblem
    inked(ctx, (c) => circle(c, 150, 224, 24), WOOD[3], 3.5);
    drawAcorn(ctx, 150, 222, 0.85, false, 2.5);
    // sign on the awning
    fillPath(ctx, (c) => roundRect(c, 128, 3, 44, 21, 4), WOOD[1]);
    drawAcorn(ctx, 150, 13, 0.42, true, 1.8);
    // jar of nuts instead of gems
    const jar = (c: Ctx) => roundRect(c, 196, 122, 34, 40, 8);
    inked(ctx, jar, rgba(ICE[3], 0.6), 3);
    clipped(ctx, jar, () => {
      drawAcorn(ctx, 206, 150, 0.32, false, 1.5);
      drawAcorn(ctx, 221, 152, 0.32, false, 1.5);
      drawAcorn(ctx, 213, 137, 0.32, true, 1.5);
      fillPath(ctx, (c) => c.rect(200, 126, 5, 30), rgba(CREAM, 0.6));
    });
    inked(ctx, (c) => roundRect(c, 194, 116, 38, 9, 3), WOOD[1], 2.5);
  });
}


// ---------- Jim's hot sauce cosmetics (replace the five hats; same 96x96 hat space: skull centre at
// (48, 96), radius 30, crown at y 66, facing right)

const HHX = 48;
const HHY = 96;
const SAUCE_RED = '#d8352a';
const SAUCE_RED_D = '#9c1f1a';
const STEM = '#4f9a3c';

/** A little chili pepper from (x, y) (stem end) pointing along angle a, len px long. */
function drawChili(ctx: Ctx, x: number, y: number, len: number, a: number, col: string, colD: string, lw = 2.5): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const w = len * 0.26;
  const pod = (c: Ctx) => {
    c.moveTo(0, -w);
    c.bezierCurveTo(len * 0.5, -w * 1.1, len * 0.85, -w * 0.4, len, w * 0.6);
    c.bezierCurveTo(len * 0.7, w * 0.6, len * 0.4, w * 1.1, 0, w);
    c.closePath();
  };
  inked(ctx, pod, col, lw);
  fillPath(ctx, (c) => ellipse(c, len * 0.35, -w * 0.35, len * 0.2, w * 0.22), rgba(CREAM, 0.55));
  void colD;
  inked(ctx, (c) => roundRect(c, -len * 0.18, -w * 0.7, len * 0.22, w * 1.4, 2), STEM, lw * 0.8);
  strokePath(ctx, (c) => { c.moveTo(-len * 0.15, 0); c.quadraticCurveTo(-len * 0.32, -w * 0.6, -len * 0.36, -w * 1.4); }, STEM, 2.4);
  ctx.restore();
}

/** A hot sauce bottle standing on the crown (novelty hat). */
function sauceBottle(ctx: Ctx, glass: string, glassD: string, cap: string, label: string): void {
  const bx = HHX + 2;
  const base = HHY - 30;
  ctx.save();
  ctx.translate(bx, base);
  ctx.scale(0.8, 0.8);
  ctx.translate(-bx, -base);
  const body = (c: Ctx) => {
    c.moveTo(bx - 15, base + 2);
    c.lineTo(bx - 15, base - 30);
    c.quadraticCurveTo(bx - 15, base - 40, bx - 6, base - 46);
    c.lineTo(bx - 6, base - 62);
    c.lineTo(bx + 6, base - 62);
    c.lineTo(bx + 6, base - 46);
    c.quadraticCurveTo(bx + 15, base - 40, bx + 15, base - 30);
    c.lineTo(bx + 15, base + 2);
    c.closePath();
  };
  inked(ctx, body, glass, 3.5);
  clipped(ctx, body, () => {
    fillPath(ctx, (c) => c.rect(bx + 6, base - 64, 12, 70), rgba(glassD, 0.5));
    fillPath(ctx, (c) => c.rect(bx - 11, base - 40, 4, 38), rgba(CREAM, 0.5));
  });
  inked(ctx, (c) => roundRect(c, bx - 12, base - 26, 24, 20, 3), label, 2.5);
  drawChili(ctx, bx - 7, base - 18, 15, 0.25, SAUCE_RED, SAUCE_RED_D, 1.8);
  inked(ctx, (c) => roundRect(c, bx - 8, base - 72, 16, 12, 3), cap, 3);
  // little elastic strap so it stays on
  ctx.restore();
  strokePath(ctx, (c) => { c.moveTo(bx - 12, base); c.quadraticCurveTo(HHX - 30, HHY - 14, HHX - 22, HHY - 4); }, rgba(INK, 0.6), 2);
}

const JIM_HATS: ((ctx: Ctx) => void)[] = [
  // 0 chili beanie: red knit dome with a green pepper stem on top
  (ctx) => {
    const dome = (c: Ctx) => {
      c.moveTo(HHX - 30, HHY - 24);
      c.bezierCurveTo(HHX - 32, HHY - 66, HHX + 30, HHY - 70, HHX + 32, HHY - 22);
      c.closePath();
    };
    inked(ctx, dome, SAUCE_RED, 3.5);
    clipped(ctx, dome, () => {
      fillPath(ctx, (c) => ellipse(c, HHX + 18, HHY - 30, 16, 30), rgba(SAUCE_RED_D, 0.5));
      strokePath(ctx, (c) => {
        for (let k = -2; k <= 2; k++) {
          c.moveTo(HHX + k * 11, HHY - 22);
          c.quadraticCurveTo(HHX + k * 8, HHY - 44, HHX + k * 4, HHY - 62);
        }
      }, rgba(SAUCE_RED_D, 0.8), 1.6);
    });
    inked(ctx, (c) => roundRect(c, HHX - 32, HHY - 28, 66, 12, 6), SAUCE_RED_D, 3);
    inked(ctx, (c) => roundRect(c, HHX - 4, HHY - 74, 9, 12, 3), STEM, 3);
    strokePath(ctx, (c) => { c.moveTo(HHX, HHY - 72); c.quadraticCurveTo(HHX - 8, HHY - 84, HHX - 2, HHY - 90); }, INK, 6);
    strokePath(ctx, (c) => { c.moveTo(HHX, HHY - 72); c.quadraticCurveTo(HHX - 8, HHY - 84, HHX - 2, HHY - 90); }, STEM, 3);
  },
  // 1 hot sauce cap: dark ball cap, flame badge, brim to the front (right)
  (ctx) => {
    const crown = (c: Ctx) => {
      c.moveTo(HHX - 29, HHY - 24);
      c.bezierCurveTo(HHX - 30, HHY - 64, HHX + 28, HHY - 66, HHX + 30, HHY - 26);
      c.closePath();
    };
    const brim = (c: Ctx) => {
      c.moveTo(HHX + 18, HHY - 28);
      c.quadraticCurveTo(HHX + 44, HHY - 30, HHX + 48, HHY - 22);
      c.quadraticCurveTo(HHX + 34, HHY - 18, HHX + 14, HHY - 22);
      c.closePath();
    };
    inked(ctx, brim, '#2b2f45', 3.5);
    inked(ctx, crown, '#353a58', 3.5);
    clipped(ctx, crown, () => fillPath(ctx, (c) => c.rect(HHX - 34, HHY - 30, 70, 6), '#23263a'));
    inked(ctx, (c) => circle(c, HHX - 2, HHY - 64, 4), '#23263a', 2);
    // flame badge
    const flame = (c: Ctx) => {
      c.moveTo(HHX + 6, HHY - 32);
      c.bezierCurveTo(HHX - 8, HHY - 34, HHX - 6, HHY - 46, HHX + 2, HHY - 56);
      c.bezierCurveTo(HHX + 2, HHY - 48, HHX + 8, HHY - 48, HHX + 10, HHY - 52);
      c.bezierCurveTo(HHX + 18, HHY - 44, HHX + 16, HHY - 34, HHX + 6, HHY - 32);
      c.closePath();
    };
    inked(ctx, flame, '#ff8a1f', 2.5);
    fillPath(ctx, (c) => ellipse(c, HHX + 6, HHY - 38, 4, 5), '#ffd84a');
  },
  // 2 sauce bottle hat: a big red hot sauce bottle with a white label
  (ctx) => sauceBottle(ctx, SAUCE_RED, SAUCE_RED_D, STEM, '#fff6e6'),
  // 3 pepper crown: a ring of chili peppers around the crown
  (ctx) => {
    strokePath(ctx, (c) => ellipse(c, HHX, HHY - 34, 30, 7), INK, 7);
    strokePath(ctx, (c) => ellipse(c, HHX, HHY - 34, 30, 7), '#c79a3a', 3.5);
    const cols: [string, string][] = [[SAUCE_RED, SAUCE_RED_D], ['#f2b62c', '#b07a14'], [STEM, '#2f6b26'], ['#ff7a1f', '#b84d0c'], [SAUCE_RED, SAUCE_RED_D]];
    cols.forEach(([c1, c2], k) => {
      const x = HHX - 24 + k * 12;
      drawChili(ctx, x, HHY - 52, 20, Math.PI / 2 + (k - 2) * 0.12, c1, c2, 2.2);
    });
  },
  // 4 golden sauce: the legendary golden bottle, with a sparkle
  (ctx) => {
    sauceBottle(ctx, '#f2c23a', '#b8871c', SAUCE_RED, '#fff6e6');
    sparkle(ctx, HHX + 26, HHY - 86, 6);
    sparkle(ctx, HHX - 20, HHY - 76, 4);
  },
];

function jimHatSheets(): SheetSpec[] {
  return Array.from({ length: HAT_COUNT }, (_, i) => single(hatKey(i), 96, 96, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    JIM_HATS[i](ctx);
  }));
}


// ---------- Marlow's shelf, Jim edition: a tin of herring (cocoa's slot) and a shotgun (the ice chisel's)

const TIN = '#c9ced8';
const TIN_D = '#8b93a3';
const TIN_L = '#eef1f6';

function herringTin(): SheetSpec {
  return single(toolKey('cocoa'), 128, 128, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    groundShadow(ctx, 64, 116, 50, 7);
    // the tin: a rounded rectangle seen from above at an angle, with a deep side
    const side = (c: Ctx) => roundRect(c, 12, 60, 104, 50, 20);
    inked(ctx, side, TIN_D, 4);
    const top = (c: Ctx) => roundRect(c, 12, 46, 104, 46, 20);
    inked(ctx, top, TIN, 4);
    // label band on the side
    clipped(ctx, side, () => {
      fillPath(ctx, (c) => c.rect(10, 88, 110, 22), '#2f5fa8');
      fillPath(ctx, (c) => c.rect(10, 88, 110, 4), '#f2c23a');
    });
    // fish in the open tin (lid peeled back)
    clipped(ctx, (c) => roundRect(c, 18, 52, 92, 34, 15), () => {
      fillPath(ctx, (c) => c.rect(14, 50, 100, 40), '#6e4a2c');
      for (const [y, d] of [[60, 0], [70, 6], [80, -4]] as [number, number][]) {
        const fish = (c: Ctx) => {
          c.moveTo(22 + d, y);
          c.quadraticCurveTo(60 + d, y - 9, 96 + d, y);
          c.lineTo(108 + d, y - 6);
          c.lineTo(106 + d, y + 6);
          c.lineTo(96 + d, y + 2);
          c.quadraticCurveTo(60 + d, y + 9, 22 + d, y);
          c.closePath();
        };
        inked(ctx, fish, '#b9c4cf', 2);
        fillPath(ctx, (c) => ellipse(c, 56 + d, y - 2, 22, 2.2), '#e9eef3');
        fillPath(ctx, (c) => circle(c, 30 + d, y - 1, 1.8), INK);
      }
    });
    // peeled lid curling up behind
    const lid = (c: Ctx) => {
      c.moveTo(20, 50);
      c.bezierCurveTo(24, 16, 90, 6, 112, 24);
      c.bezierCurveTo(100, 30, 60, 34, 34, 50);
      c.closePath();
    };
    inked(ctx, lid, TIN_L, 3.5);
    strokePath(ctx, (c) => { c.moveTo(36, 40); c.quadraticCurveTo(70, 22, 104, 24); }, rgba(TIN_D, 0.7), 2);
    inked(ctx, (c) => ellipse(c, 108, 22, 7, 5), TIN, 2.5);
  });
}

function shotgun(): SheetSpec {
  return single(toolKey('iceChisel'), 128, 128, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    groundShadow(ctx, 64, 118, 52, 6);
    ctx.save();
    ctx.translate(64, 66);
    ctx.rotate(-0.55);
    // wooden stock and fore-end
    const stock = (c: Ctx) => {
      c.moveTo(-58, 6);
      c.lineTo(-58, -12);
      c.quadraticCurveTo(-40, -12, -22, -6);
      c.lineTo(-6, -6);
      c.lineTo(-6, 8);
      c.lineTo(-20, 8);
      c.quadraticCurveTo(-36, 16, -58, 6);
      c.closePath();
    };
    inked(ctx, stock, WOOD[2], 3.5);
    fillPath(ctx, (c) => ellipse(c, -40, -4, 12, 2.5), rgba(CREAM, 0.4));
    // receiver
    inked(ctx, (c) => roundRect(c, -8, -9, 20, 17, 3), '#6f7684', 3);
    // twin barrels
    inked(ctx, (c) => roundRect(c, 10, -9, 54, 7, 3), '#4a505c', 3);
    inked(ctx, (c) => roundRect(c, 10, -2, 54, 7, 3), '#5c6370', 3);
    inked(ctx, (c) => roundRect(c, 14, 4, 26, 7, 3), WOOD[1], 2.5);
    // trigger and guard
    strokePath(ctx, (c) => { c.moveTo(-2, 8); c.quadraticCurveTo(2, 18, 10, 10); }, INK, 3);
    strokePath(ctx, (c) => { c.moveTo(2, 8); c.lineTo(4, 13); }, INK, 2.5);
    // muzzle flash
    fillPath(ctx, (c) => poly(c, [64, -4, 78, -14, 74, -3, 88, 0, 74, 4, 78, 13]), '#ffd84a');
    fillPath(ctx, (c) => poly(c, [64, -2, 72, -6, 70, 0, 72, 5]), '#ff8a1f');
    ctx.restore();
    // ice chips flying off (it blasts ice walls)
    for (const [x, y, sz, a] of [[112, 14, 6, 0.3], [120, 30, 4, -0.5], [104, 6, 4, 1]] as [number, number, number, number][]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      inked(ctx, (c) => poly(c, [-sz, sz * 0.4, -sz * 0.2, -sz, sz, -sz * 0.2, sz * 0.4, sz]), ICE[2], 2);
      ctx.restore();
    }
  });
}

// ---------- the camp sled, Jim edition: Jim's own blue 2010 Camaro SS (320x220, empty / loaded with lit lanterns)
// Drawn in a front three-quarter view traced from Keith's photo of the real car: every coordinate below
// is in that photo's 1280x960 frame and camaroSheet() scales it into the sprite. Three flat planes
// (hood on top, the angry front face, the long side) plus the 5th-gen tells: slit headlights inside a
// wide black grille with the gold bowtie, the bright brow over them, twin white hood stripes, the hood
// vent, a low chopped roof with slit side windows, the gills ahead of the rear wheel, the rear haunch,
// silver five-spoke rims with red calipers, round fog lights and the amber corner marker.

const CAM_K = 0.27; // photo px -> sprite px
const CAM = {
  body: '#177fc6',
  bodyD: '#135d9c',
  bodyDD: '#10447a',
  bodyL: '#22a9e3',
  glint: '#8fe4ff',
  hood: '#1566a8',
  stripe: '#f1efe8',
  stripeD: '#b9bfcc',
  glass: '#1c2433',
  glassL: '#4c6680',
  black: '#191b26',
  blackL: '#3a3f52',
  rim: '#d5d8de',
  rimD: '#9aa0ad',
  tire: '#25262e',
  tireL: '#3b3c47',
  red: '#d8352a',
  gold: '#e9b949',
  goldD: '#a8781f',
  amber: '#ff9a2a',
};

/** Ellipse sample point: angle a on an ellipse (cx, cy, rx, ry) scaled by f. */
function ellPt(cx: number, cy: number, rx: number, ry: number, a: number, f: number): [number, number] {
  return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f];
}

/** Tyre (sidewall ellipse + tread crescent on the far side) and five-spoke rim in perspective. */
function camWheel(ctx: Ctx, u: number, cx: number, cy: number, rx: number, ry: number, tread: number, caliperA: number): void {
  // tyre: tread crescent first, then the sidewall over it
  const trx = rx * 1.28;
  const tryy = ry * 1.28;
  inked(ctx, (c) => ellipse(c, cx + tread, cy + 2, trx, tryy), CAM.tire, 4 * u);
  strokePath(ctx, (c) => {
    for (let k = -4; k <= 4; k++) {
      const a = k * 0.28;
      const [x0, y0] = ellPt(cx + tread, cy + 2, trx, tryy, a, 0.82);
      const [x1, y1] = ellPt(cx + tread, cy + 2, trx, tryy, a, 0.97);
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
    }
  }, CAM.tireL, 2 * u);
  inked(ctx, (c) => ellipse(c, cx, cy, trx, tryy), CAM.tire, 2.5 * u);
  strokePath(ctx, (c) => ellipse(c, cx, cy, rx * 1.12, ry * 1.12), CAM.tireL, 2 * u);
  // rim face
  const rimP = (c: Ctx) => ellipse(c, cx, cy, rx, ry);
  inked(ctx, rimP, CAM.rim, 2.5 * u);
  clipped(ctx, rimP, () => {
    // the five openings between the broad spokes (one shows the red brake caliper)
    for (let k = 0; k < 5; k++) {
      const mid = -Math.PI / 2 + ((k + 0.5) * TAU) / 5;
      const pts: number[] = [];
      for (let t = 0; t <= 8; t++) pts.push(...ellPt(cx, cy, rx, ry, mid + lerp(-0.42, 0.42, t / 8), 0.84));
      pts.push(...ellPt(cx, cy, rx, ry, mid + 0.12, 0.36), ...ellPt(cx, cy, rx, ry, mid - 0.12, 0.36));
      fillPath(ctx, (c) => smoothClosed(c, pts), CAM.black);
      if (caliperA >= 0 && Math.abs(Math.atan2(Math.sin(mid - caliperA), Math.cos(mid - caliperA))) < 0.65) {
        const [kx, ky] = ellPt(cx, cy, rx, ry, mid, 0.64);
        fillPath(ctx, (c) => ellipse(c, kx, ky, rx * 0.16, ry * 0.15), CAM.red);
      }
      // the groove down the middle of each spoke
      const sa = mid + TAU / 10;
      const [g0x, g0y] = ellPt(cx, cy, rx, ry, sa, 0.3);
      const [g1x, g1y] = ellPt(cx, cy, rx, ry, sa, 0.8);
      strokePath(ctx, (c) => { c.moveTo(g0x, g0y); c.lineTo(g1x, g1y); }, CAM.rimD, 1.6 * u);
    }
    // the lip, darker on the dished far side
    strokePath(ctx, (c) => ellipse(c, cx, cy, rx * 0.95, ry * 0.95), CAM.rimD, 2.4 * u);
  });
  inked(ctx, (c) => ellipse(c, cx, cy, rx * 0.26, ry * 0.26), CAM.rim, 1.5 * u);
  fillPath(ctx, (c) => ellipse(c, cx, cy, rx * 0.1, ry * 0.1), CAM.rimD);
}

function drawCamaro(ctx: Ctx, loaded: boolean): void {
  const u = 1 / CAM_K; // one sprite pixel, in photo units
  // ---- wheel wells and wheels (the body's arches cover their tops)
  fillPath(ctx, (c) => ellipse(c, 108, 560, 52, 104), CAM.black);
  fillPath(ctx, (c) => ellipse(c, 480, 690, 82, 140), CAM.black);
  camWheel(ctx, u, 100, 580, 30, 80, 14, -1);
  camWheel(ctx, u, 470, 708, 52, 108, 16, 0.3);

  // ---- body silhouette
  const body = (c: Ctx) => {
    c.moveTo(64, 530);
    c.lineTo(61, 456);
    c.quadraticCurveTo(62, 420, 76, 408);
    c.lineTo(92, 388);
    c.lineTo(172, 378);
    c.quadraticCurveTo(208, 338, 240, 316);
    c.quadraticCurveTo(250, 309, 264, 308);
    c.lineTo(500, 302);
    c.quadraticCurveTo(610, 304, 650, 314);
    c.quadraticCurveTo(684, 320, 704, 328);
    c.lineTo(800, 393);
    c.lineTo(846, 440);
    c.quadraticCurveTo(960, 446, 1040, 468);
    c.quadraticCurveTo(1112, 492, 1136, 526);
    c.quadraticCurveTo(1158, 560, 1158, 600);
    c.lineTo(1156, 708);
    c.quadraticCurveTo(1164, 728, 1150, 744);
    c.lineTo(1000, 780);
    c.lineTo(860, 802);
    c.lineTo(700, 818);
    c.quadraticCurveTo(600, 828, 568, 814);
    c.lineTo(562, 790);
    c.quadraticCurveTo(566, 640, 542, 600);
    c.quadraticCurveTo(512, 558, 470, 558);
    c.quadraticCurveTo(422, 560, 408, 612);
    c.lineTo(404, 768);
    c.lineTo(200, 692);
    c.lineTo(162, 672);
    c.quadraticCurveTo(158, 520, 126, 478);
    c.quadraticCurveTo(80, 460, 64, 530);
    c.closePath();
  };
  inked(ctx, body, CAM.body, 4 * u);

  // the three planes
  const hood = (c: Ctx) => {
    c.moveTo(430, 446);
    c.quadraticCurveTo(640, 424, 846, 440);
    c.quadraticCurveTo(960, 446, 1040, 468);
    c.quadraticCurveTo(1112, 492, 1132, 520);
    c.lineTo(1000, 540);
    c.lineTo(856, 550);
    c.lineTo(720, 536);
    c.lineTo(600, 526);
    c.quadraticCurveTo(520, 484, 430, 446);
    c.closePath();
  };
  const front = (c: Ctx) => {
    c.moveTo(600, 526);
    c.lineTo(720, 536);
    c.lineTo(856, 550);
    c.lineTo(1000, 540);
    c.lineTo(1132, 520);
    c.quadraticCurveTo(1158, 560, 1158, 600);
    c.lineTo(1156, 708);
    c.quadraticCurveTo(1164, 728, 1150, 744);
    c.lineTo(1000, 780);
    c.lineTo(860, 802);
    c.lineTo(700, 818);
    c.lineTo(606, 822);
    c.lineTo(608, 700);
    c.quadraticCurveTo(606, 580, 600, 526);
    c.closePath();
  };
  clipped(ctx, body, () => {
    // side: darker lower body and rocker, bright shoulder under the windows, rear haunch
    fillPath(ctx, (c) => poly(c, [40, 600, 420, 690, 420, 900, 40, 900]), CAM.bodyD);
    fillPath(ctx, (c) => poly(c, [150, 660, 420, 748, 420, 900, 150, 900]), CAM.bodyDD);
    fillPath(ctx, (c) => {
      c.moveTo(60, 430);
      c.quadraticCurveTo(120, 404, 196, 402);
      c.lineTo(400, 442);
      c.lineTo(404, 462);
      c.quadraticCurveTo(300, 446, 200, 432);
      c.quadraticCurveTo(120, 430, 60, 456);
      c.closePath();
    }, CAM.bodyL);
    // haunch crease over the rear wheel
    strokePath(ctx, (c) => {
      c.moveTo(66, 470);
      c.quadraticCurveTo(140, 440, 210, 470);
    }, rgba(CAM.bodyDD, 0.55), 3 * u);
    // front fender top highlight, running into the corner
    fillPath(ctx, (c) => {
      c.moveTo(440, 470);
      c.quadraticCurveTo(540, 500, 596, 540);
      c.lineTo(600, 580);
      c.quadraticCurveTo(530, 520, 440, 490);
      c.closePath();
    }, CAM.bodyL);
    // top plane
    fillPath(ctx, hood, CAM.hood);
    fillPath(ctx, (c) => {
      c.moveTo(980, 470);
      c.quadraticCurveTo(1080, 488, 1120, 516);
      c.lineTo(1080, 522);
      c.quadraticCurveTo(1040, 494, 980, 482);
      c.closePath();
    }, rgba(CAM.glint, 0.35));
    // front plane
    fillPath(ctx, front, CAM.bodyD);
    // brow over the grille, the band under it and the splitter lip: the bright cyan tells of the photo
    fillPath(ctx, (c) => poly(c, [604, 540, 720, 548, 856, 562, 1000, 552, 1136, 532, 1146, 552, 1000, 566, 846, 584, 640, 574, 606, 566]), CAM.bodyL);
    fillPath(ctx, (c) => poly(c, [640, 640, 860, 652, 900, 646, 1000, 630, 1140, 606, 1144, 620, 1000, 646, 860, 668, 650, 660]), CAM.bodyL);
    fillPath(ctx, (c) => poly(c, [600, 764, 860, 770, 1000, 752, 1150, 728, 1150, 744, 1000, 780, 860, 800, 600, 812]), CAM.bodyL);
    fillPath(ctx, (c) => poly(c, [600, 800, 860, 794, 1000, 772, 1152, 742, 1152, 760, 600, 830]), CAM.bodyDD);
  });
  // plane edges
  strokePath(ctx, (c) => {
    c.moveTo(430, 446);
    c.quadraticCurveTo(520, 484, 600, 526);
    c.lineTo(720, 536);
    c.lineTo(856, 550);
    c.lineTo(1000, 540);
    c.lineTo(1132, 520);
    c.moveTo(600, 526);
    c.quadraticCurveTo(606, 580, 608, 700);
    c.lineTo(606, 820);
  }, INK, 2.5 * u);

  // ---- twin white hood stripes (pinstriped, tapering toward the nose)
  const stripeL = (c: Ctx) => {
    c.moveTo(556, 444);
    c.quadraticCurveTo(640, 426, 728, 428);
    c.quadraticCurveTo(840, 470, 912, 524);
    c.lineTo(900, 532);
    c.quadraticCurveTo(780, 528, 690, 500);
    c.quadraticCurveTo(600, 470, 556, 444);
    c.closePath();
  };
  const stripeR = (c: Ctx) => {
    c.moveTo(748, 428);
    c.quadraticCurveTo(810, 432, 852, 442);
    c.quadraticCurveTo(950, 470, 1004, 512);
    c.lineTo(992, 526);
    c.lineTo(944, 530);
    c.quadraticCurveTo(870, 474, 748, 428);
    c.closePath();
  };
  for (const s of [stripeL, stripeR]) {
    inked(ctx, s, CAM.stripe, 1.6 * u, CAM.stripeD);
    strokePath(ctx, s, CAM.bodyDD, 0.9 * u);
  }
  // hood vent at the nose
  inked(ctx, (c) => poly(c, [860, 540, 1006, 530, 1022, 544, 868, 556]), CAM.black, 1.5 * u);

  // ---- greenhouse: windshield, slit side windows, pillars
  const shield = (c: Ctx) => {
    c.moveTo(382, 328);
    c.quadraticCurveTo(540, 314, 696, 334);
    c.lineTo(790, 398);
    c.lineTo(834, 438);
    c.quadraticCurveTo(640, 422, 434, 444);
    c.quadraticCurveTo(404, 380, 382, 328);
    c.closePath();
  };
  const side = (c: Ctx) => {
    c.moveTo(194, 390);
    c.quadraticCurveTo(212, 352, 244, 336);
    c.lineTo(330, 330);
    c.quadraticCurveTo(352, 332, 362, 352);
    c.lineTo(398, 436);
    c.lineTo(198, 402);
    c.closePath();
  };
  for (const g of [shield, side]) {
    inked(ctx, g, loaded ? '#4a3a32' : CAM.glass, 2.5 * u);
    clipped(ctx, g, () => {
      if (loaded) softGlow(ctx, 520, 400, 260, WARM[3], 0.75);
      fillPath(ctx, (c) => poly(c, [430, 330, 520, 322, 470, 440, 400, 444]), rgba(CAM.glassL, 0.55));
      fillPath(ctx, (c) => poly(c, [560, 320, 600, 320, 540, 436, 510, 438]), rgba(CAM.glassL, 0.35));
      fillPath(ctx, (c) => poly(c, [260, 334, 300, 332, 250, 400, 222, 396]), rgba(CAM.glassL, 0.5));
    });
  }
  // quarter-glass divider and the chrome around the side glass
  strokePath(ctx, (c) => { c.moveTo(244, 338); c.lineTo(226, 398); }, CAM.black, 3 * u);
  strokePath(ctx, (c) => {
    c.moveTo(196, 392);
    c.quadraticCurveTo(214, 354, 246, 338);
    c.lineTo(330, 332);
    c.quadraticCurveTo(350, 334, 360, 354);
  }, rgba(CAM.rim, 0.8), 1.4 * u);
  // roof glint
  strokePath(ctx, (c) => { c.moveTo(280, 314); c.quadraticCurveTo(450, 306, 600, 312); }, rgba(CAM.glint, 0.6), 2.5 * u);

  // ---- side details: door seams, handle, gills, badges
  strokePath(ctx, (c) => {
    c.moveTo(398, 446);
    c.quadraticCurveTo(410, 540, 408, 620);
    c.moveTo(190, 404);
    c.quadraticCurveTo(186, 560, 196, 684);
  }, rgba(INK, 0.55), 1.8 * u);
  inked(ctx, (c) => roundRect(c, 196, 452, 22, 12, 5), CAM.bodyDD, 1.3 * u);
  // gills ahead of the rear wheel
  ctx.save();
  ctx.translate(154, 528);
  ctx.rotate(-0.24);
  inked(ctx, (c) => roundRect(c, -12, -50, 24, 100, 8), CAM.bodyDD, 1.5 * u);
  strokePath(ctx, (c) => {
    for (const x of [-5, 0, 5]) { c.moveTo(x, -42); c.lineTo(x, 42); }
  }, CAM.black, 2.2 * u);
  ctx.restore();
  // "Camaro" script and the red SS badge on the fender
  strokePath(ctx, (c) => { c.moveTo(350, 552); c.quadraticCurveTo(370, 548, 392, 556); }, CAM.rim, 1.6 * u);
  fillPath(ctx, (c) => roundRect(c, 362, 562, 22, 11, 3), CAM.red);

  // ---- front face: grille with slit headlights, bowtie, intake, fog lights, marker
  const grille = (c: Ctx) => {
    c.moveTo(640, 572);
    c.lineTo(830, 584);
    c.lineTo(1000, 568);
    c.lineTo(1144, 548);
    c.quadraticCurveTo(1152, 572, 1142, 600);
    c.lineTo(1000, 626);
    c.lineTo(860, 648);
    c.lineTo(700, 634);
    c.quadraticCurveTo(642, 628, 634, 596);
    c.quadraticCurveTo(632, 576, 640, 572);
    c.closePath();
  };
  inked(ctx, grille, CAM.black, 2.5 * u);
  clipped(ctx, grille, () => {
    // grille: one bright horizontal bar and faint dividers
    strokePath(ctx, (c) => {
      for (const x of [790, 830, 900, 1040]) {
        const t = x < 860 ? 0 : (x - 860) / 280;
        c.moveTo(x, 588 - t * 26);
        c.lineTo(x - 4, 646 - t * 36);
      }
    }, CAM.blackL, 1.8 * u);
    strokePath(ctx, (c) => { c.moveTo(748, 608); c.lineTo(860, 616); c.lineTo(1078, 590); }, '#5a6178', 2.6 * u);
    // headlights: smoked slits at each end of the grille, each with its projector ring and a thin halo
    for (const [x0, x1, top0, top1, bot0, bot1, px, py, pr] of [
      [600, 746, 560, 586, 640, 642, 686, 598, 16],
      [1076, 1160, 566, 540, 606, 590, 1104, 570, 11],
    ] as number[][]) {
      const lens = (c: Ctx) => poly(c, [x0, top0, x1, top1, x1, bot1, x0, bot0]);
      fillPath(ctx, lens, '#353d50');
      strokePath(ctx, (c) => { c.moveTo(x0 === 600 ? x1 : x0, x0 === 600 ? top1 + 2 : top0 + 2); c.lineTo(x0 === 600 ? x1 : x0, x0 === 600 ? bot1 : bot0); }, CAM.black, 2.5 * u);
      // headlights come on once the camp is lit
      if (loaded) softGlow(ctx, px, py, pr * 3, WARM[4], 0.7);
      fillPath(ctx, (c) => ellipse(c, px, py, pr * 1.15, pr), loaded ? WARM[4] : '#55627a');
      strokePath(ctx, (c) => ellipse(c, px, py, pr * 1.15, pr), loaded ? CREAM : '#a9c7e6', 1.6 * u);
      fillPath(ctx, (c) => ellipse(c, px - pr * 0.3, py - pr * 0.3, pr * 0.3, pr * 0.25), rgba(CREAM, 0.8));
    }
  });
  // bowtie
  const bow = (c: Ctx) => poly(c, [934, 598, 958, 596, 962, 588, 982, 586, 980, 596, 1004, 594, 996, 616, 974, 618, 970, 626, 950, 628, 952, 618, 928, 620]);
  inked(ctx, bow, CAM.gold, 1.6 * u, CAM.rimD);
  fillPath(ctx, (c) => poly(c, [934, 598, 958, 596, 962, 588, 982, 586, 980, 596, 1004, 594, 1001, 602, 932, 606]), rgba(CREAM, 0.55));
  // lower intake
  const intake = (c: Ctx) => poly(c, [762, 716, 1108, 688, 1112, 742, 756, 770]);
  inked(ctx, intake, CAM.black, 2.2 * u);
  strokePath(ctx, (c) => {
    for (let k = 1; k <= 3; k++) {
      const t = k / 4;
      c.moveTo(lerp(762, 756, t), lerp(716, 770, t));
      c.lineTo(lerp(1108, 1112, t), lerp(688, 742, t));
    }
  }, CAM.blackL, 2.5 * u);
  // fog lights (near, and a sliver of the far one)
  inked(ctx, (c) => ellipse(c, 676, 722, 34, 34), CAM.black, 2.2 * u);
  fillPath(ctx, (c) => ellipse(c, 678, 722, 22, 23), '#aeb8c8');
  fillPath(ctx, (c) => circle(c, 670, 714, 7), CREAM);
  inked(ctx, (c) => ellipse(c, 1146, 680, 9, 22), CAM.black, 1.5 * u);
  // amber corner marker
  inked(ctx, (c) => poly(c, [546, 622, 584, 630, 582, 646, 546, 638]), CAM.amber, 1.5 * u);

  // ---- mirrors (far one peeks past the A-pillar)
  inked(ctx, (c) => poly(c, [800, 396, 834, 396, 846, 412, 842, 430, 814, 426, 800, 412]), CAM.bodyD, 2.2 * u);
  const mirror = (c: Ctx) => {
    c.moveTo(256, 410);
    c.quadraticCurveTo(262, 398, 290, 398);
    c.quadraticCurveTo(334, 400, 348, 414);
    c.quadraticCurveTo(362, 432, 352, 446);
    c.lineTo(300, 442);
    c.quadraticCurveTo(262, 432, 256, 410);
    c.closePath();
  };
  inked(ctx, mirror, CAM.body, 3 * u);
  clipped(ctx, mirror, () => {
    fillPath(ctx, (c) => poly(c, [250, 396, 350, 400, 352, 416, 250, 414]), CAM.bodyL);
    fillPath(ctx, (c) => poly(c, [250, 432, 360, 434, 360, 450, 250, 450]), CAM.bodyDD);
  });
}

function camaroSheet(): SheetSpec {
  return makeSheet(TEX.sled, 320, 220, 2, (ctx, i) => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const loaded = i === 1;
    // shadow under the angled footprint (rear wheel sits further back, so higher up)
    ctx.save();
    ctx.fillStyle = rgba(VIOLET[0], 0.35);
    ctx.beginPath();
    smoothClosed(ctx, [16, 168, 70, 196, 132, 216, 230, 206, 314, 190, 250, 172, 120, 160]);
    ctx.fill();
    ctx.restore();
    if (loaded) softGlow(ctx, 120, 70, 120, WARM[3], 0.3);
    // lanterns strapped to a roof rack (drawn first so the roof overlaps the rack's feet)
    if (loaded) {
      for (const x of [80, 160]) inkedLine(ctx, [x, 68, x + 2, 60], ROCK[1], 3, 1.5);
      inkedLine(ctx, [74, 60, 166, 60], ROCK[2], 3, 1.5);
      for (const [x, y, s] of [[88, 40, 0.4], [120, 36, 0.46], [152, 40, 0.4]] as [number, number, number][]) drawLantern(ctx, x, y, s, true, 3);
    }
    ctx.save();
    ctx.translate(12 - 60 * CAM_K, 64 - 300 * CAM_K);
    ctx.scale(CAM_K, CAM_K);
    drawCamaro(ctx, loaded);
    ctx.restore();
  });
}

// ================================================================ the themed set

let themedCache: SheetSpec[] | null = null;

/**
 * Every texture the Jim theme replaces, under the SAME keys as the normal art and with the same frame
 * layouts, so animations and game code are untouched: Jim for Juniper (all accent keys), squirrel
 * friends / Bluster / Flurries / portraits, nuts for gems, the loose acorn, the gem icon, the purse and
 * the presents. Drawn once per page.
 */
export function buildJimThemeSheets(): SheetSpec[] {
  if (themedCache) return themedCache;
  const out: SheetSpec[] = [];
  for (let s = 0; s < SCARF_COLOURS.length; s++) out.push(jimSheet(juniperKey(s)));
  out.push(single(heroPortraitKey('juniper'), PORTRAIT, PORTRAIT, drawJimPortrait));
  for (const h of HERO_IDS) if (h !== 'juniper') out.push(squirrelPortrait(h));
  out.push(friendSheet('pip'), friendSheet('marlow'), friendSheet('odette'), blusterSheet());
  out.push(...nutSheets(), looseAcornSheet(), nutIcon(), nutSack(), ...jimPresentSheets(), jimStall(), jimShopBg(), helperGliderSheet(), ...jimHatSheets(), herringTin(), shotgun(), camaroSheet());
  for (let k = 0; k < FLURRY_KINDS; k++) out.push(makeSheet(flurryKey(k), 96, 96, 4, (ctx, i) => drawJimFlurry(ctx, k, i)));
  themedCache = out;
  return out;
}

/** Keys that buildJimThemeSheets() replaces (the normal art is restored for exactly these). */
export function jimThemedKeys(): string[] {
  return [
    ...SCARF_COLOURS.map((_, s) => juniperKey(s)),
    ...HERO_IDS.map((h) => heroPortraitKey(h)),
    friendKey('pip'), friendKey('marlow'), friendKey('odette'), TEX.bluster,
    ...Array.from({ length: GEM_COLOURS }, (_, g) => gemKey(g)),
    TEX2.looseGem, TEX.iconGem, TEX2.purse, TEX2.stall, TEX2.shopBg, TEX4.helperCloud,
    ...Array.from({ length: HAT_COUNT }, (_, i) => hatKey(i)),
    toolKey('cocoa'), toolKey('iceChisel'), TEX.sled,
    ...Array.from({ length: PRESENT_COLOURS }, (_, p) => presentKey(p)),
    ...Array.from({ length: FLURRY_KINDS }, (_, k) => flurryKey(k)),
  ];
}

// silence unused-import lint in some editors
void ANIM; void ROCK; void VIOLET; void lerp; void accentTail;

// ================================================================ the Nut Exchange

/** Logos for the newer Nut-Market listings (frames 5-11) and the funds (frames 12-15). */
function exchangeIcon(ctx: Ctx, i: number): void {
  groundShadow(ctx, 48, 88, 34, 5);
  const label = (text: string, x: number, y: number, size: number, col: string) => {
    ctx.fillStyle = col;
    ctx.font = `bold ${size}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  };
  if (i === 5) {
    // Great Lakes Nuisance Wildlife: a green warden badge with a pine and a squirrel tail
    const badge = (c: Ctx) => { c.moveTo(48, 10); c.lineTo(80, 22); c.lineTo(76, 56); c.quadraticCurveTo(66, 78, 48, 86); c.quadraticCurveTo(30, 78, 20, 56); c.lineTo(16, 22); c.closePath(); };
    inked(ctx, badge, '#2f7d4f', 3.5);
    inked(ctx, (c) => { c.moveTo(48, 20); c.lineTo(66, 36); c.lineTo(30, 36); c.closePath(); c.moveTo(48, 30); c.lineTo(70, 52); c.lineTo(26, 52); c.closePath(); }, '#9ad17c', 2.5);
    fillPath(ctx, (c) => c.rect(45, 52, 6, 10), '#7a4d22');
    label('GLNW', 48, 72, 13, '#fff8ea');
  } else if (i === 6) {
    // Dawn Patrol coffee: a steaming travel mug in front of a rising sun
    softGlow(ctx, 48, 50, 42, '#ffb347', 0.5);
    inked(ctx, (c) => { c.arc(48, 62, 34, Math.PI, 0); c.closePath(); }, '#ffcf5a', 3);
    inked(ctx, (c) => { c.moveTo(30, 34); c.lineTo(66, 34); c.lineTo(62, 84); c.lineTo(34, 84); c.closePath(); }, '#3b4a8a', 3.5);
    inked(ctx, (c) => roundRect(c, 27, 28, 42, 9, 3), '#1d1a3a', 3);
    fillPath(ctx, (c) => c.rect(33, 50, 30, 14), '#f6f1e6');
    label('5AM', 48, 57, 12, '#3b4a8a');
    strokePath(ctx, (c) => { c.moveTo(42, 22); c.quadraticCurveTo(38, 14, 44, 8); c.moveTo(54, 22); c.quadraticCurveTo(50, 14, 56, 8); }, rgba(CREAM, 0.9), 3);
  } else if (i === 7) {
    // muscle car parts: a silver five-spoke rim on an aqua blue disc
    inked(ctx, (c) => circle(c, 48, 48, 38), '#2aa7c9', 3.5);
    inked(ctx, (c) => circle(c, 48, 48, 30), '#2b2b33', 3);
    inked(ctx, (c) => circle(c, 48, 48, 24), '#d9dde4', 2.5);
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k * TAU) / 5;
      fillPath(ctx, (c) => { c.moveTo(48 + Math.cos(a - 0.5) * 22, 48 + Math.sin(a - 0.5) * 22); c.lineTo(48 + Math.cos(a + 0.5) * 22, 48 + Math.sin(a + 0.5) * 22); c.lineTo(48 + Math.cos(a) * 8, 48 + Math.sin(a) * 8); c.closePath(); }, '#55606e');
    }
    inked(ctx, (c) => circle(c, 48, 48, 7), '#eef1f5', 2);
    strokePath(ctx, (c) => { c.moveTo(42, 12); c.lineTo(42, 4); c.moveTo(54, 12); c.lineTo(54, 4); }, '#fbfbfd', 4);
  } else if (i === 8) {
    // attic repair: a little house whose roof has a squirrel-sized hole, patched with a board
    inked(ctx, (c) => c.rect(22, 46, 52, 38), '#e9d3a8', 3.5);
    inked(ctx, (c) => { c.moveTo(12, 50); c.lineTo(48, 14); c.lineTo(84, 50); c.closePath(); }, '#b5544a', 3.5);
    fillPath(ctx, (c) => ellipse(c, 58, 36, 7, 5), INK2);
    inked(ctx, (c) => { c.save(); c.translate(56, 34); c.rotate(-0.5); c.rect(-12, -3, 24, 7); c.restore(); }, '#c48a4a', 2);
    inked(ctx, (c) => c.rect(40, 62, 16, 22), '#7a4d22', 2.5);
    inked(ctx, (c) => c.rect(28, 54, 10, 10), '#9fd3f0', 2);
  } else if (i === 9) {
    // feeder baffle: a bird feeder on a pole with a cone baffle under it
    strokePath(ctx, (c) => { c.moveTo(48, 30); c.lineTo(48, 88); }, INK, 7);
    strokePath(ctx, (c) => { c.moveTo(48, 30); c.lineTo(48, 88); }, '#7c8592', 4);
    inked(ctx, (c) => { c.moveTo(48, 44); c.lineTo(80, 70); c.lineTo(16, 70); c.closePath(); }, '#c3c9d3', 3);
    inked(ctx, (c) => roundRect(c, 34, 14, 28, 22, 4), '#f0c05a', 3);
    inked(ctx, (c) => { c.moveTo(30, 16); c.lineTo(48, 4); c.lineTo(66, 16); c.closePath(); }, '#2f7d4f', 2.5);
    fillPath(ctx, (c) => circle(c, 48, 25, 4), INK2);
  } else if (i === 10) {
    // wire mesh: a galvanised square of mesh in a frame
    inked(ctx, (c) => roundRect(c, 14, 14, 68, 68, 6), '#aab3bf', 3.5);
    ctx.save();
    ctx.strokeStyle = '#eef1f5';
    ctx.lineWidth = 2.4;
    for (let k = 0; k <= 6; k++) {
      ctx.beginPath(); ctx.moveTo(20 + k * 9.3, 20); ctx.lineTo(20 + k * 9.3, 76); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, 20 + k * 9.3); ctx.lineTo(76, 20 + k * 9.3); ctx.stroke();
    }
    ctx.restore();
    strokePath(ctx, (c) => roundRect(c, 14, 14, 68, 68, 6), INK, 3.5);
  } else if (i === 11) {
    // Acorn Agricorp: a golden acorn on a green field
    inked(ctx, (c) => ellipse(c, 48, 74, 38, 12), '#7fbf5a', 3);
    drawAcorn(ctx, 48, 40, 1.4, true, 3.5);
  } else if (i === 16) {
    // the Nut-Market button: a rising green chart line over a little nut-gold screen
    inked(ctx, (c) => roundRect(c, 10, 14, 76, 60, 8), '#1d1a3a', 3.5);
    strokePath(ctx, (c) => { for (let k = 1; k < 4; k++) { c.moveTo(16, 14 + k * 15); c.lineTo(80, 14 + k * 15); } }, 'rgba(255,248,234,0.18)', 1.5);
    strokePath(ctx, (c) => { c.moveTo(18, 62); c.lineTo(34, 48); c.lineTo(46, 54); c.lineTo(62, 32); c.lineTo(78, 22); }, '#5fe08a', 5);
    fillPath(ctx, (c) => { c.moveTo(78, 16); c.lineTo(80, 30); c.lineTo(68, 22); c.closePath(); }, '#5fe08a');
    inked(ctx, (c) => roundRect(c, 38, 74, 20, 8, 2), '#c3c9d3', 2.5);
    drawAcorn(ctx, 26, 58, 0.6, true, 2);
  } else if (i === 12) {
    // the index fund: a pie chart with a slice for everyone
    const cols = ['#d8352a', '#ffc93c', '#2f8f57', '#3b6fd8', '#8e5ad8', '#e8823a'];
    cols.forEach((col, k) => {
      const a0 = -Math.PI / 2 + (k * TAU) / cols.length;
      const a1 = a0 + TAU / cols.length;
      inked(ctx, (c) => { c.moveTo(48, 48); c.arc(48, 48, 36, a0, a1); c.closePath(); }, col, 2.5);
    });
    inked(ctx, (c) => circle(c, 48, 48, 12), '#fff8ea', 2.5);
    label('15', 48, 49, 13, INK);
  } else {
    // a mutual fund: a jar of mixed nuts with the fund's ticker on the label
    const lid = ['#2f7d4f', '#c8642e', '#3b6fd8'][i - 13];
    const tick = ['TRAP', 'PNTR', 'RISE'][i - 13];
    const jar = (c: Ctx) => roundRect(c, 20, 22, 56, 64, 12);
    inked(ctx, jar, 'rgba(214,235,245,0.8)', 3.5);
    clipped(ctx, jar, () => {
      for (const [x, y, col] of [[30, 76, '#c48a4a'], [44, 78, '#d9a865'], [60, 76, '#8a5a2a'], [36, 64, '#d9a865'], [54, 64, '#c48a4a'], [66, 66, '#e0b070'], [28, 52, '#8a5a2a'], [46, 50, '#e0b070'], [62, 52, '#c48a4a']] as [number, number, string][]) {
        inked(ctx, (c) => ellipse(c, x, y, 8, 6, 0.4), col, 1.6);
      }
    });
    inked(ctx, (c) => roundRect(c, 24, 12, 48, 12, 4), lid, 3);
    inked(ctx, (c) => roundRect(c, 24, 36, 48, 18, 3), '#fff8ea', 2);
    label(tick, 48, 46, 13, lid);
  }
}

/** Texture key of the Nut Exchange cast (220x260): 0 Barnaby Baldwin, 1 Barnaby talking, 2 Chair Hazel Acornsworth. */
export const JIM_EXCHANGE_CAST = 'jim-exchange-cast';

const BARNABY: Fur = { fur: '#9c8f86', dark: '#625750', belly: '#efe4d6', tail: '#a99c92', sleeve: '#2b3352' };
const HAZEL: Fur = { fur: '#b3aeb3', dark: '#757079', belly: '#f2ece6', tail: '#c2bdc0', sleeve: '#6b2f4a' };

/** The Nut-Market analyst (a bald squirrel in a navy suit) and the Fed chair (a gray squirrel in plum). */
function exchangeCast(): SheetSpec {
  return makeSheet(JIM_EXCHANGE_CAST, 220, 260, 3, (ctx, i) => {
    groundShadow(ctx, 110, 250, 56, 9);
    const barnaby = i < 2;
    const fur = barnaby ? BARNABY : HAZEL;
    const suit = fur.sleeve!;
    const body: Accessory = (c) => {
      // jacket over the torso, a white shirt V and a tie (bow tie for the chair)
      const torso = (p: Ctx) => { ellipse(p, 2, -42, 21, 29, 0.12); ellipse(p, -2, -20, 20, 19); };
      clipped(c, torso, () => {
        fillPath(c, (p) => { ellipse(p, 2, -42, 22, 30, 0.12); ellipse(p, -2, -20, 21, 20); }, suit);
        fillPath(c, (p) => { p.moveTo(6, -62); p.lineTo(24, -62); p.lineTo(16, -34); p.closePath(); }, '#fbfbfd');
        strokePath(c, (p) => { p.moveTo(4, -60); p.lineTo(14, -34); p.lineTo(4, -20); }, mix(suit, INK, 0.4), 2);
        fillPath(c, (p) => circle(p, 9, -26, 1.6), '#e9c46a');
        fillPath(c, (p) => circle(p, 8, -16, 1.6), '#e9c46a');
      });
      strokePath(c, torso, INK, 2.2);
      if (barnaby) {
        inked(c, (p) => { p.moveTo(14, -60); p.lineTo(19, -60); p.lineTo(21, -40); p.lineTo(16.5, -35); p.lineTo(12, -40); p.closePath(); }, '#d8352a', 1.4);
        inked(c, (p) => { p.moveTo(18, -46); p.lineTo(23, -48); p.lineTo(24, -42); p.lineTo(19, -40); p.closePath(); }, '#fbfbfd', 1.2);
      } else {
        inked(c, (p) => { p.moveTo(16, -58); p.lineTo(8, -63); p.lineTo(8, -53); p.closePath(); p.moveTo(16, -58); p.lineTo(24, -63); p.lineTo(24, -53); p.closePath(); }, '#ffc93c', 1.4);
        fillPath(c, (p) => circle(p, 16, -58, 2.4), '#c89a2a');
      }
    };
    const head: Accessory = (c, a) => {
      const [hx, hy] = a.head;
      if (barnaby) {
        // the famous bald head: a shiny bare scalp with a little fringe of fur at the back
        const scalp = (p: Ctx) => ellipse(p, hx - 1, hy - 9, 18.5, 10.5);
        const skull = (p: Ctx) => ellipse(p, hx, hy, 19, 17);
        clipped(c, skull, () => fillPath(c, scalp, '#f2c7ae'));
        clipped(c, skull, () => fillPath(c, (p) => ellipse(p, hx - 18, hy - 2, 7, 9), BARNABY.fur));
        strokePath(c, (p) => { p.ellipse(hx, hy, 19, 17, 0, Math.PI * 1.05, Math.PI * 1.95); }, INK, 2.6);
        fillPath(c, (p) => ellipse(p, hx + 3, hy - 15, 6, 2.4, -0.2), 'rgba(255,255,255,0.85)');
        fillPath(c, (p) => ellipse(p, hx - 6, hy - 13, 2.4, 1.3, -0.4), 'rgba(255,255,255,0.7)');
        // half-moon reading glasses
        strokePath(c, (p) => { p.moveTo(hx + 1, hy - 1); p.quadraticCurveTo(hx + 7, hy + 6, hx + 13, hy - 1); p.closePath(); }, '#2b2b33', 2);
        strokePath(c, (p) => { p.moveTo(hx + 1, hy - 1); p.lineTo(hx - 14, hy - 4); }, '#2b2b33', 1.6);
      } else {
        // round spectacles and a string of pearls peeking out at the collar
        strokePath(c, (p) => circle(p, hx + 7, hy - 3, 7), '#c89a2a', 2);
        strokePath(c, (p) => { p.moveTo(hx, hy - 4); p.lineTo(hx - 14, hy - 2); }, '#c89a2a', 1.6);
        fillPath(c, (p) => circle(p, hx + 7, hy - 3, 6), 'rgba(214,235,245,0.25)');
      }
    };
    const pose = barnaby
      ? SQ({ mouth: i === 1 ? 'open' : 'smile', arms: i === 1 ? [1.3, 2.3] : [0.9, 1.5], tail: i === 1 ? 0.12 : 0, eyes: 'open' })
      : SQ({ mouth: 'smile', arms: [0.9, 1.7], tail: 0.05 });
    drawSquirrel(ctx, 116, 246, 2.05, fur, pose, { body, head });
    if (barnaby) {
      // a briefcase by his feet
      inked(ctx, (c) => roundRect(c, 12, 206, 58, 40, 6), '#6b3f22', 3);
      strokePath(ctx, (c) => { c.moveTo(30, 206); c.lineTo(30, 198); c.lineTo(52, 198); c.lineTo(52, 206); }, INK, 4);
      fillPath(ctx, (c) => roundRect(c, 37, 220, 8, 6, 2), '#e9c46a');
    } else {
      // a gavel resting by her feet
      inked(ctx, (c) => roundRect(c, 14, 228, 54, 16, 4), '#8a5a2a', 3);
      strokePath(ctx, (c) => { c.moveTo(40, 228); c.lineTo(60, 206); }, INK, 7);
      strokePath(ctx, (c) => { c.moveTo(40, 228); c.lineTo(60, 206); }, '#c48a4a', 4);
    }
  });
}
