// Why this file: some things differ in what is mounted, not only in how it looks, so the script asks the same questions as the CSS
import { useCallback, useSyncExternalStore } from 'react'

// Why 640: style.css repeats it for the top bar and the plan's button; change both together
export const PHONE = '(max-width: 640px)'
// Why 900: problem.css stacks the problem page's panels there, and the page scrolls
export const STACKED = '(max-width: 900px)'
// Why two halves: a narrow window, or a large phone held sideways, has no room for the side column or a box under a button
export const FOLDED = '(max-width: 860px), (max-width: 1023px) and (max-height: 500px)'

// Why 860: profile.css folds to one column there, and the profile page then changes the order of what it mounts
export const NARROW = '(max-width: 860px)'

// Why the external store: the first render already has the right answer, and rotating the phone redraws
export function useMedia(query) {
  // kept per query, so a render does not subscribe again
  const watch = useCallback(
    (changed) => {
      const media = matchMedia(query)
      media.addEventListener('change', changed)
      return () => media.removeEventListener('change', changed)
    },
    [query],
  )
  return useSyncExternalStore(watch, () => matchMedia(query).matches)
}
