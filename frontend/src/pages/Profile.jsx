// Profile (/profile, FRONTEND.md 3.10): the reader's own page, laid out as two columns: who they are and their progress on the left; the solved ring,
// the submission calendar and the recent accepted submissions on the right. On a phone the columns stack.
// Data: two reads of its own (the summary and the calendar, so a failing one leaves the other panel working) plus the shared lists and ticks the sidebar uses.
import { useEffect, useMemo, useState } from 'react'
import * as api from '../api.js'
import { useAuth } from '../auth.jsx'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { useAsync } from '../hooks.js'
import { Link } from '../router.js'
import { recentPasses, relativeTime } from '../dashboard.js'
import { requestSignIn } from '../shell/AccountControl.jsx'
import { PLACES, problemTally, sectionTallies } from '../shell/places.js'
import { Loading, ErrorBox, EmptyState, DifficultyChip, HldMark, LldMark } from '../ui.jsx'
import { Heatmap } from '../profile/Heatmap.jsx'
import { SolvedRing } from '../profile/SolvedRing.jsx'
import { browserTimeZone, joinedText, totalsText, yearOptions } from '../profile/heatmap.js'

// Who they are: the Google picture (or their initial), the name and when they joined. `joinedAt` comes with the summary, so it fills in a moment after the card.
const UserCard = ({ user, joinedAt }) => {
  const name = user.name || user.email
  return (
    <section className="pf-card pf-user" aria-label="You">
      {user.picture
        ? <img className="pf-avatar" src={user.picture} alt="" referrerPolicy="no-referrer" />
        : <span className="pf-avatar initial" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>}
      <h1 className="pf-name">{name}</h1>
      <p className="muted small">{joinedAt ? joinedText(joinedAt) : ' '}</p>
      <Link to="/account" className="btn sm">Account settings</Link>
    </section>
  )
}

