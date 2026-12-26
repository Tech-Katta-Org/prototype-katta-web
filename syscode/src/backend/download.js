// Why this file: a signed-in reader's copy of their own data, made from the API's reads. It has the shape of the browser's progress
// file (backup.js), so "Load progress" opens it when signed out
import { FORMAT, isSubmission } from './backup.js'
import { createGaps } from './gaps.js'

// Why a few at a time: there is one request per problem, and they must not all go at once
const AT_ONCE = 4

// Why its own small queue: keeps the order and stops at the first failure
async function each(items, work) {
  let next = 0
  const lane = async () => {
    while (next < items.length) await work(items[next++])
  }
  await Promise.all(Array.from({ length: AT_ONCE }, lane))
}

// Why 404 is "nothing": a problem or a route that this server does not have holds nothing of the reader's.
// Every other failure ends the download: a file with a silent hole would look complete
const orNone = (promise, none) =>
  promise.catch((error) => {
    if (error.status === 404) return none
    throw error
  })

export async function accountFile({ request, remote, user, tz = Intl.DateTimeFormat().resolvedOptions().timeZone }) {
  const gaps = createGaps(user.id)
  const [problems, marks, saved, progress, lessons, activity] = await Promise.all([
    remote.listProblems(), remote.getMarks(), remote.accountNotes(), remote.getProgress(), remote.getLessons(), remote.getActivity({ tz }),
  ])
  const notes = Object.fromEntries(Object.entries(saved).map(([slug, { text }]) => [slug, text]))
  const designs = {}
  const code = {}
  const codeCpp = {}
  const submissions = {}
  const lldSubmissions = {}
  // Why every problem is asked for its drawing: there is no list of them, and a tick is not proof that there is none
  await each(problems, async ({ slug }) => {
    const { canvas, files, filesCpp } = await orNone(remote.serverHalves(slug), { canvas: {}, files: {}, filesCpp: {} })
    // Why this browser's unsaved copy wins: it is the newer work, and it is the reader's too
    const drawing = gaps.unsaved(slug) ?? canvas
    // a version of at least 1: the file's rule for something that was saved
    if (drawing.doc) designs[slug] = { doc: drawing.doc, version: Math.max(1, drawing.version), updatedAt: canvas.updatedAt ?? null }
    for (const [out, half, language] of [[code, files], [codeCpp, filesCpp, 'cpp']]) {
      const written = gaps.unsavedFiles(slug, language) ?? half
      if (written.doc) out[slug] = { doc: written.doc, version: Math.max(1, written.version), updatedAt: half.updatedAt ?? null }
    }
    const note = gaps.note(slug)
    if (note) notes[slug] = note.text
    // submissions only where something was tried: a Submit marks the problem
    if (!progress.problems[slug] && !progress.lldPassed[slug]) return
    const [hld, lld] = await Promise.all([orNone(remote.listSubmissions(slug), []), orNone(remote.listLldSubmissions(slug), [])])
    // Why filtered: one odd row must not make the whole file unloadable
    if (hld.some(isSubmission)) submissions[slug] = hld.filter(isSubmission)
    if (lld.some(isSubmission)) lldSubmissions[slug] = lld.filter(isSubmission)
  })
  const lessonDrawings = {}
  for (const name of gaps.lessonNames()) {
    const doc = await remote.getLessonDrawing(...name.split('/'))
    if (doc) lessonDrawings[name] = doc
  }
  const at = (entry) => entry.at
  return JSON.stringify({
    app: 'syscode',
    format: FORMAT,
    exportedAt: new Date().toISOString(),
    account: { name: user.name, email: user.email, picture: user.picture },
    // as the server counts it, for the last year
    accountActivity: activity,
    solved: Object.fromEntries(Object.entries(progress.hldPassed)),
    tried: Object.fromEntries(Object.entries(progress.problems).map(([slug, entry]) => [slug, at(entry)])),
    // Why rebuilt from the day counts: the file's year map reads one entry per submission; noon keeps the day in most time zones
    activity: activity.days.flatMap(({ date, submissions: all, accepted }) => Array.from({ length: all }, (_, i) => ({ at: `${date}T12:00:00.000Z`, accepted: i < accepted }))),
    marks,
    notes,
    submissions,
    designs,
    code,
    codeCpp,
    lldSolved: progress.lldPassed,
    lldSubmissions,
    lessons,
    lessonDrawings,
  })
}
