<script setup>
import { installation } from '../data/device.js'
import { href } from '../router.js'
import SectionTitle from '../components/SectionTitle.vue'
</script>

<template>
  <SectionTitle id="steps">Setup steps</SectionTitle>
  <ol class="steps">
    <li v-for="s in installation" :key="s.title"><h4>{{ s.title }}</h4><p>{{ s.text }}</p></li>
  </ol>
  <div class="callout"><span><strong>Before the first install</strong>, the unit must be flashed with firmware built from its own <code>secrets.h</code> (device code, APN, server address, key). See <a :href="href('firmware', 'settings')">Per-unit settings</a>. The unit must also be registered in MindoGo by an admin.</span></div>
  <SectionTitle id="check">Quick check</SectionTitle>
  <ul class="list">
    <li>Red on, blue steady, green steady → working normally.</li>
    <li>Three quick blue flashes every ≈ 10 s → positions are being delivered.</li>
    <li>Anything else → see <a :href="href('troubleshooting')">Troubleshooting</a>.</li>
  </ul>
</template>
