import { memo } from 'react'
import { Copy, Link2, Lock, MousePointerClick, Pin, Star } from 'lucide-react'
import Checkbox from './Checkbox.jsx'
import { useToast } from './Toast.jsx'
import { copyText } from '../lib/clipboard.js'
import { hostOf, shortUrl } from '../lib/url.js'
import { formatDate, formatNumber } from '../lib/format.js'
import { linkState } from '../lib/store.js'

function LinkRow({ link, index = 0, pending, selecting, selected, onOpen, onSelect }) {
  const toast = useToast()
  const st = linkState(link)

  const copy = async (e) => {
    e.stopPropagation()
    const ok = await copyText(shortUrl(link.code))
    if (ok) toast.success('Link copied')
    else toast.error('Copy failed')
  }

  const click = () => {
    if (selecting) onSelect(link.code)
    else if (onOpen) onOpen(link.code)
  }

  return (
    <div className={'link-row' + (selected ? ' sel' : '')} style={{ '--i': index }} onClick={click}>
      {selecting ? (
        <Checkbox checked={Boolean(selected)} onChange={() => onSelect(link.code)} label={'Select ' + link.code} />
      ) : (
        <div className="link-badge"><Link2 size={18} /></div>
      )}
      <div className="stack spacer" style={{ gap: 2 }}>
        <div className="link-meta">
          <strong className="trunc mono" style={{ fontSize: '0.9375rem' }}>/{link.code}</strong>
          {link.pinned && <Pin size={13} color="var(--accent)" />}
          {link.favorite && <Star size={13} color="var(--warning)" />}
          {link.password && <Lock size={13} color="var(--text-3)" />}
          {pending && <span className="chip chip-warning">Local</span>}
          {st !== 'active' && st !== 'trashed' && <span className="chip chip-error">{st}</span>}
        </div>
        <span className="muted small trunc">{link.title || hostOf(link.url)}</span>
        <span className="faint small row" style={{ gap: 6 }}>
          <MousePointerClick size={12} /> {formatNumber(link.clicks || 0)} <span>{formatDate(link.created)}</span>
          {(link.tags || []).slice(0, 2).map((t) => <span className="chip" key={t}>{t}</span>)}
        </span>
      </div>
      {!selecting && (
        <button type="button" className="btn btn-soft btn-sm btn-icon" onClick={copy} aria-label="Copy short link">
          <Copy size={16} />
        </button>
      )}
    </div>
  )
}

export default memo(LinkRow)
