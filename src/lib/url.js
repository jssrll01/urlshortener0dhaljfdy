import { loadJSON } from './storage.js'

const SETS = {
  mixed: 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789',
  lower: 'abcdefghjkmnpqrstuvwxyz23456789',
  letters: 'abcdefghjkmnpqrstuvwxyz',
  numbers: '0123456789'
}

export const RESERVED = ['api', 'links', 'create', 'analytics', 'settings', 'assets', 'icons', 'sw.js', 'manifest.webmanifest', 'favicon.svg', 'index.html']

let configDomain = ''

export function setConfigDomain(d) {
  configDomain = d ? (/^https?:\/\//i.test(d) ? d : 'https://' + d).replace(/\/+$/, '') : ''
}

export function baseDomain() {
  const s = loadJSON('settings', {})
  const d = String(s.defaultDomain || '').trim()
  if (d) return (/^https?:\/\//i.test(d) ? d : 'https://' + d).replace(/\/+$/, '')
  return configDomain || window.location.origin
}

export function shortUrl(code) {
  return baseDomain() + '/' + code
}

export function normalizeUrl(input) {
  let v = String(input || '').trim()
  if (!v) return { ok: false, error: 'Enter a URL' }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = 'https://' + v
  try {
    const u = new URL(v)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return { ok: false, error: 'Only http and https links are supported' }
    }
    if (!u.hostname.includes('.') && u.hostname !== 'localhost') {
      return { ok: false, error: 'Enter a valid domain' }
    }
    return { ok: true, url: u.toString() }
  } catch (e) {
    return { ok: false, error: 'That does not look like a valid URL' }
  }
}

export function makeCode({ length = 6, style = 'mixed', prefix = '' } = {}) {
  const set = SETS[style] || SETS.mixed
  const len = Math.min(12, Math.max(4, Number(length) || 6))
  const buf = new Uint32Array(len)
  crypto.getRandomValues(buf)
  let out = ''
  for (let i = 0; i < len; i++) out += set[buf[i] % set.length]
  const p = String(prefix || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 8)
  return p + out
}

export function validAlias(alias) {
  if (!/^[A-Za-z0-9_-]{3,32}$/.test(alias)) return 'Use 3-32 letters, numbers, dashes or underscores for the alias'
  if (RESERVED.includes(alias.toLowerCase())) return 'That alias is reserved'
  return ''
}

export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch (e) {
    return url
  }
}

export function addUtm(url, utm) {
  try {
    const u = new URL(url)
    ;['source', 'medium', 'campaign', 'term', 'content'].forEach((k) => {
      const v = String((utm && utm[k]) || '').trim()
      if (v) u.searchParams.set('utm_' + k, v)
      else u.searchParams.delete('utm_' + k)
    })
    return u.toString()
  } catch (e) {
    return url
  }
}

export function cleanTags(v) {
  const arr = Array.isArray(v) ? v : String(v || '').split(/[;,|]/)
  const seen = []
  arr.forEach((t) => {
    const x = String(t).trim().toLowerCase().slice(0, 24)
    if (x && !seen.includes(x)) seen.push(x)
  })
  return seen.slice(0, 12)
}
