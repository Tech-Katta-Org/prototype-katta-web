// Why this file: version 1 has no server, so this answers in the API's shapes from the browser's storage
import { runner } from '../judge/run.js'
import { activityOf } from './activity.js'
import { FORMAT, isDesign, isEvent, isObject, isSubmission, isTime, parseBackup, summaryOf } from './backup.js'
import { BackendError } from './error.js'
import { PREFIX, keys, read, readText, remove, write, writeText } from './store.js'

// Why checked entry by entry: storage is untrusted, and one hand-edited item must not throw away the rest
const times = (key) => Object.entries(read(key, isObject, {})).filter(([, at]) => isTime(at))
const marks = () => [...new Set(read('marks', Array.isArray, []).filter((slug) => typeof slug === 'string' && slug))]

// Why: a file of this site that does not arrive (offline, or replaced by a deploy) is the browser's "no answer", status 0 as for a lost connection
const file = (loading) =>
  loading.catch(() => {
    throw new BackendError({ status: 0, error: 'This page could not be loaded. Check your connection and reload.' })
  })

// version 1 has no hidden tests, so the screen must not speak of any
export const HIDDEN_TESTS = false
// the API's own limit per reader and problem
const KEPT = 20
// only the year map and streaks read these, so a very long history is cut at the old end
const KEPT_EVENTS = 5000

// the worker starts, and fetches the judge, only when something is judged
let judge = (slug, design) => runner.run(slug, design, 'submit')
// Why replaceable: Node has no Worker, and the contract test must not need one
export const useJudge = (fn) => {
  judge = fn
}

