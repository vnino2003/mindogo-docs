<script setup>
// Generic interactive engineering diagram.
// nodes: { id, x, y, w, h, label, sub?, kind?, desc?, link? }   kind: core | power | ext | server | rail | decision | terminal
// edges: { from, to, fs?, ts?, via?, label?, kind?, flow?, bidir?, lx?, ly? }
//   fs / ts = anchor side on the source / target node: 'l' | 'r' | 't' | 'b' (default: nearest), optional offset fo / to (px)
//   kind: data | power | rf | unused | control
import { computed, reactive, ref } from 'vue'
import { store } from '../store.js'
import Icon from './Icon.vue'

const props = defineProps({
  title: { type: String, default: '' },
  nodes: { type: Array, required: true },
  edges: { type: Array, required: true },
  width: { type: Number, required: true },
  height: { type: Number, required: true },
  legend: { type: Array, default: () => [] }, // [{ kind, label }]
  animate: { type: Boolean, default: true },
})

const uid = Math.random().toString(36).slice(2, 7)
const hover = ref(null)
const selected = ref(null)
const view = reactive({ x: 0, y: 0, w: props.width, h: props.height })
const byId = computed(() => Object.fromEntries(props.nodes.map(n => [n.id, n])))

function anchor(n, side, off = 0) {
  const cx = n.x + n.w / 2, cy = n.y + n.h / 2
  if (side === 'l') return [n.x, cy + off]
  if (side === 'r') return [n.x + n.w, cy + off]
  if (side === 't') return [cx + off, n.y]
  return [cx + off, n.y + n.h]
}
function autoSide(a, b) {
  const dx = (b.x + b.w / 2) - (a.x + a.w / 2), dy = (b.y + b.h / 2) - (a.y + a.h / 2)
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? ['r', 'l'] : ['l', 'r']
  return dy > 0 ? ['b', 't'] : ['t', 'b']
}

const paths = computed(() => props.edges.map((e, i) => {
  const a = byId.value[e.from], b = byId.value[e.to]
  const [fsA, tsA] = autoSide(a, b)
  const p0 = anchor(a, e.fs || fsA, e.fo || 0)
  const p1 = anchor(b, e.ts || tsA, e.to_ || 0)
  const pts = [p0, ...(e.via || []), p1]
  const d = pts.map((p, k) => (k ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ')
  // label at the midpoint of the longest segment
  let best = 0, lp = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]
  for (let k = 0; k < pts.length - 1; k++) {
    const len = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1])
    if (len > best) { best = len; lp = [(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2] }
  }
  return { ...e, i, d, lx: e.lx ?? lp[0], ly: (e.ly ?? lp[1]) - 6 }
}))

const focusId = computed(() => hover.value || selected.value)
const connected = computed(() => {
  const id = focusId.value
  if (!id) return null
  const set = new Set([id])
  props.edges.forEach(e => { if (e.from === id || e.to === id) { set.add(e.from); set.add(e.to) } })
  return set
})
const edgeActive = e => !focusId.value || e.from === focusId.value || e.to === focusId.value
const nodeActive = n => !connected.value || connected.value.has(n.id)

const selNode = computed(() => byId.value[selected.value] || null)
const selEdges = computed(() => selNode.value ? props.edges.filter(e => e.from === selected.value || e.to === selected.value) : [])
const other = e => byId.value[e.from === selected.value ? e.to : e.from]?.label

function toggle(id) { selected.value = selected.value === id ? null : id }

// zoom / pan
function zoom(f) {
  const cx = view.x + view.w / 2, cy = view.y + view.h / 2
  view.w = Math.min(props.width * 1.5, Math.max(props.width / 4, view.w * f))
  view.h = view.w * (props.height / props.width)
  view.x = cx - view.w / 2; view.y = cy - view.h / 2
}
function fit() { Object.assign(view, { x: 0, y: 0, w: props.width, h: props.height }) }
const canvas = ref(null)
let drag = null
function down(e) {
  if (e.target.closest('.dg-node')) return
  drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }
  canvas.value.setPointerCapture(e.pointerId)
  canvas.value.classList.add('dragging')
}
function move(e) {
  if (!drag) return
  const s = view.w / canvas.value.clientWidth
  view.x = drag.vx - (e.clientX - drag.x) * s
  view.y = drag.vy - (e.clientY - drag.y) * s
}
function up() { drag = null; canvas.value?.classList.remove('dragging') }
function wheel(e) { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 0.9) } }

