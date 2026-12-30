// Why this file: version 1 has no server, so this answers in the API's shapes from the browser's storage
import { runner } from '../judge/run.js'
import { activityOf } from './activity.js'
import { FORMAT, isCode, isDesign, isEvent, isKept, isLessonDrawing, isObject, isSubmission, isTime, parseBackup, summaryOf } from './backup.js'
import { BackendError } from './error.js'
import { lessonStore } from './lessons.js'
import { PREFIX, keys, read, readText, remove, write, writeText } from './store.js'

// Why checked entry by entry: storage is untrusted, and one hand-edited item must not throw away the rest
const times = (key) => Object.entries(read(key, isObject, {})).filter(([, at]) => isTime(at))
const marks = () => [...new Set(read('marks', Array.isArray, []).filter((slug) => typeof slug === 'string' && slug))]

// Why: a file of this site that does not arrive (offline, or replaced by a deploy) is the browser's "no answer", status 0 as for a lost connection
const file = (loading) =>
  loading.catch(() => {
    throw new BackendError({ status: 0, error: 'This page could not be loaded. Check your connection and reload.' })
  })

// Why all three loaded on demand: only LLD mode, and a passed HLD Submit, need them, and the first view must not carry them.
// renovate's own rules, so a saved copy and the drawing's hash mean the same on both sites
const fileRules = () => file(import('@renovate/problem/files.js'))
const gateRules = () => file(import('@renovate/judge2/lld/gate.js'))
// the API's own list-row counts, made into a module by dev/lld.mjs
const lldBrief = () => file(import('../data/lld-brief.js'))
// Why imported in two steps: the list of loaders is small, and each problem's hidden tests are a file of their own
const lldHidden = (slug) => file(import('../data/lld-hidden.js').then(({ LLD_HIDDEN }) => LLD_HIDDEN[slug]?.() ?? { default: { hidden: [], model: null } })).then((module) => module.default)

// Why true without sign-in too: Submit runs every test here (the hidden ones in a file of their own, fetched at the press)
export const HIDDEN_TESTS = true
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

// What was submitted (the drawing, or the code), so that a row can be opened again. Why one list, oldest first: one total limit then drops the oldest
const WORK = 'subwork'
// Why limits: browsers give a site about 5 MB, and copies of old work must not crowd out the work in hand. In characters of JSON
export const WORK_EACH = 60_000
export const WORK_ALL = 600_000
const keptWork = () => read(WORK, Array.isArray, []).filter(isKept)

// Why silent when it does not fit: the verdict and the row are stored either way, and the row then says that its work was not kept
function keepWork(slug, id, work) {
  if (!work || JSON.stringify(work).length > WORK_EACH) return
  const all = [...keptWork(), { slug, id, work }]
  while (JSON.stringify(all).length > WORK_ALL) all.shift()
  // a full storage: older copies give way to newer ones
  while (all.length && !write(WORK, all)) all.shift()
}

// Why the copies give way: when storage is full, the reader's current work matters more than an old submitted copy of it
const room = (put) => put() || (keys().includes(WORK) && remove(WORK) && put())

// The kept work of one problem, by the row's id. Why only here and not in remote.js: an account keeps none, and the page tells that by this name missing
export async function getSubmitted(slug) {
  return Object.fromEntries(keptWork().filter((k) => k.slug === slug).map((k) => [k.id, k.work]))
}

