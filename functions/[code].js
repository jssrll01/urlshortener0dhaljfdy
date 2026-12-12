import { callScript, configured, hashPassword, rateLimit, clientIp, parseDevice, refHost, htmlPage } from '../server/lib.js'

const RESERVED = ['api', 'links', 'create', 'analytics', 'settings', 'assets', 'icons', 'sw.js', 'manifest.webmanifest', 'favicon.svg', 'index.html']

const MESSAGES = {
  missing: [404, 'Link not found', 'This short link does not exist or has been removed.'],
  expired: [410, 'Link expired', 'This short link is no longer active because it has expired.'],
  disabled: [403, 'Link disabled', 'This short link has been turned off by its owner.'],
  limit: [410, 'Visit limit reached', 'This short link has reached its maximum number of visits.']
}

export async function onRequest(context) {
  const { request, env, params, next } = context
  const code = String(params.code || '')
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(code) || RESERVED.indexOf(code.toLowerCase()) !== -1) return next()
  const method = request.method
  if (method !== 'GET' && method !== 'HEAD' && method !== 'POST') return next()

  if (!configured(env)) {
    return htmlPage({ status: 503, title: 'Not configured', message: 'This URLink instance has not been connected to its data source yet.' })
  }

  const ip = clientIp(request)
  const device = parseDevice(request.headers.get('user-agent'))
  let pwHash = ''
  let attempted = false

  if (method === 'POST') {
    if (!rateLimit('pw:' + ip + ':' + code, 6, 60000)) {
      return htmlPage({ status: 429, title: 'Too many attempts', message: 'Please wait a minute and try again.' })
    }
    const form = await request.formData().catch(() => null)
    const pw = form ? String(form.get('password') || '') : ''
    if (pw) {
      pwHash = await hashPassword(env, code, pw.slice(0, 128))
      attempted = true
    }
  } else if (!rateLimit('go:' + ip, 180, 60000)) {
    return htmlPage({ status: 429, title: 'Too many requests', message: 'Please slow down and try again shortly.' })
  }

  let result
  try {
    result = await callScript(env, {
      action: 'visit',
      code,
      pwHash,
      device,
      referrer: refHost(request),
      count: method !== 'HEAD' && device !== 'bot'
    })
  } catch (e) {
    return htmlPage({ status: 503, title: 'Temporarily unavailable', message: 'The link service could not be reached. Please try again in a moment.' })
  }

  const state = result.state
  if (state === 'ok') {
    let target
    try {
      target = new URL(result.url)
    } catch (e) {
      target = null
    }
    if (!target || !/^https?:$/.test(target.protocol)) {
      return htmlPage({ status: 404, title: 'Link not found', message: 'This short link has an invalid destination.' })
    }
    return new Response(null, {
      status: 302,
      headers: { Location: target.toString(), 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }
    })
  }
  if (state === 'password' || state === 'wrong') {
    return htmlPage({
      status: state === 'wrong' ? 401 : 200,
      title: 'Protected link',
      message: 'Enter the password to continue to this link.',
      form: { error: state === 'wrong' && attempted ? 'Incorrect password. Try again.' : '' }
    })
  }
  const m = MESSAGES[state] || MESSAGES.missing
  return htmlPage({ status: m[0], title: m[1], message: m[2] })
}
