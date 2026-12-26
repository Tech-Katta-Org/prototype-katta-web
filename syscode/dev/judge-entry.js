// Why this file: the one list of what the worker takes from the judge, bundled by dev/judge.mjs. The judge is renovate's entry.js with the API's code, and the
// banding and the list row are the API's own files, so a local Submit shows exactly what the server would.
// createMeter is renovate's cost meter: the same steps the judge takes to its base cost, so the two numbers cannot differ (src/judge/handle.js)
export { runHld, createMeter } from '@renovate/judge2/hld/entry.js'
// Why the judge itself and not its browser entry: that one is made to refuse the hidden tests, and Submit while sign-in is off must run them
import hld from '@katta/hld-judge/judge.js'
import load from '@katta/hld-judge/load/index.js'
import data from '@katta/hld-judge/browserData.js'
import band from '@katta-api/submit/band.js'
import brief from '@katta-api/submit/brief.js'

// Why named again: both are CommonJS, which only has a default export here
export const bandResult = band.bandResult
export const briefOf = brief.briefOf

// Every HLD test of one drawing, the hidden ones too: the same call the API's Submit makes, over the texts handed in
export async function submitHld({ problemYaml, hldYaml, visibleTestsYaml, hiddenTestsYaml, design }) {
  const { slug } = load.parseYaml(problemYaml, 'problem.yaml')
  const files = new Map([
    [`${slug}/problem.yaml`, problemYaml],
    [`${slug}/hld/hld.yaml`, hldYaml],
    [`${slug}/hld/tests.visible.yaml`, visibleTestsYaml],
    [`${slug}/hld/tests.hidden.yaml`, hiddenTestsYaml],
  ])
  // Why a store of its own each time: the judge caches its settings by the store, and this one's files must never be mixed with another problem's
  const store = { readText: async (path) => files.get(path) ?? null, readJudgeText: async (name) => data[name] }
  return hld.judgeHld({ problem: slug, design, store, mode: 'submit' })
}
