import { lazy, Suspense } from 'react'
import { AuthProvider } from './auth.jsx'
import { ProgressProvider } from './progress.jsx'
import { SiteContext } from './site.js'
import { ContentProvider } from './content.jsx'
import { useRoute } from './router.js'
import { useAsync } from './hooks.js'
import * as api from './api.js'
import { legacyListTarget } from './learn/sections.js'
import { Shell } from './shell/Shell.jsx'
import { SearchProvider } from './shell/search.jsx'
import { useTheme } from './shell/useTheme.js'
import { Landing } from './landing/Landing.jsx'
import { Dashboard } from './pages/Dashboard.jsx'
import { Problems } from './pages/Problems.jsx'
import { Articles } from './pages/Articles.jsx'
import { Article } from './pages/Article.jsx'
import { Account } from './pages/Account.jsx'
import { NotFound } from './pages/NotFound.jsx'
import { Redirect, LegacyArticle } from './pages/Redirect.jsx'
import { loadProblemPage } from './problem/lazy.js'
import { Loading } from './ui.jsx'

// the problem page (editor, canvas) is its own chunk, so the shell and the lists load without it
const ProblemPage = lazy(() => loadProblemPage().then((m) => ({ default: m.ProblemPage })))

// picks the page for the current path; the key on slug pages makes a different slug start from a clean state
const Page = ({ route }) => {
  const { name, params, search } = route
  switch (name) {
    case 'landing': return <Landing />
    case 'dashboard': return <Dashboard />
    case 'learn':
      // an old /learn?type=design style link names its section in the query
      return new URLSearchParams(search).get('type') ? <Redirect to={legacyListTarget(search)} /> : <Articles section={params.section} />
    case 'lesson': return <Article key={params.slug} section={params.section} slug={params.slug} />
    case 'problems': return <Problems />
    case 'problem': return <Suspense fallback={<div className="page narrow"><Loading /></div>}><ProblemPage key={params.slug} slug={params.slug} /></Suspense>
    case 'legacyArticles': return <Redirect to={legacyListTarget(search)} />
    case 'legacyArticle': return <LegacyArticle slug={params.slug} />
    case 'account': return <Account />
    default: return <NotFound />
  }
}

// The problem page fills the window and scrolls inside its panels, with its own top bar; every other page sits in the shell.
const Frame = () => {
  const route = useRoute()
  // mounted once for the whole app so the theme follows the reader's choice (and the device, for "system") on every page
  useTheme()
  if (route.name === 'problem') {
    return (
      <div className="focus">
        <main className="focus-main">
          <Page route={route} />
        </main>
      </div>
    )
  }
  return (
    <Shell route={route}>
      <Page route={route} />
    </Shell>
  )
}

export const App = () => {
  // one site request for the whole visit; the landing page reads it
  const site = useAsync(() => api.getSite(), [])
  return (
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
  )
}
