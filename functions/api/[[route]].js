import { json, configured, authed, callScript, hashPassword, rateLimit, clientIp } from '../../server/lib.js'

const CODE_RE = /^[A-Za-z0-9_-]{1,64}$/

function blockedHost(host) {
  const h = String(host).toLowerCase()
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || h.startsWith('[')) return true
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (m) {
    const a = Number(m[1])
    const b = Number(m[2])
    if (a === 0 || a === 10 || a === 127) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
  }
  return false
}

async function fetchTitle(raw) {
  let u
  try {
    u = new URL(raw)
  } catch (e) {
    return ''
  }
  if (!/^https?:$/.test(u.protocol) || blockedHost(u.hostname)) return ''
  const res = await fetch(u.toString(), {
    redirect: 'follow',
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; URLinkBot/1.0)', accept: 'text/html' },
    signal: AbortSignal.timeout(4000)
  })
  const type = res.headers.get('content-type') || ''
  if (!res.ok || type.indexOf('html') === -1) return ''
  const text = (await res.text()).slice(0, 200000)
  const m = text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  if (!m) return ''
  return m[1]
    .replace(/\s+/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
    .slice(0, 140)
}

async function cleanOps(env, input) {
  const out = []
  for (const op of input.slice(0, 100)) {
    if (!op || ['create', 'update', 'delete'].indexOf(op.type) === -1) continue
    const code = String(op.code || '')
    if (!CODE_RE.test(code)) continue
    if (op.type === 'delete') {
      out.push({ type: 'delete', code })
      continue
    }
    const l = op.link || {}
    let u
    try {
      u = new URL(String(l.url))
    } catch (e) {
      continue
    }
    if (!/^https?:$/.test(u.protocol)) continue
    const safe = {
      code,
      url: u.toString(),
      title: String(l.title || '').slice(0, 200),
      created: String(l.created || ''),
      expires: l.expires ? String(l.expires) : '',
      tags: Array.isArray(l.tags) ? l.tags.slice(0, 12).map((t) => String(t).slice(0, 24)) : [],
      status: l.status === 'disabled' ? 'disabled' : 'active',
      folder: String(l.folder || '').slice(0, 60),
      favorite: Boolean(l.favorite),
      pinned: Boolean(l.pinned),
      clickLimit: Math.max(0, Number(l.clickLimit) || 0),
      deletedAt: l.deletedAt ? String(l.deletedAt) : ''
    }
    if (typeof l.newPassword === 'string' && l.newPassword) {
      safe.passwordHash = await hashPassword(env, code, l.newPassword.slice(0, 128))
    }
    if (l.clearPassword) safe.clearPassword = true
    out.push({ type: op.type, code, link: safe })
  }
  return out
}

export async function onRequest({ request, env, params }) {
  const route = Array.isArray(params.route) ? params.route.join('/') : String(params.route || '')
  const method = request.method
  const ip = clientIp(request)

  if (!rateLimit('api:' + ip, 180, 60000)) return json({ error: 'rate_limited' }, 429)

  if (route === 'config' && method === 'GET') {
    let domain = env.SHORT_DOMAIN || ''
    if (domain && !/^https?:\/\//i.test(domain)) domain = 'https://' + domain
    return json({
      configured: configured(env) && Boolean(env.ADMIN_KEY),
      domain: domain.replace(/\/+$/, ''),
      authed: authed(request, env)
    })
  }

  if (!configured(env) || !env.ADMIN_KEY) return json({ error: 'not_configured' }, 503)

  if (!authed(request, env)) {
    if (!rateLimit('auth:' + ip, 20, 60000)) return json({ error: 'rate_limited' }, 429)
    return json({ error: 'unauthorized' }, 401)
  }

  try {
    if (route === 'ping' && method === 'GET') {
      const r = await callScript(env, { action: 'ping' })
      return json({ ok: true, links: r.links })
    }
    if (route === 'links' && method === 'GET') {
      const r = await callScript(env, { action: 'list' })
      return json({ links: r.links || [] })
    }
    if (route === 'events' && method === 'GET') {
      const r = await callScript(env, { action: 'events', limit: 3000 })
      return json({ events: r.events || [] })
    }
    if (route === 'sync' && method === 'POST') {
      const body = await request.json().catch(() => null)
      if (!body || !Array.isArray(body.ops)) return json({ error: 'bad_request' }, 400)
      const ops = await cleanOps(env, body.ops)
      const r = await callScript(env, { action: 'sync', ops })
      return json({ links: r.links || [], errors: r.errors || [] })
    }
    if (route === 'title' && method === 'GET') {
      const url = new URL(request.url).searchParams.get('url') || ''
      let title = ''
      try {
        title = await fetchTitle(url)
      } catch (e) {
        title = ''
      }
      return json({ title })
    }
  } catch (e) {
    return json({ error: 'upstream', message: String((e && e.message) || e) }, 502)
  }
  return json({ error: 'not_found' }, 404)
}
