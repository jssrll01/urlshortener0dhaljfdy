import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ClipboardPaste, Folder, Gauge, Hash, Link2, Lock, Megaphone, Type } from 'lucide-react'
import Field from './Field.jsx'
import Button from './Button.jsx'
import Modal from './Modal.jsx'
import DatePicker from './DatePicker.jsx'
import TagInput from './TagInput.jsx'
import { useToast } from './Toast.jsx'
import { useLinks, findDuplicate } from '../lib/store.js'
import { getTitle } from '../lib/api.js'
import { addUtm, normalizeUrl, shortUrl } from '../lib/url.js'
import { copyText } from '../lib/clipboard.js'

export default function LinkForm({ mode = 'new', initial = {}, busy, submitLabel = 'Save', onSubmit }) {
  const toast = useToast()
  const { links } = useLinks()
  const isEdit = mode === 'edit'
  const [url, setUrl] = useState(initial.url || '')
  const [alias, setAlias] = useState('')
  const [title, setTitle] = useState(initial.title || '')
  const [expires, setExpires] = useState(initial.expires || null)
  const [limit, setLimit] = useState(initial.clickLimit ? String(initial.clickLimit) : '')
  const [password, setPassword] = useState('')
  const [removePw, setRemovePw] = useState(false)
  const [tags, setTags] = useState(initial.tags || [])
  const [folder, setFolder] = useState(initial.folder || '')
  const [adv, setAdv] = useState(isEdit)
  const [error, setError] = useState('')
  const [utmOpen, setUtmOpen] = useState(false)
  const [utm, setUtm] = useState({ source: '', medium: '', campaign: '', term: '', content: '' })
  const [fetching, setFetching] = useState(false)
  const [dup, setDup] = useState(null)

  useEffect(() => {
    if (isEdit) return undefined
    const t = setTimeout(() => setDup(url.trim().length > 3 ? findDuplicate(url) : null), 350)
    return () => clearTimeout(t)
  }, [url, isEdit])

  const allTags = useMemo(() => Array.from(new Set(links.flatMap((l) => l.tags || []))), [links])
  const allFolders = useMemo(() => Array.from(new Set(links.map((l) => l.folder).filter(Boolean))), [links])

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) setUrl(text.trim())
    } catch (e) {
      toast.warning('Clipboard access was blocked')
    }
  }

  const fetchTitle = async () => {
    const n = normalizeUrl(url)
    if (!n.ok) {
      toast.error(n.error)
      return
    }
    setFetching(true)
    try {
      const r = await getTitle(n.url)
      if (r.title) {
        setTitle(r.title)
        setAdv(true)
        toast.success('Title fetched')
      } else toast.info('No title found for that page')
    } catch (e) {
      toast.warning('Title lookup needs the online backend')
    } finally {
      setFetching(false)
    }
  }

  const applyUtm = () => {
    const n = normalizeUrl(url)
    if (!n.ok) {
      toast.error('Enter a valid URL first')
      return
    }
    setUrl(addUtm(n.url, utm))
    setUtmOpen(false)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await onSubmit({ url, alias, title, expires, clickLimit: limit, password, clearPassword: removePw, tags, folder: folder.trim() })
    } catch (err) {
      setError(err.message || 'Could not save')
    }
  }

  const aliasErr = error && /alias/i.test(error) ? error : ''
  const urlErr = error && !aliasErr ? error : ''

  return (
    <>
      <form className="stack" style={{ gap: 20 }} onSubmit={submit} noValidate>
        <Field
          label="Destination URL"
          icon={Link2}
          inputMode="url"
          placeholder="https://example.com/long/path"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          error={urlErr}
          right={<button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={paste} aria-label="Paste from clipboard"><ClipboardPaste size={16} /></button>}
        />
        <div className="row" style={{ gap: 8 }}>
          <Button size="sm" variant="soft" onClick={() => setUtmOpen(true)}><Megaphone size={16} /> UTM</Button>
          <Button size="sm" variant="soft" loading={fetching} onClick={fetchTitle}><Type size={16} /> Get title</Button>
        </div>

        {dup && (
          <div className="dup">
            <span>Already shortened as /{dup.code}</span>
            <Button size="sm" variant="ghost" onClick={async () => { const ok = await copyText(shortUrl(dup.code)); if (ok) toast.success('Link copied') }}>Copy</Button>
          </div>
        )}

        {isEdit ? (
          <div className="field">
            <span className="label">Short code</span>
            <div className="shortbox">/{initial.code}</div>
          </div>
        ) : (
          <Field
            label="Custom alias (optional)"
            icon={Hash}
            placeholder="my-link"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            hint="Leave empty to generate a code."
            error={aliasErr}
          />
        )}

        {!isEdit && (
          <button type="button" className="btn btn-ghost" onClick={() => setAdv((v) => !v)} aria-expanded={adv}>
            More options <ChevronDown size={16} style={{ transform: adv ? 'rotate(180deg)' : 'none', transition: 'transform var(--dur-2) var(--ease)' }} />
          </button>
        )}

        {adv && (
          <div className="stack page-enter" style={{ gap: 20 }}>
            <Field label="Title" icon={Type} placeholder="Page title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
            <div className="field">
              <span className="label">Expiry date</span>
              <DatePicker value={expires} onChange={setExpires} />
            </div>
            <Field label="Click limit" icon={Gauge} inputMode="numeric" placeholder="Unlimited" value={limit} onChange={(e) => setLimit(e.target.value.replace(/[^0-9]/g, '').slice(0, 7))} />
            {isEdit && initial.password && (
              <div className="row">
                <span className="muted small spacer">Password protected</span>
                <Button size="sm" variant={removePw ? 'danger' : 'ghost'} onClick={() => setRemovePw((v) => !v)}>{removePw ? 'Will be removed' : 'Remove'}</Button>
              </div>
            )}
            {!removePw && (
              <Field
                label={isEdit && initial.password ? 'New password' : 'Password (optional)'}
                icon={Lock}
                type="password"
                placeholder="Visitors must enter it"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                maxLength={128}
              />
            )}
            <div className="field">
              <span className="label">Tags</span>
              <TagInput value={tags} onChange={setTags} suggestions={allTags} />
            </div>
            <div className="field">
              <Field label="Folder" icon={Folder} placeholder="e.g. Marketing" value={folder} onChange={(e) => setFolder(e.target.value)} maxLength={60} />
              {allFolders.length > 0 && (
                <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  {allFolders.slice(0, 6).map((f) => <button key={f} type="button" className="chip" onClick={() => setFolder(f)}>{f}</button>)}
                </div>
              )}
            </div>
          </div>
        )}

        <Button type="submit" block loading={busy}>{submitLabel}</Button>
      </form>

      <Modal
        open={utmOpen}
        onClose={() => setUtmOpen(false)}
        title="UTM builder"
        footer={
          <>
            <Button variant="ghost" onClick={() => setUtmOpen(false)}>Cancel</Button>
            <Button onClick={applyUtm}>Apply</Button>
          </>
        }
      >
        <div className="stack">
          {['source', 'medium', 'campaign', 'term', 'content'].map((k) => (
            <Field
              key={k}
              label={'utm_' + k}
              placeholder={k === 'source' ? 'newsletter' : k === 'medium' ? 'email' : k === 'campaign' ? 'spring_sale' : 'optional'}
              value={utm[k]}
              onChange={(e) => setUtm((u) => ({ ...u, [k]: e.target.value }))}
            />
          ))}
        </div>
      </Modal>
    </>
  )
}
