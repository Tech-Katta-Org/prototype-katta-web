import { useEffect, useState } from 'react'
import { localDate } from './dates.js'

// Why: a tab left open over midnight must show the new day's problem, streak and calendar
export function useToday() {
  const [day, setDay] = useState(localDate)
  useEffect(() => {
    // a look every minute is cheap and also catches a laptop that slept; the same value redraws nothing
    const check = () => setDay(localDate())
    const timer = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return day
}
