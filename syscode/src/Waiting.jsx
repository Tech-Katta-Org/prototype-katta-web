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
export const LoadError = ({ error, retry = store.load }) => (
  <div className="failed" role="alert">
    <p>{error}</p>
    <button type="button" className="btn" onClick={retry}>
      Try again
    </button>
  </div>
)
