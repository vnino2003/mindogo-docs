/**
 * The companion's behaviour (ported from the portfolio's companion.ts).
 *
 * States
 *   idle      resting: gentle bob, blinks at random intervals, eyes follow a nearby cursor
 *   wander    travelling to a free spot with inertia, a slight wobble and a tilt into the turn
 *   curious   noticing the cursor: watches it, sometimes drifts a little closer
 *   speak     a short contextual speech bubble (rare, never while you scroll or type)
 *   sleep     after a long quiet spell: eyes shut, slow breathing; any input wakes it
 *   rest      motion paused or reduced: completely still
 *   away      the assistant dialog is open (the companion has "become" the dialog)
 *
 * It stays docked in the bottom-right corner on every screen: it blinks, follows
 * the pointer with its eyes, sleeps and talks, but does not walk around the page.
 * (The roaming code is kept; set ROAM to true to bring it back on wide screens.)
 *
 * Cost: one requestAnimationFrame loop that only runs while it travels; idle
 * motion is CSS. Free space is measured once scrolling settles, not per frame.
 *
 * Events
 *   guide:open / guide:close     the assistant dialog opened or closed
 *   guide:pause-toggle           pause or resume the companion (dispatches guide:paused)
 *   guide:react {detail}         a small reaction from elsewhere on the page
 */
import { arrivals, whispers } from '../data/guide.js'

const SIZE = 44
const INSET = 8
const CELL = 22
const STORE = 'mindogo-guide-state'
export const PAUSE_KEY = 'mindogo-guide-paused'
const SLEEP_AFTER = 45_000
const ROAM = false
const MAX_WHISPERS_PER_VISIT = 4
const OBSTACLES =
  '.topbar, .sidebar, .toc, .pager, .boot, main :is(h1,h2,h3,h4,p,li,figure,img,video,canvas,svg,table,pre,blockquote,dt,dd,label), ' +
  'a, button, input, select, textarea, summary, [role="button"], [role="tab"]'

