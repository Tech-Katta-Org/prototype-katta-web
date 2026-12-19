// settings: the reader's page preferences as pure rules (FRONTEND.md 8): editor font size, editor keys, the timer, 3D quality and "Code each part", kept together in localStorage under
// tk-settings. The theme keeps its own key (tk-theme, theme.js) because index.html reads it before any bundle loads. No React and no DOM at import time, so the
// unit tests run these under plain Node, and world.js (the lazy 3D chunk) can import the quality rule without pulling in the page.

export const SETTINGS_KEY = 'tk-settings'
// the event the hook and the 3D engine listen for, because the `storage` event only fires in OTHER tabs
export const SETTINGS_EVENT = 'tk-settings-change'

// Why a closed list of sizes: a free number box lets a reader type 2 or 400 and lose the editor; these are the sizes that stay readable beside the canvas
export const FONT_SIZES = Object.freeze([11, 12, 13, 14, 16, 18, 20])
export const KEY_MODES = Object.freeze(['default', 'vim'])
// auto is the watchdog's own choice (world.js); the others pin one of tech.katta.cc's four levels (0 full ... 3 lowest) and switch the watchdog off
export const QUALITIES = Object.freeze(['auto', 'full', 'light', 'lighter', 'lowest'])
const LEVEL = Object.freeze({ full: 0, light: 1, lighter: 2, lowest: 3 })

// Why 13 and off: 13 px is what the editor was built at; the timer is off because most readers do not want it (owner question 3 of FRONTEND.md 12 is open, and off is the recommended answer)
// Why `code` is off: the judge now judges the design alone (HLD), so asking for code on every part by default only adds "Code left" tags and to-do lists a
// design-first reader does not need (owner's K3); a reader who wants to write the code turns it on
// Why `wire` is on: "Connect new parts for me" (D2, D3) is the one-gesture way to improve the starting design the owner asked for; a reader who wants to draw
// every arrow by hand turns it off
export const DEFAULTS = Object.freeze({ fontSize: 13, keys: 'default', timer: false, quality: 'auto', code: false, wire: true })

// The level a pinned quality means, or null for auto (let the watchdog choose)
export const qualityLevel = (pref) => (Object.hasOwn(LEVEL, pref) ? LEVEL[pref] : null)

// Why each field is checked on its own: a hand-edited or older value must cost the reader that one setting, never the whole object or the page
export const normaliseSettings = (raw) => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  return {
    fontSize: FONT_SIZES.includes(r.fontSize) ? r.fontSize : DEFAULTS.fontSize,
    keys: KEY_MODES.includes(r.keys) ? r.keys : DEFAULTS.keys,
    timer: r.timer === true,
    quality: QUALITIES.includes(r.quality) ? r.quality : DEFAULTS.quality,
    // only a stored true turns it on, so an older value without the field reads as the design-only default
    code: r.code === true,
    // only a stored false turns it off, so an older value without the field gets the new default
    wire: r.wire !== false,
  }
}

// storage can throw (blocked cookies, private mode) and can hold anything; both mean "the defaults"
export const readSettings = (storage) => {
  try {
    const text = storage.getItem(SETTINGS_KEY)
    return normaliseSettings(text ? JSON.parse(text) : null)
  } catch {
    return { ...DEFAULTS }
  }
}

// false when storage refused, so the caller can keep the choice in memory for this visit instead of the control seeming to do nothing
export const writeSettings = (storage, settings) => {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(normaliseSettings(settings)))
    return true
  } catch {
    return false
  }
}
