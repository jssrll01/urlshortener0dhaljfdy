import { memo, useCallback } from 'react'
import { Loader2 } from 'lucide-react'
import { feedback } from '../lib/feedback.js'

function Button({ variant = 'primary', size, block, icon, loading, disabled, onClick, className = '', children, type = 'button', ...rest }) {
  const handle = useCallback((e) => {
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()
    const d = Math.max(rect.width, rect.height) * 2
    const span = document.createElement('span')
    span.className = 'ripple'
    span.style.width = span.style.height = d + 'px'
    span.style.left = e.clientX - rect.left - d / 2 + 'px'
    span.style.top = e.clientY - rect.top - d / 2 + 'px'
    el.appendChild(span)
    span.addEventListener('animationend', () => span.remove())
    setTimeout(() => span.remove(), 800)
    feedback('tap')
    if (onClick) onClick(e)
  }, [onClick])

  const cls = ['btn', 'btn-' + variant, size === 'sm' ? 'btn-sm' : '', block ? 'btn-block' : '', icon ? 'btn-icon' : '', className].filter(Boolean).join(' ')
  return (
    <button type={type} className={cls} disabled={disabled || loading} onClick={handle} {...rest}>
      {loading ? <Loader2 size={18} className="spin" /> : children}
    </button>
  )
}

export default memo(Button)
