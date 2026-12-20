// TestResult: what the console shows after a Run (FRONTEND.md 7.2): the verdict, the stage row, the failed visible test with its output against what was
// expected, compile and wiring errors with links to the line, the scale figures, and the hints folded. The same result also draws on the canvas (result.js overlayOf).
import { useMemo, useState } from 'react'
import { Loading } from '../ui.jsx'
import { Metrics } from './Metrics.jsx'
import { Trace } from './Trace.jsx'
import { metricTests } from './metrics.js'
import { hiddenSummary } from './submit.js'
import { traceTests } from './trace.js'
import { GROUPS, STAGES, clipLog, failedRow, fieldLines, goalOf, groupOf, groupedRows, hasGenericTests, isUnexpectedUserError, endpointMark, percent, placeOf, scaleBlocks, stagesOf, toneOf, verdictTitle, visibleRows } from './result.js'
import { nameTable, partNames, partsOf, plainText } from './names.js'
import { stemOf } from './files.js'
import { routeText } from './lld.js'
import { PriceEstimate } from './PriceEstimate.jsx'

const MARK = { pass: '✓', fail: '✗', none: '·' }
const STAGE_WORD = { pass: 'passed', fail: 'failed', none: 'not run' }

// the text for a Run that could not finish: Python failed to load or the worker died (never a verdict)
export const runErrorText = (err) => `Run could not finish: ${(err && err.message) || 'the Python worker stopped'}. Try again.`

// A link to a line of the reader's code: opens the file at that line (the editor flashes it). A file the workspace no longer has still shows its text, unlinked.
const Where = ({ file, line, onOpenFile, files }) => {
  const text = line ? `${file}:${line}` : file
  if (!file || !files.includes(file)) return <span className="loc muted">{text}</span>
  return (
    <button type="button" className="loc" onClick={() => onOpenFile(file, line || undefined)}>
      {text}
    </button>
  )
}

// A part named by the judge, as a button that selects it on the canvas; a part that was deleted since the Run is plain text
const PartLink = ({ id, label, nodeIds, onSelect }) =>
  nodeIds.has(id) ? (
    <button type="button" className="loc" onClick={() => onSelect({ type: 'node', id })}>{label || id}</button>
  ) : (
    <span className="muted">{label || id}</span>
  )

// the two sides of a failed test: each field on its own line, the ones that differ highlighted (a colour and a mark, never colour alone)
const Side = ({ title, value, other }) => (
  <div className="side">
    <h5>{title}</h5>
    <pre className="out" data-testid={`side-${title.toLowerCase()}`}>
      {fieldLines(value, other).map((l, i) => (
        <span key={i} className={`fl ${l.differs ? 'differs' : ''}`}>
          {l.key !== null && <span className="k">{l.key}: </span>}
          {l.text}
          {'\n'}
        </span>
      ))}
    </pre>
  </div>
)

const Call = ({ input }) => {
  if (!input) return null
  if (input.call !== undefined) return <code>{`${input.call}(${(input.args || []).map((a) => JSON.stringify(a)).join(', ')})`}</code>
  return <code>{JSON.stringify(input)}</code>
}

// the failed visible test: the step and its call, then the judge's wording or the two sides, the log and the traceback
const FailedTest = ({ row, onOpenFile, files, say }) => {
  const f = row.failure
  const trace = (f && f.error && f.error.traceback) || []
  const at = f ? placeOf(f.at) : null
  const userError = isUnexpectedUserError(f)
  return (
    <section className="failed" data-testid="failed-test">
      <h4>{row.title}</h4>
      {f && (
        <p className="small">
          Step {f.step}: <Call input={f.input} />
        </p>
      )}
      {row.message && <p className="msg">{say(row.message)}</p>}
      {f && !userError && f.got !== undefined && f.expected !== undefined && (
        <div className="sides">
          <Side title="Output" value={f.got} other={f.expected} />
          <Side title="Expected" value={f.expected} other={f.got} />
        </div>
      )}
      {at && <p className="small">At <Where file={at.file} line={at.line} onOpenFile={onOpenFile} files={files} /></p>}
      {trace.length > 0 && (
        <ol className="trace" aria-label="Traceback, your code only">
          {trace.map((fr, i) => (
            <li key={i}>
              <Where file={fr.file} line={fr.line} onOpenFile={onOpenFile} files={files} /> <span className="muted">in {fr.name}</span>
            </li>
          ))}
        </ol>
      )}
      {row.log && (
        <details open>
          <summary>Log</summary>
          <pre className="out log">{clipLog(row.log)}</pre>
        </details>
      )}
    </section>
  )
}

