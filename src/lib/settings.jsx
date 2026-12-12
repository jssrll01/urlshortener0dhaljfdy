import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { loadJSON, saveJSON, removeKey } from './storage.js'

export const NAV_IDS = ['home', 'links', 'create', 'analytics', 'settings']

export const DEFAULTS = {
  theme: 'auto',
  accent: 'teal',
  fontSize: 16,
  radius: 'soft',
  density: 'comfortable',
  anim: 'full',
  reducedMotion: false,
  sound: false,
  haptics: true,
  navOrder: NAV_IDS,
  navLabels: {},
  codeLength: 6,
  codeStyle: 'mixed',
  codePrefix: '',
  defaultDomain: '',
  defaultExpiry: 0,
  homeLayout: 'stats',
  dateFormat: 'mdy',
  numberFormat: 'us',
  language: 'en'
}

const Ctx = createContext(null)

function sanitize(raw) {
  const s = { ...DEFAULTS, ...(raw && typeof raw === 'object' ? raw : {}) }
  const order = Array.isArray(s.navOrder) ? s.navOrder.filter((id, i, a) => NAV_IDS.includes(id) && a.indexOf(id) === i) : []
  NAV_IDS.forEach((id) => {
    if (!order.includes(id)) order.push(id)
  })
  s.navOrder = order
  if (!s.navLabels || typeof s.navLabels !== 'object') s.navLabels = {}
  s.codeLength = Math.min(12, Math.max(4, Number(s.codeLength) || 6))
  s.codePrefix = String(s.codePrefix || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 8)
  s.defaultExpiry = Number(s.defaultExpiry) || 0
  s.fontSize = [14, 16, 18].includes(Number(s.fontSize)) ? Number(s.fontSize) : 16
  return s
}

function apply(s) {
  const root = document.documentElement
  const dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
  const theme = s.theme === 'auto' ? (dark ? 'dark' : 'light') : s.theme
  root.setAttribute('data-theme', theme)
  root.setAttribute('data-accent', s.accent)
  root.setAttribute('data-radius', s.radius)
  root.setAttribute('data-density', s.density)
  root.setAttribute('data-anim', s.reducedMotion ? 'off' : s.anim)
  root.setAttribute('lang', s.language || 'en')
  root.style.fontSize = s.fontSize + 'px'
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0E1112' : '#F6F7F5')
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => sanitize(loadJSON('settings', {})))

  useEffect(() => {
    apply(settings)
    saveJSON('settings', settings)
  }, [settings])

  useEffect(() => {
    if (settings.theme !== 'auto' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = () => apply(settings)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [settings])

  const update = useCallback((patch) => setSettings((s) => sanitize({ ...s, ...patch })), [])
  const restore = useCallback((raw) => setSettings(sanitize(raw)), [])
  const reset = useCallback(() => {
    removeKey('settings')
    setSettings(sanitize({}))
  }, [])

  const value = useMemo(() => ({ settings, update, reset, restore }), [settings, update, reset, restore])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSettings() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useSettings must be used inside SettingsProvider')
  return v
}
