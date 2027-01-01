// Why this file: the code screen of the new judge. A list of files beside the editor, one for each part of the drawing, with no step before it
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { catalog } from '../canvas/catalog.js'
import { describer } from '../canvas/describe.js'
import { FullButton, Panel } from '../problem/Panel.jsx'
import { usableOf } from './files.js'
import { isPassed } from './parts.js'
import { PLAIN_WORDS, completer, wordsOf } from './words.js'
import { Icon } from '../shell/icons.jsx'
import '../code/code.css'

const Editor = lazy(() => import('../code/Editor.jsx'))
const NONE = []

// Why the style decides: only the style sheet knows whether there is room for the list beside the code
const isBeside = (list) => getComputedStyle(list.querySelector('.canlist')).getPropertyValue('--beside').trim() === '1'

// Why asked and not focused from here: the editor alone knows where its cursor was
const toEditor = (list) => list.parentElement.querySelector('.editor')?.dispatchEvent(new Event('takefocus'))

// Why prevented: Escape closes the list and nothing else, such as the full screen around it
const closeOnEscape = (event) => {
  if (event.key !== 'Escape' || !event.currentTarget.open) return
  event.preventDefault()
  event.currentTarget.open = false
  toEditor(event.currentTarget)
}

// What a press or Escape outside the list does while it lies over the code; beside the code it stays, as both are in use
function useClosedFromOutside(list, open) {
  useEffect(() => {
    if (!open) return
    const press = (event) => {
      const own = list.current
      if (own.contains(event.target) || isBeside(own)) return
      own.open = false
      // Why only then: a press on another control or in the text keeps the keyboard where it went
      if (event.target.closest('button, a, input, select, textarea, summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]')) return
      event.preventDefault()
      toEditor(own)
    }
    const key = (event) => {
      // Why not when prevented: the editor's own lists and search box close first
      if (event.key !== 'Escape' || event.defaultPrevented || list.current.contains(event.target) || isBeside(list.current)) return
      event.preventDefault()
      list.current.open = false
      toEditor(list.current)
    }
    document.addEventListener('mousedown', press)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', press)
      document.removeEventListener('keydown', key)
    }
  }, [list, open])
}

