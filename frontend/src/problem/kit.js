// kit: the problem kit (K1). A problem's starting design is not an empty canvas but one Client per caller of the judge file's functions, each already set to
// that caller's role, in a column on the left. Why: a Run of an empty design only said "get_status comes from customer_app, which is not on the canvas: add it",
// and a reader had to find the Client, add it and pick its role before drawing anything that is the problem. Pure (no React, no fetch), so the rule is unit-tested.
import { addNode, setNodeApp } from '../canvas/doc.js'

// The callers the design must serve, in the order the judge file first names them, each with its title. Why from the functions and not only `clients`: a
// client nothing calls from needs no part on the canvas. A caller without a title in `clients` keeps its id, so a judge file in progress still gives a kit.
export const callersOf = (judge) => {
  const fns = judge && Array.isArray(judge.functions) ? judge.functions : []
  const titles = roleTitles(judge)
  const out = []
  for (const f of fns) {
    if (f && typeof f.client === 'string' && !out.some((c) => c.id === f.client)) out.push({ id: f.client, title: titles.get(f.client) || f.client })
  }
  return out
}

// client id -> title, the lookup the canvas labels and the result texts share (titleOf's `roles`). An empty map when there is no judge file yet.
export const roleTitles = (judge) =>
  new Map((judge && Array.isArray(judge.clients) ? judge.clients : []).filter((c) => c && typeof c.id === 'string').map((c) => [c.id, c.title || c.id]))

// Where the column sits: x = -10 with the camera aimed at x = -4, so on a phone (about 19 units wide at the default zoom) the clients are on screen at the left,
// and the free spot the sidebar's Add button picks (freeSpot around the camera's aim) is at x = 0, to their right. 6 units between rows: a part is 3 tall,
// so this leaves a gap the same size as the part.
export const KIT_X = -10
export const KIT_ROW = 6
export const KIT_VIEW = Object.freeze({ target: [-4, 0, 0], dist: 30, yaw: 0, pitch: 90 })

// The client component: the generic block whose block id is `client`. Why looked up and not hard-coded: the catalog comes from the API, and a catalog with
// no client block must give an empty kit rather than a part the server would refuse.
const clientComponent = (catalog) => {
  const c = catalog && Array.isArray(catalog.components) ? catalog.components.find((x) => x.provider === null && catalog.blockOf(x.id) === 'client') : null
  return c ? c.id : null
}

// The kit as a canvas document. No labels: a Client with a role already shows the role's title (titleOf), and leaving the label empty keeps it following a
// role the reader changes later. An empty document (no nodes) when there is no judge file, no callers or no client component: the canvas is then as before.
export const kitDoc = (judge, catalog) => {
  const callers = callersOf(judge)
  const component = clientComponent(catalog)
  let doc = { v: 1, nodes: [], groups: [], edges: [] }
  if (!component || callers.length === 0) return doc
  callers.forEach((c, i) => {
    // rows centred on z = 0, whole numbers so the saved document needs no rounding
    const z = (2 * i - (callers.length - 1)) * (KIT_ROW / 2)
    const r = addNode(doc, component, [KIT_X, Math.round(z)])
    // a caller id the server would refuse as an app is left unset rather than dropping the part
    doc = r.id ? setNodeApp(r.doc, r.id, c.id).doc || r.doc : r.doc
  })
  return { ...doc, view: { ...KIT_VIEW, target: [...KIT_VIEW.target] } }
}

// Whether a canvas is still the kit, untouched in every way that matters: the same parts (id, component, role), no labels, settings, files or groups, no
// arrows. Why positions are not compared: moving the starting clients is not a design the reader would lose, so "Copy to Canvas" over it needs no question.
export const isKit = (canvas, kit) => {
  if (!canvas || !kit || kit.nodes.length === 0) return false
  if (canvas.groups.length > 0 || canvas.edges.length > 0 || canvas.nodes.length !== kit.nodes.length) return false
  return canvas.nodes.every((n) => {
    const k = kit.nodes.find((x) => x.id === n.id)
    return !!k && n.component === k.component && n.app === k.app && !n.label && !n.props && !n.file && n.parent === undefined
  })
}

// Whether to lay the kit on this canvas: only on the starting design (no parts, groups or arrows, and no code or notes in the files), and only when there is a
// kit. Why the files too: a reader whose canvas is empty but who wrote code has started; putting parts back under that code would surprise them.
export const shouldSeed = (canvas, files, kit) => {
  if (!kit || kit.nodes.length === 0 || !canvas) return false
  if (canvas.nodes.length > 0 || canvas.groups.length > 0 || canvas.edges.length > 0) return false
  const hasFiles = Object.keys((files && files.files) || {}).length > 0
  const hasNotes = Object.values((files && files.notes) || {}).some((t) => t !== '')
  return !hasFiles && !hasNotes
}
