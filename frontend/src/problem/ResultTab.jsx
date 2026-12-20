// ResultTab: what the left panel's Result tab shows after Submit (FRONTEND.md 7.3): the save, then "Queued" and "Running", then the verdict, the visible tests, the one line
// about the hidden tests, the scale bands and the hints, and a short celebration the first time the problem is Accepted. The stored result is drawn by the same TestResult as
// a Run, in its `submitted` form, so a verdict looks the same wherever it is read.
import { Loading } from '../ui.jsx'
import { TestResult } from './TestResult.jsx'
import { waitingText } from './submit.js'

// Why a status line with the words and not only a spinner: "Queued" and "Running" are what the reader waits on, and a screen reader announces them (role=status)
const Waiting = ({ phase, status }) => (
  <div className="result-wait" role="status" data-testid="submit-wait">
    <Loading what={phase === 'saving' ? 'Saving your work' : waitingText(status)} />
    {phase === 'waiting' && <p className="muted small">Your saved design is being judged on the server. This page checks once a second.</p>}
  </div>
)

// The first Accepted: a green card with the words (never colour alone). The motion is CSS and stops under reduced motion (problem.css).
const Celebration = () => (
  <div className="celebrate" role="status" data-testid="celebration">
    <strong>Accepted. You solved this problem.</strong>
    <span className="muted small"> The problem now shows Accepted in the lists, the dashboard and the sidebar.</span>
  </div>
)

// An Accepted of a design copied from the solution: said plainly, with what it means for the marks, and never as the celebration
const Assisted = () => (
  <div className="note assisted" role="status" data-testid="assisted-note">
    <strong>Accepted. Solved with solution.</strong>
    <span className="muted small"> It does not count toward your streak or as a clean solve. Start over and solve it yourself to earn that.</span>
  </div>
)

// What the first Submit for HLD does beyond Run. Why said before it: a design that passed Run failed the first Submit for loads and failures it had never been
// shown (first-user test, pain 6), and the reader thought the judge had changed its mind.
export const SUBMIT_EXTRA = 'Submit also tries 3x the peak and one part, or one zone, going down.'

// `roles` and `codeParts` as for TestResult (K2, K3), so a stored verdict reads with the same names and the same list as a Run.
// `firstHld`: the page has a design judge and this reader has not submitted here yet, so the line about what Submit adds is shown.
export const ResultTab = ({ state, signedIn, doc, files, onSelect, onOpenFile, catalog = null, roles = null, codeParts = true, firstHld = false }) => {
  if (!signedIn) return <p className="muted">Sign in to submit. Run works without an account.</p>
  if (state.phase === 'idle') {
    return (
      <>
        <p className="muted">Submit your design to see the judge's verdict here.</p>
        {firstHld && <p className="muted small" data-testid="submit-extra">{SUBMIT_EXTRA}</p>}
      </>
    )
  }
  if (state.phase === 'saving' || state.phase === 'waiting') return <Waiting phase={state.phase} status={state.status} />
  if (state.phase === 'error') return <p className="error" role="alert" data-testid="submit-error">{state.message}</p>
  return (
    <>
      {state.submission.solvedWithSolution ? <Assisted /> : state.first && <Celebration />}
      <TestResult run={{ phase: 'done', result: state.submission }} doc={doc} files={files} onSelect={onSelect} onOpenFile={onOpenFile} submitted catalog={catalog} roles={roles} codeParts={codeParts} />
    </>
  )
}
