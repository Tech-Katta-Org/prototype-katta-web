import { useMemo } from 'react'
import { Link } from '../router.js'
import { useAuth } from '../auth.jsx'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { SECTIONS, lessonPath } from '../learn/sections.js'
import { splitTitle } from '../learn/order.js'
import { startedSlugs } from '../problem/local.js'
import { prefetchProblemPage } from '../problem/lazy.js'
import { continueItem, dailyProblem, hasAnyProgress, nextToRead, nextToSolve, progressLine, recentPasses, relativeTime, startHere } from '../dashboard.js'
import { statusOf } from '../problemList.js'
import { Loading, ErrorBox, EmptyState, StatusMark, DifficultyChip, HldMark, LldMark } from '../ui.jsx'
import { PathCards } from '../side/PathCards.jsx'
import { SideColumn } from '../side/SideColumn.jsx'
import { useSideData } from '../side/useSideData.js'

// One tile: mono kicker, bold title, muted line, and a tick (done) or an arrow (next). A link, so the whole tile is the target.
const Tile = ({ to, kicker, title, line, done }) => (
  <li>
    <Link to={to} className="tile">
      <span className="mono tile-k">{kicker}</span>
      <b>{title}</b>
      <small className="muted">{line}</small>
      <span className="tile-end" aria-hidden="true">{done ? '✓' : '→'}</span>
    </Link>
  </li>
)

const articleTile = (info) => (
  <Tile key={info.article.slug} to={lessonPath(info.article)} kicker={`${SECTIONS.find((s) => s.id === info.section).name} · ${info.no}`} title={splitTitle(info.article.title)[0]} line={info.article.dek} />
)
const problemTile = (p, line) => (
  <Tile key={p.slug} to={`/problems/${encodeURIComponent(p.slug)}`} kicker={`${p.difficulty.charAt(0).toUpperCase()}${p.difficulty.slice(1)} · ${String(p.number).padStart(2, '0')}`} title={p.title} line={line || (p.topics || []).join(' · ')} />
)

const problemPath = (p) => `/problems/${encodeURIComponent(p.slug)}`

// A big card of the feed: a kicker, a title, a line, and a call to action. A link, so the whole card is the target.
const Feature = ({ to, kicker, title, line, extra, cta, onPointerEnter }) => (
  <Link to={to} className="feature" onPointerEnter={onPointerEnter}>
    <span className="mono tile-k">{kicker}</span>
    <b>{title}</b>
    {line && <small className="muted">{line}</small>}
    {extra}
    <span className="feature-cta">{cta} <i aria-hidden="true">→</i></span>
  </Link>
)

// "Continue where you left off" (dashboard.js continueItem): the latest unfinished problem or the next article on the same path; a new reader is shown where to start
const ContinueCard = ({ item }) => {
  if (!item) {
    return <div className="feature done"><span className="mono tile-k">Continue</span><b>You have read and solved everything.</b><small className="muted">New articles and problems are added often.</small></div>
  }
  if (item.kind === 'problem') {
    const p = item.problem
    return <Feature to={problemPath(p)} kicker={item.fresh ? 'Start here' : 'Continue where you left off'} title={p.title} line={item.at ? `Saved ${relativeTime(item.at)}` : item.fresh ? 'The first problem' : 'Saved on this device'} extra={<DifficultyChip difficulty={p.difficulty} />} cta={item.fresh ? 'Open the canvas' : 'Continue designing'} />
  }
  const a = item.info.article
  const section = SECTIONS.find((s) => s.id === item.info.section).name
  return <Feature to={lessonPath(a)} kicker={item.kind === 'start' ? 'Start here' : 'Continue reading'} title={splitTitle(a.title)[0]} line={`${section} · ${item.info.no}${a.dek ? ` · ${a.dek}` : ''}`} cta={item.kind === 'start' ? 'Start reading' : 'Read next'} />
}

// "Today's problem": the same pick for everyone all day (dashboard.js dailyProblem), with the reader's own status mark
const TodayCard = ({ problem, status, accepted, hld, solved }) => (
  <Feature to={problemPath(problem)} kicker="Today's problem" title={problem.title} line={(problem.topics || []).join(' · ')} extra={<span className="feature-meta"><StatusMark status={status} accepted={accepted} />{hld && <HldMark solved={solved} />}{solved && <LldMark />}<DifficultyChip difficulty={problem.difficulty} /></span>} cta="Solve it" onPointerEnter={prefetchProblemPage} />
)

