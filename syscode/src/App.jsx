import { useEffect, useRef } from 'react'
import { ErrorBoundary } from './ErrorBoundary.jsx'
import { NotFound } from './pages/NotFound.jsx'
import { Plan } from './pages/Plan.jsx'
import { Problem } from './pages/Problem.jsx'
import { Problems } from './pages/Problems.jsx'
import { Profile } from './pages/Profile.jsx'
import { useRoute } from './router.js'
import { TopBar } from './shell/TopBar.jsx'

// one row per page of the router: what to draw and what the tab is called
const PAGES = {
  problems: [Problems, 'Problems'],
  problem: [Problem],
  plan: [Plan, 'Study plan'],
  profile: [Profile, 'Profile'],
  notFound: [NotFound, 'Page not found'],
}

// Why: one place that turns the address into the screen, its title and where focus goes
export function App() {
  const { page, slug, moves } = useRoute()
  const [Page, name] = PAGES[page]
  const main = useRef(null)
  const seen = useRef(moves)

  // the tab and the history list name the page
  useEffect(() => {
    document.title = `${name ?? slug} · syscode`
  }, [name, slug])

  // after a move (not on first load) keyboard and screen reader users start at the new content
  useEffect(() => {
    if (seen.current === moves) return
    seen.current = moves
    main.current.focus({ preventScroll: true })
  }, [moves])

  return (
    <>
      <TopBar page={page} />
      <main ref={main} className="page" tabIndex={-1}>
        {/* the key clears a shown error when the visitor goes elsewhere, and the bar stays usable */}
        <ErrorBoundary key={`${page}/${slug}`}>
          <Page slug={slug} />
        </ErrorBoundary>
      </main>
    </>
  )
}
