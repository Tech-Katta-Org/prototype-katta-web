// LldResult: what a Run or a Submit found: verdict, stages, the errors of build and wiring, the endpoints not written yet, every visible test with its
// requests, and on a Submit the hidden tests by title only (21 section 7.4). It only draws: the words come from view.js.
import { useMemo } from 'react'
import { ruleOf } from '../Demands.jsx'
import { bodyText, byCause, countText, errorLine, messageOf, plainWords, sortedTests, sourceWords, stageStates, STAGES, stepsOf, toneOf, verdictTitle } from './view.js'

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

// `line`: set when the cause is said once above the row; the row then says only what this test did (may be nothing). Opened, it still gives the whole reason,
// which can hold advice of its own
const Test = ({ test, open, canOpen, onOpen, say, titles, line }) => {
  // Why built here: only a test on screen needs its steps
  const steps = useMemo(() => stepsOf(test), [test])
  const d = test.details
  const grouped = line !== undefined
  return (
    <li className={`t-${test.status === 'fail' ? 'failed' : test.status}`}>
      <details open={open || undefined}>
        <summary>
          <span aria-hidden="true">{TEST_MARK[test.status]}</span>
          <span className="sr-only">{test.status === 'pass' ? 'Passed:' : test.status === 'fail' ? 'Failed:' : 'Not run:'}</span> {say(test.status === 'pass' ? test.title : grouped ? [test.title, line].filter(Boolean).join(': ') : test.summary)}
        </summary>
        <div className="lld2-test">
          {test.status === 'fail' && test.verdict && <p className="small"><strong>{test.verdict}</strong></p>}
          {d && (
            <>
              <p>{d.step !== undefined && d.request ? `Step ${d.step + 1}: ` : ''}{say(d.reason)}</p>
              {d.source && <p className="small muted">{sourceWords(say(d.source), titles)}</p>}
              {d.request && <p className="lld2-answer"><span className="muted">Request</span> <code>{d.request.method} {d.request.path}</code> <code>{bodyText(d.request.body)}</code></p>}
              {d.expected && <Answer word="Expected" value={d.expected} />}
              {d.actual && <Answer word="Actual" value={d.actual} />}
              {d.path?.length > 0 && <p className="small muted">Path: {say(d.path.join(' → '))}</p>}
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
                {steps.map((s, i) => <Step key={i} step={s} failed={test.status === 'fail' && Boolean(d?.request) && d.step === i} say={say} />)}
              </ol>
            </>
          )}
          {!d && steps.length === 0 && <p className="small muted">{test.status === 'pass' ? 'This test runs a load or a failure, so it has no single request to show.' : say(test.summary)}</p>}
        </div>
      </details>
    </li>
  )
}

const statusWord = (status) => (status === 'pass' ? 'Passed:' : status === 'fail' ? 'Failed:' : 'Not run:')

// A hidden test: its title and whether it passed, nothing of what it sent (21 section 7.4). The title opens onto the rule it checks: a failed one brings its own
// (`why`, with the endpoints), else the generic test's words; the last line is for results stored before `why`
const Hidden = ({ test, rule }) => (
  <li className={`t-${test.status === 'fail' ? 'failed' : test.status}`}>
    <details open={test.status === 'fail' || undefined}>
      <summary>
        <span aria-hidden="true">{TEST_MARK[test.status]}</span>
        <span className="sr-only">{statusWord(test.status)}</span> {test.title}
      </summary>
      <p className="lld2-test small muted">{test.why || rule || "One of this problem's own rules: see Rules and the endpoints in the description."}</p>
      {test.endpoints?.length > 0 && <p className="lld2-test small muted">Endpoints: {test.endpoints.join(', ')}</p>}
    </details>
  </li>
)

// `names` maps the judge's caller ids to the problem's names; `canOpen(file)` says whether a judge file name is one of the reader's files (or main.py);
// `submitted` for a Submit's result. Why no stages there: a hidden test says nothing about its stage, so a stage row could show a tick where one failed.
// `demands`: what each generic test asks (Demands.jsx); `titles`: the visible tests' titles by id
export const LldResult = ({ result, names, canOpen, onOpen, submitted = false, demands = null, titles = null }) => {
  const say = (text) => plainWords(text, names)
  const stages = stageStates(result)
  const count = countText(result)
  // Failed tests first, visible then hidden, then the rest: the reader opens the result to see what went wrong
  const groups = useMemo(() => {
    const all = sortedTests(result.results)
    const of = (hidden, failed) => all.filter((t) => (t.visibility === 'hidden') === hidden && (t.status === 'fail') === failed)
    return [
      { title: 'Visible tests that failed', hidden: false, list: of(false, true) },
      { title: 'Hidden tests that failed', hidden: true, list: of(true, true) },
      { title: 'Visible tests', hidden: false, list: of(false, false) },
      { title: 'Hidden tests', hidden: true, list: of(true, false) },
    ].filter((g) => g.list.length > 0)
  }, [result])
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

      {groups.map((g) => {
        // Why visible failures only: a hidden test says nothing of why it failed
        const { causes, others } = !g.hidden && g.list[0].status === 'fail' ? byCause(g.list) : { causes: [], others: g.list }
        const row = (t, i, more) => (g.hidden
          ? <Hidden key={`${t.id}-${i}`} test={t} rule={ruleOf(demands, t.id)} />
          // the first failed test starts open, so its request and answer are in view without a press; not under a shared cause, which already says it
          : <Test key={`${t.id}-${i}`} test={t} open={i === 0 && !more && t.status === 'fail'} canOpen={canOpen} onOpen={onOpen} say={say} titles={titles} {...more} />)
        return (
          <section key={g.title}>
            <h4>{g.title}</h4>
            {causes.map((c) => (
              <div key={c.text} className="lld2-cause" data-testid="lld-cause">
                <p><strong>One cause for {c.rows.length} failed tests:</strong> {say(c.text)}</p>
                <ul className="tests">{c.rows.map(({ test, line }, i) => row(test, i, { line }))}</ul>
              </div>
            ))}
            {others.length > 0 && <ul className="tests" data-testid={g.hidden ? 'lld-hidden' : undefined}>{others.map((t, i) => row(t, i))}</ul>}
          </section>
        )
      })}
      {!submitted && <p className="small muted">Hidden tests and the full race test run on Submit.</p>}
    </div>
  )
}
