import { Suspense, useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { WifiOff } from 'lucide-react'
import BottomNav from './BottomNav.jsx'
import InstallPrompt from './InstallPrompt.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import Tour from './Tour.jsx'
import ShortcutsModal from './ShortcutsModal.jsx'
import { PageSkeleton } from './States.jsx'
import { useToast } from './Toast.jsx'
import { useOnline } from '../lib/hooks.js'
import { useSync } from '../lib/sync.js'
import { useShortcuts } from '../lib/shortcuts.js'
import { setNotifier, start, useLinks } from '../lib/store.js'
import { loadJSON, saveJSON } from '../lib/storage.js'

const SYNC_LABEL = { idle: 'Ready', syncing: 'Syncing', synced: 'Synced', local: 'Local only', offline: 'Offline', error: 'Sync error' }

function SyncStatus() {
  const { status } = useSync()
  const { queued } = useLinks()
  return (
    <span className="sync" data-s={status}>
      <i />
      {SYNC_LABEL[status] || 'Ready'}
      {queued > 0 ? ' (' + queued + ')' : ''}
    </span>
  )
}

export default function Layout() {
  const online = useOnline()
  const location = useLocation()
  const toast = useToast()
  const [tour, setTour] = useState(false)
  const [help, setHelp] = useState(false)
  const openHelp = useCallback(() => setHelp(true), [])
  useShortcuts(openHelp)

  useEffect(() => {
    setNotifier((m, t) => toast.show(m, t))
    start()
  }, [toast])

  useEffect(() => {
    let t = 0
    if (!loadJSON('tourDone', false)) t = setTimeout(() => setTour(true), 700)
    const onTour = () => setTour(true)
    const onHelp = () => setHelp(true)
    window.addEventListener('urlink:tour', onTour)
    window.addEventListener('urlink:help', onHelp)
    return () => {
      clearTimeout(t)
      window.removeEventListener('urlink:tour', onTour)
      window.removeEventListener('urlink:help', onHelp)
    }
  }, [])

  const closeTour = useCallback(() => {
    saveJSON('tourDone', true)
    setTour(false)
  }, [])

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img className="brand-mark" src="/icons/icon.svg" alt="" draggable="false" />
          <span>URLink</span>
        </div>
        <SyncStatus />
      </header>
      {!online && (
        <div className="banner" role="status"><WifiOff size={16} /> Offline - changes will sync later</div>
      )}
      <main className="scroll">
        <ErrorBoundary key={location.pathname}>
          <div key={location.pathname} className="page page-enter">
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </div>
        </ErrorBoundary>
      </main>
      <InstallPrompt />
      <BottomNav />
      <Tour open={tour} onClose={closeTour} />
      <ShortcutsModal open={help} onClose={() => setHelp(false)} />
    </div>
  )
}
