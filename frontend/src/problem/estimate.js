// estimate (K8): each part's expected load against its capacity, from the judge file's traffic and the canvas alone, with no Run. It is the HLD judge's own
// path (hldCanvas, buildLayout, hldProfiles) fed into the scale model (buildScale), then one pass at a multiple of the peak, so the figures come from the very
// load spreading, capacity and busy rules the scale tests use (JUDGE.md 5.5, 5.7) and never from maths of our own.

// Why 2 by default: the generic headroom stress test asks a design to hold 2 x the peak (generic.js SCALE_DEFAULTS.headroom); a problem may tune that figure
export const DEFAULT_HEADROOM = 2

// the headroom a problem asks for: its `generic.scale.headroom` when it is a number, else the generic default. Why read here: the estimate should say what the stress test will ask
export const headroomOf = (judge) => {
  const h = judge && judge.generic && judge.generic.scale && judge.generic.scale.headroom
  return typeof h === 'number' && h > 0 ? h : DEFAULT_HEADROOM
}

// Why these roles are left out: callers start traffic and outside services belong to the problem (scale.js NEVER_REMOVED), so neither has a capacity the reader sizes
const SKIP_ROLES = new Set(['source', 'sink'])

// Rows for the Estimate block: [{ id, name, load, capacity, status }] in canvas order, for the parts that carry load at `mult` x the peak.
//   load: requests per second at that traffic; capacity: what the part holds (null when nothing limits it); status: 'ok' | 'hot' | 'overloaded' (the core's own bands)
// Returns [] when the core is not loaded or the design cannot be read yet (mid-edit), so the Description never breaks.
export const estimateLoads = ({ judge, canvas, lookup, core, names, mult }) => {
  if (!judge || !judge.traffic || !canvas || !lookup || !core || !core.buildScale) return []
  const c = core.hldCanvas(canvas, lookup)
  const layout = core.buildLayout(c, lookup)
  const { raws, facts, declared } = core.hldProfiles({ judge, layout })
  const hitOf = core.hitRatios(raws, judge.functions || [], declared.caches || {}, facts)
  const model = core.buildScale({ canvas: c, layout, lookup, judge, raws, hitOf, declared })
  const view = model.pass(model.base, mult === undefined ? headroomOf(judge) : mult)
  const rows = []
  for (let i = 0; i < model.n; i++) {
    if (SKIP_ROLES.has(model.role[i])) continue
    const load = view.inR[i] + view.inW[i]
    if (!(load > 0)) continue
    const u = view.util[i]
    // Why capacity as load / busy: busy is the core's load-over-capacity sum across reads and writes (simModel.utilisationOf), so this is the one figure that
    // matches its verdict even for a part whose reads and writes have different limits
    const capacity = u > 0 ? load / u : null
    rows.push({ id: model.ids[i], name: (names && names.get(model.ids[i])) || model.nameOf(i), load, capacity, status: core.statusOf(u) })
  }
  return rows
}

// one row in words: "App server: ~1,880 req/s of 1,000 → over". Why words for the state too: colour alone is not enough (the contract table's rule)
const fmt = (n) => Math.round(n).toLocaleString('en-US')
const WORD = { ok: 'fits', hot: 'busy', overloaded: 'over' }
export const estimateText = (r) => `${r.name}: ~${fmt(r.load)} req/s of ${r.capacity === null ? 'no limit' : fmt(r.capacity)} → ${WORD[r.status] || r.status}`
