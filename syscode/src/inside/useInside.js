// Why this file: which test and which part the reader looks at, for the run that is on the screen
import { useMemo, useState } from 'react'
import { chosenTest, heldFor, testFor } from './look.js'
import { loadOf, readInside } from './read.js'

const NONE = new Map()

// `result` is the last run's, `stale` says the drawing or code changed since. Null when the result has nothing inside
export function useInside({ result, stale, names, onOpen }) {
  // Why once per result: reading thousands of requests again at every key press would make typing slow
  const tests = useMemo(() => readInside(result), [result])
  // kept with its result, so that a new run starts anew
  const [held, setHeld] = useState({})
  const mine = heldFor(held, result, stale)
  // Why set while drawing, as React allows for state that follows a prop: the forgetting must stay after an Undo
  if (mine !== held && held.result === result) setHeld(mine)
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
      look: mine.look,
      choose: (at) => setHeld(chosenTest(mine, at)),
      setLook: (patch) => set({ look: { ...mine.look, ...patch } }),
      close: () => set({ look: null }),
      // Why the worst part when none is named: it is the one to look at. `under` names the tests a link stands under
      open(name, under) {
        const worst = ['full', 'near'].map((state) => test.parts.find((part) => part.state === state)).find(Boolean) ?? test.parts[0]
        const here = parts.includes(name) ? name : worst.name
        const at = testFor(tests, tests.indexOf(test), here, under)
        set({ at, look: { part: here, tab: 'load', request: null } })
        onOpen?.()
      },
    }
  }, [tests, test, stale, load, mine.look, mine.at, result])
}
