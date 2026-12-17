// view-pref: the reader's one 3D | 2D choice, and the rules for when a scene must be flat (FRONTEND.md 5.3). Every 3D scene on the site
// asks this file, so the landing story, the canvas glimpse and (in F2) the problem canvas agree.

// The same keys tech.katta.cc uses, so a reader's choice carries between the two sites and the code that reads it can be shared.
// tk-view-2d = "1" means 2D; tk-design-view is the problem canvas's own copy, written alongside so the two views never disagree.
export const KEY = 'tk-view-2d'
export const CANVAS_KEY = 'tk-design-view'

// Where storage is blocked (private mode, blocked cookies) the choice still has to work, so it lasts for this visit in memory.
let kept = false

// `store` is injectable so the rules are tested without a browser; the default is the real localStorage, read lazily because a
// blocked storage throws on access rather than returning null.
const defaultStore = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

// True when the reader chose 2D.
export const view2d = (store = defaultStore()) => {
  try {
    return store.getItem(KEY) === '1'
  } catch {
    return kept
  }
}

// Writes the choice under both keys. 3D removes tk-view-2d instead of writing "0", because 3D is the default and an absent key is the
// same as "never chose", which keeps the store clean for readers who never touch the button.
export const setView2d = (on, store = defaultStore()) => {
  kept = !!on
  try {
    if (on) store.setItem(KEY, '1')
    else store.removeItem(KEY)
    store.setItem(CANVAS_KEY, on ? '2d' : '3d')
  } catch {
    /* storage blocked: the choice lasts for this visit through `kept` */
  }
}

// The accessibility setting. A throwing matchMedia (very old browsers) counts as "no preference".
export const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

// Why a scene is flat, in the words the switch shows next to its button (FRONTEND.md 5.3: "the switch then says why").
export const WHY_TEXT = Object.freeze({
  'no-webgl': 'This browser cannot draw 3D, so you see the flat view.',
  'context-lost': 'The 3D was stopped to free graphics memory, so you see the flat view.',
  'view-2d': 'You chose the flat view.',
  'load-failed': 'The 3D could not load, so you see the flat view.',
  'reduced-motion': 'You asked for less motion, so 3D waits for you.',
})

// The pure decision: which view to start in, and why not 3D when it is 2D. 3D is the default (owner, 2026-11-29). Order matters: a
// browser that cannot draw is 2D whatever the reader wanted, so it is checked first. Reduced motion only holds 3D back until the reader
// has asked for it this visit (`played3d`), because it is an accessibility setting, not a verdict on the device. A weak device is NOT
// a reason: world.js starts those at a lighter quality level instead.
export const chooseView = ({ webgl = true, contextLost = false, prefers2d = false, reduced = false, played3d = false } = {}) => {
  if (!webgl) return { mode: '2d', why: 'no-webgl' }
  if (contextLost) return { mode: '2d', why: 'context-lost' }
  if (prefers2d) return { mode: '2d', why: 'view-2d' }
  if (reduced && !played3d) return { mode: '2d', why: 'reduced-motion' }
  return { mode: '3d', why: '' }
}
