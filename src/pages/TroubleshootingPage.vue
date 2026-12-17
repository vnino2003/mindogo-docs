<script setup>
import { troubleshooting } from '../data/device.js'
import SectionTitle from '../components/SectionTitle.vue'
</script>

<template>
  <SectionTitle id="symptoms">Symptoms</SectionTitle>
  <details v-for="t in troubleshooting" :key="t.symptom" class="disclosure">
    <summary>{{ t.symptom }}</summary>
    <div class="body"><p><span class="meta-label">Likely cause</span><br />{{ t.cause }}</p><p style="margin:0"><span class="meta-label">What to do</span><br />{{ t.action }}</p></div>
  </details>
  <SectionTitle id="maintenance">Routine maintenance</SectionTitle>
  <ul class="list">
    <li>Keep the SIM loaded; the balance can be checked remotely with the USSD command.</li>
    <li>Check the LTE antenna is tight on its SMA jack and the USB cable is secure.</li>
    <li>LiPo cells age: if the unit no longer rides through short power cuts, replace the battery.</li>
    <li>Debug log: connect the ESP32 USB port to a computer at 115200 baud.</li>
  </ul>
</template>
