import { useMemo } from 'react'
import { isStale } from '@renovate/judge2/lld/sent.js'
import { bodyText, byCause, errorLine, plainWords, sortedTests, sourceWords, stageStates, STAGES, stepsOf, toneOf, verdictTitle } from '@renovate/judge2/lld/view.js'
import { Icon } from '../../shell/icons.jsx'
import { ErrorRows } from './Errors.jsx'
import { Where } from './Where.jsx'
import { countText, loadingText, otherCodeText, pathIn, repeatsOf, skipReason, skipShort, stampText, verdictText } from './words.js'

// Why a word with every state: tone is never carried by colour alone
const STAGE_WORDS = { pass: 'passed', fail: 'failed', none: 'not run' }
const TEST_WORDS = { pass: 'Passed', fail: 'Failed', skip: 'Skipped' }
const ICONS = { pass: 'check', fail: 'x' }

// Why a bar as well as the number: the download is large, and a moving bar says it is not stuck
const Loading = ({ load, onStop }) => (
  <div className="loading">
    <p>{loadingText(load)}</p>
    <div className="meter" role="progressbar" aria-label="Loading Python" aria-valuemin={0} aria-valuemax={100} aria-valuenow={load.pct || 0}>
      <i style={{ width: `${load.pct || 0}%` }} />
    </div>
    <p className="quiet">Python runs in your browser. Your run starts when it is ready.</p>
    <button type="button" className="tbtn quietbtn" onClick={onStop}>
      Stop
    </button>
  </div>
)

// Why its own component: what was sent and what came back line up under each other, so the difference is seen at once
const Compare = ({ request, expected, actual }) => (
  <dl className="compare">
    {request && (
      <>
        <dt>Sent</dt>
        <dd>
          <code>
            {request.method} {request.path} {bodyText(request.body)}
          </code>
        </dd>
      </>
    )}
    {[
      ['Expected', expected],
      ['Got', actual],
    ].map(
      ([word, value]) =>
        value && (
          <div className="pair" key={word}>
            <dt>{word}</dt>
            <dd>
              <code>
                {value.status} {bodyText(value.body)}
              </code>
            </dd>
          </div>
        ),
    )}
  </dl>
)

// One test's requests in order: what was sent, what came back, the path, and what the code printed
const Steps = ({ steps, say }) => (
  <ol>
    {steps.map((step, i) => (
      <li key={i}>
        <code>
          {say(step.sent)}
          {step.status !== null && ` → ${step.status} ${bodyText(step.body)}`}
        </code>
        {step.path && <span className="quiet">Path: {say(step.path)}</span>}
        {step.error && (
          <span className="quiet">
            {step.error.kind}: {say(step.error.message)}
          </span>
        )}
        {step.logs.length > 0 && (
          <pre className="code" aria-label="Printed by your code" tabIndex={0}>
            {step.logs.join('\n')}
          </pre>
        )}
      </li>
    ))}
  </ol>
)

// `repeats` is the title of the problem's own failed test that a generic one failed over again.
// `line` is set when the cause is said once above the row; `open` starts the first failed test with its answer in view
function Test({ test, open, line, repeats, say, titles, pathOf, onOpen }) {
  // Why built here: only a test on screen needs its steps
  const steps = useMemo(() => stepsOf(test), [test])
  const d = test.details
  const hidden = test.visibility === 'hidden'
  const why = test.status === 'skip' ? skipReason(test) : ''
  const head = (
    <>
      <span className="st">
        {ICONS[test.status] && <Icon name={ICONS[test.status]} />}
        <span className="sr">{TEST_WORDS[test.status]}</span>
      </span>
      <b>
        {say(test.title)}
        {line ? <span className="quiet">: {say(line)}</span> : null}
      </b>
      {test.status === 'skip' && <span className="quiet">skipped{why && `: ${say(skipShort(why))}`}</span>}
      {hidden && <span className="quiet">hidden</span>}
      {repeats && <span className="quiet">repeats: {say(repeats)}</span>}
    </>
  )
  // Why a skipped row opens too: a skip with no reason looks like a fault of the page
  if (test.status === 'skip')
    return (
      <li className="skip">
        <details>
          <summary className="row">{head}</summary>
          <p>{why ? `Not run: ${say(why)}.` : 'Not run. The judge gives no reason for a hidden test.'}</p>
        </details>
      </li>
    )
  // Why a passed visible test opens too: what it sends is how a reader learns what the others send. A hidden one says only its title
  if (test.status === 'pass' && !hidden && steps.length > 0)
    return (
      <li className="pass">
        <details>
          <summary className="row">{head}</summary>
          <div className="detail">
            <Steps steps={steps} say={say} />
          </div>
        </details>
      </li>
    )
  if (test.status !== 'fail')
    return (
      <li className={test.status}>
        <div className="row">{head}</div>
      </li>
    )
  return (
    <li className="fail">
      <details open={open || undefined}>
        <summary className="row">{head}</summary>
        {hidden ? (
          <p>{test.why ?? "One of this problem's own rules: see Rules and the endpoints in the description."}</p>
        ) : (
          <div className="detail">
            {d ? (
              <>
                <p>
                  {d.step != null && d.request ? `Step ${d.step + 1}: ` : ''}
                  {say(d.reason)}
                </p>
                {d.source && <p className="quiet">{sourceWords(say(d.source), titles)}</p>}
                {(d.request || d.expected || d.actual) && <Compare request={d.request} expected={d.expected} actual={d.actual} />}
                {d.path?.length > 0 && <p className="quiet">Path: {say(d.path.join(' → '))}</p>}
                {d.error && (
                  <p className="err">
                    {d.error.file && (
                      <>
                        <Where file={d.error.file} path={pathOf(d.error.file)} line={d.error.line} onOpen={onOpen} />:{' '}
                      </>
                    )}
                    <code>
                      {d.error.kind}: {say(d.error.message)}
                    </code>
                  </p>
                )}
              </>
            ) : (
              <p>{say(test.summary)}</p>
            )}
            {steps.length > 0 && (
              <details className="steps">
                <summary>{steps.length === 1 ? 'The request' : `The ${steps.length} requests`}</summary>
                <Steps steps={steps} say={say} />
              </details>
            )}
          </div>
        )}
      </details>
    </li>
  )
}

