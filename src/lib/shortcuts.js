import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export const SHORTCUTS = [
  { keys: 'n', label: 'New link' },
  { keys: '/', label: 'Search links' },
  { keys: 'g then h', label: 'Go to Home' },
  { keys: 'g then l', label: 'Go to Links' },
  { keys: 'g then a', label: 'Go to Stats' },
  { keys: 'g then s', label: 'Go to Settings' },
  { keys: '?', label: 'Show shortcuts' }
]

export function useShortcuts(onHelp) {
  const nav = useNavigate()
  useEffect(() => {
    let g = 0
    const onKey = (e) => {
      const el = e.target
      const tag = el && el.tagName ? el.tagName.toLowerCase() : ''
      if (tag === 'input' || tag === 'textarea' || (el && el.isContentEditable)) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key
      if (g && Date.now() - g < 1200) {
        g = 0
        const map = { h: '/', l: '/links', a: '/analytics', s: '/settings', c: '/create' }
        if (map[k]) {
          e.preventDefault()
          nav(map[k])
          return
        }
      }
      if (k === 'g') {
        g = Date.now()
      } else if (k === 'n') {
        e.preventDefault()
        nav('/create')
      } else if (k === '/') {
        e.preventDefault()
        window.dispatchEvent(new Event('urlink:search'))
      } else if (k === '?') {
        e.preventDefault()
        onHelp()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [nav, onHelp])
}
