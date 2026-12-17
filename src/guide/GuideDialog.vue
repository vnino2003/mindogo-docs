<script setup>
/**
 * The assistant: a minimal, text-first dialog over a softly blurred page.
 * Opening it, the floating companion flies into the dialog; closing reverses the trip.
 *
 * Answers: short "take me to X" questions are matched instantly in the browser
 * (src/data/guide.js, then the docs' own search index). Anything longer goes to
 * /api/ask when the server has an AI key (the key never reaches the browser);
 * without one, or if the request fails, the built-in answer is used. The guide
 * shows its thinking state only while an answer is genuinely pending.
 */
import { onMounted, ref } from 'vue'
import GuideMascot from './GuideMascot.vue'
import { destinations, fallbackReply, suggestions } from '../data/guide.js'
import { entries } from '../data/search.js'
import { pageById } from '../data/pages.js'
import { hello } from './welcome.js'
import { PAUSE_KEY } from './companion.js'

const dialog = ref(null)
const form = ref(null)
const input = ref(null)
const avatar = ref(null)
const reply = ref(null)
const link = ref(null)
const list = ref(null)
const aiOn = ref(false)
let pausedNow = false
try { pausedNow = sessionStorage.getItem(PAUSE_KEY) === 'true' } catch { /* optional */ }
const paused = ref(pausedNow)

const STOP = new Set('the a an is are was were what how why when where who does do did can could should would will to of in on for and or with it its this that there here about me my you your i we our from by be as at into which tell show explain'.split(' '))
const hrefOf = (e) => `#/${e.page}${e.anchor ? '/' + e.anchor : ''}`
const trim = (s, n = 240) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)) + '…')

/** Curated answers first, then the best match in the docs' search index. */
function builtIn(question) {
  let match
  let most = 0
  for (const dest of destinations) {
    const hits = question.match(new RegExp(dest.words.source, 'gi'))?.length ?? 0
    if (hits > most) (most = hits), (match = dest)
  }
  if (match) return { reply: match.reply, href: match.href, label: match.label }
  const words = question.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP.has(w))
  let best
  for (const e of entries) {
    const title = e.title.toLowerCase()
    let score = 0
    let hits = 0
    for (const w of words) {
      if (title.includes(w)) (score += 3), hits++
      else if (e.hay.includes(w)) (score += 1), hits++
    }
    if (hits && (!best || score > best.score)) best = { e, score, hits }
  }
  if (best && (best.score >= 3 || best.hits >= 2)) {
    const { e } = best
    return { reply: trim(`${e.title}: ${e.text}`), href: hrefOf(e), label: `Open ${pageById[e.page]?.short ?? 'the page'}` }
  }
  return { reply: fallbackReply }
}

/** A few words naming a destination ("simulator", "show security") need no AI. */
const navigational = (question, answer) => Boolean(answer.href) && question.split(/\s+/).length <= 3

async function resolveAnswer(question) {
  const local = builtIn(question)
  if (navigational(question, local)) return local
  if (!(await hello()).ai) return local
  try {
    const response = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ question }),
      signal: AbortSignal.timeout(25_000),
    })
    if (response.status === 429) {
      return local.href ? local : { reply: 'I need a short break from questions. Try again in a minute, or pick a page below.' }
    }
    if (!response.ok) return local
    const data = await response.json()
    if (typeof data.reply !== 'string' || !data.reply.trim()) return local
    const answer = { reply: data.reply.trim().slice(0, 600) }
    // Only links into these docs are shown.
    if (typeof data.href === 'string' && typeof data.label === 'string' && /^#\/[\w-]+(\/[\w-]+)?$/.test(data.href)) {
      answer.href = data.href
      answer.label = data.label.slice(0, 60)
    }
    return answer
  } catch {
    return local
  }
}

