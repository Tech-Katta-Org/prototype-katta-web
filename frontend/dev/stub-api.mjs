// stub-api: a tiny stand-in for the API that the browser scripts (the poster maker, the landing screenshots) route requests to, so they run with no
// database, no harness and no network. It answers only what the landing page asks for; everything else is an empty list or a 401, which the app handles.
export const stubSite = {
  name: 'Tech Katta',
  tagline: 'System design, practised like LeetCode.',
  nav: [],
  example: { name: 'Uber Eats', disclaimer: 'The numbers and designs are our own estimates, not Uber\'s.' },
  counts: { articles: { total: 2, bySection: { concepts: 1, 'interview-questions': 1 } }, problems: { total: 2, byDifficulty: { medium: 1, hard: 1 } } },
}
export const stubArticles = [
  { section: 'concepts', slug: 'caching', group: 'core', access: 'paid', title: 'Caching: keep hot data close', dek: 'Why and how', updated: '2026-11-09', readingMinutes: 5 },
  { section: 'interview-questions', slug: 'url-shortener', group: 'easy', access: 'free', title: 'URL shortener', dek: 'A guide', updated: '2026-11-09', readingMinutes: 7 },
]

// Routes every /v1/ call of `page` to the stub above. `json(route, status, body)` answers with CORS-free JSON because the page and the stub share an origin here.
export const routeStub = async (page) => {
  await page.route('**/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
    if (path.endsWith('/v1/site')) return json(200, stubSite)
    if (path.endsWith('/v1/articles')) return json(200, { articles: stubArticles, problemLinks: {} })
    if (path.endsWith('/v1/problems')) return json(200, { problems: [] })
    return json(401, { error: 'not signed in' })
  })
}