// every error of a Compile, Wiring or Design Error, each with its file and line and the parts it is about, in the reader's names (`say`, K2).
// An error about exactly one part that is still on the canvas is itself the button that selects it (K2): the sentence says what to fix, a click shows where.
const ErrorList = ({ errors, nodeIds, nameOf, onOpenFile, onSelect, files, say }) => (
  <ul className="errlist" data-testid="error-list">
    {errors.map((e, i) => {
      const parts = partsOf(e)
      const one = parts.length === 1 && nodeIds.has(parts[0]) ? parts[0] : null
      return (
        <li key={i}>
          {one ? (
            <button type="button" className="loc msg" data-testid="error-select" onClick={() => onSelect({ type: 'node', id: one })}>{say(e.message)}</button>
          ) : (
            <span className="msg">{say(e.message)}</span>
          )}{' '}
          {e.file && <Where file={e.file} line={e.line} onOpenFile={onOpenFile} files={files} />}{' '}
          {!one && parts.map((id) => (
            <PartLink key={id} id={id} label={nameOf(id)} nodeIds={nodeIds} onSelect={onSelect} />
          ))}
        </li>
      )
    })}
  </ul>
)

// Why two shapes: a Run knows the latency in ms; a Submit has only the band (the figure would leak what the hidden inputs do, JUDGE.md 5.5), so it says within or over the target
const FnLine = ({ f, bands }) => (
  <li>
    <code>{f.name}</code>: {bands ? (f.within ? 'within' : 'over') : f.latencyMs === null || f.latencyMs === undefined ? 'overloaded' : `${f.latencyMs} ms`} {bands ? 'the target of' : 'against'} {f.targetMs} ms{' '}
    <span className={f.within ? 'ok-text' : 'bad-text'}>{f.within ? '✓' : '✗ over'}</span>
  </li>
)

