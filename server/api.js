/**
 * The guide's two server routes, as a Connect middleware for the Vite dev and
 * preview servers (wired in vite.config.js). Ported from the portfolio's
 * src/pages/api/hello.ts and ask.ts.
 *
 *   GET  /api/hello   { ai }   whether the AI assistant is switched on
 *   POST /api/ask     { "question": "..." } -> { reply, href?, label? }
 *
 * The AI key stays on the server. Requests are checked (same site, JSON, short
 * question), rate limited, and capped in length on the way in and out. The
 * question is not stored or logged.
 *
 * A static host (dist/ alone) has neither route: the browser then sees "AI off"
 * and answers from the docs' built-in answers.
 */
import { anthropicProvider } from './ai.js'
import { knowledge, LINKS } from './knowledge.js'
import { allow } from './rate-limit.js'

const MAX_BODY = 2048
const MAX_QUESTION = 300
const MAX_REPLY = 600

const send = (res, status, body, headers = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
  res.end(JSON.stringify(body))
}

/** Only these docs' own pages may call the endpoint. */
const sameSite = (req) => {
  const fetchSite = req.headers['sec-fetch-site']
  if (fetchSite && fetchSite !== 'same-origin') return false
  const origin = req.headers.origin
  if (!origin) return Boolean(fetchSite)
  try {
    return new URL(origin).host === (req.headers['x-forwarded-host'] ?? req.headers.host)
  } catch {
    return false
  }
}

const addressOf = (req) => String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown'

const readBody = (req) =>
  new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY) {
        reject(new Error('too_long'))
        req.destroy()
      } else chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })

export function guideApi({ apiKey, model }) {
  const provider = apiKey ? anthropicProvider(apiKey, model) : null

  return async function guideApiMiddleware(req, res, next) {
    const path = (req.url ?? '').split('?')[0].replace(/\/$/, '')
    if (path === '/api/hello') {
      if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' }, { Allow: 'GET' })
      return send(res, 200, { ai: Boolean(provider) })
    }
    if (path !== '/api/ask') return next()

    if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' }, { Allow: 'POST' })
    if (!sameSite(req)) return send(res, 403, { error: 'forbidden' })
    if (!String(req.headers['content-type'] ?? '').toLowerCase().startsWith('application/json')) return send(res, 415, { error: 'unsupported' })
    if (!provider) return send(res, 503, { error: 'unavailable' })

    let raw
    try {
      raw = await readBody(req)
    } catch {
      return send(res, 413, { error: 'too_long' })
    }
    let question
    try {
      question = JSON.parse(raw).question
    } catch {
      return send(res, 400, { error: 'invalid' })
    }
    if (typeof question !== 'string') return send(res, 400, { error: 'invalid' })
    // Control characters out, whitespace collapsed.
    const text = question.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
    if (text.length < 2 || text.length > MAX_QUESTION) return send(res, 400, { error: 'invalid' })

    const verdict = allow(addressOf(req))
    if (!verdict.ok) return send(res, 429, { error: 'busy' }, { 'Retry-After': String(verdict.retryAfter) })

    const result = await provider.answer({ system: knowledge(), question: text })
    if (result.kind === 'busy') return send(res, 503, { error: 'busy' }, { 'Retry-After': '20' })
    if (result.kind === 'unavailable') return send(res, 503, { error: 'unavailable' })
    if (result.kind === 'declined') return send(res, 200, { reply: 'I can only help with questions about the MindoGo docs.' })

    // The model ends with "LINK: <path>". Only links from the allowlist are passed on.
    const match = result.text.match(/\n?\s*LINK:\s*(\S+)\s*$/i)
    const link = match?.[1] ?? ''
    const reply = (match ? result.text.slice(0, match.index) : result.text).trim().slice(0, MAX_REPLY)
    if (!reply) return send(res, 503, { error: 'unavailable' })

    const label = LINKS[link]
    return send(res, 200, label ? { reply, href: link, label } : { reply })
  }
}
