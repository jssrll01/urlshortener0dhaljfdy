import { useState } from 'react'
import { BarChart3, Cloud, Keyboard, Link2 } from 'lucide-react'
import Modal from './Modal.jsx'
import Button from './Button.jsx'

const STEPS = [
  { icon: Link2, title: 'Shorten anything', text: 'Paste a long URL on the Create tab. Add an alias, expiry, password or click limit when you need them.' },
  { icon: Cloud, title: 'Saved everywhere', text: 'Links are stored on this device first and sync to your Google Sheet whenever you are online.' },
  { icon: BarChart3, title: 'See what works', text: 'The Stats tab shows clicks over time, devices and where your visitors come from.' },
  { icon: Keyboard, title: 'Make it yours', text: 'Choose your accent color, theme and layout in Settings. On a keyboard, press ? for shortcuts.' }
]

export default function Tour({ open, onClose }) {
  const [i, setI] = useState(0)
  const step = STEPS[i]
  const Icon = step.icon
  const last = i === STEPS.length - 1

  const close = () => {
    setI(0)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Welcome to URLink"
      footer={
        <>
          <Button variant="ghost" onClick={i === 0 ? close : () => setI(i - 1)}>{i === 0 ? 'Skip' : 'Back'}</Button>
          <Button onClick={last ? close : () => setI(i + 1)}>{last ? 'Get started' : 'Next'}</Button>
        </>
      }
    >
      <div key={i} className="page-enter" style={{ textAlign: 'center' }}>
        <div className="tour-art"><Icon size={32} /></div>
        <h3 className="h2" style={{ marginBottom: 8 }}>{step.title}</h3>
        <p className="muted">{step.text}</p>
      </div>
      <div className="dots">{STEPS.map((_, n) => <i key={n} className={n === i ? 'on' : ''} />)}</div>
    </Modal>
  )
}
