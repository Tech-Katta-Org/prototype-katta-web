// Why its own component: the list of files, and the reader's own files with their names, are what moves them around LLD mode
import { useEffect, useRef, useState } from 'react'
import { ownStem } from '@renovate/judge2/lld/model.js'
import { MAIN } from '@renovate/judge2/lld/mainpy.js'
import { Icon } from '../shell/icons.jsx'

// Why real buttons beside the file and not a hidden menu: Tab and Enter reach them, and a touch screen has no hover
function Row({ row, active, onOpen, onRename, onDelete }) {
  return (
    <li className={active === row.path ? 'frow on' : 'frow'}>
      <button type="button" className="fopen" aria-current={active === row.path ? 'true' : undefined} onClick={() => onOpen(row.path)}>
        {/* the dot repeats the part's colour of the drawing; the words below say which part it is */}
        {row.colour && <i className="dot" style={{ background: `var(--k-${row.colour})` }} aria-hidden="true" />}
        <span className="fname">{row.name}</span>
        {row.words && <span className="fwords">{row.words}</span>}
        {row.state && <span className="fstate">{row.state}</span>}
      </button>
      {(onRename || onDelete) && (
        <span className="facts">
          {onRename && (
            <button type="button" className="tbtn" aria-label={`Rename ${row.name}`} onClick={(event) => onRename(row, event.currentTarget)}>
              Rename
            </button>
          )}
          {onDelete && (
            <button type="button" className="tbtn" aria-label={`Delete ${row.name}`} onClick={() => onDelete(row)}>
              Delete
            </button>
          )}
        </span>
      )}
    </li>
  )
}

// Why one for the four groups: a heading and rows, so a screen reader can jump between them
const Group = ({ title, rows, children, ...actions }) => (
  <section aria-label={title}>
    <h3>{title}</h3>
    <ul>
      {rows.map((row) => (
        <Row key={row.path} row={row} {...actions} />
      ))}
    </ul>
    {children}
  </section>
)

// Why a form in the rail and not a browser prompt: what is wrong with a name is said beside it and it can be typed again
function NameForm({ verb, first, example, check, onDone, onCancel }) {
  const [name, setName] = useState(first)
  const [problem, setProblem] = useState(null)
  const input = useRef(null)
  useEffect(() => {
    input.current.focus()
    input.current.select()
  }, [])
  const submit = (event) => {
    event.preventDefault()
    const found = check(name)
    setProblem(found)
    if (!found) onDone(ownStem(name))
  }
  // Why stopped here: Escape would otherwise also leave full screen
  const keys = (event) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    onCancel()
  }
  return (
    <form className="nameform" onSubmit={submit} onKeyDown={keys}>
      <label>
        File name
        <input
          ref={input}
          type="text"
          value={name}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={example}
          aria-invalid={Boolean(problem)}
          onChange={(event) => {
            setName(event.target.value)
            setProblem(null)
          }}
        />
      </label>
      {verb === 'Rename' && <p className="quiet">Change the lines that name it yourself.</p>}
      {problem && (
        <p className="bad" role="alert">
          {problem}
        </p>
      )}
      <div className="asks">
        <button type="submit" className="tbtn lined">
          {verb}
        </button>
        <button type="button" className="tbtn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

// `check(name, except)` is model.js ownNameProblem for the design as it is
export function FileRail({ parts, own, unused, old, skipped, main, active, cpp, check, onOpen, onAdd, onRename, onDelete }) {
  // null, or { row } of the file being renamed, or { row: null } while adding
  const [form, setForm] = useState(null)
  // Why the button that opened the form gets the focus back: a keyboard user is not sent to the top of the page
  const back = useRef(null)
  const add = useRef(null)
  useEffect(() => {
    if (form || !back.current) return
    // Why by name: the Add button is a new element once the form has gone
    const to = back.current === 'add' ? add.current : back.current
    if (to.isConnected) to.focus()
    back.current = null
  }, [form])
  const openForm = (row, button) => {
    back.current = button
    setForm({ row })
  }
  const done = (stem) => {
    // Why not after Add: the new file opens, and the focus belongs there
    if (!form.row) back.current = null
    setForm(null)
    return form.row ? onRename(form.row.path, stem) : onAdd(stem)
  }
  const actions = { active, onOpen }
  return (
    <>
      <Group title="Parts" rows={parts} {...actions}>
        {!parts.length && <p className="quiet">Your drawing has no part with a file.</p>}
        {skipped.length > 0 && <p className="quiet">Not simulated yet, so Run leaves them out: {skipped.join(', ')}.</p>}
      </Group>
      <Group title="Your files" rows={own} {...actions} onRename={openForm} onDelete={onDelete}>
        {!own.length && !form && <p className="quiet">{cpp ? "Put structs and functions of your own here, then #include them in a part's file." : "Put classes and functions of your own here, then import them in a part's file."}</p>}
        {form && (!form.row || own.some((row) => row.path === form.row.path)) ? (
          <NameForm
            key={form.row?.path ?? ''}
            verb={form.row ? 'Rename' : 'Add'}
            first={form.row?.name ?? ''}
            example={cpp ? 'booking_domain.h' : 'booking_domain.py'}
            check={(name) => check(name, form.row?.path ?? null)}
            onDone={done}
            onCancel={() => setForm(null)}
          />
        ) : (
          <button ref={add} type="button" className="tbtn lined add" onClick={() => openForm(null, 'add')}>
            <Icon name="plus" />
            Add file
          </button>
        )}
      </Group>
      {unused.length > 0 && <Group title="Unused files" rows={unused} {...actions} onDelete={onDelete} />}
      {old.length > 0 && <Group title="Old files" rows={old} {...actions} onDelete={onDelete} />}
      <ul className="mainrow">
        <Row row={{ path: MAIN, name: MAIN, words: 'Read only', state: main }} {...actions} />
      </ul>
    </>
  )
}
