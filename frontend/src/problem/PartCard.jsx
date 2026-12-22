// PartCard: what opens at the canvas's top right when a part is selected (FRONTEND.md 6.1): the title (label, then file name),
// and three tabs: Description (free text, never judged), Settings (the block's own settings, as built) and Code (opens the part's
// file as a tab of the design panel). A part that never has code shows the first two only; an outside service shows the
// documentation of the mocks it stands for instead of Code. The rules (names, sharing, renames) are pure code in files.js.
import { useState } from 'react'
import { CardClose } from './CardClose.jsx'
import { DescriptionBox } from './DescriptionBox.jsx'
import { NodeFields, PatternButtons, makeApply } from './Settings.jsx'
import { cardProps } from './kit.js'
import { attachFile, baseOf, cardTitle, detachFile, folderOf, isWritten, renameFile, shareableServiceFiles, suggestName, suggestPath, templateFor } from './files.js'
import { hasLld } from './lld.js'
import { ServesList } from '../judge2/hld/ServesList.jsx'
import { unitLine } from '../judge2/hld/unitText.js'

// The Code tab of a part that has a file kind: make the file, share a service file, rename it, open it, or let it go.
const CodeTab = ({ doc, node, catalog, kind, files, setFiles, judge, onChange, onNotice, openFile, onRenamed }) => {
  const path = typeof node.file === 'string' ? node.file : null
  const comp = catalog.byId.get(node.component)
  // every name in use, by a file or by a part, so a suggestion never collides with a file the person already has
  const taken = new Set([...Object.keys(files.files), ...doc.nodes.map((n) => n.file).filter(Boolean)])
  // a problem with a code screen gives each part a folder (`link_server/routes.py`); the other problems keep flat files (`link_server.py`)
  const [name, setName] = useState(() => (hasLld(judge) ? suggestPath(node.label || (comp && comp.title), taken, kind) : suggestName(node.label || (comp && comp.title), taken, kind)))
  // a file in a folder is renamed by its own name; the folder stays (files.js renamedPath)
  const [renameDraft, setRenameDraft] = useState(path ? baseOf(path) : '')
  const shareable = kind === 'service' ? shareableServiceFiles(doc, catalog, node.id) : []

  // makes the file (from its template unless it exists) and names it on the part; both halves change together
  const attach = (target) => {
    const r = attachFile(doc, catalog, files, node.id, target, templateFor(kind, judge))
    if (r.error) return onNotice(r.error)
    onNotice(null)
    onChange(() => r.doc)
    setFiles(() => r.files)
    openFile(target)
    return undefined
  }
  const rename = () => {
    if (!path || renameDraft === baseOf(path)) return
    const r = renameFile(doc, files, path, renameDraft)
    if (r.error) {
      onNotice(r.error)
      setRenameDraft(baseOf(path))
      return
    }
    onNotice(null)
    onChange(() => r.doc)
    setFiles(() => r.files)
    const moved = r.doc.nodes.find((n) => n.id === node.id)
    onRenamed(path, moved.file)
  }
  const detach = () => {
    const others = doc.nodes.some((n) => n.id !== node.id && n.file === path)
    // code the person wrote is not thrown away without asking; an untouched template is
    if (!others && isWritten(files.files[path], kind, judge) && !window.confirm(`Remove ${path}? The code in it is deleted.`)) return
    const r = detachFile(doc, files, node.id)
    onChange(() => r.doc)
    setFiles(() => r.files)
  }

  // Moves this part to another service file. The file it leaves is dropped only if nothing was written in it (or another part
  // still runs it); written code stays in the files, so a slip of the select cannot delete work.
  const switchTo = (target) => {
    const d = detachFile(doc, files, node.id)
    const written = isWritten(files.files[path], kind, judge)
    const a = attachFile(d.doc, catalog, written ? files : d.files, node.id, target, templateFor(kind, judge))
    if (a.error) return onNotice(a.error)
    onNotice(null)
    onChange(() => a.doc)
    setFiles(() => a.files)
    openFile(target)
    return undefined
  }

  if (!path) {
    return (
      <div className="card-code">
        <p className="muted small">This part has no code yet. Its file starts from the problem's template.</p>
        <label className="field">
          File name
          <input aria-label="File name" value={name} maxLength={90} spellCheck={false} onChange={(e) => setName(e.target.value)} />
        </label>
        <button type="button" className="btn primary" onClick={() => attach(name)}>Create file</button>
        {shareable.length > 0 && (
          <label className="field">
            Or run an existing service file
            <select aria-label="Use an existing file" value="" onChange={(e) => e.target.value && attach(e.target.value)}>
              <option value="">Choose a file</option>
              {shareable.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
        )}
      </div>
    )
  }
  const copies = doc.nodes.filter((n) => n.file === path).length
  return (
    <div className="card-code">
      <label className="field">
        File
        <input
          aria-label="File name"
          value={renameDraft}
          maxLength={44}
          spellCheck={false}
          onChange={(e) => setRenameDraft(e.target.value)}
          onBlur={rename}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </label>
      {folderOf(path) && <p className="muted small">In the folder {folderOf(path)}/. A new name keeps the folder.</p>}
      {copies > 1 && <p className="muted small">{copies} parts run this file, as copies of one service.</p>}
      <div className="row">
        <button type="button" className="btn primary" onClick={() => openFile(path)}>Open code</button>
        <button type="button" className="btn ghost" onClick={detach}>Remove file</button>
      </div>
      {shareable.filter((p) => p !== path).length > 0 && (
        <label className="field">
          Switch to another service file
          <select
            aria-label="Use an existing file"
            value=""
            onChange={(e) => e.target.value && switchTo(e.target.value)}
          >
            <option value="">Choose a file</option>
            {shareable.filter((p) => p !== path).map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
      )}
    </div>
  )
}

// An outside service has no code of its own: the judge plays it with mocks, so this shows what each mock offers (read-only)
const MockDocs = ({ judge }) => {
  const list = judge && Array.isArray(judge.externals) ? judge.externals : []
  if (list.length === 0) return <p className="muted small">This problem has no outside services to call.</p>
  return (
    <div className="card-docs">
      <p className="muted small">The judge plays outside services with these mocks. Call one from a service with external("name").</p>
      {list.map((e) => (
        <p key={e.name}>
          <code>external("{e.name}")</code>
          <br />
          <span className="small">{e.doc}</span>
        </p>
      ))}
    </div>
  )
}

// `patterns` and `onPattern`: the D5 buttons for this part (canvas/assist.js), shown under the title on every tab
// `serves` (judge2/hld/useHld.js; the problem page always passes one): the Serves list of a server or function. With it the part has no code to write, so the Code and
// Mock docs tabs give way to the Serves tab.
export const PartCard = ({ doc, nodeId, catalog, onChange, onNotice, onRemove, onClose, files, setFiles, judge, openFile, onRenamed, openLld = null, patterns = [], onPattern = null, serves = null, name = '' }) => {
  const [tab, setTab] = useState('description')
  const node = doc.nodes.find((n) => n.id === nodeId)
  if (!node) return null
  const comp = catalog.byId.get(node.component)
  const kind = catalog.fileKind(node.component)
  const isSink = catalog.roleOf(node.component) === 'sink'
  const path = typeof node.file === 'string' ? node.file : null
  const copies = path ? doc.nodes.filter((n) => n.file === path).length : 0
  const hasServes = Boolean(serves && serves.applies(node.component))
  const tabs = [
    { id: 'description', label: 'Description' },
    { id: 'settings', label: 'Settings' },
    // Why no Code tab with LLD: the code is written on the LLD screen, so the card only takes the reader there (openLld), on this part's file
    ...(serves ? (hasServes ? [{ id: 'serves', label: 'Serves' }] : []) : kind && !openLld ? [{ id: 'code', label: 'Code' }] : isSink ? [{ id: 'mocks', label: 'Mock docs' }] : []),
  ]
  const apply = makeApply(onChange, onNotice)
  const clients = judge && Array.isArray(judge.clients) ? judge.clients : []
  // Why the numbered name: the canvas and the results call the second unnamed server "App server 2", so its card must too
  const title = cardTitle(node.label || !name ? node : { ...node, label: name }, comp ? comp.title : node.component, copies, path)
  // what one unit can do, so a reader sizes the part before a Run says it is too small
  const rate = unitLine(comp ? catalog.blockOf(node.component) : null, judge?.unitRates?.[comp ? catalog.blockOf(node.component) : ''])
  return (
    <div className="settings part-panel" data-testid="part-card">
      {onClose && <CardClose onClose={onClose} />}
      <h4 title={title}>{title}</h4>
      {rate && <p className="muted small part-rate" data-testid="part-rate">{rate}</p>}
      <PatternButtons patterns={patterns} onPattern={onPattern} />
      <div className="card-tabs" role="tablist" aria-label="Part card">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`card-tab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
        {kind && openLld && !serves && (
          <button type="button" className="card-tab card-open" onClick={() => openLld(node.id)}>Open its file</button>
        )}
      </div>
      <div className="card-body" role="tabpanel">
        {tab === 'description' && <DescriptionBox nodeId={node.id} files={files} setFiles={setFiles} />}
        {tab === 'settings' && <NodeFields doc={doc} node={node} catalog={catalog} apply={apply} onRemove={onRemove} clients={clients} shown={cardProps(catalog, node.component, judge)} judge={judge} />}
        {tab === 'code' && kind && <CodeTab doc={doc} node={node} catalog={catalog} kind={kind} files={files} setFiles={setFiles} judge={judge} onChange={onChange} onNotice={onNotice} openFile={openFile} onRenamed={onRenamed} />}
        {tab === 'mocks' && <MockDocs judge={judge} />}
        {tab === 'serves' && hasServes && <ServesList endpoints={serves.endpoints} value={serves.valueOf(node.id)} filled={serves.filled(node.id)} onChange={(list) => serves.onChange(node.id, list)} />}
      </div>
    </div>
  )
}

