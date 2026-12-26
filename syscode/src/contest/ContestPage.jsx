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
import { ContestHead } from './ContestHead.jsx'
import { leftRun } from './drafts.js'
import { JoinDialog } from './Join.jsx'
import { PrivateRun } from './PrivateRun.jsx'
import { ProblemsCard } from './ProblemsCard.jsx'
import { RankingCard } from './RankingCard.jsx'
import { Rules } from './Rules.jsx'
import { useFeed } from './useFeed.js'
import { hms } from './words.js'
import './contest.css'
import './page.css'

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

// Why focus and not only scroll: a keyboard or screen reader user must land there too
function toPrivate() {
  const title = document.getElementById('private')
  title?.scrollIntoView({ block: 'start' })
  title?.focus({ preventScroll: true })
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

  // Why once, and after the data: "Virtual contest" elsewhere links to #private, which exists only when the contest is drawn
  const jumped = useRef(false)
  useEffect(() => {
    if (!data || jumped.current || location.hash !== '#private') return
    jumped.current = true
    toPrivate()
  }, [data])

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
  // one countdown in the head: the contest's own, or the running private run's
  const count = state === 'before' ? { to: data.start, label: 'Starts in' } : state === 'running' ? { to: data.end, label: 'Time left' } : privately ? { to: data.virtual.endsAt, label: 'Time left' } : null
  const action =
    state !== 'ended' ? (
      <Entry data={data} onJoin={() => setJoining(true)} />
    ) : (
      <button type="button" className="btn primary" onClick={toPrivate}>
        {privately ? 'Your virtual contest' : 'Virtual contest'}
      </button>
    )
  const card = <ProblemsCard data={data} problems={problems} run={privately ? 'virtual' : 'live'} to={(p) => (state === 'running' || privately ? `/contest/${id}/${p.slug}` : `/problems/${p.slug}`)} work={(p) => (left?.has(p.slug) ? `/contest/${id}/${p.slug}` : null)} />
  // also for somebody who comes late; once in, the problems matter more
  const rules = (state === 'before' || (state === 'running' && !entry)) && <Rules penaltySeconds={data.penaltySeconds} />
  const result = entry && state !== 'before' && (
    <p className="cmine">
      {state === 'ended' ? 'Your result' : 'You have'}: <b>{entry.points} points</b>
      {entry.seconds !== null && <>, time {hms(entry.seconds)}</>}
    </p>
  )
  return (
    <div className="contest wide">
      <ContestHead
        id={id}
        contest={data}
        heading={heading}
        count={count}
        clock={clock}
        onTick={check}
        action={
          <>
            {action}
            {result}
          </>
        }
      />
      <p className="sr" role="status">
        {said}
      </p>
      {error && <p role="status">Could not refresh. Trying again.</p>}

      {/* Why two layouts: once there are problems they are the page's subject and get the wide column; before, the rules do */}
      {problems ? (
        <div className="ccols">
          <div className="cmain">
            {card}
            {state === 'ended' && <PrivateRun api={api} id={id} data={data} onStarted={reload} />}
            {rules}
          </div>
          <div className="cside">{state !== 'before' && <RankingCard api={api} id={id} changed={`${state} ${entry?.name}`} />}</div>
        </div>
      ) : (
        // Why the card first in the page: it holds nothing to focus, and a phone shows it above the long rules
        <div className="ccols">
          <div className="cside">
            {card}
            {state !== 'before' && <RankingCard api={api} id={id} changed={`${state} ${entry?.name}`} />}
          </div>
          <div className="cmain">{rules}</div>
        </div>
      )}
      {joining && <JoinDialog send={(name) => api.join(id, name)} onJoined={joined} onClose={() => setJoining(false)} />}
    </div>
  )
}
