import { useSyncExternalStore } from 'react'

// Why watched: the look button changes the attribute, and the pictures must follow
function watch(changed) {
  const seen = new MutationObserver(changed)
  seen.observe(document.documentElement, { attributes: true, attributeFilter: ['data-look'] })
  return () => seen.disconnect()
}

// Why the attribute: it is what the tokens of theme.css follow, so picture and card always match
// Why a third argument: React needs one to render without a document, as the tests do
export const useLook = () => useSyncExternalStore(watch, () => document.documentElement.dataset.look, () => 'light')
