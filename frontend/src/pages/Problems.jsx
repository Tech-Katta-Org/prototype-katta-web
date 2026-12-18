import { useMemo, useState } from 'react'
import { problemLabel } from '../hooks.js'
import { Link, navigate, useRoute } from '../router.js'
import { useAuth } from '../auth.jsx'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { normalise, queryWords } from '../canvas/search.js'
import { startedSlugs } from '../problem/local.js'
import { prefetchProblemPage } from '../problem/lazy.js'
import { Loading, ErrorBox, EmptyState } from '../ui.jsx'

const LEVELS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']]

// ✓ solved, ◐ attempted, ○ nothing; "started" is work held on this device that the server has not been told about
const MARKS = { solved: ['✓', 'Solved'], attempted: ['◐', 'Attempted'] }
// Why `accepted` changes the word and not the glyph: the judge's Accepted is a solved problem (the same tick), and the list says which kind of solved it is
const StatusMark = ({ status, started, accepted }) => {
  const [glyph, label] = accepted ? ['✓', 'Accepted'] : MARKS[status] || ['○', started ? 'Started on this device' : 'Not started']
  return <span className={`pmark pmark-${status || 'none'}`} role="img" aria-label={label} title={label}>{glyph}</span>
}

// /problems (FRONTEND.md 3.7): problems grouped by difficulty with a search-as-you-type box. It filters the shared once-per-visit
// list in the browser, so typing and switching a level make no request. ?difficulty= keeps working and selects the group.
export const Problems = () => {
  const { search } = useRoute()
  const difficulty = new URLSearchParams(search).get('difficulty') || ''
  const { user } = useAuth()
  const { problems } = useContent()
  const { progress } = useProgress()
  const [query, setQuery] = useState('')
  // one scan of the device's keys per visit to the page, not a read per row
  const started = useMemo(() => startedSlugs(user ? user.id : null), [user])

  // normalised once per list, so a keystroke only compares strings
  const index = useMemo(() => (problems.data || []).map((p) => ({ p, text: normalise(`${p.title} ${(p.topics || []).join(' ')}`) })), [problems.data])
  const groups = useMemo(() => {
    const words = queryWords(query)
    const hits = index.filter(({ p, text }) => (!difficulty || p.difficulty === difficulty) && words.every((w) => text.includes(w))).map((x) => x.p)
    return LEVELS.map(([id, name]) => ({ id, name, items: hits.filter((p) => p.difficulty === id) })).filter((g) => g.items.length > 0)
  }, [index, query, difficulty])

  return (
    <div className="page">
      <p className="kicker mono">Solve</p>
      <h1 className="headline"><span className="thin">Practise on</span><br /><span className="heavy">real design problems</span></h1>
      <p className="lead">Draw the design, code each part, run the tests. Pick a problem to open its canvas.</p>
      <div className="plist-tools">
        <input type="search" className="plist-search" placeholder="Search problems and topics" aria-label="Search problems" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
        <div className="filters" role="group" aria-label="Difficulty">
          {[['', 'All'], ...LEVELS].map(([d, label]) => (
            <button type="button" key={d || 'all'} className={`pill ${d === difficulty ? 'on' : ''}`} aria-pressed={d === difficulty} onClick={() => navigate(d ? `/problems?difficulty=${d}` : '/problems')}>{label}</button>
          ))}
        </div>
      </div>
      {problems.loading && !problems.data && <Loading what="Loading problems" rows={6} />}
      {problems.error && <ErrorBox error={problems.error} onRetry={problems.retry} />}
      {/* two different empties: the list itself is empty, or the reader's search and filter match nothing (the fix is to loosen them) */}
      {problems.data && problems.data.length === 0 && <EmptyState title="No problems yet.">New problems are added often. Meanwhile, <Link to="/learn">read an article</Link>.</EmptyState>}
      {problems.data && problems.data.length > 0 && groups.length === 0 && (
        <EmptyState title={query.trim() ? `No problems match "${query.trim()}".` : 'No problems at this difficulty.'}>
          Try fewer words or another level.{' '}
          <button type="button" className="linklike" onClick={() => { setQuery(''); navigate('/problems') }}>Clear search and filters</button>
        </EmptyState>
      )}
      {groups.map((g) => (
        <section key={g.id} className="track-block" aria-label={`${g.name} problems`}>
          <div className="track-head"><h2>{g.name}</h2><span className="mono">{g.items.length}</span></div>
          <ol className="lessons plist">
            {g.items.map((p) => (
              <li key={p.slug}>
                {/* hover and focus start loading the problem page's code, so the click lands on a page that is mostly there */}
                <Link className="lesson prow" to={`/problems/${encodeURIComponent(p.slug)}`} onPointerEnter={prefetchProblemPage} onFocus={prefetchProblemPage}>
                  <StatusMark status={progress.problems[p.slug] && progress.problems[p.slug].status} accepted={Boolean(progress.accepted[p.slug])} started={started.has(p.slug)} />
                  <span className="l-n mono">{String(p.number).padStart(2, '0')}</span>
                  <span className="l-main"><b>{p.title}</b></span>
                  <span className="l-topics">{(p.topics || []).map((t) => <span className="chip" key={t}>{t}</span>)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
