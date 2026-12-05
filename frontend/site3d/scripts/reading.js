// How an article is read: Story (the 3D story first, as on the landing) or Text (straight to the words, still figures, no 3D). The reader's choice is kept in
// localStorage; with no choice every screen opens the text (since 2026-12-05, SITE-REVIEW.md: on phones the story put seven screens before the first
// section). The story is one tap away in the Story | Text switch.
import { setView2d } from './view-pref.js';
const KEY = 'tk-reading';
let kept = null; // where storage is blocked, the choice lasts for this visit to the site
/** the reader's own choice: 'story', 'text', or null */
export function readingChoice() { try { const v = localStorage.getItem(KEY); if (v === 'story' || v === 'text') return v; } catch { /* storage blocked */ } return kept; }
export const readingNow = () => readingChoice() || 'text';
export function setReading(m) { kept = m; if (m === 'story') setView2d(false); // choosing the story is choosing 3D
  try { localStorage.setItem(KEY, m); } catch { /* storage blocked: it holds for this page only */ } }
/** the small Story | Text control: a two-option switch */
export const readingControl = (m) => `<div class="reading-wrap"><span class="reading-l mono" aria-hidden="true">Reading</span><div class="seg reading${m === 'text' ? ' right' : ''}" role="radiogroup" aria-label="Reading"><button type="button" role="radio" data-reading="story" aria-checked="${m === 'story'}">Story</button><button type="button" role="radio" data-reading="text" aria-checked="${m === 'text'}">Text</button><i class="seg-pill" aria-hidden="true"></i></div></div>`;
