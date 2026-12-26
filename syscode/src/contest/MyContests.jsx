// Why "Past contests" and "My contests" in one place: the same rows, two filters
import { useEffect, useState } from 'react'
import { account } from '../account.js'
import { useSession } from '../account/session.js'
import { Link } from '../Link.jsx'
import { Tabs } from '../Tabs.jsx'
import { useLoad } from '../useLoad.js'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { ContestArt } from './ContestArt.jsx'
import { myRun } from './rows.js'
import { localWhen } from './words.js'

// Why fixed: the two filters the page offers
const TABS = [
  { id: 'past', text: 'Past contests' },
  { id: 'mine', text: 'My contests' },
]

// Why words for the chip: "3 / 6" alone says nothing to a screen reader
const Solved = ({ run }) =>
  run.halves === null ? (
    <span className="solved">Joined</span>
  ) : (
    <span className="solved">
      {run.solved} / {run.halves}
      <span className="sr"> halves solved</span>
    </span>
  )

// Why one row for both tabs: the same contest reads the same way in either
function Rows({ contests, runs }) {
  return (
    <ul className="mrows">
      {contests.map((c) => {
        const run = myRun(runs, c.id)
        return (
          <li key={c.id}>
            <span className="thumb">
              <ContestArt id={c.id} still />
            </span>
            <span className="mtext">
              <Link className="link" to={`/contest/${c.id}`}>
                {c.title}
              </Link>
              <span>{localWhen(c.start)}</span>
            </span>
            {run && <Solved run={run} />}
            {c.state === 'ended' && (
              <Link className="btn" to={`/contest/${c.id}#private`} aria-label={`Virtual contest: ${c.title}`}>
                Virtual contest
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}

// `past` are the ended contests, newest first; `all` every contest, for the ones the reader joined that are still open
export function MyContests({ api, past, all }) {
  const [tab, setTab] = useState('past')
  const { ended } = useSession()
  const user = account.user && !ended ? account.user.id : null
  // Why asked once and only when signed in: it feeds both the chips and the second tab, and signed out it could answer nothing
  const load = useLoad(() => (user ? api.mine() : Promise.resolve(null)), user)
  const signedOut = !user || load.data?.signedIn === false
  const runs = (user && load.data?.runs) || []

  // Why: the API no longer knows this reader, and the sign-in button shows only once the page knows that too
  useEffect(() => {
    if (user && load.data?.signedIn === false) account.request.end()
  }, [load.data?.signedIn])

  const mine = [...all].reverse().filter((c) => myRun(runs, c.id))
  return (
    <section className="ctabs">
      <Tabs label="Contests" tabs={TABS} value={tab} onChange={setTab} />
      <div role="tabpanel" id="pane-past" aria-labelledby="tab-past" hidden={tab !== 'past'}>
        {past.length ? <Rows contests={past} runs={runs} /> : <p>No past contest yet.</p>}
      </div>
      <div role="tabpanel" id="pane-mine" aria-labelledby="tab-mine" hidden={tab !== 'mine'}>
        {signedOut ? (
          <div className="cjoin">
            <p>Sign in to see your contests.</p>
            <account.SignInButton />
          </div>
        ) : load.status === 'loading' ? (
          <Skeleton rows={3} />
        ) : load.status === 'error' ? (
          <LoadError code={load.code} error={load.error} retry={load.retry} />
        ) : mine.length ? (
          <Rows contests={mine} runs={runs} />
        ) : (
          <p>You have not taken part in a contest yet.</p>
        )}
      </div>
    </section>
  )
}
