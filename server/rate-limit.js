/**
 * A small in-memory rate limit for the assistant endpoint (ported from the portfolio).
 *
 * It keeps counts per reader (a salted hash of the IP address, never the
 * address itself) and one overall count. Memory is per server process and is
 * lost on restart, so this is a first line of defence, not a guarantee: also
 * set a monthly spend limit in the Claude Console.
 */
import { createHash, randomBytes } from 'node:crypto'

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
const LIMITS = { perMinute: 6, perDay: 40, overallPerDay: 600 }

// A fresh salt per process: the hashes can't be matched to addresses or kept across restarts.
const salt = randomBytes(16)
const minute = new Map()
const day = new Map()
let overall = { count: 0, resets: Date.now() + DAY }

const visitorKey = (address) => createHash('sha256').update(salt).update(address).digest('base64url').slice(0, 22)

const hit = (store, key, span, now) => {
  const current = store.get(key)
  if (!current || current.resets <= now) {
    const fresh = { count: 1, resets: now + span }
    store.set(key, fresh)
    return fresh
  }
  current.count += 1
  return current
}

const prune = (store, now) => {
  if (store.size < 5000) return
  for (const [key, value] of store) if (value.resets <= now) store.delete(key)
}

/** Counts one request. `address` is only hashed, never stored. Returns { ok } or { ok: false, retryAfter }. */
export function allow(address) {
  const now = Date.now()
  if (overall.resets <= now) overall = { count: 0, resets: now + DAY }
  if (overall.count >= LIMITS.overallPerDay) return { ok: false, retryAfter: Math.ceil((overall.resets - now) / 1000) }

  const key = visitorKey(address)
  prune(minute, now)
  prune(day, now)
  const perMinute = hit(minute, key, MINUTE, now)
  if (perMinute.count > LIMITS.perMinute) return { ok: false, retryAfter: Math.ceil((perMinute.resets - now) / 1000) }
  const perDay = hit(day, key, DAY, now)
  if (perDay.count > LIMITS.perDay) return { ok: false, retryAfter: Math.ceil((perDay.resets - now) / 1000) }

  overall.count += 1
  return { ok: true }
}
