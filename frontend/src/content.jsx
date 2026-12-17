// content: the article list and the problem list, fetched once per visit and shared by the sidebar, the ⌘K search and the
// pages, so no component asks for a list of its own and no row asks for anything (FRONTEND.md 3.2, 3.4).
import { createContext, useContext, useMemo } from 'react'
import { loadArticleList, loadProblemList, useAsync } from './hooks.js'
import { buildLearnIndex } from './learn/order.js'

const EMPTY_LEARN = buildLearnIndex([])
const ContentContext = createContext({ articles: { data: null, error: null, loading: true }, problems: { data: null, error: null, loading: true }, learn: EMPTY_LEARN })
export const useContent = () => useContext(ContentContext)

// loadArticleList / loadProblemList remember their promise, so these two calls are the only requests however often the
// provider re-renders; the problem page's drawer reads the same remembered list.
export const ContentProvider = ({ children }) => {
  const articles = useAsync(() => loadArticleList(), [])
  const problems = useAsync(() => loadProblemList(), [])
  // Sections, groups, lesson numbers and previous / next, built once per list (not per page or per row); the index pages, the
  // article page, the dashboard and the sidebar all read this one copy.
  const learn = useMemo(() => (articles.data ? buildLearnIndex(articles.data) : EMPTY_LEARN), [articles.data])
  const value = useMemo(() => ({ articles, problems, learn }), [articles, problems, learn])
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>
}
