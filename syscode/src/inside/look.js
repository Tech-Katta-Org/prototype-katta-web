// Why this file: the rules of what is open, kept pure so each is tested in Node; the hook and the pane only call them
import { capital } from './read.js'

// Why no test yet: which one opens depends on the tests of the run (startAt)
const closed = (result) => ({ result, at: null, look: null })

// Why not always the busiest second: when it passed, every part read "Fine" right beside a failure that another test found
export function startAt(tests) {
  const [first] = tests ?? []
  if (!first || first.second === null || !first.passed) return 0
  return Math.max(0, tests.findIndex((test) => !test.passed))
}

// What is open for this run. A new run starts closed. Once the run is stale the panel is forgotten,
// not only hidden: an Undo would otherwise open it again by itself and take the focus from the drawing
export function heldFor(held, result, stale) {
  if (held.result !== result) return closed(result)
  return stale && held.look ? { ...held, look: null } : held
}

// Why without the chosen request: its place in another test's list is another request
export const chosenTest = (held, at) => ({ ...held, at, look: held.look && { ...held.look, request: null } })

// The part to show. Why by name: in another test the same machine stands at another place, or is not there at all; then the one
// to look at of the same drawn part shows. A name may be a drawn part's too: a sentence and the drawing know only those
export function partFor(test, { part, box }) {
  const named = (name) => test.parts.find((one) => one.name === name)
  const drawn = (name) => named(test.boxes.find((one) => one.name === name)?.open)
  return named(part) ?? drawn(part) ?? drawn(box) ?? test.parts[0]
}

// the test to show a drawn part in: one of `wanted` (the names of the tests a link stands under) if it lists the part, else the shown one, else any that does
export function testFor(tests, at, part, wanted = []) {
  const has = (test) => test.boxes.some((one) => one.name === part)
  const named = (test) => wanted.includes(capital(test.test))
  if (has(tests[at]) && (!wanted.length || named(tests[at]))) return at
  const match = tests.findIndex((test) => named(test) && has(test))
  if (match >= 0) return match
  return has(tests[at]) ? at : tests.findIndex(has)
}

// Why only when the focus went with the panel (or with "Back to the result"): typing in the code also closes the panel,
// and moving the focus then would lose the rest of the words. A removed element leaves the focus on the page itself
export const focusGoesBack = (wasOpen, open, active, page) => wasOpen && !open && (!active || active === page)

// Why: "Look inside App" opened copy 1, green, while the wrong request had gone to copy 2. `asked`: { test, number } of the
// request that a failure card speaks of. Answers where it went: { at, part, request }, or null where the run does not say
export function wrongCopy(tests, name, asked) {
  const at = tests.findIndex((one) => capital(one.test) === asked?.test)
  const request = tests[at]?.requests.findIndex((one) => one?.number === asked.number) ?? -1
  if (request < 0) return null
  const copies = new Set(tests[at].parts.filter((one) => one.box === name || one.name === name).map((one) => one.name))
  const visits = tests[at].visits.filter((one) => one.request === request && copies.has(one.part))
  // Why the troubled visit first: with several, that is the one where it went wrong
  const visit = visits.find((one) => one.trouble) ?? visits.at(-1)
  return visit ? { at, part: visit.part, request } : null
}
