// Why this file: lesson progress and kept drawings, written once for the signed-out reader and, under the user's id, for the signed-in one.
// It gets the storage functions handed in, because only the listed files may import store.js
import { BackendError } from './error.js'
import { isLessonDrawing, isLessonProgress, isObject } from './backup.js'

// `at` is '' or 'u.<id>.', so two people on one computer do not mix
export function lessonStore({ read, write }, at = '') {
  // Why entry by entry: storage is untrusted, and one hand-edited lesson must not lose the others
  const all = () => Object.fromEntries(Object.entries(read(`${at}lessons`, isObject, {})).filter(([, entry]) => isLessonProgress(entry)))
  const refuse = (what) => {
    throw new BackendError({ status: 507, error: `Your browser is not saving ${what}.` })
  }
  return {
    getLessons: async () => all(),
    // Why merged: a step is saved without knowing whether the lesson was done, and "done" is never taken back
    async saveLesson(track, slug, patch) {
      const lessons = all()
      const before = lessons[`${track}/${slug}`] ?? { step: 0, done: null }
      const next = { ...before, ...patch, done: before.done ?? patch.done ?? null }
      if (!write(`${at}lessons`, { ...lessons, [`${track}/${slug}`]: next })) refuse('your place in the lessons')
      return next
    },
    // null for none, and for a damaged copy: the lesson then opens with its own start
    getLessonDrawing: async (track, slug) => read(`${at}lessonDrawing.${track}/${slug}`, isLessonDrawing, null),
    // Why no await before the write: the page saves while it is being left
    async saveLessonDrawing(track, slug, doc) {
      if (!write(`${at}lessonDrawing.${track}/${slug}`, doc)) refuse('your drawing')
    },
  }
}
