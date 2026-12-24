<script setup>
// Interactive 3D device explorer. Modes: 'full' (tool UI) or 'compact' (hero preview).
// Presets: 'device' (whole unit), 'pcb' (carrier board focus), 'enclosure' (outside).
// model: 'v1' (existing prototype) or 'v2' (proposed). Give the component a :key when it can change.
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { DeviceScene, webglAvailable } from './DeviceScene.js'
import { deviceModels } from './deviceModels.js'
import { categories } from '../data/device.js'
import { store } from '../store.js'
import { href } from '../router.js'
import Icon from '../components/Icon.vue'

const props = defineProps({
  mode: { type: String, default: 'full' },
  preset: { type: String, default: 'device' },
  model: { type: String, default: 'v1' },
})
const device = deviceModels[props.model]
const { parts, partById, groups, views, accuracyLabels } = device

const compact = computed(() => props.mode === 'compact')
const emit = defineEmits(['ready'])
const root = ref(null)
const stage = ref(null)
const scene = shallowRef(null)
const supported = webglAvailable()
const loading = ref(true)
const loadError = ref(false)
const fullscreen = ref(false)
const hotspots = ref([])
const tip = ref(null)
const side = ref(null)

const coarse = window.matchMedia?.('(pointer: coarse)').matches
const lowMem = (navigator.deviceMemory || 8) < 4
const state = reactive({
  labels: !compact.value && props.preset !== 'pcb',
  autoRotate: compact.value && !store.reducedMotion,
  lite: (coarse && window.innerWidth < 900) || lowMem,
  inspect: props.preset === 'pcb' ? 'pcb' : 'assembled',
  opacity: 1,
  explode: 0.85,
  view: props.preset === 'pcb' ? 'pcb' : 'iso',
  side: 'top',
  groupVis: Object.fromEntries(groups.map(g => [g.id, true])),
  partVis: Object.fromEntries(parts.map(p => [p.id, true])),
  isolated: null,
  openGroups: {},
})

const hotspotParts = parts.filter(p => p.hotspot)
const hotspotNumber = Object.fromEntries(hotspotParts.map((p, i) => [p.id, i + 1]))
const selected = computed(() => (store.selectedPart && partById[store.selectedPart]) || null)
const selectedDoc = computed(() => device.docOf(selected.value))
const selectedLink = computed(() => device.linkOf(selected.value))

const inspectModes = [
  { id: 'assembled', label: 'Assembled' },
  { id: 'xray', label: 'X-ray' },
  { id: 'nocase', label: 'No casing' },
  { id: 'pcb', label: 'PCB only' },
  { id: 'exploded', label: 'Exploded' },
]

// ── apply state to the scene ──
function applyVisibility() {
  const s = scene.value
  if (!s) return
  const m = state.inspect
  for (const p of parts) {
    let v = state.groupVis[p.group] && state.partVis[p.id]
    if (m === 'nocase' && device.hideNoCase.includes(p.id)) v = false
    if (m === 'pcb' && p.group !== 'pcb' && !/pcbScrews$/i.test(p.id)) v = false
    s.setPartVisible(p.id, v)
  }
}

function setInspect(m) {
  // V2 moves the camera for the exploded view; go back to the chosen view afterwards
  const leftExploded = device.explodeCamera && state.inspect === 'exploded' && m !== 'exploded'
  state.inspect = m
  const s = scene.value
  if (!s) return
  if (m === 'assembled') { state.opacity = 1; s.setExplode(0) }
  if (m === 'xray') { state.opacity = 0.16; s.setExplode(0) }
  if (m === 'nocase' || m === 'pcb') { state.opacity = 1; s.setExplode(0) }
  if (m === 'exploded') { state.opacity = 1; s.setExplode(state.explode); s.setExplodeView(compact.value ? 0.76 : 1) }
  s.setCasingOpacity(state.opacity)
  applyVisibility()
  if (leftExploded && compact.value) s.showCompactView()
  else if (leftExploded) s.setView(state.view)
}

