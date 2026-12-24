// Why this file: what the Submissions tab reads and can open, free of React so it is tested in Node
import { displayName } from '@renovate/judge2/lld/paths.js'
import { normaliseFiles } from '@renovate/problem/files.js'
import { copyOf } from '../canvas/copy.js'

// Why the site's own date form (the profile's): the year only when it is not this one. The time too: several Submits fall on one day
export function whenText(at, now = new Date()) {
  const date = new Date(at)
  const year = date.getFullYear() === now.getFullYear() ? undefined : 'numeric'
  return date.toLocaleString('en-GB', { day: 'numeric', month: 'short', year, hour: '2-digit', minute: '2-digit' })
}

// The way back after "Open as my current code". `key` is the row whose code is in; `run` also undoes what was there before
export const addUndo = (was, key, back) => ({ key, run: () => (back(), was?.run()) })

// Why only the restored row says it: another row's code is not the one that is in
export const undoNote = (undo, key) => (undo.key === key ? 'In your code.' : '')

// Why by the file's name, as the editor's rail: the paths are the site's own. A second file of one name is numbered, to tell them apart
function codeTabs(files) {
  const seen = new Map()
  return Object.entries(files).map(([name, code]) => {
    const short = displayName(name)
    const n = (seen.get(short) ?? 0) + 1
    seen.set(short, n)
    return { name, label: n > 1 ? `${short} (${n})` : short, code }
  })
}

// Both halves of one problem, newest first, each with its kept work if there is any. `account`: the source keeps no submitted work
export async function rowsOf(backend, slug) {
  // Why 404 is an empty list: a server without the LLD judge still has the HLD rows
  const lld = async () => backend.listLldSubmissions(slug).catch((error) => (error.status === 404 ? [] : Promise.reject(error)))
  const [hld, code, kept] = await Promise.all([backend.listSubmissions(slug), lld(), backend.getSubmitted?.(slug)])
  const mark = (kind) => (row) => ({ ...row, kind, key: `${kind}:${row.id}`, work: kept?.[row.id] ?? null })
  const rows = [...hld.map(mark('hld')), ...code.map(mark('lld'))].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  return { rows, account: !backend.getSubmitted }
}

// The drawing or the code files of a row, or the sentence for why there is none. Why checked: storage is untrusted
export function openedWork({ kind, work }, account) {
  const what = kind === 'lld' ? 'code' : 'drawing'
  const none = { drawing: null, files: null }
  if (!work) return { ...none, missing: account ? `Your account does not keep the submitted ${what}, so it cannot be shown.` : `The ${what} of this submission was not kept in this browser.` }
  const damaged = { ...none, missing: `The kept ${what} of this submission cannot be read.` }
  try {
    if (kind === 'hld') return work.drawing?.nodes?.length ? { ...none, drawing: copyOf(work.drawing), missing: '' } : damaged
    const files = codeTabs(normaliseFiles(work.files).files)
    return files.length ? { ...none, files, missing: '' } : damaged
  } catch {
    return damaged
  }
}