const newRow = (verdict, passed, brief) => {
  const createdAt = new Date().toISOString()
  const id = `${Date.parse(createdAt).toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  return { id, createdAt, verdict, passed, ...brief }
}
// Why checked and sorted here: storage is untrusted, and the API answers newest first
const rows = (key) => read(key, Array.isArray, []).filter(isSubmission).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))

// Why one writer for both halves: a Submit of either counts for the streak and marks the problem tried; only the list and the pass mark differ
function store(slug, row, { list, marksKey }) {
  const marked = Object.fromEntries(times(marksKey))
  const tried = Object.fromEntries(times('tried'))
  // Why the first time is kept: it is when the problem was solved, and a later Submit does not move it
  if (row.passed) marked[slug] ??= row.createdAt
  tried[slug] ??= row.createdAt
  const events = read('activity', Array.isArray, [])
  const writes = [
    room(() => write(`${list}.${slug}`, [row, ...rows(`${list}.${slug}`)].slice(0, KEPT))),
    room(() => write('activity', [...events, { at: row.createdAt, accepted: row.passed }].slice(-KEPT_EVENTS))),
    room(() => write('tried', tried)),
    !row.passed || room(() => write(marksKey, marked)),
  ]
  return { passedBefore: slug in marked, ...(writes.every(Boolean) ? {} : { saved: false }) }
}

// Why its own door: the new judge tests the drawing and its code together, so a pass of it counts for both halves
export function markEngine(slug, passed) {
  const at = new Date().toISOString()
  const mark = (key) => {
    const all = Object.fromEntries(times(key))
    all[slug] ??= at
    return room(() => write(key, all))
  }
  const events = read('activity', Array.isArray, [])
  const writes = [room(() => write('activity', [...events, { at, accepted: passed }].slice(-KEPT_EVENTS))), mark('tried'), ...(passed ? [mark('solved'), mark('lldSolved')] : [])]
  return writes.every(Boolean)
}

// the hashes of the drawings that passed Submit for HLD in this browser; they open LLD, as the API's own records do
const passedHashes = (slug) => read(`passed.${slug}`, Array.isArray, []).filter((hash) => typeof hash === 'string')

// the last passed drawing's hash on its way into storage; the gate waits for it
let remembering = Promise.resolve()

// Why the list goes first and comes back with the new hash: a page closed meanwhile, or a refused write, then leaves no list, which opens
// the gate for a solved problem. An old list would say "your design changed" to a reader who has just passed
async function rememberPassed(slug, drawing) {
  const before = passedHashes(slug)
  remove(`passed.${slug}`)
  try {
    const { drawingHash } = await gateRules()
    const hash = drawingHash(drawing)
    write(`passed.${slug}`, [...before.filter((other) => other !== hash), hash].slice(-KEPT))
  } catch {
    // the verdict matters more than this memory
  }
}

// Why judged before anything is written: a judge that fails must leave no trace. `saved: false` is added only when storage refused, so the verdict still shows.
export async function submitHld(slug, design, { drawing } = {}) {
  const { result, brief } = await judge(slug, design)
  const passed = result.verdict === 'design_accepted'
  const row = newRow(result.verdict, passed, brief)
  const { passedBefore, ...saved } = store(slug, row, { list: 'subs', marksKey: 'solved' })
  keepWork(slug, row.id, drawing && { drawing })
  // Why after the writes and not awaited: it may download a file, and neither the stored pass nor the verdict may wait for that
  if (passed) remembering = remembering.then(() => rememberPassed(slug, design))
  return {
    // Why drawingHash null: the API's hash needs its server-side canonical form, and nothing here reads it
    submission: { id: row.id, createdAt: row.createdAt, verdict: result.verdict, passed, testsVersion: result.testsVersion, drawingHash: null },
    hldDone: passed || passedBefore,
    result,
    ...saved,
  }
}

// Why no row, mark or streak day: the reader asked for LLD, not for a Submit. This only judges a changed drawing as Submit would
// (hidden tests too), and remembers a pass so that the gate opens. remote.js has none: there the server's own records decide
export async function recheckHld(slug, design) {
  const { result } = await judge(slug, design)
  if (result.verdict === 'design_accepted') remembering = remembering.then(() => rememberPassed(slug, design))
  return { result }
}

// Why open with no hashes: a problem solved before hashes were kept must not be locked, and Run is never saved
export async function askLldGate(slug, drawing) {
  await remembering
  if (!times('solved').some(([other]) => other === slug)) return { open: false, reason: 'no_record' }
  const hashes = passedHashes(slug)
  if (!hashes.length) return { open: true }
  const { drawingHash } = await gateRules()
  return hashes.includes(drawingHash(drawing)) ? { open: true } : { open: false, reason: 'design_changed' }
}

export async function listLldSubmissions(slug) {
  return rows(`lldSubs.${slug}`)
}

// Why the gate first, as the API does: a Submit of a drawing that has not passed HLD must not count as solved
export async function submitLld(slug, { drawing, language }, { run, work }) {
  const gate = await askLldGate(slug, drawing)
  if (!gate.open) {
    const { FINISH_HLD, DESIGN_CHANGED } = await gateRules()
    throw new BackendError({ status: 409, error: gate.reason === 'no_record' ? FINISH_HLD : DESIGN_CHANGED, body: gate })
  }
  // Why loaded before the run: a file that does not arrive must fail before the reader waits for their tests
  const [{ briefOf }, hidden] = await Promise.all([lldBrief(), lldHidden(slug)])
  const result = await run(hidden)
  const passed = result.verdict === 'Accepted'
  // Why the verdict as the title: the API's LLD rows have no other words
  const row = newRow(result.verdict, passed, { title: result.verdict, ...briefOf(result), ...(language && { language }) })
  const { passedBefore, ...saved } = store(slug, row, { list: 'lldSubs', marksKey: 'lldSolved' })
  keepWork(slug, row.id, work)
  return { submission: { id: row.id, createdAt: row.createdAt, verdict: row.verdict, passed, testsVersion: result.testsVersion, drawingHash: null }, result, ...saved }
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

// Why a file of its own per problem: the code is asked for only in LLD mode, and ships with the site as the solutions do
// Why two lists for the two languages: a reader of one downloads nothing of the other
export async function getSolutionCode(slug, language) {
  const { SOLUTION_CODE } = await file(language === 'cpp' ? import('../data/solution-code-cpp.js') : import('../data/solution-code.js'))
  if (!Object.hasOwn(SOLUTION_CODE, slug)) throw new BackendError({ status: 404, error: 'There is no such problem.' })
  return (await file(SOLUTION_CODE[slug]())).default
}

// Why '' for none: nothing is written until the first save
export async function getNote(slug) {
  return readText(`notes.${slug}`, () => true, '')
}

// Why it throws: the Notes tab must not say "Saved" when storage refused
export async function saveNote(slug, text) {
  if (!room(() => writeText(`notes.${slug}`, text))) throw new BackendError({ status: 507, error: 'Your browser is not saving notes.' })
  return text
}

export async function listSubmissions(slug) {
  return rows(`subs.${slug}`)
}

// Lessons: see lessons.js
export const { getLessons, saveLesson, getLessonDrawing, saveLessonDrawing } = lessonStore({ read, write: (key, value) => room(() => write(key, value)) })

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
  // Why apart: "solved" stays "HLD passed", and LLD is a second mark of its own
  return { problems, hldPassed: Object.fromEntries(passed), lldPassed: Object.fromEntries(times('lldSolved')) }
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
  if (!room(() => write('marks', next))) throw new BackendError({ status: 507, error: 'Your browser is not saving progress.' })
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
  if (!room(() => write(`design.${slug}`, next))) throw new BackendError({ status: 507, error: 'Your browser is not saving drawings.' })
  return next
}

// Why two keys: the C++ of a problem lies beside its Python, and neither is ever written over the other
const codeKey = (slug, language) => `${language === 'cpp' ? 'filesCpp' : 'files'}.${slug}`
// the stored code, checked no further than its version: what reads the text runs it through renovate's normaliseFiles
const codeStored = (slug, language) => read(codeKey(slug, language), isDesign, null)

// Why normalised on the way out: a damaged copy opens as less code and never throws
export async function getFiles(slug, language) {
  const stored = codeStored(slug, language)
  if (!stored) return { doc: null, version: 0, updatedAt: null }
  const { normaliseFiles } = await fileRules()
  return { doc: isObject(stored.doc) ? normaliseFiles(stored.doc) : null, version: stored.version, updatedAt: isTime(stored.updatedAt) ? stored.updatedAt : null }
}

// Why no await before the write: the page saves while it is being left. Why no size limit: this browser must take whatever the reader typed
export async function saveFiles(slug, doc, version) {
  const at = codeStored(slug, doc.language)?.version ?? 0
  if (version !== at) throw new BackendError({ status: 409, error: 'This code was changed in another tab.', body: await getFiles(slug, doc.language) })
  const next = { doc, version: at + 1, updatedAt: new Date().toISOString() }
  if (!room(() => write(codeKey(slug, doc.language), next))) throw new BackendError({ status: 507, error: 'Your browser is not saving code.' })
  return { version: next.version, updatedAt: next.updatedAt }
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

// Why the drawing travels with the code: files belong to the parts of a drawing, so upload.js adds them only beside that drawing.
// Only copies that hold something; upload.js normalises the text
function listCode() {
  const holds = (doc) => isObject(doc) && (Object.keys(doc.files ?? {}).length > 0 || Object.values(doc.notes ?? {}).some(Boolean))
  return [['files'], ['filesCpp', 'cpp']]
    .flatMap(([kind, language]) => slugsOf(kind).map((slug) => ({ slug, doc: codeStored(slug, language)?.doc, canvas: workspace(slug).doc })))
    .filter(({ doc }) => holds(doc))
}

// Why apart: bookmarks, notes and code, with the drawings, are offered to an account after sign-in; blank notes hold nothing
export function listWork() {
  const notes = slugsOf('notes').map((slug) => ({ kind: 'note', slug, text: readText(`notes.${slug}`, () => true, '') }))
  return [
    ...listDrawings().map((drawing) => ({ kind: 'drawing', ...drawing })),
    // Why after the drawings: the account must hold the drawing before its code can be judged to belong to it
    ...listCode().map((code) => ({ kind: 'code', ...code })),
    ...marks().map((slug) => ({ kind: 'mark', slug })),
    ...notes.filter(({ text }) => text.trim()),
  ]
}

// Why these keys: the work made without signing in; the look and panel sizes belong to the device and are not anybody's work
const OWN = /^(solved|tried|activity|marks|lldSolved|lessons|subwork)$|^(notes|subs|design|passed|files|filesCpp|lldSubs|lessonDrawing)\./

// Why counted in the reader's words: before removing it they must see what would go; anyone using this browser can see it
export function signedOutWork() {
  const items = listWork()
  const of = (kind) => items.filter((item) => item.kind === kind).length
  return {
    drawings: of('drawing'),
    code: of('code'),
    notes: of('note'),
    bookmarks: of('mark'),
    'tried problems': new Set([...times('tried'), ...times('solved')].map(([slug]) => slug)).size,
    lessons: keys().filter((key) => key === 'lessons' || key.startsWith('lessonDrawing.')).length,
  }
}

// Why the boolean: the screen must not say "removed" when storage refused
export const removeSignedOutWork = () => keys().filter((key) => OWN.test(key)).every(remove)

// Why one call for every note and submission: a page that lists them all must not ask problem by problem. `kind` says which judge a row is of
export async function listRecords() {
  const notes = await byKind('notes', getNote)
  const of = async (kind, key, list) => Object.entries(await byKind(key, list)).flatMap(([slug, rows]) => rows.map((row) => ({ slug, kind, ...row })))
  const submissions = [...(await of('hld', 'subs', listSubmissions)), ...(await of('lld', 'lldSubs', listLldSubmissions))]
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
    // Why without empty ones: the file must pass its own check when loaded again
    code: Object.fromEntries(Object.entries(await byKind('files', getFiles)).filter(([, c]) => isCode(c))),
    codeCpp: Object.fromEntries(Object.entries(await byKind('filesCpp', (slug) => getFiles(slug, 'cpp'))).filter(([, c]) => isCode(c))),
    lldSolved: Object.fromEntries(times('lldSolved')),
    lldSubmissions: await byKind('lldSubs', listLldSubmissions),
    submittedWork: keptWork(),
    lessons: await getLessons(),
    lessonDrawings: Object.fromEntries(slugsOf('lessonDrawing').map((name) => [name, read(`lessonDrawing.${name}`, isLessonDrawing, null)]).filter(([, doc]) => doc)),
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
  const file = parseBackup(text)
  const current = await snapshot()
  const { code, codeCpp, lldSolved, lldSubmissions, lessons } = current
  // Why this browser's parts under the file's: what an older file does not name stays, so the File column shows what will be there
  return { file: summaryOf({ code, codeCpp, lldSolved, lldSubmissions, lessons, ...file }), current: summaryOf(current) }
}

// Why these keys only: the look and panel sizes belong to the device and are not progress. Code and LLD are replaced only
// by a file that has them, so an older file leaves them alone; `passed` is not in the file, so it always goes (the gate then opens for solved problems)
const replacedBy = ({ code, codeCpp, lldSolved, lldSubmissions, lessons, lessonDrawings, submittedWork }) => (key) =>
  Boolean(submittedWork && key === WORK) ||
  /^(solved|tried|activity|marks)$|^(notes|subs|design|passed)\./.test(key) ||
  Boolean(code && key.startsWith('files.')) ||
  Boolean(codeCpp && key.startsWith('filesCpp.')) ||
  Boolean(lessons && key === 'lessons') ||
  Boolean(lessonDrawings && key.startsWith('lessonDrawing.')) ||
  Boolean(lldSolved && key === 'lldSolved') ||
  Boolean(lldSubmissions && key.startsWith('lldSubs.'))

// Why the old text is held: storage can refuse half way (full), and then everything is put back as it was
export async function importProgress(text) {
  const parsed = parseBackup(text)
  const { solved, tried, activity, marks: marked, notes, submissions, designs, code, codeCpp, lldSolved, lldSubmissions, lessons, lessonDrawings, submittedWork } = parsed
  const isProgress = replacedBy(parsed)
  const next = [
    ['solved', JSON.stringify(solved)],
    ['tried', JSON.stringify(tried)],
    ['activity', JSON.stringify(activity.slice(-KEPT_EVENTS))],
    ['marks', JSON.stringify(marked)],
    ...Object.entries(notes).map(([slug, note]) => [`notes.${slug}`, note]),
    ...Object.entries(submissions).map(([slug, rows]) => [`subs.${slug}`, JSON.stringify(rows.slice(0, KEPT))]),
    // Why a higher version: an open tab holding the same number would otherwise save over the loaded drawing without a conflict
    ...Object.entries(designs).map(([slug, design]) => [`design.${slug}`, JSON.stringify({ ...design, version: Math.max(design.version, workspace(slug).version) + 1 })]),
    // the same for code
    ...[[code, 'python'], [codeCpp, 'cpp']].flatMap(([half, language]) =>
      Object.entries(half ?? {}).map(([slug, copy]) => [codeKey(slug, language), JSON.stringify({ ...copy, version: Math.max(copy.version, codeStored(slug, language)?.version ?? 0) + 1 })])),
    ...(lldSolved ? [['lldSolved', JSON.stringify(lldSolved)]] : []),
    ...(lessons ? [['lessons', JSON.stringify(lessons)]] : []),
    ...(submittedWork ? [[WORK, JSON.stringify(submittedWork)]] : []),
    ...Object.entries(lessonDrawings ?? {}).map(([name, doc]) => [`lessonDrawing.${name}`, JSON.stringify(doc)]),
    ...Object.entries(lldSubmissions ?? {}).map(([slug, list]) => [`lldSubs.${slug}`, JSON.stringify(list.slice(0, KEPT))]),
  ]
  const before = keys().filter(isProgress).map((key) => [key, readText(key, () => true, '')])
  // Why remove first: the old data's room is then free for the new
  const replace = (entries) => keys().filter(isProgress).every(remove) && entries.every(([key, value]) => room(() => writeText(key, value)))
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
