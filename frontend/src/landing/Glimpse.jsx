// Glimpse: "the canvas glimpse" (FRONTEND.md 3.3): a still, framed copy of the problem page (top bar, three panels, a Wrong Answer in the console)
// with the 3D canvas live inside it (a second small scene) and a flat HTML drawing beneath for 2D. Any tap opens the problem. It starts its 3D
// when it scrolls into view, so it costs nothing to a reader who never gets this far.
import { useEffect, useRef } from 'react'
import { Link } from '../router.js'
import { DifficultyChip } from '../ui.jsx'
import { Figure2D } from '../world/Figure2D.jsx'
import { ViewSwitch } from '../world/ViewSwitch.jsx'
import { useLazyWorld } from '../world/useLazyWorld.js'

// The problem's starting design: phones, a load balancer and one order server, with no database yet; that missing part is what the
// console's Wrong Answer is about, so the picture tells the same story as the words next to it.
export const GLIMPSE = {
  system: {
    parts: {
      phones: { kind: 'laptop', x: -3.6, z: 0, name: 'Phones' },
      lb: { kind: 'lb', x: 0, z: 0, name: 'Load balancer' },
      server: { kind: 'server', x: 3.6, z: 0, name: 'Order server' },
    },
    paths: { a: ['phones', 'lb'], b: ['lb', 'server'] },
  },
  state: { labels: { server: ['no database yet', 'warn'] }, parts: { server: 'warn' }, speed: 0.8 },
}

export const GLIMPSE_PROBLEM = '/problems/order-status-updates'
// The difficulty of that problem as its content file gives it. Why a constant and not a fetch: the card is a still picture that must cost no request; a unit
// test compares it with the API's problem file (when the API checkout is there), so the card cannot say "Medium" for an easy problem again (K11).
export const GLIMPSE_DIFFICULTY = 'easy'

export const Glimpse = () => {
  const hostRef = useRef(null)
  const { world, view } = useLazyWorld(hostRef, {
    start: 'visible',
    maxDpr: 1.5, // why: a small card needs no more pixels than the story's full screen scene gets
    label: 'The starting design of the Order status updates problem in 3D: phones, a load balancer and an order server, and the database it still needs.',
  })
  // The world remembers what it is told and replays it when the engine arrives, so this runs once; instant so the card opens already built.
  useEffect(() => {
    if (!world) return
    world.setSystem(GLIMPSE.system, { instant: true })
    world.setState(GLIMPSE.state)
    world.setLabelBand(0.94) // a card, not the full-screen story: labels may sit anywhere in it
    world.setLabelTop(8)
    // 0.9: tight enough that the three parts fill the card; the engine itself widens the shot on a phone (placeCamera)
    world.setCamera({ ...world.frame(0.9), az: 40, el: 32, sx: 0.5, sy: 0.5, phoneSy: 0.5 }, { instant: true })
  }, [world])

  return (
    <div className="glimpse-wrap">
      <Link to={GLIMPSE_PROBLEM} className="glimpse" aria-label="Open the problem: Order status updates">
        <div className="gl-bar" aria-hidden="true">
          <span className="gl-nav">‹ ›</span>
          <b>Order status updates</b>
          <DifficultyChip difficulty={GLIMPSE_DIFFICULTY} />
          <span className="gl-run">Run</span>
          <span className="gl-run primary">Submit</span>
        </div>
        <div className="gl-body">
          <div className="gl-left" aria-hidden="true">
            <p className="mono gl-k">Description</p>
            <p>Customers want to see where their order is. Design the system, then write the logic of each part.</p>
            <p className="muted small">Visible tests run in your browser; Submit runs them all on the server.</p>
          </div>
          <div className={`gl-design${view.status === 'on' ? ' live' : ''}`}>
            <div className="gl-flat"><Figure2D system={GLIMPSE.system} state={GLIMPSE.state} /></div>
            <div ref={hostRef} className="gl-world" />
          </div>
          <div className="gl-right" aria-hidden="true">
            <p className="mono gl-k">order_service.py</p>
            <pre>{'def handle(order, store):\n    store.save(order)\n    return order.status'}</pre>
            <p className="mono gl-k">Console</p>
            <p><span className="verdict-chip">Wrong Answer</span></p>
            <p className="small muted">The order status is lost when a server restarts.</p>
          </div>
        </div>
      </Link>
      {/* why: the switch appears only once the engine has arrived; its room is kept from the first paint so the sections below do not jump down when it does (this was the page's one layout shift) */}
      <div className="gl-switch"><ViewSwitch world={world} view={view} className="inline" /></div>
    </div>
  )
}
