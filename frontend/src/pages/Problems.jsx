import { useAsync, problemLabel } from '../hooks.js'
import * as api from '../api.js'
import { Link, navigate, useRoute } from '../router.js'
import { useProgress } from '../progress.jsx'
import { Loading, ErrorBox, DifficultyChip, TopicChips, Tick } from '../ui.jsx'

const DIFFICULTIES = ['easy', 'medium', 'hard']

// The list of problems. The difficulty filter is the API's own (?difficulty=) and lives in the URL, so a filtered list can be
// shared and the back button works.
export const Problems = () => {
  const { search } = useRoute()
  const difficulty = new URLSearchParams(search).get('difficulty') || ''
  const { data, error, loading } = useAsync(() => api.getProblems({ difficulty }), [difficulty])
  const { progress } = useProgress()

  return (
    <div className="page">
      <h1>Problems</h1>
      <div className="filters" role="group" aria-label="Difficulty">
        {['', ...DIFFICULTIES].map((d) => (
          <button key={d || 'all'} className={`pill ${d === difficulty ? 'on' : ''}`} onClick={() => navigate(d ? `/problems?difficulty=${d}` : '/problems')}>
            {d || 'all'}
          </button>
        ))}
      </div>
      {loading && !data && <Loading />}
      {error && <ErrorBox error={error} />}
      {data && data.problems.length === 0 && <p className="muted">No problems match.</p>}
      {data && (
        <ul className="rows">
          {data.problems.map((p) => (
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
      )}
    </div>
  )
}
