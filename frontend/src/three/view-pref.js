// 3D or 2D: the reader's one choice, kept in localStorage (tk-view-2d = 1 means 2D). Every 3D scene on the site starts in 3D unless this says 2D, the browser
// has no WebGL, or the reader asked for less motion. The 3D | 2D switch of the design canvas and of Replay keep their own keys too (tk-design-view,
// tk-replay-view); setView2d writes all three, so the stories, the canvas and Replay agree. (The React side has the same few lines: src/lab/design3d.jsx.)
const KEY = 'tk-view-2d', CANVAS = 'tk-design-view', REPLAY = 'tk-replay-view';
let kept = false; // where storage is blocked, the choice lasts for this visit
export const view2d = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return kept; } };
export function setView2d(on) {
  kept = !!on;
  try {
    if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY);
    localStorage.setItem(CANVAS, on ? '2d' : '3d'); localStorage.setItem(REPLAY, on ? '2d' : '3d');
  } catch { /* storage blocked: it holds for this visit */ }
}
