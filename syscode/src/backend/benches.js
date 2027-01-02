// Why this store, free of React: one owner of what stands beside a drawing for the new judge (each part's code and settings), kept in this browser
import { read, write } from './store.js'

export const SAVE_AFTER_MS = 400
const EMPTY = { code: {}, settings: {} }
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
export const isBench = (v) => isObject(v) && isObject(v.code) && isObject(v.settings) && Object.values(v.code).every((t) => typeof t === 'string') && Object.values(v.settings).every(isObject)
const without = (all, id) => Object.fromEntries(Object.entries(all).filter(([other]) => other !== id))
const key = (slug) => `engine.bench.${slug}`

export function createBench(slug, timers = globalThis) {
  let state = { ...read(key(slug), isBench, EMPTY), saved: true }
  let timer = null
  let dirty = false
  const listeners = new Set()
  const emit = () => listeners.forEach((listener) => listener())
  function flush() {
    timers.clearTimeout(timer)
    if (!dirty) return
    const saved = write(key(slug), { code: state.code, settings: state.settings })
    dirty = !saved
    state = { ...state, saved }
    emit()
  }
  function put(next) {
    state = { ...state, ...next, saved: false }
    dirty = true
    emit()
    timers.clearTimeout(timer)
    timer = timers.setTimeout(flush, SAVE_AFTER_MS)
  }
  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    flush,
    write: (id, text) => state.code[id] !== text && put({ code: { ...state.code, [id]: text } }),
    set: (id, name, value) => put({ settings: { ...state.settings, [id]: { ...state.settings[id], [name]: value } } }),
    // Why the typed file goes: it would say the old settings, and a new one is made from these
    setSettings: (id, settings) => put({ settings: { ...state.settings, [id]: settings }, code: without(state.code, id) }),
    setCode: (code) => put({ code }),
    reset: (id) => put({ code: without(state.code, id) }),
    // Why cleared: the canvas uses the ids of removed parts again, and a new part must not open with an old one's code
    // `given`: the settings a new part starts with
    added(id, from = null, given = null) {
      const next = { code: { ...state.code }, settings: { ...state.settings } }
      for (const kind of ['code', 'settings']) {
        if (from !== null && state[kind][from] !== undefined) next[kind][id] = state[kind][from]
        else delete next[kind][id]
      }
      if (from === null && given) next.settings[id] = given
      put(next)
    },
    replace: ({ code, settings }) => put({ code, settings }),
  }
}

// Why the newer fields are not asked for: tries kept before them must still open
const isPast = (v) => Array.isArray(v) && v.every((one) => isObject(one) && typeof one.at === 'string' && Number.isInteger(one.passed) && Number.isInteger(one.total) && isObject(one.doc) && isBench(one.bench))
const MOST_PAST = 12
// the last Submits with what was sent, newest first
export const readPast = (slug) => read(`engine.past.${slug}`, isPast, [])
export const addPast = (slug, one) => write(`engine.past.${slug}`, [one, ...readPast(slug)].slice(0, MOST_PAST))

const isPassed = (v) => isObject(v) && Object.values(v).every((at) => typeof at === 'string')
// slug -> when every test first passed
export const readEnginePassed = () => read('engine.passed', isPassed, {})
export const addEnginePassed = (slug, at) => slug in readEnginePassed() || write('engine.passed', { ...readEnginePassed(), [slug]: at })

// Every kept Submit of the problems `slugs`, newest first, as the rows of a list. Why from here: the profile's own list read
// only the old judge's, and said "No submissions yet" under "2 submissions in the past year"
export const pastRows = (slugs) =>
  slugs
    .flatMap((slug) => readPast(slug).map((one) => ({ slug, kind: 'design', id: one.at, createdAt: one.at, passed: one.passed === one.total && one.total > 0, title: `${one.passed} of ${one.total} tests` })))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
