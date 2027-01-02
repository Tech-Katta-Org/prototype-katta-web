// Why this file: which test and which part the reader looks at, for the run that is on the screen
import { useMemo, useState } from 'react'
import { chosenTest, heldFor, partFor, startAt, testFor, wrongCopy } from './look.js'
import { loadOf, readInside, worstOf } from './read.js'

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
  const test = tests ? (tests[mine.at ?? startAt(tests)] ?? tests[0]) : null
  const load = useMemo(() => (test && !stale ? loadOf(test, names) : NONE), [test, stale, names])
  return useMemo(() => {
    if (!test) return null
    const set = (patch) => setHeld({ ...mine, ...patch })
    // Why the drawn parts, and of all tests: a sentence of the result names those, also one that this test does not list
    const parts = [...new Set(tests.flatMap((one) => one.boxes.map((box) => box.name)))]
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
      // `name`: a part of the shown test, or a drawn part, which opens the one of its machines to look at. Why the worst part
      // when none is named: it is the one to look at. `under` names the tests a link stands under, `asked` the wrong request
      open(name, under, asked) {
        const here = tests.indexOf(test)
        const wrong = name && wrongCopy(tests, name, asked)
        const at = wrong ? wrong.at : parts.includes(name) ? testFor(tests, here, name, under) : here
        const part = name ? partFor(tests[at], { part: wrong ? wrong.part : name }) : worstOf(test.parts)
        set({ at, look: { part: part.name, box: part.box, tab: 'load', request: wrong ? wrong.request : null } })
        onOpen?.()
      },
    }
  }, [tests, test, stale, load, mine.look, mine.at, result])
}
