import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans/wght.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './theme.css'
import './style.css'
import './problem/problem.css'
import { App } from './App.jsx'
import { ErrorBoundary } from './ErrorBoundary.jsx'
import { browser, watchReleases } from './fresh.js'
import { LoadError } from './Waiting.jsx'

// Why only in a build: the dev server has no releases, and its page names another script
if (import.meta.env.PROD) watchReleases(window, browser())

// Why an error and not the browser's data when the check fails: a signed-in person must never be shown other work as theirs
async function start() {
  // Why the literal test: without the variable the build drops this branch, and with it all account code
  if (import.meta.env.VITE_API_URL) {
    try {
      const { connect } = await import('./account/start.js')
      await connect(import.meta.env.VITE_API_URL)
    } catch {
      return (
        <div className="page">
          <LoadError code={0} error="Could not check whether you are signed in. Check your connection and reload." />
        </div>
      )
    }
  }
  return <App />
}

// the outer boundary catches what the page boundary cannot, such as a fault in the top bar
start().then((screen) => createRoot(document.getElementById('root')).render(<ErrorBoundary>{screen}</ErrorBoundary>))
