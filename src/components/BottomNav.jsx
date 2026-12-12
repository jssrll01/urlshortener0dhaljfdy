import { memo } from 'react'
import { NavLink } from 'react-router-dom'
import { BarChart3, Home, Link2, Plus, Settings } from 'lucide-react'
import { useSettings } from '../lib/settings.jsx'
import { useT } from '../lib/i18n.js'
import { feedback } from '../lib/feedback.js'

const ITEMS = {
  home: { to: '/', icon: Home, key: 'home' },
  links: { to: '/links', icon: Link2, key: 'links' },
  create: { to: '/create', icon: Plus, key: 'create', fab: true },
  analytics: { to: '/analytics', icon: BarChart3, key: 'stats' },
  settings: { to: '/settings', icon: Settings, key: 'settings' }
}

function BottomNav() {
  const { settings } = useSettings()
  const t = useT()
  return (
    <nav className="nav" aria-label="Main">
      <div className="nav-inner">
        {settings.navOrder.map((id) => {
          const it = ITEMS[id]
          if (!it) return null
          const Icon = it.icon
          const label = (settings.navLabels && settings.navLabels[id]) || t(it.key)
          return (
            <NavLink
              key={id}
              to={it.to}
              end={it.to === '/'}
              onClick={() => feedback('tap')}
              className={({ isActive }) => 'nav-item' + (it.fab ? ' nav-fab' : '') + (isActive ? ' active' : '')}
            >
              {it.fab ? <span className="fab-bubble"><Icon size={20} /></span> : <Icon size={22} />}
              <span>{label}</span>
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}

export default memo(BottomNav)
