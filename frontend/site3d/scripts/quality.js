// The 3D's quality watchdog, as plain functions so a test can run them (world.js feeds them the frame times).
// Levels: 0 full, 1 light, 2 lighter (no shadows), 3 lowest (30 fps). See the comment at the top of world.js.
export const Q_TTL = 12 * 3600 * 1000;
/** the stored level ("<level>@<ms>"), or null when there is none, it is older than 12 hours, or it is an older bare value (those were kept for ever) */
export function parseQuality(v, now = Date.now()) {
  const m = /^([0-3])@(\d+)$/.exec(v ?? '');
  return m && now - +m[2] < Q_TTL ? +m[1] : null;
}
export const newWatch = () => ({ slow: 0, fast: 0, ups: 0 });
/**
 * One reading (about 2 s of frames, avg = ms a frame) at `quality`, `sinceChange` ms after the last change. 'down' after two slow readings in a row (slower than 22 ms,
 * about 45 fps); 'up' after three fast ones (faster than 17.5 ms), or eight at the lowest level (frames are held to 30 fps there, so only time can tell), never within
 * 15 s of a change and at most three times.
 */
export function judge(w, avg, quality, sinceChange) {
  w.slow = quality < 3 && avg > 22 ? w.slow + 1 : 0;
  w.fast = quality < 3 ? (avg < 17.5 ? w.fast + 1 : 0) : w.fast + 1;
  if (w.slow >= 2) { w.slow = 0; w.fast = 0; return 'down'; }
  if (sinceChange > 15000 && w.ups < 3 && quality > 0 && w.fast >= (quality >= 3 ? 8 : 3)) { w.fast = 0; w.ups++; return 'up'; }
  return null;
}
