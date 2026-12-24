<script setup>
import { defineAsyncComponent, ref } from 'vue'
import { meta, overview, components } from '../data/device.js'
import { heroStats } from '../data/v2.js'
import { project, howItWorks, trackingByVehicle } from '../data/project.js'
import { statuses, statusOrder } from '../data/status.js'
import { href } from '../router.js'
import { store } from '../store.js'
import SectionTitle from '../components/SectionTitle.vue'
import StatusBadge from '../components/StatusBadge.vue'
import Icon from '../components/Icon.vue'
import DataTable from '../components/DataTable.vue'

const DeviceViewer = defineAsyncComponent(() => import('../viewer/DeviceViewer.vue'))
const viewerReady = ref(false)
const main = ['esp32', 'modem', 'gps', 'cd42', 'battery', 'buck'].map(id => components.find(c => c.id === id))
const partFor = { esp32: 'esp32', modem: 'modem', gps: 'gpsBoard', cd42: 'cd42', battery: 'battery', buck: 'buck' }
function open3d(id) { store.selectedPart = partFor[id] }

// three entry points, like a getting-started / guides / reference split
const ways = [
  { n: '01', title: 'The platform', status: ['proposed'], text: 'What MindoGo is meant to do, how its parts connect, and the tools proposed to build it.',
    links: [['System context', href('system')], ['How live tracking works', href('system', 'tracking')], ['Tech stack', href('techstack')], ['Using the device with MindoGo', href('adaptation')]] },
  { n: '02', title: 'The tracking device', status: ['existing', 'proposed'], text: 'V1, the GPS/LTE prototype that already exists, and V2, its proposed redesign.',
    links: [['3D device explorer', href('explorer')], ['V1 vs V2', href('compare')], ['Device simulator', href('simulator')], ['Technical specifications', href('specs')], ['Components & BOM', href('components')], ['Power supply', href('power')]] },
  { n: '03', title: 'Security & limits', status: ['existing', 'proposed'], text: 'What protects the device and its data today, what is still missing, and what is proposed.',
    links: [['Trust boundaries', href('security', 'boundaries')], ['Device security plan', href('security', 'device')], ['Limitations & open items', href('limitations')]] },
]
</script>

