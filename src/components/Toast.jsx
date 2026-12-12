import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import { feedback } from '../lib/feedback.js'

const Ctx = createContext(null)
const ICONS = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info }

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const idRef = useRef(0)

  const dismiss = useCallback((id) => {
    setItems((l) => l.map((t) => (t.id === id ? { ...t, out: true } : t)))
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 240)
  }, [])

  const push = useCallback((message, type = 'info', duration = 3200, action) => {
    const id = ++idRef.current
    setItems((l) => [...l.slice(-2), { id, message, type, action }])
    setTimeout(() => dismiss(id), action ? Math.max(duration, 5500) : duration)
    feedback(type === 'error' ? 'error' : type === 'success' ? 'success' : 'tap')
    return id
  }, [dismiss])

  const api = useMemo(() => ({
    show: push,
    success: (m, a) => push(m, 'success', 3200, a),
    error: (m) => push(m, 'error', 4200),
    warning: (m) => push(m, 'warning'),
    info: (m) => push(m, 'info'),
    dismiss
  }), [push, dismiss])

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => {
          const Icon = ICONS[t.type] || Info
          return (
            <div key={t.id} className={'toast toast-' + t.type + (t.out ? ' out' : '')} onClick={() => dismiss(t.id)}>
              <Icon size={20} />
              <span>{t.message}</span>
              {t.action && (
                <button
                  type="button"
                  className="toast-action"
                  onClick={(e) => {
                    e.stopPropagation()
                    t.action.onClick()
                    dismiss(t.id)
                  }}
                >
                  {t.action.label}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useToast must be used inside ToastProvider')
  return v
}
