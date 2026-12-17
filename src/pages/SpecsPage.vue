<script setup>
import { specs } from '../data/device.js'
import { href } from '../router.js'
import SectionTitle from '../components/SectionTitle.vue'
import StatusBadge from '../components/StatusBadge.vue'
const slug = s => s.toLowerCase().replace(/[^a-z]+/g, '-')
// values that were not measured or are only estimates get a "Needs verification" mark
const unverified = v => /not measured|not characteri[sz]ed|not tested|not rated|estimate|not verified|not recorded/i.test(v)
const find = (group, key) => specs.find(g => g.group === group)?.rows.find(r => r[0] === key)?.[1] || '—'
const key = [
  ['Enclosure', find('Physical', 'Dimensions'), 'mm, PETG'],
  ['Input', '5 V', 'USB-C, power only'],
  ['Battery', '2000 mAh', '3.7 V LiPo backup'],
  ['Report interval', '≈ 10 s', 'HTTPS POST, JSON'],
]
const flagged = specs.flatMap(g => g.rows).filter(([, v]) => unverified(v)).length
</script>

<template>
  <p class="lede">The prototype on one sheet. Values come from the firmware, the PCB and casing files and the module datasheets. {{ flagged }} values are estimates or were never measured; they carry a <StatusBadge status="verify" short /> mark and are collected on <a :href="href('limitations')">Limitations</a>.</p>

  <div class="kv-strip" style="margin:var(--s-8) 0">
    <div v-for="[l, v, s] in key" :key="l"><div class="v">{{ v }}</div><div class="l">{{ l }} · {{ s }}</div></div>
  </div>

  <div class="datasheet">
    <section v-for="g in specs" :key="g.group" class="ds-group">
      <SectionTitle :id="slug(g.group)">{{ g.group }}</SectionTitle>
      <dl class="facts">
        <template v-for="[k, v] in g.rows" :key="k">
          <dt>{{ k }}</dt>
          <dd>{{ v }}<StatusBadge v-if="unverified(v)" status="verify" short /></dd>
        </template>
      </dl>
    </section>
  </div>
</template>
