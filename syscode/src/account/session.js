// Why a tiny store: the sign-in button, the signed-out line and the menu must agree
import { useSyncExternalStore } from 'react'

// `leaving`: sign-out or deletion is finishing; `left` is what the sign-out question lists
let state = { ended: false, signingIn: false, failed: null, leaving: false, left: null }
const listeners = new Set()

export const session = {
  get: () => state,
  set(patch) {
    state = { ...state, ...patch }
    listeners.forEach((listener) => listener())
  },
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
export const useSession = () => useSyncExternalStore(session.subscribe, session.get)