// The "Progress" list: read / total per article section and solved / total problems, from the lists and ticks every page already shares (no request of its own).
const ProgressList = () => {
  const { articles, problems } = useContent()
  const { progress } = useProgress()
  const tallies = useMemo(() => sectionTallies(articles.data, progress.articles), [articles.data, progress.articles])
  const solved = useMemo(() => problemTally(problems.data, progress.problems), [problems.data, progress.problems])
  const ready = articles.data && problems.data
  return (
    <section className="pf-card" aria-label="Progress">
      <h2 className="mono sect-h">Progress</h2>
      {!ready && !articles.error && !problems.error && <Loading what="Loading progress" rows={4} />}
      {(articles.error || problems.error) && <ErrorBox error={articles.error || problems.error} onRetry={() => { if (articles.error) articles.retry(); if (problems.error) problems.retry() }} />}
      {ready && (
        <ul className="pf-list">
          {PLACES.filter((p) => p.section || p.id === 'problems').map((p) => {
            const t = p.section ? tallies[p.id] : solved
            return (
              <li key={p.id}>
                <Link to={p.path} className="pf-row">
                  <i className="sq" style={{ '--c': `var(--${p.colour})` }} aria-hidden="true" />
                  <span>{p.section ? p.name : 'Problems solved'}</span>
                  <b className="mono">{t.done}<span className="muted">/{t.total}</span></b>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

// The solved panel: the ring, the difficulty counts and the acceptance rate
const SolvedPanel = ({ stats }) => (
  <section className="pf-card" aria-label="Solved problems">
    <h2 className="mono sect-h">Solved</h2>
    {stats.loading && !stats.data && <Loading what="Loading your stats" rows={3} />}
    {stats.error && <ErrorBox error={stats.error} onRetry={stats.retry} />}
    {stats.data && <SolvedRing solved={stats.data.solved} attempting={stats.data.attempting} acceptance={stats.data.acceptance} />}
  </section>
)

// The calendar panel: the totals line and the three numbers over the map, a year selector, and the map. An empty year is still drawn (so the layout
// does not jump) with a line that says so.
const CalendarPanel = ({ activity, year, setYear, options }) => {
  const a = activity.data
  return (
    <section className="pf-card" aria-label="Submission calendar" aria-busy={activity.loading}>
      <div className="pf-cal-head">
        <h2 className="pf-cal-title">{a ? totalsText(a.totals, year) : 'Submissions'}</h2>
        <label className="pf-year">
          <span className="sr-only">Year</span>
          <select value={year} onChange={(e) => setYear(e.target.value)}>
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      </div>
      {activity.loading && !a && <Loading what="Loading your calendar" rows={4} />}
      {activity.error && <ErrorBox error={activity.error} onRetry={activity.retry} />}
      {a && (
        <div className={activity.loading ? 'pf-dim' : undefined}>
          <p className="pf-totals small">
            <span>Active days: <b>{a.totals.activeDays}</b></span>
            <span>Max streak: <b>{a.totals.maxStreak}</b></span>
            {year === '' && <span>Current streak: <b>{a.totals.currentStreak}</b></span>}
          </p>
          <Heatmap window={a} days={a.days} />
          {a.totals.submissions === 0 && <p className="muted small pf-quiet">No submissions {year ? `in ${year}` : 'yet'}. <Link to="/problems">Pick a problem</Link> and press Submit to light up the first square.</p>}
        </div>
      )}
    </section>
  )
}

// Both judges' passes in one list (dashboard.js recentPasses), each row saying which: "HLD done" is this judge's, the other words are the old one's
const RecentPanel = ({ stats }) => {
  const { problems } = useContent()
  const { progress } = useProgress()
  const rows = useMemo(() => recentPasses(stats.data && stats.data.recent, progress.hldPassed, problems.data, 10, progress.lldPassed), [stats.data, progress.hldPassed, progress.lldPassed, problems.data])
  return (
    <section className="pf-card" aria-label="Recent passes">
      <h2 className="mono sect-h">Recent passes</h2>
      {stats.loading && !stats.data && <Loading what="Loading recent submissions" rows={3} />}
      {stats.error && <ErrorBox error={stats.error} onRetry={stats.retry} />}
      {stats.data && rows.length === 0 && (
        <EmptyState title="Nothing passed yet.">
          <Link to="/problems">Pick a problem</Link> and press Submit for HLD; the problems you pass are listed here.
        </EmptyState>
      )}
      {rows.length > 0 && (
        <ul className="pf-recent">
          {rows.map((r) => (
            <li key={r.key}>
              <Link to={`/problems/${encodeURIComponent(r.problem.slug)}`} className="pf-row">
                <span className="pf-recent-t">{r.problem.title} {r.old ? <span className="muted small">Accepted (old judge)</span> : (!r.solved || r.hld) && <HldMark solved={r.solved} />}{r.solved && <LldMark />}</span>
                <DifficultyChip difficulty={r.problem.difficulty} />
                <time className="muted small" dateTime={r.at}>{relativeTime(r.at)}</time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const ProfileBody = ({ user }) => {
  // the browser's zone is read once: the API groups the days by it, so the map shows the reader's own days
  const tz = useMemo(() => browserTimeZone(), [])
  const [year, setYear] = useState('')
  const stats = useAsync(() => api.getProfileStats(), [user.id])
  const activity = useAsync(() => api.getActivity({ year, tz }), [user.id, year, tz])
  const options = useMemo(() => yearOptions({ joinedAt: stats.data && stats.data.user.joinedAt }), [stats.data])

  return (
    <div className="page pf">
      <aside className="pf-left">
        <UserCard user={user} joinedAt={stats.data && stats.data.user.joinedAt} />
        <ProgressList />
      </aside>
      <div className="pf-right">
        <SolvedPanel stats={stats} />
        <CalendarPanel activity={activity} year={year} setYear={setYear} options={options} />
        <RecentPanel stats={stats} />
      </div>
    </div>
  )
}

export const Profile = () => {
  const { status, user } = useAuth()
  // Why open the sign-in panel by itself: the page is the reader's own, so signed out the one useful thing is to sign in (the account menu's panel listens for this)
  useEffect(() => {
    if (status === 'out') requestSignIn()
  }, [status])
  if (status === 'loading') return <div className="page narrow"><Loading what="Loading your profile" rows={5} /></div>
  if (!user) {
    return (
      <div className="page narrow">
        <h1>Profile</h1>
        <p>Sign in to see your profile, your solved problems and your submission calendar.</p>
        <button type="button" className="btn primary" onClick={requestSignIn}>Sign in</button>
      </div>
    )
  }
  return <ProfileBody user={user} />
}
