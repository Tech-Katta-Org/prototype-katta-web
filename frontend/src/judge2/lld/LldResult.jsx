// LldResult: what a Run or a Submit found: verdict, stages, the errors of build and wiring, the endpoints not written yet, every visible test with its
// requests, and on a Submit the hidden tests by title only (21 section 7.4). It only draws: the words come from view.js.
import { useMemo } from 'react'
import { bodyText, countText, errorLine, messageOf, plainWords, sortedTests, stageStates, STAGES, stepsOf, toneOf, verdictTitle } from './view.js'

const STAGE_MARK = { pass: '✓', fail: '✗', none: '·' }
const STAGE_WORD = { pass: 'passed', fail: 'failed', none: 'not run' }
const TEST_MARK = { pass: '✓', fail: '✗', skip: '·' }

// A file and line the reader can press to open. Why plain text for other files: only the reader's own files can be opened
export const Where = ({ file, line, can, onOpen }) =>
  can ? <button type="button" className="loc" onClick={() => onOpen(file, line)}>{file}{line ? ` line ${line}` : ''}</button> : <span className="loc-off">{file}{line ? ` line ${line}` : ''}</span>

const Answer = ({ word, value }) => (
  <p className="lld2-answer">
    <span className="muted">{word}</span> <code>{value.status}</code> <code>{bodyText(value.body)}</code>
  </p>
)

// One request of a test: what was sent, what came back, where it went and what the code printed
const Step = ({ step, failed, say }) => (
  <li className={failed ? 'failed' : undefined}>
    <p>
      <code>{say(step.sent)}</code>
      {step.status !== null && <> gave <code>{step.status}</code> <code>{bodyText(step.body)}</code></>}
    </p>
    {step.path && <p className="small muted">Path: {say(step.path)}</p>}
    {step.logs.length > 0 && <pre className="lld2-logs" aria-label="Printed by your code">{step.logs.join('\n')}</pre>}
  </li>
)

const Test = ({ test, open, canOpen, onOpen, say }) => {
  // Why built here: only a test on screen needs its steps
  const steps = useMemo(() => stepsOf(test), [test])
  const d = test.details
  return (
    <li className={`t-${test.status === 'fail' ? 'failed' : test.status}`}>
      <details open={open || undefined}>
        <summary>
          <span aria-hidden="true">{TEST_MARK[test.status]}</span>
          <span className="sr-only">{test.status === 'pass' ? 'Passed:' : test.status === 'fail' ? 'Failed:' : 'Not run:'}</span> {say(test.status === 'pass' ? test.title : test.summary)}
        </summary>
        <div className="lld2-test">
          {test.status === 'fail' && test.verdict && <p className="small"><strong>{test.verdict}</strong></p>}
          {d && (
            <>
              <p>{d.step !== undefined && d.request ? `Step ${d.step + 1}: ` : ''}{say(d.reason)}</p>
              {d.source && <p className="small muted">From the {say(d.source)}.</p>}
              {d.request && <p className="lld2-answer"><span className="muted">Request</span> <code>{d.request.method} {d.request.path}</code> <code>{bodyText(d.request.body)}</code></p>}
              {d.expected && <Answer word="Expected" value={d.expected} />}
              {d.actual && <Answer word="Actual" value={d.actual} />}
              {d.path && <p className="small muted">Path: {say(d.path.join(' → '))}</p>}
              {d.error && (
                <p className="lld2-error">
                  {d.error.file && <><Where file={d.error.file} line={d.error.line} can={canOpen(d.error.file)} onOpen={onOpen} />: </>}
                  <code>{d.error.kind}: {d.error.message}</code>
                </p>
              )}
            </>
          )}
          {steps.length > 0 && (
            <>
              <h5>{steps.length === 1 ? 'The request' : 'The requests'}</h5>
              <ol className="lld2-steps">
                {steps.map((s, i) => <Step key={i} step={s} failed={test.status === 'fail' && d?.step === i} say={say} />)}
              </ol>
            </>
          )}
          {!d && steps.length === 0 && <p className="small muted">{test.status === 'pass' ? 'This test runs a load or a failure, so it has no single request to show.' : say(test.summary)}</p>}
        </div>
      </details>
    </li>
  )
}

// `names` maps the judge's caller ids to the problem's names; `canOpen(file)` says whether a judge file name is one of the reader's files (or main.py);
// `submitted` for a Submit's result. Why no stages there: a hidden test says nothing about its stage, so a stage row could show a tick where one failed
export const LldResult = ({ result, names, canOpen, onOpen, submitted = false }) => {
  const say = (text) => plainWords(text, names)
  const stages = stageStates(result)
  const count = countText(result)
  const tests = useMemo(() => sortedTests(result.results.filter((t) => t.visibility !== 'hidden')), [result])
  const hidden = useMemo(() => sortedTests(result.results.filter((t) => t.visibility === 'hidden')), [result])
  const notWritten = result.notWritten || []
  return (
    <div className="result lld2-result" data-testid={submitted ? 'lld-submit-result' : 'lld-result'}>
      <header className={`verdict tone-${toneOf(result)}`}>
        <h3 data-testid={submitted ? 'lld-submit-verdict' : 'lld-verdict'}>{verdictTitle(result, submitted)}</h3>
        {count && <span className="count">{count}</span>}
      </header>
      <p className="msg">{messageOf(result, submitted)}</p>
      {!submitted && <ol className="stages" aria-label="Stages">
        {STAGES.map(([id, title]) => (
          <li key={id} className={`st-${stages.get(id)}`}>
            {title} <span aria-hidden="true">{STAGE_MARK[stages.get(id)]}</span>
            <span className="sr-only"> {STAGE_WORD[stages.get(id)]}</span>
          </li>
        ))}
      </ol>}

      {notWritten.length > 0 && <p data-testid="lld-not-written">Not written: {notWritten.join(', ')}. The tests that send to {notWritten.length === 1 ? 'it' : 'them'} were not run.</p>}

      {result.errors.length > 0 && (
        <section>
          <h4>To fix</h4>
          <ul className="errlist" data-testid="lld-run-errors">
            {result.errors.map((e, i) => (
              <li key={i}>
                {e.file && <><Where file={e.file} line={e.line} can={canOpen(e.file)} onOpen={onOpen} />: </>}
                <span className="msg">{say(errorLine({ ...e, file: null, kind: null }))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tests.length > 0 && (
        <section>
          <h4>Visible tests</h4>
          <ul className="tests">
            {/* the first failed test starts open, so its request and answer are in view without a press */}
            {tests.map((t, i) => <Test key={`${t.id}-${i}`} test={t} open={i === 0 && t.status === 'fail'} canOpen={canOpen} onOpen={onOpen} say={say} />)}
          </ul>
        </section>
      )}
      {hidden.length > 0 && (
        <section>
          <h4>Hidden tests</h4>
          <ul className="tests" data-testid="lld-hidden">
            {hidden.map((t, i) => (
              <li key={`${t.id}-${i}`} className={`t-${t.status === 'fail' ? 'failed' : t.status}`}>
                <span aria-hidden="true">{TEST_MARK[t.status]}</span>
                <span className="sr-only">{t.status === 'pass' ? 'Passed:' : t.status === 'fail' ? 'Failed:' : 'Not run:'}</span> {t.title}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!submitted && <p className="small muted">Hidden tests and the full race test run on Submit.</p>}
    </div>
  )
}