function Tests({ result, ...rest }) {
  // Failed first: the reader opens the result to see what went wrong. One cause said once, then the rest.
  // Why the problem's own failed tests before all others: a generic test (a restart, a retry) runs them again, so it fails for the same reason
  const { own, causes, others, repeated } = useMemo(() => {
    const all = sortedTests(result.results)
    const failed = all.filter((t) => t.status === 'fail' && t.visibility !== 'hidden')
    const grouped = byCause(failed)
    const written = grouped.others.filter((t) => !t.generic)
    return {
      own: written,
      causes: grouped.causes,
      others: [...grouped.others.filter((t) => t.generic), ...all.filter((t) => !failed.includes(t))],
      repeated: repeatsOf(failed),
    }
  }, [result])
  // Why the first on screen: the reader opens a result to learn what went wrong, without a press
  const first = own[0] ?? causes[0]?.rows[0].test ?? others.find((t) => t.status === 'fail')
  const row = (test, i, more) => <Test key={`${test.id}-${test.case ?? i}`} test={test} open={test === first} repeats={repeated.get(test)} {...more} {...rest} />
  return (
    <>
      {own.length > 0 && (
        <ul className="checks" aria-label="Failed tests of the problem">
          {own.map((test, i) => row(test, i))}
        </ul>
      )}
      {causes.map((cause) => (
        <section key={cause.text} className="cause">
          <p>
            <b>One cause for {cause.rows.length} failed tests:</b> {rest.say(cause.text)}
          </p>
          <ul className="checks">{cause.rows.map(({ test, line }, i) => row(test, i, { line }))}</ul>
        </section>
      ))}
      {others.length > 0 && (
        <ul className="checks" aria-label="Tests">
          {others.map((test, i) => row(test, i))}
        </ul>
      )}
    </>
  )
}

