// hooks for the reading page: the reading line and the contents' current heading. Both work from DOM events and write to the
// DOM directly (a style, an observer callback that sets one value), so reading does not re-render the article on every scroll frame.
import { useEffect, useRef, useState } from 'react'
import { uiScale } from '../scale.js'

// Scroll progress for the 2 px line at the top. The ref's element gets its transform written inside requestAnimationFrame, at
// most once per frame; React state would re-render the whole article on every scroll event.
export const useReadingLine = (resetKey) => {
  const ref = useRef(null)
  useEffect(() => {
    let frame = 0
    const paint = () => {
      frame = 0
      const el = ref.current
      if (!el) return
      const room = document.documentElement.scrollHeight - window.innerHeight
      el.style.transform = `scaleX(${room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0})`
      // why: tech.katta.cc shows the line only once you have scrolled, so a page opened at the top has no stray bar
      el.style.opacity = window.scrollY > 0 ? '1' : '0'
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint)
    }
    paint()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [resetKey])
  return ref
}

// The id of the heading the reader is at: the last one whose top has passed a line a little under the header. One observer for
// all headings; state changes only when the current heading changes.
export const useActiveHeading = (ids) => {
  const [active, setActive] = useState(ids[0] || '')
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean)
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return undefined
    const passed = new Set()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // above the line (negative top) and not visible any more means it has been passed; entering from below means it has not
          if (e.isIntersecting || e.boundingClientRect.top < 0) passed.add(e.target.id)
          else passed.delete(e.target.id)
        }
        const current = ids.filter((id) => passed.has(id)).pop()
        setActive(current || ids[0])
      },
      // why times the scale: the 80 px is the fixed header plus a little air, and the header is taller on a wide screen
      { rootMargin: `-${Math.round(80 * uiScale())}px 0px -70% 0px` },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [ids])
  return active
}
