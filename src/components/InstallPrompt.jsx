import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import Button from './Button.jsx'
import { loadJSON, saveJSON } from '../lib/storage.js'

export default function InstallPrompt() {
  const [evt, setEvt] = useState(null)

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault()
      if (loadJSON('installDismissed', false)) return
      setEvt(e)
    }
    const onInstalled = () => setEvt(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!evt) return null
  const install = async () => {
    try {
      evt.prompt()
      await evt.userChoice
    } catch (e) {}
    setEvt(null)
  }
  const dismiss = () => {
    saveJSON('installDismissed', true)
    setEvt(null)
  }
  return (
    <div className="install" role="dialog" aria-label="Install URLink">
      <div className="link-badge"><Download size={18} /></div>
      <div className="stack spacer" style={{ gap: 0 }}>
        <strong>Install URLink</strong>
        <span className="muted small">Quick access, works offline.</span>
      </div>
      <Button size="sm" onClick={install}>Install</Button>
      <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={dismiss} aria-label="Dismiss"><X size={16} /></button>
    </div>
  )
}
