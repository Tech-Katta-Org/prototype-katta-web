// SubmitPanel: the Submit tab of the code screen: what Submit does, its progress, its refusals and its verdict. It only draws: the state is
// useLldSubmit.js, the words submit.js and view.js.
import { LldMark, Loading } from '../../ui.jsx'
import { DemandList } from '../Demands.jsx'
import { LldResult } from './LldResult.jsx'
import { SUBMIT_LIMITS_TEXT } from './submit.js'

// "12 Dec, 14:05" for when a Submit was made; empty when the server gave no usable date
const when = (iso) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
}

// Why the mark sits above every state: a later failed Submit does not take "Solved" away, and the reader should see that
export const SubmitPanel = ({ submit, refusal, signedIn, stale, names, canOpen, onOpen, demands = null, titles = null }) => {
  if (!signedIn) return <p className="muted small" data-testid="lld-submit-signin">Sign in to submit. Run works without an account.</p>
  const { phase, submission, result } = submit
  const at = when(submission?.createdAt)
  return (
    <div data-testid="lld-submit">
      {submit.solved && <p className="small" data-testid="lld-solved"><LldMark /> You have solved this problem.</p>}
      {phase === 'idle' && (
        <p className="muted small">
          Submit for LLD runs every test on the server: the visible ones, the hidden ones and the full race test, and your design under load and failures.
          A pass marks the problem Solved. {SUBMIT_LIMITS_TEXT}
        </p>
      )}
      {/* open before the first Submit, so no hidden test is a surprise; folded once there is a result */}
      {demands && (
        <details className="small lld2-demands" open={phase === 'idle' || undefined}>
          <summary>Every design must also...</summary>
          <DemandList demands={demands} />
        </details>
      )}
      {/* Why before any press: the server would refuse this drawing, so the reader is told while they can still fix it */}
      {refusal && phase !== 'error' && <p className="error" data-testid="lld-submit-refusal">{refusal}.</p>}
      <div role="status">
        {phase === 'sending' && <Loading what="Saving and sending your files" />}
        {phase === 'waiting' && (
          <>
            <Loading what={submission.status === 'queued' ? 'Waiting in line for the judge' : 'Judging on the server'} />
            <p className="muted small" data-testid="lld-submit-wait">
              {submission.status === 'queued' ? 'Waiting in line for the judge.' : 'The judge is running your design.'} This can take a minute. You can keep editing: the result is for what you sent.
            </p>
          </>
        )}
      </div>
      {phase === 'error' && <p className="error" role="alert" data-testid="lld-submit-error">{submit.message}</p>}
      {phase === 'done' && result && (
        <>
          {submit.from === 'earlier' && <p className="muted small" data-testid="lld-submit-last">Your last Submit for LLD{at ? `, ${at}` : ''}.{submit.match === 'unknown' ? ' It may not match your files now.' : ''}</p>}
          {stale && <p className="note small" data-testid="lld-submit-stale">You changed your files or drawing after this Submit. The result below is for what you sent.</p>}
          <LldResult result={result} submitted names={names} canOpen={canOpen} onOpen={onOpen} demands={demands} titles={titles} />
        </>
      )}
    </div>
  )
}