<template>
  <section class="hero" aria-labelledby="hero-title">
    <header class="hero-intro">
      <h1 id="hero-title">Public transport in <em>{{ project.region }}</em>.</h1>
    </header>
    <div class="hero-actions">
      <a class="btn primary" :href="href('explorer', 'v2')"><Icon name="cube" />Explore V2 in 3D</a>
      <a class="btn" :href="href('system')">System design<Icon name="arrow" /></a>
    </div>
    <figure class="hero-figure">
      <div class="hero-stage" :class="{ interactive: viewerReady }">
        <img v-if="!viewerReady" class="hero-poster" src="img/tracker-v2-preview.webp" width="1200" height="1100" fetchpriority="high" alt="Proposed V2 tracker in its wall cradle, with a USB-C cable, a black LTE antenna and a GPS antenna" />
        <DeviceViewer model="v2" mode="compact" @ready="viewerReady = true" />
      </div>
      <figcaption>
        <strong>MindoGo tracker V2</strong>
        <span>Proposed design, not built yet. <a :href="href('compare')">Compare it with V1</a>, the working prototype ({{ meta.unit }}).</span>
      </figcaption>
    </figure>
    <p class="lead">{{ project.summary }}</p>
  </section>

  <div class="kv-strip reveal" v-reveal>
    <div v-for="s in heroStats" :key="s.label"><div class="v">{{ s.value }}</div><div class="l">{{ s.label }}</div></div>
  </div>

  <section class="home-section">
    <header><SectionTitle id="start">Where to start</SectionTitle><p>The docs cover two things: the proposed MindoGo platform, and the tracking prototype it will use. Pick the one you need.</p></header>
    <div class="ways">
      <div v-for="w in ways" :key="w.n" class="way">
        <header><span class="idx">{{ w.n }}</span><span><StatusBadge v-for="s in w.status" :key="s" :status="s" short /></span></header>
        <h3>{{ w.title }}</h3>
        <p>{{ w.text }}</p>
        <ul><li v-for="[label, to] in w.links" :key="label"><a :href="to">{{ label }}</a></li></ul>
      </div>
    </div>
  </section>

  <section class="home-section">
    <header><SectionTitle id="status">How to read status marks</SectionTitle><p>Every page and many rows carry one of four marks, so it is always clear what exists and what is only planned.</p></header>
    <div class="status-key">
      <div v-for="k in statusOrder" :key="k"><StatusBadge :status="k" /><p>{{ statuses[k].text }}</p></div>
    </div>
  </section>

  <section class="home-section">
    <header><SectionTitle id="how">How MindoGo works</SectionTitle><p>Location comes from a tracking device in the vehicle, or from the driver's phone. The backend puts both on one live map.</p></header>
    <ol class="route-steps" :style="{ '--n': howItWorks.length }">
      <li v-for="(h, i) in howItWorks" :key="h.title"><span class="n">{{ String(i + 1).padStart(2, '0') }}</span><h4>{{ h.title }}</h4><p>{{ h.text }}</p></li>
    </ol>
    <h3 id="vehicles" style="margin-top:var(--s-10)">Tracking by vehicle type</h3>
    <DataTable :head="['Vehicle', 'Location source', 'Device']" :rows="trackingByVehicle" />
    <p><a :href="href('system')">Full system design and failure cases →</a></p>
  </section>

  <section class="home-section">
    <header><SectionTitle id="device">The working prototype (V1)</SectionTitle><p>{{ overview.summary }}</p></header>
    <div class="home-cols">
      <figure class="figure reveal" v-reveal style="margin-top:var(--s-4)">
        <img src="img/interior.webp" width="1600" height="1867" alt="Two opened units showing the A7670C modem, NEO-6M GPS, ESP32, CD42 module and carrier PCB" loading="lazy" />
        <figcaption>Two built units with the lid removed. The LiPo battery sits under the carrier board.</figcaption>
      </figure>
      <div>
        <div class="table-wrap">
          <table>
            <caption class="sr-only">Main components of the tracking device</caption>
            <thead><tr><th scope="col">Component</th><th scope="col">What it does</th><th scope="col"><span class="sr-only">3D</span></th></tr></thead>
            <tbody>
              <tr v-for="c in main" :key="c.id">
                <td><a :href="href('components', c.id)">{{ c.name }}</a></td>
                <td>{{ c.role }}</td>
                <td><a class="btn sm" :href="href('explorer')" :aria-label="'Show ' + c.name + ' in 3D'" @click="open3d(c.id)">3D</a></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p><a :href="href('components')">Full component list →</a></p>
        <h3 id="power">Power supply in short</h3>
        <ol class="steps">
          <li><h4>5 V in</h4><p>A USB cable brings 5 V from the vehicle into the USB-C port.</p></li>
          <li><h4>CD42 module</h4><p>Passes the 5 V to the device and charges the 2000 mAh LiPo battery at the same time.</p></li>
          <li><h4>Switch and 5 V rail</h4><p>The rocker switch feeds the 5 V rail for the ESP32 and the LTE modem. A buck converter makes 3.3 V for the GPS.</p></li>
          <li><h4>Backup</h4><p>If vehicle power is lost, the CD42 runs the device from the battery without restarting.</p></li>
        </ol>
        <p><a :href="href('power')">Power supply details →</a></p>
      </div>
    </div>
    <figure class="figure reveal" v-reveal>
      <img src="img/exterior.webp" width="1600" height="555" alt="Assembled device with lid label DEVICE-03, LTE antenna, USB-C port, rocker switch and three status lights" loading="lazy" />
      <figcaption>(a) Lid, status lights and switch · (b) LTE antenna and USB-C port · (c) Power, GPS and network lights.</figcaption>
    </figure>
  </section>

  <section class="home-section">
    <header><SectionTitle id="docs">Reference</SectionTitle><p>Detailed sheets for building, installing and maintaining the device.</p></header>
    <div class="link-grid">
      <a :href="href('architecture')"><b>Hardware architecture</b><span>Signal chain and pin map</span></a>
      <a :href="href('pcb')"><b>Carrier PCB</b><span>Board from the fab files</span></a>
      <a :href="href('enclosure')"><b>Enclosure</b><span>Printed PETG case</span></a>
      <a :href="href('firmware')"><b>Firmware</b><span>Main loop, timings, libraries</span></a>
      <a :href="href('communication')"><b>Communication</b><span>HTTPS and the telemetry message</span></a>
      <a :href="href('troubleshooting')"><b>Troubleshooting</b><span>Symptoms, causes, fixes</span></a>
    </div>
  </section>
</template>
