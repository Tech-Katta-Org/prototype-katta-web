// FileList: the groups of files in the code screen's sidebar: a heading and a button per file, and for the reader's own files the form that adds and
// renames them. Its own module so it can be drawn in a test without the editor.
import { useEffect, useRef, useState } from 'react'
import { ownStem } from './model.js'

// The rows of a group. `onRename(id)` is given only for own files, `onDelete(id, name)` for those and unused and old ones. Why real buttons beside the
// file, not a menu or a hover icon: Tab and Enter reach them
const Rows = ({ rows, active, onOpen, onRename, onDelete }) => (
  <ul>
    {rows.map((r) => (
      <li key={r.id}>
        <button type="button" className={`lld2-file ${active === r.id ? 'on' : ''}`} aria-current={active === r.id ? 'true' : undefined} onClick={() => onOpen(r.id)}>
          <span className="lld-name">{r.name}</span>
          {r.kind && <span className="lld2-kind">{r.kind}</span>}
          {r.bad && <span className="tab-dot error" role="img" aria-label="Has an error" />}
        </button>
        {/* why one box: the two wrap together under a long name, never one by one */}
        {(onRename || onDelete) && (
          <span className="lld2-file-actions">
            {onRename && <button type="button" className="btn ghost sm" aria-label={`Rename ${r.name}`} onClick={(e) => onRename(r.id, e.currentTarget)}>Rename</button>}
            {onDelete && <button type="button" className="btn ghost sm" aria-label={`Delete ${r.name}`} onClick={() => onDelete(r.id, r.name)}>Delete</button>}
          </span>
        )}
      </li>
    ))}
  </ul>
)

export const Files = ({ title, rows, active, onOpen, onDelete }) =>
  rows.length > 0 && (
    <section className="lld2-group" aria-label={title}>
      <h4>{title}</h4>
      <Rows rows={rows} active={active} onOpen={onOpen} onDelete={onDelete} />
    </section>
  )

// The name form of Add and Rename, in the sidebar and not window.prompt: the problem with a name can be said beside it and the name typed again.
// `check(name)` gives that sentence or null; `onDone(stem)` gets a name that passed
const NameForm = ({ verb, first, check, onDone, onCancel }) => {
  const [name, setName] = useState(first)
  const [problem, setProblem] = useState(null)
  const input = useRef(null)
  useEffect(() => {
    input.current.focus()
    input.current.select()
  }, [])
  const submit = (e) => {
    e.preventDefault()
    const found = check(name)
    setProblem(found)
    if (!found) onDone(ownStem(name))
  }
  // Why stopped here: on a phone Escape also closes the drawer (LldScreen), which would hide more than the form
  const onKeyDown = (e) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    onCancel()
  }
  return (
    <form className="lld2-own-form" onSubmit={submit} onKeyDown={onKeyDown}>
      <label>
        File name
        <input ref={input} type="text" value={name} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="booking_domain.py" onChange={(e) => { setName(e.target.value); setProblem(null) }} />
      </label>
      {verb === 'Rename' && <p className="small muted">Change the imports yourself.</p>}
      <div className="lld2-own-actions">
        <button type="submit" className="btn sm">{verb}</button>
        <button type="button" className="btn ghost sm" onClick={onCancel}>Cancel</button>
      </div>
      {problem && <p className="small error" role="alert">{problem}</p>}
    </form>
  )
}

// "Your files": shown even with none, as that is where the first is added. `check(name, except)` is model.js ownNameProblem for the design as it is;
// `disabled` until the workspace has opened, so an add is not written over by the saved copy
export const OwnFiles = ({ rows, active, disabled, check, onOpen, onAdd, onRename, onDelete }) => {
  // null, or { path } of the file being renamed, or { path: null } while adding
  const [form, setForm] = useState(null)
  // Why the button that opened the form gets the focus back: a keyboard user is not sent to the top of the page
  const back = useRef(null)
  const add = useRef(null)
  useEffect(() => {
    if (form) return
    // Why 'add' by name: the Add button is a new element once the form has gone
    const to = back.current === 'add' ? add.current : back.current
    if (to?.isConnected) to.focus()
    back.current = null
  }, [form])
  const openForm = (path, button) => {
    back.current = button
    setForm({ path })
  }
  const done = (stem) => {
    // Why not after Add: the new file opens, and the focus belongs there
    if (!form.path) back.current = null
    setForm(null)
    return form.path ? onRename(form.path, stem) : onAdd(stem)
  }
  const renamed = form?.path ? rows.find((r) => r.id === form.path) : null
  return (
    <section className="lld2-group lld2-own" aria-label="Your files">
      <h4>Your files</h4>
      {rows.length > 0 && <Rows rows={rows} active={active} onOpen={onOpen} onRename={openForm} onDelete={onDelete} />}
      {rows.length === 0 && <p className="small muted lld2-own-hint">Put classes and functions in a file of your own, then import it in a part's file.</p>}
      {/* Why also checked against the rows: a file deleted while its form is open leaves nothing to rename */}
      {form && (!form.path || renamed) ? (
        <NameForm key={form.path || ''} verb={form.path ? 'Rename' : 'Add'} first={renamed?.name ?? ''} check={(name) => check(name, form.path)} onDone={done} onCancel={() => setForm(null)} />
      ) : (
        <button ref={add} type="button" className="btn sm lld2-own-add" disabled={disabled} onClick={() => openForm(null, 'add')}>Add file</button>
      )}
    </section>
  )
}