onMounted(() => {
  void hello().then(({ ai }) => (aiOn.value = ai))
  addEventListener('guide:paused', (event) => (paused.value = event.detail))

  const d = dialog.value
  const avatarSvg = avatar.value.querySelector('.guide-mascot')
  const motionOK = () => matchMedia('(prefers-reduced-motion: no-preference)').matches
  let closing = false
  let flight

  const companionRect = () => {
    const svg = document.querySelector('.guide-companion[data-positioned] .guide-mascot')
    const rect = svg?.getBoundingClientRect()
    return rect && rect.width ? rect : undefined
  }

  /** Transform that maps the dialog's guide onto the companion. */
  const towardsCompanion = (from) => {
    const to = avatarSvg.getBoundingClientRect()
    const scale = from.width / to.width
    const dx = from.left + from.width / 2 - (to.left + to.width / 2)
    const dy = from.top + from.height / 2 - (to.top + to.height / 2)
    return `translate(${dx}px, ${dy}px) scale(${scale})`
  }

  const open = () => {
    if (d.open) return
    const from = companionRect()
    window.dispatchEvent(new Event('guide:open'))
    d.showModal()
    if (motionOK() && from) {
      flight?.cancel()
      flight = avatarSvg.animate([{ transform: towardsCompanion(from) }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(0.34, 1.25, 0.64, 1)' })
      // One blink once it has settled.
      flight.finished
        .then(() => avatarSvg.querySelector('.mascot-eyes')?.animate([{ scale: '1 1' }, { scale: '1 0.1', offset: 0.45 }, { scale: '1 1' }], { duration: 150, delay: 900 }))
        .catch(() => {})
    }
  }

  const finishClose = () => {
    flight?.cancel()
    d.removeAttribute('data-phase')
    if (d.open) d.close()
    closing = false
    window.dispatchEvent(new Event('guide:close'))
  }

  const close = async (animate = true) => {
    if (!d.open || closing) return
    closing = true
    const to = companionRect()
    if (animate && motionOK() && to) {
      d.dataset.phase = 'closing'
      flight?.cancel()
      flight = avatarSvg.animate([{ transform: 'none' }, { transform: towardsCompanion(to) }], { duration: 380, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' })
      await flight.finished.catch(() => {})
    }
    finishClose()
  }

  document.querySelectorAll('[data-guide-open]').forEach((trigger) => {
    trigger.hidden = false
    trigger.addEventListener('click', open)
  })

  // In a search field the browser's first Escape only clears the text; one Escape should close.
  d.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    void close()
  })
  d.addEventListener('cancel', (event) => {
    event.preventDefault()
    void close()
  })
  d.querySelector('.guide-close').addEventListener('click', () => void close())
  d.addEventListener('click', (event) => {
    if (event.target === d) void close()
    else if (event.target instanceof Element && event.target.closest('a[href]')) close(false)
  })
  d.addEventListener('close', () => {
    if (d.dataset.phase || closing) return
    finishClose()
  })
  d.querySelector('[data-guide-tour]').addEventListener('click', async () => {
    await close()
    window.dispatchEvent(new Event('guide:tour'))
  })
  d.querySelector('[data-guide-pause]').addEventListener('click', () => window.dispatchEvent(new Event('guide:pause-toggle')))

  input.value.addEventListener('input', () => avatar.value.toggleAttribute('data-writing', Boolean(input.value.value.trim())))

  const renderReply = (text) => {
    reply.value.replaceChildren(
      ...text.split(/(\s+)/).map((part, i) => {
        const span = document.createElement('span')
        span.textContent = part
        span.style.setProperty('--i', String(Math.min(i, 32)))
        return span
      }),
    )
    return Math.min(text.split(/\s+/).length, 16) * 24 + 160
  }

  form.value.addEventListener('submit', async (event) => {
    event.preventDefault()
    const question = input.value.value.trim()
    if (!question) return
    const av = avatar.value
    av.removeAttribute('data-writing')

    // Thinking shows only while an answer is genuinely pending.
    const thinking = window.setTimeout(() => (av.dataset.mood = 'think'), 120)
    const answer = await resolveAnswer(question)
    clearTimeout(thinking)
    av.dataset.mood = 'idle'
    if (!d.open) return

    const after = renderReply(answer.reply)
    link.value.hidden = !answer.href
    list.value.hidden = Boolean(answer.href)
    if (answer.href && answer.label) {
      link.value.href = answer.href
      link.value.textContent = answer.label
    }
    ;(answer.href ? link.value : list.value).style.setProperty('--after', `${after}ms`)

    // Responding: a small nod, then it watches the answer.
    av.setAttribute('data-answering', '')
    if (motionOK()) {
      avatarSvg.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(3px)', offset: 0.38 }, { transform: 'translateY(0)' }], { duration: 330, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
    }
    window.setTimeout(() => av.removeAttribute('data-answering'), 2400)
  })
})
</script>

<template>
  <dialog ref="dialog" class="guide-dialog" aria-labelledby="guide-title">
    <div class="guide-panel">
      <div class="guide-top">
        <div ref="avatar" class="guide-avatar" data-mood="idle"><GuideMascot /></div>
        <button type="button" class="guide-close">Close</button>
      </div>
      <h2 id="guide-title" class="sr-only">MindoGo docs assistant</h2>
      <form ref="form" class="guide-search" role="search">
        <label for="guide-question" class="sr-only">Ask about MindoGo or the tracking device</label>
        <input ref="input" id="guide-question" name="question" type="search" placeholder="What would you like to know?" autocomplete="off" maxlength="200" required autofocus />
        <button type="submit" aria-label="Ask" title="Ask">↵</button>
      </form>
      <div class="guide-answer" aria-live="polite">
        <p ref="reply" class="guide-reply"></p>
        <a ref="link" class="guide-link" hidden></a>
        <ul ref="list" class="guide-suggestions" hidden>
          <li v-for="[label, to] in suggestions" :key="to"><a :href="to">{{ label }}</a></li>
        </ul>
      </div>
      <div class="guide-foot">
        <p class="guide-note">
          <template v-if="aiOn">Longer questions are answered by an AI model from these docs only. It can be wrong; questions are not stored.</template>
          <template v-else>Answers come from these docs.</template>
        </p>
        <div class="guide-tools">
          <button type="button" class="guide-tool" data-guide-tour>Take the tour</button>
          <button type="button" class="guide-tool" data-guide-pause :aria-pressed="paused">{{ paused ? 'Let me move' : 'Keep me still' }}</button>
        </div>
      </div>
    </div>
  </dialog>
</template>
