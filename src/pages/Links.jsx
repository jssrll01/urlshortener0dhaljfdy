import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckSquare, Link2, Plus, Power, RotateCcw, Search, SearchX, Star, Tag, Trash2 } from 'lucide-react'
import PageHeader from '../components/PageHeader.jsx'
import Field from '../components/Field.jsx'
import Button from '../components/Button.jsx'
import Segmented from '../components/Segmented.jsx'
import Select from '../components/Select.jsx'
import Modal from '../components/Modal.jsx'
import TagInput from '../components/TagInput.jsx'
import LinkRow from '../components/LinkRow.jsx'
import LinkDetail from '../components/LinkSheet.jsx'
import { EmptyState, ListSkeleton } from '../components/States.jsx'
import { useToast } from '../components/Toast.jsx'
import { useReady } from '../lib/hooks.js'
import { useT } from '../lib/i18n.js'
import {
  addTags, emptyTrash, linkState, purgeLinks, restoreLinks, trashLinks, updateMany, useLinks
} from '../lib/store.js'

const SORTS = [
  { value: 'new', label: 'Newest' },
  { value: 'old', label: 'Oldest' },
  { value: 'clicks', label: 'Most clicks' },
  { value: 'az', label: 'A to Z' }
]
const FILTERS = [['all', 'All'], ['active', 'Active'], ['disabled', 'Disabled'], ['expired', 'Expired'], ['favorites', 'Favorites'], ['pinned', 'Pinned'], ['protected', 'Protected']]

function matchFilter(l, f) {
  const st = linkState(l)
  if (f === 'active') return st === 'active'
  if (f === 'disabled') return st === 'disabled'
  if (f === 'expired') return st === 'expired' || st === 'limit'
  if (f === 'favorites') return l.favorite
  if (f === 'pinned') return l.pinned
  if (f === 'protected') return l.password
  return true
}

