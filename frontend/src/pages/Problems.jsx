import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, navigate, useRoute } from '../router.js'
import { useAuth } from '../auth.jsx'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { startedSlugs } from '../problem/local.js'
import { prefetchProblemPage } from '../problem/lazy.js'
import { Loading, ErrorBox, EmptyState, HldMark, LldMark, StatusMark } from '../ui.jsx'
import { hldDone } from '../problem/submit.js'
import { PathCards } from '../side/PathCards.jsx'
import { SideColumn } from '../side/SideColumn.jsx'
import { useSideData } from '../side/useSideData.js'
import { DIFFICULTIES, SORTS, STATUSES, acceptanceLabel, buildIndex, buildQuery, filterProblems, pageWindow, paginate, parseQuery, pickRandom, statusOf, toggleTag, topicCounts, withChange } from '../problemList.js'

const LABEL = Object.fromEntries(DIFFICULTIES)
// Why 12: about two rows of chips on a desktop; the long tail of rare topics is behind "more" and in the Tags menu, so the row never pushes the table off the screen
const CHIPS_SHOWN = 12

// The row of topic chips with their counts. A chip filters by its topic (the same `tags` the Tags menu edits), and pressing it again removes it.
const TopicRow = ({ topics, selected, onToggle }) => {
  const [all, setAll] = useState(false)
  // the chosen topics always show, even when they are in the hidden tail, so a shared link's filter is never invisible
  const shown = all ? topics : topics.filter((t, i) => i < CHIPS_SHOWN || selected.includes(t.topic))
  if (!topics.length) return null
  return (
    <div className="topic-row" role="group" aria-label="Topics">
      {shown.map((t) => (
        <button type="button" key={t.topic} className={`topic-chip${selected.includes(t.topic) ? ' on' : ''}`} aria-pressed={selected.includes(t.topic)} onClick={() => onToggle(t.topic)}>
          {t.topic}<span className="mono">{t.count}</span>
        </button>
      ))}
      {topics.length > shown.length && <button type="button" className="topic-more" onClick={() => setAll(true)}>+{topics.length - shown.length} more</button>}
      {all && topics.length > CHIPS_SHOWN && <button type="button" className="topic-more" onClick={() => setAll(false)}>Fewer</button>}
    </div>
  )
}

// The Tags dropdown: every topic as a checkbox. Why a hand-made menu and not a <select multiple>: a multiple select needs ctrl-click, which a phone cannot do.
// It closes on Escape and on a press anywhere outside, as the account menu does.
const TagsMenu = ({ topics, selected, onToggle, onClear }) => {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <div className="fb-tags" ref={box}>
      <button type="button" className={`fb-btn${selected.length ? ' on' : ''}`} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Tags{selected.length > 0 && <span className="fb-n mono">{selected.length}</span>}
      </button>
      {open && (
        <div className="fb-pop" role="group" aria-label="Filter by tags">
          {topics.length === 0 && <p className="muted small">No tags yet.</p>}
          <ul>
            {topics.map((t) => (
              <li key={t.topic}>
                <label><input type="checkbox" checked={selected.includes(t.topic)} onChange={() => onToggle(t.topic)} /><span>{t.topic}</span><span className="mono muted">{t.count}</span></label>
              </li>
            ))}
          </ul>
          {selected.length > 0 && <button type="button" className="linklike small" onClick={onClear}>Clear tags</button>}
        </div>
      )}
    </div>
  )
}

// First, last and the neighbours of the current page, as links so a page is a real address (middle-click, share, back button)
const Pager = ({ page, pages, hrefFor }) => {
  if (pages <= 1) return null
  return (
    <nav className="pager" aria-label="Pages">
      {page > 1 ? <Link to={hrefFor(page - 1)} className="pg" rel="prev" aria-label="Previous page">‹</Link> : <span className="pg off" aria-hidden="true">‹</span>}
      {pageWindow(page, pages).map((n, i) => (n === null
        ? <span key={`gap${i}`} className="pg gap" aria-hidden="true">…</span>
        : <Link key={n} to={hrefFor(n)} className={`pg${n === page ? ' on' : ''}`} aria-current={n === page ? 'page' : undefined}>{n}</Link>))}
      {page < pages ? <Link to={hrefFor(page + 1)} className="pg" rel="next" aria-label="Next page">›</Link> : <span className="pg off" aria-hidden="true">›</span>}
    </nav>
  )
}

