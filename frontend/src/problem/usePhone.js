// usePhone: true on a phone-width screen (FRONTEND.md 4.1). The canvas tab changes shape there (parts list and part card become bottom sheets), and that
// is more than CSS can do, because the sheet's open state and the "Parts" button are React state.
import { useSyncExternalStore } from 'react'

// Why 768 and not the 900 of the stacked column: a tablet in portrait still has room for the side-by-side list and drawing, a phone does not.
// Keep this in step with the `max-width: 768px` block in problem.css, or the sheet and the CSS disagree about what a phone is.
export const PHONE_MAX = 768
const QUERY = `(max-width: ${PHONE_MAX}px)`

// Why a subscription: a phone turned sideways or a window dragged narrower must switch layout live, without a reload.
const subscribe = (fn) => {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', fn)
  return () => mq.removeEventListener('change', fn)
}
// Why `false` for the server value: the app is client-only, and "wide" is the layout that needs no extra controls.
export const usePhone = () => useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false)
