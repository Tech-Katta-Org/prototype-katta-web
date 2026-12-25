// Figure: one article figure, drawn the way tech.katta.cc draws it (site3d/scripts/figs.js): a title line ("FIG. 03 — ROUND TRIPS FROM
// FOODAPP"), the drawing on a card, then the caption. A figure that has no drawing (its article has not been rewritten for the 3D look yet, or
// its module cannot load) keeps its caption alone, as the plain line it was, so an article never has a hole in it.
import { Component, useEffect, useRef, useState } from 'react'
import { figOf, knownFig, loadFig, loadPhoneFigs, phoneOf } from '../figs/index.js'
import { inline } from './inline.jsx'

// ≤ 680 px is where tech.katta.cc swaps a wide drawing for the portrait one (and lets the others scroll sideways)
const PHONE = '(max-width: 680px)'
const STILL = '(prefers-reduced-motion: reduce)'

// a media query as React state, so turning the phone or changing the motion setting redraws the figure without a reload
// WHY the lazy initial value: the first paint already has the right drawing, so a phone never flashes the wide one
const useQuery = (query) => {
  const [on, setOn] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches)
  useEffect(() => {
    if (typeof matchMedia !== 'function') return undefined
    const q = matchMedia(query)
    const change = () => setOn(q.matches)
    q.addEventListener('change', change)
    return () => q.removeEventListener('change', change)
  }, [query])
  return on
}

// A figure that throws while drawing falls back to its caption; the article around it is unaffected. Keyed by the figure id by the caller
// so the next article reusing this block does not inherit the failure.
class DrawBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    // eslint-disable-next-line no-console
    console.error('A figure could not be drawn', error)
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

// Pauses the drawing's animation while it is off screen. WHY: figures animate with SMIL loops, and an article holds many; running them all
// at once costs a phone battery for pictures nobody is looking at.
const usePauseOffscreen = (ref, on) => {
  useEffect(() => {
    const el = ref.current
    if (!on || !el || typeof IntersectionObserver !== 'function') return undefined
    const io = new IntersectionObserver(([entry]) => {
      const svg = el.querySelector('svg')
      if (!svg || typeof svg.pauseAnimations !== 'function') return
      if (entry.isIntersecting) svg.unpauseAnimations()
      else svg.pauseAnimations()
    })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, on])
}

// n: the figure's number on the page ('' inside a fold, which keeps its title without a number); example: the example system's name
export const Figure = ({ id, n, cap, example }) => {
  const [f, setF] = useState(() => figOf(id) || null)
  const [, setPhoneReady] = useState(false)
  const phone = useQuery(PHONE)
  const still = useQuery(STILL)
  const art = useRef(null)

  // the module that draws this figure loads when the figure is on a page; an id nothing draws stays a caption
  useEffect(() => {
    if (f || !knownFig(id)) return undefined
    let live = true
    loadFig(id).then(() => { if (live) setF(figOf(id) || null) }, () => {})
    return () => { live = false }
  }, [id, f])
  // the portrait drawings are loaded only when a phone shows a figure
  useEffect(() => {
    if (!phone || !f) return undefined
    let live = true
    loadPhoneFigs().then(() => { if (live) setPhoneReady(true) }, () => {})
    return () => { live = false }
  }, [phone, f])
  usePauseOffscreen(art, Boolean(f) && !still)

  const portrait = phone && f ? phoneOf(id) : undefined
  const C = portrait ? portrait.C : f && f.C
  const title = f ? f.title(String(example || 'FoodApp').toUpperCase()) : ''
  return (
    <figure className={`fig2${f ? ' fig2-on' : ''}`} data-fig={id}>
      {f && <p className="fig2-title mono" aria-hidden="true">{n ? `FIG. ${String(n).padStart(2, '0')} — ${title}` : title}</p>}
      {f && (
        <div className={`fig2-art${portrait ? '' : ' fig2-wide'}`} ref={art}>
          <DrawBoundary key={`${id}${portrait ? 'p' : ''}`}>
            <C still={still} uid={`-${id}${portrait ? '-p' : ''}`} />
          </DrawBoundary>
        </div>
      )}
      {cap && <figcaption>{inline(cap)}</figcaption>}
    </figure>
  )
}
