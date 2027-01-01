// Why this file: which test and which part the reader looks at, for the run that is on the screen
import { useMemo, useState } from 'react'
import { loadOf, readInside } from './read.js'

const NONE = new Map()

// `result` is the last run's, `stale` says the drawing or code changed since. Null when the result has nothing inside
export function useInside({ result, stale, names, onOpen }) {
  // Why once per result: reading thousands of requests again at every key press would make typing slow
  const tests = useMemo(() => readInside(result), [result])
  // Why kept with its result: a new run starts at its busiest second with the panel closed
  const [held, setHeld] = useState({})
  const mine = held.result === result ? held : { result, at: 0, look: null }
  const test = tests ? (tests[mine.at] ?? tests[0]) : null
  const load = useMemo(() => (test && !stale ? loadOf(test, names) : NONE), [test, stale, names])
  return useMemo(() => {
    if (!test) return null
    const set = (patch) => setHeld({ ...mine, ...patch })
    // Why the parts of all tests: a sentence of the result may name a part that this one test does not list
    const parts = [...new Set(tests.flatMap((one) => one.parts.map((part) => part.name)))]
    return {
      tests,
      test,
      at: tests.indexOf(test),
      stale,
      load,
      parts,
      // Why closed while stale: the insides are of another drawing
      look: stale ? null : mine.look,
      choose: (at) => set({ at }),
      setLook: (patch) => set({ look: { ...mine.look, ...patch } }),
      close: () => set({ look: null }),
      // Why the worst part when none is named: it is the one to look at
      open(name) {
        const worst = ['full', 'near'].map((state) => test.parts.find((part) => part.state === state)).find(Boolean) ?? test.parts[0]
        const here = parts.includes(name) ? name : worst.name
        // a part only another test knows: go to that test
        const at = test.parts.some((part) => part.name === here) ? mine.at : tests.findIndex((one) => one.parts.some((part) => part.name === here))
        set({ at, look: { part: here, tab: 'load', request: null } })
        onOpen?.()
      },
    }
  }, [tests, test, stale, load, mine.look, mine.at, result])
}
