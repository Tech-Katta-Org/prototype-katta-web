import { useState } from 'react'
import { useAsync, loadArticleList, errorText } from '../hooks.js'
import * as api from '../api.js'
import { Link } from '../router.js'
import { useAuth } from '../auth.jsx'
import { useProgress } from '../progress.jsx'
import { Blocks } from '../Blocks.jsx'
import { Loading, ErrorBox } from '../ui.jsx'
import { NotFound } from './NotFound.jsx'

// "Mark as read" / "Read": one button that flips, saved through PUT and DELETE (undo) on the progress route
const ReadButton = ({ slug }) => {
  const { user } = useAuth()
  const { progress, setLocal } = useProgress()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  if (!user) return <span className="muted small">Sign in to track what you have read.</span>
  const read = Boolean(progress.articles[slug])
  const toggle = async () => {
    setBusy(true)
    setProblem('')
    try {
      if (read) {
        await api.deleteProgress('articles', slug)
        setLocal('articles', slug, null)
      } else {
        const res = await api.putArticleRead(slug)
        setLocal('articles', slug, res)
      }
    } catch (err) {
      setProblem(errorText(err))
    }
    setBusy(false)
  }
  return (
    <span>
      <button className="btn" disabled={busy} onClick={toggle}>
        {read ? '✓ Read (undo)' : 'Mark as read'}
      </button>
      {problem && <span className="error small"> {problem}</span>}
    </span>
  )
}

// related links only carry slugs, so titles come from the (once-fetched) article list; a failed fetch falls back to the slug
const RelatedLinks = ({ label, slugs, titles }) =>
  slugs.length === 0 ? null : (
    <p>
      <strong>{label}: </strong>
      {slugs.map((s, i) => (
        <span key={s}>
          {i > 0 && ', '}
          <Link to={`/articles/${encodeURIComponent(s)}`}>{titles[s] || s}</Link>
        </span>
      ))}
    </p>
  )

export const Article = ({ slug }) => {
  const { data, error, loading } = useAsync(() => api.getArticle(slug), [slug])
  const { data: list } = useAsync(() => loadArticleList(), [])
  if (loading && !data) return <div className="page narrow"><Loading /></div>
  if (error && error.status === 404) return <NotFound what="article" />
  if (error) return <div className="page narrow"><ErrorBox error={error} /></div>
  const a = data.article
  const titles = Object.fromEntries((list || []).map((x) => [x.slug, x.title]))

  return (
    <article className="page narrow article">
      <p className="muted small">
        {a.series} · {a.type} · {a.readingMinutes} min read · updated {a.updated}
      </p>
      <h1>{a.title}</h1>
      <p className="lead">{a.dek}</p>
      <p className="scenario">{a.scenario}</p>
      <ReadButton slug={a.slug} />
      {a.sections.map((s, i) => (
        <section key={i}>
          <h2>{s.heading}</h2>
          <Blocks blocks={s.blocks} />
        </section>
      ))}
      {a.takeaways.length > 0 && (
        <section>
          <h2>Takeaways</h2>
          <ul>
            {a.takeaways.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </section>
      )}
      {a.onTheCloud.length > 0 && (
        <section>
          <h2>On the cloud</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Need</th>
                  <th>AWS</th>
                  <th>Google Cloud</th>
                  <th>Azure</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {a.onTheCloud.map((r, i) => (
                  <tr key={i}>
                    <td>{r.need}</td>
                    <td>{r.aws}</td>
                    <td>{r.gcp}</td>
                    <td>{r.azure}</td>
                    <td>{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section>
        <RelatedLinks label="Read before" slugs={a.related.before} titles={titles} />
        <RelatedLinks label="Read next" slugs={a.related.next} titles={titles} />
      </section>
      {a.sources.length > 0 && (
        <section>
          <h2>Sources</h2>
          <ul>
            {a.sources.map((s, i) => (
              <li key={i}>
                {/* sources are https links from our own content; noopener keeps the opened page from reaching this one */}
                <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
