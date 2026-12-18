// budgets: the performance budgets of FRONTEND.md 10 as pure checks over Vite's build manifest, so CI fails the build the day a change drags a heavy library into the first view.
// Two budgets: (1) the first view, which is the entry chunk and everything it imports statically, stays under 150 KB of gzipped JavaScript; (2) the heavy chunks (the problem page,
// the code editor, the 3D engine, the Vim keys) stay lazy: each is a dynamic entry and none is in the first view. The test (test/unit/budgets.test.mjs) builds the site and calls this.

// Why 150: the spec's first-view budget (FRONTEND.md 10): the page frame, the problem text and the 2D canvas
export const FIRST_VIEW_BUDGET_KB = 150

// Why these (the first four, then pages and figures): the first four are the chunks FRONTEND.md 10 says load later, each on its own trigger (opening a problem, opening a file, showing 3D, turning Vim on);
// the three pages are lazy so the landing page, the usual first view, does not pay for the article renderer, the dashboard or the account forms.
// Pyodide and the judge worker are not listed because they are not manifest chunks (a worker asset, and Pyodide's files are fetched at runtime).
export const MUST_STAY_LAZY = Object.freeze([
  'src/problem/ProblemPage.jsx',
  'src/problem/Editor.jsx',
  'src/world/world.js',
  'node_modules/@replit/codemirror-vim/dist/index.js',
  'src/pages/Article.jsx',
  // the article figures: an article loads only the module its own figures are in, and the portrait drawings only on a phone (src/figs/index.js)
  'src/figs/concepts/networking-essentials.jsx',
  'src/figs/components/redis.jsx',
  'src/figs/real-systems/discord-messages.jsx',
  'src/figs/interview-questions/how-to-answer.jsx',
  'src/figs/phone.jsx',
  'src/pages/Dashboard.jsx',
  'src/pages/Account.jsx',
])

// The files a first visit downloads as JavaScript: every entry's file and, recursively, the files it imports statically (a dynamic import is not followed, which is the point).
export const firstViewFiles = (manifest) => {
  const files = new Set()
  const seen = new Set()
  const visit = (key) => {
    if (seen.has(key) || !manifest[key]) return
    seen.add(key)
    const chunk = manifest[key]
    if (typeof chunk.file === 'string' && chunk.file.endsWith('.js')) files.add(chunk.file)
    for (const next of chunk.imports || []) visit(next)
  }
  for (const [key, chunk] of Object.entries(manifest)) if (chunk.isEntry) visit(key)
  return files
}

// `gzipKb(file)` returns a built file's gzipped size in KB; it is a parameter so the checks run on a made-up manifest in the tests. Returns the problems as sentences (empty = fine).
export const checkBudgets = (manifest, gzipKb, { budgetKb = FIRST_VIEW_BUDGET_KB, lazy = MUST_STAY_LAZY } = {}) => {
  const problems = []
  const first = firstViewFiles(manifest)
  const total = [...first].reduce((sum, f) => sum + gzipKb(f), 0)
  if (total > budgetKb) problems.push(`The first view is ${total.toFixed(1)} KB gzipped, over the ${budgetKb} KB budget (${[...first].join(', ')})`)
  for (const key of lazy) {
    const chunk = manifest[key]
    if (!chunk) problems.push(`${key} is not a chunk of the build any more: it was merged into another chunk or renamed, so its laziness cannot be checked`)
    else if (!chunk.isDynamicEntry) problems.push(`${key} is not a lazy chunk: something imports it statically`)
    else if (first.has(chunk.file)) problems.push(`${key} is downloaded with the first view (${chunk.file})`)
  }
  return { problems, firstViewKb: total }
}
