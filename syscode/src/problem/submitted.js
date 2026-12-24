// Why this file: what the Submissions tab reads and can open, free of React so it is tested in Node
import { normaliseFiles } from '@renovate/problem/files.js'
import { copyOf } from '../canvas/copy.js'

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
    const files = Object.entries(normaliseFiles(work.files).files).map(([name, code]) => ({ name, code }))
    return files.length ? { ...none, files, missing: '' } : damaged
  } catch {
    return damaged
  }
}
