import { useMemo, useSyncExternalStore } from 'react'
import { loadJSON, saveJSON } from './storage.js'
import * as api from './api.js'
import { setSync } from './sync.js'
import { normalizeUrl, makeCode, validAlias, hostOf, cleanTags, setConfigDomain } from './url.js'
import { logActivity, clearActivity } from './activity.js'

let state = {
  links: loadJSON('links', []),
  queue: loadJSON('queue', []),
  loaded: false,
  loading: false,
  error: null,
  backend: 'unknown'
}
const subs = new Set()
let notifier = null
let timer = 0
let flushing = false
let started = false
const stamps = []

function emit(patch) {
  state = { ...state, ...patch }
  if (patch.links) saveJSON('links', state.links)
  if (patch.queue) saveJSON('queue', state.queue)
  subs.forEach((f) => f())
}

function subscribe(f) {
  subs.add(f)
  return () => subs.delete(f)
}

export function setNotifier(fn) {
  notifier = fn
}

function notify(msg, type) {
  if (notifier) notifier(msg, type || 'warning')
}

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase()

function stripLink(l) {
  const { newPassword, clearPassword, ...rest } = l
  return rest
}

function applyOp(links, op) {
  if (op.type === 'delete') return links.filter((l) => !same(l.code, op.code))
  const clean = stripLink(op.link)
  const has = links.some((l) => same(l.code, op.code))
  if (!has) return [clean, ...links]
  return links.map((l) => (same(l.code, op.code) ? { ...clean, clicks: l.clicks } : l))
}

function enqueue(op) {
  let q = state.queue
  const idx = q.findIndex((o) => same(o.code, op.code))
  const full = { ...op, id: uid(), at: Date.now() }
  if (idx === -1) return [...q, full]
  const prev = q[idx]
  if (op.type === 'delete') {
    return prev.type === 'create' ? q.filter((_, i) => i !== idx) : q.map((o, i) => (i === idx ? full : o))
  }
  const merged = { ...(prev.link || {}), ...op.link }
  if (op.link.newPassword) delete merged.clearPassword
  if (op.link.clearPassword) delete merged.newPassword
  const type = prev.type === 'create' ? 'create' : 'update'
  return q.map((o, i) => (i === idx ? { ...full, type, link: merged } : o))
}

function scheduleFlush(ms) {
  clearTimeout(timer)
  timer = setTimeout(flush, ms || 500)
}

function commit(op) {
  const links = applyOp(state.links, op)
  emit({ links, queue: enqueue(op) })
  scheduleFlush()
}

export async function flush() {
  if (flushing) return
  if (!navigator.onLine) {
    setSync('offline')
    emit({ loaded: true })
    return
  }
  flushing = true
  const was = state.backend
  emit({ loading: true })
  try {
    setSync('syncing')
    const batch = state.queue.slice(0, 100)
    const res = batch.length ? await api.syncOps(batch) : await api.getLinks()
    const sent = new Set(batch.map((o) => o.id))
    const remaining = state.queue.filter((o) => !sent.has(o.id))
    let links = Array.isArray(res.links) ? res.links : []
    for (const o of remaining) links = applyOp(links, o)
    emit({ links, queue: remaining, loaded: true, loading: false, error: null, backend: 'ok' })
    setSync(remaining.length ? 'syncing' : 'synced')
    ;(res.errors || []).forEach((e) => {
      notify(e.error === 'exists' ? 'Alias "' + e.code + '" already exists in the sheet' : 'Could not sync "' + e.code + '"', 'warning')
    })
    if (remaining.length) setTimeout(flush, 300)
  } catch (e) {
    const c = e.code
    setSync(c === 'auth' || c === 'server' ? 'error' : c === 'network' ? (navigator.onLine ? 'error' : 'offline') : 'local')
    if (c === 'auth' && was !== 'auth') notify('Access key rejected. Update it in Settings.', 'error')
    emit({
      loaded: true,
      loading: false,
      error: c === 'server' ? e : null,
      backend: c === 'auth' ? 'auth' : c === 'unavailable' || c === 'unconfigured' ? 'local' : 'error'
    })
  } finally {
    flushing = false
  }
}

