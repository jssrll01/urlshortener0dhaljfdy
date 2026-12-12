import { loadJSON } from './storage.js'

const NUM = { us: 'en-US', eu: 'de-DE', in: 'en-IN', fr: 'fr-FR' }

function cfg() {
  return loadJSON('settings', {})
}

const p2 = (n) => String(n).padStart(2, '0')

export function formatNumber(n) {
  try {
    return new Intl.NumberFormat(NUM[cfg().numberFormat] || 'en-US').format(n || 0)
  } catch (e) {
    return String(n || 0)
  }
}

export function formatDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = p2(d.getMonth() + 1)
  const day = p2(d.getDate())
  const f = cfg().dateFormat || 'mdy'
  if (f === 'dmy') return day + '/' + m + '/' + y
  if (f === 'ymd') return y + '-' + m + '-' + day
  return m + '/' + day + '/' + y
}

export function shortDate(d) {
  const m = p2(d.getMonth() + 1)
  const day = p2(d.getDate())
  const f = cfg().dateFormat || 'mdy'
  return f === 'dmy' ? day + '/' + m : m + '/' + day
}

export function timeAgo(ts) {
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return m + 'm ago'
  const h = Math.round(m / 60)
  if (h < 24) return h + 'h ago'
  const d = Math.round(h / 24)
  if (d < 30) return d + 'd ago'
  return formatDate(new Date(ts).toISOString())
}