// Why one piece for Run and Submit: both answer with the same result shape, and must read alike
function Verdict({ outcome, submitted, names, files, canvas, titles, hiddenTests, onOpen, contest }) {
  const { result, sent, saved, stamp } = outcome
  const other = otherCodeText(outcome)
  const say = (text) => plainWords(text, names)
  const pathOf = (file) => pathIn(file, sent, files)
  const stages = stageStates(result)
  const count = countText(result)
  const words = verdictText(result, { submitted, hiddenTests })
  const notWritten = result.notWritten ?? []
  return (
    <div className="result">
      {other && <p className="stale">{other}</p>}
      {!other && isStale(sent, files, canvas) && <p className="stale">You changed your code or drawing since. {submitted ? 'Submit' : 'Run'} again to judge it.</p>}
      <div className={`verdict ${toneOf(result)}`}>
        {toneOf(result) === 'ok' ? <Icon name="check" /> : toneOf(result) === 'bad' && <Icon name="x" />}
        <h2>{verdictTitle(result, submitted)}</h2>
        {/* Why beside the title and not below it: "Accepted" is large, and a reader must not miss that only half the tests exist here */}
        {submitted && !hiddenTests && result.verdict === 'Accepted' && <strong className="nohidden">Hidden tests did not run</strong>}
        <span className="quiet">{count}</span>
      </div>
      {stamp && <p className="quiet stamp">{stampText(submitted ? 'Submit' : 'Run', stamp)}</p>}
      {words && <p>{words}</p>}
      {/* Why not for an earlier job: its verdict is not this press's, and nothing here says it counted */}
      {submitted && !outcome.earlier && result.verdict === 'Accepted' && contest?.after('LLD')}
      {saved === false && <p className="stale">Your browser did not save this submission.</p>}
      {/* Why none after a Submit with hidden tests: a hidden test names no stage, so a stage could show passed where one failed */}
      {!(submitted && hiddenTests) && (
        <ol className="strip" aria-label="Stages">
          {STAGES.map(([id, title]) => (
            <li key={id} className={stages.get(id)}>
              <b>{title}</b>
              <span>{STAGE_WORDS[stages.get(id)]}</span>
            </li>
          ))}
        </ol>
      )}
      {notWritten.length > 0 && (
        <p>
          Not written: {notWritten.join(', ')}. The tests that send to {notWritten.length === 1 ? 'it' : 'them'} were not run.
        </p>
      )}
      {result.errors?.length > 0 && (
        <section>
          <h3>To fix</h3>
          <ErrorRows
            list={result.errors.map((e) => ({ ...e, path: pathOf(e.file), message: errorLine({ ...e, file: null, kind: null }) }))}
            names={names}
            onOpen={onOpen}
          />
        </section>
      )}
      <Tests result={result} say={say} titles={titles} pathOf={pathOf} onOpen={onOpen} />
    </div>
  )
}

// Why it says where: a visitor's Submit runs every test here, an account's waits in the server's line
const submittingText = (server, stage, cpp) => {
  if (!server) return 'Submitting: running all tests, hidden ones too, in your browser'
  if (stage === 'queued') return 'Submitting: waiting in line'
  // Why both in one line: the server compiles as the first step of judging and does not say when it is done
  return stage === 'running' ? `Submitting: your code is being ${cpp ? 'compiled and ' : ''}judged` : 'Submitting'
}

// Why busy first: while judging, the old verdict would pass for the new one
export function Result({ shown, load, onRun, onSubmit, onStop, ...rest }) {
  const { submitted, busy, ended, failed, detail, outcome, server, stage, at } = shown
  if (busy === 'loading') return <Loading load={load} onStop={onStop} />
  if (busy)
    return (
      <div className="running">
        <p>{busy === 'compiling' ? 'Compiling your C++ on our server. It then runs in your browser' : busy === 'submitting' ? submittingText(server, stage, rest.files.language === 'cpp') : 'Running the visible tests'}</p>
        {/* Why the count and the name: a long run must be seen to move, and a slow test is known before the run is ended */}
        {at && !server && (
          <>
            <div className="meter" role="progressbar" aria-label="Tests done" aria-valuemin={0} aria-valuemax={at.total} aria-valuenow={at.done}>
              <i style={{ width: `${(100 * at.done) / (at.total || 1)}%` }} />
            </div>
            <p className="quiet">
              {at.done} of {at.total} tests done. Now: {at.title}
            </p>
          </>
        )}
        {server && <p className="quiet">This can take up to about 2 minutes. You can reload or leave: the result is kept.</p>}
        <button type="button" className="tbtn quietbtn" onClick={onStop}>
          {server ? 'Stop waiting' : 'Stop'}
        </button>
      </div>
    )
  return (
    <>
      {ended && (
        <div className={failed ? 'failure' : 'note'} role={failed ? 'alert' : 'status'}>
          {failed && <Icon name="x" />}
          <p>{ended}</p>
          <button type="button" className="btn" onClick={submitted ? onSubmit : onRun}>
            {submitted ? 'Submit again' : 'Run again'}
          </button>
          {/* the judge's own words, so a report of a broken Run says what broke */}
          {detail && <p className="quiet why">{detail.slice(0, 300)}</p>}
        </div>
      )}
      {outcome ? (
        // a new judging passes through the running state above, so opened rows never carry over to the next answer
        <Verdict outcome={outcome} submitted={submitted} {...rest} />
      ) : (
        !ended && (
          <>
            <p className="quiet">{loadingText(load) ?? 'Run checks your code and drawing against the visible tests, here in your browser.'}</p>
            <p className="quiet">{rest.hiddenTests ? 'Submit also runs the hidden tests.' : 'Submit runs the visible tests here and saves the result in this browser.'}</p>
          </>
        )
      )}
    </>
  )
}
