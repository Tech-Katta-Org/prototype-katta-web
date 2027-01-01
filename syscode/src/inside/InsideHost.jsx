// Why this file: the panel's code is fetched only when a part is first opened, and its failure stays inside the pane
import { lazy, Suspense } from 'react'
import { ErrorBoundary } from '../ErrorBoundary.jsx'

const InsidePanel = lazy(() => import('./InsidePanel.jsx'))

export const InsideHost = ({ inside }) => (
  <ErrorBoundary>
    <Suspense fallback={<p className="scroll quiet">Loading.</p>}>
      <InsidePanel inside={inside} />
    </Suspense>
  </ErrorBoundary>
)
