// Stage: the sticky picture behind the landing's story. It shows, in this order of preference: the live 3D scene, a poster image of it
// while the engine loads, and the 2D top-down figure where 3D is off (FRONTEND.md 3.3). The engine is created through world-lazy.js, so
// three.js is never in the main bundle; this component only holds the DOM the engine draws into.
import { useEffect, useMemo, useRef } from 'react'
import { withBase } from '../paths.js'
import { svgFigure } from '../three/figure2d.js'
import { createWorld, reducedMotion } from '../three/world-lazy.js'
import { FLAT_SYSTEM, SYSTEM } from './system.js'

// The poster is the scene as an image in the reader's theme and screen size, so the first paint already shows the system (it is the
// biggest thing in the first view). dev/make-posters.mjs renders these four files from the scene itself.
const posterUrl = (theme, size) => withBase(`/posters/landing-${theme === 'light' ? 'light' : 'dark'}-${size}.webp`)

export const Stage = ({ theme, flat, figureState, onFlat, onWorld, onPart, onPartKey, children }) => {
  const hostRef = useRef(null)
  const glRef = useRef(null)
  // the callbacks change identity every render; the engine must be created once, so it reads the latest through a ref
  const cb = useRef({ onFlat, onWorld })
  cb.current = { onFlat, onWorld }

  useEffect(() => {
    // The canvas and the label layer are made by hand and handed to the engine: world-lazy swaps the canvas element when the reader
    // goes back to 2D (a canvas whose graphics context was released cannot draw again), and React must not own a node that is replaced.
    const gl = glRef.current
    const canvas = document.createElement('canvas')
    const overlay = document.createElement('div')
    overlay.className = 'overlay'
    // the pills repeat what the words and the part cards already say, so a screen reader skips them
    overlay.setAttribute('aria-hidden', 'true')
    gl.append(canvas, overlay)
    const world = createWorld(canvas, overlay, {
      host: hostRef.current,
      start: 'scroll',
      reduced: reducedMotion(),
      label: 'The order system in 3D: phones, a load balancer, order servers, the order_events topic, a notifier and the orders database, with a menu service and its cache. Tap a part to see what it does.',
      onFlat: (on) => cb.current.onFlat(on),
    })
    world.setSystem(SYSTEM, { instant: true })
    cb.current.onWorld(world)
    return () => {
      cb.current.onWorld(null)
      world.destroy()
      gl.replaceChildren()
    }
  }, [])

  // the figure is rebuilt only when the step's state changes (a few times per visit), not per scroll frame
  const figure = useMemo(() => (flat ? svgFigure(FLAT_SYSTEM, figureState, { interactive: true, label: 'The order system, seen from above. Choose a part to see what it does.' }) : ''), [flat, figureState])

  // one handler for every part of the figure: a click or Enter/Space on a [data-part] opens its card
  const fromFigure = (e) => e.target.closest && e.target.closest('[data-part]')
  // a click on a part of the figure opens its card
  const onClick = (e) => {
    const g = fromFigure(e)
    if (g) onPart(g.dataset.part)
  }
  // Enter and Space do what a click does, as on any button (the figure's parts are focusable groups, not native buttons)
  const onKeyDown = (e) => {
    const g = fromFigure(e)
    if (g && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      onPartKey(g.dataset.part)
    }
  }

  return (
    <div className="stage-wrap">
      <div className={`stage${flat ? ' is-flat' : ''}`} ref={hostRef} data-three="poster">
        {!flat && (
          <picture className="poster-pic">
            <source media="(max-width: 760px)" srcSet={posterUrl(theme, 'phone')} />
            {/* decorative: the scene is described by the canvas label and the words; fetchpriority because it is the biggest thing in the first view */}
            <img className="poster" src={posterUrl(theme, 'wide')} width="1280" height="720" alt="" aria-hidden="true" fetchpriority="high" decoding="async" />
          </picture>
        )}
        <div className="stage-gl" ref={glRef} />
        {flat && <div className="figure2d" onClick={onClick} onKeyDown={onKeyDown} dangerouslySetInnerHTML={{ __html: figure }} />}
        {/* the progress strip sticks with the stage, so it stays on screen while the steps scroll past */}
        {children}
      </div>
    </div>
  )
}
