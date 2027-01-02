import { useEffect, useMemo, useRef, useState } from 'react'
import { account } from '../account.js'
import { pastRows } from '../backend/benches.js'
import * as backend from '../backend/index.js'
import { localDate } from '../dates.js'
import { Link } from '../Link.jsx'
import { PATH } from '../plan/plan.js'
import { Backup } from '../profile/Backup.jsx'
import { profileStats } from '../profile/stats.js'
import { YearMap } from '../profile/YearMap.jsx'
import '../profile/profile.css'
import { Row, SHORT } from '../problems/Row.jsx'
import { lldOffered } from '../problem/mode.js'
import { halfCounts, halfWords, statusOf, useStore } from '../progress.js'
import { href, isPlaced, markPlaced, onMove, replaceSearch } from '../router.js'
import { Icon } from '../shell/icons.jsx'
import { Tabs } from '../Tabs.jsx'
import { useLoad } from '../useLoad.js'
import { NARROW, useMedia } from '../useMedia.js'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { shownNumber } from '../problems/shown.js'

// Why these ids: the user menu links to them
const TABS = [
  ['recent', 'Recent', 'Nothing solved yet.'],
  ['later', 'Revise later', 'Bookmark a problem to see it here.'],
  ['notes', 'Notes', 'Notes you write on a problem appear here.'],
  ['subs', 'Submissions', 'No submissions yet.'],
]
// an address typed by hand falls back to the first tab
const asksTab = (search) => new URLSearchParams(search).has('tab')
const tabIn = (search) => {
  const asked = new URLSearchParams(search).get('tab')
  return TABS.some(([id]) => id === asked) ? asked : 'recent'
}

// Why the year only when it is not this one: short dates read faster
const when = (at) => {
  const date = new Date(at)
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year })
}

// Why one arc of three parts: each part's length is its share of the problems, its fill the share solved
function Arc({ levels, total }) {
  let from = 0
  return (
    <svg className="arc" viewBox="0 0 120 120" aria-hidden="true">
      {levels.map(([level, done, all]) => {
        const length = (all / total) * 75 - 1.5
        const offset = -from
        from += length + 1.5
        const part = (name, size) => size > 0 && <circle className={name} cx="60" cy="60" r="52" pathLength="100" strokeDasharray={`${size} 100`} strokeDashoffset={offset} />
        return (
          <g key={level}>
            {part(`${level} track`, length)}
            {part(level, (length * done) / all)}
          </g>
        )
      })}
    </svg>
  )
}

// Why a row of its own: a submission has a verdict, in a word and a mark so that it is not colour alone
function Submission({ problem, row }) {
  return (
    <li>
      {/* Why the row's id in the address: the problem page then opens on what was submitted */}
      <Link className="row" to={`/problems/${problem.slug}?${row.kind === 'lld' ? 'mode=code&' : ''}sub=${row.kind}:${encodeURIComponent(row.id)}`}>
        <span className={row.passed ? 'st ok' : 'st hard'}>
          <Icon name={row.passed ? 'check' : 'x'} />
        </span>
        <span className="title">
          {shownNumber(problem)}. {problem.title}
        </span>
        {/* Why none for a design with its code: it is both halves at once */}
        <span className="subkind">{row.kind !== 'design' && row.kind.toUpperCase()}</span>
        <span className={row.passed ? 'verdict easy' : 'verdict hard'}>{row.title}</span>
        <time dateTime={row.createdAt}>{when(row.createdAt)}</time>
      </Link>
    </li>
  )
}

// Why a few first: solving a dozen problems already gives twenty topics, which pushed everything below off the screen
const FEW = 8

