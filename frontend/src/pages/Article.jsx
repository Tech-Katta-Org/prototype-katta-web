import { useEffect, useMemo, useState } from 'react'
import { useAsync, errorText } from '../hooks.js'
import * as api from '../api.js'
import { Link, navigate } from '../router.js'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { Blocks } from '../Blocks.jsx'
import { Loading, ErrorBox } from '../ui.jsx'
import { lessonPath, sectionById, sectionForType, sectionPath } from '../learn/sections.js'
import { headingIds, problemForArticle, splitTitle } from '../learn/order.js'
import { videoUrl } from '../learn/videos.js'
import { useActiveHeading, useReadingLine } from '../learn/hooks.js'
import { LessonBar } from '../learn/LessonBar.jsx'
import { NotFound } from './NotFound.jsx'

// "On this page": the h2s as links. Used in the sticky rail (wide) and in the <details> (narrow); the current heading is marked.
// A plain scrollIntoView with the router untouched, because the hash is not an address of ours.
const Contents = ({ ids, sections, active }) => (
  <ol className="toc">
    {sections.map((s, i) => (
      <li key={ids[i]}>
        <a href={`#${ids[i]}`} aria-current={ids[i] === active ? 'true' : undefined} onClick={(e) => { e.preventDefault(); document.getElementById(ids[i])?.scrollIntoView({ block: 'start' }) }}>{s.heading}</a>
      </li>
    ))}
  </ol>
)

// Links to other lessons by slug, titled from the shared list; a slug the list does not hold (it failed to load) goes through
// the old /articles address, which redirects once the list is there, so the link is never dead.
const LessonLinks = ({ label, slugs, learn }) =>
  slugs.length === 0 ? null : (
    <div className="rel">
      <h3>{label}</h3>
      <ul>
        {slugs.map((s) => {
          const info = learn.bySlug.get(s)
          return <li key={s}><Link to={info ? lessonPath(info.article) : `/articles/${encodeURIComponent(s)}`}>{info ? info.article.title : s}</Link></li>
        })}
      </ul>
    </div>
  )

