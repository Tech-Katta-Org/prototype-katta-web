import { useEffect, useMemo, useState } from 'react'
import { useAsync, errorText } from '../hooks.js'
import * as api from '../api.js'
import { Link, navigate } from '../router.js'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { ArticleBlocks } from '../learn/ArticleBlocks.jsx'
import { inline } from '../learn/inline.jsx'
import { Loading, ErrorBox } from '../ui.jsx'
import { lessonPath, sectionById, sectionOf, sectionPath } from '../learn/sections.js'
import { headingIds, problemForArticle, splitTitle } from '../learn/order.js'
import { videoUrl } from '../learn/videos.js'
import { useActiveHeading, useReadingLine } from '../learn/hooks.js'
import { LessonBar, useLessonActions } from '../learn/LessonBar.jsx'
import { requestSignIn } from '../shell/AccountControl.jsx'
import { usedIn } from '../learn/usedIn.js'
import { NotFound } from './NotFound.jsx'
import { uiScale } from '../scale.js'

// "On this page": the h2s as links, in the sticky rail (wide) and the <details> (narrow); the current heading is marked "on".
// The jump scrolls to just under the header (90 design px, so a little more than the header, scaled with the page) and leaves the router alone, because the hash is not an address of ours.
const jump = (id) => (e) => {
  e.preventDefault()
  const el = document.getElementById(id)
  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90 * uiScale(), behavior: 'smooth' })
}
const Contents = ({ ids, headings, active, rail }) => (
  <ol>
    {headings.map((h, i) => (
      <li key={ids[i]}>
        <a href={`#${ids[i]}`} className={rail && ids[i] === active ? 'on' : undefined} onClick={jump(ids[i])}>{inline(h.replace(/^\d+\.\s*/, ''))}</a>
      </li>
    ))}
  </ol>
)

// What a signed-out reader of a paid article sees (tech.katta.cc's public part, tech-katta-context 52): the first paragraphs fading out, the
// names of the sections dimmed with a lock each, and a card to sign in. The API sends nothing more, so there is nothing else to hide.
const LockIcon = () => (
  <svg className="lock" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="9" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
)
const LockedBody = ({ a }) => (
  <div className="prose lesson-body">
    <div className="rd-full preview-fade">{a.body.map((b, i) => <p key={i}>{inline(b.x)}</p>)}</div>
    {a.headings.length > 0 && (
      <ol className="locked-heads" aria-label="Sections in this article, locked until you sign in">
        {a.headings.map((h) => <li key={h} className="locked-head" aria-disabled="true"><LockIcon /><span>{inline(h)}</span></li>)}
      </ol>
    )}
    <div className="signin-card">
      <p><b>Sign in to read the rest.</b> It is free, and it keeps your place and your progress on every device.</p>
      <button type="button" className="btn primary" onClick={requestSignIn}>Sign in</button>
    </div>
  </div>
)

// "Used in" (tech.katta.cc's rail card): for a concept or component the guides that use it, for a guide what it uses. A guide that has a
// problem on this site links to the problem (the canvas is where it is used); one without links to its own guide, so no row leads nowhere.
const CANVAS = 'M9.5 7h3a2 2 0 0 1 2 2v5.5M3.5 4.5h6v5h-6zM14.5 14.5h6v5h-6z'
const NOTE = 'M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5c-.8 0-1.5-.7-1.5-1.5zM13 4h5.5c.8 0 1.5.7 1.5 1.5v13c0 .8-.7 1.5-1.5 1.5H13z'
const usedRows = (a, learn, problemLinks, problemSlugs) => {
  const isGuide = a.section === 'interview-questions' && a.group !== 'start'
  const rows = []
  for (const s of usedIn(a.slug)) {
    const x = learn.bySlug.get(s)
    if (!x) continue
    const art = x.article
    if (isGuide ? (art.section !== 'concepts' && art.section !== 'components') : (art.section !== 'interview-questions' || art.group === 'start')) continue
    const own = isGuide ? null : problemForArticle(art, problemLinks, problemSlugs)
    rows.push({
      key: s,
      to: isGuide ? lessonPath(art) : own ? `/problems/${encodeURIComponent(own)}` : lessonPath(art),
      title: isGuide ? splitTitle(art.title, art.slug)[0] : art.title,
      label: isGuide ? sectionById(art.section).kind : art.group.charAt(0).toUpperCase() + art.group.slice(1),
      colour: sectionById(art.section).colour,
      icon: isGuide || !own ? NOTE : CANVAS,
    })
    if (rows.length === 8) break
  }
  return rows
}
const UsedIn = ({ rows, guide, className }) => rows.length === 0 ? null : (
  <section className={`used-in ${className}`} aria-label={guide ? 'What this answer uses' : 'Problems that use this'}>
    <p className="mono">{guide ? 'Uses' : 'Used in'}</p>
    <ul>
      {rows.map((r) => (
        <li key={r.key}><Link to={r.to}><i className="sq" style={{ '--c': `var(--${r.colour})` }} aria-hidden="true"><svg viewBox="0 0 24 24"><path d={r.icon} /></svg></i><span>{r.title}</span><small className="mono">{r.label}</small></Link></li>
      ))}
    </ul>
  </section>
)

