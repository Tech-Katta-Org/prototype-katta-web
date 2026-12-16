import { AuthProvider } from './auth.jsx'
import { ProgressProvider } from './progress.jsx'
import { SiteContext } from './site.js'
import { Header } from './Header.jsx'
import { useRoute } from './router.js'
import { useAsync } from './hooks.js'
import * as api from './api.js'
import { Home } from './pages/Home.jsx'
import { Problems } from './pages/Problems.jsx'
import { Articles } from './pages/Articles.jsx'
import { Article } from './pages/Article.jsx'
import { Account } from './pages/Account.jsx'
import { NotFound } from './pages/NotFound.jsx'
import { ProblemPage } from './problem/ProblemPage.jsx'

// picks the page for the current path; the key on slug pages makes a different slug start from a clean state
const Page = () => {
  const { name, params } = useRoute()
  switch (name) {
    case 'home': return <Home />
    case 'problems': return <Problems />
    case 'problem': return <ProblemPage key={params.slug} slug={params.slug} />
    case 'articles': return <Articles />
    case 'article': return <Article key={params.slug} slug={params.slug} />
    case 'account': return <Account />
    default: return <NotFound />
  }
}

export const App = () => {
  // one site request for the whole visit; the header and the home page both read it
  const site = useAsync(() => api.getSite(), [])
  return (
    <AuthProvider>
      <ProgressProvider>
        <SiteContext.Provider value={site}>
          <div className="app">
            <Header />
            <main>
              <Page />
            </main>
          </div>
        </SiteContext.Provider>
      </ProgressProvider>
    </AuthProvider>
  )
}
