import { memo } from 'react'
import { Check } from 'lucide-react'
import { feedback } from '../lib/feedback.js'

function Checkbox({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label || 'Select'}
      className="checkbox"
      onClick={(e) => {
        e.stopPropagation()
        feedback('tap')
        onChange(!checked)
      }}
    >
      <Check size={16} strokeWidth={3} />
    </button>
  )
}

export default memo(Checkbox)
