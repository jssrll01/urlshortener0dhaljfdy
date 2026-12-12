import { Component } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('URLink error:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    const chunk = /Loading chunk|dynamically imported module|Failed to fetch/i.test(String(this.state.error && this.state.error.message))
    return (
      <div className="fatal">
        <div className="card">
          <div className="state-icon error"><AlertTriangle size={28} /></div>
          <h2 className="h2">{chunk ? 'Update needed' : 'Something went wrong'}</h2>
          <p className="muted small">
            {chunk ? 'A new version is available. Reload to continue.' : 'The app hit an unexpected problem. Your links are safe.'}
          </p>
          <div className="row">
            {!chunk && (
              <button className="btn btn-ghost" onClick={() => this.setState({ error: null })}>Try again</button>
            )}
            <button className="btn btn-primary" onClick={() => window.location.reload()}>
              <RefreshCw size={16} /> Reload
            </button>
          </div>
        </div>
      </div>
    )
  }
}
