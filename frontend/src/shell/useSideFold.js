// useSideFold: whether the sidebar is folded to its 56 px rail, kept per reader in tk-side ("rail" or "full").
import { useCallback, useSyncExternalStore } from 'react'

export const SIDE_KEY = 'tk-side'
const CHANGED = 'tk-side-change'

// Memory fallback for blocked storage, so the fold button still works for the visit (same reasoning as the theme's).
let memory = null
const read = () => {
  if (memory) return memory
  try {
    return window.localStorage.getItem(SIDE_KEY) === 'rail' ? 'rail' : 'full'
  } catch {
    return 'full'
  }
}
const subscribe = (fn) => {
  const onStorage = (e) => (e.key === SIDE_KEY || e.key === null) && fn()
  window.addEventListener(CHANGED, fn)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGED, fn)
    window.removeEventListener('storage', onStorage)
  }
}

export const useSideFold = () => {
  const mode = useSyncExternalStore(subscribe, read, () => 'full')
  const toggle = useCallback(() => {
    const next = read() === 'rail' ? 'full' : 'rail'
    try {
      window.localStorage.setItem(SIDE_KEY, next)
      memory = null
    } catch {
      memory = next
    }
    window.dispatchEvent(new Event(CHANGED))
  }, [])
  return { folded: mode === 'rail', toggle }
}
