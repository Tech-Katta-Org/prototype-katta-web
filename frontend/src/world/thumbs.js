// thumbs: the sidebar's part pictures (FRONTEND.md 5.2), rendered once per kind from the same models the canvas draws and cached for the visit, as tech-katta-web's lab/thumb.jsx does.
// One throw-away manual world makes all of them in a single pass and is destroyed at once, so the page never holds a second WebGL context for long. A reader with no 3D never loads
// the engine for this: they get a flat swatch in the kind's pastel (the Thumb component's fallback).
import { loadEngine } from './world-lazy.js'

// every model the canvas can draw, with how far the camera stands from it (the topic is a long model and needs more room)
export const THUMB_KINDS = Object.freeze({ laptop: 8, globe: 8, lb: 8, server: 8, consumer: 8, cache: 8, db: 9, kafka: 12, queue: 9, small: 8 })
const PX = 96

// The cache: theme -> kind -> data URL. Light and dark models differ in colour, so each theme is rendered the first time it is asked for.
const cache = { light: new Map(), dark: new Map() }
const pending = { light: null, dark: null }
const listeners = new Set()

// the picture of a kind in a theme, or undefined while it has not been rendered
export const thumbFor = (kind, theme) => (cache[theme] || cache.light).get(kind)
// React subscribes here to redraw when a batch has been rendered
export const onThumbs = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// Renders every kind for the page's current theme (the engine reads the theme from <html>, so `theme` must be the one that is on). Called once per theme; a second call returns the first one's promise.
export const renderThumbs = (theme) => {
  if (pending[theme]) return pending[theme]
  pending[theme] = (async () => {
    const m = await loadEngine()
    const canvas = document.createElement('canvas')
    // off screen but laid out: the engine sizes its buffer from clientWidth, which is 0 for a detached or display:none canvas
    canvas.style.cssText = `position:fixed;left:-9999px;top:0;width:${PX}px;height:${PX}px;pointer-events:none`
    const overlay = document.createElement('div')
    document.body.append(canvas, overlay)
    const world = m.createWorld(canvas, overlay, { reduced: true, still: true, manual: true })
    if (!world) {
      pending[theme] = null
      canvas.remove()
      overlay.remove()
      return
    }
    try {
      for (const [kind, dist] of Object.entries(THUMB_KINDS)) {
        world.setSystem({ parts: { t: { kind, x: 0, z: 0, name: kind } } }, { instant: true })
        world.setCamera({ t: [0, 0], dist, az: 35, el: 30 }, { instant: true })
        world.tick()
        // read in the same task as the draw: after the task the browser may clear the buffer
        cache[theme].set(kind, canvas.toDataURL('image/png'))
      }
    } finally {
      world.destroy()
      canvas.remove()
      overlay.remove()
    }
    listeners.forEach((f) => f())
  })().catch(() => {
    // a failed render leaves the swatches in place and may be tried again later
    pending[theme] = null
  })
  return pending[theme]
}