function autoPurge() {
  const cutoff = Date.now() - 30 * 86400000
  const old = state.links.filter((l) => l.deletedAt && new Date(l.deletedAt).getTime() < cutoff).map((l) => l.code)
  if (old.length) purgeLinks(old)
}

export function start() {
  if (started) return
  started = true
  api.getConfig().then((c) => setConfigDomain(c && c.domain)).catch(() => {})
  autoPurge()
  flush()
  window.addEventListener('online', () => flush())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') flush()
  })
  setInterval(() => {
    if (document.visibilityState === 'visible') flush()
  }, 60000)
}

export function useLinks() {
  const s = useSyncExternalStore(subscribe, () => state, () => state)
  return useMemo(() => {
    return {
      all: s.links,
      links: s.links.filter((l) => !l.deletedAt),
      trash: s.links.filter((l) => l.deletedAt),
      pending: new Set(s.queue.map((o) => o.code.toLowerCase())),
      loaded: s.loaded,
      loading: s.loading,
      error: s.error,
      backend: s.backend,
      queued: s.queue.length
    }
  }, [s])
}

export function linkState(l) {
  if (l.deletedAt) return 'trashed'
  if (l.status !== 'active') return 'disabled'
  if (l.expires && new Date(l.expires).getTime() < Date.now()) return 'expired'
  if (l.clickLimit > 0 && (l.clicks || 0) >= l.clickLimit) return 'limit'
  return 'active'
}

function taken(code) {
  return state.links.some((l) => same(l.code, code))
}

function throttle() {
  const now = Date.now()
  while (stamps.length && now - stamps[0] > 60000) stamps.shift()
  if (stamps.length >= 20) throw new Error('Too many links created. Wait a minute and try again.')
  stamps.push(now)
}

export function findDuplicate(url) {
  const n = normalizeUrl(url)
  if (!n.ok) return null
  return state.links.find((l) => !l.deletedAt && l.url === n.url) || null
}

export function createLink(input) {
  const n = normalizeUrl(input.url)
  if (!n.ok) throw new Error(n.error)
  const s = loadJSON('settings', {})
  let code = String(input.alias || '').trim()
  if (code) {
    const bad = validAlias(code)
    if (bad) throw new Error(bad)
    if (taken(code)) throw new Error('That alias is already taken')
  } else {
    let tries = 0
    do {
      code = makeCode({ length: s.codeLength || 6, style: s.codeStyle || 'mixed', prefix: s.codePrefix || '' })
      tries++
    } while (taken(code) && tries < 20)
    if (taken(code)) throw new Error('Could not generate a unique code')
  }
  throttle()
  const now = new Date().toISOString()
  const link = {
    code,
    url: n.url,
    title: String(input.title || '').trim() || hostOf(n.url),
    clicks: 0,
    created: now,
    expires: input.expires || null,
    tags: cleanTags(input.tags),
    password: Boolean(input.password),
    status: 'active',
    folder: String(input.folder || '').trim(),
    favorite: false,
    pinned: false,
    clickLimit: Math.max(0, Number(input.clickLimit) || 0),
    deletedAt: null,
    updated: now
  }
  commit({ type: 'create', code, link: { ...link, newPassword: input.password || undefined } })
  logActivity('create', code)
  return link
}

