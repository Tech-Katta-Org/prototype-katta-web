import { useEffect, useMemo, useRef, useState } from 'react'
import { account } from '../account.js'
import * as backend from '../backend/index.js'
import { readDim, saveDim } from '../layout.js'
import { FullButton, Panel } from '../problem/Panel.jsx'
import { Icon } from '../shell/icons.jsx'
import { clearDrawing } from './actions.js'
import { Card } from './Card.jsx'
import { catalog } from './catalog.js'
import { describer } from './describe.js'
import { Flat } from './Flat.jsx'
import { KEY_HELP, canvasKey, moveKey } from './keys.js'
import { Palette } from './Palette.jsx'
import { useEditor } from './useEditor.js'
import { View3D } from './View3D.jsx'
import { addZone } from './zones.js'
import './canvas.css'

const SAVE_WORDS = { saved: 'Saved', saving: 'Saving…', unsaved: 'Not saved' }

// Why said: parts in 3D cannot be reached by keyboard, and nothing else says where they can
const TIP = 'Press 2 for the 2D view, where Tab reaches every part.'

// one line under the drawing: why something was refused, or what to do next
// `tip` is for the keyboard in 3D only, so a mouse user never reads it
function hintOf({ doc, connecting, note }, words, tip) {
  if (note) return note
  if (connecting) {
    const from = doc.nodes.find((n) => n.id === connecting.from)
    // Why both ends named: the reader must know whether this click is the start or the end of the arrow
    const next = from ? `From ${describer(doc, words)(from).title}. Now click the part it calls (to). Esc cancels.` : 'Click the part that calls (from). Esc cancels.'
    return tip ? `${next} ${TIP}` : next
  }
  if (tip) return TIP
  return doc.nodes.every((n) => n.component === 'client') && !doc.groups.length ? 'Add a part, then connect it.' : ''
}

