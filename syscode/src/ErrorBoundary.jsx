import { Component } from 'react'

// Why: a broken page must show a way out instead of going blank
export class ErrorBoundary extends Component {
  state = { failed: false }

  // React's hook for "something below threw while drawing"
  static getDerivedStateFromError() {
    return { failed: true }
  }

  // Why a full reload: it also fetches fresh files after a new deploy removed the old ones
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="page" role="alert">
        <p>Something went wrong.</p>
        <button type="button" className="btn" onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    )
  }
}
