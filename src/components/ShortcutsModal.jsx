import Modal from './Modal.jsx'
import Button from './Button.jsx'
import { SHORTCUTS } from '../lib/shortcuts.js'

export default function ShortcutsModal({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts" footer={<Button onClick={onClose}>Close</Button>}>
      <div className="stack" style={{ gap: 0 }}>
        {SHORTCUTS.map((s) => (
          <div className="settings-row" key={s.keys} style={{ padding: '12px 0' }}>
            <span>{s.label}</span>
            <span className="kbd">{s.keys}</span>
          </div>
        ))}
      </div>
    </Modal>
  )
}
