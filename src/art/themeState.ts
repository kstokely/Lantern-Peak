// Which art theme is live: 'normal' (Lantern Peak) or 'jim' (hidden Jim mode's squirrel theme).
// No imports, so any art module can read it without import cycles. Changed only by theme.ts syncTheme().
export type ArtTheme = 'normal' | 'jim';
let theme: ArtTheme = 'normal';
export const artTheme = (): ArtTheme => theme;
export const isJimTheme = () => theme === 'jim';
export function setArtTheme(t: ArtTheme): void {
  theme = t;
}
