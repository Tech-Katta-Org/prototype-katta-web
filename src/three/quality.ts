// The quality ladder, as pure logic (the renderer applies it in world.ts). Level 0 is the full look, level 3 the
// lightest. Sharpness is traded last: antialiasing stays on at every level.

export type Level = 0 | 1 | 2 | 3;

export interface Settings {
  level: Level;
  /** The most device pixels drawn per CSS pixel. */
  maxPixelRatio: number;
  /** Real shadow maps (level 0 only); every level has the soft contact shadows. */
  shadowMap: boolean;
  /** Frames per second to aim for; 60 means "as fast as the screen asks". */
  fps: number;
  /** Turns the glass blur off (`html.lite`). */
  lite: boolean;
}

export const LEVELS: readonly Settings[] = [
  { level: 0, maxPixelRatio: 2, shadowMap: true, fps: 60, lite: false },
  { level: 1, maxPixelRatio: 1.5, shadowMap: false, fps: 60, lite: true },
  { level: 2, maxPixelRatio: 1.25, shadowMap: false, fps: 60, lite: true },
  { level: 3, maxPixelRatio: 1, shadowMap: false, fps: 30, lite: true },
];

export const MAX_LEVEL: Level = 3;

export const settingsFor = (level: Level): Settings => LEVELS[level];

export interface Device {
  phone: boolean;
  /** navigator.hardwareConcurrency, when the browser says. */
  cores?: number;
  /** navigator.deviceMemory in GB, when the browser says. */
  memory?: number;
  saveData?: boolean;
}

/** Phones with few cores, little memory or Data Saver on start at level 1; everything else at level 0. */
export function startLevel(device: Device, remembered: Level | null): Level {
  if (remembered !== null) return remembered;
  const modest =
    device.saveData === true ||
    (device.cores !== undefined && device.cores <= 4) ||
    (device.memory !== undefined && device.memory <= 4);
  return device.phone && modest ? 1 : 0;
}

// --- Remembering the level for 12 hours (the caller wraps storage in try/catch) -------------------------------

export const STORAGE_KEY = 'tk-3d-q';
export const REMEMBER_MS = 12 * 60 * 60 * 1000;

export const encodeLevel = (level: Level, now: number): string => `${level}:${now}`;

export function decodeLevel(raw: string | null, now: number): Level | null {
  const match = /^([0-3]):(\d+)$/.exec(raw ?? '');
  if (!match) return null;
  const age = now - Number(match[2]);
  if (age < 0 || age > REMEMBER_MS) return null;
  return Number(match[1]) as Level;
}

// --- The watchdog ---------------------------------------------------------------------------------------------

/** One measuring window. */
export const WINDOW_MS = 2000;
/** A window below this many frames per second is slow. */
export const SLOW_FPS = 45;
/** Two slow windows in a row step the level down. */
export const SLOW_WINDOWS = 2;
/** This many fast windows in a row (20 seconds) step it back up. */
export const FAST_WINDOWS = 10;

export interface Watchdog {
  level: Level;
  /** Windows still to ignore (the first one includes the shaders compiling). */
  warmup: number;
  slow: number;
  fast: number;
  /** Set when a step up was followed by a step down: do not try to go up again. */
  blockUp: boolean;
  steppedUp: boolean;
}

export const createWatchdog = (level: Level): Watchdog => ({
  level,
  warmup: 1,
  slow: 0,
  fast: 0,
  blockUp: false,
  steppedUp: false,
});

/** A window at the level's own frame cap counts as fast, even when the cap is 30. */
function isFast(level: Level, fps: number): boolean {
  const cap = settingsFor(level).fps;
  return fps >= (cap >= 60 ? 57 : cap * 0.93);
}

/** The watchdog after a window that ran at `fps`. Compare `.level` with the old one to see a change. */
export function stepWatchdog(w: Watchdog, fps: number): Watchdog {
  if (w.warmup > 0) return { ...w, warmup: w.warmup - 1 };
  const slow = fps < SLOW_FPS;
  const fast = isFast(w.level, fps);
  const next = { ...w, slow: slow ? w.slow + 1 : 0, fast: fast ? w.fast + 1 : 0 };
  // A step up that has held for 10 seconds counts as a success.
  if (next.steppedUp && next.fast >= FAST_WINDOWS / 2) next.steppedUp = false;

  if (next.slow >= SLOW_WINDOWS && next.level < MAX_LEVEL) {
    return {
      ...next,
      level: (next.level + 1) as Level,
      slow: 0,
      fast: 0,
      blockUp: next.blockUp || next.steppedUp,
      steppedUp: false,
    };
  }
  if (next.fast >= FAST_WINDOWS && next.level > 0 && !next.blockUp) {
    return { ...next, level: (next.level - 1) as Level, slow: 0, fast: 0, steppedUp: true };
  }
  return next;
}
