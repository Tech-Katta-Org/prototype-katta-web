// Why this file: one place that knows which articles exist and in what order, so the router, the rail, the bar and the tests agree
import { SECTIONS } from '../data/article-list.js'

export { SECTIONS }

// Why flat and in reading order: "Next" crosses groups and sections
export const ARTICLES = SECTIONS.flatMap((section) => section.groups.flatMap((group) => group.items.map((item) => ({ ...item, section, group }))))

// Why a Map: a slug such as "constructor" must not reach an inherited name
const AT = new Map(ARTICLES.map((article, at) => [article.slug, at]))

export const isArticle = (slug) => AT.has(slug)
export const articleOf = (slug) => ARTICLES[AT.get(slug)]
export const titleOfArticle = (slug) => articleOf(slug)?.title
export const neighbours = (slug) => ({ previous: ARTICLES[AT.get(slug) - 1] ?? null, next: ARTICLES[AT.get(slug) + 1] ?? null })
