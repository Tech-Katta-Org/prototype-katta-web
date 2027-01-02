// Why this file: the mode lives in the address (?mode=code), so reload and Back keep it. Kept free of LLD code: it is part of the first view
import { useSyncExternalStore } from 'react'

// Why one constant: hiding LLD again, should its judge fail, is then this one line
export const LLD_OPEN = true
// told to the hook after pushState, which fires no event of its own. Why not the router's: its event moves the focus to the top of the page
const CHANGED = 'syscode:mode'

// Why anything else is HLD: an address typed by hand must not give an empty screen
// Why two words: the address says "code", which a reader knows; links and bookmarks from before say "lld" and must still work
export const modeOf = (search) => (['code', 'lld'].includes(new URLSearchParams(search).get('mode')) ? 'lld' : 'hld')

// Why false: the new judge takes the drawing and its code as one design, so the lists show one "solved". Contests still judge the halves apart
export const lldOffered = () => false

// Why the parameter is removed for HLD: today's addresses stay as they are, and other parameters are left alone
export function modeSearch(search, mode) {
  const params = new URLSearchParams(search)
  if (mode === 'lld') params.set('mode', 'code')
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
  return { offered: LLD_OPEN, mode: LLD_OPEN ? modeOf(search) : 'hld', setMode }
}
