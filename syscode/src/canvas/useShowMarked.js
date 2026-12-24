import { useEffect, useRef } from 'react'
import { pxPerUnit } from '@renovate/canvas/geometry.js'
import { coveredBy } from './covered.js'

// Why only on a new press: "Show on canvas" moves the 2D view to the marked parts once, then the reader is free again
export function useShowMarked({ svg, size, state, moved, setView }) {
  const last = useRef(state.shown)
  useEffect(() => {
    if (!size || last.current === state.shown) return
    last.current = state.shown
    const marked = state.doc.nodes.filter((n) => state.marks[n.id])
    if (!marked.length) return
    const middle = (axis) => marked.reduce((sum, n) => sum + n.pos[axis], 0) / marked.length
    const right = coveredBy(svg.current)
    moved.current = true
    setView((view) => view && { ...view, target: [middle(0) + right / 2 / pxPerUnit(view.dist), view.target[1], middle(2)] })
  }, [size, state.shown])
}
