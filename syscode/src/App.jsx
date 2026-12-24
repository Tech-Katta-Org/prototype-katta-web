import { lazy, Suspense, useEffect, useRef } from 'react'
import { ErrorBoundary } from './ErrorBoundary.jsx'
import { NotFound } from './pages/NotFound.jsx'
import { Plan } from './pages/Plan.jsx'
import { Problem } from './pages/Problem.jsx'
import { Problems } from './pages/Problems.jsx'
import { store, useStore } from './progress.js'
import { useRoute } from './router.js'
import { TopBar } from './shell/TopBar.jsx'
import { useHome } from './useHome.js'
import { useToday } from './useToday.js'
import { Skeleton } from './Waiting.jsx'

// Why lazy: most visits never open it, so it stays out of the first view
const Profile = lazy(() => import('./pages/Profile.jsx').then((m) => ({ default: m.Profile })))

// Why lazy: only newcomers and /about need it, and it brings a 3D scene
const Landing = lazy(() => import('./pages/Landing.jsx').then((m) => ({ default: m.Landing })))

// one row per page of the router: what to draw and what the tab is called
const PAGES = {
  home: [null],
  about: [null, 'How it works'],
  problems: [Problems, 'Problems'],
  problem: [Problem],
  plan: [Plan, 'Study plan'],
  profile: [Profile, 'Profile'],
  notFound: [NotFound, 'Page not found'],
}

// Why one quiet line: the visitor must know that a change was not kept
function SaveWarning() {
  const { saveError } = useStore()
  return saveError ? (
    <p className="warn" role="status">
      {saveError}
    </p>
  ) : null
}

// Why: one place that turns the address into the screen, its title and where focus goes
export function App() {
  const { page, slug, moves } = useRoute()
  const [Own, name] = PAGES[page]
  const home = useHome(page)
  const landing = home === 'landing'
  const Page = landing ? Landing : Own
  const main = useRef(null)
  const seen = useRef(moves)
  const today = useToday()

  // the data is loaded once, and again on a new day so the streak and calendar move on
  useEffect(() => {
    store.load()
  }, [today])

  // the tab and the history list name the page
  useEffect(() => {
    document.title = page === 'home' ? 'syscode' : `${name ?? slug} · syscode`
  }, [page, name, slug])

  // after a move (not on first load) keyboard and screen reader users start at the new content
  useEffect(() => {
    if (seen.current === moves) return
    seen.current = moves
    main.current.focus({ preventScroll: true })
  }, [moves])

  // the problem page is a workspace with its own bar and fills the window
  const bare = page === 'problem'

  return (
    <>
      {!bare && <TopBar page={page} start={landing} />}
      <SaveWarning />
      <main ref={main} className={bare ? 'bare' : landing || home === 'wait' ? 'landing' : 'page'} tabIndex={-1}>
        {/* the key clears a shown error when the visitor goes elsewhere, and the bar stays usable */}
        <ErrorBoundary key={`${page}/${slug}`}>
          <Suspense fallback={landing ? null : <Skeleton rows={6} />}>
            {/* nothing under the bar until it is known which page '/' is */}
            {home !== 'wait' && <Page slug={slug} />}
          </Suspense>
        </ErrorBoundary>
      </main>
    </>
  )
}
