<script setup>
import { protocols, payload, httpSequence } from '../data/device.js'
import { sequence } from '../data/diagrams.js'
import SectionTitle from '../components/SectionTitle.vue'
import DataTable from '../components/DataTable.vue'
import SequenceDiagram from '../components/SequenceDiagram.vue'
</script>

<template>
  <p>The device talks over two serial links inside the box and one HTTPS exchange with the server. It never accepts incoming connections.</p>

  <SectionTitle id="links">Communication links</SectionTitle>
  <DataTable :head="['Link', 'Protocol', 'Rate', 'Detail']" :rows="protocols" :mono="0" />

  <SectionTitle id="exchange">One telemetry exchange</SectionTitle>
  <p>The ESP32 does not run a TCP/IP stack for this; it drives the modem's built-in HTTP client with AT commands. Press play to step through one request.</p>
  <SequenceDiagram title="ESP32 ↔ A7670C ↔ server" v-bind="sequence" />
  <div class="table-wrap">
    <table>
      <thead><tr><th>AT command</th><th>Purpose</th></tr></thead>
      <tbody><tr v-for="s in httpSequence" :key="s.cmd"><td class="mono">{{ s.cmd }}</td><td>{{ s.note }}</td></tr></tbody>
    </table>
  </div>

  <SectionTitle id="payload">Telemetry message</SectionTitle>
  <DataTable :head="['Field', 'Type', 'Content']" :rows="payload" :mono="0" />
<pre class="code"><span class="c">// request body (values illustrative)</span>
{
  <span class="s">"device_code"</span>: <span class="s">"DEV-03"</span>,
  <span class="s">"esp32_id"</span>: <span class="s">"xx:xx:xx:xx:xx:xx"</span>,
  <span class="s">"gps_status"</span>: <span class="s">"connected"</span>,
  <span class="s">"lat"</span>: 13.41, <span class="s">"lng"</span>: 121.18, <span class="s">"speed_kmh"</span>: 32.5,
  <span class="s">"satellites"</span>: 8, <span class="s">"signal_rssi"</span>: -79
}
<span class="c">// reply</span>
{ <span class="s">"status"</span>: <span class="s">"ok"</span>, <span class="s">"deviceId"</span>: …, <span class="s">"busId"</span>: …, <span class="s">"tripId"</span>: …,
  <span class="s">"pending_command"</span>: <span class="s">"ussd:*143#"</span> <span class="c">// null unless a super admin queued one</span> }</pre>

  <SectionTitle id="errors">Server responses</SectionTitle>
  <DataTable :head="['Status', 'Meaning']" :rows="[['200', 'Accepted; may include a queued command'], ['400', 'esp32_id missing or not a MAC address'], ['401', 'API key missing or wrong'], ['429', 'Rate limit exceeded (60 requests / min / IP)']]" :mono="0" />
</template>
