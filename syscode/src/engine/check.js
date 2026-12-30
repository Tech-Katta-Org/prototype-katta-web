// Why this file: the judge reads the design while it is written and says at once what it can't take, so a mistake costs no run
import { useEffect, useState } from 'react'
import { checkDrawing } from '../backend/engine.js'
import { placeOf } from './drawing.js'

const PAUSE = 500
const NONE = []

// `made` is what toDrawing gives; answers [{ id, line, words }], the browser's own findings first
export function useCheck({ slug, version, made, on = true }) {
  const [found, setFound] = useState(NONE)
  const text = JSON.stringify(made.drawing)
  useEffect(() => {
    if (!on) return setFound(NONE)
    const stop = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const problems = await checkDrawing({ problem: slug, version, drawing: made.drawing }, { signal: stop.signal })
        if (!stop.signal.aborted) setFound(problems.map((one) => placeOf(one, made.names)))
      } catch {
        // Why silent: without this help Run still says what is wrong
        if (!stop.signal.aborted) setFound(NONE)
      }
    }, PAUSE)
    return () => {
      stop.abort()
      clearTimeout(timer)
    }
  }, [slug, version, text, on])
  return made.problems.length ? [...made.problems, ...found] : found
}
