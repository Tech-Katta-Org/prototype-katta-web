// Why this file: the settings card of a part on the new judge's page: its name in code, what the judge lets a reader set, and the way to its code
import { useEffect, useState } from 'react'
import { duplicate, setService, turnInto } from '../canvas/actions.js'
import { catalog } from '../canvas/catalog.js'
import { ServiceChoice } from '../canvas/Service.jsx'
import { Icon } from '../shell/icons.jsx'
import { nameFrom } from './drawing.js'
import { counts, cutWords, draftOf, fileOf, followedWords, isPassed, optionsOf, partOf, processorWords, renameWords, runsCode, STARTS } from './parts.js'

// Why written on leaving or Enter: every file follows the name, and a half-typed one would run through all of them
function NameField({ name, onChange }) {
  const [typed, setTyped] = useState(null)
  const settle = () => {
    const next = nameFrom(typed)
    if (typed !== null && next && next !== name) onChange(next)
    setTyped(null)
  }
  const waits = renameWords(typed, name, nameFrom(typed))
  return (
    <>
      <label className="row">
        <span>Name in code</span>
        <input type="text" value={typed ?? name} maxLength={30} spellCheck={false} autoComplete="off" onChange={(e) => setTyped(e.target.value)} onFocus={(e) => e.target.select()} onBlur={settle} onKeyDown={(e) => e.key === 'Enter' && settle()} />
      </label>
      {/* Why never hidden: a press below leaves the field; a line that went then moved the button away from under the click */}
      <p className="muted small" role="status">{waits || '\u00a0'}</p>
    </>
  )
}