const rand = (min, max) => min + Math.random() * (max - min)
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)
const pageId = () => location.hash.replace(/^#\/?/, '').split('/')[0] || 'overview'

export function startCompanion(el) {
  const root = document.documentElement
  const svg = el.querySelector('.guide-mascot')
  const eyes = el.querySelector('.mascot-eyes')
  const whisper = el.querySelector('.guide-whisper')
  if (!svg || !eyes || !whisper) return

  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  const roamable = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 720px)')

  let position = { x: -100, y: -100 }
  let velocity = { x: 0, y: 0 }
  let mood = 'idle'
  let paused = false
  let dialogOpen = false
  let started = false
  /** True while another feature (the tour) is directing the companion. */
  let directed = false
  let arrival

  let grid = new Uint8Array(0)
  let cols = 0
  let rows = 0
  let gridDirty = true

  let frame = 0
  let travelTarget
  let travelSpeed = 160
  let wobblePhase = 0
  let lastFrame = 0

  let pointer
  let lastInput = performance.now()
  let lastScroll = 0
  let lastCuriosity = -Infinity
  let lastLine = ''

  const timers = new Map()
  const later = (name, ms, fn) => {
    clearTimeout(timers.get(name))
    timers.set(name, window.setTimeout(fn, ms))
  }
  const cancel = (name) => clearTimeout(timers.get(name))
  const cancelAll = () => timers.forEach((id) => clearTimeout(id))

  const still = () => paused || !motion.matches
  const docked = () => !ROAM || !roamable.matches

  /* ---------- Session memory (position and speech count carry across reloads) ---------- */
  const load = () => {
    try {
      return JSON.parse(sessionStorage.getItem(STORE) ?? '{}')
    } catch {
      return {}
    }
  }
  const saved = load()
  let spoken = saved.spoken ?? 0
  lastLine = saved.line ?? ''
  const save = () => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ x: position.x, y: position.y, spoken, line: lastLine }))
    } catch {
      /* optional */
    }
  }

  /* ---------- Drawing ---------- */
  const setMood = (next) => {
    mood = next
    el.dataset.mood = next === 'wander' || next === 'curious' || next === 'speak' ? 'idle' : next
    el.dataset.state = next
  }

  const draw = (p) => {
    position = p
    el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`
    el.dataset.positioned = ''
  }

  const gaze = (x, y) => {
    el.style.setProperty('--gaze-x', `${clamp(x, -3, 3).toFixed(2)}px`)
    el.style.setProperty('--gaze-y', `${clamp(y, -2.5, 2.5).toFixed(2)}px`)
  }

  const tilt = (deg) => el.style.setProperty('--tilt', `${deg.toFixed(2)}deg`)

  /* ---------- Free space ---------- */
  const viewport = () => ({ w: document.documentElement.clientWidth, h: innerHeight })

  const measure = () => {
    const { w, h } = viewport()
    cols = Math.ceil(w / CELL)
    rows = Math.ceil(h / CELL)
    grid = new Uint8Array(cols * rows)
    for (const node of document.querySelectorAll(OBSTACLES)) {
      if (el.contains(node)) continue
      const r = node.getBoundingClientRect()
      if (!r.width || !r.height || r.bottom < 0 || r.top > h || r.right < 0 || r.left > w) continue
      const c0 = clamp(Math.floor((r.left - 4) / CELL), 0, cols - 1)
      const c1 = clamp(Math.floor((r.right + 4) / CELL), 0, cols - 1)
      const r0 = clamp(Math.floor((r.top - 4) / CELL), 0, rows - 1)
      const r1 = clamp(Math.floor((r.bottom + 4) / CELL), 0, rows - 1)
      for (let row = r0; row <= r1; row++) grid.fill(1, row * cols + c0, row * cols + c1 + 1)
    }
    gridDirty = false
  }

  const freeRect = (x, y, width, height) => {
    const { w, h } = viewport()
    if (x < INSET || y < INSET || x + width > w - INSET || y + height > h - INSET) return false
    if (gridDirty) measure()
    const c0 = Math.floor(x / CELL)
    const c1 = Math.floor((x + width) / CELL)
    const r0 = Math.floor(y / CELL)
    const r1 = Math.floor((y + height) / CELL)
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) if (grid[row * cols + col]) return false
    }
    return true
  }

  const free = (p) => freeRect(p.x, p.y, SIZE, SIZE)

  const lineClear = (from, to) => {
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (CELL / 2))
    for (let i = 1; i <= steps; i++) {
      const t = i / steps
      if (!free({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t })) return false
    }
    return true
  }

  /** The nearest free spot, searching outwards in rings. */
  const nearestFree = (p) => {
    if (free(p)) return p
    for (let radius = CELL; radius < 900; radius += CELL) {
      const count = Math.max(8, Math.round((2 * Math.PI * radius) / CELL))
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2
        const q = { x: p.x + Math.cos(a) * radius, y: p.y + Math.sin(a) * radius }
        if (free(q)) return q
      }
    }
    return undefined
  }

  const dockPoint = () => {
    const { w, h } = viewport()
    const gap = w >= 720 ? 22 : 14
    return { x: w - SIZE - gap, y: h - SIZE - gap }
  }

  const restPoint = () => {
    const { w, h } = viewport()
    const right = { x: w - SIZE - INSET - 4, y: h * 0.7 }
    return nearestFree(right) ?? right
  }

  /* ---------- Small gestures (Web Animations, compositor-friendly) ---------- */
  const gesture = (keyframes, duration, easing = 'cubic-bezier(0.22, 1, 0.36, 1)') =>
    still() ? undefined : svg.animate(keyframes, { duration, easing })

  const blink = () => {
    if (still() || mood === 'sleep' || mood === 'away' || document.hidden) return scheduleBlink()
    const anim = eyes.animate([{ scale: '1 1' }, { scale: '1 0.1', offset: 0.45 }, { scale: '1 1' }], { duration: 150, easing: 'ease-in-out' })
    if (Math.random() < 0.15) anim.finished.then(() => eyes.animate([{ scale: '1 1' }, { scale: '1 0.1', offset: 0.45 }, { scale: '1 1' }], { duration: 140 }))
    scheduleBlink()
  }
  const scheduleBlink = () => later('blink', rand(2400, 6500), blink)

  const hop = () => gesture([{ translate: '0 0' }, { translate: '0 -7px', offset: 0.35 }, { translate: '0 0' }], 420)

  /* ---------- Travel ---------- */
  const stopTravel = () => {
    cancelAnimationFrame(frame)
    frame = 0
    travelTarget = undefined
    velocity = { x: 0, y: 0 }
    tilt(0)
    el.removeAttribute('data-travelling')
  }

  const step = (now) => {
    frame = 0
    if (!travelTarget) return
    const dt = Math.min(0.05, (now - lastFrame) / 1000 || 0.016)
    lastFrame = now
    const dx = travelTarget.x - position.x
    const dy = travelTarget.y - position.y
    const distance = Math.hypot(dx, dy)

    if (distance < 4) {
      draw(travelTarget)
      arrive()
      return
    }

    // "Arrive" steering with a perpendicular wobble, so paths curve organically.
    const speed = travelSpeed * Math.max(0.28, Math.min(1, distance / 90))
    const ux = dx / (distance || 1)
    const uy = dy / (distance || 1)
    const wobble = Math.sin(now / 430 + wobblePhase) * 0.32 * Math.min(1, distance / 140)
    const desired = { x: (ux - uy * wobble) * speed, y: (uy + ux * wobble) * speed }
    const steer = Math.min(1, dt * 4.5)
    velocity = { x: velocity.x + (desired.x - velocity.x) * steer, y: velocity.y + (desired.y - velocity.y) * steer }
    const next = { x: position.x + velocity.x * dt, y: position.y + velocity.y * dt }

    if (!directed && !free(next)) {
      stopTravel()
      setMood('idle')
      scheduleWander(rand(1200, 2400))
      return
    }
    draw(next)
    tilt(clamp((velocity.x / travelSpeed) * 9, -9, 9))
    gaze((velocity.x / travelSpeed) * 2.5, (velocity.y / travelSpeed) * 2)
    frame = requestAnimationFrame(step)
  }

  const travel = async (to, speed, anticipate = true) => {
    stopTravel()
    setMood('wander')
    travelSpeed = speed
    wobblePhase = rand(0, Math.PI * 2)
    // Anticipation: look where it is going, crouch, then launch.
    if (anticipate) {
      const dx = to.x - position.x
      const dy = to.y - position.y
      const d = Math.hypot(dx, dy) || 1
      gaze((dx / d) * 3, (dy / d) * 2)
      await gesture([{ scale: '1 1' }, { scale: '1.08 0.9', offset: 0.6 }, { scale: '1 1' }], 220)?.finished.catch(() => {})
      if (mood !== 'wander') return
    }
    travelTarget = to
    el.dataset.travelling = ''
    lastFrame = performance.now()
    frame = requestAnimationFrame(step)
  }

  const arrive = () => {
    stopTravel()
    gaze(0, 0)
    setMood('idle')
    gesture([{ scale: '1 1' }, { scale: '0.95 1.06', offset: 0.35 }, { scale: '1 1' }], 360)
    save()
    const settled = arrival
    arrival = undefined
    settled?.()
    if (directed) return
    // Mostly short pauses, sometimes a longer rest.
    scheduleWander(Math.random() < 0.25 ? rand(8000, 14000) : rand(2600, 6500))
  }

  const pickDestination = () => {
    const { w, h } = viewport()
    for (let i = 0; i < 24; i++) {
      // Favour the edges of the viewport, where content usually isn't.
      const edge = Math.random() < 0.55
      const to = edge
        ? { x: Math.random() < 0.5 ? rand(INSET, w * 0.12) : rand(w * 0.88 - SIZE, w - SIZE - INSET), y: rand(INSET + 60, h - SIZE - INSET) }
        : { x: rand(INSET, w - SIZE - INSET), y: rand(INSET + 60, h - SIZE - INSET) }
      const d = Math.hypot(to.x - position.x, to.y - position.y)
      if (d < 90 || d > 560 || !free(to) || !lineClear(position, to)) continue
      return to
    }
    return undefined
  }

  const wander = () => {
    if (!canAct() || docked()) return
    if (performance.now() - lastScroll < 1200) return scheduleWander(1500)
    const to = pickDestination()
    if (!to) return scheduleWander(rand(3000, 5000))
    travel(to, rand(110, 190))
  }
  const scheduleWander = (ms) => later('wander', ms, wander)

  const canAct = () =>
    started && !directed && !still() && !dialogOpen && !document.hidden && mood !== 'sleep' && mood !== 'away'

  /* ---------- Curiosity ---------- */
  let pointerFrame = 0
  const onPointer = () => {
    pointerFrame = 0
    if (!pointer || !started || directed || still() || dialogOpen || mood === 'sleep') return
    const cx = position.x + SIZE / 2
    const cy = position.y + SIZE / 2
    const dx = pointer.x - cx
    const dy = pointer.y - cy
    const d = Math.hypot(dx, dy)

    // Eyes follow a nearby cursor while resting.
    if ((mood === 'idle' || mood === 'curious') && d < 260) gaze((dx / d) * 3, (dy / d) * 2.5)
    else if (mood === 'idle') gaze(0, 0)

    if (mood !== 'idle' || docked() || d < 90 || d > 260 || performance.now() - lastCuriosity < 7000) return
    lastCuriosity = performance.now()
    setMood('curious')
    cancel('wander')
    later('curious', rand(1600, 2600), () => {
      if (mood !== 'curious') return
      // Half the time it drifts a little closer, stopping short of the cursor.
      const approach = (d - 95) / d
      const to = { x: position.x + dx * approach, y: position.y + dy * approach }
      if (Math.random() < 0.5 && free(to) && lineClear(position, to)) travel(to, 90, false)
      else {
        setMood('idle')
        gaze(0, 0)
        scheduleWander(rand(2000, 4000))
      }
    })
  }

  /* ---------- Speech ---------- */
  const currentContext = () => {
    const middle = innerHeight * 0.5
    for (const id of ['status']) {
      const r = document.getElementById(id)?.getBoundingClientRect()
      if (r && r.top < middle && r.bottom > middle * 0.6) return id
    }
    return whispers[pageId()] ? pageId() : 'default'
  }

  const hideWhisper = () => {
    cancel('whisper-end')
    if (whisper.hidden) return
    whisper.dataset.leaving = ''
    later('whisper-hide', 160, () => {
      whisper.hidden = true
      whisper.removeAttribute('data-leaving')
    })
  }

  const speak = () => {
    scheduleSpeech(rand(45_000, 70_000))
    const typing = document.activeElement?.matches('input, textarea, [contenteditable]')
    if (!canAct() || mood !== 'idle' || typing || spoken >= MAX_WHISPERS_PER_VISIT) return
    if (performance.now() - lastScroll < 1500) return
    const options = whispers[currentContext()] ?? whispers.default
    const line = options.find((l) => l !== lastLine) ?? options[0]
    if (say(line)) {
      spoken += 1
      save()
    }
  }

  /** A spot near the companion where it and a bubble of this size both fit. */
  const spotWithRoom = (width, height) => {
    const fits = (p) => {
      const y = p.y + (SIZE - height) / 2
      return free(p) && (freeRect(p.x + SIZE + 6, y, width, height) || freeRect(p.x - width - 6, y, width, height))
    }
    for (let radius = CELL * 2; radius < 700; radius += CELL * 2) {
      const count = Math.max(8, Math.round((2 * Math.PI * radius) / (CELL * 2)))
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2
        const p = { x: position.x + Math.cos(a) * radius, y: position.y + Math.sin(a) * radius }
        if (fits(p)) return p
      }
    }
    return undefined
  }

  /**
   * Shows one line in the speech bubble. When there is no room beside it, the
   * companion first steps to the nearest spot that has room. Returns false when
   * it is busy or nowhere fits.
   */
  const say = (line, ms = 2800, moved = false) => {
    if (!started || directed || still() || dialogOpen || document.hidden || mood === 'sleep' || mood === 'away') return false
    if (mood === 'wander' || mood === 'curious') {
      stopTravel()
      cancel('curious')
    }
    whisper.textContent = line
    whisper.hidden = false
    whisper.removeAttribute('data-leaving')
    const width = whisper.offsetWidth
    const height = whisper.offsetHeight
    const y = position.y + (SIZE - height) / 2
    const left = docked() || !freeRect(position.x + SIZE + 6, y, width, height)
    if (left && !docked() && !freeRect(position.x - width - 6, y, width, height)) {
      whisper.hidden = true
      const spot = moved ? undefined : spotWithRoom(width, height)
      if (spot) {
        // Step over to where the bubble fits, then say it.
        cancel('wander')
        arrival = () => later('say', 80, () => say(line, ms, true))
        void travel(spot, 240, false)
        return true
      }
      if (mood !== 'idle') setMood('idle')
      scheduleWander(rand(1500, 3000))
      return false
    }
    whisper.toggleAttribute('data-left', left)
    lastLine = line
    setMood('speak')
    cancel('wander')
    gaze(left ? -2 : 2, -1)
    later('whisper-end', ms, () => {
      hideWhisper()
      if (mood === 'speak') {
        setMood('idle')
        gaze(0, 0)
        scheduleWander(rand(2500, 5000))
      }
    })
    return true
  }
  const scheduleSpeech = (ms) => later('speech', ms, speak)

  /* ---------- Reactions (to what the visitor does) ---------- */
  const react = ({ kind, expression, hold, say: line, at } = {}) => {
    if (!started || directed || still() || dialogOpen || mood === 'sleep' || mood === 'away') return
    lastInput = performance.now()
    if (expression !== undefined) {
      cancel('expression')
      if (expression) el.dataset.expression = expression
      else delete el.dataset.expression
      if (expression && !hold) later('expression', 1600, () => delete el.dataset.expression)
    }
    if (at) {
      const dx = at.x - (position.x + SIZE / 2)
      const dy = at.y - (position.y + SIZE / 2)
      const d = Math.hypot(dx, dy) || 1
      gaze((dx / d) * 3, (dy / d) * 2.5)
    }
    if (kind === 'hop') hop()
    else if (kind === 'nod') gesture([{ translate: '0 0' }, { translate: '0 3px', offset: 0.4 }, { translate: '0 0' }], 360)
    else if (kind === 'wave') {
      gesture([{ rotate: '0deg' }, { rotate: '-14deg', offset: 0.2 }, { rotate: '12deg', offset: 0.45 }, { rotate: '-8deg', offset: 0.7 }, { rotate: '0deg' }], 900)
    } else if (kind === 'squint') {
      eyes.animate([{ scale: '1 1' }, { scale: '1 0.25', offset: 0.25 }, { scale: '1 0.25', offset: 0.7 }, { scale: '1 1' }], { duration: 700, easing: 'ease-in-out' })
    } else if (kind === 'spin') {
      gesture([{ rotate: '0deg', scale: '1' }, { rotate: '200deg', scale: '1.12', offset: 0.5 }, { rotate: '360deg', scale: '1' }], 720, 'cubic-bezier(0.34, 1.25, 0.64, 1)')
    }
    if (line) say(line, 2400)
  }

  addEventListener('guide:react', (event) => react(event.detail ?? {}))

  // Petting: sweep the cursor across it a few times and it spins. A small surprise, once in a while.
  let sweeps = []
  let lastSpin = -Infinity
  const pet = () => {
    const now = performance.now()
    sweeps = [...sweeps.filter((t) => now - t < 1800), now]
    if (sweeps.length < 3 || now - lastSpin < 20_000) return
    sweeps = []
    lastSpin = now
    react({ kind: 'spin', expression: 'happy', say: 'Whee!' })
  }

  // Hovering without clicking: it says what a click does (once per visit).
  let hinted = false
  const hintClick = () => {
    if (hinted || mood !== 'idle') return
    hinted = true
    react({ kind: 'nod', expression: 'happy', say: 'Click me to ask.' })
  }

  // One line when a page opens, the first time each page is seen in a visit.
  const greetPage = () => {
    const id = pageId()
    const line = arrivals[id]
    if (!line) return
    const key = `mindogo-arrival:${id}`
    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    } catch {
      return
    }
    later('arrival', 1600, () => {
      if (mood === 'idle' && performance.now() - lastScroll > 800) react({ kind: 'nod', say: line })
    })
  }

  /* ---------- Sleep ---------- */
  const checkSleep = () => {
    later('sleep-check', 5000, checkSleep)
    if (!started || directed || still() || dialogOpen || mood === 'sleep' || mood === 'wander') return
    if (performance.now() - lastInput > SLEEP_AFTER) {
      cancel('wander')
      hideWhisper()
      gaze(0, 1)
      setMood('sleep')
    }
  }

  const wake = () => {
    lastInput = performance.now()
    if (mood !== 'sleep') return
    setMood('idle')
    gaze(0, 0)
    hop()
    scheduleWander(rand(1500, 3000))
  }

  /* ---------- Lifecycle ---------- */
  const place = () => {
    if (docked()) return draw(dockPoint())
    gridDirty = true
    const from = saved.x !== undefined && saved.y !== undefined && position.x < 0 ? { x: saved.x, y: saved.y } : position
    const spot = from.x >= 0 ? nearestFree(from) : undefined
    draw(spot ?? restPoint())
  }

  const settleAfterScroll = () => {
    gridDirty = true
    if (!started) return place()
    if (docked()) return draw(dockPoint())
    if (still()) return draw(nearestFree(position) ?? restPoint())
    if (!free(position)) {
      // Glide (never teleport) to the nearest free spot.
      const spot = nearestFree(position)
      if (spot) travel(spot, 260, false)
      return
    }
    if (mood === 'idle') scheduleWander(rand(1500, 3500))
  }

  const sync = () => {
    cancelAll()
    stopTravel()
    hideWhisper()
    place()
    if (!started) return
    if (still()) {
      setMood('rest')
      gaze(0, 0)
      return
    }
    if (dialogOpen) return setMood('away')
    setMood('idle')
    scheduleBlink()
    checkSleep()
    scheduleSpeech(rand(18_000, 28_000))
    if (!docked()) scheduleWander(rand(1800, 3200))
  }

  const start = () => {
    if (started) return
    started = true
    el.dataset.started = ''
    sync()
    greetPage()
  }

  /* ---------- Wiring ---------- */
  try {
    paused = sessionStorage.getItem(PAUSE_KEY) === 'true'
  } catch {
    /* optional */
  }

  addEventListener('guide:pause-toggle', () => {
    paused = !paused
    try {
      sessionStorage.setItem(PAUSE_KEY, String(paused))
    } catch {
      /* optional */
    }
    dispatchEvent(new CustomEvent('guide:paused', { detail: paused }))
    sync()
  })

  addEventListener(
    'scroll',
    () => {
      lastScroll = performance.now()
      lastInput = lastScroll
      if (directed) return
      if (mood === 'wander' || mood === 'curious') {
        stopTravel()
        setMood('idle')
      }
      hideWhisper()
      later('scroll-settle', 180, settleAfterScroll)
    },
    { passive: true },
  )

  addEventListener('resize', () =>
    later('resize', 200, () => {
      gridDirty = true
      sync()
    }),
  )

  // A new page in the hash router: the layout changed under it.
  addEventListener('hashchange', () => {
    hideWhisper()
    later('page-settle', 450, () => {
      settleAfterScroll()
      if (started) greetPage()
    })
  })

  addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return
      pointer = { x: event.clientX, y: event.clientY }
      wake()
      if (!pointerFrame) pointerFrame = requestAnimationFrame(onPointer)
    },
    { passive: true },
  )
  addEventListener('keydown', wake)
  addEventListener('touchstart', wake, { passive: true })

  document.addEventListener('visibilitychange', () => (document.hidden ? (cancelAll(), stopTravel()) : sync()))
  addEventListener('pagehide', () => {
    save()
    cancelAll()
    stopTravel()
  })
  motion.addEventListener('change', sync)
  roamable.addEventListener('change', sync)

  el.addEventListener('pointerenter', (event) => {
    if (mood === 'wander') stopTravel()
    if (!still() && mood !== 'sleep' && mood !== 'speak') setMood('idle')
    cancel('wander')
    if (event.pointerType !== 'mouse') return
    pet()
    later('hint', 1400, hintClick)
  })
  el.addEventListener('pointerleave', () => {
    cancel('hint')
    if (canAct()) scheduleWander(rand(1500, 3000))
  })

  addEventListener('guide:open', () => {
    dialogOpen = true
    cancelAll()
    stopTravel()
    hideWhisper()
    setMood('away')
  })
  addEventListener('guide:close', () => {
    dialogOpen = false
    sync()
  })

  const main = document.querySelector('main')
  if (main) new ResizeObserver(() => (gridDirty = true)).observe(main)

  el.hidden = false
  place()
  if (!root.dataset.boot || root.dataset.boot === 'done') start()
  else addEventListener('boot-done', start, { once: true })

  /* ---------- Directed mode (used by the guided tour) ---------- */
  svg.style.transformOrigin = '50% 85%'
  const pose = (keyframes, duration) =>
    still() ? undefined : svg.animate(keyframes, { duration, easing: 'cubic-bezier(0.34, 1.25, 0.64, 1)', composite: 'add' })

  return {
    size: SIZE,
    position: () => ({ ...position }),
    docked,
    still,
    /** Pause autonomous behaviour (wandering, speech, sleep) and lift it above overlays. */
    take() {
      directed = true
      ;['wander', 'speech', 'curious', 'whisper-end'].forEach(cancel)
      hideWhisper()
      if (mood !== 'idle' && mood !== 'rest') setMood(still() ? 'rest' : 'idle')
      el.dataset.raised = ''
    },
    /** Return to autonomous behaviour. */
    release() {
      directed = false
      arrival?.()
      arrival = undefined
      el.removeAttribute('data-raised')
      delete el.dataset.expression
      gaze(0, 0)
      sync()
    },
    /** Travel to a viewport point (top-left of the companion). Resolves on arrival. */
    moveTo(to, speed = 340) {
      if (docked()) return Promise.resolve()
      const { w, h } = viewport()
      const target = { x: clamp(to.x, INSET, w - SIZE - INSET), y: clamp(to.y, INSET, h - SIZE - INSET) }
      arrival?.()
      arrival = undefined
      if (still() || Math.hypot(target.x - position.x, target.y - position.y) < 4) {
        stopTravel()
        draw(target)
        return Promise.resolve()
      }
      return new Promise((resolve) => {
        arrival = resolve
        void travel(target, speed)
      })
    },
    lookAt(point) {
      if (!point) return gaze(0, 0)
      const dx = point.x - (position.x + SIZE / 2)
      const dy = point.y - (position.y + SIZE / 2)
      const d = Math.hypot(dx, dy) || 1
      gaze((dx / d) * 3, (dy / d) * 2.5)
    },
    emote(kind, toward) {
      if (kind === 'hop') return void hop()
      if (kind === 'nod') return void pose([{ transform: 'translateY(0)' }, { transform: 'translateY(3px)', offset: 0.4 }, { transform: 'translateY(0)' }], 360)
      if (kind === 'wave') {
        return void pose(
          [
            { transform: 'rotate(0deg)' },
            { transform: 'rotate(-14deg)', offset: 0.2 },
            { transform: 'rotate(12deg)', offset: 0.45 },
            { transform: 'rotate(-8deg)', offset: 0.7 },
            { transform: 'rotate(0deg)' },
          ],
          900,
        )
      }
      const side = toward && toward.x < position.x + SIZE / 2 ? -1 : 1
      pose([{ transform: 'rotate(0deg)' }, { transform: `rotate(${side * 9}deg) translateX(${side * 3}px)`, offset: 0.4 }, { transform: 'rotate(0deg)' }], 700)
    },
    express(expression) {
      if (expression) el.dataset.expression = expression
      else delete el.dataset.expression
    },
    say,
  }
}
