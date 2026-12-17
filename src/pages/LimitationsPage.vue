<script setup>
import { limitations, components } from '../data/device.js'
import SectionTitle from '../components/SectionTitle.vue'
const toVerify = components.filter(c => c.verify)
</script>

<template>
  <p>This documentation separates what was verified from project files from what is approximate. This page collects every open point.</p>
  <SectionTitle id="known">Known limitations</SectionTitle>
  <div class="table-wrap">
    <table>
      <thead><tr><th>Area</th><th>Limitation</th></tr></thead>
      <tbody><tr v-for="(l, i) in limitations" :key="i"><td class="mono">{{ l.area }}</td><td>{{ l.text }}</td></tr></tbody>
    </table>
  </div>
  <SectionTitle id="verify">To verify on a built unit</SectionTitle>
  <div class="table-wrap">
    <table>
      <thead><tr><th>Component</th><th>Check</th></tr></thead>
      <tbody><tr v-for="c in toVerify" :key="c.id"><td>{{ c.name }}</td><td>{{ c.verify }}</td></tr></tbody>
    </table>
  </div>
  <SectionTitle id="sources">Sources</SectionTitle>
  <p>Original project files this documentation is based on.</p>
  <ul class="list">
    <li>Firmware: <code>bus_passenger_counter/bus_passenger_counter.ino</code>, test sketch <code>gsm_https_test/gsm_https_test.ino</code></li>
    <li>PCB: EasyEDA Pro fabrication export (Gerbers, drill files, netlist) — rendered into <code>public/models/pcb-top.png</code> and <code>pcb-bottom.png</code></li>
    <li>Enclosure: <code>hardware/casing/natsgo_casing.scad</code>, print file <code>03.stl</code> — split into <code>public/models/shell.stl</code> and <code>lid.stl</code></li>
    <li>Server: telemetry routes, controller, service and jobs</li>
    <li>Device photos and team confirmation (C1 = 1000 µF, C2 = 100 nF, LED resistors = 1 kΩ)</li>
    <li>MindoGo scope: <code>PROJECT_PROMPT.md</code> and <code>TECHNICAL_DOCUMENTATION_AGENT_PROMPT.md</code> in the repository root</li>
  </ul>
</template>
