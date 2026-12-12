import { memo } from 'react'

function Field({ label, error, hint, icon: Icon, right, ...props }) {
  return (
    <div className="field">
      {label && <label className="label">{label}</label>}
      <div className={'input-wrap' + (error ? ' has-error' : '')}>
        {Icon && <Icon size={18} />}
        <input className="input" autoComplete="off" autoCapitalize="off" spellCheck="false" {...props} />
        {right}
      </div>
      {error ? <div className="field-error">{error}</div> : hint ? <div className="field-hint">{hint}</div> : null}
    </div>
  )
}

export default memo(Field)
