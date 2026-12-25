// The one door into the HLD judge for the browser: what the web app needs from backend/judge2/hld, named once. dev/judge-bundle.mjs bundles this file (with
// '@katta/hld-judge' pointing at the API checkout) into src/judge2/hld/vendor/hld-judge.js, so the page never reaches into the API repo itself.
// Why it names only the HLD judge: the two judges share no code (21 section 8), so this file may never import from backend/judge/ or backend/judge2/lld
// (test/unit/hld-bundle.test.mjs checks the whole import graph).
// Why runHld: Run for HLD (H8 part 2) judges a drawing in the browser with the public files only; the same code answers Submit on the server.
import { HldLoadError, blocksFromComponents, buildCapacity, buildDesignGraph, loadProblemSpec, parseYaml } from '@katta/hld-judge/load/index.js'
import { computePaths } from '@katta/hld-judge/route/index.js'
import { computeCosts } from '@katta/hld-judge/costs/index.js'
import { priceDesign } from '@katta/hld-judge/price/index.js'
import { KIND_OPS } from '@katta/hld-judge/engine/ops.js'
import testPlan from '@katta/hld-judge/tests/plan.js'
import judgeData from '@katta/hld-judge/browserData.js'

export { runHld } from '@katta/hld-judge/browser.js'
// Why parseYaml too: the problem page reads problem.yaml with the judge's own parser (duplicate keys fail, as in the judge), so page and judge never read a text two ways
export { parseYaml }

// Why parsed once per page and kept: the capacity table is about 1,700 lines and the component list is the whole catalog; neither changes while the page is open, and
// the meter (H9b) prices the drawing on every edit, so reparsing them per edit would be the repeated heavy work the plan rules out (22 section 1).
let judgeConfig = null
const config = () => {
  if (!judgeConfig) {
    judgeConfig = {
      capacity: buildCapacity(parseYaml(judgeData['capacity.yaml'], 'capacity.yaml')),
      blocks: blocksFromComponents(JSON.parse(judgeData['components.json'])),
    }
  }
  return judgeConfig
}

// The two public texts as the judge's own problem spec. Why one function: the meter and the targets read a problem the same way browser.js does.
const specOf = async ({ problemYaml, hldYaml }) => {
  if (typeof problemYaml !== 'string' || typeof hldYaml !== 'string') throw new TypeError('problemYaml and hldYaml must be strings')
  // Why the slug from the file: the same rule as browser.js, so the store answers the paths loadProblemSpec asks for
  const slug = parseYaml(problemYaml, 'problem.yaml')?.slug ?? 'problem'
  const texts = new Map([[`${slug}/problem.yaml`, problemYaml], [`${slug}/hld/hld.yaml`, hldYaml]])
  return loadProblemSpec({ readText: async (p) => texts.get(p) ?? null }, slug)
}

// What a design is judged on, for the description: the judge's own plan of the generic rows with this problem's settings and skips (no problem rows are passed,
// so no hidden test file is involved; generic.yaml and hld.yaml are both public in this bundle). Why from the plan and not typed in the page: a retuned number
// (a problem's own busy day) shows as it is judged. null means the problem skips that test.
export const judgedTargets = async (files) => {
  const spec = await specOf(files)
  const plan = testPlan.buildTestPlan({ spec, generic: parseYaml(judgeData['tests/generic.yaml'], 'tests/generic.yaml'), mode: 'submit' })
  const row = (id) => plan.find((e) => e.id === id && !e.skipped) || null
  return {
    headroom: row('H-G09')?.params.min_multiplier ?? null,
    // `busyDay` says the test runs at all, `busy` how hard, so a page can still say "well above the peak" without a number
    busyDay: row('H-G08') !== null,
    busy: row('H-G08')?.params.multiplier ?? null,
    partDown: row('H-G12') !== null,
    zoneDown: row('H-G13') !== null,
  }
}

// What one unit of each canvas block can do: { block: [{ name, value, scope, estimate }] }, from capacity.yaml, for the part card. Why only the limits an op
// spends (ops.js): those are the rates the judge holds a part to when requests arrive.
export const unitRates = () => {
  const out = {}
  for (const [kindId, kind] of Object.entries(config().capacity.kinds)) {
    // Why the storage of a SQL shard besides: the "Data growth" check fails on it, and no operation spends it, so the card never showed it
    const names = [...new Set([...Object.values(KIND_OPS[kindId]?.ops ?? {}).map((op) => op.limit), ...(kind.canvasKind === 'sql-database' ? ['max_storage_tib'] : [])])]
    const rates = names.filter((n) => kind.limits[n]).map((n) => ({ name: n, value: kind.limits[n].value, scope: kind.limits[n].scope, estimate: kind.limits[n].estimate === true }))
    if (rates.length) out[kind.canvasKind] = rates
  }
  return out
}

// createMeter: the cost meter above the canvas (22 section 10, H9b) for one problem, from its two public texts. It returns price(design, table), which prices a canvas
// drawing with the price table GET /v1/hld/prices serves.
// Why these exact steps (design graph, paths, costs, priceDesign): they are the ones judgeDesign takes to make HldResult.baseCost (judge.js, tests/context.js), so the
// meter's total equals the judge's base cost for the same drawing, which the plan requires ("meter and verdict agree"); the tests below the API's own price test check it.
// Why price() answers null for an unreadable drawing: the judge then gives no base cost either (a Design Error H-G00), and the meter must say "no price yet", never $0.
export const createMeter = async (files) => {
  const { capacity, blocks } = config()
  const spec = await specOf(files)
  const endpointKeys = spec.endpoints.map((e) => e.key)
  return (design, table) => {
    let graph
    try {
      graph = buildDesignGraph(design, capacity, { endpointKeys, blocks })
    } catch (e) {
      if (e instanceof HldLoadError && e.code === 'invalid_design') return null
      throw e
    }
    return priceDesign({ design: graph, costs: computeCosts(spec, graph, computePaths(spec, graph)), spec }, table)
  }
}
