// HldResult: the screen of the HLD judge's own result format (22-HLD-JUDGE-PLAN.md section 3): the verdict, the stages, every test with its mark and why, the parts and
// endpoints at the peak. It draws a Run (exact figures, labelled as estimates) and a Submit (bands only) from the same data, with the page's existing result styles.
// Why it knows nothing of the old judge's result (scale tests, endpoints of the code screen, Python traces): the two
// judges share no code (21 section 8). Only plain pieces are shared: the page's names for parts (names.js) and its CSS.
import { useMemo } from 'react'
import { nameTable, partNames, plainText } from '../../problem/names.js'
import { STAGES, busiestText, countText, groupByStage, headroomText, percent, stageStates, toneOf, whyOf } from './view.js'

// Why marks as well as colour: a test's state must read without colour (the same rule as the old result's marks)
const MARK = { pass: '✓', fail: '✗', skip: '·' }
const WORD = { pass: 'passed', fail: 'failed', skip: 'skipped' }
const STAGE_MARK = { pass: '✓', fail: '✗', none: '·', later: 'on Submit' }
// Why nothing for 'later': its mark is already words
const STAGE_WORD = { pass: 'passed', fail: 'failed', none: 'not run', later: '' }

// A part named by the judge, as a button that selects it on the canvas; a part that has since been deleted is plain text.
const PartLink = ({ id, name, live, onSelect }) =>
  live && onSelect ? (
    <button type="button" className="loc" onClick={() => onSelect({ type: 'node', id })}>{name}</button>
  ) : (
    <span className="muted">{name}</span>
  )

// The sentence under the verdict. Why its own words for an accepted design: a Run passes only the visible tests, so it must not say "HLD is done" (21 section 11).
// Why a short line for a failure: the reasons are in the tests and in "To fix" below, and saying them here too would print the same long sentence twice.
const messageOf = (result, submitted, sentSince) => {
  if (result.verdict === 'design_accepted') {
    if (submitted) return 'The design passed every test. HLD is done.'
    // Why nothing about Submit once this design was submitted: the advice would be stale beside the Submit's answer
    return `The design passed the visible tests.${sentSince ? '' : ' Submit for HLD to run the hidden ones and mark HLD done.'}`
  }
  if (result.designErrors && result.designErrors.length > 0) return 'The judge cannot work with this drawing yet. Fix what is listed under "To fix", then run again.'
  const failed = result.tests.filter((t) => t.status === 'fail').map((t) => t.title)
  return failed.length ? `Failed: ${failed.join(', ')}. The reasons are below.` : ''
}

// One test: the mark, the title, "hidden" where it is one, and why when it did not pass. Why the sentence is dropped for a shape test while the Design Errors list is
// shown: the list already says it, with a button to the part.
const TestRow = ({ test, say, quiet }) => {
  const why = quiet && test.status === 'fail' ? '' : whyOf(test)
  // "One unit down" can name many weak parts: one line each, not one long paragraph
  const lines = test.status === 'fail' ? (test.details?.data?.weak || []).map((w) => w.line).filter(Boolean) : []
  return (
    <li className={`t-${test.status === 'fail' ? 'failed' : test.status}`}>
      <span aria-hidden="true">{MARK[test.status]}</span> {test.title}
      {test.shown === 'hidden' && <span className="muted small"> (hidden)</span>}
      <span className="sr-only"> {WORD[test.status]}</span>
      {lines.length > 0
        ? <ul className="small hld2-why hld2-weak">{lines.map((line) => <li key={line}>{say(line)}</li>)}</ul>
        : why && <div className="small hld2-why">{say(why)}</div>}
    </li>
  )
}

// The parts at the peak: a Run knows each part's busy share, a Submit has only its band (the figure would say what the hidden load does).
const PartsTable = ({ parts, submitted, nameOf, kindOf, live, onSelect }) => (
  <table className="figs" aria-label="Parts at the peak">
    <thead>
      <tr><th scope="col">Part</th><th scope="col">Size</th><th scope="col">Busy</th></tr>
    </thead>
    <tbody>
      {parts.map((p) => (
        <tr key={p.id} className={p.over ? 'hot' : ''}>
          <td>
            <PartLink id={p.id} name={nameOf(p.id)} live={live.has(p.id)} onSelect={onSelect} />
            {/* what the part is, only when its name does not already say it ("App server 1" is an App server) */}
            {!nameOf(p.id).startsWith(kindOf(p)) && <span className="muted small"> {kindOf(p)}</span>}
          </td>
          <td>{p.units} {p.units === 1 ? 'unit' : 'units'}</td>
          <td>{submitted ? p.band : percent(p.busy)}{p.over && <span> ✗<span className="sr-only"> over 100 %</span></span>}</td>
        </tr>
      ))}
    </tbody>
  </table>
)

// The endpoints at the peak against their speed targets. Why two shapes, as for the parts: a Run shows the time, a Submit says within or over.
const EndpointsList = ({ endpoints, submitted }) => (
  <ul className="fns" aria-label="Endpoints at the peak">
    {endpoints.map((e) => {
      const ok = e.served !== false && e.withinTarget
      const measured = submitted ? (e.withinTarget ? 'within' : 'over') : `${Math.round(e.p99Ms)} ms against`
      return (
        <li key={e.key}>
          <code>{e.key}</code>: {e.served === false ? 'no server serves it' : <>{measured} {submitted ? 'the target of' : 'the'} {e.targetMs} ms {submitted ? '' : 'target '}<span className={ok ? 'ok-text' : 'bad-text'}>{ok ? '✓' : '✗ over'}</span></>}
          {!submitted && e.errorRate > 0 && <span className="bad-text"> ({percent(e.errorRate)} of requests fail)</span>}
        </li>
      )
    })}
  </ul>
)

