<script setup>
import { defineAsyncComponent } from 'vue'
import { pcbFacts, connectors, nets } from '../data/device.js'
import SectionTitle from '../components/SectionTitle.vue'
import DataTable from '../components/DataTable.vue'
import Facts from '../components/Facts.vue'
const DeviceViewer = defineAsyncComponent(() => import('../viewer/DeviceViewer.vue'))
</script>

<template>
  <p>The carrier board is a 2-layer, 100 × 65 mm through-hole PCB designed in EasyEDA Pro. Its copper, solder mask, silkscreen and drill files were rendered directly into the textures used here, so what you see is the board as ordered.</p>

  <SectionTitle id="interactive">Interactive board</SectionTitle>
  <p>Switch between the top and bottom side, select a part to see its role, or use the layers panel to bring the modules back onto their headers.</p>
  <div style="height:640px"><DeviceViewer mode="full" preset="pcb" /></div>

  <SectionTitle id="layers">Top and bottom layers</SectionTitle>
  <div class="grid-2">
    <figure class="figure"><img src="/models/pcb-top.png" alt="PCB top side: copper, pads and silkscreen" loading="lazy" /><figcaption>Top side — silkscreen, pads and top copper.</figcaption></figure>
    <figure class="figure"><img src="/models/pcb-bottom.png" alt="PCB bottom side copper" loading="lazy" style="transform:scaleX(-1)" /><figcaption>Bottom side, viewed from below.</figcaption></figure>
  </div>
  <p>The silkscreen still shows the footprints <code>J_TOF_EXT</code>, <code>R1</code> and <code>R2</code> from the removed passenger-counting sensor; they are left unpopulated.</p>

  <SectionTitle id="facts">Board facts</SectionTitle>
  <div class="panel panel-pad"><Facts :rows="pcbFacts" /></div>

  <SectionTitle id="connectors">Connectors</SectionTitle>
  <DataTable :head="['Label', 'Goes to', 'Pins']" :rows="connectors" :mono="0" />

  <SectionTitle id="nets">Nets</SectionTitle>
  <DataTable :head="['Net', 'Pads', 'Function']" :rows="nets" :mono="0" />
</template>
