<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { current, devicePlan, telemetryFlow, privacy, boundaries } from '../data/security.js'
import { href } from '../router.js'
import { store } from '../store.js'
import SectionTitle from '../components/SectionTitle.vue'
import StatusBadge from '../components/StatusBadge.vue'
import DataTable from '../components/DataTable.vue'
import Icon from '../components/Icon.vue'

// look up an entry by name in the prototype list or the proposed lists
const nowText = Object.fromEntries(current)
const planText = Object.fromEntries([...devicePlan.map(d => [d.title, d.text]), ...privacy])

// trust boundary explorer
const zone = ref('network')
const z = computed(() => boundaries.find(b => b.id === zone.value))
function onZoneKey(e, i) {
  const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
  if (!d) return
  e.preventDefault()
  const n = boundaries[(i + d + boundaries.length) % boundaries.length]
  zone.value = n.id
  document.getElementById('zone-' + n.id)?.focus()
}

// step-through of one location report
const step = ref(0)
const timer = ref(null)
function play() {
  if (timer.value) return stop()
  step.value = 0
  timer.value = setInterval(() => {
    if (step.value >= telemetryFlow.length - 1) return stop()
    step.value++
  }, store.reducedMotion ? 50 : 1400)
}
function stop() { clearInterval(timer.value); timer.value = null }
onBeforeUnmount(stop)
const progress = computed(() => ((step.value + 1) / telemetryFlow.length) * 100)
</script>

<template>
  <p class="lede">Security is organized by trust boundary: each place where data crosses from one party to another. For every boundary, this page separates what the prototype does today from what is proposed for MindoGo. No keys or SIM details are shown.</p>

  <SectionTitle id="boundaries">Trust boundaries</SectionTitle>
  <p>From the vehicle on the left to the people using MindoGo on the right. Select a boundary to see its controls. The red mark shows where the known gap is.</p>
  <div class="boundary-map" role="tablist" aria-label="Trust boundaries" :style="{ '--n': boundaries.length }">
    <button
      v-for="(b, i) in boundaries" :id="'zone-' + b.id" :key="b.id" class="zone" role="tab"
      :aria-selected="zone === b.id" :aria-controls="'zone-panel'" :tabindex="zone === b.id ? 0 : -1"
      @click="zone = b.id" @keydown="onZoneKey($event, i)"
    >
      <span v-if="b.gap" class="z-gap" title="Known gap" />
      <span class="z-n">{{ String(i + 1).padStart(2, '0') }}</span>
      <b>{{ b.name }}</b>
      <span class="z-trust">{{ b.trust }}</span>
      <span class="z-count">
        <StatusBadge v-if="b.now.length" status="existing" short />
        <StatusBadge v-if="b.plan.length" status="proposed" short />
      </span>
    </button>
  </div>
  <div id="zone-panel" class="boundary-detail" role="tabpanel" :aria-labelledby="'zone-' + z.id">
    <p>{{ z.summary }}</p>
    <div class="boundary-cols">
      <div>
        <h4><StatusBadge status="existing" /></h4>
        <ul v-if="z.now.length">
          <li v-for="n in z.now" :key="n" :class="{ gap: n === z.gap }"><b>{{ n }}{{ n === z.gap ? ' — known gap' : '' }}</b>{{ nowText[n] }}</li>
        </ul>
        <p v-else class="none">Not part of the prototype. This layer belongs to MindoGo, which is not built yet.</p>
      </div>
      <div>
        <h4><StatusBadge status="proposed" /></h4>
        <ul><li v-for="n in z.plan" :key="n"><b>{{ n }}</b>{{ planText[n] }}</li></ul>
      </div>
    </div>
  </div>

  <SectionTitle id="flow">How a location report will be protected</SectionTitle>
  <p>The proposed path of one report from the device to the map. None of it is built yet; steps 1 and 2 also need changes to the prototype firmware.</p>
  <div class="flow-bar">
    <button class="btn sm" @click="play"><Icon :name="timer ? 'pause' : 'play'" />{{ timer ? 'Stop' : 'Play' }}</button>
    <span class="meta-label">Step {{ step + 1 }} / {{ telemetryFlow.length }}</span>
    <StatusBadge status="proposed" short />
  </div>
  <div class="flow-progress"><div :style="{ width: progress + '%' }" /></div>
  <div class="flow-track">
    <button v-for="(s, i) in telemetryFlow" :key="s.step" class="flow-step" :class="{ current: i === step, done: i < step }" :aria-pressed="i === step" @click="stop(); step = i">
      <span class="meta-label">{{ String(i + 1).padStart(2, '0') }}</span><b>{{ s.step }}</b>
    </button>
  </div>
  <p class="flow-caption" aria-live="polite">{{ telemetryFlow[step].text }}</p>

  <SectionTitle id="device">Device security plan</SectionTitle>
  <p>The full list of proposed controls for devices and the endpoint that receives their data.</p>
  <ol class="steps">
    <li v-for="d in devicePlan" :key="d.title"><h4>{{ d.title }}</h4><p>{{ d.text }}</p></li>
  </ol>

  <SectionTitle id="current">What the prototype does now</SectionTitle>
  <DataTable :head="['Feature', 'Details']" :rows="current" caption="Security features of the existing prototype" />

  <SectionTitle id="privacy">Apps and personal data</SectionTitle>
  <p>Proposed rules for accounts and location data. See also <a :href="href('system', 'roles')">who can see what</a>.</p>
  <DataTable :head="['Area', 'How it is handled']" :rows="privacy" caption="Proposed privacy rules" />
</template>
