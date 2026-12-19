// topbar: the small rules behind the problem page's top bar (FRONTEND.md 4.2), kept pure so they are tested.

// ⤮ "a random unsolved problem": from the problem list, the ones not solved and not the current one; if every other problem is solved, any other one (the
// button must always go somewhere while a second problem exists), and null only when there is no other problem. `rand` is injected (0 <= rand() < 1).
export const randomProblem = (problems, solved, currentSlug, rand = Math.random) => {
  const others = (problems || []).filter((p) => p.slug !== currentSlug)
  if (!others.length) return null
  const unsolved = others.filter((p) => !(solved && solved[p.slug] && solved[p.slug].status === 'solved'))
  const pool = unsolved.length ? unsolved : others
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))]
}

// What the Run and Submit buttons say and send: the design half (HLD), or the code half (LLD) while "Code each part" is on. `short` is the phone's visible word; the full
// name is always the accessible one.
export const actionNames = (phase) => {
  const p = phase === 'lld' ? 'LLD' : 'HLD'
  return { run: `Run for ${p}`, runShort: `Run ${p}`, submit: `Submit for ${p}`, submitShort: `Submit ${p}` }
}

// The ☰ button names the list the reader came from; the prototype has one list, so the name is its default. A function so F-steps with more lists change one line.
export const listName = () => 'All problems'
