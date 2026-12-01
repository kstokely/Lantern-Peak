// Hidden Jim mode's art theme switch. The Jim theme replaces a fixed set of textures (jim.ts
// jimThemedKeys) under the SAME keys and frame layouts, so every scene, sprite and animation keeps
// working unchanged; the normal art comes back from the boot bundle when a normal profile plays.
//
// Call syncTheme(scene, jim) at the top of a scene's create(), before it makes any sprites: the
// previous scene has shut down by then, so no live object still uses a texture being swapped.
import type Phaser from 'phaser';
import { HERO_IDS, SCARF_COLOURS, FLURRY_KINDS, flurrySilKey, heroAnim, heroKey } from './keys';
import type { SheetSpec } from './draw';
import { addSheet, normalSpriteSheet, HERO_ANIM_BASES } from './index';
import { buildJimThemeSheets, jimThemedKeys, JIM_PORTRAIT_KEY } from './jim';
import { artTheme, isJimTheme, setArtTheme } from './themeState';

export { JIM_PORTRAIT_KEY, isJimTheme };

/** Listeners told when the theme changes (audio uses it to pick Jim's voice lines). */
const listeners = new Set<(jim: boolean) => void>();
export function onThemeChange(fn: (jim: boolean) => void): void {
  listeners.add(fn);
}

interface AnimCopy {
  key: string;
  frames: { key: string; frame: string | number; duration: number }[];
  frameRate: number;
  repeat: number;
  yoyo: boolean;
  repeatDelay: number;
  delay: number;
}

/** Replace one texture, re-creating every animation that used it (animations keep Frame objects). */
function swapTexture(scene: Phaser.Scene, sheet: SheetSpec): void {
  const key = sheet.key;
  const copies: AnimCopy[] = [];
  const mgr = scene.anims;
  for (const anim of (mgr as unknown as { anims: { getArray(): Phaser.Animations.Animation[] } }).anims.getArray()) {
    if (!anim.frames.some((f) => f.textureKey === key)) continue;
    copies.push({
      key: anim.key,
      frames: anim.frames.map((f) => ({ key: f.textureKey, frame: f.textureFrame, duration: f.duration })),
      frameRate: anim.frameRate,
      repeat: anim.repeat,
      yoyo: anim.yoyo,
      repeatDelay: anim.repeatDelay,
      delay: anim.delay,
    });
  }
  for (const c of copies) mgr.remove(c.key);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  addSheet(scene, sheet);
  for (const c of copies) {
    mgr.create({
      key: c.key,
      frames: c.frames.map((f) => ({ key: f.key, frame: f.frame, duration: f.duration })),
      frameRate: c.frameRate,
      repeat: c.repeat,
      yoyo: c.yoyo,
      repeatDelay: c.repeatDelay,
      delay: c.delay,
    });
  }
}

/** Drop every on-demand non-Juniper hero sheet and Flurry silhouette so they are redrawn in the new theme. */
function dropOnDemand(scene: Phaser.Scene): void {
  for (const hero of HERO_IDS) {
    if (hero === 'juniper') continue;
    for (let s = 0; s < SCARF_COLOURS.length; s++) {
      for (const b of HERO_ANIM_BASES) {
        const k = heroAnim(b, hero, s);
        if (scene.anims.exists(k)) scene.anims.remove(k);
      }
      if (scene.textures.exists(heroKey(hero, s))) scene.textures.remove(heroKey(hero, s));
    }
  }
  for (let k = 0; k < FLURRY_KINDS; k++) if (scene.textures.exists(flurrySilKey(k))) scene.textures.remove(flurrySilKey(k));
}

/** Switch the art to the Jim theme (jim = true) or back to the normal art. A no-op when already there. */
export function syncTheme(scene: Phaser.Scene, jim: boolean): void {
  const want = jim ? 'jim' : 'normal';
  if (artTheme() === want) return;
  setArtTheme(want);
  const sheets = jim ? buildJimThemeSheets() : jimThemedKeys().map((k) => normalSpriteSheet(k)).filter((s): s is SheetSpec => !!s);
  for (const s of sheets) swapTexture(scene, s);
  dropOnDemand(scene);
  listeners.forEach((f) => f(jim));
}
