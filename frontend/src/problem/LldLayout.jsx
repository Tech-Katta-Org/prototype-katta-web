// LldLayout: the code screen's frame (FRONTEND.md 6.4): a narrow strip with Files and Problem, the sidebar they open, the editor area (file tabs, the file's
// line, the editor) and the bottom panel (Testcase, Test Result, Errors). The pieces that hold state of the page (the problem text, the run's result) are made
// by ProblemPage and handed in as elements, so they are reused and never copied. On a phone (768 px and less) the sidebar is a drawer and the panel a sheet.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../shell/icons.jsx'
import { FileTree } from './FileTree.jsx'
import { LldScreen } from './LldScreen.jsx'
import { TryEndpoint } from './TryEndpoint.jsx'
import { PANEL, SIDE, canCall, nudgeSize, tabParts } from './lldLayout.js'
import { buildLayout } from './wiring.js'

// the pixel size of 1rem right now: the sidebar and panel sizes are rem, the pointer is not
const remPx = () => parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16

// A drag handle that moves one size by pointer and keys. `axis` 'x' is the sidebar's edge (right grows it), 'y' the panel's top (up grows it).
const Handle = ({ axis, label, value, limits, onChange }) => {
  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const start = axis === 'x' ? e.clientX : e.clientY
    const from = value
    const unit = remPx()
    const move = (ev) => onChange(from + (axis === 'x' ? (ev.clientX - start) : (start - ev.clientY)) / unit)
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }
  const onKey = (e) => {
    const next = axis === 'x' ? nudgeSize(value, e.key, limits, 'ArrowRight', 'ArrowLeft') : nudgeSize(value, e.key, limits, 'ArrowUp', 'ArrowDown')
    if (next === null) return
    e.preventDefault()
    onChange(next)
  }
  return (
    <div className={`lld-handle lld-handle-${axis}`} role="separator" aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'} aria-label={label} aria-valuenow={Math.round(value * 10) / 10} aria-valuemin={limits.min} aria-valuemax={limits.max} tabIndex={0} onPointerDown={onDown} onKeyDown={onKey} />
  )
}

const VIEW_LABEL = { files: 'Files', problem: 'Problem' }
// the bottom panel's tabs. Testcase and Test Result are panes of `consoleBody` (shared with the design screen); Try an endpoint and Errors are this screen's own
const PANEL_TABS = [{ id: 'testcase', label: 'Testcase' }, { id: 'result', label: 'Test Result' }, { id: 'try', label: 'Try an endpoint' }, { id: 'errors', label: 'Errors' }]

