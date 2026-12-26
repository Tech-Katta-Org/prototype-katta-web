// Why this file: one place that knows which articles exist and in what order, so the router, the rail, the bar and the tests agree.
// Every question names a track, so "Next", the rail and the counts can never leave it
import { TRACK_SECTIONS } from '../data/article-list.js'

// Why built once: the answers are asked on every render
const INDEX = new Map(
  Object.entries(TRACK_SECTIONS).map(([track, sections]) => {
    // Why flat and in reading order: "Next" crosses groups and sections
    const articles = sections.flatMap((section) => section.groups.flatMap((group) => group.items.map((item) => ({ ...item, section, group }))))
    // Why a Map: a slug such as "constructor" must not reach an inherited name
    return [track, { sections, articles, at: new Map(articles.map((article, at) => [article.slug, at])) }]
  }),
)

// a track with no article has no pages to show, whatever its switch says
export const hasArticles = (track) => Boolean(INDEX.get(track)?.articles.length)
export const sectionsOf = (track) => INDEX.get(track).sections
export const articlesOf = (track) => INDEX.get(track).articles
export const isArticle = (track, slug) => Boolean(INDEX.get(track)?.at.has(slug))
export const articleOf = (track, slug) => INDEX.get(track)?.articles[INDEX.get(track).at.get(slug)]
export const titleOfArticle = (track, slug) => articleOf(track, slug)?.title
export const neighbours = (track, slug) => {
  const { articles, at } = INDEX.get(track)
  return { previous: articles[at.get(slug) - 1] ?? null, next: articles[at.get(slug) + 1] ?? null }
}
