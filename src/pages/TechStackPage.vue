<script setup>
import { layers, decisions, openChoices, weakSignal, later, docsStack } from '../data/techstack.js'
import { href } from '../router.js'
import SectionTitle from '../components/SectionTitle.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { ref } from 'vue'

const chain = layers.filter(l => !l.side)
const side = layers.filter(l => l.side)
// which layers are open; all closed at first so the chain reads at a glance
const open = ref(new Set())
const toggle = id => { const s = new Set(open.value); s.has(id) ? s.delete(id) : s.add(id); open.value = s }
const allOpen = () => open.value.size === layers.length
const toggleAll = () => { open.value = allOpen() ? new Set() : new Set(layers.map(l => l.id)) }
const statusesOf = l => [...new Set(l.items.map(t => t.status))]
</script>

<template>
  <p class="lede">MindoGo is proposed as Flutter apps on a NestJS backend with PostgreSQL. Only the tracking device exists today. The full diagram is on <a :href="href('system', 'diagram')">System context</a>.</p>

  <SectionTitle id="stack">Application stack</SectionTitle>
  <div class="chain-intro">
    <p>From the people using MindoGo at the top down to the vehicles. Open a layer to see each tool and why it was chosen.</p>
    <button class="btn sm" @click="toggleAll">{{ allOpen() ? 'Collapse all' : 'Expand all' }}</button>
  </div>

  <div class="chain">
    <template v-for="(l, i) in [...chain, ...side]" :key="l.id">
      <div v-if="l.side" class="chain-link side"><span>{{ l.note }}</span></div>
      <section class="chain-node" :class="{ open: open.has(l.id) }">
        <button class="chain-head" :aria-expanded="open.has(l.id)" :aria-controls="'layer-' + l.id" @click="toggle(l.id)">
          <span class="cn-num">{{ i + 1 }}</span>
          <span class="cn-title"><b>{{ l.layer }}</b><small>{{ l.items.map(t => t.tool).join(' · ') }}</small></span>
          <span class="cn-badges"><StatusBadge v-for="s in statusesOf(l)" :key="s" :status="s" short /></span>
          <span class="cn-chev" aria-hidden="true" />
        </button>
        <div v-show="open.has(l.id)" :id="'layer-' + l.id" class="chain-body">
          <p class="cn-note">{{ l.note }}</p>
          <div v-for="t in l.items" :key="t.tool" class="cn-item">
            <h4>{{ t.tool }}</h4>
            <span class="for">{{ t.part }}</span>
            <p>{{ t.why }}</p>
          </div>
        </div>
      </section>
      <div v-if="l.link" class="chain-link"><span>{{ l.link }}</span></div>
    </template>
  </div>

  <SectionTitle id="decisions">Decision record</SectionTitle>
  <p>The main choices, what else was considered, and why.</p>
  <div class="decisions">
    <article v-for="d in decisions" :key="d.topic" class="decision">
      <header><h4>{{ d.topic }}</h4><StatusBadge :status="d.status" short /></header>
      <dl>
        <dt>Chosen</dt><dd><b>{{ d.chosen }}</b></dd>
        <dt>Considered</dt><dd>{{ d.considered }}</dd>
        <dt>Why</dt><dd>{{ d.why }}</dd>
      </dl>
    </article>
  </div>

  <SectionTitle id="open">Still undecided</SectionTitle>
  <ul class="open-list">
    <li v-for="o in openChoices" :key="o.title"><h4>{{ o.title }}</h4><StatusBadge :status="o.status" short /><p>{{ o.text }}</p></li>
  </ul>

  <SectionTitle id="weak-signal">Designing for weak signal</SectionTitle>
  <p>Mobile signal in Mindoro can drop between town centres and barangays.</p>
  <div class="ruled-list">
    <div v-for="[t, d] in weakSignal" :key="t"><h4>{{ t }}</h4><p>{{ d }}</p></div>
  </div>

  <SectionTitle id="later">Later features</SectionTitle>
  <div class="table-wrap">
    <table>
      <thead><tr><th scope="col">Feature</th><th scope="col">Description</th><th scope="col" class="hide-sm">Status</th></tr></thead>
      <tbody><tr v-for="[f, d] in later" :key="f"><td>{{ f }}</td><td>{{ d }}</td><td class="hide-sm"><StatusBadge status="future" short /></td></tr></tbody>
    </table>
  </div>

  <SectionTitle id="docs-site">This documentation site</SectionTitle>
  <div class="site-stack">
    <header><p>Built separately from MindoGo. None of these tools are part of the proposed platform.</p><span class="badge b-existing"><i aria-hidden="true" />In use</span></header>
    <dl class="facts"><template v-for="[k, v] in docsStack" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></template></dl>
  </div>
</template>
