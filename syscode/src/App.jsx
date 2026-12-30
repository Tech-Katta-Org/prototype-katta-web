import { lazy, Suspense, useEffect, useRef } from 'react'
import { account } from './account.js'
// Why imported here though the problem page comes later: the styles stay one file in one order, as they were before the page was split off
import './canvas/canvas.css'
import './problem/results.css'
import { ErrorBoundary } from './ErrorBoundary.jsx'
import { titleOfArticle } from './learn/articleIndex.js'
import { showsLessons, trackOf } from './learn/tracks.js'
import { Learn } from './pages/Learn.jsx'
import { NotFound } from './pages/NotFound.jsx'
import { Plan } from './pages/Plan.jsx'
import { Problems } from './pages/Problems.jsx'
import { store, useStore } from './progress.js'
import { useRoute } from './router.js'
import { TopBar } from './shell/TopBar.jsx'
import { useToday } from './useToday.js'
import { Skeleton } from './Waiting.jsx'

// Why lazy: most visits never open it, so it stays out of the first view
const Profile = lazy(() => import('./pages/Profile.jsx').then((m) => ({ default: m.Profile })))
const BuildList = lazy(() => import('./build/BuildList.jsx').then((m) => ({ default: m.BuildList })))
// Why lazy: the editor and the YAML reader are for this page only
const BuildProblem = lazy(() => import('./build/BuildProblem.jsx').then((m) => ({ default: m.BuildProblem })))
// Why lazy: the canvas brings the catalog of 188 parts, which the list, the plan and the lessons never use
const Problem = lazy(() => import('./pages/EngineProblem.jsx').then((m) => ({ default: m.EngineProblem })))

// Why the literal test and not CONTESTS: only this lets the build drop the chunks (as main.jsx does for the account)
const contests = import.meta.env.VITE_CONTESTS === '1' && import.meta.env.VITE_API_URL
const ContestList = contests ? lazy(() => import('./contest/ContestList.jsx').then((m) => ({ default: m.ContestList }))) : null
const ContestPage = contests ? lazy(() => import('./contest/ContestPage.jsx').then((m) => ({ default: m.ContestPage }))) : null
const RankingPage = contests ? lazy(() => import('./contest/RankingPage.jsx').then((m) => ({ default: m.RankingPage }))) : null
const ContestProblem = contests ? lazy(() => import('./contest/ContestProblem.jsx').then((m) => ({ default: m.ContestProblem }))) : null

// one row per page of the router: what to draw and what the tab is called
const PAGES = {
  problems: [Problems, 'Problems'],
  problem: [Problem],
  build: [BuildList, 'Build'],
  buildProblem: [BuildProblem],
  plan: [Plan, 'Study plan'],
  learn: [Learn],
  profile: [Profile, 'Profile'],
  notFound: [NotFound, 'Page not found'],
  // the router names these only with the flag
  ...(contests && { contests: [ContestList, 'Contests'], contest: [ContestPage, 'Contest'], contestRanking: [RankingPage, 'Ranking'], contestProblem: [ContestProblem] }),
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
  const { page, slug, id, lesson, draft, moves } = useRoute()
  const [Page, name] = PAGES[page]
  const main = useRef(null)
  const seen = useRef(moves)
  const today = useToday()

  // the data is loaded once, and again on a new day so the streak and calendar move on
  useEffect(() => {
    store.load()
  }, [today])

  // the tab and the history list name the page
  useEffect(() => {
    // a track is named by its title; a problem, which has no name here, by its slug. An article is named only when it shows
    const learn = () => (lesson && showsLessons(trackOf(slug), draft) && titleOfArticle(slug, lesson)) || trackOf(slug).title
    document.title = `${name ?? (page === 'learn' ? learn() : slug)} · syscode`
  }, [page, name, slug, lesson, draft])

  // after a move (not on first load) keyboard and screen reader users start at the new content
  useEffect(() => {
    if (seen.current === moves) return
    seen.current = moves
    main.current.focus({ preventScroll: true })
  }, [moves])

  // the problem page is a workspace with its own bar and fills the window
  const bare = page === 'problem' || page === 'contestProblem' || page === 'buildProblem'

  return (
    <>
      {!bare && <TopBar page={page} slug={slug} />}
      <SaveWarning />
      {account && <account.Overlays />}
      <main ref={main} className={bare ? 'bare' : 'page'} tabIndex={-1}>
        {/* the key clears a shown error when the visitor goes elsewhere, and the bar stays usable */}
        <ErrorBoundary key={`${page}/${id}/${slug}/${lesson}`}>
          <Suspense fallback={<Skeleton rows={6} />}>
            <Page slug={slug} id={id} lesson={lesson} draft={draft} />
          </Suspense>
        </ErrorBoundary>
      </main>
    </>
  )
}
