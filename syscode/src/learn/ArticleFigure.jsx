// Why this file: renovate's figures are reused and not copied, so this is only what shows one: a title, the drawing when there is one, and the caption
import { Component, useEffect, useRef, useState } from 'react'
import { useMedia } from '../useMedia.js'
import { inline } from './inline.jsx'

// Why lazy: each module is tens of KB, and only an article with its figures needs it. The names are those of dev/articles.mjs FIGURE_FILES
const MODULES = {
  networking: () => import('@renovate/figs/concepts/networking-essentials.jsx'),
  redis: () => import('@renovate/figs/components/redis.jsx'),
  caching: () => import('@renovate/figs/concepts/caching.jsx'),
  sharding: () => import('@renovate/figs/concepts/sharding.jsx'),
  'numbers-to-know': () => import('@renovate/figs/concepts/numbers-to-know.jsx'),
  'database-indexing': () => import('@renovate/figs/concepts/database-indexing.jsx'),
  'scaling-reads': () => import('@renovate/figs/concepts/scaling-reads.jsx'),
}

// Why: a drawing that throws must leave its caption and the article standing, not an empty box
class Fallback extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

// Why: the figures loop for ever, and an article holds many; the ones off screen must not cost a phone its battery
function usePauseOffscreen(box, running) {
  useEffect(() => {
    if (!running) return
    const seen = new IntersectionObserver((entries) => {
      // Why the last: a busy page gets several at once, and only the newest is true
      const entry = entries.at(-1)
      const svg = box.current?.querySelector('svg')
      if (entry.isIntersecting) svg?.unpauseAnimations()
      else svg?.pauseAnimations()
    })
    seen.observe(box.current)
    return () => seen.disconnect()
  }, [box, running])
}

function Drawing({ figure, id, n, example }) {
  // Why asked here and not above: only a loaded drawing moves, and the page can then be rendered by a test without a browser
  const still = useMedia('(prefers-reduced-motion: reduce)')
  const box = useRef(null)
  usePauseOffscreen(box, !still)
  const title = figure.title(example.toUpperCase())
  return (
    <>
      <p className="afig-title" aria-hidden="true">
        {n ? `FIG. ${String(n).padStart(2, '0')} · ${title}` : title}
      </p>
      {/* Why focus and a name: on a phone the drawing is wider than its box and is moved with the keys too */}
      <div className="afig-art" role="region" aria-label={title} tabIndex={0} ref={box}>
        <figure.C still={still} uid={`-${id}`} />
      </div>
    </>
  )
}

// Why the caption alone without a module for this id: renovate shows the same
export function ArticleFigure({ id, from, n, cap, example }) {
  const [figure, setFigure] = useState(null)
  // Why in an effect: the text never waits for its drawings
  useEffect(() => {
    if (!from) return
    let live = true
    // a module that cannot be fetched leaves the caption, which is already on screen
    MODULES[from]().then(
      (module) => live && setFigure(() => module.FIGS[id] ?? null),
      () => {},
    )
    return () => {
      live = false
    }
  }, [from, id])
  return (
    <figure className={figure ? 'afig on' : 'afig'}>
      {figure && (
        <Fallback>
          <Drawing figure={figure} id={id} n={n} example={example} />
        </Fallback>
      )}
      {cap && <figcaption>{inline(cap)}</figcaption>}
    </figure>
  )
}
