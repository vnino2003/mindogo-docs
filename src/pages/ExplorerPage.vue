<script setup>
import { defineAsyncComponent } from 'vue'
import { meta } from '../data/device.js'
import { href } from '../router.js'
import SectionTitle from '../components/SectionTitle.vue'
const DeviceViewer = defineAsyncComponent(() => import('../viewer/DeviceViewer.vue'))
</script>

<template>
  <DeviceViewer mode="full" preset="device" />
  <div class="viewer-caption"><span>Unit {{ meta.unit }} · units in millimetres</span><span>Drag to rotate · scroll to zoom · Esc clears the selection</span></div>
  <div class="page" style="max-width:var(--prose-w);margin-top:var(--s-6)">
    <SectionTitle id="accuracy">How accurate is the model?</SectionTitle>
    <p>Each part of the model comes from one of three sources. Use the 3D view to understand the layout; use the <a :href="href('specs')">specifications</a> and <a :href="href('components')">component list</a> for exact values.</p>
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
      <dt>No casing</dt><dd>Hides the shell and lid.</dd>
      <dt>PCB only</dt><dd>Leaves the carrier board with its headers and passives.</dd>
      <dt>Exploded</dt><dd>Separates the assemblies along their mounting direction; the slider sets the distance.</dd>
    </dl>
    <p style="margin-top:var(--s-4)">These are visual modes only. The real device has no such behaviour.</p>
  </div>
</template>
