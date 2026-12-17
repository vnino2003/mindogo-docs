<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef } from 'vue'
import { createSim, route, pointAt, T } from '../sim/deviceSim.js'
import { href } from '../router.js'
import { store } from '../store.js'
import SectionTitle from '../components/SectionTitle.vue'
import StatusBadge from '../components/StatusBadge.vue'
import Icon from '../components/Icon.vue'

let sim = createSim()
const inputs = reactive({ ...sim.s.inputs })
const ui = reactive({ playing: true, speed: 1 })
const view = reactive({ t: 0, phase: 'off', gps: 'disconnected', modem: 'off', sending: false, onBattery: false, server: {}, devicePos: 0 })
const lights = reactive({ red: false, green: false, blue: false })
const patterns = reactive({ red: 'off', green: 'off', blue: 'off' })
const log = shallowRef([])
const logEl = ref(null)
let tripleStart = -1e9

const routePath = 'M' + route.map(p => p.join(',')).join(' L') + ' Z'
const fmt = ms => { const s = Math.max(0, ms) / 1000; return `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}` }

function syncInputs() { Object.assign(sim.s.inputs, inputs) }
function reset() {
  sim = createSim(); syncInputs(); sim.s.inputs.power = inputs.power = false
  log.value = []; tripleStart = -1e9; render(performance.now())
}

// one frame: advance simulated time, then compute the lights in real time
let raf = 0, last = 0
function frame(now) {
  const dt = Math.min(now - last, 250); last = now
  if (ui.playing) {
    let left = dt * ui.speed
    while (left > 0) { const d = Math.min(100, left); sim.step(d); left -= d }
  }
  render(now)
  raf = requestAnimationFrame(frame)
}
function render(now) {
  const s = sim.s
  while (s.events.length) { if (s.events.shift() === 'sent') tripleStart = now }
  const p = sim.leds()
  const tripleOn = now - tripleStart < 660
  Object.assign(patterns, p, tripleOn && p.blue !== 'off' ? { blue: 'triple' } : {})
  const reduce = store.reducedMotion
  const on = pat => pat === 'on' ? true : pat === 'off' ? false
    : reduce ? true // reduced motion: lights stay steady; the pattern is written beside them
    : pat === 'fast' ? now % 500 < 250 : pat === 'slow' ? now % 1500 < 750 : pat === 'flicker' ? now % 140 < 70
    : pat === 'triple' ? Math.floor((now - tripleStart) / 110) % 2 === 0 : false
  lights.red = on(patterns.red); lights.green = on(patterns.green); lights.blue = on(patterns.blue)
  Object.assign(view, { t: s.t, phase: s.phase, gps: s.gps.status, modem: s.modem, sending: !!s.sending, onBattery: s.onBattery, devicePos: s.progress, server: { ...s.server } })
  if (s.log.length !== log.value.length || s.log[s.log.length - 1] !== log.value[log.value.length - 1]) {
    const el = logEl.value
    const stick = !el || el.scrollHeight - el.scrollTop - el.clientHeight < 40
    log.value = s.log.slice(-160)
    if (stick) nextTick(() => { if (logEl.value) logEl.value.scrollTop = logEl.value.scrollHeight })
  }
}
onMounted(() => { last = performance.now(); raf = requestAnimationFrame(frame) })
onBeforeUnmount(() => cancelAnimationFrame(raf))

function set(k, v) { inputs[k] = v; syncInputs() }
function queueCommand() { sim.s.server.pending = true; sim.s.log.push({ t: sim.s.t, src: 'SERVER', text: 'Admin queued a balance check. It goes out with the next reply' }) }

const patternText = { on: 'Steady on', off: 'Off', fast: 'Fast blink', slow: 'Slow blink', flicker: 'Rapid flicker', triple: 'Three quick flashes' }
const meaning = computed(() => ({
  red: view.phase === 'off' ? 'Switched off' : view.onBattery ? 'Powered from the LiPo backup' : 'Powered from the vehicle',
  green: view.phase !== 'running' ? '—' : { connected: 'Fresh GPS fix', searching: 'Searching for satellites', disconnected: 'No data from the GPS module' }[view.gps],
  blue: view.phase !== 'running' ? '—' : patterns.blue === 'triple' ? 'Location sent' : view.sending ? 'Sending to the server' : { registering: 'Connecting to LTE', connected: 'Connected to LTE', failed: 'No network, retrying every 30 s', off: '—' }[view.modem],
}))
const serverState = computed(() => !view.server.seen ? 'Never seen' : view.server.offline ? 'Offline' : 'Online')
const ago = computed(() => view.server.seen ? fmt(view.t - view.server.lastOk) : '—')
const devPt = computed(() => pointAt(view.devicePos))
const srvPt = computed(() => view.server.pos == null ? null : pointAt(view.server.pos))
const payloadText = computed(() => view.server.lastPayload ? JSON.stringify(view.server.lastPayload, null, 2) : 'No report received yet.')

