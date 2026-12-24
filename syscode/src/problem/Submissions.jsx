import * as backend from '../backend/index.js'
import { useLoad } from '../useLoad.js'
import { LoadError } from '../Waiting.jsx'

// Why a word with every row: a result must not rely on colour alone
export function Submissions({ slug, mode, submits }) {
  // Why one component for both: a row of either has a title, the count of passed tests and a time
  const lld = mode === 'lld'
  const load = useLoad(() => (lld ? backend.listLldSubmissions : backend.listSubmissions)(slug), `${slug}:${mode}:${submits}`)
  if (load.status === 'error') return <LoadError error={load.error} code={load.code} retry={load.retry} />
  if (load.status !== 'ready') return <p className="quiet">Loading your submissions.</p>
  if (!load.data.length) return <p className="quiet">No submissions yet. When you submit {lld ? 'your code' : 'a design'}, it is listed here.</p>
  return (
    <ul className="subs">
      {load.data.map((s) => (
        <li key={s.id}>
          <b className={s.passed ? 'easy' : 'hard'}>{s.title}</b>
          <span>
            {s.ok} of {s.ran} tests
          </span>
          <time dateTime={s.createdAt}>{new Date(s.createdAt).toLocaleString()}</time>
        </li>
      ))}
    </ul>
  )
}
