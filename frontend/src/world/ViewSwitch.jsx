// ViewSwitch: the "Try it in 2D / 3D" button of a scene, and the reason when a scene is flat (FRONTEND.md 5.3: "the switch then says why").
// It writes the same keys as the problem canvas (view-pref.js), so one choice covers the whole site.
import { WHY_TEXT } from './view-pref.js'

export const ViewSwitch = ({ world, view, className = '' }) => {
  if (!world) return null
  const flat = view.status === 'flat'
  // while the engine is still arriving there is nothing to switch yet
  if (!flat && view.status !== 'on') return null
  return (
    <div className={`view-switch ${className}`}>
      {flat && view.why && <span className="view-why small">{WHY_TEXT[view.why]}</span>}
      {/* a browser that cannot draw 3D gets no 3D button: pressing it would only fail again */}
      {!(flat && view.why === 'no-webgl') && (
        <button type="button" className="btn sm view-btn" onClick={flat ? world.to3d : world.to2d} aria-label={flat ? 'Try it in 3D: draw this scene live' : 'Try it in 2D: show the flat view and stop the 3D'}>
          {flat ? 'Try it in 3D' : 'Try it in 2D'}
        </button>
      )}
    </div>
  )
}
