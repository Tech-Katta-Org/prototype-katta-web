import { useMemo } from 'react'
import { Link, setHash, useHash } from '../router.js'
import { useAuth } from '../auth.jsx'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { requestSignIn } from '../shell/AccountControl.jsx'
import { SECTIONS, lessonPath } from '../learn/sections.js'
import { splitTitle } from '../learn/order.js'
import { startedSlugs } from '../problem/local.js'
import { TABS, hasAnyProgress, nextToRead, nextToSolve, progressLine, relativeTime, startHere, tabFromHash } from '../dashboard.js'
import { Loading, ErrorBox, EmptyState } from '../ui.jsx'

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

// /home (FRONTEND.md 3.4): no 3D and no animation (decided on tech.katta.cc for speed and calm), no streaks, no charts.
// Everything comes from the shared lists, the shared progress and one scan of this device's saved work: no request of its own.
export const Dashboard = () => {
  const { user, status } = useAuth()
  const { articles, problems, learn } = useContent()
  const { progress } = useProgress()
  const hash = useHash()
  const tab = tabFromHash(hash)
  const started = useMemo(() => startedSlugs(user ? user.id : null), [user])

  const line = useMemo(() => progressLine(learn, progress.articles, problems.data, progress.problems), [learn, progress, problems.data])
  const readCount = line.parts.reduce((n, p) => n + p.done, 0)
  const readTotal = line.parts.reduce((n, p) => n + p.total, 0)
  const toRead = useMemo(() => nextToRead(learn, progress.articles, 3), [learn, progress.articles])
  const toSolve = useMemo(() => nextToSolve(problems.data, progress.problems, started, 3), [problems.data, progress.problems, started])
  const fresh = !hasAnyProgress(progress.articles, progress.problems, started)
  const first = useMemo(() => startHere(learn, problems.data), [learn, problems.data])
  const ready = articles.data && problems.data

  return (
    <div className="page">
      <p className="kicker mono">Home</p>
      <h1 className="headline"><span className="thin">Your system design</span><br /><span className="heavy">prep</span></h1>
      <p className="lead">{ready ? `${readCount} of ${readTotal} articles read · ${line.problems.done} of ${line.problems.total} problems solved` : ' '}</p>

      <section className="progress-line" aria-label="Your progress">
        <div className="pbar" aria-hidden="true">
          {[...line.parts, { id: 'problems', done: line.problems.done, total: line.problems.total }].map((p) => (
            <i key={p.id} style={{ '--w': p.total ? p.done / p.total : 0 }} />
          ))}
        </div>
        {user ? (
          <p className="small muted">
            {line.parts.map((p) => `${p.done} of ${p.total} ${p.name.toLowerCase()}`).join(' · ')} · {line.problems.done} of {line.problems.total} problems
            {line.weakest && readTotal > 0 && <> · <strong>Weakest: {line.weakest.name}</strong></>}
            {/* the profile holds the calendar and the solved ring, which this page deliberately leaves out (no charts here) */}
            {' · '}<Link to="/profile">Your profile →</Link>
          </p>
        ) : (
          <p className="small muted">Track your progress. {status !== 'loading' && <button type="button" className="linklike" onClick={requestSignIn}>Sign in</button>}</p>
        )}
      </section>

      {(articles.error || problems.error) && <ErrorBox error={articles.error || problems.error} onRetry={() => { if (articles.error) articles.retry(); if (problems.error) problems.retry() }} />}
      {!ready && !articles.error && !problems.error && <Loading what="Loading your plan" rows={5} />}

      {ready && (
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
      )}

      {ready && (
        <section className="everything" aria-label="Everything">
          <h2 className="mono sect-h">Everything</h2>
          <div className="tabs-row" role="group" aria-label="Show">
            {TABS.map((t) => {
              const count = t.id === 'problems' ? problems.data.length : line.parts.find((p) => p.id === t.id).total
              return (
                <button type="button" key={t.id} aria-pressed={t.id === tab} className="tabbtn" onClick={() => setHash(t.id)}>
                  {t.name}<span className="mono">{count}</span>
                </button>
              )
            })}
          </div>
          <div>
            {tab === 'problems'
              ? ['easy', 'medium', 'hard'].map((d) => {
                  const items = problems.data.filter((p) => p.difficulty === d)
                  return items.length === 0 ? null : (
                    <div key={d} className="all-group">
                      <h3 className="mono">{d}</h3>
                      <ul className="grid-cards">
                        {items.map((p) => {
                          const s = progress.problems[p.slug] && progress.problems[p.slug].status
                          return <Tile key={p.slug} to={`/problems/${encodeURIComponent(p.slug)}`} kicker={`${String(p.number).padStart(2, '0')}`} title={p.title} line={(p.topics || []).join(' · ')} done={s === 'solved'} />
                        })}
                      </ul>
                    </div>
                  )
                })
              : (learn.sections.get(tab) || []).map((g) => (
                  <div key={g.key} className="all-group">
                    {(learn.sections.get(tab) || []).length > 1 && <h3 className="mono">{g.label}</h3>}
                    <ul className="grid-cards">
                      {g.items.map((info) => (
                        <Tile key={info.article.slug} to={lessonPath(info.article)} kicker={info.no} title={splitTitle(info.article.title)[0]} line={info.article.dek} done={Boolean(progress.articles[info.article.slug])} />
                      ))}
                    </ul>
                  </div>
                ))}
          </div>
        </section>
      )}
    </div>
  )
}
