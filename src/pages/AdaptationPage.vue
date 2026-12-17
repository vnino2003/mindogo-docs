<script setup>
import { adaptation } from '../data/device.js'
import { href } from '../router.js'
import SectionTitle from '../components/SectionTitle.vue'
import DataTable from '../components/DataTable.vue'
</script>

<template>
  <p>The tracking device keeps all its hardware. These are the firmware and setup changes needed so it reports to MindoGo.</p>

  <SectionTitle id="changes">Changes</SectionTitle>
  <DataTable :head="['Area', 'Change']" :rows="adaptation" />

  <SectionTitle id="role">What the device does in MindoGo</SectionTitle>
  <ul class="list">
    <li>It is planned as required for buses and modern jeepneys. Traditional jeepneys and vans can use the device or driver phone GPS.</li>
    <li>It sends the vehicle's location, speed, GPS quality and signal strength about every 10 seconds.</li>
    <li>It works on its own: the driver does not need to do anything. See <a :href="href('system', 'tracking')">How live tracking works</a>.</li>
  </ul>
</template>
