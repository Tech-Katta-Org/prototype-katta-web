// Why one page for before, during and after: the address stays the same and the page changes by itself at the start and the end
import { useEffect, useMemo, useRef, useState } from 'react'
import { account } from '../account.js'
import { useSession } from '../account/session.js'
import { createGaps } from '../backend/gaps.js'
import { Link } from '../Link.jsx'
import { NotFound } from '../pages/NotFound.jsx'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { contestApi } from './api.js'
import { planContest } from './clock.js'
import { ContestProblems } from './ContestProblems.jsx'
import { Countdown } from './Countdown.jsx'
import { leftRun } from './drafts.js'
import { JoinDialog } from './Join.jsx'
import { PrivateRun } from './PrivateRun.jsx'
import { Ranking } from './Ranking.jsx'
import { Rules } from './Rules.jsx'
import { useFeed } from './useFeed.js'
import { hms, lengthWords, localWhen, problemCount } from './words.js'
import './contest.css'

// Why said once: a screen reader does not hear the countdown, so the two changes that matter are spoken when they happen
const SAID = { running: 'The contest has started.', ended: 'The contest is over.' }
function useAnnounce(state) {
  const last = useRef(state)
  const [said, setSaid] = useState('')
  useEffect(() => {
    if (last.current && state !== last.current) setSaid(SAID[state] ?? '')
    last.current = state
  }, [state])
  return said
}

// Why in one place: before and during offer the same way in
function Entry({ data, onJoin }) {
  const { ended } = useSession()
  if (data.entry) return <p>You are in as {data.entry.name}.</p>
  // the sign-in button is the site's own; the API's answer can be older than a sign-out, here or in another tab
  if (!account.user || ended || !data.signedIn) {
    return (
      <div className="cjoin">
        <p>Sign in to take part.</p>
        <account.SignInButton />
      </div>
    )
  }
  return (
    <div className="cjoin">
      <button type="button" className="btn primary" onClick={onJoin}>
        Join
      </button>
    </div>
  )
}

export function ContestPage({ slug: id }) {
  const api = contestApi(account.request)
  const { data, error, clock, reload, check } = useFeed(() => api.get(id), planContest, id)
  const [joining, setJoining] = useState(false)
  const heading = useRef(null)
  const moveToTitle = useRef(false)
  const said = useAnnounce(data?.state)

  // the problems with work left in this browser after the end; read once per answer, not at each render
  const left = useMemo(() => {
    if (!data?.problems || !account.user || !data.signedIn) return null
    const gaps = createGaps(account.user.id)
    return new Set(data.problems.filter((p) => leftRun({ gaps, data: { ...data, id }, slug: p.slug })).map((p) => p.slug))
  }, [data, account.user?.id])

  // the tab names the contest once its title is known
  useEffect(() => {
    if (data) document.title = `${data.title} · syscode`
  }, [data?.title])

  // Why: the API no longer knows this reader, and the sign-in button shows only once the page knows that too
  useEffect(() => {
    if (account.user && data?.signedIn === false) account.request.end()
  }, [data?.signedIn])

  // Why after the dialog is gone: while it is open the page cannot take focus, and on closing it gives focus to the Join button, which is about to leave
  useEffect(() => {
    if (joining || !moveToTitle.current) return
    moveToTitle.current = false
    heading.current.focus()
  }, [joining])

  if (!data && error?.status === 404) return <NotFound />
  if (!data) return error ? <LoadError code={error.status} error={error.error} retry={reload} /> : <Skeleton rows={6} />

  const { state, entry, problems } = data
  // while a run is on, a problem opens in the contest's workspace and shows that run's state
  const privately = state === 'ended' && data.virtual?.state === 'running'
  const joined = () => {
    moveToTitle.current = true
    setJoining(false)
    reload()
  }
  return (
    <div className="contest">
      <p>
        <Link className="link" to="/contest">
          All contests
        </Link>
      </p>
      <h1 ref={heading} tabIndex={-1}>
        {data.title}
      </h1>
      <p>
        {localWhen(data.start)}, {lengthWords(data)}, {problemCount(data.count)}: {data.difficulties.join(', ')}
      </p>
      <p className="sr" role="status">
        {said}
      </p>
      {error && <p role="status">Could not refresh. Trying again.</p>}

      {state !== 'ended' && <Countdown key={state} to={state === 'before' ? data.start : data.end} clock={clock} onTick={check} label={state === 'before' ? 'Starts in' : 'Time left'} />}
      {state !== 'ended' && <Entry data={data} onJoin={() => setJoining(true)} />}
      {entry && state !== 'before' && (
        <p className="cmine">
          {state === 'ended' ? 'Your result' : 'You have'}: <b>{entry.points} points</b>
          {entry.seconds !== null && <>, time {hms(entry.seconds)}</>}
        </p>
      )}
      {/* also for somebody who comes late; once in, the problems matter more */}
      {(state === 'before' || (state === 'running' && !entry)) && <Rules penaltySeconds={data.penaltySeconds} />}

      {state === 'ended' && <PrivateRun api={api} id={id} data={data} clock={clock} onTick={check} onStarted={reload} />}
      {problems && (
        <>
          <h2 className="ch">Problems</h2>
          <ContestProblems problems={problems} run={privately ? 'virtual' : 'live'} to={(p) => (state === 'running' || privately ? `/contest/${id}/${p.slug}` : `/problems/${p.slug}`)} work={(p) => (left?.has(p.slug) ? `/contest/${id}/${p.slug}` : null)} />
        </>
      )}
      {state !== 'before' && <Ranking api={api} id={id} count={data.count} changed={`${state} ${entry?.name}`} />}
      {joining && <JoinDialog send={(name) => api.join(id, name)} onJoined={joined} onClose={() => setJoining(false)} />}
    </div>
  )
}
