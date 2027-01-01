import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { account } from '../account.js'
import { readDim, saveDim } from '../layout.js'
import { FullButton, Panel } from '../problem/Panel.jsx'
import { useWork } from '../problem/work.js'
import { CostLine } from '../cost/CostLine.jsx'
import { Icon } from '../shell/icons.jsx'
import { clearDrawing } from './actions.js'
import { Card } from './Card.jsx'
import { catalog } from './catalog.js'
import { describer } from './describe.js'
import { Flat } from './Flat.jsx'
import { KEY_HELP, canvasKey, moveKey } from './keys.js'
import { Palette } from './Palette.jsx'
import { tidied } from './tidy.js'
import { useEditor } from './useEditor.js'
import { EngineContext } from '../engine/context.js'
import { View3D } from './View3D.jsx'
import { InsideContext } from '../inside/context.js'
import { InsideBar } from '../inside/InsideBar.jsx'
import { addZone } from './zones.js'
import './canvas.css'

// Why "Saving" for a pending edit, as the code screen says: "Not saved" is kept for a save that failed, or a copy that must be chosen
const saveWords = ({ status, failed }) => (status === 'conflict' || (status === 'unsaved' && failed) ? 'Not saved' : status === 'saved' ? 'Saved' : 'Saving…')

// Why said: parts in 3D cannot be reached by keyboard, and nothing else says where they can
const TIP = 'Press 2 for the 2D view, where Tab reaches every part.'

// one line under the drawing: why something was refused, or what to do next
// `tip` is for the keyboard in 3D only, so a mouse user never reads it
function hintOf({ doc, connecting, note }, words, tip) {
  if (note) return note
  if (connecting) {
    const from = doc.nodes.find((n) => n.id === connecting.from)
    // Why both ends named: the reader must know whether this click is the start or the end of the arrow
    const end = connecting.keep ? 'Esc ends Connect.' : 'Esc cancels.'
    const next = from ? `From ${describer(doc, words)(from).title}. Now click the part it calls (to). ${end}` : `Click the part that calls (from). ${end}`
    return tip ? `${next} ${TIP}` : next
  }
  if (tip) return TIP
  return doc.nodes.every((n) => n.component === 'client') && !doc.groups.length ? 'Add a part, then connect it: press Connect, or drag the dot at its side to another part.' : ''
}

// Why keyed by problem from outside: each problem has its own editor, history and saved drawing
// `hidden` while LLD mode has its place: it then keeps the drawing but hears no keys
export function Canvas({ problem, workspace, onEditor, hidden, full, onFull, locks }) {
  const { backend } = useWork()
  // set on the page of the new judge: its parts have a name in code and settings of their own
  const engine = useContext(EngineContext)
  // how full each part was in the shown test; null where no run tells it
  const inside = useContext(InsideContext)
  // Why no endpoints there: which part answers what stands in its code, not on the drawing
  const words = useMemo(() => ({ catalog, callers: problem.description.callers, endpoints: engine ? [] : problem.description.endpoints, plain: Boolean(engine) }), [problem, Boolean(engine)])
  const [editor, state] = useEditor({
    workspace: engine ? { ...workspace, doc: engine.prepare(workspace.doc) } : workspace,
    nameOf: engine?.nameOf,
    added: engine?.added,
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
  const tidy = () => {
    editor.commit(tidied)
    editor.seal()
    fitAll()
  }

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

  // Why closed by a press anywhere else and by a new part: the list covers the drawing, and only its own button closed it
  useEffect(() => {
    if (!help) return
    const away = (event) => !event.target.closest?.('.keys, [aria-label="Keyboard keys"]') && setHelp(false)
    addEventListener('pointerdown', away, true)
    return () => removeEventListener('pointerdown', away, true)
  }, [help])
  const parts = state.doc.nodes.length
  useEffect(() => setHelp(false), [parts])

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
            {saveWords(state)}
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
          // a press by Enter or Space counts no clicks
          setByKey(event.detail === 0)
          // Why no source: a part left selected after adding or editing it drew arrows nobody asked for. The C key still starts from the selection
          editor.toggleConnect()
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
        <button type="button" className="tbtn" disabled={state.doc.groups.length > 0} title={state.doc.groups.length ? 'A zone holds its parts by place, so a drawing with zones stays as it is' : 'Puts the parts in columns, in the order they call each other'} onClick={tidy}>
          <Icon name="tidy" />
          Tidy up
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
      <InsideBar inside={inside} />
      {!engine && <CostLine slug={problem.slug} doc={state.doc} words={words} hidden={hidden} />}
      <div className="board">
        <Palette editor={editor} callers={words.callers} surface={surface} onAdded={fitAll} />
        <div className="draw" ref={body} tabIndex={-1} onKeyDown={(event) => moveKey(editor, event) && event.preventDefault()}>
          {shown === '3d' ? (
            <View3D load={inside?.load} editor={editor} state={state} words={words} fit={fit} surface={surface} onKeyboard={setOnStage} onFail={() => setNoGl(true)} />
          ) : (
            <Flat load={inside?.load} editor={editor} state={state} words={words} fit={fit} surface={surface} />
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
          <Card editor={editor} state={state} words={words} problem={problem.description} locks={locks} />
        </div>
      </div>
    </Panel>
  )
}
