// Sidebar: the left column on /home, /learn/* and /problems (FRONTEND.md 3.2): Home, the four article sections with
// read / total, Problems with solved / total, and You. Each row has its pastel dot. It folds to a rail (tk-side).
import { memo, useMemo } from 'react'
import { Link } from '../router.js'
import { useAuth } from '../auth.jsx'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { sectionById } from '../learn/sections.js'
import { Icon } from './icons.jsx'
import { PLACES, activePlace, problemTally, sectionTallies } from './places.js'

// The current section's lessons, in their series, under its row, with the open one marked (FRONTEND.md 3.2). Grouped once per
// list / section change, not per render.
const SectionLessons = ({ section, slug, articles, read }) => {
  const groups = useMemo(() => {
    const meta = sectionById(section)
    const bySeries = new Map()
    for (const a of articles || []) {
      if (!meta || a.type !== meta.type) continue
      if (!bySeries.has(a.series)) bySeries.set(a.series, [])
      bySeries.get(a.series).push(a)
    }
    return [...bySeries.entries()]
  }, [articles, section])
  if (groups.length === 0) return null
  return (
    <div className="side-sub lbl" role="group" aria-label={`${sectionById(section).name}: every lesson`}>
      {groups.map(([series, list]) => (
        <div key={series}>
          {groups.length > 1 && <p className="side-sub-h">{series}</p>}
          <ol>
            {list.map((a) => (
              <li key={a.slug}>
                <Link to={`/learn/${section}/${encodeURIComponent(a.slug)}`} aria-current={a.slug === slug ? 'page' : undefined}>
                  <span>{a.title}</span>
                  {read[a.slug] && <i className="tk" role="img" aria-label="Done">✓</i>}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  )
}

const Row = ({ place, on, count }) => (
  <Link to={place.path} className={`side-row${on ? ' on' : ''}`} aria-current={on ? 'page' : undefined} title={place.name}>
    {place.id === 'you' ? <Icon name="you" size={18} /> : <i className="sq" style={{ '--c': `var(--${place.colour})` }} aria-hidden="true" />}
    <span className="lbl">{place.name}</span>
    {count && <small className="cnt">{count}</small>}
  </Link>
)

// memo, and primitive props instead of the route object (a new object on every render, which would defeat memo): the sidebar only
// redraws when the page, its section or lesson, the fold, the lists or the progress change
export const Sidebar = memo(({ name, section, slug, folded, onToggle }) => {
  const { user } = useAuth()
  const { articles, problems } = useContent()
  const { progress } = useProgress()
  const active = activePlace({ name, params: { section } })

  // one pass over each list per change of list or progress, not one filter per row per render
  const tallies = useMemo(() => sectionTallies(articles.data, progress.articles), [articles.data, progress.articles])
  const solved = useMemo(() => problemTally(problems.data, progress.problems), [problems.data, progress.problems])

  // signed out there are no ticks to count, so only the total shows
  const countFor = (place) => {
    const t = place.section ? tallies[place.id] : place.id === 'problems' ? solved : null
    if (!t || t.total === 0) return ''
    return user ? `${t.done}/${t.total}` : String(t.total)
  }

  return (
    <aside className="side" aria-label="Sidebar">
      <nav className="side-nav" aria-label="Site sections">
        {PLACES.map((place) => (
          <div key={place.id}>
            {(place.id === 'concepts' || place.id === 'problems' || place.id === 'you') && (
              <p className="side-head lbl" aria-hidden="true">{place.id === 'concepts' ? 'Learn' : place.id === 'problems' ? 'Solve' : 'Account'}</p>
            )}
            <Row place={place} on={place.id === active} count={countFor(place)} />
            {name === 'lesson' && place.id === section && (
              <SectionLessons section={place.id} slug={slug} articles={articles.data} read={progress.articles} />
            )}
          </div>
        ))}
      </nav>
      <div className="side-foot">
        <button type="button" className="side-fold" onClick={onToggle} aria-pressed={folded} aria-label={folded ? 'Open the sidebar' : 'Fold the sidebar'} title={folded ? 'Open the sidebar' : 'Fold the sidebar'}>
          <Icon name="rail" size={18} />
          <span className="lbl">Fold</span>
        </button>
      </div>
    </aside>
  )
})
