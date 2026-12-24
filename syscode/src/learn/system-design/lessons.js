// Why this file: one place that knows which lessons exist and in what order, so the router, the pages and the tests agree
import outline from './outline.json' with { type: 'json' }
import { TRACK } from './track.js'

export { TRACK, outline }

// Why flat and in outline order: "next lesson" crosses chapters
export const LESSONS = outline.chapters.flatMap((chapter) => chapter.lessons)
export const isLesson = (slug) => LESSONS.some((lesson) => lesson.slug === slug)
export const titleOfLesson = (slug) => LESSONS.find((lesson) => lesson.slug === slug)?.title

// Why written out and not a Vite glob: Node reads this file in the tests too; each lesson is still a chunk of its own
const FILES = {
  'one-request': () => import('./one-request.json', { with: { type: 'json' } }),
  'how-busy': () => import('./how-busy.json', { with: { type: 'json' } }),
  'almost-full': () => import('./almost-full.json', { with: { type: 'json' } }),
  'one-address': () => import('./one-address.json', { with: { type: 'json' } }),
  'one-spare': () => import('./one-spare.json', { with: { type: 'json' } }),
}

// Why hasOwn: a slug such as "constructor" must not reach an inherited name
export const loadLesson = (slug) => (Object.hasOwn(FILES, slug) ? FILES[slug]().then((module) => module.default) : Promise.reject({ status: 404, error: 'There is no such lesson.' }))

// Why numbers: the lessons point at each other as "lesson 5" and "chapter 10"
export const placeOf = (slug) => {
  const at = outline.chapters.findIndex((chapter) => chapter.lessons.some((lesson) => lesson.slug === slug))
  return { chapter: at + 1, lesson: outline.chapters[at].lessons.findIndex((lesson) => lesson.slug === slug) + 1 }
}

export const neighbours = (slug) => {
  const at = LESSONS.findIndex((lesson) => lesson.slug === slug)
  return { previous: LESSONS[at - 1] ?? null, next: LESSONS[at + 1] ?? null }
}
