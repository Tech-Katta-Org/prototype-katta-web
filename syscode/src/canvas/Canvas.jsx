import { useEffect, useMemo, useRef, useState } from 'react'
import * as backend from '../backend/index.js'
import { readDim, saveDim } from '../layout.js'
import { FullButton, Panel } from '../problem/Panel.jsx'
import { historyKey, partKey } from './actions.js'
import { catalog } from './catalog.js'
import { Flat } from './Flat.jsx'
import { useEditor } from './useEditor.js'
import { View3D } from './View3D.jsx'
import './canvas.css'

const SAVE_WORDS = { saved: 'Saved', saving: 'Saving…', unsaved: 'Not saved' }

// Why keyed by problem from outside: each problem has its own editor, history and saved drawing
export function Canvas({ problem, workspace, full, onFull }) {
  const words = useMemo(() => ({ catalog, callers: problem.description.callers, endpoints: problem.description.endpoints }), [problem])
  const [editor, state] = useEditor({
    workspace,
    catalog,
    callers: words.callers,
    save: (canvas, version) => backend.saveCanvas(problem.slug, canvas, version),
  })
  const [dim, setDim] = useState(readDim)
  // 3D can fail on this visit; the reader's pick stays stored for a machine where it works
  const [noGl, setNoGl] = useState(false)
  const [fit, setFit] = useState(0)
  const body = useRef(null)
  const shown = noGl ? '2d' : dim

  // Why on the window: undo must work wherever the focus is, except in a text box, which has its own
  useEffect(() => {
    const keys = (event) => historyKey(editor, event) && event.preventDefault()
    addEventListener('keydown', keys)
    return () => removeEventListener('keydown', keys)
  }, [editor])

  const pick = (next) => {
    setDim(next)
    saveDim(next)
  }
  const keys = (event) => {
    if (!partKey(editor, event)) return
    event.preventDefault()
    // Why before React redraws: a removed part would take the focus with it
    if (event.key === 'Delete' || event.key === 'Backspace') body.current.focus()
  }

  return (
    <Panel
      kind="canvas"
      label="Design"
      full={full}
      head={
        <>
          <h2>Design</h2>
          <span className="save" role="status">
            {SAVE_WORDS[state.status]}
          </span>
          <div className="grow" />
          <div className="dims" role="group" aria-label="View">
            {['3d', '2d'].map((value) => (
              <button key={value} type="button" className="tbtn" aria-pressed={shown === value} disabled={value === '3d' && noGl} title={value === '3d' && noGl ? '3D is not available in this browser' : undefined} onClick={() => pick(value)}>
                {value.toUpperCase()}
              </button>
            ))}
          </div>
          <button type="button" className="tbtn" onClick={() => setFit(fit + 1)}>
            Fit
          </button>
          <FullButton name="design" full={full} onFull={onFull} />
        </>
      }
    >
      {state.status === 'conflict' && (
        <div className="conflict" role="alert">
          <span>Changed in another tab.</span>
          <button type="button" className="tbtn" onClick={editor.takeTheirs}>
            Load it
          </button>
          <button type="button" className="tbtn" onClick={editor.keepMine}>
            Keep mine
          </button>
        </div>
      )}
      <div className="draw" ref={body} tabIndex={-1} onKeyDown={keys}>
        {shown === '3d' ? (
          <View3D editor={editor} state={state} words={words} fit={fit} onFail={() => setNoGl(true)} />
        ) : (
          <Flat editor={editor} state={state} words={words} fit={fit} />
        )}
      </div>
    </Panel>
  )
}
