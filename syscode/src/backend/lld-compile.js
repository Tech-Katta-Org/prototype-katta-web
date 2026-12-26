// Why this file: a design in C++ is compiled by our server and then run in the reader's browser. Everything about that server is kept here:
// which languages it offers, what one compile sends, and what a refusal means to the reader
// Why 60 s: a compile may wait behind ten others, and each is ended after 20 s
const LIMIT_MS = 60_000
// Why a few: Run, Submit and "Send a request" of one version of the code share a compile, and an Undo goes back to the one before
const KEPT = 4
const PROGRAM = new Set(['server', 'worker'])

// Why the site's own words: the API answers with codes. Every one says what still works
export function compilerWords({ status, retryAfter }) {
  if (status === 0) return 'Your C++ could not be compiled: the server did not answer. Check your connection and try again. Python works without it.'
  if (status === 429) return `Too many compiles in a short time.${retryAfter ? ` Try again in ${retryAfter > 90 ? `${Math.ceil(retryAfter / 60)} minutes` : `${retryAfter} seconds`}.` : ''} Python works.`
  if (status === 400 || status === 413) return 'The server did not take these files. Keep each under 64 KB, and all of them under 200 KB.'
  return 'C++ cannot be compiled right now. Python works.'
}

export function createLldCompile({ request }) {
  let asked = null
  const kept = new Map()
  const compiler = {
    // the answer of languages(), for a caller that cannot wait
    known: ['python'],
    // Why it never fails: a page that cannot ask still has Python. Why a failure is not remembered: the next problem asks again
    languages() {
      asked ??= request('GET', '/v1/lld/languages').then(
        ({ languages }) => (compiler.known = Array.isArray(languages) ? languages : ['python']),
        () => {
          asked = null
          return ['python']
        },
      )
      return asked
    },
    // `canvas` and `files` as the judge gets them. Answers { ok, programs } or { ok: false, errors }, and rejects with kind 'compiler' and a sentence
    async compile(slug, { canvas, files }) {
      const code = Object.fromEntries(Object.entries(files).filter(([name]) => /\.(?:cpp|h)$/.test(name)))
      const parts = canvas.parts.filter((part) => PROGRAM.has(part.kind)).map((part) => part.file)
      // a drawing without a server: the judge says what is missing
      if (!parts.length) return { ok: true, programs: {} }
      const body = { language: 'cpp', files: code, parts }
      const key = JSON.stringify([slug, body])
      if (!kept.has(key)) {
        const made = request('POST', `/v1/problems/${encodeURIComponent(slug)}/lld/compile`, { body, limit: LIMIT_MS }).catch((error) => {
          // Why forgotten: pressing again is how the reader retries
          kept.delete(key)
          throw Object.assign(new Error(compilerWords(error)), { kind: 'compiler' })
        })
        kept.set(key, made)
        if (kept.size > KEPT) kept.delete(kept.keys().next().value)
      }
      return kept.get(key)
    },
  }
  return compiler
}