// Why one page for progress and the four personal lists: none of them then needs a page of its own
export function Profile() {
  const { status, error, code, problems, progress, activity, marks, streak } = useStore()
  // Why keyed on progress: it changes whenever the store reloads (another tab, a loaded file)
  const records = useLoad(backend.listRecords, progress)
  // Why the last answer is kept: every save in another tab loads again, and the page must not blank and lose focus each time
  const last = useRef(null)
  if (records.status === 'ready') last.current = records.data
  const [tab, setTab] = useState(() => tabIn(location.search))
  const [allTopics, setAllTopics] = useState(false)
  const narrow = useMedia(NARROW)
  // Why a count and not a yes: each arrival asks for the lists once more, and 0 means nothing is owed
  const [seek, setSeek] = useState(() => (asksTab(location.search) && !isPlaced() ? 1 : 0))
  const card = useRef(null)
  // the user menu moves between tabs while the page is open
  useEffect(
    () =>
      onMove((event) => {
        setTab(tabIn(location.search))
        // Why not on Back: the browser puts the reader where they were
        if (event.type !== 'popstate' && asksTab(location.search)) setSeek((n) => n + 1)
      }),
    [],
  )
  const choose = (id) => {
    setTab(id)
    replaceSearch(`${href('/profile')}?tab=${id}`)
    // a tab chosen here is no arrival, so Back must not scroll to it
    markPlaced()
  }

  const stats = useMemo(() => profileStats(problems, progress, activity), [problems, progress, activity])
  // looked up once, so no row searches the whole list
  const bySlug = useMemo(() => new Map(problems.map((p) => [p.slug, p])), [problems])

  // Why read again with the records: a Submit in another tab changes both
  const past = useMemo(() => pastRows(problems.map((p) => p.slug)), [problems, records.data])

  const ready = last.current !== null
  const lld = lldOffered(location.search)
  // Why the list's own count: this page, the list and the plan must say the same numbers
  const counts = halfCounts(problems, progress)

  // Why scrolled by script: on a narrow screen the lists asked for by the address are far down the page
  useEffect(() => {
    if (!seek) return
    // Why given up on a touch or a wheel: a reader who moves first must not be pulled away
    const drop = () => {
      setSeek(0)
      markPlaced()
    }
    addEventListener('touchstart', drop, { passive: true })
    addEventListener('wheel', drop, { passive: true })
    const frame = requestAnimationFrame(() => {
      if (!card.current) return
      if (narrow) card.current.scrollIntoView({ block: 'start' })
      drop()
    })
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('touchstart', drop)
      removeEventListener('wheel', drop)
    }
  }, [seek, ready, status, narrow])

  // Why by hand: scrollIntoView would move the page too, and only the tab line should move
  useEffect(() => {
    const at = card.current?.querySelector('[aria-selected=true]')
    if (!at) return
    const line = at.parentElement
    const inner = at.getBoundingClientRect()
    const outer = line.getBoundingClientRect()
    line.scrollLeft += Math.min(0, inner.left - outer.left) || Math.max(0, inner.right - outer.right)
  }, [tab, ready, status])

  if (status === 'error') return <LoadError error={error} code={code} />
  // a failed refresh keeps what is already on screen
  if (records.status === 'error' && !last.current) return <LoadError {...records} />
  if (status === 'loading') return <Skeleton rows={8} />

  const { notes = {}, submissions: older = [] } = last.current ?? {}
  const submissions = [...past, ...older].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  const noted = problems.filter((p) => notes[p.slug]?.trim())
  const later = problems.filter((p) => marks.has(p.slug))
  // Why notes and bookmarks count too: someone who has them is not a newcomer, and must be able to find them
  const fresh = ready && !stats.solved.length && !stats.attempting && !later.length && !noted.length && !submissions.length
  const first = problems.find((p) => p.number === PATH[0])

  // Why the same Row as the list: status, bookmark and link behave the same everywhere
  const row = (p, tail) => <Row key={p.slug} problem={p} status={statusOf(p.slug, progress)} halves={lld ? halfWords(p.slug, progress) : ''} marked={marks.has(p.slug)} tail={tail} />
  const lists = {
    recent: stats.recent.map((p) => row(p, when(progress.hldPassed[p.slug]))),
    later: later.map((p) => row(p)),
    notes: noted.map((p) => row(p, notes[p.slug].trim().split('\n')[0])),
    // a submission for a problem that is no longer listed has nowhere to lead
    subs: submissions.flatMap((s) => (bySlug.has(s.slug) ? [<Submission key={`${s.slug}-${s.kind}-${s.id}`} problem={bySlug.get(s.slug)} row={s} />] : [])),
  }
  const earned = stats.badges.filter((b) => b.earned).length

  // Why placed by script and not by CSS order: what is read and tabbed must be in the order that is seen
  const main = (
      <div className="pmain">
        {!ready && <Skeleton rows={8} />}
        {fresh && (
          <section className="card newcomer">
            <h2>Nothing here yet</h2>
            <p>After your first Submit this page shows your solved count by difficulty, badges, a year map of your activity, and your recent, saved and noted problems.</p>
            {first && (
              <Link className="btn primary" to={`/problems/${first.slug}`}>
                <Icon name="play" />
                Start with problem {shownNumber(first)}
              </Link>
            )}
          </section>
        )}
        {ready && !fresh && (
          <>
            <div className="pair">
              <section className="card solved" aria-label="Solved">
                <div className="gauge">
                  <Arc levels={stats.levels} total={problems.length} />
                  <p>
                    <b>{stats.solved.length}</b>/{problems.length}
                    <span>{lld ? 'HLD solved' : 'Solved'}</span>
                  </p>
                  <small>{stats.attempting} attempting</small>
                </div>
                <dl>
                  {stats.levels.map(([level, done, all]) => (
                    <div key={level}>
                      <dt className={level}>{SHORT[level]}</dt>
                      <dd>
                        {done}/{all}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section className="card badges">
                <h2>
                  Badges <b>{earned}</b>
                </h2>
                <ul>
                  {stats.badges.map((b) => (
                    <li key={b.id} className={b.earned ? 'got' : undefined}>
                      <Icon name={b.earned ? 'check' : 'clock'} />
                      <b>{b.name}</b>
                      <span>{b.rule}</span>
                      <em>{b.earned ? 'Earned' : `${b.left} to go`}</em>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
            {activity && (
              <section className="card">
                <div className="yearhead">
                  <h2>
                    <b>{activity.totals.submissions}</b> {activity.totals.submissions === 1 ? 'submission' : 'submissions'} in the past year
                  </h2>
                  <p>
                    Active days: <b>{activity.totals.activeDays}</b>
                  </p>
                </div>
                {/* Why keyed by the last day: after midnight the map starts again on the new today */}
                <YearMap key={localDate()} activity={activity} />
              </section>
            )}
            <section className="card listcard" ref={card}>
              <Tabs label="Your lists" panel="profile-pane" value={tab} onChange={choose} tabs={TABS.map(([id, text]) => ({ id, text, count: lists[id].length }))} />
              <div id="profile-pane" role="tabpanel" aria-labelledby={`tab-${tab}`}>
                <ul className={`rows ${tab}`}>{lists[tab].length ? lists[tab] : <li className="empty">{TABS.find(([id]) => id === tab)[2]}</li>}</ul>
              </div>
            </section>
          </>
        )}
      </div>
  )

  return (
    <div className="profile">
      <div className="who">
        {/* Why "You" when signed out: no invented person */}
        <div className="id">
          <span className="face">
            <Icon name="person" />
          </span>
          <h1>{account?.user?.name || 'You'}</h1>
        </div>
        <dl className="facts">
          {[
            ['flame', 'Current streak', `${streak} ${streak === 1 ? 'day' : 'days'}`],
            ['up', 'Longest streak', `${stats.maxStreak} ${stats.maxStreak === 1 ? 'day' : 'days'}`],
            // Why two lines: HLD and LLD are never added into one number
            ...(lld
              ? [
                  ['check', 'HLD solved', `${counts.hld} of ${problems.length}`],
                  ['check', 'LLD solved', `${counts.lld} of ${problems.length}`],
                ]
              : [['check', 'Solved', stats.solved.length]]),
            ['mark', 'Revise later', later.length],
          ].map(([icon, name, value]) => (
            <div key={name}>
              <dt>
                <Icon name={icon} />
                {name}
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {/* Why inside this column when narrow: the topics and the data stay mounted, so an open dialog survives a resize */}
        {narrow && main}
        {stats.topics.length > 0 && (
          <section>
            <h2>Solved by topic</h2>
            <ul className="topiccounts">
              {(allTopics ? stats.topics : stats.topics.slice(0, FEW)).map(([topic, n]) => (
                <li key={topic} className="chip">
                  {topic}
                  <em>×{n}</em>
                </li>
              ))}
            </ul>
            {stats.topics.length > FEW && (
              <button type="button" className="btn" aria-expanded={allTopics} onClick={() => setAllTopics(!allTopics)}>
                {allTopics ? 'Show fewer' : `Show all ${stats.topics.length}`}
              </button>
            )}
          </section>
        )}
        <Backup />
      </div>
      {!narrow && main}
    </div>
  )
}
