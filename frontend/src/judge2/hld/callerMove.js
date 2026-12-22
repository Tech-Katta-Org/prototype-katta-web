// callerMove: a saved Client part names its caller by id (`node.app`), and the new judge's problem.yaml names two problems' callers differently from the old judge
// file. A returning reader's Client parts would then match no caller: no starting Serves lists, and Run says `caller_not_on_canvas`. This renames the old ids.
// Pure, as servesStore.js is; useHld says when it runs.

// Old id -> new id, per problem. Why only these two: every later problem keeps its old ids in problem.yaml, so no other drawing needs a rename.
export const OLD_CALLERS = Object.freeze({
  'url-shortener': Object.freeze({ customer_app: 'customer', marketing_tool: 'marketing' }),
  'paste-bin': Object.freeze({ viewer_app: 'teammate', author_app: 'engineer' }),
})

// The canvas with old caller ids renamed; `callerIds` is the current problem's. Why both checks against it: an id the problem still has is not old, and a target it
// does not have (the description of another problem, for one render) would trade one unmatched id for another. Why Object.hasOwn: the slug and `app` are text a
// reader can influence, and "constructor" must find nothing. Returns the SAME document when nothing is renamed, so the page records and saves no change.
export const migrateCallers = (doc, slug, callerIds) => {
  if (!Object.hasOwn(OLD_CALLERS, slug)) return doc
  const table = OLD_CALLERS[slug]
  let moved = false
  // one pass over the parts, one copy of the node array, as migrateServes does
  const nodes = doc.nodes.map((n) => {
    if (!Object.hasOwn(table, n.app) || callerIds.includes(n.app) || !callerIds.includes(table[n.app])) return n
    moved = true
    return { ...n, app: table[n.app] }
  })
  return moved ? { ...doc, nodes } : doc
}
