import { useMemo } from 'react'
import { problemLabel } from '../hooks.js'
import { Link, navigate, useRoute } from '../router.js'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { Loading, ErrorBox, DifficultyChip, TopicChips, Tick } from '../ui.jsx'

const DIFFICULTIES = ['easy', 'medium', 'hard']

// The list of problems (S3 replaces it with the grouped list, FRONTEND.md 3.7). It filters the shared once-per-visit list in the
// browser instead of asking the API per difficulty, so switching a filter makes no request and the sidebar, search and this
// page all read one copy. The filter stays in the URL (?difficulty=), so a filtered list can be shared and back works.
export const Problems = () => {
  const { search } = useRoute()
  const difficulty = new URLSearchParams(search).get('difficulty') || ''
  const { problems } = useContent()
  const { progress } = useProgress()
  const list = useMemo(() => (problems.data || []).filter((p) => !difficulty || p.difficulty === difficulty), [problems.data, difficulty])

  return (
    <div className="page">
      <p className="kicker mono">Solve</p>
      <h1 className="headline"><span className="thin">Practise on the</span> <span className="heavy">problems</span></h1>
      <div className="filters" role="group" aria-label="Difficulty">
        {['', ...DIFFICULTIES].map((d) => (
          <button type="button" key={d || 'all'} className={`pill ${d === difficulty ? 'on' : ''}`} aria-pressed={d === difficulty} onClick={() => navigate(d ? `/problems?difficulty=${d}` : '/problems')}>
            {d || 'all'}
          </button>
        ))}
      </div>
      {problems.loading && !problems.data && <Loading />}
      {problems.error && <ErrorBox error={problems.error} />}
      {problems.data && list.length === 0 && <p className="muted">No problems match.</p>}
      <ul className="rows">
        {list.map((p) => (
          <li key={p.slug}>
            <Tick status={progress.problems[p.slug]?.status} />
            <Link to={`/problems/${encodeURIComponent(p.slug)}`}>
              {problemLabel(p.number)} · {p.title}
            </Link>
            <span className="row-meta">
              <DifficultyChip difficulty={p.difficulty} />
              <TopicChips topics={p.topics} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