// The words for the parts this file can reach, written with their names, so that a line can be copied as it stands
function Usable({ name, reach }) {
  const list = useRef(null)
  const [open, setOpen] = useState(false)
  const [sought, setSought] = useState('')
  useClosedFromOutside(list, open)
  const found = (text, about) => `${text} ${about}`.toLowerCase().includes(sought.trim().toLowerCase())
  const known = reach.filter((one) => wordsOf(one.type, one).length)
  const own = known.map((one) => ({ name: one.name, words: wordsOf(one.type, one).filter(([, text, about]) => found(`${one.name}.${text}`, about)) })).filter((one) => one.words.length)
  const plain = PLAIN_WORDS.filter(([, text, about]) => found(text, about))
  // Why the list never pushes the editor: a list that moved the code made the next click miss it
  return (
    <details ref={list} className="canuse over" onKeyDown={closeOnEscape} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>What you can write here</summary>
      <div className="canlist" tabIndex={0} aria-label="What you can write here">
        <input type="search" className="canfind" aria-label="Find a word" placeholder="Find a word" value={sought} onChange={(event) => setSought(event.target.value)} />
        {known.length === 0 && <p>No arrow leaves {name} yet. Draw one to a table, a queue or another part, or write its name with .read(...) here and press the button that appears.</p>}
        {own.map((one) => (
          <section key={one.name}>
            <h4>{one.name}</h4>
            <dl className="words">
              {one.words.map(([word, text, about]) => (
                <div key={text}>
                  <dt>
                    <code>
                      {one.name}.{text}
                    </code>
                  </dt>
                  <dd>{about}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        {plain.length > 0 && (
          <section>
            <h4>In every file</h4>
            <dl className="words">
              {plain.map(([word, text, about]) => (
                <div key={word}>
                  <dt>
                    <code>{text}</code>
                  </dt>
                  <dd>{about}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <p className="quiet" role="status">
          {own.length + plain.length === 0 ? 'No word has that.' : ''}
        </p>
      </div>
    </details>
  )
}

// Why the same width as code.css's: below it the list is above the editor, and starts closed
const NARROW = '(max-width: 900px)'
const ABOUT = { code: 'Python, run by the judge', tables: 'its tables', rules: 'its rules', settings: 'its settings, the same as on its card' }

// One row for each part of the drawing, in the canvas's colours, so that a file and its box are seen as one thing
function Files({ files, active, looks, problems, passed, onOpen }) {
  const rows = (kind) => files.filter((one) => (one.kind === 'code') === (kind === 'code'))
  const group = (title, list) =>
    list.length > 0 && (
      <section aria-label={title}>
        <h3>{title}</h3>
        <ul>
          {list.map((one) => {
            const wrong = problems.filter((p) => p.id === one.id).length
            return (
              <li key={one.id} className={one.id === active ? 'frow on' : 'frow'}>
                <button type="button" className="fopen" aria-current={one.id === active ? 'true' : undefined} onClick={() => onOpen(one.id)}>
                  <i className="dot" style={{ background: `var(--k-${looks.get(one.id)?.colour})` }} aria-hidden="true" />
                  <span className="fname">{one.label}</span>
                  <span className="fwords">{one.title}</span>
                  {wrong > 0 && <span className="fstate">{wrong} to fix</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    )
  return (
    <>
      {group('Code', rows('code'))}
      {group('Other parts', rows('other'))}
      {passed.length > 0 && <p>Only for your picture, so no file: {passed.join(', ')}.</p>}
    </>
  )
}

export function CodePanel({ doc, description, files, active, made, problems, saved, jump, hidden, full, onFull, onOpen, onWrite, onReset, onDesign }) {
  const [listed, setListed] = useState(() => !matchMedia(NARROW).matches)
  const looks = useMemo(() => {
    const describe = describer(doc, { catalog, callers: description?.callers ?? NONE, endpoints: description?.endpoints ?? NONE })
    return new Map(doc.nodes.map((node) => [node.id, describe(node)]))
  }, [doc, description])
  const passed = useMemo(() => [...new Set(doc.nodes.filter((node) => isPassed(catalog, node.component) && catalog.blockOf(node.component) !== 'client').map((node) => catalog.byId.get(node.component).title))], [doc.nodes])
  const choose = (id) => {
    onOpen(id)
    // on a narrow screen the open list would keep the code out of view
    if (matchMedia(NARROW).matches) setListed(false)
  }
  // Why no file of a store by itself: with no function yet it stood open, and a beginner wrote the function's code into it
  const file = files.find((one) => one.id === active) ?? (files.some((one) => one.kind === 'code') ? files[0] : undefined)
  const reach = useMemo(() => (file?.kind === 'code' ? usableOf(file.id, made.drawing, made.names) : NONE), [file?.id, file?.kind, made])
  const now = useRef(reach)
  now.current = reach
  const complete = useRef(null)
  complete.current ??= completer(() => now.current)
  const helps = useRef(complete.current)
  helps.current = file?.kind === 'code' ? complete.current : null
  // Why made only when they change: the editor draws its marks again for a new list
  const text = JSON.stringify(problems.filter((one) => one.id === file?.id && one.line))
  const marks = useMemo(() => JSON.parse(text).map(({ line, words }) => ({ line, message: words })), [text])
  return (
    <Panel
      kind="code"
      label="Code"
      hidden={hidden}
      full={full}
      head={
        <>
          <h2>Code</h2>
          <div className="grow" />
          <FullButton name="code" full={full} onFull={onFull} />
        </>
      }
    >
      {!files.some((one) => one.kind === 'code') && !file ? (
        <div className="soon">
          <p>Your code lives in a function or a server. Your design has none yet.</p>
          <button type="button" className="btn primary" onClick={onDesign}>
            Add a function
          </button>
        </div>
      ) : (
        <div className="bench">
          <div className="fbar">
            <button type="button" className="tbtn railtoggle" aria-expanded={listed} aria-controls="engine-files" onClick={() => setListed(!listed)}>
              <Icon name="list" />
              Files
            </button>
            <div className="ftitle">
              <h3>{file.label}</h3>
              <p>
                {file.title}: {ABOUT[file.kind]}
              </p>
            </div>
            {!files.some((one) => one.kind === 'code') && (
              <button type="button" className="tbtn lined" onClick={onDesign}>
                Add a function
              </button>
            )}
            {file.touched && (
              <button type="button" className="tbtn lined reset" title="Back to the starting text. Undo in the editor brings yours back" onClick={() => onReset(file.id)}>
                Start over
              </button>
            )}
            <span className="save" role="status">
              {saved ? 'Saved' : 'Saving…'}
            </span>
          </div>
          <div className="below">
            {/* Why a bar also without words: the list of files stood higher without it, and a press then hit another file */}
            {file.kind === 'code' ? <Usable name={file.name} reach={reach} /> : <div className="canuse over" aria-hidden="true">&nbsp;</div>}
            <div className="split-code">
              <nav id="engine-files" className="rail" aria-label="Files" hidden={!listed}>
                <Files files={files} active={file.id} looks={looks} problems={problems} passed={passed} onOpen={choose} />
              </nav>
              <Suspense fallback={<p className="quiet loading">Loading the editor.</p>}>
                {/* Why the kind too: a part's file can turn from tables to code, and the editor keeps one state for each path */}
                <Editor path={`${file.id}.${file.kind}`} value={file.text} syntax={file.syntax} readOnly={false} label={file.label} describedBy="engine-problems" onChange={(next) => onWrite(file.id, next)} complete={helps} marks={marks} jump={jump?.id === file.id ? jump : null} />
              </Suspense>
            </div>
          </div>
        </div>
      )}
    </Panel>
  )
}
