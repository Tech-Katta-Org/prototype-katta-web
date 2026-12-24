import { store } from './progress.js'

// Why the same heights as real rows: nothing jumps when the data arrives
export const Skeleton = ({ rows }) => (
  <ul className="rows skeleton" aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => (
      <li key={i} />
    ))}
  </ul>
)

// Why: a failed load must say what happened and offer a way on
// Why a reload for code 0: after a deploy the old files are gone, and asking for them again can never work
export const LoadError = ({ error, code, retry = store.load }) => (
  <div className="failed" role="alert">
    <p>{error}</p>
    <button type="button" className="btn" onClick={code === 0 ? () => location.reload() : retry}>
      {code === 0 ? 'Reload' : 'Try again'}
    </button>
  </div>
)
