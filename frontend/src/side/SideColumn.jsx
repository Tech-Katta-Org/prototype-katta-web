// SideColumn: the right-hand column of the problems list and the dashboard (FRONTEND.md 3.4, 3.7): the solved ring and the streak with a four-month heat map, both fed by
// useSideData. Signed out it is one card inviting a sign-in. On a phone the column becomes a compact strip above the page's main column (CSS, side.css).
import { useMemo } from 'react'
import { Link } from '../router.js'
import { requestSignIn } from '../shell/AccountControl.jsx'
import { Loading, ErrorBox } from '../ui.jsx'
import { Heatmap } from '../profile/Heatmap.jsx'
import { SolvedRing } from '../profile/SolvedRing.jsx'
import { MINI_WEEKS, recentWindow } from '../profile/heatmap.js'

const ProgressCard = ({ stats }) => (
  <section className="side-card side-progress" aria-label="Your solved problems">
    <h2 className="mono sect-h">Solved</h2>
    {stats.loading && !stats.data && <Loading what="Loading your progress" rows={3} />}
    {stats.error && <ErrorBox error={stats.error} onRetry={stats.retry} />}
    {stats.data && <SolvedRing solved={stats.data.solved} attempting={stats.data.attempting} acceptance={stats.data.acceptance} />}
  </section>
)

// The streak and the mini map. Why the days come from the same answer as the profile's map and are only cut to the last 16 weeks here: no second request, and the numbers agree with the profile page.
const StreakCard = ({ activity }) => {
  const a = activity.data
  const range = useMemo(() => (a ? recentWindow(a) : null), [a])
  return (
    <section className="side-card side-streak" aria-label="Your streak" aria-busy={activity.loading}>
      <h2 className="mono sect-h">Streak</h2>
      {activity.loading && !a && <Loading what="Loading your calendar" rows={3} />}
      {activity.error && <ErrorBox error={activity.error} onRetry={activity.retry} />}
      {a && (
        <>
          <p className="side-streak-line">
            <b>{a.totals.currentStreak}</b>
            <span>day streak</span>
            <span className="muted small side-longest">Longest {a.totals.maxStreak}</span>
          </p>
          <Heatmap window={range} days={a.days} mini />
          <p className="muted small side-note">
            Last {MINI_WEEKS} weeks.{' '}
            {a.totals.submissions === 0 ? 'No submissions yet.' : <Link to="/profile">Full calendar</Link>}
          </p>
        </>
      )}
    </section>
  )
}

const SignInCard = () => (
  <section className="side-card side-signin" aria-label="Sign in">
    <h2 className="mono sect-h">Your progress</h2>
    <p className="muted">Sign in to see what you have solved, keep a streak and pick up where you left off.</p>
    <button type="button" className="btn primary" onClick={requestSignIn}>Sign in</button>
  </section>
)

export const SideColumn = ({ user, status, side }) => (
  <aside className="side-col" aria-label="Your progress">
    {user ? (
      <>
        <ProgressCard stats={side.stats} />
        <StreakCard activity={side.activity} />
      </>
    ) : status !== 'loading' && <SignInCard />}
  </aside>
)