// `onDraft` hears the number while it is typed, and null when the field is left
function WholeField({ setting, value, onChange, onDraft }) {
  const { label, min, max } = setting
  const [typed, setTyped] = useState(null)
  // Why said: 150 became 40 without a word, and people sized the rest of their design for 150
  const [cut, setCut] = useState('')
  const over = typed !== null && Number(typed) > max ? cutWords(Number(typed), setting) : ''
  const settle = () => {
    onDraft(null)
    if (typed === null) return
    setTyped(null)
    const next = parseInt(typed, 10)
    setCut(cutWords(next, setting))
    onChange(Number.isNaN(next) ? null : Math.max(min, Math.min(max, next)))
  }
  return (
    <>
      <label className="row">
        <span>{label}</span>
        <input type="text" className="whole" inputMode="numeric" placeholder="None" title={`${min} to ${max.toLocaleString('en-US')}`} value={typed ?? value ?? setting.value ?? ''} onChange={(e) => {
          const next = e.target.value.replace(/\D/g, '')
          setTyped(next)
          onDraft(draftOf(next, setting))
        }} onFocus={(e) => e.target.select()} onBlur={settle} onKeyDown={(e) => e.key === 'Enter' && settle()} />
      </label>
      {/* Why while typing only above the most: a 1 on the way to 10 is not yet too few */}
      <p className="muted small" role="status" hidden={!(over || cut)}>{over || cut}</p>
    </>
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
// Why here: a reader who finds that a function was the wrong choice keeps its code, its name and its arrows
const RUNS_AS = [['function', 'Serverless function'], ['server', 'App server']]
function RunsAs({ part, onChange }) {
  return (
    <label className="row">
      <span>Runs as</span>
      <select value={part.type === 'server' ? 'server' : 'function'} onChange={(e) => onChange(e.target.value)}>
        {RUNS_AS.map(([block, words]) => (
          <option key={block} value={block}>
            {words}
          </option>
        ))}
      </select>
    </label>
  )
}

// Why on the CDN's card: a rule to a files box did not say which file a path means, and a missing file came back with another error than the API's.
// The rules are the ones sent to the judge, with those an arrow adds by itself
export function BucketPaths({ drawing, name }) {
  const rules = (drawing.arrows[name] ?? []).filter((rule) => drawing.boxes[rule?.to]?.type === 's3')
  if (!rules.length) return null
  // Why worked out: with a load balancer the CDN sends to it, and `web` would name nothing the reader drew
  const balancer = Object.keys(drawing.boxes).find((box) => drawing.boxes[box].type === 'load_balancer')
  return (
    <div className="muted small">
      {rules.map((rule) => {
        // Why an example: "the whole path is the key" was not understood without one
        const path = String(rule.path ?? '').replace(/\*.*$/, 'cat.png')
        return (
          <p key={`${rule.path} ${rule.to}`}>
            <code>{String(rule.path)}</code> goes to {rule.to}. The whole path is the file's name: <code>{path}</code> is the file <code>{path.replace(/^\//, '')}</code>.
          </p>
        )
      })}
      <p>A file that is not there is answered by the bucket itself: 404 with the cloud's own error page (XML), not the error your API names. Send an address that needs your API's error to <code>{balancer ?? 'web'}</code>.</p>
    </div>
  )
}

const FIELDS = { whole: WholeField, choice: ChoiceField, part: PartField }

// `marked`: a link of the result brought the reader here for a setting, so the folded ones are open
export function EngineCard({ editor, doc, node, engine, marked = false }) {
  const part = catalog.byId.get(node.component)
  const block = catalog.blockOf(node.component)
  const own = partOf(catalog, node.component)
  const saved = engine.settings[node.id] ?? {}
  // Why over the saved settings: the notes follow the number as it is typed, while the drawing changes only when the field is left
  const [draft, setDraft] = useState(null)
  const given = draft?.id === node.id ? { ...saved, [draft.key]: draft.value } : saved
  const file = own && fileOf(own)
  const problems = engine.problems.filter((one) => one.id === node.id)
  const others = doc.nodes.filter((other) => other.id !== node.id && engine.names.has(other.id))
  // Why with the part's id: the card stays when another part is picked, and the words are about one part
  const [followed, setFollowed] = useState({})
  // Why folded: nine settings covered the drawing and the result when all the reader wanted was a box. Kept as state, so
  // a mark that goes with the next edit does not fold them under the reader's hand
  const [more, setMore] = useState(marked)
  useEffect(() => {
    if (marked) setMore(true)
  }, [marked])
  const shown = own?.settings.filter((setting) => counts(setting, given)) ?? []
  const fieldOf = (setting) => {
    const Field = FIELDS[setting.kind]
    const options = setting.kind === 'part' ? others.filter((other) => catalog.blockOf(other.component) === setting.block).map((other) => [other.id, engine.names.get(other.id)]) : null
    return (
      <div key={setting.key}>
        <Field setting={setting} onDraft={(value) => setDraft(value === null ? null : { id: node.id, key: setting.key, value })} value={saved[setting.key]} given={given} options={options} onChange={(value) => {
          setFollowed({ id: node.id, key: setting.key, words: followedWords(own, saved, setting.key, value) })
          engine.set(node.id, setting.key, value)
        }} />
        {followed.id === node.id && followed.key === setting.key && followed.words && <p className="muted small" role="status">{followed.words}</p>}
        {setting.key === 'cpu' && <p className="muted small">{processorWords(own, given)}</p>}
        {setting.hint && <p className="muted small">{setting.hint}</p>}
      </div>
    )
  }
  // Why these stand unfolded: how many there are is what a reader changes first
  const first = (setting) => setting.label === 'Copies'
  return (
    <>
      {own && <NameField name={engine.names.get(node.id)} onChange={(name) => engine.rename(node.id, name)} />}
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
      {shown.filter(first).map(fieldOf)}
      <details className="more" open={more} onToggle={(event) => setMore(event.currentTarget.open)}>
        <summary>More settings</summary>
        <p className="muted small">{part?.provider ? catalog.byId.get(block).summary : part?.summary}</p>
        {runsCode(own) && (
          <>
            <RunsAs
              part={own}
              onChange={(component) => {
                turnInto(editor, node.id, component)
                // the two offer different sizes; the other settings keep their names
                engine.set(node.id, 'memory', null)
              }}
            />
            <p className="muted small">Its code stays when you change this. A function gets a copy for each request; a server takes many at once.</p>
          </>
        )}
        {shown.filter((setting) => !first(setting)).map(fieldOf)}
        {own?.type === 'cdn' && <BucketPaths drawing={engine.drawing} name={engine.names.get(node.id)} />}
        {own?.zone && (
          <p className="muted small">
            <b>If a zone fails:</b> {own.zone(given)}
          </p>
        )}
        <ServiceChoice part={part} block={block} onChange={(component) => {
          // Why the engine with it: Aurora on the card and another database in the judge would be two different designs
          if (STARTS[component] || STARTS[node.component]) engine.set(node.id, 'engine', STARTS[component]?.engine ?? null)
          setService(editor, node.id, component)
        }} />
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
      </details>
    </>
  )
}
