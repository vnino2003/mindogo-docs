<script setup>
import { systemDiagram, hardwareDiagram } from '../data/diagrams.js'
import { pins, nets } from '../data/device.js'
import { href } from '../router.js'
import SectionTitle from '../components/SectionTitle.vue'
import InteractiveDiagram from '../components/InteractiveDiagram.vue'
import DataTable from '../components/DataTable.vue'
</script>

<template>
  <p>The prototype is a chain of three modules — GPS receiver, controller and LTE modem — on a custom carrier board, powered from a vehicle 5 V USB source. The diagrams are interactive: hover a block to trace its connections, select it for details.</p>

  <SectionTitle id="system">System architecture</SectionTitle>
  <p>From satellite signal to the server. The device's only network traffic is the outgoing HTTPS request and its reply.</p>
  <InteractiveDiagram title="Device → network → server" v-bind="systemDiagram" />

  <SectionTitle id="interconnect">Hardware interconnect</SectionTitle>
  <p>Every line below is a trace or wire on the carrier PCB (from its netlist). The ESP32's GPIO17 is wired to the GPS RX pin but the firmware never transmits to the GPS.</p>
  <InteractiveDiagram title="Carrier PCB interconnect" v-bind="hardwareDiagram" />

  <SectionTitle id="pins">ESP32 pin assignment</SectionTitle>
  <DataTable :head="['ESP32 pin', 'Connected to', 'Purpose']" :rows="pins" :mono="0" />

  <SectionTitle id="nets">Main nets</SectionTitle>
  <DataTable :head="['Net', 'Pads', 'Function']" :rows="nets" :mono="0" />
  <p>Board layout and connectors are on the <a :href="href('pcb')">Carrier PCB</a> page; the power path is on <a :href="href('power')">Power</a>.</p>
</template>