const toggles = [
  ['usb', 'Vehicle 5 V power', 'Off: the CD42 runs the device from the LiPo'],
  ['sky', 'GPS antenna sees the sky', 'Off: like a tunnel or a covered terminal'],
  ['gpsModule', 'GPS module connected', 'Off: no NMEA data reaches the ESP32'],
  ['network', 'Mobile signal', 'Off: no LTE coverage'],
  ['moving', 'Vehicle moving', 'Moves the sample vehicle along its loop'],
]
const timings = [
  ['Telemetry interval', '10 s', 'existing'], ['Network retry', '30 s', 'existing'], ['GPS "no data" timeout', '5 s', 'existing'],
  ['GPS fix considered fresh', '15 s', 'existing'], ['Server offline threshold', '3 min', 'existing'], ['First GPS fix outdoors', '≈ 30 s', 'existing'],
  ['ESP32 start-up', `${T.BOOT / 1000} s`, 'verify'], ['LTE registration with good signal', `${T.REG / 1000} s (firmware waits up to 60 s)`, 'verify'],
  ['One HTTPS exchange', `${T.SEND / 1000} s`, 'verify'], ['USSD reply', `${T.USSD / 1000} s`, 'verify'], ['GPS re-fix after a short outage', `${T.HOT_FIX / 1000} s`, 'verify'],
]
</script>

