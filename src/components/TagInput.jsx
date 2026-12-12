import { useState } from 'react'
import { X } from 'lucide-react'
import { cleanTags } from '../lib/url.js'

export default function TagInput({ value, onChange, suggestions = [] }) {
  const [text, setText] = useState('')

  const add = (raw) => {
    onChange(cleanTags([...value, ...String(raw).split(/[;,]/)]))
    setText('')
  }

  const onKey = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      if (text.trim()) add(text)
    } else if (e.key === 'Backspace' && !text && value.length) {
      onChange(value.slice(0, -1))
    }
  }

  const sug = suggestions.filter((s) => !value.includes(s)).slice(0, 6)

  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="taginput">
        {value.map((t) => (
          <span className="tagchip" key={t}>
            {t}
            <button type="button" aria-label={'Remove ' + t} onClick={() => onChange(value.filter((x) => x !== t))}><X size={12} /></button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          onBlur={() => text.trim() && add(text)}
          placeholder={value.length ? '' : 'Add a tag'}
          maxLength={24}
          autoCapitalize="off"
          autoComplete="off"
        />
      </div>
      {sug.length > 0 && (
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {sug.map((s) => <button key={s} type="button" className="chip" onClick={() => add(s)}>+ {s}</button>)}
        </div>
      )}
    </div>
  )
}