// The article page (FRONTEND.md 3.6): reading line, title card, video slot, body, contents rail, lesson bar, footer links.
export const Article = ({ section, slug }) => {
  const { data, error, loading, retry } = useAsync(() => api.getArticle(slug), [slug])
  const { learn, problems } = useContent()
  const { progress, setLocal } = useProgress()
  const [problem, setProblem] = useState('')
  const a = data ? data.article : null
  const sections = a ? a.sections : []
  const ids = useMemo(() => headingIds(sections), [sections])
  const active = useActiveHeading(ids)
  const lineRef = useReadingLine(slug)
  const problemSlug = useMemo(() => (a && problems.data ? problemForArticle(a, problems.data.map((p) => p.slug)) : null), [a, problems.data])

  // an article opened under the wrong section (a hand-typed address) moves to its own, so the sidebar and the address agree
  const home = a ? sectionForType(a.type) : null
  useEffect(() => {
    if (a && home && home !== section) navigate(lessonPath(a), { replace: true })
  }, [a, home, section])

  if (loading && !data) return <div className="page narrow"><Loading what="Loading the article" rows={8} /></div>
  if (error && error.status === 404) return <NotFound what="article" to="/learn" toLabel="Browse all articles" />
  if (error) return <div className="page narrow"><ErrorBox error={error} onRetry={retry} /></div>

  const info = learn.bySlug.get(slug) || null
  const meta = sectionById(sectionForType(a.type)) || sectionById(section)
  const [head, rest] = splitTitle(a.title)
  const read = Boolean(progress.articles[slug])
  const video = videoUrl(slug)
  const groupItems = info ? (learn.sections.get(info.section) || []).find((g) => g.key === info.groupKey)?.items || [] : []

  // undo of the tick: the old "Read (undo)" button, now small text beside the done mark
  const unmark = async () => {
    setProblem('')
    try {
      await api.deleteProgress('articles', slug)
      setLocal('articles', slug, null)
    } catch (err) {
      setProblem(errorText(err))
    }
  }

  return (
    <>
      <div className="reading-line" aria-hidden="true"><i ref={lineRef} /></div>
      <div className="page article-page" style={{ '--acc': `var(--${meta.colour})` }}>
        <article className="article">
          <header className="title-card">
            <nav className="crumbs mono" aria-label="Breadcrumb">
              <Link to="/learn">Learn</Link><span aria-hidden="true">/</span><Link to={sectionPath(meta.id)}>{meta.name}</Link>
            </nav>
            {info && <p className="kicker mono">{info.no}</p>}
            <h1 className="headline">
              {rest ? <><span className="thin">{head}</span><br /><span className="heavy">{rest}</span></> : <span className="heavy">{head}</span>}
            </h1>
            <p className="lead">{a.dek}</p>
            <p className="meta mono">
              {a.readingMinutes} min read · Updated {a.updated}
              {read && <span className="done-mark"> · <span className="tk" role="img" aria-label="Done">✓</span> Done <button type="button" className="linklike" onClick={unmark}>Mark unread</button></span>}
            </p>
            {problem && <p className="error small" role="alert">{problem}</p>}
            {problemSlug && (
              <p className="title-actions"><Link className="btn primary" to={`/problems/${encodeURIComponent(problemSlug)}`}>Solve it on the canvas <span aria-hidden="true">→</span></Link></p>
            )}
          </header>

          {video && (
            <div className="video-slot">
              <iframe src={video} title={`Video: ${a.title}`} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen />
            </div>
          )}

          {sections.length > 2 && (
            <details className="toc-fold">
              <summary>On this page</summary>
              <Contents ids={ids} sections={sections} active={active} />
            </details>
          )}

          <p className="scenario">{a.scenario}</p>
          {sections.map((s, i) => (
            <section key={ids[i]}>
              <h2 id={ids[i]}>{s.heading}</h2>
              <Blocks blocks={s.blocks} />
            </section>
          ))}
          {a.takeaways.length > 0 && (
            <section>
              <h2>Takeaways</h2>
              <ul>{a.takeaways.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </section>
          )}
          {a.onTheCloud.length > 0 && (
            <section>
              <h2>On the cloud</h2>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Need</th><th>AWS</th><th>Google Cloud</th><th>Azure</th><th>Note</th></tr></thead>
                  <tbody>
                    {a.onTheCloud.map((r, i) => (
                      <tr key={i}><td>{r.need}</td><td>{r.aws}</td><td>{r.gcp}</td><td>{r.azure}</td><td>{r.note}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {a.sources.length > 0 && (
            <aside className="sources muted">
              <h2>Sources</h2>
              <ul>
                {a.sources.map((s, i) => (
                  <li key={i}>
                    {/* sources are https links from our own content; noopener keeps the opened page from reaching this one */}
                    <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>
                  </li>
                ))}
              </ul>
            </aside>
          )}

          <footer className="article-foot">
            <LessonLinks label="Read before" slugs={a.related.before} learn={learn} />
            <LessonLinks label="Read next" slugs={a.related.next} learn={learn} />
            {info && (info.prev || info.next) && (
              <div className="pn">
                {info.prev ? <Link className="pn-card" to={lessonPath(info.prev.article)}><small className="mono">‹ Previous</small><b>{info.prev.article.title}</b></Link> : <span />}
                {info.next ? <Link className="pn-card next" to={lessonPath(info.next.article)}><small className="mono">Next ›</small><b>{info.next.article.title}</b></Link> : <span />}
              </div>
            )}
          </footer>
        </article>

        {/* the rail only exists from 1100 px (CSS); below it the contents fold above the body */}
        <aside className="article-rail" aria-label="Around this article">
          {sections.length > 0 && (
            <nav aria-label="On this page">
              <h3 className="mono">On this page</h3>
              <Contents ids={ids} sections={sections} active={active} />
            </nav>
          )}
          {a.related.next.length > 0 && (
            <div className="rail-next">
              <h3 className="mono">Read next</h3>
              <ul>
                {a.related.next.map((s) => {
                  const r = learn.bySlug.get(s)
                  return <li key={s}><Link to={r ? lessonPath(r.article) : `/articles/${encodeURIComponent(s)}`}>{r ? r.article.title : s}</Link></li>
                })}
              </ul>
            </div>
          )}
        </aside>
      </div>
      {info && <LessonBar info={info} groupItems={groupItems} />}
    </>
  )
}
