import { memo } from 'react'
import { AlertTriangle, Inbox, RefreshCw, WifiOff } from 'lucide-react'
import Button from './Button.jsx'

export function Skeleton({ w = '100%', h = 16, r }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: r }} />
}

export const ListSkeleton = memo(function ListSkeleton({ rows = 4 }) {
  return (
    <div className="card card-flush">
      {Array.from({ length: rows }).map((_, i) => (
        <div className="link-row" key={i}>
          <Skeleton w={40} h={40} r="var(--r-md)" />
          <div className="stack spacer" style={{ gap: 8 }}>
            <Skeleton w="55%" h={14} />
            <Skeleton w="80%" h={12} />
          </div>
          <Skeleton w={32} h={32} r="var(--r-sm)" />
        </div>
      ))}
    </div>
  )
})

export const PageSkeleton = memo(function PageSkeleton() {
  return (
    <div className="page" aria-busy="true">
      <div className="stack" style={{ gap: 10 }}>
        <Skeleton w="45%" h={28} />
        <Skeleton w="70%" h={14} />
      </div>
      <div className="grid-3">
        {[0, 1, 2].map((i) => (
          <div className="card" key={i}><Skeleton w={34} h={34} r="var(--r-md)" /><div style={{ height: 12 }} /><Skeleton w="60%" h={22} /></div>
        ))}
      </div>
      <ListSkeleton rows={3} />
    </div>
  )
})

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="state">
      <div className="state-icon"><Icon size={26} /></div>
      <h3 className="h2">{title}</h3>
      {text && <p className="muted small">{text}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ title = 'Could not load', text = 'Something went wrong. Please try again.', onRetry }) {
  return (
    <div className="state">
      <div className="state-icon error"><AlertTriangle size={26} /></div>
      <h3 className="h2">{title}</h3>
      <p className="muted small">{text}</p>
      {onRetry && <Button variant="ghost" onClick={onRetry}><RefreshCw size={16} /> Retry</Button>}
    </div>
  )
}

export function OfflineState({ onRetry }) {
  return (
    <div className="state">
      <div className="state-icon warning"><WifiOff size={26} /></div>
      <h3 className="h2">You are offline</h3>
      <p className="muted small">Changes are saved on this device and will sync when you reconnect.</p>
      {onRetry && <Button variant="ghost" onClick={onRetry}><RefreshCw size={16} /> Retry</Button>}
    </div>
  )
}
