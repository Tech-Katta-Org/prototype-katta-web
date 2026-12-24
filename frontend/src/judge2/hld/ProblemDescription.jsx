// ProblemDescription: the problem page's description (21-JUDGE-REWRITE.md sections 2 and 3): the story, the callers,
// the traffic, the speed targets and every endpoint with its request, response, errors and examples, all read from the problem's problems2 `problem.yaml`.
// It reuses the page's own styles (the contract table, the endpoint fact lines, the code block) and draws no verdicts, so it belongs to neither judge.
// Props: `spec` is describeProblem's result (describe.js), made once per problem by load.js.
import { Fragment } from 'react'
import { Blocks, inline } from '../../Blocks.jsx'
import { DemandList } from '../Demands.jsx'

// A number with thousands separators ("4,000"). Why a fixed locale: the same text for every reader, and the same in tests.
const num = (n) => (Number.isFinite(n) ? n.toLocaleString('en-US') : '')

// One table of fields (a request or a response body). Why a table with a Details column: the type, the limits and the words of one field read together, and the
// table stays three columns wide so it fits the narrow problem panel.
const FieldTable = ({ rows, label }) => (
  <table className="contract ep-shape" aria-label={label}>
    <thead>
      <tr><th>Field</th><th>Type</th><th>Details</th></tr>
    </thead>
    <tbody>
      {rows.map((r) => (
        <tr key={`${r.where}.${r.name}`}>
          <td><code>{r.name}</code>{r.where !== 'body' && <div className="muted small">in the {r.where}</div>}</td>
          <td><code>{r.type}</code></td>
          <td>
            {r.description && <div>{inline(r.description)}</div>}
            <div className="muted small">{[r.optional ? 'optional' : 'required', ...r.limits].join(' · ')}</div>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
)

// One endpoint. Why the facts as a definition list: it is the same `ep-fields` grid the endpoint rows of the code screen use, so the page keeps one look for them.
const Endpoint = ({ ep }) => (
  <section className="ep-card" data-testid="hld2-endpoint" aria-label={ep.title}>
    <h3>{ep.title}</h3>
    <p><code>{ep.method} {ep.path}</code></p>
    <dl className="ep-fields hld2-facts small">
      <dt>Called by</dt>
      <dd>{ep.calledBy.join(', ')}</dd>
      <dt>Traffic</dt>
      <dd>{ep.share} of requests (about {num(ep.rps)} a second at the peak)</dd>
      <dt>Speed target</dt>
      <dd>{ep.p99Ms} ms for 99 of 100 requests</dd>
      <dt>Safe to retry</dt>
      <dd>{ep.safeToRetry ? 'Yes: a retried request gives the same answer and does nothing twice' : 'No: a retried request may do its work a second time'}</dd>
    </dl>
    <h4>Request</h4>
    {ep.request.length ? <FieldTable rows={ep.request} label={`${ep.title}: request`} /> : <p className="muted small">Nothing: no parameters and no body.</p>}
    <h4>Response {ep.response.status}</h4>
    {ep.response.rows.length ? <FieldTable rows={ep.response.rows} label={`${ep.title}: response`} /> : <p className="muted small">No body.</p>}
    <h4>Errors</h4>
    {ep.errors.length ? (
      <table className="contract ep-errors" aria-label={`${ep.title}: errors`}>
        <thead>
          <tr><th>Status</th><th>Code</th><th>When</th></tr>
        </thead>
        <tbody>
          {ep.errors.map((e) => (
            <tr key={`${e.status} ${e.code}`}><td>{e.status}</td><td><code>{e.code}</code></td><td>{inline(e.when)}</td></tr>
          ))}
        </tbody>
      </table>
    ) : <p className="muted small">None.</p>}
    <p className="muted small">An error body is always <code>{'{ "error": "<code>" }'}</code>.</p>
    <h4>Examples</h4>
    {ep.examples.map((x, i) => (
      <div className="ep-example" key={i}>
        {x.name && <p className="small"><strong>{x.name}</strong></p>}
        <p className="muted small">Request</p>
        <pre><code>{x.request}</code></pre>
        <p className="muted small">Response</p>
        <pre><code>{x.response}</code></pre>
      </div>
    ))}
    {ep.rules.length > 0 && (
      <>
        <h4>Rules</h4>
        <ul>{ep.rules.map((r, i) => <li key={i}>{inline(r)}</li>)}</ul>
      </>
    )}
    {ep.work.length > 0 && (
      <>
        <h4>Work in one request</h4>
        <ul>{ep.work.map((w, i) => <li key={i}>{inline(w)}</li>)}</ul>
      </>
    )}
  </section>
)

// The targets a design is judged on, said before the first Run so no test is a surprise. Why from `judged` (entry.js judgedTargets): the numbers are the judge's
// own, and a test the problem skips is not listed.
const Judged = ({ judged }) => (
  <section data-testid="hld2-judged">
    <h2>What your design is judged on</h2>
    <ul>
      <li>The peak: no part over its limit, and every endpoint within its speed target.</li>
      {judged.headroom && <li>Headroom: it must hold {judged.headroom} × the peak before anything breaks.</li>}
      {judged.busyDay && <li>A busier day: Submit also tries {judged.busy ? `${judged.busy} × the peak` : 'well above the peak'}.</li>}
      {judged.partDown && <li>One part lost: with any one copy, node or replica gone (the whole part if it has only one), it must still carry the peak.</li>}
      {judged.zoneDown && <li>One zone lost: Submit also takes a whole zone away.</li>}
    </ul>
  </section>
)

// The whole description in reading order: story, callers, traffic and data, rules, then the endpoints (21 section 2, step 1)
export const ProblemDescription = ({ spec, demands = null }) => (
  <div data-testid="hld2-description">
    <section>
      <h2>The story</h2>
      <Blocks blocks={spec.story} />
    </section>
    <section>
      <h2>Callers</h2>
      <ul>
        {spec.callers.map((c) => (
          <li key={c.id}><strong>{c.name}</strong>{c.description && <>: {inline(c.description)}</>}</li>
        ))}
      </ul>
      <p className="muted small">They start on your canvas. Draw what serves them.</p>
    </section>
    <section>
      <h2>Traffic and data</h2>
      <dl className="ep-fields hld2-facts small">
        <dt>Peak</dt>
        <dd>{num(spec.traffic.peakRps)} requests a second{spec.traffic.note ? `. ${spec.traffic.note}` : ''}</dd>
        {spec.data.entities.map((e) => (
          <Fragment key={e.name}>
            <dt>Data: {e.name}</dt>
            <dd>{num(e.initialRecords)} records of about {num(e.recordBytes)} bytes at the start, {num(e.growthPerDay)} more a day, kept for {num(spec.data.horizonDays)} days{e.note ? `. ${e.note}` : ''}</dd>
          </Fragment>
        ))}
        {spec.skew && (
          <>
            <dt>Hot keys</dt>
            <dd>{spec.skew.even ? 'No key is far more popular than the others' : `The most popular ${spec.skew.topPercent} of keys take ${spec.skew.shareText} of the reads`}{spec.skew.note ? `. ${spec.skew.note}` : '.'}</dd>
          </>
        )}
        {spec.targets && (
          <>
            <dt>Failures</dt>
            <dd>At most {spec.targets.maxErrorPercent} of requests may fail while a part is down, and for no longer than {spec.targets.recoverWithinS} seconds</dd>
          </>
        )}
        {spec.caps && (
          <>
            <dt>Largest design</dt>
            <dd>{Object.entries(spec.caps).map(([k, v]) => `${v} ${k}`).join(', ')}</dd>
          </>
        )}
      </dl>
    </section>
    {spec.judged && <Judged judged={spec.judged} />}
    {/* only a problem with a code part: what its code tests ask of every design (../Demands.jsx) */}
    {demands && (
      <section>
        <h2>Every design must also...</h2>
        {/* why the first words: beside a drawing this list was read as rules for the drawing */}
        <p className="muted small">These are for your code, not the drawing. Submit for LLD checks them too, some with hidden tests.</p>
        <DemandList demands={demands} />
      </section>
    )}
    {spec.rules.length > 0 && (
      <section>
        <h2>Rules</h2>
        <ul>{spec.rules.map((r, i) => <li key={i}>{inline(r)}</li>)}</ul>
      </section>
    )}
    <section data-testid="hld2-endpoints">
      <h2>Endpoints</h2>
      <p className="muted small">The speed target is the slowest time 99 of 100 requests may take.</p>
      {spec.endpoints.map((ep) => <Endpoint key={ep.key} ep={ep} />)}
    </section>
  </div>
)