// the figures of the scale stage. Run shows them exactly and says they are an estimate (Submit shows bands); a result in bands shows the bands only.
// `group` shows only that group's tests (the grouped layout, JUDGE.md 8.9) and `note` says whether to print the estimate line (once, not in every group)
const Scale = ({ result, nameOf, group = null, note = true, say = (t) => t }) => {
  const { scale } = result
  const all = scaleBlocks(result, group)
  // Why hidden scale tests are set apart: a Submit shows only their title, status and band message (JUDGE.md 8.6), so they have no parts, no headroom and no first part to break
  const load = all.load.filter((t) => !t.hidden)
  const stress = all.stress.filter((t) => !t.hidden)
  const failure = all.failure.filter((t) => !t.hidden)
  const hiddenTests = [...all.load, ...all.stress, ...all.failure].filter((t) => t.hidden)
  if (!scale || (!load.length && !stress.length && !failure.length && !hiddenTests.length)) return null
  // the part that breaks first: the stress test's own, else the name the stored score keeps for it
  const firstBreak = (t) => (t.firstToBreak ? `${say(t.firstToBreak.name || t.firstToBreak.part)}${t.firstToBreak.side ? ` (${t.firstToBreak.side})` : ''}` : (scale.score && scale.score.bottleneck) || '')
  return (
    <section className="scale" data-testid="scale">
      <h4>Scale</h4>
      {note && scale.estimate && <p className="small muted">Estimate: Submit also measures your code on hidden inputs.</p>}
      {load.map((t) => (
        <div key={t.id}>
          <h5>{t.title} load{t.status === 'failed' ? ' (failed)' : ''}</h5>
          <table className="figs">
            <tbody>
              {(t.parts || []).map((p) => (
                <tr key={p.part} className={p.busy >= 1 ? 'hot' : ''}>
                  <td>{nameOf(p.part) || p.name}</td>
                  <td>{scale.bands ? p.band : percent(p.busy)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {t.functions && t.functions.length > 0 && <ul className="fns">{t.functions.map((f) => <FnLine key={f.name} f={f} bands={scale.bands} />)}</ul>}
        </div>
      ))}
      {stress.map((t) => (
        <p key={t.id} className="small">
          Stress: {t.headroom > 0 ? <>holds {t.atLeastMax ? 'at least ' : ''}{t.headroom} × the peak ({Number(t.maxRps).toLocaleString()} requests a second)</> : 'holds less than the peak'}
          {firstBreak(t) ? `; ${firstBreak(t)} breaks first` : ''}
          {t.status === 'failed' ? ' (failed)' : ''}
        </p>
      ))}
      {failure.map((t) => (
        <p key={t.id} className="small">
          {t.title}: <span className={t.status === 'passed' ? 'ok-text' : 'bad-text'}>{t.status}</span>
          {t.status === 'failed' && t.message ? ` (${say(t.message)})` : ''}
        </p>
      ))}
      {hiddenTests.map((t) => (
        <p key={t.id} className="small" data-testid="hidden-scale">
          Hidden test {t.title}: <span className={t.status === 'passed' ? 'ok-text' : 'bad-text'}>{t.status}</span>
          {t.status === 'failed' && t.message ? ` (${say(t.message)})` : ''}
        </p>
      ))}
    </section>
  )
}

// The endpoints of a Run for LLD, one line each: its route, how its tests went in words and as a mark, and "passed / total". Why a list of its own: the verdict
// says one thing about the whole run, and a reader who is writing the endpoints one by one needs to see which of them is done.
const Endpoints = ({ list }) => (
  <section className="ep-results" data-testid="endpoint-results">
    <h4>Endpoints</h4>
    <ul className="tests" aria-label="Endpoints">
      {list.map((e) => {
        const m = endpointMark(e)
        return (
          <li key={`${e.method} ${e.path}`} className={`ep-${e.state}`}>
            {m && <span className={m.cls} aria-hidden="true">{m.glyph}</span>} <code>{routeText(e)}</code>{' '}
            <span className="muted small">{m ? m.words.split(',')[0] : e.state}{e.state !== 'not_written' && e.total > 0 ? ` · ${e.passed} / ${e.total}` : ''}</span>
          </li>
        )
      })}
    </ul>
  </section>
)

// the visible tests as a list: a mark, the title and the status in words for a screen reader
const TestList = ({ rows }) => (
  <ul className="tests" aria-label="Visible tests">
    {rows.map((r) => (
      <li key={r.id} className={`t-${r.status}`}>
        <span aria-hidden="true">{r.status === 'passed' ? '✓' : r.status === 'failed' ? '✗' : '·'}</span> {r.title}
        <span className="sr-only"> {r.status}</span>
      </li>
    ))}
  </ul>
)

// The sub-tabs of a finished result: the summary always; Metrics when the result has charts or a hidden chaos test to name; Trace when a Run recorded one. Why only the ones with
// something to show: an empty tab teaches nothing and costs a click. Arrow keys move between them (the tabs pattern).
const SubTabs = ({ tabs, active, onPick }) => {
  const move = (e) => {
    const i = tabs.findIndex((t) => t.id === active)
    const to = e.key === 'ArrowRight' ? tabs[(i + 1) % tabs.length] : e.key === 'ArrowLeft' ? tabs[(i + tabs.length - 1) % tabs.length] : null
    if (!to) return
    e.preventDefault()
    onPick(to.id)
    document.getElementById(`rsub-${to.id}`)?.focus()
  }
  return (
    <div className="subtabs" role="tablist" aria-label="Result views" onKeyDown={move}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" id={`rsub-${t.id}`} aria-selected={active === t.id} aria-controls={`rsubpane-${t.id}`} tabIndex={active === t.id ? 0 : -1} className={`subtab ${active === t.id ? 'on' : ''}`} onClick={() => onPick(t.id)}>
          {t.title}
        </button>
      ))}
    </div>
  )
}

// The part of the console that belongs to a finished result. Why its own component: the sub-tab choice is state, and the early returns above it must not change the order of hooks.
const Finished = ({ result, doc, files, onSelect, onOpenFile, submitted, catalog, roles, codeParts, judge }) => {
  const [sub, setSub] = useState('summary')
  const tone = toneOf(result.verdict)
  const stages = stagesOf(result)
  const rows = visibleRows(result).filter((r) => !(submitted && r.hidden))
  const hidden = submitted ? hiddenSummary(result) : null
  const failed = failedRow(result)
  const nodeIds = new Set(doc.nodes.map((n) => n.id))
  // the parts' canvas names and the swap of ids for names in every text below (K2, names.js)
  const names = useMemo(() => partNames(doc, catalog, roles), [doc, catalog, roles])
  const table = useMemo(() => nameTable(names, roles), [names, roles])
  const nameOf = (id) => names.get(id) || id
  const say = (text) => plainText(text, table)
  const goal = goalOf(result)
  const filePaths = Object.keys(files.files || {})
  const shownErrors = result.verdict === 'Compile Error' || result.verdict === 'Wiring Error' || result.verdict === 'Design Error' ? result.errors || [] : []
  const hints = result.hints || []
  const grouped = hasGenericTests(result)
  const byGroup = groupedRows(rows)

  // Why these three lookups here: the charts colour a part by its role on the canvas, and the trace names a part by its file's stem; the result carries neither
  const roleOf = useMemo(() => (id) => {
    const n = doc.nodes.find((x) => x.id === id)
    return n && catalog ? catalog.roleOf(n.component) : null
  }, [doc, catalog])
  const stems = useMemo(() => new Map(doc.nodes.filter((n) => typeof n.file === 'string').map((n) => [stemOf(n.file), names.get(n.id) || n.id])), [doc, names])
  const metricTabs = useMemo(() => { const m = metricTests(result); return m.withSeries.length > 0 || m.hiddenTitles.length > 0 }, [result])
  const traceTab = useMemo(() => traceTests(result).length > 0, [result])
  const tabs = [{ id: 'summary', title: 'Summary' }, ...(metricTabs ? [{ id: 'metrics', title: 'Metrics' }] : []), ...(traceTab && !submitted ? [{ id: 'trace', title: 'Trace' }] : [])]
  // a result that no longer has the tab that was open (a new Run) shows the summary
  const view = tabs.some((t) => t.id === sub) ? sub : 'summary'

  return (
    <div className="result" data-testid="run-panel">
      <header className={`verdict tone-${tone}`}>
        <h3 data-testid="verdict">{verdictTitle(result)}</h3>
        {result.total > 0 && <span className="count">{result.passed} / {result.total} {submitted ? 'visible tests' : 'tests'}</span>}
      </header>
      {/* K4: the requirement a failed design breaks, in the problem's own goal words */}
      {goal && <p className="small goal" data-testid="goal">{goal}</p>}
      {tabs.length > 1 && <SubTabs tabs={tabs} active={view} onPick={setSub} />}
      {view === 'metrics' && (
        <div role="tabpanel" id="rsubpane-metrics" aria-labelledby="rsub-metrics"><Metrics result={result} roleOf={roleOf} /></div>
      )}
      {view === 'trace' && (
        <div role="tabpanel" id="rsubpane-trace" aria-labelledby="rsub-trace"><Trace result={result} stems={stems} /></div>
      )}
      {view === 'summary' && (
        <div className="result-body" role={tabs.length > 1 ? 'tabpanel' : undefined} id={tabs.length > 1 ? 'rsubpane-summary' : undefined} aria-labelledby={tabs.length > 1 ? 'rsub-summary' : undefined}>
          {hidden && hidden.kind !== 'none' && (
            <p className={`hidden-line hidden-${hidden.kind}`} data-testid="hidden-summary">
              <span aria-hidden="true">{hidden.kind === 'passed' ? '✓' : hidden.kind === 'failed' ? '✗' : '·'}</span> {hidden.text}
            </p>
          )}
          {/* Why its own words: the judge's line for a passed design ends with the code still to write, which is a nudge the design-first reader did not ask for. Why Run says less: only a Submit runs the hidden tests and earns the mark */}
          {result.verdict === 'Design Accepted' ? <p className="msg" data-testid="verdict-message">{submitted ? 'The design passed. HLD is done.' : 'The design passed the visible tests. Submit for HLD to run the hidden ones and mark it done.'}</p> : result.message && <p className="msg" data-testid="verdict-message">{say(result.message)}</p>}
          <ol className="stages" aria-label="Stages">
            {STAGES.map((name, i) => (
              <li key={name} className={`st-${stages[i]}`}>
                {name} <span aria-hidden="true">{MARK[stages[i]]}</span>
                <span className="sr-only"> {STAGE_WORD[stages[i]]}</span>
              </li>
            ))}
          </ol>

          {/* an older stored Design Checked's list of parts still to code. Only with "Code each part" on (K3), and never for an HLD result: a design that passed is done, not handed a to-do list of code */}
          {codeParts && !result.hld && result.verdict === 'Design Checked' && (
            <section data-testid="described">
              <p className="small">Parts still to code:</p>
              <ul className="errlist">
                {(result.described || []).map((d) => (
                  <li key={d.part}><PartLink id={d.part} label={names.has(d.part) ? nameOf(d.part) : d.name} nodeIds={nodeIds} onSelect={onSelect} /></li>
                ))}
              </ul>
            </section>
          )}

          {Array.isArray(result.endpoints) && result.endpoints.length > 0 && <Endpoints list={result.endpoints} />}

          {shownErrors.length > 0 && <ErrorList errors={shownErrors} nodeIds={nodeIds} nameOf={nameOf} onOpenFile={onOpenFile} onSelect={onSelect} files={filePaths} say={say} />}

          {failed && <FailedTest row={failed} onOpenFile={onOpenFile} files={filePaths} say={say} />}

          {grouped ? (
            <>
              {result.scale && result.scale.estimate && <p className="small muted">Estimate: Submit also measures your code on hidden inputs.</p>}
              {GROUPS.map((g) => {
                const hasScale = scaleBlocks(result, g.id)
                const any = byGroup[g.id].length > 0 || [...hasScale.load, ...hasScale.stress, ...hasScale.failure].length > 0
                if (!any) return null
                return (
                  <section key={g.id} className={`tgroup tgroup-${g.id}`} data-testid={`group-${g.id}`} aria-label={`${g.title} tests`}>
                    <h4 className="tgroup-title">{g.title} tests</h4>
                    {byGroup[g.id].length > 0 && <TestList rows={byGroup[g.id]} />}
                    <Scale result={result} nameOf={nameOf} group={g.id} note={false} say={say} />
                  </section>
                )
              })}
            </>
          ) : (
            <>
              {rows.length > 0 && <TestList rows={rows} />}
              <Scale result={result} nameOf={nameOf} say={say} />
            </>
          )}

          {hints.length > 0 && (
            <details className="hints" data-testid="hints">
              <summary>Hints ({hints.length})</summary>
              <ul className="errlist">
                {hints.map((h, i) => (
                  <li key={i}>
                    {say(h.message)}{' '}
                    {h.file && <Where file={h.file} line={h.line} onOpenFile={onOpenFile} files={filePaths} />}
                  </li>
                ))}
              </ul>
            </details>
          )}

          {/* a price is shown after a design Run only, and only where the page gave the judge file; it adds a folded block below everything else and changes nothing above it */}
          {judge && result.hld && !submitted && catalog && <PriceEstimate judge={judge} doc={doc} catalog={catalog} roles={roles} />}
        </div>
      )}
    </div>
  )
}

// `submitted` is the Result tab's reading of a stored submission (FRONTEND.md 7.3): the same layout as a Run, but the hidden tests are one line (all passed, the first failed
// title, or not run) instead of rows, the count says "visible", and the figures are bands. Nothing here reads a hidden test's message: the server sends none (JUDGE.md 7.2).
// `catalog` (optional) gives the parts' roles, so the Metrics charts use each part's canvas colour; without it every part is the neutral one.
// `roles` (optional, client id -> title) names the callers and role-set Clients in the texts (K2). `codeParts` is the reader's "Code each part" (K3); it
// defaults to on so a caller that does not pass it keeps the list of parts still to code, as before the setting. `judge` (optional) is the problem's judge file: only a Run
// that passes it gets the price estimate.
export const TestResult = ({ run, doc, files, onSelect, onOpenFile, submitted = false, catalog = null, roles = null, codeParts = true, judge = null }) => {
  if (run.phase === 'idle') return null
  if (run.phase === 'loading') return <div className="result"><p role="status" data-testid="run-progress" className="muted">Loading Python… {run.progress || 0}% <span className="small">(downloaded once, then kept for next time)</span></p></div>
  if (run.phase === 'running') return <div className="result"><Loading what="Running your design" /></div>
  if (run.phase === 'error') return <div className="result"><p className="error" role="alert">{runErrorText(run.error)}</p></div>
  return <Finished result={run.result} doc={doc} files={files} onSelect={onSelect} onOpenFile={onOpenFile} submitted={submitted} catalog={catalog} roles={roles} codeParts={codeParts} judge={judge} />
}
