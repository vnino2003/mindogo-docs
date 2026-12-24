<script setup>
import { power } from '../data/device.js'
import { powerDiagram } from '../data/diagrams.js'
import SectionTitle from '../components/SectionTitle.vue'
import InteractiveDiagram from '../components/InteractiveDiagram.vue'
import DataTable from '../components/DataTable.vue'
</script>

<template>
  <p>The device runs from a <strong>5 V USB socket</strong> in the vehicle, with a <strong>3.7 V 2000 mAh LiPo battery</strong> as backup.</p>

  <p>This page describes V1, the existing prototype. The proposed V2 has no battery: see <a href="#/compare/power">V1 vs V2</a>.</p>

  <SectionTitle id="how">How the power supply works</SectionTitle>
  <ol class="steps">
    <li><h4>5 V comes in through USB-C</h4><p>A USB cable runs from the vehicle's 5 V USB socket to the USB-C port on the left wall of the case.</p></li>
    <li><h4>The CD42 module manages power</h4><p>It passes the 5 V on to the device and charges the LiPo battery at the same time.</p></li>
    <li><h4>The switch turns everything on</h4><p>The rocker switch sits between the CD42 output and the 5 V rail. Switching it off cuts power to all the electronics.</p></li>
    <li><h4>The 5 V rail feeds the modules</h4><p>The ESP32 and the A7670C modem run on 5 V. A buck converter steps 5 V down to 3.3 V for the GPS module.</p></li>
    <li><h4>Battery backup</h4><p>If vehicle power is lost, the CD42 boosts the battery to 5 V and the device keeps running without restarting (about 4–5 hours, estimated).</p></li>
  </ol>
  <div class="callout"><span>For jeepneys and vans without a 5 V USB socket, a fused 12 V → 5 V converter will be used. The PCB itself has no fuse or surge protection.</span></div>

  <SectionTitle id="distribution">Power distribution</SectionTitle>
  <InteractiveDiagram title="Power path (from the PCB netlist)" v-bind="powerDiagram" />

  <SectionTitle id="modes">Operating modes</SectionTitle>
  <div class="ruled-list" style="grid-template-columns:repeat(3,minmax(0,1fr))">
    <div v-for="m in power.modes" :key="m.title" style="border-right:1px solid var(--line);padding:20px">
      <h4>{{ m.title }}</h4><p>{{ m.text }}</p>
    </div>
  </div>

  <SectionTitle id="rails">Voltage rails</SectionTitle>
  <DataTable :head="['Rail', 'Source', 'Powers']" :rows="power.rails" :mono="0" />

  <SectionTitle id="capacitors">Why two capacitors at the modem?</SectionTitle>
  <p>When the A7670C transmits, it draws short bursts of current (up to about 2 A on 2G). The <strong>1000 µF electrolytic (C1)</strong> stores charge and supplies these bursts so the 5 V rail does not dip and reset the ESP32. The <strong>100 nF ceramic (C2)</strong> filters fast noise that a large electrolytic is too slow to catch.</p>
  <div class="callout power"><span><strong>Worked example.</strong> A 1 A burst lasting one GSM slot (0.577 ms) drops the rail by ΔV = I·t / C = 1 × 0.000577 / 0.001 ≈ <strong>0.58 V</strong> before the CD42 recovers. Without C1 the dip would be far larger.</span></div>

  <SectionTitle id="budget">Estimated power use</SectionTitle>
  <DataTable :head="['Part', 'Typical', 'Peak']" :rows="power.budget" />
  <div class="callout warn"><span><strong>Estimates, not measurements.</strong> Figures come from module datasheets. Battery runtime ≈ 7.4 Wh ÷ 1.5 W ≈ 4–5 h. Measure with a USB power meter before quoting a runtime.</span></div>
</template>
