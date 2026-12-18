import { lazy, Suspense } from 'react'
import { ErrorBoundary } from './ErrorBoundary.jsx'
import { AuthProvider } from './auth.jsx'
import { ProgressProvider } from './progress.jsx'
import { SiteContext } from './site.js'
import { ContentProvider } from './content.jsx'
import { useRoute } from './router.js'
import { useAsync, useOnline } from './hooks.js'
import * as api from './api.js'
import { legacyListTarget } from './learn/sections.js'
import { Shell } from './shell/Shell.jsx'
import { SearchProvider } from './shell/search.jsx'
import { useTheme } from './shell/useTheme.js'
import { Home } from './pages/Home.jsx'
import { Problems } from './pages/Problems.jsx'
import { Articles } from './pages/Articles.jsx'
import { NotFound } from './pages/NotFound.jsx'
import { Redirect, LegacyArticle } from './pages/Redirect.jsx'
import { loadProblemPage } from './problem/lazy.js'
import { Loading } from './ui.jsx'

// React.lazy remembers a failed download for good, so a dropped connection would make "Try again" fail forever; retryable() builds a fresh
// lazy component on demand, and resetLazyPages (the boundary's onRetry) swaps them all.
const lazyPages = []
const retryable = (load) => {
  let Inner = lazy(load)
  const Page = (props) => <Inner {...props} />
  lazyPages.push(() => { Inner = lazy(load) })
  return Page
}
const resetLazyPages = () => lazyPages.forEach((reset) => reset())
// the problem page (editor, canvas) is its own chunk, so the shell and the lists load without it
const ProblemPage = retryable(() => loadProblemPage().then((m) => ({ default: m.ProblemPage })))
// Why these three are lazy too: the landing page is the first view for most visits and needs none of them. The article page carries the
// block renderer and the reading helpers, the dashboard its progress maths, the account page its sign-out forms; each loads on first visit.
const Article = retryable(() => import('./pages/Article.jsx').then((m) => ({ default: m.Article })))
const Dashboard = retryable(() => import('./pages/Dashboard.jsx').then((m) => ({ default: m.Dashboard })))
const Account = retryable(() => import('./pages/Account.jsx').then((m) => ({ default: m.Account })))
// the profile (heat map, ring, recent list) is its own chunk too: only a signed-in reader who opens it pays for it
const Profile = retryable(() => import('./pages/Profile.jsx').then((m) => ({ default: m.Profile })))

// what a lazy page shows while its code arrives: the same skeleton the data uses, so the chunk and the data are one loading moment
const PageFallback = () => <div className="page narrow"><Loading rows={5} /></div>

// picks the page for the current path; the key on slug pages makes a different slug start from a clean state
const Page = ({ route }) => {
  const { name, params, search } = route
  switch (name) {
    case 'landing': return <Home />
    case 'dashboard': return <Dashboard />
    case 'learn':
      // an old /learn?type=design style link names its section in the query
      return new URLSearchParams(search).get('type') ? <Redirect to={legacyListTarget(search)} /> : <Articles section={params.section} />
    case 'lesson': return <Article key={params.slug} section={params.section} slug={params.slug} />
    case 'problems': return <Problems />
    case 'problem': return <ProblemPage key={params.slug} slug={params.slug} />
    case 'legacyArticles': return <Redirect to={legacyListTarget(search)} />
    case 'legacyArticle': return <LegacyArticle slug={params.slug} />
    case 'account': return <Account />
    case 'profile': return <Profile />
    default: return <NotFound />
  }
}

// A page can throw while rendering or fail to download its chunk; the boundary keeps the header and tab bar alive and offers a way out.
// Keyed by the route so moving to another page starts clean. Suspense sits inside it so a slow chunk shows the skeleton, a failed one the boundary.
const GuardedPage = ({ route }) => (
  <ErrorBoundary resetKey={`${route.name}:${JSON.stringify(route.params)}`} onRetry={resetLazyPages}>
    <Suspense fallback={<PageFallback />}>
      <Page route={route} />
    </Suspense>
  </ErrorBoundary>
)

// Why a banner: when the connection drops, a failing page needs a reason the reader can see at once, and it goes away by itself on reconnect.
const OfflineBanner = () => {
  const online = useOnline()
  return online ? null : <p className="offline-bar" role="status">You are offline. Pages you have not opened yet will not load, and changes wait until you are back.</p>
}

// The problem page fills the window and scrolls inside its panels, with its own top bar; every other page sits in the shell.
const Frame = () => {
  const route = useRoute()
  // mounted once for the whole app so the theme follows the reader's choice (and the device, for "system") on every page
  useTheme()
  if (route.name === 'problem') {
    return (
      <div className="focus">
        <OfflineBanner />
        <main className="focus-main">
          <GuardedPage route={route} />
        </main>
      </div>
    )
  }
  return (
    <Shell route={route}>
      <OfflineBanner />
      <GuardedPage route={route} />
    </Shell>
  )
}

export const App = () => {
  // one site request for the whole visit; the landing page reads it
  const site = useAsync(() => api.getSite(), [])
  return (
    // the outermost boundary: a failure in a provider or the shell itself must also end in a message, never a white screen
    <ErrorBoundary resetKey="app">
    <AuthProvider>
      <ProgressProvider>
        <SiteContext.Provider value={site}>
          <ContentProvider>
            <SearchProvider>
              <Frame />
            </SearchProvider>
          </ContentProvider>
        </SiteContext.Provider>
      </ProgressProvider>
    </AuthProvider>
    </ErrorBoundary>
  )
}
