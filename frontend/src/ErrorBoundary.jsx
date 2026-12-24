// ErrorBoundary: catches a render error (or a failed lazy chunk) below it and shows a friendly page with a way out, so a bug or a lost
// connection never leaves a white screen. It is a class because React has no hook for this.
import { Component } from 'react'
import { errorKind, errorText } from './hooks.js'
import { BASE } from './paths.js'
import { releaseGuard } from './release.js'
import { Loading } from './ui.jsx'

// Why `resetKey`: the boundary around the page is keyed by the route, so moving to another page clears the failure while the header
// (outside the boundary) stays usable; without it a failed page would keep showing its error for every later page.
export class ErrorBoundary extends Component {
  state = { error: null }

  // Why this static method: React calls it during render, so the fallback shows in the same pass as the error, with no flash of a blank tree.
  static getDerivedStateFromError(error) {
    return { error }
  }

  // Logged for developers and left out of the page: a reader gets the friendly text, never the stack.
  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('Page failed to render', error, info && info.componentStack)
    // Only here does a failed download reload the page by itself: the reader has nothing left to work on. A render error is not one, and does nothing
    releaseGuard.chunkFailed(error, () => this.mounted && this.state.error === error)
    // the check has just started: draw the skeleton now, before the error page is painted
    this.forceUpdate()
  }

  // the check of a failed chunk ends later than the error arrives, so the boundary must hear of it to swap the skeleton for the error page
  componentDidMount() {
    this.mounted = true
    this.unsubscribe = releaseGuard.subscribe(() => this.state.error && this.forceUpdate())
  }

  componentWillUnmount() {
    this.mounted = false
    this.unsubscribe()
  }

  componentDidUpdate(prev) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const kind = errorKind(error)
    const network = kind !== 'other'
    // while we ask whether a new release is out (and maybe reload), an error page would only flash and alarm
    if (network && releaseGuard.checking()) return <div className="page narrow"><Loading rows={5} /></div>
    return (
      <div className="page narrow" role="alert">
        <h1>{kind === 'offline' ? 'You are offline' : 'Something went wrong'}</h1>
        <p>{network ? errorText(error) : 'This page hit a problem and could not be shown. Your saved work is safe.'}</p>
        <p className="boundary-actions">
          {/* onRetry lets the app rebuild what cached the failure (a lazy page remembers its failed download), so "Try again" really tries again */}
          <button type="button" className="btn primary" onClick={() => { this.props.onRetry?.(); this.setState({ error: null }) }}>Try again</button>
          <button type="button" className="btn" onClick={() => window.location.reload()}>Reload the page</button>
          <a className="btn ghost" href={BASE}>Go home</a>
        </p>
      </div>
    )
  }
}