// /home (FRONTEND.md 3.4): a feed in the pattern of a problem site's home page. Main column: continue where you left off and today's problem, study paths with progress bars, up next,
// recent activity. Right column: the solved ring, the streak and a four-month heat map (SideColumn). No 3D (decided on tech.katta.cc for speed and calm) and no animation of its own.
// Data: the shared lists and ticks and one scan of this device's saved work, plus the two reads of useSideData (signed in only), which also give the recent activity.
export const Dashboard = () => {
  const { user, status } = useAuth()
  const { articles, problems, learn } = useContent()
  const { progress } = useProgress()
  const side = useSideData(user ? user.id : null)
  const started = useMemo(() => startedSlugs(user ? user.id : null), [user])

  const line = useMemo(() => progressLine(learn, progress.articles, problems.data, progress.problems), [learn, progress, problems.data])
  const readCount = line.parts.reduce((n, p) => n + p.done, 0)
  const readTotal = line.parts.reduce((n, p) => n + p.total, 0)
  const toRead = useMemo(() => nextToRead(learn, progress.articles, 3), [learn, progress.articles])
  const toSolve = useMemo(() => nextToSolve(problems.data, progress.problems, started, 3), [problems.data, progress.problems, started])
  const fresh = !hasAnyProgress(progress.articles, progress.problems, started)
  const first = useMemo(() => startHere(learn, problems.data), [learn, problems.data])
  const left = useMemo(() => continueItem(learn, progress.articles, problems.data, progress.problems, started), [learn, progress, problems.data, started])
  // the date is read once per visit: a page left open past midnight keeps yesterday's pick until it is reopened, which beats the card changing under the reader
  const today = useMemo(() => dailyProblem(problems.data), [problems.data])
  const ready = articles.data && problems.data
  const recent = recentPasses(side.stats.data && side.stats.data.recent, progress.hldPassed, problems.data, 5, progress.lldPassed)

  return (
    <div className="page dash">
      <div className="dash-main">
        <p className="kicker mono">Home</p>
        <h1 className="headline sm"><span className="thin">Your system design</span><span className="heavy">prep</span></h1>
        <p className="lead">{ready ? `${readCount} of ${readTotal} articles read · ${line.problems.done} of ${line.problems.total} problems solved` : ' '}</p>

        {(articles.error || problems.error) && <ErrorBox error={articles.error || problems.error} onRetry={() => { if (articles.error) articles.retry(); if (problems.error) problems.retry() }} />}
        {!ready && !articles.error && !problems.error && <Loading what="Loading your plan" rows={5} />}

        {ready && (
          <>
            <section className="dash-feature" aria-label="Continue and today's problem">
              <ContinueCard item={left} />
              {today && <TodayCard problem={today} status={statusOf(today.slug, progress.problems, started)} accepted={Boolean(progress.accepted[today.slug])} hld={Boolean(progress.hldPassed[today.slug])} solved={Boolean(progress.lldPassed[today.slug])} />}
            </section>

            <section aria-label="Study paths">
              <h2 className="mono sect-h">Study paths</h2>
              <PathCards learn={learn} articleMap={progress.articles} problems={problems.data} problemMap={progress.problems} grid withProblems weakest={Boolean(user) && readTotal > 0} />
            </section>

            <section className="upnext" aria-label="Up next">
              <h2 className="mono sect-h">Up next</h2>
              {fresh ? (
                <div className="un-row">
                  <h3>Start here</h3>
                  {!first.concept && !first.guide && !first.problem && <EmptyState title="Nothing to start with yet.">Articles and problems will show up here once they are published.</EmptyState>}
                  <ul className="tiles3">
                    {first.concept && articleTile(first.concept)}
                    {first.guide && articleTile(first.guide)}
                    {first.problem && problemTile(first.problem)}
                  </ul>
                </div>
              ) : (
                <>
                  <div className="un-row">
                    <h3>Read</h3>
                    {toRead.length ? <ul className="tiles3">{toRead.map(articleTile)}</ul> : <p className="muted">Everything is read. Well done.</p>}
                  </div>
                  <div className="un-row">
                    <h3>Solve</h3>
                    {toSolve.length ? (
                      <ul className="tiles3">
                        {toSolve.map((t) => problemTile(t.problem, t.continue ? `Continue · ${t.at ? `saved ${relativeTime(t.at)}` : 'on this device'}` : null))}
                      </ul>
                    ) : <p className="muted">Every problem is solved.</p>}
                  </div>
                  {/* Review (the last verdict per problem) waits for the submissions route, so the row is not drawn at all until then */}
                </>
              )}
            </section>
          </>
        )}

        {user && (
          <section className="recent-act" aria-label="Recent activity">
            <h2 className="mono sect-h">Recent activity</h2>
            {side.stats.loading && !side.stats.data && <Loading what="Loading recent activity" rows={3} />}
            {side.stats.error && <ErrorBox error={side.stats.error} onRetry={side.stats.retry} />}
            {side.stats.data && recent.length === 0 && <EmptyState title="Nothing passed yet.">Open a problem and press Submit for HLD; the problems you pass are listed here.</EmptyState>}
            {recent.length > 0 && (
              <ul className="ra-list">
                {recent.map((r) => (
                  <li key={r.key}>
                    <Link to={problemPath(r.problem)} className="ra-row" onPointerEnter={prefetchProblemPage}>
                      <StatusMark status="solved" accepted={r.old} words={r.old || r.solved ? '' : 'HLD done'} />
                      <span className="ra-t">{r.problem.title} {!r.old && (!r.solved || r.hld) && <HldMark solved={r.solved} />}{r.solved && <LldMark />}</span>
                      <DifficultyChip difficulty={r.problem.difficulty} />
                      <time className="muted small" dateTime={r.at}>{relativeTime(r.at)}</time>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
      <SideColumn user={user} status={status} side={side} />
    </div>
  )
}
