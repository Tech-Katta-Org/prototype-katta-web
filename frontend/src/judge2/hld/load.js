// load: the problem page's one way to get a problem's description from the vendor modules that dev/judge-bundle.mjs generates.
// Why dynamic imports: the judge and the texts are large and only a problem page needs them; the bundler splits both into their own files and the page fetches
// them only when asked.
import { describeProblem } from './describe.js'

// Why one memo per slug: the YAML is parsed once per problem per visit, not once per render or per tab switch. A failed load is forgotten so a retry really retries.
const loaded = new Map()

// The description of `slug` as describeProblem returns it. Why it throws when problems2 has no such problem: there is no other judge to fall back to, so the
// page says so and keeps Run and Submit off. `noJudge` tells that apart from a failed load, which a Retry can mend.
const build = async (slug) => {
  const [data, judge] = await Promise.all([import('./vendor/problems.js'), import('./vendor/hld-judge.js')])
  const files = data.default[slug]
  if (!files) throw Object.assign(new Error(`no problems2 folder for ${slug}`), { noJudge: true })
  // Why here and once per problem: the targets and the unit rates come from the judge chunk, which this load already fetches
  return { ...describeProblem(judge.parseYaml(files.problemYaml, `${slug}/problem.yaml`)), judged: await judge.judgedTargets(files), unitRates: judge.unitRates() }
}

export const loadHldProblem = (slug) => {
  if (!loaded.has(slug)) loaded.set(slug, build(slug).catch((err) => {
    loaded.delete(slug)
    throw err
  }))
  return loaded.get(slug)
}

// loadHldRunner: what Run for HLD needs, from the same two generated modules as the description. Why a memo per slug and the judge imported here, not at the top
// of the page: the judge chunk (about 550 KB) is fetched on demand, not with the page (since H9b the cost meter above the canvas asks for it too, meter.js); the files are the three public texts
// of the problem (never the hidden tests, which the bundle does not contain). A failed load is forgotten so the next Run really retries.
const runners = new Map()
export const loadHldRunner = (slug) => {
  if (!runners.has(slug)) {
    runners.set(slug, Promise.all([import('./vendor/problems.js'), import('./vendor/hld-judge.js')]).then(([data, judge]) => {
      const files = data.default[slug]
      if (!files) throw new Error(`no problems2 folder for ${slug}`)
      return { runHld: judge.runHld, files: { problemYaml: files.problemYaml, hldYaml: files.hldYaml, visibleTestsYaml: files.visibleTestsYaml } }
    }).catch((err) => {
      runners.delete(slug)
      throw err
    }))
  }
  return runners.get(slug)
}
