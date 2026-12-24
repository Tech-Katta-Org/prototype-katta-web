import { useEffect, useRef, useState } from 'react'
import { Link } from '../Link.jsx'
import { Icon } from '../shell/icons.jsx'
import { Drawing } from './Drawing.jsx'

// Why one fixed drawing: a picture of the day's own design would give the answer away
const part = (id, component, x, z) => ({ id, component, pos: [x, 0, z] })
const NEUTRAL = {
  nodes: [part('a', 'client', -8, 3), part('b', 'server', 0, 0), part('c', 'sql-database', 8, 0)],
  groups: [],
  edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }],
}
const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

// Why lazy: three.js must not be part of the first view. `doc` must be a constant, or the scene is built again.
export function Hero({ doc = NEUTRAL }) {
  const host = useRef(null)
  const [live, setLive] = useState(false)
  useEffect(() => {
    let view = null
    let gone = false
    // Why: a failed download or a lost context leaves the line drawing
    const lost = () => {
      view?.dispose()
      view = null
      setLive(false)
    }
    import('../scene/view.js')
      .then(({ createScene }) => {
        if (gone) return
        view = createScene(host.current, { spin: true, labels: false, onLost: lost })
        if (!view) return
        view.setDoc(doc)
        setLive(true)
      })
      .catch(lost)
    return () => {
      gone = true
      view?.dispose()
    }
  }, [doc])
  return (
    <div className="hero" aria-hidden="true">
      {!live && <Drawing />}
      <div className="live" ref={host} />
    </div>
  )
}

// Why a black stage in both looks: it is the site's signature (theme.css)
export function TodayStrip({ problem, day }) {
  const level = problem.difficulty[0].toUpperCase() + problem.difficulty.slice(1)
  return (
    <section className="today" aria-labelledby="today-h">
      <div className="pitch">
        <p className="eyebrow">Today's problem · {DATE.format(new Date(`${day}T00:00:00Z`))}</p>
        <h2 id="today-h">{problem.title}</h2>
        <p className="eyebrow">{[level, ...problem.topics].join(' · ')}</p>
        <Link className="btn solve" to={`/problems/${problem.slug}`}>
          <Icon name="play" />
          Solve it
        </Link>
      </div>
      <Hero />
    </section>
  )
}
