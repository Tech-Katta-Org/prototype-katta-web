// Why this file: the Requests tab: every request that visited the part, and the way of the chosen one through all parts
import { useEffect, useRef, useState } from 'react'
import { onlyJudged, PAGE, rowsOf, shownRows, SORTS, wayOf, whenOf } from './requests.js'

const count = (n) => n.toLocaleString('en-US')
const ms = (value) => (value === null ? 'no answer' : `${count(Math.round(value))} ms`)
const moment = (seconds) => (seconds === null ? '' : `${seconds.toFixed(2)} s`)
const statusWords = (status) => (status === null ? 'none' : status)

function Way({ test, id, onPart }) {
  const way = wayOf(test, id)
  const box = useRef(null)
  // Why: on a phone the way is under a long table, out of sight. In braces, as a newer browser's scrollIntoView gives back a promise
  useEffect(() => {
    box.current?.scrollIntoView?.({ block: 'nearest' })
  }, [id])
  if (!way) return null
  const { request, total, steps, more } = way
  return (
    <section ref={box} className="in-way" aria-label="The way of this request">
      <h4>
        The way of request {request.number}: {request.address}
      </h4>
      <p className="quiet">
        Sent at {moment(request.sent)}. {request.took === null ? 'No answer came.' : `It took ${ms(request.took)}, status ${statusWords(request.status)}.`}
        {/* Why said here too: the way is reached from other parts, and must say whether this request counted */}
        {{ judged: ' It was judged.', 'warm-up': ' It was warm-up, so it is not judged.', 'not judged': ' It was not judged.' }[whenOf(test, request.sent)]}
      </p>
      {/* Why words too: colour alone must not carry it */}
      <p className="in-key">
        <span className="in-longest">Longest step</span>
        <span className="in-call">A call to another part</span>
        <span className="in-bad">Trouble</span>
      </p>
      <ol>
        {steps.map((step, i) => (
          <li key={i} className={step.trouble ? 'in-bad' : step.longest ? 'in-longest' : step.call ? 'in-call' : undefined}>
            <p>
              <span>
                <button type="button" className="link" onClick={() => onPart(step.part)}>
                  {step.part}
                </button>
                {/* Why told: with several copies, "App" does not say which one had the request */}
                {step.machine && <span className="quiet"> ({step.machine})</span>}: {step.what}
                {step.longest && <b> (longest step)</b>}
                {step.trouble && <b> (trouble)</b>}
              </span>
              <b>{ms(step.ms)}</b>
            </p>
            {/* the place of the step on the one time line of the request */}
            <div className="in-track" aria-hidden="true">
              <i style={{ marginLeft: `${Math.min(99.5, (step.after / total) * 100)}%`, width: `${Math.max(0.5, Math.min(100 - (step.after / total) * 100, (step.ms / total) * 100))}%` }} />
            </div>
            <span className="sr">starts {ms(step.after)} after it was sent</span>
          </li>
        ))}
      </ol>
      {more > 0 && <p className="quiet">{count(more)} more steps are not shown.</p>}
    </section>
  )
}

