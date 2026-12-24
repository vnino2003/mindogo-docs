<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { meta } from '../data/device.js'
import { revision } from '../data/v2.js'
import { store } from '../store.js'
import { go, href, route } from '../router.js'
import SectionTitle from '../components/SectionTitle.vue'
const DeviceViewer = defineAsyncComponent(() => import('../viewer/DeviceViewer.vue'))

// #/explorer shows V1, #/explorer/v2 shows the proposed V2
const model = computed(() => (route.anchor === 'v2' ? 'v2' : 'v1'))
function show(id) {
  if (id === model.value) return
  store.selectedPart = null // part ids differ between the two devices
  go('explorer', id === 'v2' ? 'v2' : '')
}
</script>

<template>
  <div class="model-switch">
    <div class="seg" role="group" aria-label="Device shown">
      <button :aria-pressed="model === 'v1'" @click="show('v1')">V1 · existing prototype</button>
      <button :aria-pressed="model === 'v2'" @click="show('v2')">V2 · proposed</button>
    </div>
    <a :href="href('compare')">Compare V1 and V2</a>
  </div>
  <DeviceViewer :key="model" :model="model" mode="full" preset="device" />
  <div class="viewer-caption"><span>{{ model === 'v2' ? revision : 'Unit ' + meta.unit }} {{ model === 'v2' ? 'Units in millimetres.' : '· units in millimetres' }}</span><span>Drag to rotate · scroll to zoom · Esc clears the selection</span></div>
  <div class="page" style="max-width:var(--prose-w);margin-top:var(--s-6)">
    <SectionTitle id="accuracy">How accurate is the model?</SectionTitle>
    <p>Each part of the model comes from one of three sources. Use the 3D view to understand the layout; use the <a :href="href('specs')">specifications</a> and <a :href="href('components')">component list</a> for exact values.</p>
    <p>V2 has not been built. Its case and boards come from the V2 design files, and its module and antenna sizes are estimates. The table below describes V1.</p>
    <div class="table-wrap">
      <table>
        <thead><tr><th scope="col">Source</th><th scope="col">What it covers</th></tr></thead>
        <tbody>
          <tr><td><span class="tag cad">Casing CAD</span></td><td>The shell and lid are the team's actual print file (<code>03.stl</code>, {{ meta.unit }}). Battery, USB-C, switch, LED and SMA positions come from the casing SCAD model.</td></tr>
          <tr><td><span class="tag fab">PCB fab files</span></td><td>Board outline, holes, copper, silkscreen and every header, resistor and capacitor position come from the EasyEDA fabrication export.</td></tr>
          <tr><td><span class="tag approx">From photos</span></td><td>Module bodies, the switch, the USB-C socket and the external GPS antenna are modelled from photos of the built units with typical sizes; small parts are representative. Header height and wire routes are approximate. See <a :href="href('limitations')">Limitations</a>.</td></tr>
        </tbody>
      </table>
    </div>

    <SectionTitle id="controls">Controls</SectionTitle>
    <div class="table-wrap">
      <table>
        <thead><tr><th scope="col">Action</th><th scope="col">Mouse / trackpad</th><th scope="col">Touch</th></tr></thead>
        <tbody>
          <tr><td>Rotate</td><td>Drag</td><td>One-finger drag</td></tr>
          <tr><td>Zoom</td><td>Scroll</td><td>Pinch</td></tr>
          <tr><td>Pan</td><td>Right-drag or Shift + drag</td><td>Two-finger drag</td></tr>
          <tr><td>Select a part</td><td>Click it, or a numbered label</td><td>Tap</td></tr>
          <tr><td>Clear selection</td><td>Click empty space or press Esc</td><td>Tap empty space</td></tr>
        </tbody>
      </table>
    </div>

    <SectionTitle id="modes">Inspection modes</SectionTitle>
    <dl class="facts">
      <dt>Assembled</dt><dd>The closed unit.</dd>
      <dt>X-ray</dt><dd>Makes the casing see-through; the opacity slider sets any level.</dd>
      <dt>No casing</dt><dd>Hides the case, and the cradle on V2.</dd>
      <dt>PCB only</dt><dd>Leaves the carrier board with its headers and passives.</dd>
      <dt>Exploded</dt><dd>Separates the assemblies along their mounting direction; the slider sets the distance.</dd>
    </dl>
    <p style="margin-top:var(--s-4)">These are visual modes only. The real device has no such behaviour.</p>
  </div>
</template>
