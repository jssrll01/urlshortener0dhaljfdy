const enc = new TextEncoder()

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex'
    }
  })
}

export function configured(env) {
  return Boolean(env.APPS_SCRIPT_URL && env.SHEET_SECRET)
}

export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || 'unknown'
}

export function authed(request, env) {
  const key = request.headers.get('x-admin-key') || ''
  const real = env.ADMIN_KEY || ''
  if (!real || key.length !== real.length) return false
  let diff = 0
  for (let i = 0; i < real.length; i++) diff |= key.charCodeAt(i) ^ real.charCodeAt(i)
  return diff === 0
}

export async function callScript(env, payload) {
  const res = await fetch(env.APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, secret: env.SHEET_SECRET }),
    signal: AbortSignal.timeout(20000)
  })
  const text = await res.text()
  let data
  try {
    data = JSON.parse(text)
  } catch (e) {
    throw new Error('Bad response from Apps Script')
  }
  if (!data.ok) throw new Error(data.error || 'Apps Script error')
  return data
}

export async function hashPassword(env, code, password) {
  const data = enc.encode(env.SHEET_SECRET + ':' + String(code).toLowerCase() + ':' + password)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

const hits = new Map()

export function rateLimit(key, max, windowMs) {
  const now = Date.now()
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs)
  if (arr.length >= max) {
    hits.set(key, arr)
    return false
  }
  arr.push(now)
  hits.set(key, arr)
  if (hits.size > 5000) hits.clear()
  return true
}

export function parseDevice(ua) {
  const s = String(ua || '')
  if (!s) return 'bot'
  if (/bot|crawl|spider|preview|facebookexternalhit|slack|telegram|whatsapp|discord|curl|wget|headless|python-requests|go-http/i.test(s)) return 'bot'
  if (/ipad|tablet/i.test(s)) return 'tablet'
  if (/mobi|android|iphone|ipod/i.test(s)) return 'mobile'
  return 'desktop'
}

export function refHost(request) {
  const r = request.headers.get('referer')
  if (!r) return 'direct'
  try {
    return new URL(r).hostname.replace(/^www\./, '') || 'direct'
  } catch (e) {
    return 'direct'
  }
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

export function htmlPage({ status = 200, title, message, form }) {
  const formHtml = form
    ? '<form method="POST">' +
      (form.error ? '<div class="err">' + esc(form.error) + '</div>' : '') +
      '<input type="password" name="password" placeholder="Password" autocomplete="off" maxlength="128" required autofocus>' +
      '<button type="submit">Continue</button></form>'
    : ''
  const html =
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="noindex,nofollow"><title>' + esc(title) + '</title><style>' +
    ':root{color-scheme:light dark}*{box-sizing:border-box}' +
    'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#F6F7F5;color:#14181A}' +
    '.c{width:100%;max-width:380px;background:#fff;border:1px solid #E2E5E0;border-radius:20px;padding:32px 24px;text-align:center;box-shadow:0 18px 44px rgba(20,24,26,.10)}' +
    '.m{width:56px;height:56px;margin:0 auto 18px;display:block}h1{font-size:1.25rem;margin:0 0 8px;letter-spacing:-.01em}' +
    'p{margin:0;color:#566066;font-size:.9375rem;line-height:1.5}form{margin-top:20px;display:flex;flex-direction:column;gap:12px}' +
    'input{height:48px;border-radius:12px;border:1px solid #C9CEC8;padding:0 14px;font-size:1rem;background:#fff;color:#14181A}' +
    'button{height:48px;border:0;border-radius:12px;background:#0F8F84;color:#fff;font-size:1rem;font-weight:600;cursor:pointer}' +
    '.err{color:#D64545;font-size:.875rem}.f{margin-top:22px;font-size:.75rem;color:#8A939A}' +
    '@media (prefers-color-scheme:dark){body{background:#0E1112;color:#ECEFEE}.c{background:#161A1C;border-color:#272D30}p{color:#A3ACB0}input{background:#0E1112;color:#ECEFEE;border-color:#3A4246}}' +
    '</style></head><body><main class="c">' +
    '<svg class="m" viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="g" x1="64" y1="40" x2="460" y2="480" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#14B8A6"/><stop offset=".55" stop-color="#0F8F84"/><stop offset="1" stop-color="#6BBF59"/></linearGradient></defs><rect width="512" height="512" rx="116" fill="url(#g)"/><path d="M168 148V288a88 88 0 0 0 176 0V148" fill="none" stroke="#fff" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/><circle cx="256" cy="212" r="26" fill="#fff"/><circle cx="256" cy="212" r="10" fill="#0F8F84"/></svg>' +
    '<h1>' + esc(title) + '</h1><p>' + esc(message) + '</p>' + formHtml +
    '<div class="f">URLink</div></main></body></html>'
  return new Response(html, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'"
    }
  })
}
