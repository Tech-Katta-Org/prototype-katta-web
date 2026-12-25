// Why apart from the worker: this is all the worker does, so Node tests it against the real bundle

// `judge` is data/judge.js; `texts(slug)` gives a problem's public files
export const makeHandler =
  ({ judge, texts, hidden }) =>
  async ({ slug, design, mode, files }) => {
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