function applyPatch(code, patch) {
  const cur = state.links.find((l) => same(l.code, code))
  if (!cur) throw new Error('Link not found')
  const next = { ...cur }
  if (patch.url !== undefined) {
    const n = normalizeUrl(patch.url)
    if (!n.ok) throw new Error(n.error)
    next.url = n.url
  }
  ;['title', 'expires', 'folder', 'status', 'favorite', 'pinned', 'deletedAt'].forEach((k) => {
    if (patch[k] !== undefined) next[k] = patch[k]
  })
  if (!String(next.title || '').trim()) next.title = hostOf(next.url)
  if (patch.tags !== undefined) next.tags = cleanTags(patch.tags)
  if (patch.clickLimit !== undefined) next.clickLimit = Math.max(0, Number(patch.clickLimit) || 0)
  const extra = {}
  if (patch.newPassword) {
    next.password = true
    extra.newPassword = patch.newPassword
  } else if (patch.clearPassword) {
    next.password = false
    extra.clearPassword = true
  }
  next.updated = new Date().toISOString()
  commit({ type: 'update', code: cur.code, link: { ...next, ...extra } })
  return next
}

export function updateLink(code, patch) {
  const next = applyPatch(code, patch)
  logActivity('update', code)
  return next
}

export function updateMany(codes, patch) {
  codes.forEach((c) => applyPatch(c, patch))
  logActivity('update', '', codes.length + ' links')
}

export function addTags(codes, tags) {
  const add = cleanTags(tags)
  codes.forEach((c) => {
    const cur = state.links.find((l) => same(l.code, c))
    if (cur) applyPatch(c, { tags: [...(cur.tags || []), ...add] })
  })
  logActivity('update', '', 'tags on ' + codes.length + ' links')
}

export function trashLinks(codes) {
  const now = new Date().toISOString()
  codes.forEach((c) => applyPatch(c, { deletedAt: now }))
  logActivity('trash', codes.length === 1 ? codes[0] : '', codes.length > 1 ? codes.length + ' links' : '')
}

export function restoreLinks(codes) {
  codes.forEach((c) => applyPatch(c, { deletedAt: null }))
  logActivity('restore', codes.length === 1 ? codes[0] : '', codes.length > 1 ? codes.length + ' links' : '')
}

export function purgeLinks(codes) {
  codes.forEach((c) => commit({ type: 'delete', code: c }))
  logActivity('purge', codes.length === 1 ? codes[0] : '', codes.length > 1 ? codes.length + ' links' : '')
}

export function emptyTrash() {
  purgeLinks(state.links.filter((l) => l.deletedAt).map((l) => l.code))
}

export function importLinks(rows) {
  const s = loadJSON('settings', {})
  let added = 0
  let skipped = 0
  rows.slice(0, 1000).forEach((r) => {
    const n = normalizeUrl(r && r.url)
    if (!n.ok) {
      skipped++
      return
    }
    let code = String(r.code || r.alias || '').trim()
    if (code && (validAlias(code) || taken(code))) code = ''
    if (!code) {
      let i = 0
      do {
        code = makeCode({ length: s.codeLength || 6, style: s.codeStyle || 'mixed', prefix: s.codePrefix || '' })
        i++
      } while (taken(code) && i < 20)
      if (taken(code)) {
        skipped++
        return
      }
    }
    const now = new Date().toISOString()
    const made = r.created && !isNaN(new Date(r.created).getTime()) ? new Date(r.created).toISOString() : now
    const exp = r.expires && !isNaN(new Date(r.expires).getTime()) ? new Date(r.expires).toISOString() : null
    commit({
      type: 'create',
      code,
      link: {
        code,
        url: n.url,
        title: String(r.title || '').trim() || hostOf(n.url),
        clicks: 0,
        created: made,
        expires: exp,
        tags: cleanTags(r.tags),
        password: false,
        status: r.status === 'disabled' ? 'disabled' : 'active',
        folder: String(r.folder || '').trim(),
        favorite: false,
        pinned: false,
        clickLimit: 0,
        deletedAt: null,
        updated: now
      }
    })
    added++
  })
  if (added) logActivity('import', '', added + ' links')
  return { added, skipped }
}

export function resetLocal() {
  emit({ links: [], queue: [] })
  clearActivity()
}
