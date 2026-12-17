<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { components, categories } from '../data/device.js'
import { parts } from '../data/parts3d.js'
import { store } from '../store.js'
import { href, route } from '../router.js'
import SectionTitle from '../components/SectionTitle.vue'
import Icon from '../components/Icon.vue'

const q = ref('')
const cat = ref('all')
const open = ref({})
const firstPart = Object.fromEntries(components.map(c => [c.id, parts.find(p => p.doc === c.id)?.id]))
const rows = computed(() => components.filter(c => {
  if (cat.value !== 'all' && c.category !== cat.value) return false
  const t = q.value.trim().toLowerCase()
  return !t || [c.name, c.model, c.ref, c.role, c.voltage, c.iface].join(' ').toLowerCase().includes(t)
}))
const total = computed(() => rows.value.reduce((n, c) => n + c.qty, 0))
function view3d(c) { store.selectedPart = firstPart[c.id] }
function openAnchor() {
  if (route.page === 'components' && route.anchor && components.some(c => c.id === route.anchor)) {
    open.value[route.anchor] = true
  }
}
onMounted(openAnchor)
watch(() => route.anchor, openAnchor)
</script>

<template>
  <p>Every part listed here is fitted in the device (unit DEVICE-03). Parts left over from the earlier passenger-counting design are not included. Select a row for details, or open the part in the 3D explorer.</p>

  <SectionTitle id="bom">Bill of materials</SectionTitle>
  <div class="bom-tools">
    <input v-model="q" class="input" type="search" placeholder="Filter parts…" aria-label="Filter parts" />
    <div class="chips" role="group" aria-label="Category">
      <button class="chip" :aria-pressed="cat === 'all'" @click="cat = 'all'">All</button>
      <button v-for="(label, id) in categories" :key="id" class="chip" :aria-pressed="cat === id" @click="cat = id">{{ label }}</button>
    </div>
  </div>
  <div class="table-wrap">
    <table>
      <thead><tr><th>Part</th><th class="hide-sm">Category</th><th>Qty</th><th class="hide-sm">Reference</th><th><span class="sr-only">3D</span></th></tr></thead>
      <tbody>
        <template v-for="c in rows" :key="c.id">
          <tr :id="c.id">
            <td><button class="bom-row-btn" :aria-expanded="!!open[c.id]" @click="open[c.id] = !open[c.id]">{{ c.name }}</button></td>
            <td class="hide-sm"><span class="cat">{{ categories[c.category] }}</span></td>
            <td class="mono">{{ c.qty }}</td>
            <td class="mono hide-sm">{{ c.ref }}</td>
            <td><a v-if="firstPart[c.id]" class="btn sm" :href="href('explorer')" @click="view3d(c)"><Icon name="cube" />3D</a></td>
          </tr>
          <tr v-if="open[c.id]" class="bom-detail">
            <td colspan="5">
              <p style="color:var(--text);margin-bottom:12px">{{ c.role }}</p>
              <div class="grid-2">
                <dl class="facts">
                  <dt>Model</dt><dd>{{ c.model }}</dd>
                  <dt>Power</dt><dd>{{ c.voltage }}</dd>
                  <dt>Interface</dt><dd>{{ c.iface }}</dd>
                  <dt>Connects</dt><dd>{{ c.connects }}</dd>
                  <dt>Source</dt><dd>{{ c.source }}</dd>
                </dl>
                <div>
                  <span class="meta-label">Key specifications</span>
                  <ul style="margin-top:6px"><li v-for="s in c.specs" :key="s">{{ s }}</li></ul>
                  <p v-if="c.verify" class="callout warn" style="margin:12px 0 0"><span><strong>To verify:</strong> {{ c.verify }}</span></p>
                  <p v-if="c.datasheet" style="margin:12px 0 0"><a :href="c.datasheet" target="_blank" rel="noopener">Manufacturer datasheet ↗</a></p>
                  <p v-else-if="c.datasheetNote" style="margin:12px 0 0;color:var(--text-3)">Reference: {{ c.datasheetNote }}</p>
                </div>
              </div>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
  <p class="meta-label">{{ rows.length }} line items · {{ total }} pieces</p>
</template>