const Arrow = ({ d }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

// The article page (FRONTEND.md 3.6), laid out as tech.katta.cc lays out a lesson: the reading line, a title card (back to the section,
// the lesson's number, the title, summary, meta), the video's space, the text in a panel with "On this page" beside it, Mark complete
// and numbered Previous / Next cards, and the bar fixed to the bottom. Previous / Next walk this section only; the last lesson says "Done".
export const Article = ({ section, slug }) => {
  const { data, error, loading, retry } = useAsync(() => api.getArticle(slug), [slug])
  const { learn, problems, problemLinks } = useContent()
  const { progress, setLocal } = useProgress()
  const [problem, setProblem] = useState('')
  const a = data ? data.article : null
  const locked = Boolean(a && a.locked)
  // the h2 blocks (the contents) and their ids; the ids are by block index so the body can put each on its own heading
  const h2s = useMemo(() => (a && !locked ? a.body.map((b, i) => (b.t === 'h2' ? { i, x: b.x } : null)).filter(Boolean) : []), [a, locked])
  const headings = useMemo(() => h2s.map((h) => h.x), [h2s])
  const ids = useMemo(() => headingIds(headings), [headings])
  const idByBlock = useMemo(() => new Map(h2s.map((h, k) => [h.i, ids[k]])), [h2s, ids])
  const active = useActiveHeading(ids)
  const lineRef = useReadingLine(slug)
  const problemSlugs = useMemo(() => new Set(problems.data ? problems.data.map((p) => p.slug) : []), [problems.data])
  const problemSlug = useMemo(() => (a && !locked && a.section === 'interview-questions' && a.group !== 'start' ? problemForArticle(a, problemLinks, problemSlugs) : null), [a, locked, problemLinks, problemSlugs])
  const info = a ? learn.bySlug.get(slug) || null : null
  // the pager and the bar's arrows stay inside the section, as on tech.katta.cc; the site-wide order is for the sidebar and "next to read"
  const prev = info && info.prev && info.prev.section === info.section ? info.prev : null
  const next = info && info.next && info.next.section === info.section ? info.next : null
  const actions = useLessonActions(slug, next)
  const used = useMemo(() => (a && !locked ? usedRows(a, learn, problemLinks, problemSlugs) : []), [a, locked, learn, problemLinks, problemSlugs])
  const isGuide = Boolean(a && a.section === 'interview-questions' && a.group !== 'start')

  // an article opened under the wrong section (a hand-typed address) moves to its own, so the sidebar and the address agree
  const home = a ? sectionOf(a) : null
  useEffect(() => {
    if (a && home && home !== section) navigate(lessonPath(a), { replace: true })
  }, [a, home, section])

  // the bar takes the phone tab bar's place and makes room under the text (CSS keys on this class); only a readable lesson has the bar
  const hasBar = Boolean(info && !locked)
  useEffect(() => {
    if (!hasBar) return undefined
    document.body.classList.add('has-lesson-bar')
    return () => document.body.classList.remove('has-lesson-bar')
  }, [hasBar])

  if (loading && !data) return <div className="page narrow"><Loading what="Loading the article" rows={8} /></div>
  if (error && error.status === 404) return <NotFound what="article" to="/learn" toLabel="Browse all articles" />
  if (error) return <div className="page narrow"><ErrorBox error={error} onRetry={retry} /></div>

  const meta = sectionById(sectionOf(a)) || sectionById(section)
  const [head, rest] = splitTitle(a.title, a.slug)
  const read = Boolean(progress.articles[slug])
  const video = videoUrl(slug)
  const groupItems = info ? (learn.sections.get(info.section) || []).find((g) => g.key === info.groupKey)?.items || [] : []
  const ctx = { example: a.example, links: problemLinks, problems: problemSlugs, article: a }
  const toSection = sectionPath(meta.id)
  const completeLabel = read ? (next ? 'Next' : `All ${meta.name.toLowerCase()}`) : `Mark complete${next ? ' & next' : ''}`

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
      <article className="reader lesson-page" id="read" style={{ '--acc': `var(--${meta.colour})`, '--acc-edge': `var(--${meta.colour}-edge)` }}>
        {/* inside the article so it wears the section's pastel (--acc is set on it) */}
        <i className="read-line" ref={lineRef} aria-hidden="true" />
        <div className="reader-grid">
          <div className="lesson-main">
            <header className="lesson-card">
              <nav className="lesson-crumb" aria-label="Breadcrumb">
                <Link to={toSection}><Arrow d="M15 6l-6 6 6 6" />{meta.name}</Link>
                {info && <><span aria-hidden="true">/</span><span>{info.groupLabel}</span></>}
              </nav>
              {info && <p className="lesson-no mono">{info.no}</p>}
              <div className="lesson-title"><h1>{head}{rest && <span>{rest}</span>}</h1></div>
              <p className="lead">{inline(a.dek)}</p>
              <p className="meta mono">
                {a.readingMinutes} min read · Updated {a.date}
                {read && <> · <span className="ok">done</span> <button type="button" className="linklike" onClick={unmark}>undo</button></>}
              </p>
              {problem && <p className="error small" role="alert">{problem}</p>}
              {problemSlug && (
                <div className="actions"><Link className="btn primary" to={`/problems/${encodeURIComponent(problemSlug)}`}>Solve it on the canvas <span aria-hidden="true">→</span></Link></div>
              )}
            </header>

            {!locked && (
              <section className="lesson-video" id="video" aria-labelledby="video-h">
                <p className="lv-head mono" id="video-h">Video{info && <><span aria-hidden="true">·</span>{info.no}</>}</p>
                {video
                  ? <iframe className="lv-frame" src={video} title={`Video: ${a.title}`} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen />
                  : (
                    <div className="lv-frame lv-soon">
                      <span className="lv-play"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
                      <p><b>The video for this lesson is on its way.</b><span>Everything it will cover is in the text below.</span></p>
                    </div>
                  )}
              </section>
            )}

            {locked ? <LockedBody a={a} /> : (
              <div className="prose lesson-body">
                {headings.length > 2 && (
                  <header className="prose-head">
                    <details className="phone-toc"><summary>On this page</summary><Contents ids={ids} headings={headings} active={active} /></details>
                  </header>
                )}
                <div className="rd-full"><ArticleBlocks body={a.body} ids={idByBlock} ctx={ctx} /></div>
                {Array.isArray(a.sources) && a.sources.length > 0 && (
                  <aside className="sources" aria-label="Sources">
                    <h2 className="mono">Sources</h2>
                    <ul>
                      {a.sources.filter((s) => s && /^https:\/\//.test(s.url)).map((s, i) => (
                        // sources are https links from our own content; noopener keeps the opened page from reaching this one
                        <li key={i}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>
                      ))}
                    </ul>
                  </aside>
                )}
              </div>
            )}

            {!locked && <UsedIn rows={used} guide={isGuide} className="used-inline" />}

            {info && !locked && (
              <footer className="rd-foot">
                <div className="rd-end">
                  <div className="complete-wrap">
                    <button type="button" className="btn primary complete" onClick={() => actions.complete(toSection)}>{completeLabel} <span aria-hidden="true">→</span></button>
                    <span className={`burst${actions.burst ? ' go' : ''}`} key={actions.burst} aria-hidden="true" />
                  </div>
                </div>
                <div className="pager">
                  {prev ? <Link className="page-link" to={lessonPath(prev.article)}><small>Previous</small><span><b className="mono">{prev.no}</b>{prev.article.title}</span></Link> : <span />}
                  {next
                    ? <Link className="page-link next" to={lessonPath(next.article)}><small>Next</small><span><b className="mono">{next.no}</b>{next.article.title}</span></Link>
                    : <Link className="page-link next" to={toSection}><small>Done</small><span>Back to {meta.name.toLowerCase()}</span></Link>}
                </div>
              </footer>
            )}
          </div>

          {/* the rail only shows from 1100 px (CSS); below it the contents fold sits above the text */}
          <aside className="reader-rail" aria-label="Lesson navigation">
            {!locked && <UsedIn rows={used} guide={isGuide} className="used-rail" />}
            {headings.length > 1 && (
              <nav className="rail-toc" aria-label="On this page">
                <p className="mono">On this page</p>
                <Contents ids={ids} headings={headings} active={active} rail />
              </nav>
            )}
          </aside>
        </div>
      </article>
      {hasBar && <LessonBar info={info} prev={prev} next={next} groupItems={groupItems} actions={actions} colour={meta.colour} />}
      {actions.note && <div className="toast" role="status">{actions.note}</div>}
    </>
  )
}
