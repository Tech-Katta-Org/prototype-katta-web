// Why apart from the worker: this is all the worker does, so Node tests it against the real bundle

// `judge` is data/judge.js; `texts(slug)` gives a problem's public files
export const makeHandler =
  ({ judge, texts }) =>
  async ({ slug, design, mode, files }) => {
    // Why `files`: a lesson's system is not a problem in the bundle, so the page sends its texts along
    const result = await judge.runHld({ ...(files ?? (await texts(slug))), design })
    if (mode !== 'submit') return { result }
    // Why the API's own two functions: what is stored and shown after a Submit is exactly what the server would answer
    const banded = judge.bandResult(result)
    return { result: banded, brief: judge.briefOf(banded) }
  }