const markerColor = { data: 'var(--accent)', power: 'var(--power)', rf: 'var(--text-3)', unused: 'var(--text-3)', control: 'var(--text-3)' }
const legendColor = k => markerColor[k] || 'var(--text-3)'
const flowOn = computed(() => props.animate && !store.reducedMotion)
</script>

<template>
  <figure class="diagram" style="margin-left:0;margin-right:0">
    <div class="diagram-head">
      <span class="meta-label">{{ title }}</span>
      <div class="diagram-legend" aria-hidden="true">
        <span v-for="l in legend" :key="l.kind"><i :style="{ borderColor: legendColor(l.kind), borderTopStyle: l.kind === 'rf' || l.kind === 'unused' ? 'dashed' : 'solid' }" />{{ l.label }}</span>
      </div>
      <button class="icon-btn" aria-label="Zoom in" @click="zoom(0.8)"><Icon name="plus" /></button>
      <button class="icon-btn" aria-label="Zoom out" @click="zoom(1.25)"><Icon name="minus" /></button>
      <button class="icon-btn" aria-label="Fit diagram" @click="fit"><Icon name="fit" /></button>
    </div>
    <div ref="canvas" class="diagram-canvas" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @wheel="wheel">
      <svg :viewBox="`${view.x} ${view.y} ${view.w} ${view.h}`" role="img" :aria-label="title">
        <defs>
          <marker v-for="(c, k) in markerColor" :id="`ar-${uid}-${k}`" :key="k" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,1 L10,5 L0,9 z" :fill="c" />
          </marker>
        </defs>
        <g v-for="e in paths" :key="'e' + e.i" class="dg-edge" :class="[e.kind || 'control', { flow: e.flow && flowOn, 'dg-dim': !edgeActive(e), 'dg-hl': focusId && edgeActive(e) }]">
          <path :d="e.d" :marker-end="`url(#ar-${uid}-${e.kind || 'control'})`" :marker-start="e.bidir ? `url(#ar-${uid}-${e.kind || 'control'})` : null" />
          <path v-if="e.flow && flowOn" class="fx" :d="e.d" />
          <text v-if="e.label" :x="e.lx" :y="e.ly" text-anchor="middle">{{ e.label }}</text>
        </g>
        <g
          v-for="n in nodes" :key="n.id" class="dg-node" :class="[n.kind, { selected: selected === n.id, 'dg-dim': !nodeActive(n) }]"
          tabindex="0" role="button" :aria-label="n.label + (n.sub ? ', ' + n.sub : '')" :aria-pressed="selected === n.id"
          @mouseenter="hover = n.id" @mouseleave="hover = null" @focus="hover = n.id" @blur="hover = null"
          @click="toggle(n.id)" @keydown.enter.prevent="toggle(n.id)" @keydown.space.prevent="toggle(n.id)"
        >
          <polygon v-if="n.kind === 'decision'" :points="`${n.x + n.w / 2},${n.y} ${n.x + n.w},${n.y + n.h / 2} ${n.x + n.w / 2},${n.y + n.h} ${n.x},${n.y + n.h / 2}`" />
          <rect v-else :x="n.x" :y="n.y" :width="n.w" :height="n.h" :rx="n.kind === 'terminal' ? n.h / 2 : 6" />
          <text :x="n.x + n.w / 2" :y="n.y + n.h / 2 + (n.sub ? -3 : 4)" text-anchor="middle">{{ n.label }}</text>
          <text v-if="n.sub" class="sub" :x="n.x + n.w / 2" :y="n.y + n.h / 2 + 13" text-anchor="middle">{{ n.sub }}</text>
        </g>
      </svg>
    </div>
    <div class="diagram-detail" aria-live="polite">
      <template v-if="selNode">
        <h4>{{ selNode.label }}</h4>
        <div>{{ selNode.desc || selNode.sub }}</div>
        <ul v-if="selEdges.length">
          <li v-for="(e, k) in selEdges" :key="k">{{ e.from === selected ? '→' : '←' }} {{ other(e) }}<template v-if="e.label"> · <span class="mono">{{ e.label }}</span></template></li>
        </ul>
        <a v-if="selNode.link" :href="selNode.link" style="display:inline-block;margin-top:8px">Open documentation →</a>
      </template>
      <span v-else class="info-empty">Select a block to see what it does and how it connects. Hover to trace its links. Drag to pan, Ctrl + scroll to zoom.</span>
    </div>
  </figure>
</template>
