// Why this file: a downloaded progress file is as untrusted as storage, so the rules for what may be in it are kept in one pure place
import { BackendError } from './error.js'

// Why a format number: a file from a later site may mean something else, and guessing could destroy data
export const FORMAT = 1
// Why a limit: browsers keep about 5 MB per site, so anything far bigger is not ours and must not freeze the page
export const MAX_FILE = 10_000_000

// Why checked entry by entry: storage and files are untrusted
export const isTime = (at) => typeof at === 'string' && !Number.isNaN(Date.parse(at))
export const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
// Why this shape: the list needs every one of these to draw a submission without failing
export const isSubmission = (s) => isObject(s) && typeof s.id === 'string' && isTime(s.createdAt) && typeof s.title === 'string' && typeof s.passed === 'boolean' && Number.isInteger(s.ok) && Number.isInteger(s.ran)
// Why this shape: the submitted drawing or code of one row, kept in the browser and found again by the problem and the row's id
export const isKept = (k) => isObject(k) && typeof k.slug === 'string' && typeof k.id === 'string' && isObject(k.work)
export const isEvent = (e) => isObject(e) && isTime(e.at)
export const isDesign = (d) => isObject(d) && Number.isInteger(d.version) && d.version > 0
// Why this much and no more: the editor normalises what it opens, so only a shape it cannot read is refused here
export const isLessonDrawing = (d) => isObject(d) && d.v === 1 && ['nodes', 'groups', 'edges'].every((key) => Array.isArray(d[key])) && d.nodes.every((n) => isObject(n) && typeof n.id === 'string' && typeof n.component === 'string' && Array.isArray(n.pos))
export const isLessonProgress = (p) => isObject(p) && Number.isInteger(p.step) && p.step >= 0 && (p.done === null || isTime(p.done))
const isTexts = (value) => isObject(value) && Object.values(value).every((text) => typeof text === 'string')
// Why the whole shape: a loaded copy replaces the code in the browser, so anything that would open as less code is refused
export const isCode = (c) => isDesign(c) && isObject(c.doc) && typeof c.doc.language === 'string' && isTexts(c.doc.files) && isTexts(c.doc.notes)
// Why slugs only: these become storage keys, so a file must not be able to write any other key
const isSlug = (slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
const bySlug = (value, valid) => isObject(value) && Object.entries(value).every(([slug, item]) => isSlug(slug) && valid(item))

// "<track>/<lesson>", both slugs, because it becomes part of a storage key
const byLesson = (value, valid) => isObject(value) && Object.entries(value).every(([name, item]) => name.split('/').length === 2 && name.split('/').every(isSlug) && valid(item))

// Why one refusal shape: the page shows the sentence as it is
const refuse = (error) => {
  throw new BackendError({ status: 400, error })
}
const DAMAGED = 'This file is damaged, so nothing was loaded.'

const isRows = (rows) => Array.isArray(rows) && rows.every(isSubmission)
// Why optional: files from before LLD mode have none of these, and FORMAT stays 1 so old and new files load on both
const optional = (value, valid) => value === undefined || bySlug(value, valid)

// Why all or nothing: loading half a file would replace good data with a part of it
export function parseBackup(text) {
  if (typeof text !== 'string' || text.length > MAX_FILE) refuse('This file is too large to be a syscode progress file.')
  let file
  try {
    file = JSON.parse(text)
  } catch {
    refuse('This is not a syscode progress file.')
  }
  if (!isObject(file) || file.app !== 'syscode' || !Number.isInteger(file.format) || file.format < 1) refuse('This is not a syscode progress file.')
  if (file.format > FORMAT) refuse('This file comes from a newer version of syscode. Reload the page and try again.')
  const good =
    bySlug(file.solved, isTime) &&
    bySlug(file.tried, isTime) &&
    Array.isArray(file.activity) && file.activity.every(isEvent) &&
    Array.isArray(file.marks) && file.marks.every((slug) => typeof slug === 'string' && isSlug(slug)) &&
    bySlug(file.notes, (note) => typeof note === 'string') &&
    bySlug(file.submissions, isRows) &&
    bySlug(file.designs, (d) => isDesign(d) && (d.doc === null || isObject(d.doc))) &&
    optional(file.code, isCode) &&
    optional(file.codeCpp, isCode) &&
    optional(file.lldSolved, isTime) &&
    optional(file.lldSubmissions, isRows) &&
    (file.submittedWork === undefined || (Array.isArray(file.submittedWork) && file.submittedWork.every(isKept))) &&
    (file.lessons === undefined || byLesson(file.lessons, isLessonProgress)) &&
    (file.lessonDrawings === undefined || byLesson(file.lessonDrawings, isLessonDrawing))
  if (!good) refuse(DAMAGED)
  return file
}

// Why the same counts for the file and the browser: the visitor compares them before replacing
export function summaryOf({ solved, tried, marks, notes, submissions, designs, code = {}, codeCpp = {}, lldSubmissions = {}, lessons = {} }) {
  return {
    solved: Object.keys(solved).length,
    attempted: Object.keys(tried).filter((slug) => !(slug in solved)).length,
    marks: new Set(marks).size,
    notes: Object.values(notes).filter((note) => note.trim()).length,
    // both modes' rows, since both are replaced
    submissions: [...Object.values(submissions), ...Object.values(lldSubmissions)].reduce((sum, rows) => sum + rows.length, 0),
    drawings: Object.keys(designs).length,
    // a problem written in both languages is two pieces of code
    code: Object.keys(code).length + Object.keys(codeCpp).length,
    lessons: Object.keys(lessons).length,
  }
}
