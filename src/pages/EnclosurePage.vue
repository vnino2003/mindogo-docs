<script setup>
import { defineAsyncComponent } from 'vue'
import { enclosure } from '../data/device.js'
import { href } from '../router.js'
import SectionTitle from '../components/SectionTitle.vue'
import Facts from '../components/Facts.vue'
const DeviceViewer = defineAsyncComponent(() => import('../viewer/DeviceViewer.vue'))
</script>

<template>
  <p>The case is a parametric OpenSCAD model printed in PETG as two parts: a bottom shell and a lid. The 3D view below loads the team's actual print file for DEVICE-03.</p>

  <p>This page describes V1, the existing prototype. The proposed slide-in case is on <a href="#/compare">V1 vs V2</a>.</p>

  <SectionTitle id="model">Enclosure model</SectionTitle>
  <div style="height:600px"><DeviceViewer mode="full" preset="enclosure" /></div>

  <SectionTitle id="design">Design values</SectionTitle>
  <div class="panel panel-pad"><Facts :rows="enclosure" /></div>

  <SectionTitle id="openings">Openings and what they are for</SectionTitle>
  <div class="ruled-list">
    <div><h4>USB-C — left wall</h4><p>9.3 × 8.3 mm cutout for the 2-pin panel socket; its oval flange sits outside.</p></div>
    <div><h4>Rocker switch — front wall</h4><p>Ø20 mm in the 30 mm extension for the round SPST rocker, which gives the switch body and its crimped wires room clear of the PCB.</p></div>
    <div><h4>Status LEDs — front wall</h4><p>3 × Ø5 mm at 27 mm height, aligned with the PCB's LED connectors.</p></div>
    <div><h4>SMA jack — right wall</h4><p>Ø6.5 mm, 13 mm above the floor so the coax runs under the PCB.</p></div>
    <div><h4>GPS antenna hole — drilled by hand</h4><p>Not in the CAD file. The team drilled it after printing for an SMA jack, mounted like the LTE one: right wall, near the front, below the PCB. The external GPS antenna screws onto it, and a u.FL pigtail inside runs to the NEO-6M.</p></div>
  </div>
  <div class="callout warn"><span><strong>No ventilation or sealing.</strong> The case has no vents and no gaskets; it is not rated for dust or water. Open vehicles such as traditional jeepneys need extra weather protection. See <a :href="href('limitations')">Limitations</a>.</span></div>

  <SectionTitle id="files">Print files</SectionTitle>
  <p><code>01.stl</code>, <code>03.stl</code>, <code>04.stl</code> and <code>05.stl</code> each hold a shell and a lid side by side for printing, one per unit (the lid label differs). Print settings: PETG, 0.2 mm layers, 25 % gyroid infill, 3 perimeters, no supports.</p>
</template>
