/**
 * The welcome and the one question the browser asks the server: is the AI
 * assistant switched on here? (GET /api/hello, served by the Vite dev and
 * preview servers when ANTHROPIC_API_KEY is set; see server/api.js.)
 *
 * Unlike the portfolio, the docs never look up the visitor's city: the greeting
 * uses only the visitor's own clock.
 */
const KEY = 'mindogo-hello'
let pending

/** One request per visit. Any failure (a static host with no API) simply means "AI off". */
export function hello() {
  if (pending) return pending
  pending = (async () => {
    try {
      const saved = sessionStorage.getItem(KEY)
      if (saved) return JSON.parse(saved)
    } catch {
      /* no session storage: ask the server */
    }
    try {
      const response = await fetch('/api/hello', { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(2500) })
      if (!response.ok || !response.headers.get('content-type')?.includes('json')) return { ai: false }
      const data = await response.json()
      const result = { ai: data.ai === true }
      try {
        sessionStorage.setItem(KEY, JSON.stringify(result))
      } catch {
        /* fine: the next load asks again */
      }
      return result
    } catch {
      return { ai: false }
    }
  })()
  return pending
}

/** A greeting for the visitor's local time. */
export function timeGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 18) return 'Good afternoon'
  if (hour >= 18 && hour < 22) return 'Good evening'
  return 'Hello, night owl'
}

/** The first thing the guide says to a new visitor. */
export const welcomeLine = () => `${timeGreeting()}! First time in the MindoGo docs?`

/** For visitors who have been here before. */
export const welcomeBackLine = () => `${timeGreeting()}! Welcome back.`
