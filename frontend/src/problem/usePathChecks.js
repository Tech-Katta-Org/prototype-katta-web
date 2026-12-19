// usePathChecks (K5): the live Path rows of the Description's contract table, recomputed after every canvas edit with no Run. The judge core's design-only
// rules and the component lookup are loaded once, lazily (the page's first view does not pay for them), and the check waits for 150 ms of quiet so a drag
// stays smooth (pathCheck.js debounce).
import { useEffect, useMemo, useRef, useState } from 'react'
import { toSaveable } from '../canvas/doc.js'
import { partNames } from './names.js'
import { debounce, functionPaths } from './pathCheck.js'

// Why 150: long enough that a drag's stream of edits runs the check once, short enough that the row turns ✓ as the arrow lands
const QUIET_MS = 150

// One shared load of the core and the lookup for the page's life. Why a module promise: every problem page opened in the session reuses it
let loaded = null
// Why exported: the Estimate block (useEstimate.js) shares this one load instead of fetching the core twice
export const loadCore = () => {
  loaded = loaded || Promise.all([import('../judge/vendor/judge-static.js'), import('../judge/vendor/components.json'), import('../judge/lookup.js')]).then(([core, comps, lk]) => ({ core, lookup: lk.buildLookup(comps.default || comps) }))
  // a failed load (offline) is forgotten, so the next problem page tries again instead of keeping a rejected promise
  loaded.catch(() => { loaded = null })
  return loaded
}

export const usePathChecks = (judge, doc, catalog, roles) => {
  const [env, setEnv] = useState(null)
  const [rows, setRows] = useState([])
  const hasFns = !!(judge && Array.isArray(judge.functions) && judge.functions.length)
  useEffect(() => {
    if (!hasFns || env) return undefined
    let live = true
    loadCore().then((e) => live && setEnv(e), () => {})
    return () => { live = false }
  }, [hasFns, env])
  // the check itself, debounced; the latest inputs are read through a ref so the debounced function is made once
  const latest = useRef(null)
  latest.current = { judge, doc, catalog, roles, env }
  const check = useMemo(() => debounce(() => {
    const { judge: j, doc: d, catalog: c, roles: r, env: e } = latest.current
    if (!e || !j || !d || !c) return setRows([])
    try {
      setRows(functionPaths({ judge: j, canvas: toSaveable(d, c), lookup: e.lookup, core: e.core, names: partNames(d, c, r), clientTitles: r }))
    } catch {
      // Why swallowed: a design mid-edit the core cannot read must not break the Description; the column simply shows nothing until the next edit
      setRows([])
    }
  }, QUIET_MS), [])
  useEffect(() => {
    check()
  }, [judge, doc, catalog, roles, env, check])
  useEffect(() => () => check.cancel(), [check])
  return hasFns ? rows : []
}
