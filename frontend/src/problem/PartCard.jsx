// PartCard: what opens at the canvas's top right when a part is selected (FRONTEND.md 6.1): the title,
// and its tabs: Description (free text, never judged), Settings (the block's own settings) and, for a server or function, Serves. Code is written on the
// LLD screen (judge2/lld), not here.
import { useState } from 'react'
import { CardClose } from './CardClose.jsx'
import { DescriptionBox } from './DescriptionBox.jsx'
import { NodeFields, PatternButtons, makeApply } from './Settings.jsx'
import { cardProps } from './kit.js'
import { cardTitle } from './files.js'
import { ServesList } from '../judge2/hld/ServesList.jsx'
import { unitLine } from '../judge2/hld/unitText.js'

// `patterns` and `onPattern`: the D5 buttons for this part (canvas/assist.js), shown under the title on every tab
// `serves` (judge2/hld/useHld.js): the Serves list of a server or function, shown as the Serves tab
export const PartCard = ({ doc, nodeId, catalog, onChange, onNotice, onRemove, onClose, files, setFiles, judge, patterns = [], onPattern = null, serves = null, name = '' }) => {
  const [tab, setTab] = useState('description')
  const node = doc.nodes.find((n) => n.id === nodeId)
  if (!node) return null
  const comp = catalog.byId.get(node.component)
  const hasServes = Boolean(serves && serves.applies(node.component))
  const tabs = [
    { id: 'description', label: 'Description' },
    { id: 'settings', label: 'Settings' },
    ...(hasServes ? [{ id: 'serves', label: 'Serves' }] : []),
  ]
  const apply = makeApply(onChange, onNotice)
  const clients = judge && Array.isArray(judge.clients) ? judge.clients : []
  // Why the numbered name: the canvas and the results call the second unnamed server "App server 2", so its card must too
  const title = cardTitle(node.label || !name ? node : { ...node, label: name }, comp ? comp.title : node.component)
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
      </div>
      <div className="card-body" role="tabpanel">
        {tab === 'description' && <DescriptionBox nodeId={node.id} files={files} setFiles={setFiles} />}
        {tab === 'settings' && <NodeFields doc={doc} node={node} catalog={catalog} apply={apply} onRemove={onRemove} clients={clients} shown={cardProps(catalog, node.component, judge)} judge={judge} />}
        {tab === 'serves' && hasServes && <ServesList endpoints={serves.endpoints} value={serves.valueOf(node.id)} filled={serves.filled(node.id)} onChange={(list) => serves.onChange(node.id, list)} />}
      </div>
    </div>
  )
}

