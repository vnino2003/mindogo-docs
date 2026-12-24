<script setup>
import { defineAsyncComponent } from 'vue'
import { comparison, lights, componentChanges, powerNeeds, powerBranches, powerParts, returnSteps, openSteps, video, hero, renders, boardFigures, boardFacts, fitChecks, benchTests, openTests, downloads, revision } from '../data/v2.js'
import { href } from '../router.js'
import SectionTitle from '../components/SectionTitle.vue'
import StatusBadge from '../components/StatusBadge.vue'
import DataTable from '../components/DataTable.vue'
import Facts from '../components/Facts.vue'
const DeviceViewer = defineAsyncComponent(() => import('../viewer/DeviceViewer.vue'))
</script>

<template>
  <p>V1 is the tracking prototype that exists today. V2 is a proposed redesign: smaller, without a battery, and easy to remove from a vehicle without drilling. <strong>V2 has not been built.</strong> Everything about it here comes from design files, datasheets and calculations.</p>

  <figure class="figure">
    <img :src="hero.src" :alt="hero.alt" :width="hero.w" :height="hero.h" />
    <figcaption>{{ hero.caption }}</figcaption>
  </figure>

  <SectionTitle id="differences">What changes</SectionTitle>
  <div class="vs" role="table" aria-label="V1 and V2 compared by topic">
    <div class="vs-row vs-head" role="row">
      <span role="columnheader">Topic</span>
      <span role="columnheader">V1 <StatusBadge status="existing" /></span>
      <span role="columnheader">V2 <StatusBadge status="proposed" /></span>
    </div>
    <div v-for="c in comparison" :key="c.id" class="vs-row" role="row">
      <h3 role="rowheader">{{ c.topic }}</h3>
      <p role="cell"><span class="vs-tag" aria-hidden="true">V1</span>{{ c.v1 }}</p>
      <p role="cell"><span class="vs-tag" aria-hidden="true">V2</span>{{ c.v2 }}</p>
    </div>
  </div>

  <SectionTitle id="model">V2 in 3D</SectionTitle>
  <p>Drag to turn the tracker, or choose X-ray or Exploded to see inside. Click a part to see what it does. The <a :href="href('explorer', 'v2')">3D explorer</a> shows the same model at full width, beside V1.</p>
  <div class="viewer-embed"><DeviceViewer model="v2" mode="full" preset="device" /></div>

  <template v-if="video.ready">
  <SectionTitle id="video">Assembly video</SectionTitle>
  <video class="media" controls playsinline preload="metadata" :poster="video.poster" :width="video.w" :height="video.h" aria-describedby="video-text">
    <source :src="video.src" type="video/mp4" />
    <track kind="captions" :src="video.captions" srclang="en" label="English" default />
    <a :href="video.src">Download the assembly video (MP4)</a>
  </video>
  <p id="video-text" class="media-text">{{ video.text }}</p>
  </template>

  <SectionTitle id="return">Removing and returning the tracker</SectionTitle>
  <ol class="steps">
    <li v-for="s in returnSteps" :key="s.title"><h4>{{ s.title }}</h4><p>{{ s.text }}</p></li>
  </ol>
  <h3>Opening the tracker for service</h3>
  <ol class="steps">
    <li v-for="s in openSteps" :key="s.title"><h4>{{ s.title }}</h4><p>{{ s.text }}</p></li>
  </ol>

  <SectionTitle id="power">Power in V2</SectionTitle>
  <p>The vehicle adapter supplies regulated 5 V through the USB-C socket in the case. One 5 V rail feeds every module in parallel, and all modules share one ground.</p>
  <DataTable :head="['Branch', 'Supply', 'Note']" :rows="powerBranches" />
  <h3>Adapter and cable</h3>
  <div class="panel panel-pad"><Facts :rows="powerNeeds" /></div>
  <h3>Support parts on the board</h3>
  <DataTable :head="['Part', 'Fitted', 'Reason']" :rows="powerParts" />
  <div class="callout warn"><span><strong>Not tested.</strong> The modem board is listed for at least 5 V. With a 5.0 V adapter and a good cable, its supply is calculated to dip to 4.77 V on LTE and 4.22 V in 2G bursts. Only a measurement on a real unit can show whether it stays stable.</span></div>

  <SectionTitle id="lights">What the lights mean</SectionTitle>
  <DataTable :head="['Light', 'V1', 'V2']" :rows="lights" />

  <SectionTitle id="components">Parts kept, removed and added</SectionTitle>
  <DataTable :head="['Part', 'In V2', 'Why']" :rows="componentChanges" />

  <SectionTitle id="board">V2 board placement</SectionTitle>
  <figure v-for="f in boardFigures" :key="f.src" class="figure">
    <a :href="f.src" target="_blank" rel="noopener" :aria-label="'Open full size: ' + f.alt"><img :src="f.src" :alt="f.alt" :width="f.w" :height="f.h" loading="lazy" /></a>
    <figcaption>{{ f.caption }}</figcaption>
  </figure>
  <div class="panel panel-pad"><Facts :rows="boardFacts" /></div>

  <SectionTitle id="renders">Installed, open and exploded views</SectionTitle>
  <figure v-for="f in renders" :key="f.src" class="figure">
    <img :src="f.src" :alt="f.alt" :width="f.w" :height="f.h" loading="lazy" />
    <figcaption>{{ f.caption }}</figcaption>
  </figure>

  <SectionTitle id="checks">What has been checked</SectionTitle>
  <p>These are checks on the computer model at nominal size. They do not replace a print or a powered board.</p>
  <DataTable :head="['Check', 'Result']" :rows="fitChecks" />

  <SectionTitle id="bench">Bench tests before use</SectionTitle>
  <p>To be run with the adapter and cable that will be used in the vehicle. The limits are proposed.</p>
  <DataTable :head="['Test', 'Where', 'Pass']" :rows="benchTests" />

  <SectionTitle id="open">What still needs a real part</SectionTitle>
  <DataTable :head="['Test or measurement', 'Why it matters']" :rows="openTests" />

  <SectionTitle id="files">Design files</SectionTitle>
  <p>{{ revision }}</p>
  <ul class="file-list">
    <li v-for="d in downloads" :key="d.href">
      <a :href="d.href" download>{{ d.name }}</a><small>{{ d.type }} · {{ d.size }}</small>
      <p>{{ d.text }}</p>
    </li>
  </ul>
  <p>For the device that exists today, see <a :href="href('explorer')">3D explorer</a>, <a :href="href('pcb')">PCB</a>, <a :href="href('power')">Power supply</a> and <a :href="href('enclosure')">Enclosure</a>.</p>
</template>