// `machine`: the name of the one machine that is looked at, or null for the whole part
export function RequestList({ test, part, machine = null, chosen, onChoose, onPart }) {
  const rows = rowsOf(test, part.name, machine)
  const here = machine ? 'this one' : 'this part'
  const [filter, setFilter] = useState(() => ({ sort: 'here', address: '', failed: false, trouble: false, judged: onlyJudged(rows, chosen) }))
  const shown = shownRows(rows, filter)
  // Why opened on the chosen one's page: the reader came from its way in another part
  const [page, setPage] = useState(() => Math.max(0, Math.floor(shown.findIndex((row) => row.id === chosen) / PAGE)))
  const pages = Math.max(1, Math.ceil(shown.length / PAGE))
  const at = Math.min(page, pages - 1)
  const set = (patch) => {
    setFilter({ ...filter, ...patch })
    setPage(0)
  }
  if (!rows.length) {
    // Why two texts: with requests left out, "no request" would be a false claim
    return (
      <p className="quiet">
        {test.leftOut > 0 ? `None of the kept requests visited ${here}. ${count(test.leftOut)} requests of this test were left out to keep the result small.` : `No request visited ${here} in this test.`}
      </p>
    )
  }
  const addresses = [...new Set(rows.map((row) => row.address))].sort()
  return (
    <>
      <div className="in-filters">
        <label>
          <span>Sort by</span>
          <select value={filter.sort} onChange={(e) => set({ sort: e.target.value })}>
            {Object.entries(SORTS).map(([key, words]) => (
              <option key={key} value={key}>
                {words}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Address</span>
          <select value={filter.address} onChange={(e) => set({ address: e.target.value })}>
            <option value="">All addresses</option>
            {addresses.map((address) => (
              <option key={address} value={address}>
                {address}
              </option>
            ))}
          </select>
        </label>
        <label className="in-check">
          <input type="checkbox" checked={filter.failed} onChange={(e) => set({ failed: e.target.checked })} />
          Failed
        </label>
        <label className="in-check">
          <input type="checkbox" checked={filter.trouble} onChange={(e) => set({ trouble: e.target.checked })} />
          Had trouble
        </label>
        {rows.some((row) => row.judged) && (
          <label className="in-check">
            <input type="checkbox" checked={filter.judged} onChange={(e) => set({ judged: e.target.checked })} />
            Judged second only
          </label>
        )}
        {/* Why both numbers: a filter that is on from the start must not hide how many requests there were */}
        <span role="status">
          {count(shown.length)} of {count(rows.length)}
        </span>
      </div>
      {test.leftOut > 0 && <p className="quiet">{count(test.leftOut)} requests of this test were left out to keep the result small.</p>}
      <div className={chosen === null ? 'in-split' : 'in-split two'}>
        <div className="in-tablebox">
          <table>
            <caption className="sr">Requests that visited {machine ? `${part.name}, ${machine}` : part.name}. Press a number to see its way.</caption>
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Address</th>
                <th scope="col">Sent at</th>
                <th scope="col">Status</th>
                <th scope="col">In {here}</th>
                <th scope="col">Total</th>
              </tr>
            </thead>
            <tbody>
              {shown.slice(at * PAGE, (at + 1) * PAGE).map((row) => (
                // the whole row takes a tap; the button in it is the way for keys
                <tr key={row.id} className={[row.id === chosen && 'on', row.failed && 'in-bad'].filter(Boolean).join(' ') || undefined} onClick={() => onChoose(row.id)}>
                  <td>
                    <button type="button" className="link" aria-pressed={row.id === chosen}>
                      {row.number}
                    </button>
                  </td>
                  <td>{row.address}</td>
                  <td>
                    {moment(row.sent)}
                    {/* Why in every row: a slow warm-up request was taken for one the judge had let pass */}
                    {row.when && <span className="in-when">{row.when}</span>}
                  </td>
                  <td>
                    {statusWords(row.status)}
                    {row.failed && <b> failed</b>}
                    {/* Why its own words: an answer that came in the end is no failure, and the reader still should see the trouble */}
                    {row.trouble && !row.failed && <span className="in-trouble-word">, trouble on the way</span>}
                  </td>
                  <td>{ms(row.here)}</td>
                  <td>{ms(row.took)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {pages > 1 && (
            <div className="in-pages">
              <button type="button" className="btn" disabled={at === 0} onClick={() => setPage(at - 1)}>
                Earlier
              </button>
              <span>
                Page {at + 1} of {pages}
              </span>
              <button type="button" className="btn" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>
                Next
              </button>
            </div>
          )}
        </div>
        {chosen !== null && <Way test={test} id={chosen} onPart={onPart} />}
      </div>
    </>
  )
}
