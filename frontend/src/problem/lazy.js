// lazy: the problem page's code is its own chunk, loaded when a problem is first opened (FRONTEND.md 1 rule 5, 3.7). The list's
// rows call prefetchProblemPage on hover and focus, so the chunk is usually there before the click, as tech.katta.cc's
// prefetchIslands does. The import is remembered by the module system, so calling this per row costs nothing after the first.
export const loadProblemPage = () => import('./ProblemPage.jsx')
export const prefetchProblemPage = () => {
  loadProblemPage().catch(() => {}) // a failed prefetch is retried by the real navigation
}
