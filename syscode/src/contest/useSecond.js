import { useEffect, useState } from 'react'
import { onSecond } from './ticker.js'

// Why a hook: only the part showing a clock redraws; `onTick` lets the feed notice a sleeping computer
export function useSecond(onTick) {
  const [, tick] = useState(0)
  useEffect(
    () =>
      onSecond(() => {
        onTick()
        tick((n) => n + 1)
      }),
    [onTick],
  )
}
