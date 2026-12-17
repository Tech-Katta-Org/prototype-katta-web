import { useMemo } from 'react'
import { Link } from '../router.js'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { SECTIONS, lessonPath, sectionById, sectionPath } from '../learn/sections.js'
import { Loading, ErrorBox, Tick } from '../ui.jsx'

// /learn and /learn/:section. S1 is a plain list of the section's articles inside the shell; the real index (groups, numbered
// lessons, "New" tags) is S2 (FRONTEND.md 3.5). One shared list, filtered here, so changing section makes no request.
export const Articles = ({ section }) => {
  const { articles } = useContent()
  const { progress } = useProgress()
  const meta = sectionById(section)
  const list = useMemo(() => (articles.data || []).filter((a) => a.type === meta.type), [articles.data, meta])

  return (
    <div className="page">
      <p className="crumbs mono"><Link to="/learn">Learn</Link> <span aria-hidden="true">/</span> {meta.name}</p>
      <h1 className="headline"><span className="thin">Learn</span> <span className="heavy">{meta.name}</span></h1>
      <div className="filters" role="group" aria-label="Section">
        {SECTIONS.map((s) => (
          <Link key={s.id} to={sectionPath(s.id)} className={`pill ${s.id === section ? 'on' : ''}`} aria-current={s.id === section ? 'page' : undefined}>
            {s.name}
          </Link>
        ))}
      </div>
      {articles.loading && !articles.data && <Loading />}
      {articles.error && <ErrorBox error={articles.error} />}
      {articles.data && list.length === 0 && <p className="muted">Nothing here yet.</p>}
      <ul className="rows">
        {list.map((a) => (
          <li key={a.slug}>
            <Tick status={progress.articles[a.slug] ? 'read' : null} />
            <span className="series">{a.series}</span>
            <span className="grow">
              <Link to={lessonPath(a)}>{a.title}</Link>
              <span className="muted small block-line">{a.dek}</span>
            </span>
            <span className="row-meta"><span className="muted small">{a.readingMinutes} min</span></span>
          </li>
        ))}
      </ul>
    </div>
  )
}
