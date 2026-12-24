import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans/wght.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './theme.css'
import './style.css'
import './problem/problem.css'
import { App } from './App.jsx'
import { ErrorBoundary } from './ErrorBoundary.jsx'

// the outer boundary catches what the page boundary cannot, such as a fault in the top bar
createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
)