function toggleCompactExplode() {
  if (loading.value || loadError.value) return
  const opening = state.inspect !== 'exploded'
  setInspect(opening ? 'exploded' : 'assembled')
  state.autoRotate = !opening && !store.reducedMotion
  if (opening && scene.value && !device.explodeCamera) {
    scene.value.camera.position.set(245, 195, 255)
    scene.value.controls.target.set(14, 35, 0)
    scene.value.controls.update()
  }
}

function onOpacity() {
  scene.value?.setCasingOpacity(state.opacity)
  if (state.inspect === 'nocase' || state.inspect === 'pcb') { state.inspect = state.opacity < 1 ? 'xray' : 'assembled'; applyVisibility() }
  else if (state.inspect !== 'exploded') state.inspect = state.opacity < 0.999 ? 'xray' : 'assembled'
}
function onExplode() {
  if (state.inspect !== 'exploded') { state.inspect = 'exploded'; applyVisibility() }
  scene.value?.setExplode(state.explode)
}

function setView(id) {
  state.view = id
  const v = views.find(x => x.id === id)
  if (v?.mode === 'xray' && state.inspect === 'assembled') setInspect('xray')
  if (v?.mode === 'pcb') setInspect('pcb')
  scene.value?.setView(id)
}
function setSide(side) {
  state.side = side
  scene.value?.setView(side === 'top' ? 'pcb' : 'bottom')
}

function toggleGroup(id) { state.groupVis[id] = !state.groupVis[id]; applyVisibility() }
function togglePart(id) { state.partVis[id] = !state.partVis[id]; applyVisibility() }

function selectPart(id) {
  store.selectedPart = id
}
function isolate() {
  if (!selected.value) return
  state.isolated = state.isolated === selected.value.id ? null : selected.value.id
  scene.value?.isolate(state.isolated)
  if (state.isolated) scene.value?.focus(state.isolated)
}
function restore() {
  state.isolated = null
  scene.value?.isolate(null)
  state.groupVis = Object.fromEntries(groups.map(g => [g.id, true]))
  state.partVis = Object.fromEntries(parts.map(p => [p.id, true]))
  setInspect(props.preset === 'pcb' ? 'pcb' : 'assembled')
}
function reset() {
  store.selectedPart = null
  restore()
  state.view = props.preset === 'pcb' ? 'pcb' : 'iso'
  scene.value?.setView(state.view)
}
function focusSelected() { if (selected.value) scene.value?.focus(selected.value.id) }

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else root.value?.requestFullscreen?.()
}
function onFsChange() { fullscreen.value = document.fullscreenElement === root.value }

watch(() => state.autoRotate, v => scene.value?.setAutoRotate(v))
watch(() => state.lite, v => scene.value?.setLite(v))
watch(() => store.selectedPart, id => {
  const s = scene.value
  if (!s || compact.value) return
  if (id) side.value?.scrollTo({ top: 0, behavior: store.reducedMotion ? 'auto' : 'smooth' })
  if (s.selected === id) return
  const p = id && partById[id]
  // make an internal part visible when it is selected from the docs
  if (p && !p.casing && !p.exterior && state.inspect === 'assembled') setInspect('xray')
  if (p && !s.isPartVisible(id)) { state.groupVis[p.group] = true; state.partVis[id] = true; applyVisibility() }
  s.select(id)
})

// ── lifecycle ──
let frame = 0
let io = null
function onVisibility() { scene.value?.setRunning(!document.hidden && stageVisible) }
let stageVisible = true

