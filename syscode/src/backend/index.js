// Why one door (31-SYSCODE-PLAN.md section 6.1): pages use only these names. They start as the browser's (local.js);
// a build with an API may swap them for remote.js's once, before the first screen (account/start.js).
import * as local from './local.js'

export let {
  HIDDEN_TESTS, MAX_FILE, listProblems, getProblem, getNote, saveNote, listSubmissions, getSubmitted, submitHld, recheckHld, getUser, getProgress,
  getActivity, getMarks, setMark, getWorkspace, saveCanvas, getFiles, saveFiles, askLldGate, listLldSubmissions, submitLld, resumeLld, getLessons, saveLesson, getLessonDrawing, saveLessonDrawing, listRecords, exportProgress, checkProgress, importProgress, subscribe,
} = local
// only remote.js keeps unsaved copies: a local save is done at once
export let keepUnsaved, dropUnsaved, keepUnsavedFiles, dropUnsavedFiles, noteState, dropNote

// Why every name is set: one that the other source lacks becomes undefined, so no page can mix two sources
export function use(source) {
  ;({
    HIDDEN_TESTS, MAX_FILE, listProblems, getProblem, getNote, saveNote, listSubmissions, getSubmitted, submitHld, recheckHld, getUser, getProgress,
    getActivity, getMarks, setMark, getWorkspace, saveCanvas, getFiles, saveFiles, askLldGate, listLldSubmissions, submitLld, resumeLld, getLessons, saveLesson, getLessonDrawing, saveLessonDrawing, listRecords, exportProgress, checkProgress, importProgress, subscribe, keepUnsaved, dropUnsaved, keepUnsavedFiles, dropUnsavedFiles, noteState, dropNote,
  } = source)
}
// Why straight from local.js: data of the site itself, which use() never swaps
export { getSolution, getSolutionCode } from './local.js'
export { BackendError } from './error.js'
