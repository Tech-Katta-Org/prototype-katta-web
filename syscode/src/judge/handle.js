import { costOf } from '../cost/words.js'

// Why apart from the worker: this is all the worker does, so Node tests it against the real bundle

// `judge` is data/judge.js; `texts(slug)` gives a problem's public files, `prices(cloud)` a cloud's price table
export const makeHandler = ({ judge, texts, hidden, prices }) => {
  // Why kept per problem: createMeter parses the problem's files once, not on every edit of the drawing
  const meters = new Map()
  const meterOf = (slug) => {
    if (!meters.has(slug)) {
      meters.set(slug, texts(slug).then(judge.createMeter).catch((error) => {
        // forgotten, so the next edit tries again
        meters.delete(slug)
        throw error
      }))
    }
    return meters.get(slug)
  }
  return async ({ slug, design, mode, files, cloud }) => {
    // Why before the files are read: the meter has its own memo, and it must never reach the judge's run or the hidden tests
    if (mode === 'price') {
      const [price, table] = await Promise.all([meterOf(slug), prices(cloud)])
      return costOf(price(design, table), table)
    }
    // Why `files`: a lesson's system is not a problem in the bundle, so the page sends its texts along
    const own = files ?? (await texts(slug))
    // Why only a Submit of a listed problem: it runs the hidden tests too, whose file is fetched at that press; a Run and a lesson never ask for it
    const result = mode === 'submit' && !files && hidden
      ? await judge.submitHld({ ...own, hiddenTestsYaml: await hidden(slug), design })
      : await judge.runHld({ ...own, design })
    if (mode !== 'submit') return { result }
    // Why the API's own two functions: what is stored and shown after a Submit is exactly what the server would answer
    const banded = judge.bandResult(result)
    return { result: banded, brief: judge.briefOf(banded) }
  }
}
