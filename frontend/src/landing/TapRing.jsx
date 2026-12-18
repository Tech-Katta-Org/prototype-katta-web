// TapRing: the first hint, drawn in the 3D scene itself: a ring pulsing on the topic until the reader taps a part or starts scrolling
// (FRONTEND.md 3.3). It follows the part with the camera, so it is placed on every drawn frame from the engine's screenOf; in 2D the drawing pulses the part
// itself (Figure2D's pulseId), so this component is 3D only.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { uiScale } from '../scale.js'

// The part the ring marks and how far down the page the reader may scroll before it goes: a quarter of a screen is "started reading".
const TARGET = 'topic'
const GONE_AFTER = 0.25

export const TapRing = ({ world, hostRef, onGone }) => {
  const ringRef = useRef(null)
  useEffect(() => {
    const ring = ringRef.current
    if (!ring) return undefined
    // why: the two rectangles are measured when the page is laid out (on load and resize), never per frame: reading a rectangle right after the engine wrote the
    // labels' styles made the browser lay the page out again on every frame of the opening. The hint pill moves with the page, so its place is its measured
    // place shifted by how far the page has scrolled since.
    let host = null
    let hint = null
    let hintScroll = 0
    let lastX = NaN
    let lastY = NaN
    let lastHidden = ''
    const measure = () => {
      host = hostRef.current && hostRef.current.getBoundingClientRect()
      const el = document.querySelector('.explore-hint')
      const r = el && el.getBoundingClientRect()
      hint = r && r.width ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom } : null
      hintScroll = window.scrollY
    }
    measure()
    // why: one loop for the whole page: the ring is moved from the engine's own frame callback instead of running a second requestAnimationFrame loop.
    const off = world.onFrame(() => {
      if (window.scrollY > window.innerHeight * GONE_AFTER) {
        onGone()
        return
      }
      const xy = world.screenOf(TARGET)
      if (!xy || !host) return
      const x = host.left + xy[0]
      // why times the scale: the nudge below the part's point, and the ring's own size in the overlap test further down, are design px; the ring itself is drawn in rem
      const ui = uiScale()
      const y = host.top + xy[1] + 10 * ui
      // why: transform, not left and top, so moving the ring never changes layout (it was also what showed up as layout shift on the opening)
      if (Math.abs(x - lastX) > 0.05 || Math.abs(y - lastY) > 0.05) {
        lastX = x
        lastY = y
        ring.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      }
      // never half under the hint text: where it would touch it, the ring is not drawn
      const dy = hintScroll - window.scrollY
      const ring26 = 26 * ui
      const under = hint && x + ring26 > hint.left && x - ring26 < hint.right && y + ring26 > hint.top + dy && y - ring26 < hint.bottom + dy
      const hidden = under ? '0' : ''
      if (hidden !== lastHidden) {
        lastHidden = hidden
        ring.style.opacity = hidden
      }
    })
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    if (ro) ro.observe(document.documentElement)
    window.addEventListener('load', measure, { once: true })
    return () => {
      off()
      if (ro) ro.disconnect()
      window.removeEventListener('load', measure)
    }
  }, [world, hostRef, onGone])
  return createPortal(<i ref={ringRef} className="tap-ring" aria-hidden="true" />, document.body)
}
