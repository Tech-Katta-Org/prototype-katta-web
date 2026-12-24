// Why this file: the mode lives in the address (?mode=lld), so reload and Back keep it. Kept free of LLD code: it is part of the first view
import { useSyncExternalStore } from 'react'

// Why one constant: LLD stays hidden from readers until the whole mode works, and showing it to everybody is then this one line
export const LLD_OPEN = false
// told to the hook after pushState, which fires no event of its own. Why not the router's: its event moves the focus to the top of the page
const CHANGED = 'syscode:mode'

// Why anything else is HLD: an address typed by hand must not give an empty screen
export const modeOf = (search) => (new URLSearchParams(search).get('mode') === 'lld' ? 'lld' : 'hld')

// Why remembered for the visit: a reader who opened LLD keeps the switch after going back to HLD or on to another problem
let seen = false
export const lldOffered = (search) => (seen ||= LLD_OPEN || modeOf(search) === 'lld')

// Why the parameter is removed for HLD: today's addresses stay as they are, and other parameters are left alone
export function modeSearch(search, mode) {
  const params = new URLSearchParams(search)
  if (mode === 'lld') params.set('mode', 'lld')
  else params.delete('mode')
  return params.size ? `?${params}` : ''
}

// Why both events: the switch tells of its own moves, the browser of Back and Forward
const subscribe = (listener) => {
  addEventListener('popstate', listener)
  addEventListener(CHANGED, listener)
  return () => {
    removeEventListener('popstate', listener)
    removeEventListener(CHANGED, listener)
  }
}

// Why a history step: Back then returns to the mode the reader came from
const setMode = (mode) => {
  if (mode === modeOf(location.search)) return
  history.pushState(null, '', location.pathname + modeSearch(location.search, mode))
  dispatchEvent(new Event(CHANGED))
}

export function useMode() {
  const search = useSyncExternalStore(subscribe, () => location.search)
  const offered = lldOffered(search)
  return { offered, mode: offered ? modeOf(search) : 'hld', setMode }
}