onMounted(() => {
  if (!supported) { loading.value = false; return }
  const s = new DeviceScene(stage.value, {
    model: device,
    minFov: compact.value ? device.compactMinFov : 0,
    swing: compact.value && device.orient === 'wall', // turn left and right; the back of a wall mount is not worth showing
    reducedMotion: store.reducedMotion,
    lite: state.lite,
    onLoad: () => {
      loading.value = false
      if (!loadError.value) emit('ready')
      if (import.meta.env.DEV) window.__deviceScene = s // dev-only handle for tools/inspect3d.mjs
      applyVisibility()
      s.setCasingOpacity(state.opacity)
      // arriving with a part already selected (e.g. "3D" from the BOM): make it visible
      const p = !compact.value && store.selectedPart && partById[store.selectedPart]
      if (p && !p.casing && !p.exterior && state.inspect === 'assembled') setInspect('xray')
      if (p) s.select(p.id)
    },
    onError: () => { loadError.value = true },
    onSelect: id => { if (!compact.value) store.selectedPart = id },
    onHover: (id, x, y) => {
      if (compact.value || !id) { tip.value = null; return }
      tip.value = { id, x, y }
    },
    onFrame: () => {
      if (compact.value || !state.labels) { if (hotspots.value.length) hotspots.value = []; return }
      if (frame++ % 2 === 0) hotspots.value = s.hotspotPositions()
    },
  })
  scene.value = s
  if (compact.value) {
    s.controls.enableZoom = false
    s.controls.enablePan = false
    s.camera.position.set(...device.compactCamera[0])
    s.controls.target.set(...device.compactCamera[1])
  } else {
    // initial camera is placed directly (no tween)
    s.camera.position.set(...views.find(v => v.id === state.view).pos)
    s.controls.target.set(...views.find(v => v.id === state.view).target)
  }
  s.setAutoRotate(state.autoRotate)
  if (props.preset === 'pcb') setInspect('pcb')
  if (store.selectedPart && !compact.value) s.select(store.selectedPart)
  io = new IntersectionObserver(([e]) => { stageVisible = e.isIntersecting; onVisibility() })
  io.observe(stage.value)
  document.addEventListener('visibilitychange', onVisibility)
  document.addEventListener('fullscreenchange', onFsChange)
})

onBeforeUnmount(() => {
  io?.disconnect()
  document.removeEventListener('visibilitychange', onVisibility)
  document.removeEventListener('fullscreenchange', onFsChange)
  scene.value?.dispose()
})

const tipPart = computed(() => tip.value && partById[tip.value.id])
const tipDoc = computed(() => device.docOf(tipPart.value))
const groupParts = id => parts.filter(p => p.group === id)

function onKey(e) {
  if (e.key === 'Escape') { store.selectedPart = null; tip.value = null }
}
</script>

