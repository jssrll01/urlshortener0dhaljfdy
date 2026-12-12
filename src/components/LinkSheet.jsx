import { useEffect, useState } from 'react'
import { Copy, ExternalLink, Mail, MessageCircle, MessageSquare, Pencil, Pin, Power, QrCode, Send, Share2, Star, Trash2 } from 'lucide-react'
import Modal from './Modal.jsx'
import LinkForm from './LinkForm.jsx'
import QRCode from './QRCode.jsx'
import { useToast } from './Toast.jsx'
import { useLinks, updateLink, trashLinks, restoreLinks, linkState } from '../lib/store.js'
import { copyText } from '../lib/clipboard.js'
import { hostOf, shortUrl } from '../lib/url.js'
import { formatDate, formatNumber } from '../lib/format.js'
import { canShare, nativeShare, shareTargets } from '../lib/share.js'

const SHARE_ICONS = { whatsapp: MessageCircle, telegram: Send, email: Mail, sms: MessageSquare }

export default function LinkDetail({ code, onClose }) {
  const { all } = useLinks()
  const toast = useToast()
  const link = code ? all.find((l) => l.code === code) : null
  const [editing, setEditing] = useState(false)
  const [qr, setQr] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setEditing(false)
    setQr(false)
  }, [code])

  if (!link) return null
  const short = shortUrl(link.code)
  const st = linkState(link)

  const copy = async () => {
    const ok = await copyText(short)
    if (ok) toast.success('Link copied')
    else toast.error('Copy failed')
  }

  const run = (fn, msg) => {
    try {
      fn()
      if (msg) toast.success(msg)
    } catch (e) {
      toast.error(e.message || 'Something went wrong')
    }
  }

  const share = async () => {
    const done = await nativeShare({ title: link.title || link.code, url: short })
    if (!done) copy()
  }

  const trash = () => {
    run(() => trashLinks([link.code]))
    toast.success('Moved to trash', { label: 'Undo', onClick: () => restoreLinks([link.code]) })
    onClose()
  }

  const save = async (v) => {
    setBusy(true)
    try {
      updateLink(link.code, {
        url: v.url,
        title: v.title,
        expires: v.expires,
        clickLimit: v.clickLimit,
        tags: v.tags,
        folder: v.folder,
        newPassword: v.password || undefined,
        clearPassword: v.clearPassword && !v.password
      })
      toast.success('Changes saved')
      setEditing(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Modal open={!editing} onClose={onClose} title={'/' + link.code}>
        <div className="stack" style={{ gap: 16 }}>
          <div className="shortbox">
            <span className="trunc spacer">{short}</span>
            <button type="button" className="btn btn-soft btn-sm btn-icon" onClick={copy} aria-label="Copy"><Copy size={16} /></button>
          </div>
          <div className="stack" style={{ gap: 2 }}>
            <strong className="trunc">{link.title || hostOf(link.url)}</strong>
            <span className="muted small trunc">{link.url}</span>
          </div>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {st !== 'active' && <span className="chip chip-error">{st}</span>}
            {link.password && <span className="chip chip-info">Password</span>}
            {link.folder && <span className="chip">{link.folder}</span>}
            {(link.tags || []).map((t) => <span className="chip" key={t}>{t}</span>)}
          </div>
          <div className="grid-3">
            <div className="stack" style={{ gap: 2 }}><span className="stat-value">{formatNumber(link.clicks || 0)}</span><span className="stat-label">Clicks</span></div>
            <div className="stack" style={{ gap: 2 }}><span className="small" style={{ fontWeight: 650 }}>{formatDate(link.created)}</span><span className="stat-label">Created</span></div>
            <div className="stack" style={{ gap: 2 }}><span className="small" style={{ fontWeight: 650 }}>{link.expires ? formatDate(link.expires) : 'Never'}</span><span className="stat-label">Expires</span></div>
          </div>

          <div className="actions">
            <button type="button" className="action" onClick={() => setEditing(true)}><Pencil size={18} />Edit</button>
            <button type="button" className={'action' + (link.pinned ? ' on' : '')} onClick={() => run(() => updateLink(link.code, { pinned: !link.pinned }))}><Pin size={18} />{link.pinned ? 'Unpin' : 'Pin'}</button>
            <button type="button" className={'action' + (link.favorite ? ' on' : '')} onClick={() => run(() => updateLink(link.code, { favorite: !link.favorite }))}><Star size={18} />Favorite</button>
            <button type="button" className={'action' + (link.status === 'active' ? ' on' : '')} onClick={() => run(() => updateLink(link.code, { status: link.status === 'active' ? 'disabled' : 'active' }))}><Power size={18} />{link.status === 'active' ? 'Enabled' : 'Disabled'}</button>
            <button type="button" className={'action' + (qr ? ' on' : '')} onClick={() => setQr((v) => !v)}><QrCode size={18} />QR</button>
            <button type="button" className="action" onClick={share}><Share2 size={18} />Share</button>
            <a className="action" href={link.url} target="_blank" rel="noreferrer"><ExternalLink size={18} />Open</a>
            <button type="button" className="action danger" onClick={trash}><Trash2 size={18} />Trash</button>
          </div>

          {qr && <QRCode text={short} name={'urlink-' + link.code} />}

          {!canShare() && (
            <div className="share-row">
              {shareTargets(short, link.title).map((t) => {
                const Icon = SHARE_ICONS[t.id]
                return <a key={t.id} href={t.href} target="_blank" rel="noreferrer"><Icon size={14} />{t.label}</a>
              })}
            </div>
          )}
        </div>
      </Modal>

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit link">
        <LinkForm mode="edit" initial={link} busy={busy} submitLabel="Save changes" onSubmit={save} />
      </Modal>
    </>
  )
}
