// Why this file: the small board of "Change it yourself": the problem page's editor, views and judge, with only the tools a lesson needs
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import * as backend from '../backend/index.js'
import { addAt } from '../canvas/actions.js'
import { Card } from '../canvas/Card.jsx'
import { catalog } from '../canvas/catalog.js'
import { copyOf, sameDrawing } from '../canvas/copy.js'
import { describer } from '../canvas/describe.js'
import { Flat } from '../canvas/Flat.jsx'
import { canvasKey, moveKey } from '../canvas/keys.js'
import { useEditor } from '../canvas/useEditor.js'
import { View3D } from '../canvas/View3D.jsx'
import { createJudging } from '../judge/judging.js'
import { runner } from '../judge/run.js'
import { readDim, saveDim } from '../layout.js'
import { Rich } from '../problem/Rich.jsx'
import { Icon } from '../shell/icons.jsx'
import { WORDS, description, designOf, lessonSystem, reading, turned } from './lessonSystem.js'
import { TRACK } from './system-design/lessons.js'
import '../canvas/canvas.css'

const media = (query) => globalThis.matchMedia?.(query).matches ?? false
// the settings card lies over the board's foot below this width
const NARROW = '(max-width: 640px)'

// one line under the drawing: why something was refused, or what to do next
function hintOf({ doc, connecting, note }) {
  if (note) return note
  if (!connecting) return ''
  const from = doc.nodes.find((n) => n.id === connecting.from)
  return from ? `Now pick where ${describer(doc, WORDS)(from).title} calls. Esc cancels.` : 'Pick the caller first. Esc cancels.'
}

