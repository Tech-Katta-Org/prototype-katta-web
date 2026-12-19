// useEstimate (K8): the Estimate block's rows (estimate.js), recomputed after canvas edits with no Run. Shares usePathChecks' one lazy load of the core and the
// lookup, and waits for quiet so a drag stays smooth.
import { useEffect, useMemo, useRef, useState } from 'react'
import { toSaveable } from '../canvas/doc.js'
import { partNames } from './names.js'
import { debounce } from './pathCheck.js'
import { estimateLoads } from './estimate.js'
import { loadCore } from './usePathChecks.js'

// Why 300 (longer than the path check's 150): the scale model is a heavier build than the path walk, and the estimate need not follow the arrow as it lands
const QUIET_MS = 300

// `open`: the block is unfolded. Why it gates the work: a folded estimate is read by nobody, so it costs nothing until the reader asks for it
export const useEstimate = (judge, doc, catalog, roles, open) => {
  const [env, setEnv] = useState(null)
  const [rows, setRows] = useState([])
  const usable = !!(open && judge && judge.traffic && Array.isArray(judge.functions) && judge.functions.length)
  useEffect(() => {
    if (!usable || env) return undefined
    let live = true
    loadCore().then((e) => live && setEnv(e), () => {})
    return () => { live = false }
  }, [usable, env])
  const latest = useRef(null)
  latest.current = { judge, doc, catalog, roles, env, usable }
  const check = useMemo(() => debounce(() => {
    const { judge: j, doc: d, catalog: c, roles: r, env: e, usable: u } = latest.current
    if (!u || !e || !j || !d || !c) return setRows([])
    try {
      setRows(estimateLoads({ judge: j, canvas: toSaveable(d, c), lookup: e.lookup, core: e.core, names: partNames(d, c, r) }))
    } catch {
      // Why swallowed: a design mid-edit the core cannot read must not break the Description; the block shows nothing until the next edit
      setRows([])
    }
  }, QUIET_MS), [])
  useEffect(() => {
    check()
  }, [judge, doc, catalog, roles, env, usable, check])
  useEffect(() => () => check.cancel(), [check])
  return usable ? rows : []
}
