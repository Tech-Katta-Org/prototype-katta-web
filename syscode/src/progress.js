// Why one store above the backend: the list, the plan, the bar and the calendar load once and never disagree
import { useSyncExternalStore } from 'react'
import * as backend from './backend/index.js'

// words for a failure that brought none, such as a lost connection
const say = (error) => error?.error ?? 'Something went wrong.'

// Why a factory: tests give it a backend that fails
export function createStore(api) {
  const listeners = new Set()
  // bookmarks being saved: shown at once, dropped again if the save fails
  const pending = new Map()
  let marks = new Set()
  let request = 0
  // how many bookmarks were saved, so a load can tell that its own list is older
  let saves = 0
  let watching = false
  let state = { status: 'loading', error: null, code: null, saveError: null, problems: [], progress: { problems: {}, hldPassed: {}, lldPassed: {} }, days: new Set(), streak: 0, activity: null, marks }

  // Why one place: every change makes one new snapshot with the pending bookmarks on top
  const emit = (patch) => {
    const shown = new Set(marks)
    for (const [slug, on] of pending) on ? shown.add(slug) : shown.delete(slug)
    state = { ...state, ...patch, marks: shown }
    for (const listener of listeners) listener()
  }

  // Why the counter: a slow older answer must not overwrite a newer one
  async function load() {
    const mine = ++request
    const before = saves
    if (!watching) {
      watching = true
      // another tab, or later another device, changed the data
      api.subscribe(load)
    }
    if (state.status === 'error') emit({ status: 'loading', error: null })
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const [problems, progress, activity, saved] = await Promise.all([api.listProblems(), api.getProgress(), api.getActivity({ tz }), api.getMarks()])
      if (mine !== request) return
      // a bookmark saved while this was loading may be missing from the answer
      if (saves === before) marks = new Set(saved)
      // a day counts as solved only when something on it was accepted
      const days = new Set(activity.days.filter((d) => d.accepted > 0).map((d) => d.date))
      emit({ status: 'ready', error: null, problems, progress, days, streak: activity.totals.currentStreak, activity })
    } catch (error) {
      // a failed refresh keeps what is already on screen
      if (mine === request && state.status !== 'ready') emit({ status: 'error', error: say(error), code: error?.status })
    }
  }

  // Why optimistic: a bookmark must answer at once, even over a slow network
  async function setMark(slug, on) {
    pending.set(slug, on)
    emit({})
    try {
      await api.setMark(slug, on)
      saves++
      on ? marks.add(slug) : marks.delete(slug)
      state = { ...state, saveError: null }
    } catch (error) {
      state = { ...state, saveError: say(error) }
    }
    // a newer press for the same problem stays pending
    if (pending.get(slug) === on) pending.delete(slug)
    emit({})
  }

  const subscribe = (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  return { load, setMark, subscribe, get: () => state }
}

export const store = createStore(backend)

// Why: every component reads the same snapshot and redraws together
// Why the third argument: test/briefs.test.mjs renders a page to markup in Node to count its words
export const useStore = () => useSyncExternalStore(store.subscribe, store.get, store.get)

// Why hldPassed: "solved" here means the design passed; the API's own "solved" also counts code
export const statusOf = (slug, { problems, hldPassed }) => (slug in hldPassed ? 'solved' : slug in problems ? 'tried' : 'todo')

// Why hasOwn and both apart: lists show HLD and LLD separately, and "solved" above stays HLD alone
export const halvesOf = (slug, { hldPassed, lldPassed = {} }) => ({ hld: Object.hasOwn(hldPassed, slug), lld: Object.hasOwn(lldPassed, slug) })

// Why a string: a row is memoised on plain values. Why words: which half is passed must not depend on colour
export function halfWords(slug, progress) {
  const { hld, lld } = halvesOf(slug, progress)
  return hld && lld ? 'HLD and LLD' : hld ? 'HLD' : lld ? 'LLD' : ''
}

// Why one function: the list, the plan and the profile then count the same way and cannot disagree
export function halfCounts(problems, progress) {
  const passed = problems.map((p) => halvesOf(p.slug, progress))
  return { hld: passed.filter((p) => p.hld).length, lld: passed.filter((p) => p.lld).length }
}
