// LLD mode's right column: the gate, then the code panel in the canvas's place and the results panel below it. A chunk of its own, fetched when LLD is first opened
import { lazy, Suspense, useEffect, useState } from 'react'
import { toDesign } from '@renovate/judge2/hld/design.js'
import * as backend from '../backend/index.js'
import { catalog } from '../canvas/catalog.js'
import { useLoad } from '../useLoad.js'
import { Panel } from '../problem/Panel.jsx'
import { LoadError } from '../Waiting.jsx'
import { CodeFrame } from './CodeFrame.jsx'
import { loadLld } from './data.js'
import { checkGate } from './gate.js'
import './code.css'

// Why lazy inside the lazy screen: a closed gate needs no code, no editor and no Python rules
const Workbench = lazy(() => import('./Workbench.jsx'))

// Why asked on every entry: the drawing, or the reader, may have changed since the last one
function useGate(slug, problem, editor, visible) {
  const [gate, setGate] = useState(null)
  useEffect(() => {
    if (!visible || !editor || !problem) return
    let gone = false
    setGate(null)
    const drawing = toDesign(editor.getState().doc, catalog, { endpoints: problem.description.endpoints })
    checkGate(backend.askLldGate, slug, drawing).then(async (answer) => {
      // Why asked here: a reader who is turned away must know that what they wrote is still there
      const kept = answer.open ? false : await backend.getFiles(slug).then(({ doc }) => Object.keys(doc?.files ?? {}).length > 0, () => false)
      if (!gone) setGate({ ...answer, kept })
    })
    return () => {
      gone = true
    }
  }, [slug, editor, visible, problem])
  return gate
}

// `visible` is whether LLD is the mode on screen; `split` the splitter between the two panels; `onHld` goes back to the drawing
export default function CodeScreen({ slug, problem, editor, visible, frame, split, onHld, onControls }) {
  const gate = useGate(slug, problem, editor, visible)
  // once open, the code stays loaded for the rest of the visit
  const [opened, setOpened] = useState(false)
  useEffect(() => {
    if (gate?.open) setOpened(true)
  }, [gate])
  const load = useLoad(() => (opened ? Promise.all([loadLld(slug), backend.getFiles(slug)]) : new Promise(() => {})), `${slug}:${opened}`)
  const shown = visible && Boolean(gate?.open)

  const message = !gate ? (
    <div className="soon">
      <p role="status">Checking your design.</p>
    </div>
  ) : !gate.open ? (
    <div className="soon gate">
      <p role="status">{gate.message}</p>
      {/* why the files are not there yet: the gate is about the drawing, and the reader came for the code */}
      <p>Your code files are made from a drawing that passed Submit HLD.</p>
      <button type="button" className="btn primary" onClick={onHld}>
        Go to HLD
      </button>
      {gate.kept && <p className="quiet">Your code is kept.</p>}
    </div>
  ) : null

  const panel = { hidden: !visible, ...frame('code') }
  const results = { hidden: !visible, ...frame('results') }
  // Why no results panel while the gate is closed or not answered: there is nothing to run, so it would promise what it cannot do
  const waiting = (words) => (
    <>
      <CodeFrame {...panel}>{words}</CodeFrame>
      {gate?.open && (
        <>
          {visible && split}
          <Panel kind="results" label="LLD results" head={<h2>Result</h2>} {...results}>
            <div className="scroll" />
          </Panel>
        </>
      )}
    </>
  )
  const loading =
    message ??
    (load.status === 'error' ? (
      <div className="soon">
        <LoadError error={load.error} code={load.code} retry={load.retry} />
      </div>
    ) : (
      <div className="soon">
        <p role="status">Loading your code.</p>
      </div>
    ))
  if (!opened || load.status !== 'ready' || !editor) return waiting(loading)

  const [data, workspace] = load.data
  return (
    <Suspense fallback={waiting(loading)}>
      <Workbench slug={slug} problem={problem} editor={editor} data={data} workspace={workspace} visible={visible} shown={shown} message={message} split={visible && split} panel={panel} results={results} onControls={onControls} />
    </Suspense>
  )
}
