import { useSite } from '../site.js'
import { Link } from '../router.js'
import { Loading, ErrorBox } from '../ui.jsx'

// the landing page: the tagline and what exists, all from /v1/site (no second request)
export const Home = () => {
  const { data: site, error, loading } = useSite()
  if (loading) return <div className="page narrow"><Loading /></div>
  if (error) return <div className="page narrow"><ErrorBox error={error} /></div>
  const { counts } = site
  return (
    <div className="page narrow">
      <h1>{site.name}</h1>
      <p className="lead">{site.tagline}</p>
      <div className="cards">
        <Link className="card" to="/problems">
          <strong>Problems</strong>
          <span>{counts.problems.total} to practise</span>
          <span className="muted small">
            {Object.entries(counts.problems.byDifficulty).map(([d, n]) => `${n} ${d}`).join(' · ')}
          </span>
        </Link>
        <Link className="card" to="/articles">
          <strong>Articles</strong>
          <span>{counts.articles.total} to read</span>
          <span className="muted small">
            {Object.entries(counts.articles.byType).map(([t, n]) => `${n} ${t}`).join(' · ')}
          </span>
        </Link>
      </div>
      {site.example && <p className="muted small">Running example: {site.example.name}. {site.example.disclaimer}</p>}
    </div>
  )
}
