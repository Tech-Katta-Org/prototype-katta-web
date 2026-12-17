// TapRing: the first hint, drawn in the 3D scene itself: a ring pulsing on the topic until the reader taps a part or starts scrolling
// (FRONTEND.md 3.3). It follows the part with the camera, so it is placed every frame from the engine's screenOf; in 2D the drawing pulses the part
// itself (Figure2D's pulseId), so this component is 3D only.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

// The part the ring marks and how far down the page the reader may scroll before it goes: a quarter of a screen is "started reading".
const TARGET = 'topic'
const GONE_AFTER = 0.25

export const TapRing = ({ world, hostRef, onGone }) => {
  const ringRef = useRef(null)
  useEffect(() => {
    let raf = 0
    const place = () => {
      const ring = ringRef.current
      if (!ring) return
      if (window.scrollY > window.innerHeight * GONE_AFTER) {
        onGone()
        return
      }
      const xy = world.screenOf(TARGET)
      const c = hostRef.current.getBoundingClientRect()
      if (xy) {
        const x = c.left + xy[0]
        const y = c.top + xy[1] + 10
        ring.style.left = `${x}px`
        ring.style.top = `${y}px`
        // never half under the hint text: where it would touch it, the ring is not drawn
        const hint = document.querySelector('.explore-hint')
        const r = hint && hint.getBoundingClientRect()
        const under = r && r.width && x + 26 > r.left && x - 26 < r.right && y + 26 > r.top && y - 26 < r.bottom
        ring.style.opacity = under ? '0' : ''
      }
      raf = requestAnimationFrame(place)
    }
    raf = requestAnimationFrame(place)
    return () => cancelAnimationFrame(raf)
  }, [world, hostRef, onGone])
  return createPortal(<i ref={ringRef} className="tap-ring" aria-hidden="true" />, document.body)
}
