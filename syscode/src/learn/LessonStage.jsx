// Why this file: the drawing beside a lesson's steps: one 3D scene for the whole lesson, told what each step shows
import { useEffect, useRef, useState } from 'react'
import { S3 } from '@renovate/canvas/scene3d.js'
import { catalog } from '../canvas/catalog.js'
import { describer } from '../canvas/describe.js'
import { STEP, attachOrbit, fitHome, zoomBy } from '../scene/orbit.js'
import { LessonFlat } from './LessonFlat.jsx'

// How far apart parts are put for the screen, as [across, down, turned]; turned, a column becomes a row, so a narrow stage reads from top to bottom
const LAYOUT = Object.freeze({ wide: [1, 1.15, false], narrow: [1.55, 0.8, true] })
// below this width in px the columns of a lesson's drawing are too close for their names
const TALL_BELOW = 520

const forView = (doc, [across, down, turned]) => ({
  ...doc,
  nodes: doc.nodes.map((n) => ({ ...n, pos: turned ? [n.pos[2] * across, 0, n.pos[0] * down] : [n.pos[0] * across, 0, n.pos[2] * down] })),
})

// Why words too: the picture says nothing to a screen reader, and a mark must not be colour alone
export function inWords({ nodes, edges }, notes, bad) {
  const names = new Map(nodes.map((n) => [n.id, n.label]))
  const calls = edges.map((e) => `${names.get(e.from)} calls ${names.get(e.to)}.`)
  const about = nodes.filter((n) => notes[n.id] || bad.includes(n.id)).map((n) => `${n.label}: ${[notes[n.id], bad.includes(n.id) && 'marked as a problem'].filter(Boolean).join(', ')}.`)
  return [`In the drawing: ${nodes.map((n) => n.label).join(', ')}.`, ...calls, ...about].join(' ')
}

export function LessonStage({ doc, notes, bad }) {
  const host = useRef(null)
  const scene = useRef(null)
  // Why a ref: the describer is made once with the scene, and must read the notes of the step on screen
  const said = useRef(notes)
  const framed = useRef('')
  const [state, setState] = useState('loading')
  const [shape, setShape] = useState('wide')

  // Why lazy and once: three.js loads with the first lesson; browsers cap live WebGL contexts, so steps reuse this one
  useEffect(() => {
    let gone = false
    let detach = null
    const fail = () => {
      detach?.()
      scene.current?.dispose()
      scene.current = null
      setState('flat')
    }
    import('../scene/view.js')
      .then(({ createScene }) => {
        if (gone) return
        const noted = (drawn) => {
          const full = describer(drawn, { catalog })
          // the note takes the line under the name; sizes are said by the notes themselves
          return (node) => ({ ...full(node), title: node.label, sizes: said.current[node.id] ?? '', serves: '' })
        }
        const view = createScene(host.current, { scale: S3, describer: noted, crowded: 0, air: [96, 72], onLost: fail })
        if (!view) return fail()
        scene.current = view
        detach = attachOrbit(host.current, view)
        setState('live')
      })
      .catch(fail)
    return () => {
      gone = true
      detach?.()
      scene.current?.dispose()
      scene.current = null
    }
  }, [])

  // Why watched: the drawing turns when the column gets narrow
  useEffect(() => {
    const stage = host.current.parentElement
    const sized = new ResizeObserver(() => stage.clientWidth && setShape(stage.clientWidth < TALL_BELOW ? 'narrow' : 'wide'))
    sized.observe(stage)
    return () => sized.disconnect()
  }, [])

  // Why framed again only for another drawing: a step that only adds a note must not undo the reader's turning
  useEffect(() => {
    if (state !== 'live') return
    said.current = notes
    const view = forView(doc, LAYOUT[shape])
    scene.current.setDoc(view)
    scene.current.setStates(Object.fromEntries(bad.map((id) => [id, 'bad'])))
    const key = `${shape} ${view.nodes.map((n) => `${n.id}:${n.pos}`)}`
    if (framed.current !== key) {
      framed.current = key
      fitHome(scene.current)
    }
  }, [state, shape, doc, notes, bad])

  const zoom = (factor) => scene.current && zoomBy(scene.current, factor)
  return (
    <div className="solstage lstage">
      {state === 'flat' && <LessonFlat doc={forView(doc, LAYOUT[shape])} notes={notes} bad={bad} />}
      <div className="solhost" ref={host} hidden={state === 'flat'} tabIndex={state === 'live' ? 0 : -1} role="img" aria-label="Drawing of this step. Arrow keys turn it, plus and minus zoom, 0 fits it." />
      <p className="sr">{inWords(doc, notes, bad)}</p>
      {state === 'live' && (
        <div className="soltools">
          <button type="button" aria-label="Zoom out" onClick={() => zoom(STEP)}>
            −
          </button>
          <button type="button" aria-label="Zoom in" onClick={() => zoom(1 / STEP)}>
            +
          </button>
          <button type="button" onClick={() => scene.current && fitHome(scene.current)}>
            Fit
          </button>
        </div>
      )}
    </div>
  )
}
