import { memo } from 'react'
import { feedback } from '../lib/feedback.js'

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="toggle"
      onClick={() => {
        feedback('tap')
        onChange(!checked)
      }}
    />
  )
}

export default memo(Toggle)
