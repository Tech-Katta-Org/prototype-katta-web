// Drawer: the "Problem list" drawer on the left of the problem page, so the reader can switch problems without leaving the page
import { useEffect } from 'react'
import { loadProblemList, problemLabel, useAsync } from '../hooks.js'
import { Link } from '../router.js'
import { useProgress } from '../progress.jsx'
import { DifficultyChip, ErrorBox, Loading, Tick } from '../ui.jsx'

export const Drawer = ({ current, onClose }) => {
  // the shared once-per-visit fetch, so opening the drawer on every problem costs one request in total
  const { data, error, loading, retry } = useAsync(() => loadProblemList(), [])
  const { progress } = useProgress()

  // Escape closes it, as people expect from an overlay
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <aside className="drawer" aria-label="Problem list" data-testid="drawer">
        <div className="drawer-head">
          <strong>Problems</strong>
          <button className="btn ghost" onClick={onClose} aria-label="Close">×</button>
        </div>
        {loading && !data && <Loading what="Loading problems" rows={5} />}
        {error && <ErrorBox error={error} onRetry={retry} />}
        {data && data.length === 0 && <p className="muted pad">No problems yet.</p>}
        <ul className="rows compact">
          {(data || []).map((p) => (
            <li key={p.slug} className={p.slug === current ? 'current' : ''}>
              <Tick status={progress.problems[p.slug]?.status} accepted={Boolean(progress.accepted[p.slug])} />
              <Link to={`/problems/${encodeURIComponent(p.slug)}`} onClick={onClose} aria-current={p.slug === current ? 'page' : undefined}>
                {problemLabel(p.number)} · {p.title}
              </Link>
              <DifficultyChip difficulty={p.difficulty} />
            </li>
          ))}
        </ul>
      </aside>
    </>
  )
}
