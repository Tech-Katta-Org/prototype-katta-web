import { useEffect, useRef, useState } from 'react'
import { Link } from '../Link.jsx'
import { halfWords, statusOf, useStore } from '../progress.js'
import { hasStatus, statusesFor } from '../problems/filters.js'
import { SHORT, Status, Title } from '../problems/Row.jsx'
import { Icon } from '../shell/icons.jsx'
import { Tabs } from '../Tabs.jsx'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { lldOffered } from './mode.js'

// Why a modal dialog: the browser traps focus and closes on Escape, and the drawing stays in sight behind it
export function Drawer({ slug, onClose }) {
  const { status, error, code, problems, progress } = useStore()
  const [q, setQ] = useState('')
  const [shown, setShown] = useState('')
  const dialog = useRef(null)
  const search = useRef(null)
  const pane = useRef(null)

  useEffect(() => {
    dialog.current.showModal()
    search.current.focus()
  }, [])
  // Why only the pane scrolls: scrollIntoView would also push the header out of sight
  useEffect(() => {
    const current = pane.current.querySelector('[aria-current]')
    if (current) pane.current.scrollTop = current.parentElement.offsetTop - pane.current.clientHeight / 2
  }, [status])

  const query = q.trim().toLowerCase()
  const found = problems.filter((p) => `${p.number}. ${p.title}`.toLowerCase().includes(query))
  const lld = lldOffered(location.search)
  const tabs = statusesFor(lld).map(([id, text]) => ({ id, text, count: found.filter((p) => hasStatus(p.slug, progress, id)).length }))
  const rows = found.filter((p) => hasStatus(p.slug, progress, shown))
  const close = () => dialog.current.close()
  return (
    // a press on the scrim lands on the dialog itself
    <dialog ref={dialog} className="drawer" aria-labelledby="drawer-h" onClose={onClose} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="dinner">
        <div className="dhead">
          <h2 id="drawer-h">Problem list</h2>
          <button type="button" className="icon" aria-label="Close problem list" onClick={close}>
            <Icon name="x" />
          </button>
        </div>
        <label className="search">
          <Icon name="search" />
          <input ref={search} type="search" placeholder="Search problems" aria-label="Search problems" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <Tabs label="Status" tabs={tabs} value={shown} onChange={setShown} panel="dpane" />
        <div ref={pane} id="dpane" role="tabpanel" aria-label="Problems">
          {status === 'error' && <LoadError error={error} code={code} />}
          {status === 'loading' && <Skeleton rows={8} />}
          <ul>
            {rows.map((p) => (
              <li key={p.slug}>
                <Link to={`/problems/${p.slug}`} aria-current={p.slug === slug ? 'page' : undefined} onClick={close}>
                  <Status status={statusOf(p.slug, progress)} />
                  <Title halves={lld ? halfWords(p.slug, progress) : ''}>
                    {p.number}. {p.title}
                  </Title>
                  <span className={p.difficulty}>{SHORT[p.difficulty]}</span>
                </Link>
              </li>
            ))}
          </ul>
          {status === 'ready' && !rows.length && <p>No problem matches.</p>}
        </div>
        <Link className="link" to="/">
          Open full list
        </Link>
      </div>
    </dialog>
  )
}
