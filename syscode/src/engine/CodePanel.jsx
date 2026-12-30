// Why this file: the code screen of the new judge. One file for each part that runs code, in the canvas's place, with no step before it
import { lazy, Suspense, useMemo, useRef } from 'react'
import { FullButton, Panel } from '../problem/Panel.jsx'
import { usableOf } from './files.js'
import { PLAIN_WORDS, completer, wordsOf } from './words.js'
import '../code/code.css'

const Editor = lazy(() => import('../code/Editor.jsx'))
const NONE = []

// The words for the parts this file can reach, written with their names, so that a line can be copied as it stands
function Usable({ name, reach }) {
  const known = reach.filter((one) => wordsOf(one.type).length)
  return (
    <details className="canuse">
      <summary>What you can write here</summary>
      {known.length === 0 && <p>No arrow leaves {name} yet. Draw one to a table, a queue or another part, or write its name with .read(...) here and press the button that appears.</p>}
      {known.map((one) => (
        <section key={one.name}>
          <h4>{one.name}</h4>
          <dl className="words">
            {wordsOf(one.type).map(([word, text, about]) => (
              <div key={word}>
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
      <section>
        <h4>In every file</h4>
        <dl className="words">
          {PLAIN_WORDS.map(([word, text, about]) => (
            <div key={word}>
              <dt>
                <code>{text}</code>
              </dt>
              <dd>{about}</dd>
            </div>
          ))}
        </dl>
      </section>
    </details>
  )
}

export function CodePanel({ files, active, made, problems, saved, jump, hidden, full, onFull, onOpen, onWrite, onReset, onDesign }) {
  const file = files.find((one) => one.id === active) ?? files[0]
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
          <span className="save" role="status">
            {saved ? 'Saved' : 'Saving…'}
          </span>
          <div className="grow" />
          {file?.touched && (
            <button type="button" className="tbtn" title="Back to the starting text. Undo in the editor brings yours back" onClick={() => onReset(file.id)}>
              Start over
            </button>
          )}
          <FullButton name="code" full={full} onFull={onFull} />
        </>
      }
    >
      {!file ? (
        <div className="soon">
          <p>Your code lives in a function or a server. Your design has none yet.</p>
          <button type="button" className="btn primary" onClick={onDesign}>
            Add a function
          </button>
        </div>
      ) : (
        <div className="bench">
          <div className="fbar enginefiles" role="group" aria-label="Files">
            {files.map((one) => {
              const wrong = problems.filter((p) => p.id === one.id).length
              return (
                <button key={one.id} type="button" className="tbtn" aria-pressed={one.id === file.id} onClick={() => onOpen(one.id)}>
                  {one.label}
                  {wrong > 0 && (
                    <em>
                      {wrong}
                      <span className="sr"> to fix</span>
                    </em>
                  )}
                </button>
              )
            })}
          </div>
          {file.kind === 'code' && <Usable name={file.name} reach={reach} />}
          <Suspense fallback={<p className="quiet loading">Loading the editor.</p>}>
            {/* Why the kind too: a part's file can turn from tables to code, and the editor keeps one state for each path */}
            <Editor path={`${file.id}.${file.kind}`} value={file.text} syntax={file.syntax} readOnly={false} label={file.label} describedBy="engine-problems" onChange={(next) => onWrite(file.id, next)} complete={helps} marks={marks} jump={jump?.id === file.id ? jump : null} />
          </Suspense>
        </div>
      )}
    </Panel>
  )
}
