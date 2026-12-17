// ViewToggle: the 3D | 2D switch of the canvas toolbar (FRONTEND.md 5.3). The choice is the reader's and is kept in localStorage under the keys tech.katta.cc uses (world/view-pref.js); it is not
// part of the document. When the view is flat for any other reason (no WebGL, a lost context, reduced motion) the switch says why, next to itself, and 3D stays available unless the browser cannot draw it.
import { WHY_TEXT } from '../world/view-pref.js'

export const ViewToggle = ({ world, view }) => {
  if (!world) return null
  const flat = view.status === 'flat'
  // the engine is still arriving: 3D is the pressed side already, and 2D can be chosen at once
  const loading = view.status === 'poster' || view.status === 'loading'
  const no3d = flat && view.why === 'no-webgl'
  return (
    <div className="view-toggle" role="group" aria-label="View">
      <button type="button" className="seg" aria-pressed={!flat} disabled={no3d} title={no3d ? WHY_TEXT['no-webgl'] : '3D view'} onClick={() => flat && world.to3d()}>3D</button>
      <button type="button" className="seg" aria-pressed={flat} title="2D view: flat, from above" onClick={() => !flat && world.to2d()}>2D</button>
      {flat && view.why && view.why !== 'view-2d' && <span className="view-why muted small" role="status">{WHY_TEXT[view.why]}</span>}
      {loading && <span className="sr-only" role="status">Loading 3D</span>}
    </div>
  )
}