export const LldLayout = ({ lay, phone, hidden, view, doc, catalog, roles, active, onOpen, onAdd, tabs, onTab, files, setFiles, judge, status, jump, onEdited, problemPanel, consoleBody, consoleTab, onConsoleTab, errors, states, onNewFile, onTry }) => {
  const { layout } = lay
  // a phone's drawer is for this visit only and starts closed, so the editor has the screen
  const [drawer, setDrawer] = useState(false)
  const sideOpen = phone ? drawer : layout.open
  const press = (v) => {
    if (phone) {
      setDrawer(!(drawer && layout.view === v))
      lay.pick(v)
    } else lay.press(v)
  }
  // choosing a file on a phone closes the drawer, so the code is in view
  const open = (path, line) => {
    if (phone) setDrawer(false)
    onOpen(path, line)
  }
  // a new file opens at once, so on a phone the drawer closes and the code is in view, as for any file chosen from the list
  const newFile = (dir, name) => {
    const why = onNewFile(dir, name)
    if (!why && phone) setDrawer(false)
    return why
  }
  useEffect(() => {
    if (!phone || !drawer) return undefined
    const onKey = (e) => e.key === 'Escape' && setDrawer(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phone, drawer])

  // "can call": read from the arrows of the canvas by wiring.js's rule
  const calls = useMemo(() => (active ? canCall(buildLayout(doc, catalog), active) : []), [doc, catalog, active])

  // the panel: a tab press opens a closed panel on that tab; the arrow closes and opens it
  const pickPanelTab = (id) => {
    onConsoleTab(id)
    lay.panelOpen(true)
  }
  const panelOpen = layout.panel.open
  const side = useRef(null)
  const errorCount = errors.filter((e) => e.severity === 'error').length
  const sideW = layout.widths[layout.view]
  const sideId = 'lld-side'
  // why: the design screen's console has tabs of the same names (and the panes in `consoleBody` point at them); while this screen is hidden its ids step aside
  const tabId = (id) => (hidden ? `lld-away-tab-${id}` : `tab-console-${id}`)

  return (
    <div className={`lld-shell ${phone ? 'is-phone' : ''}`} hidden={hidden} data-testid="lld">
      <div className="lld-strip" role="toolbar" aria-label="Sidebar views">
        {['files', 'problem'].map((v) => {
          const on = sideOpen && layout.view === v
          return (
            <button key={v} type="button" className={`lld-strip-btn ${on ? 'on' : ''}`} aria-pressed={on} aria-controls={sideId} aria-label={VIEW_LABEL[v]} title={on ? `Close ${VIEW_LABEL[v]}` : `Open ${VIEW_LABEL[v]}`} onClick={() => press(v)}>
              <Icon name={v === 'files' ? 'files' : 'doc'} size={20} />
              <span className="lld-strip-word">{VIEW_LABEL[v]}</span>
            </button>
          )
        })}
      </div>
      {phone && drawer && <div className="backdrop lld-backdrop" onClick={() => setDrawer(false)} />}
      <aside className="lld-side" id={sideId} ref={side} hidden={!sideOpen} style={phone ? undefined : { width: `${sideW}rem` }} aria-label={VIEW_LABEL[layout.view]}>
        <div className="lld-side-head">
          <strong>{VIEW_LABEL[layout.view]}</strong>
          {phone && <button type="button" className="icon-btn sm" onClick={() => setDrawer(false)} aria-label="Close sidebar"><Icon name="collapse" size={16} /></button>}
        </div>
        {/* both views stay on the page and one is hidden, so a view keeps its tab, its scroll and the run's result when the other is shown */}
        <div className="lld-side-body" hidden={layout.view !== 'files'}>
          <FileTree view={view} doc={doc} catalog={catalog} roles={roles} active={active} onOpen={open} onAdd={onAdd} states={states} onNewFile={newFile} />
        </div>
        <div className="lld-side-body lld-side-problem" hidden={layout.view !== 'problem'}>{problemPanel}</div>
        {!phone && <Handle axis="x" label={`Resize the ${VIEW_LABEL[layout.view].toLowerCase()} sidebar`} value={sideW} limits={SIDE[layout.view]} onChange={(rem) => lay.resize(layout.view, rem)} />}
      </aside>

      <div className="lld-main">
        <div className="lld-tabs-row">
          {/* hides and shows the sidebar from the editor's own row, as the strip does */}
          <button type="button" className="icon-btn sm lld-side-toggle" onClick={() => press(layout.view)} aria-pressed={sideOpen} aria-controls={sideId} aria-label={sideOpen ? 'Hide the sidebar' : 'Show the sidebar'} title={sideOpen ? 'Hide the sidebar' : 'Show the sidebar'}>
            <Icon name="rail" size={16} />
          </button>
        <div className="lld-tabs" role="tablist" aria-label="Open files">
          {tabs.length === 0 && <span className="muted small lld-tabs-empty">No file open</span>}
          {tabs.map((t) => {
            const p = tabParts(t.id)
            return (
              <span key={t.id} className={`tab-pair ${active === t.id ? 'on' : ''}`}>
                <button type="button" role="tab" id={`tab-code-${t.id}`} aria-selected={active === t.id} aria-controls={`pane-code-${t.id}`} className={`tab ${active === t.id ? 'on' : ''}`} onClick={() => onTab(t.id)} title={t.title}>
                  {p.folder && <span className="lld-tab-folder">{p.folder}/</span>}
                  {p.name}
                  {t.dirty && <span className="tab-dot dirty" role="img" aria-label="Unsaved changes" />}
                  {t.error && <span className="tab-dot error" role="img" aria-label="Has an error" />}
                </button>
                <button type="button" className="tab-close" onClick={t.onClose} aria-label={`Close ${t.id}`} title="Close">×</button>
              </span>
            )
          })}
        </div>
        </div>
        <div className="lld-editor" role={active ? 'tabpanel' : undefined} id={active ? `pane-code-${active}` : undefined} aria-labelledby={active ? `tab-code-${active}` : undefined}>
          <LldScreen calls={active ? calls : null} active={active} files={files} setFiles={setFiles} doc={doc} catalog={catalog} judge={judge} status={status} jump={jump} onEdited={onEdited} />
        </div>

        <section className={`lld-panel ${panelOpen ? 'is-open' : ''}`} aria-label="Console">
          {panelOpen && !phone && <Handle axis="y" label="Resize the bottom panel" value={layout.panel.h} limits={PANEL} onChange={lay.resizePanel} />}
          <div className="lld-panel-tabs" role="tablist" aria-label="Console tabs">
            {PANEL_TABS.map((t) => (
              <button key={t.id} type="button" role="tab" id={tabId(t.id)} aria-selected={panelOpen && consoleTab === t.id} aria-controls={`pane-console-${t.id}`} className={`tab ${panelOpen && consoleTab === t.id ? 'on' : ''}`} onClick={() => pickPanelTab(t.id)}>
                {t.label}
                {t.id === 'errors' && errors.length > 0 && <span className={`lld-count ${errorCount ? 'error' : 'warn'}`}>{errors.length}</span>}
              </button>
            ))}
            <span className="lld-grow" />
            <button type="button" className="icon-btn sm" onClick={() => lay.panelOpen(!panelOpen)} aria-expanded={panelOpen} aria-label={panelOpen ? 'Close the bottom panel' : 'Open the bottom panel'} title={panelOpen ? 'Close the panel' : 'Open the panel'}>
              <Icon name={panelOpen ? 'collapse' : 'expand'} size={16} />
            </button>
          </div>
          <div className="lld-panel-body" hidden={!panelOpen} style={phone ? undefined : { height: `${layout.panel.h}rem` }}>
            {/* kept on the page while closed, so the run's result is there when it opens */}
            {consoleBody}
            {/* kept on the page while the tab is not shown, so the steps of a session and the request being written stay when the reader looks at another tab */}
            <div className="pane scroll" role="tabpanel" id="pane-console-try" aria-labelledby={tabId('try')} hidden={consoleTab !== 'try'}>
              <TryEndpoint judge={judge} doc={doc} files={files} catalog={catalog} roles={roles} view={view} onTry={onTry} onOpen={open} />
            </div>
            <div className="pane scroll" role="tabpanel" id="pane-console-errors" aria-labelledby={tabId('errors')} hidden={consoleTab !== 'errors'}>
              {errors.length === 0 ? (
                <p className="muted small">No problems found in your files.</p>
              ) : (
                <ul className="lld-errors" aria-label="Problems in your files">
                  {errors.map((e, i) => (
                    <li key={`${e.path}:${e.line}:${e.col}:${i}`}>
                      <button type="button" className="lld-error" onClick={() => open(e.path, e.line)}>
                        <span className={`lld-sev ${e.severity}`}>{e.severity === 'error' ? 'Error' : 'Warning'}</span>
                        <span className="lld-error-at">{e.path}:{e.line}</span>
                        <span className="lld-error-msg">{e.message}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
