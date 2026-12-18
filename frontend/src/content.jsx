// content: the article list and the problem list, fetched once per visit and shared by the sidebar, the ⌘K search and the
// pages, so no component asks for a list of its own and no row asks for anything (FRONTEND.md 3.2, 3.4).
import { createContext, useContext, useMemo } from 'react'
import { loadArticleList, loadProblemList, useAsync } from './hooks.js'
import { buildLearnIndex } from './learn/order.js'

const EMPTY_LEARN = buildLearnIndex([])
const EMPTY_LINKS = {}
// problemLinks: the API's mapping of the problems and challenges the articles name onto this site's problems (problem-links.json), so a
// "try it" card and the "Solve it" button resolve without a request of their own
const ContentContext = createContext({ articles: { data: null, error: null, loading: true }, problems: { data: null, error: null, loading: true }, learn: EMPTY_LEARN, problemLinks: {} })
export const useContent = () => useContext(ContentContext)

// loadArticleList / loadProblemList remember their promise, so these two calls are the only requests however often the
// provider re-renders; the problem page's drawer reads the same remembered list.
export const ContentProvider = ({ children }) => {
  const list = useAsync(() => loadArticleList(), [])
  const problems = useAsync(() => loadProblemList(), [])
  // the pages read `articles.data` as the plain list (the sidebar, search, the landing card); the groups and links are carried beside it
  const articles = useMemo(() => ({ ...list, data: list.data ? list.data.articles : null }), [list])
  // Sections, groups, lesson numbers and previous / next, built once per list (not per page or per row); the index pages, the
  // article page, the dashboard and the sidebar all read this one copy.
  const learn = useMemo(() => (list.data ? buildLearnIndex(list.data.articles) : EMPTY_LEARN), [list.data])
  const problemLinks = list.data ? list.data.problemLinks || {} : EMPTY_LINKS
  const value = useMemo(() => ({ articles, problems, learn, problemLinks }), [articles, problems, learn, problemLinks])
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>
}