// `submitted`: this is a stored or just-returned Submit (bands, hidden tests). `doc`, `catalog`, `roles` name the parts the way the canvas does; `onSelect` selects one.
// `doc` is the canvas the result is about, `liveDoc` the one on screen now.
// `sentSince`: for a Run, this very design has been submitted and judged.
export const HldResult = ({ result, submitted = false, sentSince = false, doc, liveDoc = doc, catalog = null, roles = null, onSelect = null }) => {
  const names = useMemo(() => {
    const out = partNames(doc, catalog, roles)
    // a stored result read back after a part was deleted has no name for it: what it was says more than its id
    for (const p of result.parts) if (!out.has(p.id)) out.set(p.id, `${catalog?.byId.get(p.kind)?.title || String(p.kind).replace(/[_-]/g, ' ')} (removed)`)
    return out
  }, [doc, catalog, roles, result])
  const table = useMemo(() => nameTable(names, roles), [names, roles])
  // a part can be selected while it is still on the canvas. Why the component is compared too: the editor gives a deleted part's id to the next one added
  const live = useMemo(() => {
    const was = new Map(doc.nodes.map((n) => [n.id, n.component]))
    return new Set(liveDoc.nodes.filter((n) => was.get(n.id) === n.component).map((n) => n.id))
  }, [doc, liveDoc])
  const nameOf = (id) => names.get(id) || id
  // the catalog's title of the part ("SQL database"), else the judge's kind with spaces
  const byNode = useMemo(() => new Map(doc.nodes.map((n) => [n.id, catalog?.byId.get(n.component)?.title])), [doc, catalog])
  const kindOf = (p) => byNode.get(p.id) || String(p.kind).replace(/[_-]/g, ' ')
  const say = (t) => plainText(t, table)
  const stages = stageStates(result)
  const groups = groupByStage(result)
  const errors = result.designErrors || []
  const warnings = result.warnings || []
  const message = messageOf(result, submitted, sentSince)
  const headroom = !submitted ? headroomText(result) : ''
  const count = countText(result, submitted)
  const busiest = busiestText(result, submitted, nameOf)
  return (
    <div className="result hld2-result" data-testid="hld2-result">
      <header className={`verdict tone-${toneOf(result)}`}>
        {/* a Run passes the visible tests only, so it must not wear the words of a Submit's verdict */}
        <h3 data-testid="verdict">{!submitted && result.verdict === 'design_accepted' ? 'Visible tests passed' : result.verdictTitle}</h3>
        {count && <span className="count">{count}</span>}
      </header>
      {message && <p className="msg" data-testid="verdict-message">{message}</p>}
      {/* here and not by the table: a reader of an accepted design does not scroll to "At the peak" */}
      {busiest && <p className="msg small" data-testid="hld2-busiest">{busiest}</p>}
      <p className="small muted" data-testid="hld2-kind">
        {submitted ? 'Submit for HLD: every test, with the numbers as bands. Saved.' : 'Run for HLD: the visible tests, with exact numbers that are estimates. Nothing was saved.'}
      </p>
      <ol className="stages" aria-label="Stages">
        {STAGES.map(([id, title]) => (
          <li key={id} className={`st-${stages.get(id)}`}>
            {title} <span aria-hidden="true">{STAGE_MARK[stages.get(id)]}</span>
            <span className="sr-only"> {STAGE_WORD[stages.get(id)]}</span>
          </li>
        ))}
      </ol>

      {errors.length > 0 && (
        <section data-testid="hld2-errors">
          <h4>To fix</h4>
          <ul className="errlist">
            {errors.map((e, i) => (
              <li key={i}>
                <span className="msg">{say(e.message)}</span>{' '}
                {e.part && <PartLink id={e.part} name={nameOf(e.part)} live={live.has(e.part)} onSelect={onSelect} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {groups.map((g) => (
        <section key={g.id} className="tgroup" data-testid={`hld2-stage-${g.id}`} aria-label={`${g.title} tests`}>
          <h4 className="tgroup-title">{g.title}</h4>
          <ul className="tests">
            {g.tests.map((t) => <TestRow key={t.id} test={t} say={say} quiet={g.id === 'shape' && errors.length > 0} />)}
          </ul>
        </section>
      ))}

      {headroom && <p className="small" data-testid="hld2-headroom">{headroom}</p>}

      {result.parts.length > 0 && (
        <section className="scale" data-testid="hld2-peak">
          <h4>At the peak</h4>
          <p className="small muted">{submitted ? 'Bands of how busy each part is.' : 'Estimates from the judge\'s model, exact for this Run. Submit shows bands.'}</p>
          <PartsTable parts={result.parts} submitted={submitted} nameOf={nameOf} kindOf={kindOf} live={live} onSelect={onSelect} />
          {result.endpoints.length > 0 && <EndpointsList endpoints={result.endpoints} submitted={submitted} />}
        </section>
      )}

      {warnings.length > 0 && (
        <details className="hints" data-testid="hld2-warnings">
          <summary>Notes ({warnings.length})</summary>
          <ul className="errlist">
            {warnings.map((w, i) => <li key={i}>{say(w.message)}</li>)}
          </ul>
        </details>
      )}
    </div>
  )
}