// Why keyed by problem from outside: each problem has its own editor, history and saved drawing
// `hidden` while LLD mode has its place: it then keeps the drawing but hears no keys
export function Canvas({ problem, workspace, onEditor, hidden, full, onFull }) {
  const words = useMemo(() => ({ catalog, callers: problem.description.callers, endpoints: problem.description.endpoints }), [problem])
  const [editor, state] = useEditor({
    workspace,
    catalog,
    callers: words.callers,
    maxParts: problem.description.caps?.parts,
    save: (canvas, version) => backend.saveCanvas(problem.slug, canvas, version),
    keep: (canvas, version) => backend.keepUnsaved?.(problem.slug, canvas, version),
    discard: () => backend.dropUnsaved?.(problem.slug),
  })
  // Why handed up: Run and Submit in the top bar judge this drawing
  useEffect(() => {
    onEditor(editor)
    return () => onEditor(null)
  }, [editor])
  const [dim, setDim] = useState(readDim)
  // 3D can fail on this visit; the reader's pick stays stored for a machine where it works
  const [noGl, setNoGl] = useState(false)
  const [fit, setFit] = useState(0)
  const [help, setHelp] = useState(false)
  const helpButton = useRef(null)
  const body = useRef(null)
  // what the showing view can tell: its centre, and the floor point under the screen
  const surface = useRef(null)
  const shown = noGl ? '2d' : dim
  // whether the 3D stage has the keyboard's focus, and whether connect mode was started by a key
  const [onStage, setOnStage] = useState(false)
  const [byKey, setByKey] = useState(false)
  useEffect(() => {
    if (!state.connecting) setByKey(false)
  }, [state.connecting])

  const pick = (next) => {
    setDim(next)
    saveDim(next)
  }
  const fitAll = () => setFit((n) => n + 1)

  // Why fitted: a copied solution is wider than the starting drawing the view was framed on
  useEffect(() => {
    if (state.copies) fitAll()
  }, [state.copies])

  // Why after the render: the settings card is then on screen. A view that already shows everything is left alone
  useEffect(() => {
    if (state.spread && surface.current?.cut?.()) fitAll()
  }, [state.spread])

  // Why on the window: the keys must work wherever the focus is, except in a text box or a dialog
  useEffect(() => {
    // Why: Delete or Ctrl Z pressed in LLD mode must not change a drawing that is out of sight
    if (hidden) return
    const keys = (event) => {
      if (event.defaultPrevented || document.querySelector('dialog[open]')) return
      const view = (v) => {
        if (v === '3d' && noGl) return
        // Why: the 3D stage goes with its focus, and the next Tab must go on into the 2D drawing
        if (v === '2d' && event.target.classList?.contains('stage3')) body.current.focus({ preventScroll: true })
        pick(v)
      }
      if (!canvasKey(editor, event, { fit: fitAll, view })) return
      event.preventDefault()
      if (event.key.toLowerCase() === 'c' && !event.ctrlKey && !event.metaKey) setByKey(true)
      // a removed part would take the focus with it
      if (event.key === 'Delete' || event.key === 'Backspace') body.current.focus()
    }
    addEventListener('keydown', keys)
    return () => removeEventListener('keydown', keys)
  }, [editor, noGl, hidden])

  // Why capture: the panel covers the drawing, so while it is open Escape must reach it before the card, connect mode, the selection and full screen
  useEffect(() => {
    if (!help || hidden) return
    const shut = (event) => {
      if (event.key !== 'Escape') return
      // a dialog, an open user menu or another full screen panel is in front of this one, so Escape is theirs
      const full = document.querySelector('.panel.max')
      if (document.querySelector('dialog[open]') || event.target.closest?.('.user') || (full && !full.contains(helpButton.current))) return
      event.preventDefault()
      event.stopPropagation()
      setHelp(false)
      // keyboard users go on from the button that opened it
      helpButton.current.focus()
    }
    addEventListener('keydown', shut, true)
    return () => removeEventListener('keydown', shut, true)
  }, [help, hidden])

  const hint = hintOf(state, words, shown === '3d' && (onStage || Boolean(state.connecting && byKey)))
  // a refusal or a half-made arrow is more urgent than the line about the copy
  const copied = state.copied && !state.note && !state.connecting
  const drew = !state.note && !state.connecting && state.drew
  const said = copied ? `The ${state.what} is on your canvas.` : drew

  // Why the focus moves: the button leaves with its line, and the keyboard goes on at the drawing
  const undoCopy = () => {
    editor.undo()
    body.current.focus({ preventScroll: true })
  }

  return (
    <Panel
      kind="canvas"
      label="Design"
      hidden={hidden}
      full={full}
      head={
        <>
          <h2>Design</h2>
          <span className="save" role="status">
            {SAVE_WORDS[state.status]}
          </span>
          <div className="grow" />
          <FullButton name="design" full={full} onFull={onFull} />
        </>
      }
    >
      <div className="tools">
        <div className="seg" role="group" aria-label="View">
          {['3d', '2d'].map((value) => (
            <button key={value} type="button" aria-pressed={shown === value} disabled={value === '3d' && noGl} title={value === '3d' && noGl ? '3D is not available in this browser' : undefined} onClick={() => pick(value)}>
              {value.toUpperCase()}
            </button>
          ))}
        </div>
        <button type="button" className="tbtn" aria-pressed={Boolean(state.connecting)} onClick={(event) => {
          if (state.connecting) return editor.stopConnect()
          // a press by Enter or Space counts no clicks
          setByKey(event.detail === 0)
          // Why no source: a part left selected after adding or editing it drew arrows nobody asked for. The C key still starts from the selection
          editor.startConnect()
        }}>
          <Icon name="link" />
          Connect
        </button>
        <button type="button" className="tbtn" onClick={() => addZone(editor, surface.current?.centre())}>
          <Icon name="zone" />
          Add zone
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
        <div className="grow" />
        <button type="button" className="tbtn" onClick={() => clearDrawing(editor, words.callers)}>
          Clear drawing
        </button>
        <button ref={helpButton} type="button" className="icon" aria-label="Keyboard keys" aria-expanded={help} onClick={() => setHelp(!help)}>
          ?
        </button>
        {help && (
          <dl className="keys card">
            {KEY_HELP.map(([key, what]) => (
              <div key={key}>
                <dt>
                  <kbd>{key}</kbd>
                </dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {state.status === 'conflict' && (
        <div className="conflict" role="alert">
          <span>{account?.user ? 'Changed in another tab or on another device.' : 'Changed in another tab.'}</span>
          <button type="button" className="tbtn" onClick={editor.takeTheirs}>
            Load it
          </button>
          <button type="button" className="tbtn" onClick={editor.keepMine}>
            Keep mine
          </button>
        </div>
      )}
      <div className="board">
        <Palette editor={editor} callers={words.callers} surface={surface} onAdded={fitAll} />
        <div className="draw" ref={body} tabIndex={-1} onKeyDown={(event) => moveKey(editor, event) && event.preventDefault()}>
          {shown === '3d' ? (
            <View3D editor={editor} state={state} words={words} fit={fit} surface={surface} onKeyboard={setOnStage} onFail={() => setNoGl(true)} />
          ) : (
            <Flat editor={editor} state={state} words={words} fit={fit} surface={surface} />
          )}
          <p className={said ? 'hint acts' : 'hint'} role="status" hidden={!hint && !said}>
            {said ? (
              <>
                {said}
                <button type="button" className="tbtn" onClick={undoCopy}>
                  Undo
                </button>
              </>
            ) : (
              hint
            )}
          </p>
          <Card editor={editor} state={state} words={words} problem={problem.description} />
        </div>
      </div>
    </Panel>
  )
}
