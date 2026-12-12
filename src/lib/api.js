import { loadJSON } from './storage.js'

function fail(message, code, status) {
  const e = new Error(message)
  e.code = code
  e.status = status
  return e
}

async function request(path, opts = {}) {
  const conn = loadJSON('conn', {})
  const headers = { Accept: 'application/json', 'x-admin-key': conn.key || '' }
  if (opts.body) headers['Content-Type'] = 'application/json'
  let res
  try {
    res = await fetch(path, { ...opts, headers, cache: 'no-store' })
  } catch (e) {
    throw fail('Network error', 'network', 0)
  }
  const type = res.headers.get('content-type') || ''
  if (type.indexOf('application/json') === -1) throw fail('Backend not available', 'unavailable', res.status)
  const data = await res.json().catch(() => ({}))
  if (res.status === 401) throw fail('Access key rejected', 'auth', 401)
  if (res.status === 503 && data.error === 'not_configured') throw fail('Backend not configured', 'unconfigured', 503)
  if (!res.ok) throw fail(data.message || data.error || 'Request failed', 'server', res.status)
  return data
}

export const getConfig = () => request('/api/config')
export const getLinks = () => request('/api/links')
export const syncOps = (ops) => request('/api/sync', { method: 'POST', body: JSON.stringify({ ops }) })
export const getEvents = () => request('/api/events')
export const getTitle = (url) => request('/api/title?url=' + encodeURIComponent(url))
export const ping = () => request('/api/ping')
