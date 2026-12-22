// submit: the pure rules of the marks a Submit leaves and of the two button halves (FRONTEND.md 7.3). The HLD judge's own Submit is judge2/hld/useHld.js.
// No React and no fetch, so the rules are unit-tested without a browser or a server.

// Which half a button judges: the design alone (HLD), or, with the stored `code` setting on, the code (LLD). One rule for the buttons and the shortcuts.
export const phaseOf = (settings) => (settings && settings.code ? 'lld' : 'hld')

// Why hidden once Accepted: the HLD mark is the smaller win, so a solved problem shows Solved only (the server sets the HLD time on Accepted too)
export const hldDone = (hldAccepted, accepted, slug) => Boolean(hldAccepted && hldAccepted[slug]) && !(accepted && accepted[slug])

// Where the progress map gets its Accepted marks from: the server's `accepted: { slug: time }`, or nothing
export const acceptedMap = (raw) => (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {})

// Why merge into the ticks: every list, the drawer, the dashboard and the sidebar already read `problems[slug].status`; an Accepted problem reads as solved there
// (the server ticks it too), with `accepted: true` so a place that can say the word does. The Accepted mark wins over a missing or removed tick (JUDGE.md 9.2).
export const mergeAccepted = (ticks, accepted) => {
  const out = { ...ticks }
  for (const [slug, at] of Object.entries(accepted)) out[slug] = { ...(out[slug] || {}), status: 'solved', at: (out[slug] && out[slug].at) || at, accepted: true }
  return out
}

// A problem Solved on the LLD judge reads as solved in every list too, without the old judge's `accepted` flag, whose words would name the wrong judge
export const mergeSolved = (ticks, passed) => {
  if (!Object.keys(passed).length) return ticks
  const out = { ...ticks }
  for (const [slug, at] of Object.entries(passed)) out[slug] = { ...(out[slug] || {}), status: 'solved', at: (out[slug] && out[slug].at) || at }
  return out
}

// The word on a problem's progress chip. Why the judges first: a Solved problem said "Attempted", and a hand-set "Solved" could say what no Submit had.
// `judged`: a judge's pass says it, so the chip has no menu. `tick`: the stored hand mark, shown only where no judge has passed anything
export const badgeOf = ({ solved, hld, accepted, assisted, tick }) => {
  if (solved) return { text: 'Solved', tone: 'badge-solved', judged: true }
  if (accepted) return assisted ? { text: 'Solved with solution (old judge)', tone: 'badge-assisted', judged: false } : { text: 'Accepted (old judge)', tone: 'badge-solved', judged: false }
  if (hld) return { text: 'HLD passed', tone: 'badge-attempted', judged: true }
  return { text: tick === 'solved' ? 'Solved' : tick === 'attempted' ? 'Attempted' : 'Not started', tone: tick ? `badge-${tick}` : '', judged: false }
}
