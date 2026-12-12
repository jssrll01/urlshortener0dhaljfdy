export function download(name, text, type) {
  const blob = new Blob([text], { type: type || 'text/plain' })
  const href = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = href
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 3000)
}

function cell(v) {
  const s = String(v == null ? '' : v)
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

export function toCSV(links) {
  const head = ['code', 'url', 'title', 'clicks', 'created', 'expires', 'tags', 'folder', 'status']
  const lines = [head.join(',')]
  links.forEach((l) => {
    lines.push([l.code, l.url, l.title, l.clicks, l.created, l.expires || '', (l.tags || []).join(';'), l.folder || '', l.status].map(cell).join(','))
  })
  return lines.join('\n')
}

export function parseCSV(text) {
  const rows = []
  let row = []
  let cur = ''
  let q = false
  const s = String(text).replace(/^\uFEFF/, '')
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) {
      if (c === '"' && s[i + 1] === '"') {
        cur += '"'
        i++
      } else if (c === '"') q = false
      else cur += c
    } else if (c === '"') q = true
    else if (c === ',') {
      row.push(cur)
      cur = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++
      row.push(cur)
      cur = ''
      if (row.some((x) => x !== '')) rows.push(row)
      row = []
    } else cur += c
  }
  row.push(cur)
  if (row.some((x) => x !== '')) rows.push(row)
  return rows
}

const ALIASES = {
  url: 'url', destination: 'url', long_url: 'url', original: 'url', link: 'url',
  code: 'code', alias: 'code', short: 'code', slug: 'code',
  title: 'title', name: 'title', tags: 'tags', tag: 'tags', folder: 'folder',
  created: 'created', expires: 'expires', status: 'status'
}

export function parseImport(text, filename) {
  const t = String(text || '').trim()
  if (!t) return []
  if (/\.json$/i.test(filename || '') || t[0] === '[' || t[0] === '{') {
    const data = JSON.parse(t)
    const arr = Array.isArray(data) ? data : Array.isArray(data.links) ? data.links : []
    return arr.map((r) => ({
      url: r.url, code: r.code || r.alias, title: r.title, tags: r.tags, folder: r.folder,
      created: r.created, expires: r.expires, status: r.status
    }))
  }
  const rows = parseCSV(t)
  if (rows.length < 2) return []
  const keys = rows[0].map((h) => ALIASES[String(h).trim().toLowerCase()] || '')
  return rows.slice(1).map((r) => {
    const o = {}
    keys.forEach((k, i) => {
      if (k) o[k] = r[i]
    })
    return o
  })
}
