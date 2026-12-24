import { useSyncExternalStore } from 'react'

// Why watched: the look button and the system setting both change the attribute, and the pictures must follow
function watch(changed) {
  const seen = new MutationObserver(changed)
  seen.observe(document.documentElement, { attributes: true, attributeFilter: ['data-look'] })
  return () => seen.disconnect()
}

// Why the attribute: it is what the tokens of theme.css follow, so picture and card always match
export const useLook = () => useSyncExternalStore(watch, () => document.documentElement.dataset.look)
