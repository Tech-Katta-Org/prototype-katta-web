// HldDescription: the problem page's description slot. It draws the problem's problems2 description; while that loads it says so, and a failed load shows a
// plain error with a Retry. A problem with no judge yet says that instead: the canvas and the written answer still work, and there is nothing to retry.
// Why it takes the load as props: the page loads once and also keeps Run and Submit off until it has loaded, so the Retry here must be the page's own.
import { Loading } from '../../ui.jsx'
import { ProblemDescription } from './ProblemDescription.jsx'

// `spec` is describeProblem's result for this problem (null until it is there), `error` a failed load, `onRetry` loads it again
export const HldDescription = ({ spec, error, onRetry, demands = null }) => {
  if (error?.noJudge) {
    return <p className="muted" data-testid="no-judge">This problem has no judge yet, so there is no Run or Submit. You can still draw a design and write your answer.</p>
  }
  if (error) {
    return (
      <div className="state error-box" role="alert">
        <p className="error">The problem could not be loaded. Run and Submit are off until it is. Check your connection and try again.</p>
        <button type="button" className="btn sm" onClick={onRetry}>Retry</button>
      </div>
    )
  }
  return spec ? <ProblemDescription spec={spec} demands={demands} /> : <Loading what="Opening the description" rows={5} />
}