<template>
  <section ref="root" class="viewer" :class="{ compact }" :aria-label="compact ? '3D preview of the device' : 'Interactive 3D device explorer'" @keydown="onKey">
    <div class="viewer-stage" ref="stage">
      <div v-if="loading && supported" class="viewer-loading" role="status"><span class="viewer-loading-mark" aria-hidden="true" />Loading 3D model</div>
      <div v-if="loadError" class="viewer-error" role="status">Part of the casing model could not be loaded, so the casing may be missing. The photos and the <a :href="href('components')">component list</a> still show every part.</div>

      <div v-if="!supported" class="viewer-fallback">
        <p class="eyebrow">3D view unavailable</p>
        <p>This browser cannot render WebGL. The device is shown with photos below; every part is described in <a :href="href('components')">Components &amp; BOM</a>.</p>
        <img src="img/interior.webp" alt="Inside the device with labelled modules" style="border-radius:8px;max-height:360px;object-fit:contain" />
      </div>

      <button
        v-if="supported && compact"
        class="viewer-compact-explode"
        type="button"
        :disabled="loading || loadError"
        :aria-pressed="state.inspect === 'exploded'"
        :aria-label="state.inspect === 'exploded' ? 'Reassemble the 3D device' : 'Disassemble the 3D device to see its parts'"
        @click="toggleCompactExplode"
      >{{ state.inspect === 'exploded' ? 'Reassemble' : 'Disassemble' }}</button>

      <template v-if="supported && !compact">
        <div class="viewer-toolbar" role="toolbar" aria-label="Viewer controls">
          <button class="icon-btn" :aria-pressed="state.autoRotate" aria-label="Auto-rotate" title="Auto-rotate" @click="state.autoRotate = !state.autoRotate"><Icon name="rotate" /></button>
          <button class="icon-btn" :aria-pressed="state.labels" aria-label="Show labels" title="Labels" @click="state.labels = !state.labels"><Icon name="label" /></button>
          <button class="icon-btn" aria-label="Reset view" title="Reset" @click="reset"><Icon name="reset" /></button>
          <button class="icon-btn" :aria-pressed="fullscreen" aria-label="Fullscreen" title="Fullscreen" @click="toggleFullscreen"><Icon name="fullscreen" /></button>
          <button class="icon-btn" :aria-pressed="state.lite" aria-label="Lightweight rendering" title="Lightweight mode (no shadows, lower resolution)" @click="state.lite = !state.lite"><Icon name="lite" /></button>
        </div>
        <div class="viewer-badge">{{ state.inspect === 'exploded' ? 'Exploded view' : state.inspect === 'xray' ? 'X-ray view' : state.inspect === 'pcb' ? 'PCB view' : state.inspect === 'nocase' ? 'Casing hidden' : 'Assembled' }} · visual mode only</div>
        <div class="viewer-views">
          <div class="seg" role="group" aria-label="Camera views">
            <template v-if="preset === 'pcb'">
              <button :aria-pressed="state.side === 'top'" @click="setSide('top')">Top side</button>
              <button :aria-pressed="state.side === 'bottom'" @click="setSide('bottom')">Bottom side</button>
              <button @click="setView('iso')">Isometric</button>
            </template>
            <template v-else>
              <button v-for="v in views" :key="v.id" :aria-pressed="state.view === v.id" @click="setView(v.id)">{{ v.label }}</button>
            </template>
          </div>
        </div>
        <div class="hotspots" aria-hidden="false">
          <button
            v-for="h in hotspots" :key="h.id" class="hotspot" :class="{ active: store.selectedPart === h.id }"
            :style="{ left: h.x + 'px', top: h.y + 'px' }" :aria-label="partById[h.id].name" @click="selectPart(h.id)"
          >
            <i>{{ hotspotNumber[h.id] }}</i><span>{{ partById[h.id].name }}</span>
          </button>
        </div>
        <div v-if="tip && tipPart" class="tooltip" :style="{ left: Math.min(tip.x + 16, (stage?.clientWidth || 600) - 260) + 'px', top: Math.min(tip.y + 16, (stage?.clientHeight || 400) - 150) + 'px' }">
          <b>{{ tipPart.name }}</b>
          <span class="tag plain" :class="tipPart.accuracy">{{ accuracyLabels[tipPart.accuracy] }}</span>
          <dl v-if="tipDoc">
            <template v-if="tipDoc.category"><dt>Type</dt><dd>{{ categories[tipDoc.category] }}</dd></template>
            <template v-if="tipDoc.model"><dt>Model</dt><dd>{{ tipDoc.model }}</dd></template>
            <template v-if="tipDoc.voltage"><dt>Power</dt><dd>{{ tipDoc.voltage }}</dd></template>
            <template v-if="tipDoc.iface"><dt>Link</dt><dd>{{ tipDoc.iface }}</dd></template>
          </dl>
          <div v-else style="color:var(--text-3);margin-top:6px">Illustrative routing between netlist endpoints.</div>
        </div>
      </template>
    </div>

    <aside v-if="supported && !compact" ref="side" class="viewer-side" aria-label="Explorer panel">
      <div class="side-section info-card" aria-live="polite">
        <span class="meta-label">Selected component</span>
        <template v-if="selected">
          <span class="tag plain" :class="selected.accuracy">{{ accuracyLabels[selected.accuracy] }}</span>
          <h3>{{ selected.name }}</h3>
          <p v-if="selectedDoc">{{ selectedDoc.role }}</p>
          <dl v-if="selectedDoc" class="facts">
            <template v-if="selectedDoc.model"><dt>Model</dt><dd>{{ selectedDoc.model }}</dd></template>
            <template v-if="selectedDoc.ref"><dt>Ref.</dt><dd class="mono">{{ selectedDoc.ref }}</dd></template>
            <template v-if="selectedDoc.voltage"><dt>Power</dt><dd>{{ selectedDoc.voltage }}</dd></template>
            <template v-if="selectedDoc.iface"><dt>Interface</dt><dd>{{ selectedDoc.iface }}</dd></template>
            <template v-if="selectedDoc.connects"><dt>Connects</dt><dd>{{ selectedDoc.connects }}</dd></template>
          </dl>
          <div class="info-actions">
            <button class="btn sm" @click="focusSelected"><Icon name="focus" />Focus</button>
            <button class="btn sm" :aria-pressed="state.isolated === selected.id" @click="isolate"><Icon name="isolate" />{{ state.isolated === selected.id ? 'Show all' : 'Isolate' }}</button>
            <a v-if="selectedLink" class="btn sm" :href="href(...selectedLink)"><Icon name="doc" />Docs</a>
            <a v-if="selectedDoc?.datasheet" class="btn sm" :href="selectedDoc.datasheet" target="_blank" rel="noopener"><Icon name="external" />Datasheet</a>
          </div>
        </template>
        <p v-else class="info-empty">Click a part in the model, a numbered label, or a name below.</p>
      </div>

      <div class="side-section">
        <span class="meta-label">Inspection mode</span>
        <div class="seg" role="group" aria-label="Inspection mode">
          <button v-for="m in inspectModes" :key="m.id" :aria-pressed="state.inspect === m.id" @click="setInspect(m.id)">{{ m.label }}</button>
        </div>
        <div class="side-row"><label for="op">Casing opacity</label><output>{{ Math.round(state.opacity * 100) }}%</output></div>
        <input id="op" v-model.number="state.opacity" class="range" type="range" min="0" max="1" step="0.01" @input="onOpacity" />
        <div class="side-row"><label for="ex">Explosion</label><output>{{ Math.round(state.explode * 100) }}%</output></div>
        <input id="ex" v-model.number="state.explode" class="range" type="range" min="0" max="1" step="0.01" @input="onExplode" />
        <div class="side-row" v-if="state.isolated"><span>Isolated: {{ partById[state.isolated].name }}</span><button class="btn sm" @click="restore">Restore</button></div>
      </div>

      <div class="side-section">
        <span class="meta-label">Layers</span>
        <ul class="layer-list">
          <template v-for="g in groups" :key="g.id">
            <li>
              <label><input type="checkbox" :checked="state.groupVis[g.id]" @change="toggleGroup(g.id)" />{{ g.label }}</label>
              <button class="more" :aria-expanded="!!state.openGroups[g.id]" @click="state.openGroups[g.id] = !state.openGroups[g.id]">{{ state.openGroups[g.id] ? '−' : '+' }}</button>
            </li>
            <template v-if="state.openGroups[g.id]">
              <li v-for="p in groupParts(g.id)" :key="p.id" class="sub">
                <label><input type="checkbox" :checked="state.partVis[p.id]" :disabled="!state.groupVis[g.id]" @change="togglePart(p.id)" />{{ p.name }}</label>
              </li>
            </template>
          </template>
        </ul>
      </div>

      <div class="side-section">
        <span class="meta-label">Components</span>
        <ul class="part-index">
          <li v-for="p in hotspotParts" :key="p.id">
            <button :class="{ active: store.selectedPart === p.id }" @click="selectPart(p.id)"><i>{{ hotspotNumber[p.id] }}</i>{{ p.name }}</button>
          </li>
        </ul>
      </div>

      <div class="side-section" style="border-bottom:0">
        <span class="meta-label">Model accuracy</span>
        <div class="chips" style="gap:6px">
          <span v-for="[k, label] in device.accuracyTags" :key="k" class="tag" :class="k">{{ label }}</span>
        </div>
        <p class="info-empty" style="margin:8px 0 0">{{ device.accuracyNote }}</p>
      </div>
    </aside>
  </section>
</template>
