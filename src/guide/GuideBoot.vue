<script setup>
/**
 * Loading screen, shown when a visitor first opens the docs in a tab (the
 * inline script in index.html decides). The guide is the indicator: it walks
 * along a progress line that advances one real resource at a time.
 *
 * What it waits for (in stage order):
 *   fonts    both typefaces (IBM Plex Sans, IBM Plex Mono)
 *   images   up to four not-yet-loaded images within ~1.6 screens
 *   scripts  the docs app has mounted
 * Progress = resources ready / resources requested. Nothing is estimated.
 *
 * Timing: at least 2.2 s (a short intro moment with the guide), never longer
 * than 4.2 s; the 3D model keeps loading behind the page with its own indicator.
 */
import { nextTick, onMounted, ref } from 'vue'
import GuideMascot from './GuideMascot.vue'
import { bootSteps } from '../data/guide.js'

const INTRO_KEY = 'mindogo-intro-seen'
const MIN_VISIBLE = 2200
const CAP = 4200

const boot = ref(null)
const track = ref(null)
const runner = ref(null)
const status = ref(null)
const count = ref(null)

onMounted(async () => {
  const root = document.documentElement
  const done = () => {
    if (root.dataset.boot === 'done' || !root.dataset.boot) return
    root.dataset.boot = 'done'
    window.dispatchEvent(new Event('boot-done'))
  }
  if (root.dataset.boot !== 'loading') return
  await nextTick()

  const mascot = runner.value.querySelector('.guide-mascot')
  const items = []
  const add = (stage, ready) => items.push({ stage, ready, done: false })

  const imageReady = (img) =>
    (img.complete && img.naturalWidth
      ? Promise.resolve()
      : new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true })
          img.addEventListener('error', resolve, { once: true })
        })
    ).then(() => img.decode?.().catch(() => {}))

  // Fonts: every typeface the docs use.
  if (document.fonts) {
    add('fonts', document.fonts.load('1em "IBM Plex Sans"'))
    add('fonts', document.fonts.load('1em "IBM Plex Mono"'))
  }
  // The nearest few images, so the page appears ready.
  const nearby = [...document.querySelectorAll('main img')]
    .filter((img) => img.getBoundingClientRect().top < innerHeight * 1.6)
    .slice(0, 4)
  for (const img of nearby) {
    img.loading = 'eager'
    add('images', imageReady(img))
  }
  // Scripts: the app is mounted by the time this runs.
  add('scripts', Promise.resolve())

  const setStatus = (text) => {
    const el = status.value
    if (el.textContent === text) return
    el.textContent = text
    el.classList.remove('is-changing')
    void el.offsetWidth
    el.classList.add('is-changing')
  }

  const animateMascot = (keyframes, duration, easing = 'cubic-bezier(0.34, 1.25, 0.64, 1)') =>
    mascot.animate(keyframes, { duration, easing, composite: 'add' })
  const hop = (height, duration = 380) =>
    animateMascot([{ transform: 'translateY(0)' }, { transform: `translateY(-${height}px)`, offset: 0.4 }, { transform: 'translateY(0)' }], duration)
  const wave = () =>
    animateMascot(
      [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(-12deg)', offset: 0.2 },
        { transform: 'rotate(10deg)', offset: 0.45 },
        { transform: 'rotate(-7deg)', offset: 0.7 },
        { transform: 'rotate(0deg)' },
      ],
      900,
      'ease-in-out',
    )

  let lastHop = 0
  const update = () => {
    const ready = items.filter((item) => item.done).length
    track.value.style.setProperty('--progress', String(ready / items.length))
    count.value.textContent = ready < items.length ? `${ready}/${items.length}` : ''
    const pending = items.find((item) => !item.done)
    setStatus(pending ? bootSteps[pending.stage] : bootSteps.ready)
    // A hop per resource, but never a jittery pile-up of hops.
    const now = performance.now()
    if (ready > 0 && now - lastHop > 170) {
      lastHop = now
      hop(ready === items.length ? 14 : 8)
    }
  }
  for (const item of items) {
    item.ready
      .catch(() => {})
      .then(() => {
        item.done = true
        update()
      })
  }
  update()

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)))
  const all = Promise.all(items.map((item) => item.ready.catch(() => {})))

  // Once everything is ready: "All set", a wave during the rest of the intro moment.
  const ready = all.then(async () => {
    runner.value.dataset.mood = 'idle'
    await wait(Math.min(400, MIN_VISIBLE - performance.now() - 900))
    wave()
    await wait(Math.max(MIN_VISIBLE - performance.now(), 900))
  })
  const cap = wait(CAP - performance.now())

  const exit = async () => {
    if (root.dataset.boot !== 'loading') return
    root.dataset.boot = 'exiting'
    runner.value.dataset.mood = 'idle'
    try {
      sessionStorage.setItem(INTRO_KEY, 'true')
    } catch {
      /* optional */
    }
    // A happy jump, then the guide flies to where it lives on the page.
    await hop(22, 360).finished.catch(() => {})
    const companion = document.querySelector('.guide-companion')
    const from = mascot.getBoundingClientRect()
    const to = companion?.getBoundingClientRect()
    if (to && to.width && from.width) {
      const scale = (to.width * 0.78) / from.width
      const dx = to.left + to.width / 2 - (from.left + from.width / 2)
      const dy = to.top + to.height / 2 - (from.top + from.height / 2)
      const flight = mascot.animate(
        [
          { transform: 'translate(0, 0) scale(1)' },
          { transform: `translate(${dx * 0.55}px, ${dy * 0.35 - 36}px) scale(${(1 + scale) / 2})`, offset: 0.55 },
          { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
        ],
        { duration: 560, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' },
      )
      await flight.finished.catch(() => {})
    }
    done()
  }

  Promise.race([ready, cap]).then(exit)
  document.addEventListener('focusin', done, { once: true })
  window.addEventListener('pagehide', done, { once: true })
})
</script>

<template>
  <div ref="boot" class="boot" aria-hidden="true">
    <div class="boot__stage">
      <div ref="track" class="boot__track" style="--progress: 0">
        <div ref="runner" class="boot__runner" data-mood="inspect"><GuideMascot /></div>
        <div class="boot__rail"><div class="boot__fill"></div></div>
      </div>
      <p class="boot__status">
        <span ref="status">{{ bootSteps.fonts }}</span>
        <span ref="count" class="boot__count"></span>
      </p>
    </div>
  </div>
</template>
