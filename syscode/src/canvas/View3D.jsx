import { useEffect, useRef } from 'react'
import { S3 } from '@renovate/canvas/scene3d.js'
import { describer } from './describe.js'
import { attachGestures } from './gestures.js'
import { bandsOf, coveredBy } from './covered.js'

// Why imperative: three.js owns its canvas; React only tells it what changed
export function View3D({ editor, state, words, fit, surface, onKeyboard = () => {}, onFail, load }) {
  const host = useRef(null)
  const scene = useRef(null)
  // Why a ref too: the scene arrives later than the first render
  const loaded = useRef(load)
  loaded.current = load

  // Why lazy: three.js loads with the first 3D view; no WebGL or no file means the 2D view
  useEffect(() => {
    let gone = false
    let detach = null
    let unsubscribe = null
    import('../scene/view.js')
      .then(({ createScene }) => {
        if (gone) return
        // Why swapped here: the scene writes `title` on its labels, and on the drawing a service goes by its short name
        const labelled = (doc) => {
          const describe = describer(doc, words)
          return (node) => {
            const look = describe(node)
            return { ...look, title: look.short }
          }
        }
        const view = createScene(host.current, { scale: S3, describer: labelled, onLost: onFail, nearest: 24 })
        if (!view) return onFail()
        scene.current = view
        detach = attachGestures(host.current, view, editor, S3)
        // what the toolbar and palette ask of whichever view is showing, in drawing units
        surface.current = {
          centre: () => view.getCamera().t.map((n) => n / S3),
          cut: () => view.cut(coveredBy(host.current)),
          at(x, y) {
            const r = host.current.getBoundingClientRect()
            return x < r.left || x > r.right || y < r.top || y > r.bottom ? null : view.groundAt(x, y)
          },
        }
        // the store is followed directly, so a drag does not wait for React
        let drawn = null
        let selected = null
        let connecting = null
        let marks = null
        // a view made after "Show on canvas" must not move for an old press
        let shown = editor.getState().shown
        const follow = () => {
          const next = editor.getState()
          if (next.doc !== drawn) view.setDoc((drawn = next.doc))
          if (next.selected !== selected) view.setSelected((selected = next.selected))
          if (next.marks !== marks) view.setStates((marks = next.marks))
          if (next.shown !== shown) {
            shown = next.shown
            // a frame later the settings card is on screen, so the parts are centred in what it leaves free
            requestAnimationFrame(() => !gone && view.showParts(Object.keys(marks), coveredBy(host.current)))
          }
          if (next.connecting !== connecting) {
            connecting = next.connecting
            view.setConnecting(Boolean(connecting))
            view.preview()
          }
        }
        unsubscribe = editor.subscribe(follow)
        follow()
        view.setLoad(loaded.current)
      })
      .catch(onFail)
    return () => {
      gone = true
      unsubscribe?.()
      detach?.()
      surface.current = null
      scene.current?.dispose()
      scene.current = null
    }
  }, [editor])

  useEffect(() => {
    scene.current?.setLoad(load)
  }, [load])

  // the Fit button counts presses
  useEffect(() => {
    if (fit) scene.current?.frame(() => [coveredBy(host.current), bandsOf(host.current.clientHeight)])
  }, [fit])

  // the tip in the line under the drawing goes with the stage
  useEffect(() => () => onKeyboard(false), [])

  // Why focus-visible and the press: a click focuses the stage too, and a mouse user needs no word about Tab
  return <div ref={host} className="stage3" tabIndex={0} role="application" aria-label={`3D drawing with ${state.doc.nodes.length} parts. Press 2 for the 2D view, where Tab reaches every part.`} onFocus={(e) => onKeyboard(e.currentTarget.matches(':focus-visible'))} onBlur={() => onKeyboard(false)} onPointerDown={() => onKeyboard(false)} />
}
