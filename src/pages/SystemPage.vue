<script setup>
import { systemParts, trackingByVehicle, trackingFlow, exceptions, roles } from '../data/project.js'
import { platformDiagram, trackingSequence } from '../data/diagrams.js'
import SectionTitle from '../components/SectionTitle.vue'
import InteractiveDiagram from '../components/InteractiveDiagram.vue'
import SequenceDiagram from '../components/SequenceDiagram.vue'
import DataTable from '../components/DataTable.vue'
</script>

<template>
  <SectionTitle id="diagram">Architecture</SectionTitle>
  <p>Tracking devices and driver phones send locations to the backend. The backend links each location to its vehicle and pushes it to the commuter app. Select a block for details.</p>
  <InteractiveDiagram title="MindoGo platform" v-bind="platformDiagram" />

  <SectionTitle id="vehicles">Tracking by vehicle type</SectionTitle>
  <DataTable :head="['Vehicle', 'Location source', 'Device']" :rows="trackingByVehicle" />

  <SectionTitle id="components">Parts of the system</SectionTitle>
  <DataTable :head="['Part', 'What it does']" :rows="systemParts.map(p => [p.name, p.does])" />

  <SectionTitle id="tracking">How live tracking works</SectionTitle>
  <ol class="steps">
    <li v-for="s in trackingFlow" :key="s.title"><h4>{{ s.title }}</h4><p>{{ s.text }}</p></li>
  </ol>
  <SequenceDiagram title="One location update" v-bind="trackingSequence" />

  <SectionTitle id="exceptions">What if…</SectionTitle>
  <DataTable :head="['Case', 'What happens']" :rows="exceptions.map(e => [e.case, e.handling])" />

  <SectionTitle id="roles">Who can see what</SectionTitle>
  <DataTable :head="['Role', 'Can access']" :rows="roles" />
</template>
