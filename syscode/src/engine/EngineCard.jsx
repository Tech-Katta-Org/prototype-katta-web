// Why this file: the settings card of a part on the new judge's page: its name in code, what the judge lets a reader set, and the way to its code
import { useState } from 'react'
import { duplicate, setService } from '../canvas/actions.js'
import { catalog } from '../canvas/catalog.js'
import { ServiceChoice } from '../canvas/Service.jsx'
import { Icon } from '../shell/icons.jsx'
import { nameFrom } from './drawing.js'
import { fileOf, isPassed, optionsOf, partOf } from './parts.js'

// Why written on leaving or Enter: every file follows the name, and a half-typed one would run through all of them
function NameField({ name, onChange }) {
  const [typed, setTyped] = useState(null)
  const settle = () => {
    const next = nameFrom(typed)
    if (typed !== null && next && next !== name) onChange(next)
    setTyped(null)
  }
  return (
    <label className="row">
      <span>Name in code</span>
      <input type="text" value={typed ?? name} maxLength={30} spellCheck={false} autoComplete="off" onChange={(e) => setTyped(e.target.value)} onFocus={(e) => e.target.select()} onBlur={settle} onKeyDown={(e) => e.key === 'Enter' && settle()} />
    </label>
  )
}

function WholeField({ setting, value, onChange }) {
  const { label, min, max } = setting
  const [typed, setTyped] = useState(null)
  const settle = () => {
    if (typed === null) return
    setTyped(null)
    const next = parseInt(typed, 10)
    onChange(Number.isNaN(next) ? null : Math.max(min, Math.min(max, next)))
  }
  return (
    <label className="row">
      <span>{label}</span>
      <input type="text" className="whole" inputMode="numeric" placeholder="None" title={`${min} to ${max.toLocaleString('en-US')}`} value={typed ?? value ?? setting.value ?? ''} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ''))} onFocus={(e) => e.target.select()} onBlur={settle} onKeyDown={(e) => e.key === 'Enter' && settle()} />
    </label>
  )
}

function ChoiceField({ setting, value, given, onChange }) {
  const options = optionsOf(setting, given)
  const at = options.findIndex(([one]) => one === (value ?? setting.value))
  return (
    <label className="row">
      <span>{setting.label}</span>
      <select value={Math.max(0, at)} onChange={(e) => onChange(options[e.target.value][0])}>
        {options.map(([one, words], i) => (
          <option key={String(one)} value={i}>
            {words}
          </option>
        ))}
      </select>
    </label>
  )
}

function PartField({ setting, value, options, onChange }) {
  return (
    <label className="row">
      <span>{setting.label}</span>
      <select value={options.some(([id]) => id === value) ? value : ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">None</option>
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}
const FIELDS = { whole: WholeField, choice: ChoiceField, part: PartField }

export function EngineCard({ editor, doc, node, engine }) {
  const part = catalog.byId.get(node.component)
  const block = catalog.blockOf(node.component)
  const own = partOf(catalog, node.component)
  const given = engine.settings[node.id] ?? {}
  const file = own && fileOf(own)
  const problems = engine.problems.filter((one) => one.id === node.id)
  const others = doc.nodes.filter((other) => other.id !== node.id && engine.names.has(other.id))
  return (
    <>
      {own && <NameField name={engine.names.get(node.id)} onChange={(name) => engine.rename(node.id, name)} />}
      <p className="muted small">{part?.provider ? catalog.byId.get(block).summary : part?.summary}</p>
      {isPassed(catalog, node.component) && <p className="muted small">Only for your picture: the judge runs nothing here, and arrows go through it.</p>}
      {problems.slice(0, 2).map((one) => (
        <p key={`${one.line}${one.words}`} className="partwrong small">
          {one.line ? `Line ${one.line}: ` : ''}
          {one.words}
        </p>
      ))}
      {file && (
        <button type="button" className="btn primary" onClick={() => engine.open(node.id)}>
          <Icon name="text" />
          {file === 'code' ? 'Write its code' : file === 'tables' ? 'Write its tables' : 'Write its rules'}
        </button>
      )}
      {own?.settings.map((setting) => {
        const Field = FIELDS[setting.kind]
        const options = setting.kind === 'part' ? others.filter((other) => catalog.blockOf(other.component) === setting.block).map((other) => [other.id, engine.names.get(other.id)]) : null
        return (
          <div key={setting.key}>
            <Field setting={setting} value={given[setting.key]} given={given} options={options} onChange={(value) => engine.set(node.id, setting.key, value)} />
            {setting.hint && <p className="muted small">{setting.hint}</p>}
          </div>
        )
      })}
      <ServiceChoice part={part} block={block} onChange={(component) => setService(editor, node.id, component)} />
      <button
        type="button"
        className="btn"
        onClick={(event) => {
          event.currentTarget.closest('.draw')?.focus()
          editor.startConnect(node.id)
        }}
      >
        <Icon name="link" />
        Connect from here
      </button>
      <button type="button" className="btn" onClick={() => duplicate(editor, node.id)}>
        <Icon name="plus" />
        Duplicate
      </button>
    </>
  )
}
