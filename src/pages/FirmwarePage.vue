<script setup>
import { firmware } from '../data/device.js'
import { firmwareDiagram } from '../data/diagrams.js'
import SectionTitle from '../components/SectionTitle.vue'
import InteractiveDiagram from '../components/InteractiveDiagram.vue'
import Facts from '../components/Facts.vue'
</script>

<template>
  <p>The firmware is a single Arduino sketch for the ESP32. It has no operating-system tasks of its own: <code>setup()</code> brings up the GPS and modem once, then <code>loop()</code> polls the GPS, refreshes the lights and sends a message whenever ten seconds have passed.</p>

  <SectionTitle id="overview">Overview</SectionTitle>
  <div class="grid-2">
    <div class="panel panel-pad"><span class="meta-label">Build</span><Facts :rows="firmware.facts" /></div>
    <div class="panel panel-pad"><span class="meta-label">Timings</span><Facts :rows="firmware.timings" /></div>
  </div>

  <SectionTitle id="flow">Program flow</SectionTitle>
  <InteractiveDiagram title="setup() and loop()" v-bind="firmwareDiagram" />

  <SectionTitle id="loop">Main loop in brief</SectionTitle>
<pre class="code"><span class="k">void</span> loop() {
  <span class="c">// 1. feed every GPS byte to TinyGPSPlus (UART2, 9600 baud)</span>
  <span class="c">// 2. update the green (GPS) and blue (network) LEDs</span>
  <span class="k">if</span> (!gsmReady)        retryGsmIfNeeded(now);   <span class="c">// every 30 s</span>
  <span class="k">if</span> (now - lastSend &gt;= <span class="s">10000</span>) {
    postJson(buildJson());                       <span class="c">// HTTPS POST /api/telemetry</span>
  }
  <span class="k">if</span> (pendingCommand.length() &amp;&amp; gsmReady) {     <span class="c">// from reply.pending_command</span>
    <span class="k">if</span> (pendingCommand.startsWith(<span class="s">"ussd:"</span>))
      lastCommandResult = executeUssd(code);     <span class="c">// AT+CUSD</span>
    pendingJson = buildJson(); sendPending = <span class="k">true</span>; <span class="c">// result sent right away</span>
  }
}</pre>

  <SectionTitle id="settings">Per-unit settings</SectionTitle>
  <p>Each unit is built with its own <code>secrets.h</code> (device code, APN, server address and API key). The file is excluded from git; <code>secrets.example.h</code> shows the fields. Changing any value means rebuilding and reflashing that unit over USB.</p>

  <SectionTitle id="reliability">Reliability behaviour</SectionTitle>
  <ul class="list">
    <li>Network or modem failures are retried every 30 s; GPS keeps running meanwhile.</li>
    <li>A GPS fix older than 15 s is not sent as a position; coordinates go out as 0 and the server ignores them.</li>
    <li>Messages that fail to send are not stored for later; the next attempt carries a fresh position.</li>
    <li>There is no explicit watchdog; long modem calls end on their own time-outs.</li>
  </ul>
</template>