// /problems (FRONTEND.md 3.7), laid out as the problemset pages readers know: topic chips and a row of study paths over a filter bar and a table, with progress on the right.
// The shared once-per-visit list is filtered in the browser, so typing and filtering make no request; every filter lives in the URL query (problemList.js parseQuery), so a reload or a
// shared link shows the same list. The right column makes the two reads of useSideData and nothing else.
export const Problems = () => {
  const { search } = useRoute()
  const query = useMemo(() => parseQuery(search), [search])
  const { user, status: authStatus } = useAuth()
  const { problems, learn } = useContent()
  const { progress } = useProgress()
  const side = useSideData(user ? user.id : null)
  // one scan of the device's keys per visit to the page, not a read per row
  const started = useMemo(() => startedSlugs(user ? user.id : null), [user])
  // the one status rule (problemList.js statusOf), memoised so the filter and every row use the same function until the ticks change
  const statusFn = useCallback((slug) => statusOf(slug, progress.problems, started), [progress.problems, started])

  const index = useMemo(() => buildIndex(problems.data), [problems.data])
  const topics = useMemo(() => topicCounts(problems.data), [problems.data])
  const hits = useMemo(() => filterProblems(index, query, statusFn), [index, query, statusFn])
  const win = paginate(hits.length, query.page)
  const rows = hits.slice(win.start, win.end)
  const solvedCount = useMemo(() => (problems.data || []).filter((p) => statusFn(p.slug) === 'solved').length, [problems.data, statusFn])
  const filtered = Boolean(query.q.trim() || query.difficulty || query.status || query.tags.length)

  // Why replace for filters but a normal push for pages: a filter is a refinement of one view (Back should leave the list, not undo each keystroke), while a page is a place to go back to
  const change = (c) => navigate(`/problems${buildQuery(withChange(query, c))}`, { replace: true })
  const hrefFor = (n) => `/problems${buildQuery({ ...query, page: n })}`
  const clear = () => navigate('/problems', { replace: true })

  // after a page change the table's top is brought into view, as a new page of results would be on a site with real pages; not on the first render
  const tableRef = useRef(null)
  const lastPage = useRef(win.page)
  useEffect(() => {
    if (lastPage.current !== win.page && tableRef.current) tableRef.current.scrollIntoView({ block: 'start' })
    lastPage.current = win.page
  }, [win.page])

  const random = () => {
    const pick = pickRandom(hits, statusFn)
    if (pick) navigate(`/problems/${encodeURIComponent(pick.slug)}`)
  }

  return (
    <div className="page pl">
      <div className="pl-main">
        <h1 className="pl-title">Problems</h1>
        <p className="lead pl-lead">Draw the design, code each part, run the tests. Pick a problem to open its canvas.</p>

        {problems.data && <TopicRow topics={topics} selected={query.tags} onToggle={(t) => change({ tags: toggleTag(query.tags, t) })} />}
        {learn.order.length > 0 && problems.data && (
          <section className="pl-paths" aria-label="Study paths">
            <h2 className="mono sect-h">Study paths</h2>
            <PathCards learn={learn} articleMap={progress.articles} problems={problems.data} problemMap={progress.problems} />
          </section>
        )}

        <div className="filter-bar" role="search">
          <input type="search" className="fb-search" placeholder="Search problems and topics" aria-label="Search problems" value={query.q} onChange={(e) => change({ q: e.target.value })} autoComplete="off" />
          <label className="fb-sel"><span className="sr-only">Difficulty</span>
            <select value={query.difficulty} onChange={(e) => change({ difficulty: e.target.value })}>
              <option value="">Difficulty</option>
              {DIFFICULTIES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label className="fb-sel"><span className="sr-only">Status</span>
            {/* why disabled signed out: there is nothing to be solved or attempted without an account, so the choice would only ever empty the list */}
            <select value={query.status} onChange={(e) => change({ status: e.target.value })} disabled={!user} title={user ? undefined : 'Sign in to filter by status'}>
              <option value="">Status</option>
              {STATUSES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <TagsMenu topics={topics} selected={query.tags} onToggle={(t) => change({ tags: toggleTag(query.tags, t) })} onClear={() => change({ tags: [] })} />
          <label className="fb-sel"><span className="sr-only">Sort</span>
            <select value={query.sort} onChange={(e) => change({ sort: e.target.value })}>
              {SORTS.map(([id, name]) => <option key={id} value={id}>{id === 'number' ? 'Sort: default' : name}</option>)}
            </select>
          </label>
          <button type="button" className="fb-btn fb-random" onClick={random} disabled={hits.length === 0} title="Open a random problem from this list">Pick one</button>
        </div>

        {problems.loading && !problems.data && <Loading what="Loading problems" rows={6} />}
        {problems.error && <ErrorBox error={problems.error} onRetry={problems.retry} />}
        {/* two different empties: the list itself is empty, or the reader's search and filters match nothing (the fix is to loosen them) */}
        {problems.data && problems.data.length === 0 && <EmptyState title="No problems yet.">New problems are added often. Meanwhile, <Link to="/learn">read an article</Link>.</EmptyState>}
        {problems.data && problems.data.length > 0 && (
          <div className="pt-wrap" ref={tableRef}>
            <p className="pt-summary small muted" role="status">
              {hits.length === problems.data.length ? `${hits.length} problems` : `${hits.length} of ${problems.data.length} problems`}
              {user && ` · ${solvedCount} solved`}
              {filtered && <> · <button type="button" className="linklike" onClick={clear}>Clear filters</button></>}
            </p>
            {hits.length === 0 ? (
              <EmptyState title={query.q.trim() ? `No problems match "${query.q.trim()}".` : 'No problems match these filters.'}>
                Try fewer words or loosen a filter.{' '}
                <button type="button" className="linklike" onClick={clear}>Clear search and filters</button>
              </EmptyState>
            ) : (
              <>
                {/* the header is for the eye only, so a screen reader is not read a table it cannot navigate; except the Acceptance button, which is the one control in it
                    (the same sort is in the Sort menu), so it stays reachable. Why it toggles between the two directions: a column header that sorts is expected to flip on a second press */}
                <div className="pt-head">
                  <span aria-hidden="true">Status</span><span aria-hidden="true">Title</span><span aria-hidden="true" />
                  <button type="button" className={`pt-sort${query.sort.startsWith('acceptance') ? ' on' : ''}`} onClick={() => change({ sort: query.sort === 'acceptance-high' ? 'acceptance-low' : 'acceptance-high' })}
                    aria-label="Sort by acceptance rate">
                    Acceptance{query.sort === 'acceptance-high' ? ' ↓' : query.sort === 'acceptance-low' ? ' ↑' : ''}
                  </button>
                  <span aria-hidden="true">Difficulty</span>
                </div>
                <ol className="pt-list">
                  {rows.map((p) => {
                    const st = statusFn(p.slug)
                    const serverTick = progress.problems[p.slug]
                    return (
                      <li key={p.slug}>
                        {/* hover and focus start loading the problem page's code, so the click lands on a page that is mostly there */}
                        <Link className="pt-row" to={`/problems/${encodeURIComponent(p.slug)}`} onPointerEnter={prefetchProblemPage} onFocus={prefetchProblemPage}>
                          <StatusMark status={st} accepted={Boolean(progress.accepted[p.slug])} started={st === 'attempted' && !serverTick} />
                          <span className="pt-title"><span className="mono pt-n">{p.number}.</span><b>{p.title}</b>{progress.hldPassed[p.slug] ? <HldMark solved={Boolean(progress.lldPassed[p.slug])} /> : hldDone(progress.hldAccepted, progress.accepted, p.slug) && <HldMark old />}{progress.lldPassed[p.slug] && <LldMark />}</span>
                          {/* the topics fade in on hover or focus (CSS); a phone has no hover and no room, so they are not drawn there */}
                          <span className="pt-topics">{(p.topics || []).map((t) => <span className="chip" key={t}>{t}</span>)}</span>
                          {/* a dash, not 0.0%, before anyone has submitted; the title says what the figure is for a screen reader */}
                          <span className="pt-acc mono" title="Acceptance rate">{acceptanceLabel(p)}</span>
                          <span className={`pt-diff diff-${p.difficulty}`}>{LABEL[p.difficulty] || p.difficulty}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ol>
                <p className="pt-range small muted">{win.start + 1} to {win.end} of {hits.length}</p>
                <Pager page={win.page} pages={win.pages} hrefFor={hrefFor} />
              </>
            )}
          </div>
        )}
      </div>
      <SideColumn user={user} status={authStatus} side={side} />
    </div>
  )
}
