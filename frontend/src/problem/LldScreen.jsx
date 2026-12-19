// LldScreen: the body of the second screen (FRONTEND.md 6.4): the file list on the left (on a phone a dropdown over the editor) and the open file's editor beside it.
// The tabs of the open files are the design panel's own tab bar, so this file holds the list and the editor only. The editor is FilePane's, behind its one lazy
// boundary, so replacing it later changes nothing here.
import { useEffect, useRef, useState } from 'react'
import { FilePane } from './FilePane.jsx'
import { routeText } from './lld.js'
import { partNames } from './names.js'

// the word and the colour class of one endpoint row; words as well as colour, so the state never rests on colour alone
const stateOf = (row) => (row.written ? { text: 'written', cls: 'lld-ok' } : { text: 'not written', cls: 'lld-todo' })

const Endpoint = ({ row, onOpen, onAdd }) => {
  const st = stateOf(row)
  return (
    <li className="lld-ep">
      {/* an endpoint in a file opens it at its function; one not in any file yet is only a row until it is added */}
      {row.present ? (
        <button type="button" className="lld-ep-open" onClick={() => onOpen(row.path, row.line)} aria-label={`${routeText(row.ep)}, ${row.ep.name}, ${st.text}`}>
          <code>{routeText(row.ep)}</code>
          <span className={`lld-state ${st.cls}`}>{st.text}</span>
        </button>
      ) : (
        <span className="lld-ep-open">
          <code>{routeText(row.ep)}</code>
          <span className={`lld-state ${st.cls}`}>{st.text}</span>
        </span>
      )}
      {/* a file the reader edited is never rewritten: the endpoint waits here until they say where it goes */}
      {!row.present && row.path && (
        <button type="button" className="btn sm lld-add" onClick={() => onAdd(row)} aria-label={`Add ${row.ep.name} here, to ${row.path}`}>
          Add it here
        </button>
      )}
    </li>
  )
}

// The list: each file with its endpoints, the endpoints no server reaches, the parts that need no code, and the files whose part is gone
export const LldList = ({ view, doc, catalog, roles, active, onOpen, onAdd }) => {
  const names = partNames(doc, catalog, roles)
  const lost = view.endpoints.filter((r) => r.unreached)
  return (
    <nav className="lld-list" aria-label="Files">
      <p className="lld-line muted small">Code the parts of your design</p>
      {view.files.length === 0 && <p className="muted small">No part of your design takes code yet.</p>}
      <ul className="lld-files">
        {view.files.map((f) => (
          <li key={f.path} className="lld-file">
            <button type="button" className={`lld-file-open ${active === f.path ? 'on' : ''}`} onClick={() => onOpen(f.path)} aria-current={active === f.path ? 'true' : undefined}>
              <span className="lld-name">{f.path}</span>
              <span className="muted small">{f.parts.map((n) => names.get(n.id)).join(', ')}</span>
            </button>
            {f.endpoints.length > 0 && (
              <ul className="lld-eps" aria-label={`Endpoints in ${f.path}`}>
                {f.endpoints.map((r) => <Endpoint key={r.ep.name} row={r} onOpen={onOpen} onAdd={onAdd} />)}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {lost.length > 0 && (
        <section className="lld-group" aria-label="Endpoints no server reaches">
          <h3>Endpoints with no server</h3>
          <ul className="lld-eps">
            {lost.map((r) => (
              <li key={r.ep.name} className="lld-ep">
                <code>{routeText(r.ep)}</code> <span className="lld-state lld-todo">not connected</span>
                <div className="muted small">Draw an arrow from its caller to a server.</div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {view.noCode.length > 0 && (
        <ul className="lld-nocode" aria-label="Parts that need no code">
          {view.noCode.map((n) => (
            <li key={n.id} className="lld-none">{names.get(n.id)} <span className="small">no code needed</span></li>
          ))}
        </ul>
      )}
      {view.unused.length > 0 && (
        <section className="lld-group" aria-label="Unused files">
          <h3>Unused files</h3>
          <p className="muted small">Their part is gone from the design. Your code is kept.</p>
          <ul className="lld-files">
            {view.unused.map((p) => (
              <li key={p} className="lld-file">
                <button type="button" className={`lld-file-open ${active === p ? 'on' : ''}`} onClick={() => onOpen(p)} aria-current={active === p ? 'true' : undefined}>
                  <span className="lld-name">{p}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </nav>
  )
}

export const LldScreen = ({ view, active, onOpen, onAdd, files, setFiles, doc, catalog, judge, roles, status, jump, onEdited }) => {
  // the phone's dropdown: closed by choosing a file, by Escape, and by a press outside it
  const [menu, setMenu] = useState(false)
  const root = useRef(null)
  useEffect(() => {
    if (!menu) return undefined
    const away = (e) => root.current && !root.current.contains(e.target) && setMenu(false)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [menu])
  const open = (path, line) => {
    setMenu(false)
    onOpen(path, line)
  }
  return (
    <div className={`lld ${menu ? 'menu-open' : ''}`} ref={root} onKeyDown={(e) => e.key === 'Escape' && menu && setMenu(false)} data-testid="lld">
      {/* shown on a phone only: the list opens over the editor instead of taking a column from it */}
      <button type="button" className="btn sm lld-toggle" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-controls="lld-list-box">
        {active || 'Files'} ▾
      </button>
      <div className="lld-list-box" id="lld-list-box">
        <LldList view={view} doc={doc} catalog={catalog} roles={roles} active={active} onOpen={open} onAdd={onAdd} />
      </div>
      <div className="lld-editor">
        {active && Object.hasOwn(files.files, active) ? (
          <FilePane key={active} path={active} files={files} setFiles={setFiles} doc={doc} catalog={catalog} judge={judge} status={status} jump={jump} onEdited={onEdited} monaco />
        ) : (
          <p className="muted small lld-empty">Choose a file to start writing.</p>
        )}
      </div>
    </div>
  )
}
