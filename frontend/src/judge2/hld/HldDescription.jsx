// HldDescription: the problem page's description slot when the new HLD judge is on (judge2/hld/enabled.js). It loads the problem's problems2 description once
// (load.js) and draws it; while it loads it says so, a failed load offers a retry, and a problem with no problems2 folder falls back to the old description,
// so turning the switch on for such a problem never blanks the page.
// Why its own component: the loading hook lives here, so a page with the switch off mounts none of it and renders exactly as before.
import { useAsync } from '../../hooks.js'
import { ErrorBox, Loading } from '../../ui.jsx'
import { ProblemDescription } from './ProblemDescription.jsx'
import { loadHldProblem } from './load.js'

// `fallback` is a function returning the old description, called only when there is nothing newer to show
export const HldDescription = ({ slug, fallback }) => {
  const q = useAsync(() => loadHldProblem(slug), [slug])
  if (q.error) return <ErrorBox error={q.error} onRetry={q.retry} />
  if (q.loading) return <Loading what="Opening the description" rows={5} />
  return q.data ? <ProblemDescription spec={q.data} /> : fallback()
}
