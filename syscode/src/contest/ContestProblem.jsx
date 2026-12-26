// Why this page: the normal workspace inside a contest. It decides whether the reader has a run, and hands the workspace that run's source,
// the time left and the way back
import { useCallback, useEffect, useRef, useState } from 'react'
import { account } from '../account.js'
import { useSession } from '../account/session.js'
import { createGaps } from '../backend/gaps.js'
import { Link } from '../Link.jsx'
import { NotFound } from '../pages/NotFound.jsx'
import { Problem } from '../pages/Problem.jsx'
import { WorkContext } from '../problem/work.js'
import { store } from '../progress.js'
import { TopBar } from '../shell/TopBar.jsx'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { contestApi } from './api.js'
import { ContestDrawer } from './ContestDrawer.jsx'
import { holdRun, newerRun, planContest, runPhase } from './clock.js'
import { Countdown } from './Countdown.jsx'
import { leftRun } from './drafts.js'
import { contestSource } from './source.js'
import { useFeed } from './useFeed.js'
import './contest.css'
import './drawer.css'

// Why said once each: a screen reader does not hear the countdown
const SAID = { last: '5 minutes left.', over: 'The contest is over.' }

// Why its own component, keyed by contest, run and problem: one source and one set of editors for each, which no refresh remakes
// `newer` is set while another run is going; `openNewer` switches to it
function Workspace({ id, slug, run, title, data, api, own, clock, check, reload, newer, openNewer }) {
  const back = `/contest/${id}`
  // Why a ref: the source is made once, and the server's word on the HLD changes with each refresh
  const solved = useRef(false)
  // Why not while a newer run is going: `own` may then be that run's state
  if (!newer) solved.current = own?.hld.state === 'solved'
  // Why a ref too: the source asks at each press
  const stale = useRef(false)
  stale.current = Boolean(newer)
  const [source] = useState(() => contestSource({ request: account.request, userId: account.user.id, contest: id, run: run.key, end: run.end, solved: () => solved.current, stale: () => stale.current }))
  const [work] = useState(() => ({
    backend: source,
    // the contest's own state, and the ticks and streak of the rest of the site
    submitted: () => {
      reload()
      store.load()
    },
  }))
  const [phase, setPhase] = useState(() => runPhase(run.end, clock.now()))
  // Why remembered: a page opened in the last minutes must not claim that five are left
  const [opened] = useState(phase)
  const tick = useCallback(() => {
    check()
    setPhase(runPhase(run.end, clock.now()))
  }, [run.end])

  // Why nothing of a newer run: the data then describes that run, not the one on screen
  const state = newer ? null : run.own
  const contest = {
    title,
    // the problem list's drawer, holding this contest's; `data` is there, as a run exists only with problems
    list: (onClose) => <ContestDrawer api={api} id={id} title={data.title} slug={slug} problems={data.problems} kind={run.own} run={state} mine={(state === 'live' ? data.entry : state === 'virtual' ? data.virtual : null)?.points ?? null} onClose={onClose} />,
    back: (
      <Link className="tbtn cback" to={back}>
        Back to the contest
      </Link>
    ),
    time:
      phase === 'over' ? (
        <p className="ccount cended">{SAID.over}</p>
      ) : (
        <Countdown ending to={run.end} clock={clock} onTick={tick} label="Time left" />
      ),
    hldSolved: source.hldSolved,
    // Why a line and a button, not a switch by itself: the reader may be typing. The box is always there, so a screen reader hears it fill
    notice: (
      <div role="status">
        {newer && (
          <p className="cnewer">
            You have a newer virtual contest.
            <button type="button" className="btn" onClick={openNewer}>
              Open it
            </button>
          </p>
        )}
      </div>
    ),
    // Why the half named: HLD and LLD are scored apart
    after: (half) => (
      <p className="cafter">
        <b>{half} solved.</b>
        <Link className="btn" to={back}>
          Back to the contest
        </Link>
      </p>
    ),
  }
  return (
    <>
      <p className="sr" role="status">
        {phase !== opened && SAID[phase]}
      </p>
      <WorkContext.Provider value={work}>
        <Problem slug={slug} contest={contest} />
      </WorkContext.Provider>
    </>
  )
}

// Why one line for every reason there is no workspace: the contest page says the rest and offers the way in
const why = ({ state, entry, signedIn }, found) => {
  if (!account.user || !signedIn) return 'Sign in on the contest page to solve its problems.'
  if (state === 'before') return 'This contest has not started yet.'
  if (!found) return 'This problem is not in this contest.'
  if (state === 'ended') return 'This contest is over.'
  return entry ? null : 'Join the contest to solve its problems.'
}

export function ContestProblem({ slug, id }) {
  const api = contestApi(account.request)
  const { data, error, clock, reload, check } = useFeed(() => api.get(id), planContest, id)
  const { ended } = useSession()
  // Why kept: after the end, a sign-out or a failed refresh the workspace stays as it is, with the reader's work and a Submit that may still count
  const kept = useRef(null)
  const [, setSwitched] = useState(null)
  const problem = data?.problems?.find((p) => p.slug === slug)
  // Why the first run stays (holdRun): another contest or problem remounts this page (App.jsx), which starts afresh
  if (problem && account.user) {
    const found = holdRun(kept.current, data, () => (data.signedIn ? leftRun({ gaps: createGaps(account.user.id), data: { ...data, id }, slug }) : null))
    if (found) kept.current = { ...found, title: problem.title }
  }

  // Why: the API no longer knows this reader, and the sign-in button shows only once the page knows that too
  useEffect(() => {
    if (account.user && !ended && data?.signedIn === false) account.request.end()
  }, [data?.signedIn])

  const run = kept.current
  if (run) {
    const newer = account.user && data ? newerRun(run.key, data) : null
    const openNewer = () => {
      kept.current = { ...newer, title: run.title }
      setSwitched(newer.key)
    }
    return <Workspace key={`${id}/${run.key}/${slug}`} id={id} slug={slug} run={run} title={run.title} data={data} api={api} own={problem?.own[run.own]} clock={clock} check={check} reload={reload} newer={newer} openNewer={openNewer} />
  }

  const unknown = !data && error?.status === 404
  return (
    <>
      {/* Why here: the workspace has its own bar, so the app drew none */}
      <TopBar page={unknown ? 'notFound' : 'contest'} />
      <div className="page">
        {unknown ? (
          <NotFound />
        ) : !data ? (
          error ? (
            <LoadError code={error.status} error={error.error} retry={reload} />
          ) : (
            <Skeleton rows={6} />
          )
        ) : (
          <div className="contest">
            <p>{why(data, problem)}</p>
            <p>
              <Link className="link" to={`/contest/${id}`}>
                Go to the contest
              </Link>
            </p>
          </div>
        )}
      </div>
    </>
  )
}
