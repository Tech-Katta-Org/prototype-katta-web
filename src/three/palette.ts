// The colours of the 3D world, read from the CSS tokens in src/styles/global.css so that the world and the page can
// never disagree, and re-read when the reader switches the colour theme.
import { KIND_TOKEN } from '../scenes/landing';
import type { Kind } from '../scenes/types';

export interface Palette {
  /** One pastel for each kind of part. */
  kinds: Record<Kind, number>;
  /** Failure, the green and amber halos, and the coral "look here". */
  signal: number;
  ok: number;
  warn: number;
  beacon: number;
  bg: number;
  surface: number;
  fg: number;
  muted: number;
  line: number;
  lineStrong: number;
  /** True in the light theme. */
  light: boolean;
}

/** A CSS colour (`#rgb`, `#rrggbb`, `rgb(r, g, b)` or `rgb(r g b / a)`) as 0xrrggbb, or null if it is not one. */
export function parseColor(value: string): number | null {
  const v = value.trim().toLowerCase();
  let m = /^#([0-9a-f]{3})$/.exec(v);
  if (m) {
    const [r, g, b] = m[1].split('').map((c) => parseInt(c + c, 16));
    return (r << 16) | (g << 8) | b;
  }
  m = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/.exec(v);
  if (m) return parseInt(m[1], 16);
  m = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})(?:[\s,/]+[\d.]+%?)?\s*\)$/.exec(v);
  if (m) {
    const [r, g, b] = [m[1], m[2], m[3]].map((n) => Math.min(255, Number(n)));
    return (r << 16) | (g << 8) | b;
  }
  return null;
}

// What to use when a token cannot be read (for example before the stylesheet has loaded): the dark theme.
const FALLBACK: Record<string, number> = {
  '--part-client': 0x8b8898,
  '--part-server': 0x3db5ff,
  '--part-lb': 0xc98bff,
  '--part-cache': 0xffa24d,
  '--part-db': 0x3ddc97,
  '--part-queue': 0xffd43b,
  '--part-worker': 0xa3e635,
  '--part-edge': 0xff7ac6,
  '--signal': 0xff5b4f,
  '--ok': 0x5cd08f,
  '--warn': 0xf5c04a,
  '--beacon': 0xff4a3d,
  '--bg': 0x111116,
  '--surface': 0x18181e,
  '--fg': 0xf4f3f0,
  '--muted': 0xa9a8b2,
  '--line': 0x2a2a33,
  '--line-strong': 0x3a3a46,
};

export function readPalette(root: HTMLElement = document.documentElement): Palette {
  const style = getComputedStyle(root);
  const token = (name: string): number => {
    const parsed = parseColor(style.getPropertyValue(name));
    return parsed ?? FALLBACK[name] ?? 0xff00ff;
  };
  const kinds = {} as Record<Kind, number>;
  for (const kind of Object.keys(KIND_TOKEN) as Kind[]) kinds[kind] = token(KIND_TOKEN[kind]);
  return {
    kinds,
    signal: token('--signal'),
    ok: token('--ok'),
    warn: token('--warn'),
    beacon: token('--beacon'),
    bg: token('--bg'),
    surface: token('--surface'),
    fg: token('--fg'),
    muted: token('--muted'),
    line: token('--line'),
    lineStrong: token('--line-strong'),
    light: root.dataset.theme === 'light',
  };
}

/** Calls `onChange` when the theme switches (the toggle sets `data-theme` on <html>). Returns a function to stop. */
export function watchTheme(onChange: () => void, root: HTMLElement = document.documentElement): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}