export default function Links() {
  const t = useT()
  const toast = useToast()
  const { links, trash, pending, loaded } = useLinks()
  const ready = useReady(240)
  const [tab, setTab] = useState('links')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('new')
  const [filter, setFilter] = useState('all')
  const [group, setGroup] = useState('')
  const [selecting, setSelecting] = useState(false)
  const [sel, setSel] = useState(() => new Set())
  const [limit, setLimit] = useState(20)
  const [active, setActive] = useState(null)
  const [tagModal, setTagModal] = useState(false)
  const [newTags, setNewTags] = useState([])
  const sentinel = useRef(null)

  const source = tab === 'links' ? links : trash

  const groupOptions = useMemo(() => {
    const tags = Array.from(new Set(links.flatMap((l) => l.tags || [])))
    const folders = Array.from(new Set(links.map((l) => l.folder).filter(Boolean)))
    return [
      { value: '', label: 'All tags and folders' },
      ...tags.map((x) => ({ value: 'tag:' + x, label: 'Tag: ' + x })),
      ...folders.map((x) => ({ value: 'folder:' + x, label: 'Folder: ' + x }))
    ]
  }, [links])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    const cut = group.indexOf(':')
    const gk = cut > -1 ? group.slice(0, cut) : ''
    const gv = cut > -1 ? group.slice(cut + 1) : ''
    const list = source.filter((l) => {
      if (tab === 'links' && !matchFilter(l, filter)) return false
      if (gk === 'tag' && !(l.tags || []).includes(gv)) return false
      if (gk === 'folder' && l.folder !== gv) return false
      if (!s) return true
      return (l.code + ' ' + l.url + ' ' + (l.title || '') + ' ' + (l.tags || []).join(' ') + ' ' + (l.folder || '')).toLowerCase().includes(s)
    })
    const cmp = {
      new: (a, b) => String(b.created).localeCompare(String(a.created)),
      old: (a, b) => String(a.created).localeCompare(String(b.created)),
      clicks: (a, b) => (b.clicks || 0) - (a.clicks || 0),
      az: (a, b) => a.code.localeCompare(b.code)
    }[sort]
    return [...list].sort((a, b) => (tab === 'links' ? (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || cmp(a, b) : cmp(a, b)))
  }, [source, q, sort, filter, group, tab])

  useEffect(() => setLimit(20), [q, sort, filter, group, tab])

  useEffect(() => {
    const el = sentinel.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) setLimit((n) => n + 20)
    }, { rootMargin: '200px' })
    io.observe(el)
    return () => io.disconnect()
  }, [shown.length, limit])

  useEffect(() => {
    const on = () => {
      const el = document.getElementById('links-search')
      if (el) el.focus()
    }
    window.addEventListener('urlink:search', on)
    return () => window.removeEventListener('urlink:search', on)
  }, [])

  const exitSelect = () => {
    setSelecting(false)
    setSel(new Set())
  }

  const onSelect = useCallback((code) => {
    setSel((prev) => {
      const next = new Set(prev)
      if (next.has(code)) next.delete(code)
      else next.add(code)
      return next
    })
  }, [])

  const codes = Array.from(sel)
  const guard = (fn, msg) => {
    try {
      fn()
      if (msg) toast.success(msg)
      exitSelect()
    } catch (e) {
      toast.error(e.message || 'Something went wrong')
    }
  }

  const bulkTrash = () => {
    const c = codes
    guard(() => trashLinks(c))
    toast.success(c.length + ' moved to trash', { label: 'Undo', onClick: () => restoreLinks(c) })
  }

  const loading = !ready || (!loaded && source.length === 0)
  const visible = shown.slice(0, limit)

  return (
    <>
      <PageHeader
        title={t('links')}
        subtitle={links.length + (links.length === 1 ? ' link' : ' links')}
        action={
          <div className="toolbar">
            <Button size="sm" variant={selecting ? 'soft' : 'ghost'} onClick={() => (selecting ? exitSelect() : setSelecting(true))}>
              <CheckSquare size={16} /> {selecting ? 'Done' : 'Select'}
            </Button>
            <Link to="/create" className="btn btn-primary btn-sm btn-icon" aria-label="New link"><Plus size={18} /></Link>
          </div>
        }
      />

      <Segmented
        value={tab}
        onChange={(v) => { setTab(v); exitSelect() }}
        options={[{ value: 'links', label: 'Links (' + links.length + ')' }, { value: 'trash', label: 'Trash (' + trash.length + ')' }]}
      />

      <Field id="links-search" icon={Search} placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search links" />

      {tab === 'links' && (
        <div className="chips-scroll">
          {FILTERS.map(([v, label]) => (
            <button key={v} type="button" className="fchip" aria-pressed={filter === v} onClick={() => setFilter(v)}>{label}</button>
          ))}
        </div>
      )}

      <div className="grid-2">
        <Select value={sort} options={SORTS} onChange={setSort} />
        {tab === 'links' ? <Select value={group} options={groupOptions} onChange={setGroup} /> : (
          <Button variant="ghost" disabled={trash.length === 0} onClick={() => { emptyTrash(); toast.success('Trash emptied') }}><Trash2 size={16} /> Empty trash</Button>
        )}
      </div>

      {tab === 'trash' && trash.length > 0 && <p className="faint small">Items in the trash are deleted automatically after 30 days.</p>}

      {loading ? (
        <ListSkeleton rows={5} />
      ) : source.length === 0 ? (
        <div className="card">
          {tab === 'links' ? (
            <EmptyState icon={Link2} title="Nothing here yet" text="Short links you create will be listed here." action={<Link to="/create" className="btn btn-primary"><Plus size={18} /> New link</Link>} />
          ) : (
            <EmptyState icon={Trash2} title="Trash is empty" text="Deleted links stay here for 30 days." />
          )}
        </div>
      ) : shown.length === 0 ? (
        <div className="card"><EmptyState icon={SearchX} title="No matches" text="Try a different search or filter." /></div>
      ) : (
        <div className="card card-flush stagger">
          {visible.map((l, i) => (
            <LinkRow
              key={l.code}
              link={l}
              index={Math.min(i, 10)}
              pending={pending.has(l.code.toLowerCase())}
              selecting={selecting || tab === 'trash'}
              selected={sel.has(l.code)}
              onOpen={setActive}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
      <div ref={sentinel} className="list-end" />

      {(selecting || (tab === 'trash' && sel.size > 0)) && (
        <div className="selbar">
          <span className="count">{sel.size} selected</span>
          <Button size="sm" variant="ghost" onClick={() => setSel(new Set(shown.map((l) => l.code)))}>All</Button>
          {tab === 'links' ? (
            <>
              <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label="Enable" disabled={!sel.size} onClick={() => guard(() => updateMany(codes, { status: 'active' }), 'Enabled')}><Power size={16} /></button>
              <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label="Favorite" disabled={!sel.size} onClick={() => guard(() => updateMany(codes, { favorite: true }), 'Added to favorites')}><Star size={16} /></button>
              <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label="Add tags" disabled={!sel.size} onClick={() => setTagModal(true)}><Tag size={16} /></button>
              <button type="button" className="btn btn-danger btn-sm btn-icon" aria-label="Trash" disabled={!sel.size} onClick={bulkTrash}><Trash2 size={16} /></button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label="Restore" disabled={!sel.size} onClick={() => guard(() => restoreLinks(codes), 'Restored')}><RotateCcw size={16} /></button>
              <button type="button" className="btn btn-danger btn-sm btn-icon" aria-label="Delete forever" disabled={!sel.size} onClick={() => guard(() => purgeLinks(codes), 'Deleted permanently')}><Trash2 size={16} /></button>
            </>
          )}
        </div>
      )}

      <Modal
        open={tagModal}
        onClose={() => setTagModal(false)}
        title="Add tags"
        footer={
          <>
            <Button variant="ghost" onClick={() => setTagModal(false)}>Cancel</Button>
            <Button onClick={() => { const c = codes; setTagModal(false); guard(() => addTags(c, newTags), 'Tags added'); setNewTags([]) }}>Apply</Button>
          </>
        }
      >
        <TagInput value={newTags} onChange={setNewTags} suggestions={Array.from(new Set(links.flatMap((l) => l.tags || [])))} />
      </Modal>

      <LinkDetail code={active} onClose={() => setActive(null)} />
    </>
  )
}
