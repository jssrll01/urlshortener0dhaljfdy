import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import Modal from './Modal.jsx'
import Button from './Button.jsx'
import { formatDate } from '../lib/format.js'

const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export default function DatePicker({ value, onChange, placeholder = 'No expiry' }) {
  const [open, setOpen] = useState(false)
  const sel = value ? new Date(value) : null
  const valid = Boolean(sel) && !isNaN(sel.getTime())
  const [view, setView] = useState(() => {
    const b = valid ? sel : new Date()
    return new Date(b.getFullYear(), b.getMonth(), 1)
  })

  useEffect(() => {
    if (!open) return
    const b = valid ? sel : new Date()
    setView(new Date(b.getFullYear(), b.getMonth(), 1))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const cells = useMemo(() => {
    const first = view.getDay()
    const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()
    const out = []
    for (let i = 0; i < first; i++) out.push(null)
    for (let d = 1; d <= count; d++) out.push(new Date(view.getFullYear(), view.getMonth(), d))
    return out
  }, [view])

  const pick = (d) => {
    onChange(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59).toISOString())
    setOpen(false)
  }
  const inDays = (n) => pick(new Date(today.getFullYear(), today.getMonth(), today.getDate() + n))
  const shift = (n) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1))

  return (
    <>
      <button type="button" className="select-btn" onClick={() => setOpen(true)}>
        <span className={valid ? '' : 'faint'}>{valid ? formatDate(value) : placeholder}</span>
        <CalendarDays size={18} />
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Pick a date"
        footer={
          <>
            <Button variant="ghost" onClick={() => { onChange(null); setOpen(false) }}>No expiry</Button>
            <Button onClick={() => setOpen(false)}>Close</Button>
          </>
        }
      >
        <div className="cal-head">
          <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={16} /></button>
          <strong>{view.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</strong>
          <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={16} /></button>
        </div>
        <div className="cal">
          {WEEK.map((w, i) => <div className="cal-w" key={i}>{w}</div>)}
          {cells.map((d, i) =>
            d ? (
              <button
                key={i}
                type="button"
                className={'cal-d' + (same(d, today) ? ' today' : '')}
                disabled={d < today}
                aria-pressed={valid && same(d, sel)}
                onClick={() => pick(d)}
              >
                {d.getDate()}
              </button>
            ) : (
              <span key={i} />
            )
          )}
        </div>
        <div className="cal-quick">
          <button type="button" className="fchip" onClick={() => inDays(7)}>In 7 days</button>
          <button type="button" className="fchip" onClick={() => inDays(30)}>In 30 days</button>
          <button type="button" className="fchip" onClick={() => inDays(90)}>In 90 days</button>
        </div>
      </Modal>
    </>
  )
}
