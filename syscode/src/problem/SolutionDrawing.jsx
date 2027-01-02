// Why this file: the solution's drawing in the page's look, the site's own 3D scene, read only
import { useEffect, useRef, useState } from 'react'
import { S3 } from '@renovate/canvas/scene3d.js'
import { catalog } from '../canvas/catalog.js'
import { describer } from '../canvas/describe.js'
import { STEP, attachOrbit, fitHome, zoomBy } from '../scene/orbit.js'
import { SolutionFlat } from './SolutionFlat.jsx'

// Why names only: the sizes have their own table below, and short pills cover each other far less
const namesOnly = (callers) => (doc) => {
  const full = describer(doc, { catalog, callers })
  return (node) => ({ ...full(node), sizes: '', serves: '' })
}

// below this width in px the columns of a drawing are too close for their names, so it is turned to read from top to bottom
const TALL_BELOW = 640
// and below this one the names stack, so the rows are spread further down
const NARROW_BELOW = 320

// How far apart parts are put for the screen, as [across, down, turned]; turned, a column becomes a row
const LAYOUT = Object.freeze({
  wide: [1.1, 1.6, false],
  tall: [2.4, 0.85, true],
  narrow: [2.4, 1.25, true],
  // the line drawing has no pills, only boxes, so it needs far less room
  lines: [1.25, 0.6, true],
})
const shapeOf = (width) => (width < NARROW_BELOW ? 'narrow' : width < TALL_BELOW ? 'tall' : 'wide')

// Why apart from the shipped document: for the screen only, parts are moved and a box says "Zone a" (the judge reads "a")
const forView = (doc, [across, down, turned]) => {
  const place = ([x, y, z]) => (turned ? [z * across, y, x * down] : [x * across, y, z * down])
  const size = ([w, d]) => (turned ? [d * across, w * down] : [w * across, d * down])
  return {
    ...doc,
    nodes: doc.nodes.map((n) => ({ ...n, pos: place(n.pos) })),
    groups: doc.groups.map((g) => ({ ...g, pos: place(g.pos), size: size(g.size), label: !g.kind || g.kind === 'zone' ? `Zone ${g.label}` : g.label })),
  }
}

// Why words too: the 3D picture says nothing to a screen reader
const calls = (doc, callers) => {
  const say = describer(doc, { catalog, callers })
  const names = new Map(doc.nodes.map((n) => [n.id, say(n).title]))
  const { edges } = doc
  return edges.map((e) => `${names.get(e.from)} calls ${names.get(e.to)}`).join(', ')
}

// Why mounted only while its tab shows: browsers cap live WebGL contexts, and unmounting gives this one back
function Stage({ doc, callers, name }) {
  const host = useRef(null)
  const scene = useRef(null)
  const [state, setState] = useState('loading')
  const [shape, setShape] = useState('wide')

  // Why lazy: three.js loads with the first 3D view; no WebGL, no file or a lost context leaves the line drawing
  useEffect(() => {
    let gone = false
    let detach = null
    // so that the new view, once it is there, is drawn and framed like the first
    setState('loading')
    const fail = () => {
      detach?.()
      scene.current?.dispose()
      scene.current = null
      setState('flat')
    }
    import('../scene/view.js')
      .then(({ createScene }) => {
        if (gone) return
        const view = createScene(host.current, { scale: S3, describer: namesOnly(callers), flow: false, crowded: 0, air: [96, 72], onLost: fail })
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
  }, [doc])

  // Why watched: the panel can be dragged or made full, and the drawing turns with it
  useEffect(() => {
    // the stage, not the 3D host, which is hidden when the line drawing stands in
    const stage = host.current.parentElement
    const sized = new ResizeObserver(() => stage.clientWidth && setShape(shapeOf(stage.clientWidth)))
    sized.observe(stage)
    return () => sized.disconnect()
  }, [])
  // drawn and framed when the view is ready, and again only when it turns
  useEffect(() => {
    // Why the scene too: with a new drawing the old one is gone before the next is there, and the whole page went down with it
    if (state !== 'live' || !scene.current) return
    scene.current.setDoc(forView(doc, LAYOUT[shape]))
    fitHome(scene.current)
  }, [state, shape, doc])

  const zoom = (factor) => scene.current && zoomBy(scene.current, factor)
  return (
    <>
      {state === 'flat' && <SolutionFlat doc={forView(doc, LAYOUT[shape === 'wide' ? 'wide' : 'lines'])} callers={callers} />}
      <div className="solhost" ref={host} hidden={state === 'flat'} tabIndex={state === 'live' ? 0 : -1} role="img" aria-label={`${name}. Arrow keys turn it, plus and minus zoom, 0 fits it. ${calls(doc, callers)}.`} />
      {/* why data-over: the names are placed clear of these buttons */}
      {state === 'live' && (
        <div className="soltools" data-over="">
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
    </>
  )
}

// Why the box stays when the drawing goes: the text below must not jump when the reader comes back to the tab
export function SolutionDrawing({ doc, callers, active, name = 'Drawing of the solution' }) {
  return <div className="solstage">{active && <Stage doc={doc} callers={callers} name={name} />}</div>
}