// Why judged before anything is written: a judge that fails must leave no trace. `saved: false` is added only when storage refused, so the verdict still shows.
export async function submitHld(slug, design) {
  const { result, brief } = await judge(slug, design)
  const createdAt = new Date().toISOString()
  const id = `${Date.parse(createdAt).toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  const passed = result.verdict === 'design_accepted'
  const row = { id, createdAt, verdict: result.verdict, passed, ...brief }
  const solved = Object.fromEntries(times('solved'))
  const tried = Object.fromEntries(times('tried'))
  // Why the first time is kept: it is when the problem was solved, and a later Submit does not move it
  if (passed) solved[slug] ??= createdAt
  tried[slug] ??= createdAt
  const events = read('activity', Array.isArray, [])
  const writes = [
    write(`subs.${slug}`, [row, ...(await listSubmissions(slug))].slice(0, KEPT)),
    write('activity', [...events, { at: createdAt, accepted: passed }].slice(-KEPT_EVENTS)),
    write('tried', tried),
    !passed || write('solved', solved),
  ]
  return {
    // Why drawingHash null: the API's hash needs its server-side canonical form, and nothing here reads it
    submission: { id, createdAt, verdict: result.verdict, passed, testsVersion: result.testsVersion, drawingHash: null },
    hldDone: passed || slug in solved,
    result,
    ...(writes.every(Boolean) ? {} : { saved: false }),
  }
}

// Why lazy: the list is data, not part of the first code the page runs
export async function listProblems() {
  const { PROBLEMS } = await file(import('../data/problems.js'))
  // acceptance needs other people's submissions, which only a server has
  return PROBLEMS.map(({ slug, number, title, difficulty, topics }) => ({ slug, number, title, difficulty, topics, acceptance: null }))
}

// Why lazy and by slug: a visitor downloads the statement of the problem they open and no other
export async function getProblem(slug) {
  const [{ PROBLEMS }, { STATEMENTS }] = await file(Promise.all([import('../data/problems.js'), import('../data/statements.js')]))
  const meta = PROBLEMS.find((p) => p.slug === slug)
  if (!meta) throw new BackendError({ status: 404, error: 'There is no such problem.' })
  const { number, title, difficulty, topics, related } = meta
  const { default: description } = await file(STATEMENTS[slug]())
  return { slug, number, title, difficulty, topics, related, description }
}

// Why not swapped by use(): the solutions ship with the site, so they read the same with and without an account and ask no API
export async function getSolution(slug) {
  const { SOLUTIONS } = await file(import('../data/solutions.js'))
  // Why hasOwn: a slug such as "constructor" must not reach an inherited name
  if (!Object.hasOwn(SOLUTIONS, slug)) throw new BackendError({ status: 404, error: 'There is no such problem.' })
  return (await file(SOLUTIONS[slug]())).default
}

// Why '' for none: nothing is written until the first save
export async function getNote(slug) {
  return readText(`notes.${slug}`, () => true, '')
}

// Why it throws: the Notes tab must not say "Saved" when storage refused
export async function saveNote(slug, text) {
  if (!writeText(`notes.${slug}`, text)) throw new BackendError({ status: 507, error: 'Your browser is not saving notes.' })
  return text
}

// Why checked and sorted here: storage is untrusted, and the API answers newest first
export async function listSubmissions(slug) {
  return read(`subs.${slug}`, Array.isArray, []).filter(isSubmission).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

// no sign-in in version 1
export async function getUser() {
  return null
}

// Why two lists: `solved` holds passed designs, `tried` the ones only attempted; a pass wins
export async function getProgress() {
  const passed = times('solved')
  const problems = {}
  for (const [slug, at] of times('tried')) problems[slug] = { status: 'attempted', at }
  for (const [slug, at] of passed) problems[slug] = { status: 'solved', at }
  return { problems, hldPassed: Object.fromEntries(passed) }
}

// Why one entry per submission: days can then be grouped in any time zone
export async function getActivity({ year, tz } = {}) {
  const events = read('activity', Array.isArray, []).filter(isEvent)
  return activityOf(events, { year, tz }, new Date())
}

export async function getMarks() {
  return marks()
}

// Why it throws: the screen must not show a bookmark as kept when storage is full or blocked
export async function setMark(slug, on) {
  const next = marks().filter((other) => other !== slug)
  if (on) next.push(slug)
  if (!write('marks', next)) throw new BackendError({ status: 507, error: 'Your browser is not saving progress.' })
  return next
}

// Why checked: storage is untrusted; anything that is not a saved drawing reads as "nothing saved yet"
const workspace = (slug) => {
  const stored = read(`design.${slug}`, isDesign, null)
  return stored ? { doc: stored.doc ?? null, version: stored.version, updatedAt: isTime(stored.updatedAt) ? stored.updatedAt : null } : { doc: null, version: 0, updatedAt: null }
}

export async function getWorkspace(slug) {
  return workspace(slug)
}

// Why no await inside: the page saves while it is being left, so the write must happen in the same tick as the call
export async function saveCanvas(slug, canvas, version) {
  const current = workspace(slug)
  // Why the newer copy travels with the refusal: the page offers "load it" or "keep mine" without another read, as with the API
  if (version !== current.version) throw new BackendError({ status: 409, error: 'This drawing was changed in another tab.', body: current })
  const next = { doc: canvas, version: version + 1, updatedAt: new Date().toISOString() }
  if (!write(`design.${slug}`, next)) throw new BackendError({ status: 507, error: 'Your browser is not saving drawings.' })
  return next
}

// Why from the stored keys: one pass finds what exists, without asking about each of the problems
const slugsOf = (kind) => keys().filter((key) => key.startsWith(`${kind}.`)).map((key) => key.slice(kind.length + 1))
const byKind = async (kind, get) => Object.fromEntries(await Promise.all(slugsOf(kind).map(async (slug) => [slug, await get(slug)])))

// Why only real drawings: these are offered to an account after sign-in, and a canvas with only its clients holds no work
function listDrawings() {
  return slugsOf('design')
    .map((slug) => ({ slug, doc: workspace(slug).doc }))
    .filter(({ doc }) => doc?.nodes?.some((n) => n.component !== 'client') || doc?.groups?.length)
}

// Why apart: bookmarks and notes, with the drawings, are offered to an account after sign-in; blank notes hold nothing
export function listWork() {
  const notes = slugsOf('notes').map((slug) => ({ kind: 'note', slug, text: readText(`notes.${slug}`, () => true, '') }))
  return [
    ...listDrawings().map((drawing) => ({ kind: 'drawing', ...drawing })),
    ...marks().map((slug) => ({ kind: 'mark', slug })),
    ...notes.filter(({ text }) => text.trim()),
  ]
}

// Why one call for every note and submission: a page that lists them all must not ask problem by problem
export async function listRecords() {
  const notes = await byKind('notes', getNote)
  const submissions = Object.entries(await byKind('subs', listSubmissions))
    .flatMap(([slug, rows]) => rows.map((row) => ({ slug, ...row })))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  return { notes, submissions }
}

// Why through the same readers: the file then holds only what the site would show, so it always loads again
async function snapshot() {
  return {
    solved: Object.fromEntries(times('solved')),
    tried: Object.fromEntries(times('tried')),
    activity: read('activity', Array.isArray, []).filter(isEvent),
    marks: marks(),
    notes: await byKind('notes', getNote),
    submissions: await byKind('subs', listSubmissions),
    designs: Object.fromEntries(slugsOf('design').map((slug) => [slug, workspace(slug)]).filter(([, d]) => d.version > 0)),
  }
}

// Why here: the page refuses a huge file before reading it
export { MAX_FILE } from './backup.js'

// Local only: exportProgress, checkProgress and importProgress exist because this browser is the only copy.
// remote.js leaves them out, and the page then hides the buttons.
export async function exportProgress() {
  return JSON.stringify({ app: 'syscode', format: FORMAT, exportedAt: new Date().toISOString(), ...(await snapshot()) })
}

// Why separate from the import: the visitor sees what will be replaced before anything changes
export async function checkProgress(text) {
  return { file: summaryOf(parseBackup(text)), current: summaryOf(await snapshot()) }
}

// Why these keys only: the look and panel sizes belong to the device and are not progress
const isProgress = (key) => /^(solved|tried|activity|marks)$|^(notes|subs|design)\./.test(key)

// Why the old text is held: storage can refuse half way (full), and then everything is put back as it was
export async function importProgress(text) {
  const { solved, tried, activity, marks: marked, notes, submissions, designs } = parseBackup(text)
  const next = [
    ['solved', JSON.stringify(solved)],
    ['tried', JSON.stringify(tried)],
    ['activity', JSON.stringify(activity.slice(-KEPT_EVENTS))],
    ['marks', JSON.stringify(marked)],
    ...Object.entries(notes).map(([slug, note]) => [`notes.${slug}`, note]),
    ...Object.entries(submissions).map(([slug, rows]) => [`subs.${slug}`, JSON.stringify(rows.slice(0, KEPT))]),
    // Why a higher version: an open tab holding the same number would otherwise save over the loaded drawing without a conflict
    ...Object.entries(designs).map(([slug, design]) => [`design.${slug}`, JSON.stringify({ ...design, version: Math.max(design.version, workspace(slug).version) + 1 })]),
  ]
  const before = keys().filter(isProgress).map((key) => [key, readText(key, () => true, '')])
  // Why remove first: the old data's room is then free for the new
  const replace = (entries) => keys().filter(isProgress).every(remove) && entries.every(([key, value]) => writeText(key, value))
  if (!replace(next)) {
    replace(before)
    throw new BackendError({ status: 507, error: 'Your browser could not save the file, so your progress is unchanged.' })
  }
}

// Why: another tab changed storage; key null means it was cleared
export function subscribe(callback) {
  const changed = (event) => {
    if (event.key === null || event.key.startsWith(PREFIX)) callback()
  }
  globalThis.addEventListener?.('storage', changed)
  return () => globalThis.removeEventListener?.('storage', changed)
}
