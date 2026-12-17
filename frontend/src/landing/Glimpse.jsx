// Glimpse: a still, framed copy of the problem page with a small live 3D scene inside (FRONTEND.md 3.3). Any tap opens the real problem.
// It is one link, so it works with a keyboard and a screen reader without anything inside it needing to be interactive. The flat row of
// parts is both the 2D version and what shows while the engine loads, so there is never an empty frame.
import { useEffect, useRef, useState } from 'react'
import { Link } from '../router.js'
import { createWorld, reducedMotion, whyNotAuto } from '../three/world-lazy.js'
import { GLIMPSE_CAMERA, GLIMPSE_STATE, GLIMPSE_SYSTEM } from './system.js'

const FLAT_ROW = Object.values(GLIMPSE_SYSTEM.parts)

export const Glimpse = () => {
  const frameRef = useRef(null)
  const glRef = useRef(null)
  const [is3d, setIs3d] = useState(false)

  useEffect(() => {
    // made by hand like the story's canvas: the engine may replace it, and React must not own a node that is replaced
    const gl = glRef.current
    const canvas = document.createElement('canvas')
    const overlay = document.createElement('div')
    overlay.className = 'overlay'
    overlay.setAttribute('aria-hidden', 'true')
    gl.append(canvas, overlay)
    let seen = null
    let alive = true
    const world = createWorld(canvas, overlay, {
      // 'manual' and no buttons: the story above owns the "Try it in 2D" switch, and this card starts when it is seen, not when the page loads
      start: 'manual',
      button: false,
      reduced: reducedMotion(),
      label: 'The first design of the problem in 3D: phones, an order server and the orders database.',
      onFlat: (on) => alive && setIs3d(!on),
    })
    world.setLabelBand(0.94)
    world.setLabelTop(8)
    world.setSystem(GLIMPSE_SYSTEM, { instant: true })
    world.setState(GLIMPSE_STATE)
    world.setCamera(GLIMPSE_CAMERA, { instant: true })
    world.onReady(() => alive && setIs3d(true))
    // asked at the moment it would start, so a 2D choice made after the page opened still counts
    const start = () => { if (!whyNotAuto()) world.play() }
    if (typeof IntersectionObserver === 'undefined') start()
    else {
      seen = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) {
          seen.disconnect()
          start()
        }
      }, { rootMargin: '200px' })
      seen.observe(frameRef.current)
    }
    return () => {
      alive = false
      seen?.disconnect()
      world.destroy()
      gl.replaceChildren()
    }
  }, [])

  return (
    <section className="glimpse page" aria-labelledby="glimpse-h">
      <p className="kicker mono">The canvas</p>
      <h2 className="headline sm" id="glimpse-h"><span className="thin">One problem, one canvas,</span> <span className="heavy">every part runnable</span></h2>
      {/* Link is not a ref-forwarding component, so the observer watches this wrapper */}
      <div ref={frameRef}>
      <Link className={`glimpse-frame${is3d ? ' is-3d' : ''}`} to="/problems/order-status-updates" aria-label="Open the problem: Order status updates">
        <div className="gl-bar" aria-hidden="true">
          <span className="gl-back">‹ Problems</span>
          <b>Order status updates</b>
          <span className="chip diff-easy">easy</span>
          <span className="gl-run">Run</span>
          <span className="gl-submit">Submit</span>
        </div>
        <div className="gl-panels" aria-hidden="true">
          <div className="gl-panel gl-left">
            <p className="mono gl-h">Problem</p>
            <p>After a customer places an order, the app shows its status as it moves from placed to delivered. Design the system that pushes these updates.</p>
            <ul><li>A status change reaches the phone quickly</li><li>No update is lost when a server fails</li></ul>
          </div>
          <div className="gl-panel gl-mid">
            <p className="mono gl-h">Design</p>
            <div className="gl-stage">
              <div className="gl-flat">
                {FLAT_ROW.map((p, k) => (
                  <span key={p.name} className="gl-part">
                    <i style={{ background: `var(--k-${p.kind})` }} />{p.name}
                    {k < FLAT_ROW.length - 1 && <em>→</em>}
                  </span>
                ))}
              </div>
              <div className="gl-gl" ref={glRef} />
            </div>
          </div>
          <div className="gl-panel gl-right">
            <p className="mono gl-h">notifier.js</p>
            <pre>{'export function onEvent(e) {\n  // tell the phone, then\n  // record the new status\n}'}</pre>
          </div>
        </div>
        <div className="gl-console" aria-hidden="true">
          <span className="chip alert">Wrong Answer</span>
          <span className="mono">Test 2 of 5: after “delivered”, the order still says “preparing”.</span>
        </div>
      </Link>
      </div>
    </section>
  )
}
