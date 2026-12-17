/**
 * The guided tour, led by the companion (ported from the portfolio's tour.ts).
 *
 * One engine serves the first-visit invitation and the "Take the tour" replay.
 * Steps come from src/data/guide.js and point at real elements. The plan is
 * rebuilt each time from what is actually rendered: missing targets are
 * skipped, and steps that live on another page become a single "bridge" step
 * offering to go there and continue. The docs use a hash router, so going to
 * another page needs no reload: the tour waits for the page to render and goes on.
 *
 * Storage
 *   localStorage   mindogo-tour          'done' | 'skipped' (no more invitations)
 *   sessionStorage mindogo-tour-paused   step where the tour was closed (offer to continue)
 *                  mindogo-tour-later    invitation not wanted this session
 *                  mindogo-welcomed      the welcome-back line was said this visit
 */
import { tourDone, tourInvite, tourResume, tourSteps } from '../data/guide.js'
import { welcomeBackLine, welcomeLine } from './welcome.js'

const STATUS_KEY = 'mindogo-tour'
const PAUSED_KEY = 'mindogo-tour-paused'
const LATER_KEY = 'mindogo-tour-later'
const WELCOMED_KEY = 'mindogo-welcomed'

const read = (storage, key) => {
  try {
    return storage().getItem(key)
  } catch {
    return null
  }
}
const write = (storage, key, value) => {
  try {
    if (value === null) storage().removeItem(key)
    else storage().setItem(key, value)
  } catch {
    /* optional */
  }
}
const local = () => localStorage
const session = () => sessionStorage

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi))
const centre = (el) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}
const page = () => location.hash.replace(/^#\/?/, '').split('/')[0] || 'overview'
const rendered = (el) => {
  if (!el.getClientRects().length) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
}
const find = (selectors) => {
  for (const selector of selectors) {
    for (const el of document.querySelectorAll(selector)) if (rendered(el)) return el
  }
  return undefined
}

export function startTour(companion) {
  const layer = document.querySelector('[data-tour-layer]')
  const companionEl = document.querySelector('.guide-companion')
  if (!layer || !companionEl) return
  const spot = layer.querySelector('.tour__spot')
  const bubble = layer.querySelector('.tour__bubble')
  const text = layer.querySelector('[data-tour-text]')
  const count = layer.querySelector('[data-tour-count]')
  const back = layer.querySelector('[data-tour-back]')
  const alt = layer.querySelector('[data-tour-alt]')
  const next = layer.querySelector('[data-tour-next]')
  const close = layer.querySelector('[data-tour-close]')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  let plan = []
  let index = 0
  let mode = null // 'tour' | 'invite' | 'prompt' | 'done'
  let token = 0
  let current
  let lastFocus = null
  let frame = 0
  let settleTimer = 0
  let inviteTimer = 0
  let lastInteraction = 0
  let paused = false
  /** True while a step is being set up (scrolling, travelling), so scroll tracking stays out of the way. */
  let stepping = false
  let onNext = () => {}
  let onAlt = () => {}

  /* ---------- Plan ---------- */
  const buildPlan = () => {
    const items = []
    for (const step of tourSteps) {
      if (!step.page || step.page === page()) {
        const target = find(step.targets)
        if (target) items.push({ step, target })
        continue
      }
      // Steps on another page: a single bridge per page, at its first step.
      if (items.some((item) => item.bridge === step.page)) continue
      const link = find([`[data-tour="nav"] a[href="#/${step.page}"]`, `a[href="#/${step.page}"]`, '[data-tour="menu"]'])
      if (link) items.push({ step, target: link, bridge: step.page })
    }
    return items
  }

  /* ---------- Geometry ---------- */
  const docked = () => companion.docked()

  const placeSpot = (target) => {
    const r = target.getBoundingClientRect()
    const pad = r.height < 60 ? 6 : 10
    const top = clamp(r.top - pad, 4, innerHeight - 8)
    const bottom = clamp(r.bottom + pad, top + 8, innerHeight - 4)
    const left = clamp(r.left - pad, 4, innerWidth - 8)
    const right = clamp(r.right + pad, left + 8, innerWidth - 4)
    spot.style.setProperty('--x', `${left}px`)
    spot.style.setProperty('--y', `${top}px`)
    spot.style.setProperty('--w', `${right - left}px`)
    spot.style.setProperty('--h', `${bottom - top}px`)
    spot.style.setProperty('--r', target === companionEl ? '999px' : r.height < 60 ? '12px' : '20px')
    const onScreen = r.bottom > 0 && r.top < innerHeight
    layer.dataset.spot = onScreen && mode === 'tour' ? 'on' : 'off'
  }

  /** A spot for the companion beside (or inside) the target. */
  const anchorFor = (target) => {
    const r = target.getBoundingClientRect()
    const s = companion.size
    const gap = 14
    const w = document.documentElement.clientWidth
    const h = innerHeight
    const y = clamp(r.top + Math.min(24, r.height / 2 - s / 2), 80, h - s - 12)
    const fitsX = (x) => x > 8 && x + s < w - 8
    const fitsY = (yy) => yy > 8 && yy + s < h - 8
    const options = []
    if (r.width > w * 0.55 || r.height > h * 0.5) {
      // Large sections: stand inside the spotlight, near its top-right corner.
      options.push({ x: Math.min(r.right, w) - s - 22, y: clamp(Math.max(r.top, 0) + 18, 80, h - s - 12) })
    }
    options.push(
      { x: clamp(r.left + r.width / 2 - s / 2, 8, w - s - 8), y: r.bottom + gap },
      { x: r.left - gap - s, y },
      { x: r.right + gap, y },
      { x: clamp(r.left + r.width / 2 - s / 2, 8, w - s - 8), y: r.top - gap - s },
    )
    return options.find((p) => fitsX(p.x) && fitsY(p.y)) ?? { x: w - s - 16, y: h * 0.6 }
  }

  const placeBubble = () => {
    layer.toggleAttribute('data-docked', docked())
    if (docked()) return
    const p = companion.position()
    const s = companion.size
    const bw = bubble.offsetWidth
    const bh = bubble.offsetHeight
    const w = document.documentElement.clientWidth
    const gap = 10
    const candidates = [
      { x: p.x + s + gap, y: p.y + s / 2 - bh / 2, origin: 'left center' },
      { x: p.x - bw - gap, y: p.y + s / 2 - bh / 2, origin: 'right center' },
      { x: p.x + s / 2 - bw / 2, y: p.y + s + gap, origin: 'center top' },
      { x: p.x + s / 2 - bw / 2, y: p.y - bh - gap, origin: 'center bottom' },
    ].map((c) => ({ ...c, x: clamp(c.x, 8, w - bw - 8), y: clamp(c.y, 8, innerHeight - bh - 8) }))

    // Pick the side that hides the least content, and never the highlighted target.
    const target = mode === 'tour' ? current?.getBoundingClientRect() : undefined
    const score = (c) => {
      // Never cover the companion itself (clamping at screen edges can push it there).
      if (c.x < p.x + s && c.x + bw > p.x && c.y < p.y + s && c.y + bh > p.y) return 100
      let hits = 0
      for (const fx of [0.15, 0.5, 0.85]) {
        for (const fy of [0.2, 0.5, 0.8]) {
          const px = c.x + bw * fx
          const py = c.y + bh * fy
          if (target && px > target.left && px < target.right && py > target.top && py < target.bottom) hits += 2
          const under = document.elementsFromPoint(px, py).find((el) => !layer.contains(el) && !companionEl.contains(el))
          if (under?.closest('h1, h2, h3, p, li, a, button, img, picture, input, label, figure, table')) hits += 1
        }
      }
      // Keep the bubble close to the companion: a small bias towards the sides.
      return hits + (c.origin.startsWith('center') ? 0.5 : 0)
    }
    const best = candidates.reduce((a, b) => (score(b) < score(a) ? b : a))
    bubble.style.setProperty('--bx', `${best.x}px`)
    bubble.style.setProperty('--by', `${best.y}px`)
    bubble.style.setProperty('--origin', best.origin)
  }

  const scrollSettled = () =>
    new Promise((resolve) => {
      let last = scrollY
      let still = 0
      const started = performance.now()
      const check = () => {
        if (scrollY === last) still += 1
        else (still = 0), (last = scrollY)
        if (still > 6 || performance.now() - started > 1200) resolve()
        else requestAnimationFrame(check)
      }
      requestAnimationFrame(check)
    })

  const bringIntoView = async (target) => {
    if (getComputedStyle(target).position === 'fixed' || target.closest('.topbar, .sidebar, .guide-companion')) return
    const r = target.getBoundingClientRect()
    const reserve = docked() ? 190 : 24
    if (r.top >= 76 && r.bottom <= innerHeight - reserve) return
    const behavior = reduced.matches ? 'auto' : 'smooth'
    const offset = docked() || r.height > innerHeight * 0.55 ? 96 : (innerHeight - r.height) / 2
    window.scrollTo({ top: Math.max(0, scrollY + r.top - offset), behavior })
    await scrollSettled()
  }

  /* ---------- Bubble content ---------- */
  const setText = (value) => {
    text.textContent = value
    text.classList.remove('is-changing')
    void text.offsetWidth
    text.classList.add('is-changing')
  }

  const setButtons = (opts) => {
    next.textContent = opts.next
    alt.hidden = !opts.alt
    alt.textContent = opts.alt ?? ''
    back.hidden = !opts.back
    count.textContent = opts.count ?? ''
  }

  const showBubble = (on) => (layer.dataset.bubble = on ? 'on' : 'off')

  /* ---------- Session ---------- */
  const open = () => {
    layer.hidden = false
    layer.toggleAttribute('data-docked', docked())
    companion.take()
    if (!lastFocus) lastFocus = document.activeElement
  }

  const teardown = () => {
    token += 1
    stepping = false
    mode = null
    current = undefined
    clearTimeout(inviteTimer)
    showBubble(false)
    layer.dataset.spot = 'off'
    window.setTimeout(() => {
      if (!mode) layer.hidden = true
    }, 260)
    companion.express(null)
    companion.release()
    const focusBack = lastFocus
    lastFocus = null
    if (bubble.contains(document.activeElement)) focusBack?.focus?.({ preventScroll: true })
  }

  /* ---------- Tour steps ---------- */
  const show = async (i) => {
    const my = ++token
    mode = 'tour'
    stepping = true
    index = clamp(i, 0, plan.length - 1)
    const item = plan[index]
    // Re-resolve in case the page changed since the plan was built.
    const target = item.bridge ? item.target : find(item.step.targets) ?? item.target
    current = target

    showBubble(false)
    await bringIntoView(target)
    if (my !== token) return
    placeSpot(target)
    spot.removeAttribute('data-pulse')

    const last = index === plan.length - 1
    // Numbered by position in the whole tour, so the count reads the same on every page.
    const number = tourSteps.findIndex((step) => step.id === item.step.id) + 1
    const counter = `${number} / ${tourSteps.length}`
    if (item.bridge) {
      setText(item.step.bridge ?? 'The next part is on another page.')
      setButtons({ next: 'Take me there', alt: 'Skip', back: index > 0, count: counter })
      onNext = () => goTo(item)
      onAlt = () => (last ? finish() : show(index + 1))
    } else {
      setText(item.step.text)
      setButtons({ next: last ? 'Finish' : 'Next', back: index > 0, count: counter })
      onNext = () => (last ? finish() : show(index + 1))
      onAlt = () => {}
    }

    if (target !== companionEl) {
      companion.lookAt(centre(target))
      const arrived = companion.moveTo(anchorFor(target))
      await Promise.race([arrived, wait(2600)])
      if (my !== token) return
      // A long walk can outlast the wait: once it lands, move the bubble off it.
      void arrived.then(() => my === token && mode === 'tour' && placeBubble())
    }
    companion.lookAt(target === companionEl ? null : centre(target))
    companion.express(item.bridge ? null : item.step.expression ?? null)
    const gesture = item.bridge ? 'lean' : item.step.gesture
    if (gesture) companion.emote(gesture, centre(target))

    placeBubble()
    showBubble(true)
    stepping = false
    void spot.offsetWidth
    spot.dataset.pulse = ''
    write(session, PAUSED_KEY, item.step.id)
  }

  /** Another page: navigate in the hash router, wait for it to render, then go on from that step. */
  const goTo = async (item) => {
    const my = ++token
    stepping = true
    showBubble(false)
    layer.dataset.spot = 'off'
    location.hash = `#/${item.bridge}`
    await wait(reduced.matches ? 250 : 550)
    if (my !== token) return
    plan = buildPlan()
    // Continue at that step, or at the next one still on screen if the page has changed.
    const order = (id) => tourSteps.findIndex((s) => s.id === id)
    const at = plan.findIndex((p) => order(p.step.id) >= order(item.step.id) && p.bridge !== item.bridge)
    if (at < 0) return finish()
    await show(at)
    next.focus({ preventScroll: true })
  }

  const finish = async () => {
    const my = ++token
    mode = 'done'
    write(local, STATUS_KEY, 'done')
    write(session, PAUSED_KEY, null)
    layer.dataset.spot = 'off'
    companion.express('happy')
    companion.emote('wave')
    setText(tourDone)
    setButtons({ next: 'Done' })
    onNext = () => teardown()
    placeBubble()
    showBubble(true)
    next.focus({ preventScroll: true })
    await wait(4200)
    if (my === token) teardown()
  }

  /** Close partway: remember where, so the menu can offer to continue. */
  const end = () => {
    if (mode === 'tour') {
      write(session, PAUSED_KEY, plan[index]?.step.id ?? null)
      if (read(local, STATUS_KEY) !== 'done') write(local, STATUS_KEY, 'skipped')
    }
    if (mode === 'invite') dismissInvite(true)
    else teardown()
  }

  const start = (opts = {}) => {
    plan = buildPlan()
    if (!plan.length) return
    open()
    const pausedId = read(session, PAUSED_KEY)
    const pausedIndex = plan.findIndex((item) => item.step.id === pausedId)
    if (opts.askToResume && pausedIndex > 0) {
      ++token
      mode = 'prompt'
      layer.dataset.spot = 'off'
      companion.express('focus')
      setText(tourResume.text)
      setButtons({ next: tourResume.resume, alt: tourResume.restart })
      onNext = () => show(pausedIndex)
      onAlt = () => show(0)
      placeBubble()
      showBubble(true)
      next.focus({ preventScroll: true })
    } else {
      void show(0).then(() => next.focus({ preventScroll: true }))
    }
  }

  /* ---------- First-visit invitation ---------- */
  const dismissInvite = (forever) => {
    if (forever) write(local, STATUS_KEY, 'skipped')
    else write(session, LATER_KEY, '1')
    teardown()
  }

  /** Someone who has been here before gets one short hello per visit, not the invitation. */
  const welcomeBack = (attempt = 0) => {
    if (page() !== 'overview' || read(session, WELCOMED_KEY) || scrollY > 160 || document.hidden || mode) return
    if (companion.say(welcomeBackLine(), 3200)) {
      write(session, WELCOMED_KEY, '1')
      companion.emote('wave')
    } else if (attempt < 3) {
      // No room for the bubble where it is standing: try again once it has moved.
      window.setTimeout(() => welcomeBack(attempt + 1), 2200)
    }
  }

  const invite = async () => {
    if (read(local, STATUS_KEY)) return welcomeBack()
    if (read(session, LATER_KEY) || page() !== 'overview') return
    const busy =
      scrollY > 160 ||
      performance.now() - lastInteraction < 1500 ||
      document.hidden ||
      Boolean(document.querySelector('dialog[open], .dialog-backdrop')) ||
      Boolean(mode)
    if (busy) return write(session, LATER_KEY, '1') // they're exploring: don't interrupt

    const my = ++token
    mode = 'invite'
    open()
    layer.dataset.spot = 'off'
    // It asks from its own resting spot (already in free space), facing the visitor.
    companion.lookAt(null)
    await wait(120)
    if (my !== token) return
    companion.express('happy')
    companion.emote('wave')
    setText(welcomeLine())
    setButtons({ next: tourInvite.start, alt: tourInvite.dismiss })
    next.hidden = alt.hidden = true
    placeBubble()
    showBubble(true)
    for (const line of tourInvite.lines.slice(1)) {
      await wait(1500)
      if (my !== token) return
      setText(line)
      companion.emote('nod')
    }
    next.hidden = alt.hidden = false
    placeBubble()
    onNext = () => start({})
    onAlt = () => dismissInvite(true)
    // Ignored for a while: step back quietly (ask again another session).
    inviteTimer = window.setTimeout(() => mode === 'invite' && dismissInvite(false), 15000)
  }

  /* ---------- Tracking while open ---------- */
  const track = () => {
    frame = 0
    if (!mode || paused) return
    if (current && mode === 'tour') placeSpot(current)
    placeBubble()
  }

  addEventListener(
    'scroll',
    () => {
      if (!mode) return
      if (mode === 'invite' && scrollY > 200) return dismissInvite(false)
      if (!frame) frame = requestAnimationFrame(track)
      // After scrolling settles, the companion walks back beside the target.
      clearTimeout(settleTimer)
      settleTimer = window.setTimeout(async () => {
        if (mode !== 'tour' || stepping || !current || current === companionEl) return
        const r = current.getBoundingClientRect()
        if (r.bottom < 0 || r.top > innerHeight) return
        await companion.moveTo(anchorFor(current))
        companion.lookAt(centre(current))
        placeBubble()
      }, 280)
    },
    { passive: true },
  )
  addEventListener('resize', () => {
    if (!frame) frame = requestAnimationFrame(track)
  })
  // The visitor followed a link somewhere else mid-tour: step back quietly.
  addEventListener('hashchange', () => {
    if (mode && !stepping) end()
  })

  /* ---------- Controls ---------- */
  next.addEventListener('click', () => onNext())
  alt.addEventListener('click', () => onAlt())
  back.addEventListener('click', () => mode === 'tour' && show(index - 1))
  close.addEventListener('click', end)

  bubble.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      end()
    } else if (mode === 'tour' && event.key === 'ArrowRight') {
      event.preventDefault()
      onNext()
    } else if (mode === 'tour' && event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      void show(index - 1)
    }
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mode && !document.querySelector('dialog[open]') && !bubble.contains(event.target)) end()
  })

  const replay = (from) => {
    if (mode === 'tour') return void show(0)
    if (from) lastFocus = from
    start({ askToResume: true })
  }
  document.querySelectorAll('[data-tour-start]').forEach((button) => button.addEventListener('click', () => replay(button)))
  addEventListener('guide:tour', () => replay())

  // The assistant dialog pauses the tour; closing it brings the tour back.
  addEventListener('guide:open', () => {
    if (!mode) return
    paused = true
    token += 1
    layer.hidden = true
  })
  addEventListener('guide:close', () => {
    if (!paused) return
    paused = false
    layer.hidden = false
    companion.take()
    if (mode === 'tour') void show(index)
    else if (mode) teardown()
  })

  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    addEventListener(type, () => (lastInteraction = performance.now()), { passive: true, capture: true })
  }
  addEventListener('pagehide', () => {
    if (mode === 'tour') write(session, PAUSED_KEY, plan[index]?.step.id ?? null)
  })

  /* ---------- Entry point ---------- */
  const begin = () => window.setTimeout(invite, 1300)
  const root = document.documentElement
  if (!root.dataset.boot || root.dataset.boot === 'done') begin()
  else addEventListener('boot-done', begin, { once: true })
}
