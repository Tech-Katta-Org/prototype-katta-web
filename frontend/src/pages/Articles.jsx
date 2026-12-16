import { useAsync } from '../hooks.js'
import * as api from '../api.js'
import { Link, navigate, useRoute } from '../router.js'
import { useProgress } from '../progress.jsx'
import { Loading, ErrorBox, Tick } from '../ui.jsx'

// the four types the API accepts for ?type= (backend/models/Article.js)
const TYPES = ['concept', 'component', 'design', 'real-system']

export const Articles = () => {
  const { search } = useRoute()
  const type = new URLSearchParams(search).get('type') || ''
  const { data, error, loading } = useAsync(() => api.getArticles({ type }), [type])
  const { progress } = useProgress()

  return (
    <div className="page">
      <h1>Articles</h1>
      <div className="filters" role="group" aria-label="Type">
        {['', ...TYPES].map((t) => (
          <button key={t || 'all'} className={`pill ${t === type ? 'on' : ''}`} onClick={() => navigate(t ? `/articles?type=${t}` : '/articles')}>
            {t || 'all'}
          </button>
        ))}
      </div>
      {loading && !data && <Loading />}
      {error && <ErrorBox error={error} />}
      {data && data.articles.length === 0 && <p className="muted">No articles match.</p>}
      {data && (
        <ul className="rows">
          {data.articles.map((a) => (
            <li key={a.slug}>
              <Tick status={progress.articles[a.slug]?.status} />
              <span className="series">{a.series}</span>
              <span className="grow">
                <Link to={`/articles/${encodeURIComponent(a.slug)}`}>{a.title}</Link>
                <span className="muted small block-line">{a.dek}</span>
              </span>
              <span className="row-meta">
                <span className="chip">{a.type}</span>
                <span className="muted small">{a.readingMinutes} min</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
