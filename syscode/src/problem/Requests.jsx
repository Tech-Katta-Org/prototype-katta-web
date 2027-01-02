// Why this file: the requests of a failed test in order, so a reader sees what was sent, what came back and what should have
import { Icon } from '../shell/icons.jsx'
import { laterFrom } from './engineRequests.js'
import './requests.css'

// Why folded and not cut: the end of a long body is often the part that is wrong
function Value({ label, value }) {
  if (!value) return null
  if (!value.all) {
    return (
      <p className="value">
        <span className="label">{label}:</span> <code>{value.words}</code>
      </p>
    )
  }
  return (
    <details className="value long">
      <summary>
        <span className="label">{label}:</span> <code>{value.words}</code> <span className="more" />
      </summary>
      <pre>{value.all}</pre>
    </details>
  )
}

// Why words, an icon and a heavier edge: the wrong one must stand out without colour
function Request({ one, only, slow, recoversIn }) {
  return (
    <li className={one.wrong ? 'asked wrong' : 'asked'}>
      <p className="reqhead">
        <b>Request {one.number}</b>
        {one.at && <time>sent at {one.at} of the test</time>}
        {one.wrong && (
          <strong className="flag">
            <Icon name="x" /> {slow ? `This one was too slow${one.took ? `: it took ${one.took}` : ''}` : only ? 'This one is wrong' : 'This one may be wrong'}
          </strong>
        )}
        {one.allowed && <span className="flag allowed">Allowed here: {recoversIn ? `within the ${recoversIn} seconds to be well again` : 'the design may still recover'}</span>}
      </p>
      <p>
        <code className="path">{one.path}</code>
      </p>
      <Value label="Sent" value={one.body} />
      <p className="came">{one.status === 'no answer came' ? <b>No answer came</b> : <>Came back: <b>{one.status}</b></>}</p>
      <Value label="Answer" value={one.answer} />
      <Value label="Expected" value={one.expected} />
    </li>
  )
}

// Why both orders: with two requests at once either may be handled first, and both results are right
function Orders({ orders }) {
  if (!orders?.length) return null
  return (
    <div className="orders">
      <p>
        <b>Right would be{orders.length > 1 ? ' one of these' : ''}:</b>
      </p>
      <ol>
        {orders.map((order, i) => (
          <li key={i}>
            <p>
              {order.first} first, then {order.then}
            </p>
            {order.answers.map((a, j) => (
              <div key={j} className="given">
                <p>
                  {a.name}: <b>{a.status}</b>
                </p>
                <Value label="Answer" value={a.answer} />
              </div>
            ))}
          </li>
        ))}
      </ol>
    </div>
  )
}

// Why one function for both lists: a request reads the same whether it is folded or not
const block = (one, i, only, slow, recoversIn) =>
  one.requests.length === 1 ? (
    <Request key={i} one={one.requests[0]} only={only} slow={slow} recoversIn={recoversIn} />
  ) : (
    <li key={i} className="together">
      <p>
        <b>These {one.requests.length} requests were sent at the same moment.</b>
      </p>
      <ol className="list">
        {one.requests.map((request, j) => (
          <Request key={j} one={request} only={only} slow={slow} recoversIn={recoversIn} />
        ))}
      </ol>
      <Orders orders={one.orders} />
    </li>
  )

// `recoversIn` are the problem's seconds to be well again, where the page knows them
export function Requests({ asked: { blocks, wrong, forgiven, full, hidden, gap, orders, test, reason, slow }, recoversIn }) {
  // Why: with no request marked and no right order to compare, only the reason says what to look for in the list
  const unmarked = !wrong.length && !orders.length && !blocks.some((block) => block.orders?.length)
  const from = laterFrom(blocks)
  const later = blocks.slice(from).reduce((sum, one) => sum + one.requests.length, 0)
  return (
    <section className="requests">
      <h4>Requests of the test “{test}”, in order</h4>
      {wrong.length > 0 && (
        <p>
          {slow ? `The slowest was request ${wrong[0]}. Its answer came too late; nothing else is wrong with it.` : wrong.length === 1 ? `Request ${wrong[0]} is the wrong one.` : `Requests ${wrong.slice(0, -1).join(', ')} and ${wrong.at(-1)} do not fit together. Any of them may be the wrong one.`}
        </p>
      )}
      {/* Why the number: requests 2 to 10 failed and "request 11 is the wrong one" did not say that 30 seconds were allowed */}
      {forgiven && (
        <p>
          Errors before {wrong.length === 1 ? 'it' : 'them'} are not counted: {recoversIn ? `after something breaks, the design has ${recoversIn} seconds to be well again.` : 'the design has some time to recover.'}
        </p>
      )}
      {unmarked && reason && (
        <p>
          <b>Why it failed:</b> {reason}
        </p>
      )}
      {/* Why a number when there is one: a list that begins at request 42 must not read as broken */}
      {full && <p className="quiet">{gap ? `Earlier requests not shown: ${hidden}.` : hidden > 1 ? `The first ${hidden} requests are not shown.` : hidden === 1 ? 'The first request is not shown.' : 'Only the last requests of a long test are kept.'}</p>}
      <ol className="list">
        {blocks.slice(0, from).map((one, i) => block(one, i, wrong.length === 1, slow, recoversIn))}
      </ol>
      {later > 0 && (
        <details className="later">
          <summary>
            {later} later {later === 1 ? 'request' : 'requests'}
          </summary>
          <ol className="list">
            {blocks.slice(from).map((one, i) => block(one, i, wrong.length === 1, slow, recoversIn))}
          </ol>
        </details>
      )}
      <Orders orders={orders} />
    </section>
  )
}