<template>
  <div class="sim-bar">
    <div class="sim-clock"><span class="meta-label">Simulated time</span><b>{{ fmt(view.t) }}</b></div>
    <button class="btn sm" @click="ui.playing = !ui.playing"><Icon :name="ui.playing ? 'pause' : 'play'" />{{ ui.playing ? 'Pause' : 'Resume' }}</button>
    <div class="seg" role="group" aria-label="Simulation speed">
      <button v-for="sp in [1, 5, 20]" :key="sp" :aria-pressed="ui.speed === sp" @click="ui.speed = sp">{{ sp }}×</button>
    </div>
    <button class="btn sm" @click="reset"><Icon name="reset" />Reset</button>
    <span class="sim-note">Simulation of the documented firmware. Not connected to a real device or server.</span>
  </div>

  <div class="sim-grid">
    <!-- the device -->
    <section class="sim-card sim-device" aria-label="Simulated device">
      <header class="sim-card-head"><h3>Tracking device</h3><span class="sim-chip" :class="view.phase">{{ view.phase === 'off' ? 'Off' : view.phase === 'boot' ? 'Starting' : view.onBattery ? 'On battery' : 'Running' }}</span></header>
      <div class="device-face">
        <div class="df-body">
          <button class="rocker" :class="{ on: inputs.power }" role="switch" :aria-checked="inputs.power" aria-label="Power switch" @click="set('power', !inputs.power)">
            <span class="rk-i">I</span><span class="rk-o">O</span>
          </button>
          <div class="df-leds">
            <div v-for="k in ['red', 'green', 'blue']" :key="k" class="df-led">
              <i :class="[k, { lit: lights[k] }]" aria-hidden="true" />
              <span>{{ { red: 'PWR', green: 'GPS', blue: 'LTE' }[k] }}</span>
            </div>
          </div>
          <div class="df-label">DEVICE-03</div>
        </div>
        <div class="df-port" :class="{ live: inputs.usb }">USB-C · {{ inputs.usb ? '5 V in' : 'unplugged' }}</div>
      </div>
      <p class="sim-hint" v-if="!inputs.power">Press the switch to turn the device on.</p>
      <dl class="led-read" aria-live="polite">
        <template v-for="k in ['red', 'green', 'blue']" :key="k">
          <dt><span class="led" :class="{ off: !lights[k] }" :style="{ '--c': { red: '#ef4444', green: '#22c55e', blue: '#3b82f6' }[k] }" />{{ { red: 'Red · power', green: 'Green · GPS', blue: 'Blue · LTE' }[k] }}</dt>
          <dd><b>{{ patternText[patterns[k]] }}</b>{{ meaning[k] }}</dd>
        </template>
      </dl>
    </section>

    <!-- conditions -->
    <section class="sim-card" aria-label="Conditions">
      <header class="sim-card-head"><h3>Conditions</h3></header>
      <ul class="sim-toggles">
        <li v-for="[k, label, hint] in toggles" :key="k">
          <label>
            <span><b>{{ label }}</b><small>{{ hint }}</small></span>
            <input type="checkbox" class="switch" :checked="inputs[k]" @change="set(k, $event.target.checked)" />
          </label>
        </li>
      </ul>
      <div class="sim-server-mode">
        <span class="meta-label">Server replies</span>
        <div class="seg" role="group" aria-label="Server behaviour">
          <button v-for="[m, l] in [['ok', 'Accepts'], ['reject', 'Rejects key (401)'], ['down', 'No response']]" :key="m" :aria-pressed="inputs.server === m" @click="set('server', m)">{{ l }}</button>
        </div>
      </div>
      <button class="btn sm" style="margin-top:var(--s-4)" :disabled="view.server.pending" @click="queueCommand">{{ view.server.pending ? 'Balance check queued…' : 'Queue a SIM balance check' }}</button>
    </section>

    <!-- serial log -->
    <section class="sim-card sim-log-card" aria-label="Serial log">
      <header class="sim-card-head"><h3>Serial log</h3><span class="meta-label">USB serial · 115200 baud</span></header>
      <div ref="logEl" class="sim-log" tabindex="0" aria-label="Device log">
        <div v-if="!log.length" class="sim-empty">The log starts when the device is switched on.</div>
        <div v-for="(l, i) in log" :key="i" class="sim-line"><time>{{ fmt(l.t) }}</time><b :class="'src-' + l.src.toLowerCase()">{{ l.src }}</b><span>{{ l.text }}</span></div>
      </div>
    </section>

    <!-- server -->
    <section class="sim-card" aria-label="Server view">
      <header class="sim-card-head"><h3>Server view</h3><span class="sim-chip" :class="serverState.toLowerCase().replace(' ', '-')">{{ serverState }}</span></header>
      <dl class="sim-stats">
        <div><dt>Last report</dt><dd>{{ ago }}<small v-if="view.server.seen"> ago</small></dd></div>
        <div><dt>Reports received</dt><dd>{{ view.server.received || 0 }}</dd></div>
        <div><dt>Last HTTP result</dt><dd>{{ view.server.lastStatus ?? '—' }}</dd></div>
      </dl>
      <svg class="sim-map" viewBox="0 0 320 210" role="img" aria-label="Sample route: the vehicle's real position and the last position the server received">
        <path :d="routePath" class="sm-route" />
        <circle :cx="devPt[0]" :cy="devPt[1]" r="9" class="sm-dev" />
        <g v-if="srvPt"><circle :cx="srvPt[0]" :cy="srvPt[1]" r="6" class="sm-srv" :class="{ stale: view.server.offline }" /></g>
        <text x="10" y="200" class="sm-legend">○ vehicle now   ● position on the server</text>
      </svg>
      <details class="sim-payload">
        <summary>Last telemetry message (JSON)</summary>
        <pre class="code">{{ payloadText }}</pre>
      </details>
    </section>
  </div>

  <div class="page" style="max-width:var(--prose-w);margin-top:var(--s-10)">
    <SectionTitle id="try">Things to try</SectionTitle>
    <ol class="steps">
      <li><h4>Switch it on</h4><p>Red turns on, blue flickers while the modem registers, green blinks fast while the GPS searches. Reports start before the GPS has a fix; they carry <code>gps_status: "searching"</code> and zero coordinates.</p></li>
      <li><h4>Cover the antenna</h4><p>Turn off "GPS antenna sees the sky". The fix stays usable for 15 s, then green blinks fast and the server's dot stops moving.</p></li>
      <li><h4>Drive out of coverage</h4><p>Turn off "Mobile signal" and set 20×. Blue goes off, the modem retries every 30 s, and after 3 minutes without a report the server marks the device offline.</p></li>
      <li><h4>Unplug vehicle power</h4><p>The device keeps running on the LiPo without restarting. Battery drain is not simulated because runtime has not been measured.</p></li>
      <li><h4>Send a remote command</h4><p>Queue a balance check. It rides on the next server reply; the device runs the USSD code and sends the result straight away.</p></li>
    </ol>

    <SectionTitle id="accuracy">How accurate is this?</SectionTitle>
    <p>The behaviour follows the <a :href="href('workflow')">operational workflow</a>, <a :href="href('firmware')">firmware timings</a> and <a :href="href('communication')">communication protocol</a> pages. It is not the real firmware, whose source is not in this repository. Identifiers and coordinates are samples. Some durations had to be assumed:</p>
    <div class="table-wrap">
      <table>
        <thead><tr><th scope="col">Timing</th><th scope="col">Value used</th><th scope="col">Source</th></tr></thead>
        <tbody><tr v-for="[k, v, st] in timings" :key="k"><td>{{ k }}</td><td>{{ v }}</td><td><StatusBadge :status="st" short /></td></tr></tbody>
      </table>
    </div>
    <p>Not simulated: the certificate check (the prototype does not have one), battery drain, signal strength changes and SMS handling.</p>
  </div>
</template>
