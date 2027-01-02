import { useEffect, useRef, useState } from 'react'
import { Link } from '../Link.jsx'
import { Icon } from '../shell/icons.jsx'
import { FOLDED, PHONE, useMedia } from '../useMedia.js'
import { Drawing } from './Drawing.jsx'
import { NEUTRAL } from './neutral.js'
import { sparing, whenCalm } from './whenCalm.js'

// Why its own framing: the neutral design is wide and low, so the usual air would shrink it, and the sway moves its far ends the most
const BANNER = { air: [20, 20], holdSway: true }

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

// Why lazy: three.js must not be part of the first view. `doc` must be a constant, or the scene is built again.
// Why `still`: the line drawing shows the neutral design, so a page with a drawing of its own brings its own picture for when 3D cannot run
export function Hero({ doc = NEUTRAL, still }) {
  const host = useRef(null)
  // 'loading', 'live' or 'none'
  const [state, setState] = useState('loading')
  useEffect(() => {
    let view = null
    let gone = false
    // Why: a failed download or a lost context leaves the still picture
    const lost = () => {
      view?.dispose()
      view = null
      setState('none')
    }
    const load = () =>
      import('../scene/view.js')
        .then(({ createScene }) => {
          if (gone) return
          view = createScene(host.current, { spin: true, labels: false, onLost: lost, ...(doc === NEUTRAL && BANNER) })
          if (!view) return setState('none')
          view.setDoc(doc)
          setState('live')
        })
        .catch(lost)
    // Why the banner and not the host: the host has no size until the view is in it
    let cancel = () => {}
    if (sparing(navigator.connection)) setState('none')
    else cancel = whenCalm(host.current.parentElement, load)
    return () => {
      gone = true
      cancel()
      view?.dispose()
    }
  }, [doc])
  return (
    <div className="hero" aria-hidden="true">
      {doc === NEUTRAL && state !== 'live' && <Drawing />}
      {/* only after a failure: shown while loading, it would jump to the 3D view a moment later */}
      {still && state === 'none' && <img className="herostill" src={still} width="150" height="124" alt="" draggable="false" />}
      <div className="live" ref={host} />
    </div>
  )
}

// a white sheet in the light look, a black stage in the dark one (theme.css)
export function TodayStrip({ problem, day }) {
  const level = problem.difficulty[0].toUpperCase() + problem.difficulty.slice(1)
  // short when the page is folded, so the list starts high; a phone leaves the drawing out, and three.js with it
  const folded = useMedia(FOLDED)
  const phone = useMedia(PHONE)
  return (
    <section className={folded ? 'today compact' : 'today'} aria-labelledby="today-h">
      <div className="pitch">
        <p className="eyebrow">Today's problem · {DATE.format(new Date(`${day}T00:00:00Z`))}</p>
        {/* Why a link too: two readers clicked the title, as in the list below, and nothing happened */}
        <h2 id="today-h"><Link to={`/problems/${problem.slug}`}>{problem.title}</Link></h2>
        <p className="eyebrow">{[level, ...problem.topics].join(' · ')}</p>
        <Link className="btn solve" to={`/problems/${problem.slug}`}>
          <Icon name="play" />
          Solve it
        </Link>
      </div>
      {!phone && <Hero />}
    </section>
  )
}
