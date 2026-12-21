// The one door into the HLD judge for the browser: what the web app needs from backend/judge2/hld, named once. dev/judge-bundle.mjs bundles this file (with
// '@katta/hld-judge' pointing at the API checkout) into src/judge2/hld/vendor/hld-judge.js, so the page never reaches into the API repo itself.
// Why it names only the HLD judge: the two judges share no code (21 section 8), so this file may never import from backend/judge/ or backend/judge2/lld
// (test/unit/hld-bundle.test.mjs checks the whole import graph).
// Why runHld: Run for HLD (H8 part 2) judges a drawing in the browser with the public files only; the same code answers Submit on the server.
import { HldLoadError, blocksFromComponents, buildCapacity, buildDesignGraph, loadProblemSpec, parseYaml } from '@katta/hld-judge/load/index.js'
import { computePaths } from '@katta/hld-judge/route/index.js'
import { computeCosts } from '@katta/hld-judge/costs/index.js'
import { priceDesign } from '@katta/hld-judge/price/index.js'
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

// createMeter: the cost meter above the canvas (22 section 10, H9b) for one problem, from its two public texts. It returns price(design, table), which prices a canvas
// drawing with the price table GET /v1/hld/prices serves.
// Why these exact steps (design graph, paths, costs, priceDesign): they are the ones judgeDesign takes to make HldResult.baseCost (judge.js, tests/context.js), so the
// meter's total equals the judge's base cost for the same drawing, which the plan requires ("meter and verdict agree"); the tests below the API's own price test check it.
// Why price() answers null for an unreadable drawing: the judge then gives no base cost either (a Design Error H-G00), and the meter must say "no price yet", never $0.
export const createMeter = async ({ problemYaml, hldYaml }) => {
  if (typeof problemYaml !== 'string' || typeof hldYaml !== 'string') throw new TypeError('problemYaml and hldYaml must be strings')
  const { capacity, blocks } = config()
  // Why the slug from the file: the same rule as browser.js, so the store answers the paths loadProblemSpec asks for
  const slug = parseYaml(problemYaml, 'problem.yaml')?.slug ?? 'problem'
  const texts = new Map([[`${slug}/problem.yaml`, problemYaml], [`${slug}/hld/hld.yaml`, hldYaml]])
  const spec = await loadProblemSpec({ readText: async (p) => texts.get(p) ?? null }, slug)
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
