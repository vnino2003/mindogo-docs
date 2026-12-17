<script setup>
import { workflow, gpsStates, ledStates } from '../data/device.js'
import { href } from '../router.js'
import SectionTitle from '../components/SectionTitle.vue'
import DataTable from '../components/DataTable.vue'
const cls = p => p.startsWith('Fast') ? 'blink-fast' : p.startsWith('Slow') ? 'blink-slow' : p.startsWith('Rapid') ? 'flicker' : p.startsWith('Three') ? 'triple' : p === 'Off' ? 'off' : ''
</script>

<template>
  <p>To see this happen live, open the <a :href="href('simulator')">device simulator</a>. Once switched on, the prototype runs on its own. No one has to log in or press anything. It has no driver input, so it reports location only and never driver availability.</p>

  <SectionTitle id="sequence">From power-on to a delivered position</SectionTitle>
  <ol class="steps">
    <li v-for="s in workflow" :key="s.title"><h4>{{ s.title }}</h4><p>{{ s.text }}</p></li>
  </ol>

  <SectionTitle id="gps-states">GPS status reported to the server</SectionTitle>
  <DataTable :head="['Status', 'When', 'What is sent']" :rows="gpsStates" :mono="0" />

  <SectionTitle id="lights">Status lights</SectionTitle>
  <p>The patterns below are animated the way the device shows them.</p>
  <div class="table-wrap">
    <table>
      <thead><tr><th>Light</th><th>Pattern</th><th>Meaning</th></tr></thead>
      <tbody>
        <tr v-for="(l, i) in ledStates" :key="i">
          <td><span class="led" :class="cls(l.pattern)" :style="{ '--c': l.color }" aria-hidden="true" />{{ l.led }}</td>
          <td>{{ l.pattern }}</td>
          <td>{{ l.meaning }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
