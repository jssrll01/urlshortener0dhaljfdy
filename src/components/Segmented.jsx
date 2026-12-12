import { memo } from 'react'
import { feedback } from '../lib/feedback.js'

function Segmented({ value, options, onChange }) {
  return (
    <div className="seg" role="group">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => {
            feedback('tap')
            onChange(o.value)
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export default memo(Segmented)
