<script setup>
// Sequence diagram with step-through playback. messages: { from, to, label, reply? }
import { computed, onBeforeUnmount, ref } from 'vue'
import { store } from '../store.js'
import Icon from './Icon.vue'

const props = defineProps({
  lanes: { type: Array, required: true }, // [{ id, label }]
  messages: { type: Array, required: true },
  title: { type: String, default: '' },
})
const laneW = 260, top = 64, rowH = 40
const width = computed(() => props.lanes.length * laneW)
const height = computed(() => top + props.messages.length * rowH + 30)
const x = id => props.lanes.findIndex(l => l.id === id) * laneW + laneW / 2
const step = ref(-1)
const timer = ref(null)
function play() {
  if (timer.value) return stop()
  step.value = -1
  timer.value = setInterval(() => {
    step.value++
    if (step.value >= props.messages.length) stop()
  }, store.reducedMotion ? 10 : 700)
}
function stop() { clearInterval(timer.value); timer.value = null }
onBeforeUnmount(stop)
const playing = computed(() => !!timer.value)
</script>

<template>
  <figure class="diagram" style="margin-left:0;margin-right:0">
    <div class="diagram-head">
      <span class="meta-label">{{ title }}</span>
      <button class="btn sm" @click="play"><Icon :name="playing ? 'pause' : 'play'" />{{ playing ? 'Stop' : 'Play sequence' }}</button>
    </div>
    <div class="diagram-canvas" style="cursor:default;overflow-x:auto">
      <svg class="seq" :viewBox="`0 0 ${width} ${height}`" :style="{ minWidth: '620px' }" role="img" :aria-label="title">
        <defs>
          <marker id="seq-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="var(--accent)" /></marker>
          <marker id="seq-ar2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="var(--text-3)" /></marker>
        </defs>
        <g v-for="l in lanes" :key="l.id">
          <g class="lane-head"><rect :x="x(l.id) - 90" y="14" width="180" height="32" rx="6" /><text :x="x(l.id)" y="35" text-anchor="middle">{{ l.label }}</text></g>
          <line class="lifeline" :x1="x(l.id)" :x2="x(l.id)" y1="46" :y2="height - 10" />
        </g>
        <g v-for="(m, i) in messages" :key="i" class="msg" :class="{ reply: m.reply, current: i === step }" :style="{ opacity: step >= 0 && i > step ? 0.2 : 1 }">
          <line :x1="x(m.from) + (x(m.to) > x(m.from) ? 6 : -6)" :x2="x(m.to) + (x(m.to) > x(m.from) ? -6 : 6)" :y1="top + i * rowH + 16" :y2="top + i * rowH + 16" :marker-end="m.reply ? 'url(#seq-ar2)' : 'url(#seq-ar)'" />
          <text :x="(x(m.from) + x(m.to)) / 2" :y="top + i * rowH + 10" text-anchor="middle">{{ m.label }}</text>
        </g>
      </svg>
    </div>
  </figure>
</template>
