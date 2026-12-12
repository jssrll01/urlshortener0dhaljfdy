import * as api from '../functions/api/[[route]].js'
import * as go from '../functions/[code].js'

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    const parts = url.pathname.split('/').filter(Boolean)
    const next = () => env.ASSETS.fetch(request)
    const waitUntil = ctx.waitUntil.bind(ctx)

    if (parts[0] === 'api') {
      return api.onRequest({ request, env, params: { route: parts.slice(1) }, next, waitUntil })
    }
    if (parts.length === 1) {
      let code = parts[0]
      try { code = decodeURIComponent(code) } catch (e) { return next() }
      return go.onRequest({ request, env, params: { code }, next, waitUntil })
    }
    return next()
  }
}