// `saved` is the reader's kept drawing or null; `onPass` marks the lesson done
export function LessonBoard({ slug, task, saved, unitRates, onPass }) {
  const [laid] = useState(() => (media(NARROW) ? turned : (doc) => doc))
  const [saveFailed, setSaveFailed] = useState(false)
  const [editor, state] = useEditor({
    workspace: { doc: saved ?? laid(task.start), version: 0 },
    catalog,
    callers: WORDS.callers,
    // Why caught and thrown on: the editor keeps the drawing as unsaved, and the reader is told
    save: async (canvas, version) => {
      try {
        await backend.saveLessonDrawing(TRACK, slug, canvas)
      } catch (error) {
        setSaveFailed(true)
        throw error
      }
      setSaveFailed(false)
      return { version: version + 1 }
    },
  })
  // Why the judge's own session: Stop, late answers and failure words are then as on the problem page
  const judging = useMemo(() => {
    const files = lessonSystem(task)
    return createJudging({ runner: { run: (name, design, mode) => runner.run(name, design, mode, files), stop: runner.stop } })
  }, [task])
  const run = useSyncExternalStore(judging.subscribe, judging.getState)
  useEffect(() => () => judging.stop(), [judging])

  const [dim, setDim] = useState(readDim)
  // 3D can fail on this visit; the reader's pick stays stored
  const [noGl, setNoGl] = useState(false)
  const shown = noGl ? '2d' : dim
  const [fit, setFit] = useState(0)
  const [hint, setHint] = useState(false)
  // the drawing as it was put there by "Show an answer", for the line about Undo
  const [answered, setAnswered] = useState(null)
  // the judged drawing, which the words of the result are about
  const [judged, setJudged] = useState(null)
  // Why locked on touch screens: a finger on the board would move parts, and the page could not be scrolled past it
  const [touch] = useState(() => media('(pointer: coarse)'))
  const [locked, setLocked] = useState(touch)
  const draw = useRef(null)
  const board = useRef(null)
  const surface = useRef(null)
  const held = useRef(false)

  // Why the card closes first on a phone: it lies over the foot of the board, and fitting beside it would leave no width
  const fitAll = () => {
    if (media(NARROW)) editor.select(null)
    setFit((n) => n + 1)
  }
  const pick = (next) => {
    setDim(next)
    saveDim(next)
  }

  // Why in the capture phase: the views zoom on any wheel, but in a page of text a plain wheel must scroll on; Ctrl or ⌘ zooms, as on the drawing above
  useEffect(() => {
    const el = draw.current
    const wheel = (event) => !event.ctrlKey && !event.metaKey && event.stopPropagation()
    el.addEventListener('wheel', wheel, { capture: true })
    return () => el.removeEventListener('wheel', wheel, { capture: true })
  }, [])
  // locked again once scrolled away, so the next swipe past it scrolls
  useEffect(() => {
    if (!touch) return
    const watched = new IntersectionObserver(([entry]) => !entry.isIntersecting && setLocked(true))
    watched.observe(draw.current)
    return () => watched.disconnect()
  }, [])
  // Why: Delete, Undo and Start again can remove the focused thing, and the keyboard must not fall back to the top of the page
  useLayoutEffect(() => {
    if (held.current && document.activeElement === document.body) draw.current.focus({ preventScroll: true })
  })

  const design = useMemo(() => JSON.stringify(designOf(state.doc)), [state.doc])
  const stale = Boolean(run.outcome && design !== run.outcome.sent)
  // marks belong to the drawing that was judged
  useEffect(() => {
    if (stale) editor.unmark()
  }, [stale])
  const told = useMemo(() => (run.outcome && judged ? reading(task, judged, run.outcome.result) : null), [run.outcome, judged])

  async function check() {
    const doc = editor.getState().doc
    const sent = designOf(doc)
    await judging.run(`lesson:${slug}`, sent)
    const { outcome, phase } = judging.getState()
    // stopped, failed, or an older answer: nothing new to say
    if (phase !== 'done' || outcome.sent !== JSON.stringify(sent)) return
    setJudged(doc)
    const result = reading(task, doc, outcome.result)
    if (result.passed) return onPass()
    editor.show(result.parts)
    // the parts stay marked, and no card opens over them
    editor.select(null)
    // Why framed again, after the views have moved to the marked parts: the reader needs the whole drawing to mend it
    requestAnimationFrame(() => requestAnimationFrame(fitAll))
  }

  // Why a commit: putting a drawing on the board is then one Undo step and is saved like any edit
  const put = (drawing) => {
    const doc = copyOf(laid(drawing))
    editor.select(null)
    if (!sameDrawing(doc, editor.getState().doc)) editor.commit(() => ({ doc }))
    editor.seal()
    fitAll()
    return editor.getState().doc
  }

  const keys = (event) => {
    if (event.defaultPrevented) return
    if (!canvasKey(editor, event, { fit: fitAll, view: (v) => !(v === '3d' && noGl) && pick(v) })) return
    event.preventDefault()
    // a removed part would take the focus with it
    if (event.key === 'Delete' || event.key === 'Backspace') draw.current.focus({ preventScroll: true })
  }
  const unlocked = (act) => () => {
    setLocked(false)
    act()
  }
  const line = hintOf(state)

  return (
    <section className="ltry" aria-labelledby="try-h">
      <h2 id="try-h">Change it yourself</h2>
      <p>
        <Rich text={task.task} />
      </p>
      <div
        className="lboard"
        ref={board}
        onKeyDown={keys}
        onFocus={() => (held.current = true)}
        // Why only for a real destination: a removed element blurs with none, and then the focus is brought back
        onBlur={(event) => event.relatedTarget && !board.current.contains(event.relatedTarget) && (held.current = false)}
      >
        <div className="tools">
          <div className="seg" role="group" aria-label="View">
            {['3d', '2d'].map((value) => (
              <button key={value} type="button" aria-pressed={shown === value} disabled={value === '3d' && noGl} title={value === '3d' && noGl ? '3D is not available in this browser' : undefined} onClick={() => pick(value)}>
                {value.toUpperCase()}
              </button>
            ))}
          </div>
          {task.parts.map((id) => (
            <button
              key={id}
              type="button"
              className="tbtn add"
              onClick={unlocked(() => {
                addAt(editor, id, { around: surface.current?.centre(), callers: WORDS.callers })
                fitAll()
              })}
            >
              <Icon name="plus" />
              Add {catalog.byId.get(id).title}
            </button>
          ))}
          <button type="button" className="tbtn" aria-pressed={Boolean(state.connecting)} onClick={unlocked(() => (state.connecting ? editor.stopConnect() : editor.startConnect(state.selected?.kind === 'part' ? state.selected.id : null)))}>
            <Icon name="link" />
            Connect
          </button>
          <button type="button" className="icon" aria-label="Undo" title="Undo" disabled={!state.canUndo} onClick={editor.undo}>
            <Icon name="undo" />
          </button>
          <button type="button" className="icon" aria-label="Redo" title="Redo" disabled={!state.canRedo} onClick={editor.redo}>
            <Icon name="redo" />
          </button>
          <button type="button" className="tbtn" onClick={fitAll}>
            <Icon name="fit" />
            Fit
          </button>
          <button type="button" className="tbtn" onClick={() => put(task.start)}>
            Start again
          </button>
          {touch && !locked && (
            <button type="button" className="tbtn" onClick={() => setLocked(true)}>
              Done editing
            </button>
          )}
        </div>
        <div className={locked ? 'draw locked' : 'draw'} ref={draw} tabIndex={-1} onKeyDown={(event) => moveKey(editor, event) && event.preventDefault()}>
          {shown === '3d' ? (
            <View3D editor={editor} state={state} words={WORDS} fit={fit} surface={surface} onFail={() => setNoGl(true)} />
          ) : (
            <Flat editor={editor} state={state} words={WORDS} fit={fit} surface={surface} />
          )}
          <p className="hint" role="status" hidden={!line}>
            {line}
          </p>
          <Card editor={editor} state={state} words={WORDS} problem={description(unitRates)} />
          {locked && (
            <button type="button" className="unlock" onClick={() => setLocked(false)}>
              <span>Tap to edit the drawing</span>
            </button>
          )}
        </div>
      </div>
      {saveFailed && (
        <p className="warn" role="status">
          Your browser is not saving this drawing. It is lost when you leave the page.
        </p>
      )}
      <div className="lacts">
        {run.phase === 'running' ? (
          <button type="button" className="btn primary" onClick={judging.stop}>
            Stop
          </button>
        ) : (
          <button type="button" className="btn primary" onClick={check}>
            Check my drawing
          </button>
        )}
        <button type="button" className="btn" aria-expanded={hint} onClick={() => setHint(!hint)}>
          {hint ? 'Hide the hint' : 'Show a hint'}
        </button>
        <button type="button" className="btn" onClick={() => setAnswered(put(task.answer))}>
          Show an answer
        </button>
      </div>
      {hint && (
        <p className="lhint">
          <Rich text={task.hint} />
        </p>
      )}
      {answered === state.doc && <p>This is one answer. Undo brings your drawing back.</p>}
      <div className={`lresult${told && run.phase === 'done' ? (told.passed ? ' ok' : ' no') : ''}`} role="status">
        {run.phase === 'running' && <p>Checking your drawing…</p>}
        {run.phase === 'failed' && <p>{run.failure.message}</p>}
        {run.phase === 'done' && told && (
          <>
            {stale && <p className="stale">This result is for an older drawing. Check again.</p>}
            <p>
              <b>{told.passed ? 'Passed' : 'Not yet'}</b>
            </p>
            {told.passed ? (
              <p>
                <Rich text={task.done} />
              </p>
            ) : (
              told.sentences.map((text) => <p key={text}>{text}</p>)
            )}
          </>
        )}
      </div>
    </section>
  )
}
