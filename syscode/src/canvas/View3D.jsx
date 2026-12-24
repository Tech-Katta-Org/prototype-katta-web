import { useEffect, useRef } from 'react'
import { S3 } from '@renovate/canvas/scene3d.js'
import { describer } from './describe.js'
import { attachGestures } from './gestures.js'

// Why imperative: three.js owns its canvas; React only tells it what changed
export function View3D({ editor, state, words, fit, onFail }) {
  const host = useRef(null)
  const scene = useRef(null)

  // Why lazy: three.js loads with the first 3D view; no WebGL or no file means the 2D view
  useEffect(() => {
    let gone = false
    let detach = null
    let unsubscribe = null
    import('../scene/view.js')
      .then(({ createScene }) => {
        if (gone) return
        const view = createScene(host.current, { scale: S3, describer: (doc) => describer(doc, words), onLost: onFail })
        if (!view) return onFail()
        scene.current = view
        detach = attachGestures(host.current, view, editor, S3)
        // the store is followed directly, so a drag does not wait for React
        let drawn = null
        let selected = null
        const follow = () => {
          const next = editor.getState()
          if (next.doc !== drawn) view.setDoc((drawn = next.doc))
          if (next.selected !== selected) view.setSelected((selected = next.selected))
        }
        unsubscribe = editor.subscribe(follow)
        follow()
      })
      .catch(onFail)
    return () => {
      gone = true
      unsubscribe?.()
      detach?.()
      scene.current?.dispose()
      scene.current = null
    }
  }, [editor])

  // the Fit button counts presses
  useEffect(() => {
    if (fit) scene.current?.frame()
  }, [fit])

  return <div ref={host} className="stage3" tabIndex={-1} role="application" aria-label={`3D drawing with ${state.doc.nodes.length} parts. The 2D view works with the keyboard.`} />
}
