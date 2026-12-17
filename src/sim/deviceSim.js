// Behavioural simulation of the tracking prototype's firmware, for the docs only.
// Timings marked FIRMWARE come from data/device.js (firmware.timings, installation, ledStates).
// Timings marked SIM are assumptions chosen so the simulation is watchable; they are not measured.
// All identifiers and coordinates below are samples, not real device, SIM or location data.

export const T = {
  INTERVAL: 10000,     // FIRMWARE telemetry interval, restarts after each send
  RETRY: 30000,        // FIRMWARE network retry
  GPS_TIMEOUT: 5000,   // FIRMWARE no GPS data -> disconnected
  FIX_FRESH: 15000,    // FIRMWARE fix older than this is not used
  REG_TIMEOUT: 60000,  // FIRMWARE network registration wait (max)
  OFFLINE: 180000,     // FIRMWARE server offline threshold
  COLD_FIX: 30000,     // FIRMWARE/manual: ≈ 30 s outdoors from cold
  BOOT: 2000,          // SIM ESP32 start-up
  REG: 8000,           // SIM time to register when signal is good (real: up to 60 s)
  SEND: 1600,          // SIM duration of one HTTPS exchange
  HOT_FIX: 3000,       // SIM re-acquire after a short sky outage
  USSD: 2500,          // SIM time for a USSD reply
  LOOP: 240000,        // SIM time to drive the sample loop once
}

// sample route: a loop in SVG units (viewBox 0 0 320 200), mapped to sample coordinates
export const route = [[40, 150], [40, 60], [110, 40], [200, 40], [280, 70], [280, 150], [190, 170], [110, 170]]
const BASE = { lat: 13.4100, lng: 121.1800 } // sample origin for the simulation only
const seg = route.map((p, i) => { const q = route[(i + 1) % route.length]; return { p, q, len: Math.hypot(q[0] - p[0], q[1] - p[1]) } })
const total = seg.reduce((a, s) => a + s.len, 0)
export function pointAt(f) {
  let d = ((f % 1) + 1) % 1 * total
  for (const s of seg) { if (d <= s.len) { const k = d / s.len; return [s.p[0] + (s.q[0] - s.p[0]) * k, s.p[1] + (s.q[1] - s.p[1]) * k] } d -= s.len }
  return route[0]
}
const toLatLng = ([x, y]) => ({ lat: +(BASE.lat + (100 - y) * 0.00005).toFixed(6), lng: +(BASE.lng + (x - 160) * 0.00005).toFixed(6) })

export function createSim() {
  const s = {
    t: 0,
    inputs: { power: false, usb: true, sky: true, gpsModule: true, network: true, server: 'ok', moving: true },
    phase: 'off', bootAt: 0,
    modem: 'off', modemStart: 0, retryAt: 0,
    gps: { lastData: -1e9, lastFix: -1e9, fixAt: null, sats: 0, status: 'disconnected' },
    progress: 0,
    nextSendAt: Infinity, sending: null, followUp: false, commandResult: null,
    server: { seen: false, lastOk: -1e9, offline: false, pending: false, lastStatus: null, pos: null, lastPayload: null, lastReply: null, received: 0 },
    log: [], events: [],
    onBattery: false,
  }
  const log = (src, text) => { s.log.push({ t: s.t, src, text }); if (s.log.length > 300) s.log.shift() }

  function payload() {
    const fresh = s.gps.status === 'connected'
    const p = toLatLng(pointAt(s.progress))
    const body = {
      device_code: 'DEV-03',
      esp32_id: '24:0A:C4:00:00:03',
      gps_status: s.gps.status,
      lat: fresh ? p.lat : 0,
      lng: fresh ? p.lng : 0,
      speed_kmh: fresh ? (s.inputs.moving ? 24.6 : 0) : 0,
      altitude_m: fresh ? 12.4 : 0,
      hdop: fresh ? 1.1 : 99.99,
      satellites: fresh ? s.gps.sats : 0,
      gps_fix_age_ms: fresh ? Math.round(s.t - s.gps.lastFix) : -1,
      signal_rssi: -77,
      sim_apn: 'gomo.ph',
      sim_iccid: 'sample-iccid',
      modem_imei: 'sample-imei',
      sim_operator: 'GOMO',
    }
    if (s.commandResult) body.command_result = s.commandResult
    return body
  }

  function shutdown() {
    s.phase = 'off'; s.modem = 'off'; s.sending = null; s.nextSendAt = Infinity
    s.gps.fixAt = null; s.gps.status = 'disconnected'
    log('POWER', 'Switch off: 5 V rail cut, all electronics off')
  }

  function updateGps() {
    const i = s.inputs
    if (i.gpsModule) s.gps.lastData = s.t
    if (i.gpsModule && i.sky) {
      if (s.gps.fixAt === null) s.gps.fixAt = s.t + (s.t - s.gps.lastFix < 60000 ? T.HOT_FIX : T.COLD_FIX)
      if (s.t >= s.gps.fixAt) { s.gps.lastFix = s.t; s.gps.sats = 8 }
    } else s.gps.fixAt = null
    const st = s.t - s.gps.lastData > T.GPS_TIMEOUT ? 'disconnected' : s.t - s.gps.lastFix < T.FIX_FRESH ? 'connected' : 'searching'
    if (st !== s.gps.status) {
      const why = { connected: 'Fix acquired, 8 satellites. Position is fresh.', searching: s.gps.status === 'connected' ? 'Fix older than 15 s, no longer used. Searching.' : 'NMEA data arriving, no fix yet. Searching.', disconnected: 'No data from the NEO-6M for 5 s.' }
      log('GPS', why[st]); s.gps.status = st
    }
  }

  function updateModem() {
    const i = s.inputs
    if (s.modem === 'registering') {
      if (i.network && s.t - s.modemStart >= T.REG) {
        s.modem = 'connected'; s.nextSendAt = s.t + 500
        log('MODEM', '+CREG: registered on LTE. Data connection active on APN gomo.ph')
      } else if (!i.network && s.t - s.modemStart >= T.REG_TIMEOUT) {
        s.modem = 'failed'; s.retryAt = s.t + T.RETRY
        log('MODEM', 'No registration after 60 s. Retrying in 30 s')
      }
    } else if (s.modem === 'connected' && !i.network) {
      s.modem = 'failed'; s.retryAt = s.t + T.RETRY; s.sending = null
      log('MODEM', 'Network lost. Retrying in 30 s')
    } else if (s.modem === 'failed' && s.t >= s.retryAt) {
      s.modem = 'registering'; s.modemStart = s.t
      log('MODEM', 'Retry: checking SIM and waiting for registration')
    }
  }

  function startSend() {
    const body = payload()
    const len = JSON.stringify(body).length
    s.sending = { end: s.t + T.SEND, body, followUp: s.followUp }
    log('HTTP', `AT+HTTPINIT · AT+HTTPPARA="SSLCFG",0 · URL /api/telemetry · x-api-key: ••••••`)
    log('HTTP', `AT+HTTPDATA=${len},10000 · AT+HTTPACTION=1 (POST${s.followUp ? ', follow-up with command result' : ''})`)
  }

  function finishSend() {
    const { body } = s.sending
    s.sending = null
    const mode = s.inputs.server
    if (mode === 'down') {
      log('HTTP', 'No response from the server (timeout). AT+HTTPTERM')
      s.server.lastStatus = 'timeout'
      s.nextSendAt = s.t + T.INTERVAL
      return
    }
    if (mode === 'reject') {
      log('HTTP', '+HTTPACTION: 1,401 · API key rejected. AT+HTTPTERM')
      s.server.lastStatus = 401
      s.nextSendAt = s.t + T.INTERVAL
      return
    }
    // accepted
    const sv = s.server
    const reply = { status: 'ok' }
    if (sv.pending) { reply.pending_command = 'balance_check'; sv.pending = false }
    sv.lastStatus = 200; sv.lastOk = s.t; sv.received++; sv.lastPayload = body; sv.lastReply = reply
    if (body.gps_status === 'connected') sv.pos = s.progress
    if (!sv.seen) { sv.seen = true; log('SERVER', 'First report from DEV-03. Device online') }
    if (sv.offline) { sv.offline = false; log('SERVER', 'Report received. Device back online') }
    log('HTTP', `+HTTPACTION: 1,200 · AT+HTTPREAD → ${JSON.stringify(reply)} · AT+HTTPTERM`)
    log('LTE', body.gps_status === 'connected' ? 'Location delivered. Blue: three flashes' : `Report delivered without a position (gps_status: ${body.gps_status}; the server ignores lat/lng 0). Blue: three flashes`)
    s.events.push('sent')
    s.commandResult = null; s.followUp = false
    if (reply.pending_command) {
      log('MODEM', 'Running remote command: USSD balance check (AT+CUSD)')
      s.ussdAt = s.t + T.USSD
      s.nextSendAt = Infinity
    } else s.nextSendAt = s.t + T.INTERVAL
  }

  function step(dt) {
    s.t += dt
    const i = s.inputs
    // server-side offline rule runs regardless of the device
    if (s.server.seen && !s.server.offline && s.t - s.server.lastOk > T.OFFLINE) {
      s.server.offline = true
      log('SERVER', 'No report for 3 min. Device marked offline, admin alerted')
    }
    if (i.moving) s.progress += dt / T.LOOP

    if (!i.power) { if (s.phase !== 'off') shutdown(); return }
    if (s.onBattery !== !i.usb) {
      s.onBattery = !i.usb
      log('POWER', s.onBattery ? 'Vehicle 5 V lost. CD42 switches to the LiPo and boosts it to 5 V, no restart' : 'Vehicle 5 V back. CD42 powers the device and charges the LiPo')
    }
    if (s.phase === 'off') {
      s.phase = 'boot'; s.bootAt = s.t
      log('POWER', `Switch on${i.usb ? '' : ' (on battery)'}: red light on`)
      log('ESP32', 'Booting. Device code DEV-03, MAC 24:0A:C4:00:00:03 (sample)')
      return
    }
    if (s.phase === 'boot') {
      if (s.t - s.bootAt < T.BOOT) return
      s.phase = 'running'
      s.modem = 'registering'; s.modemStart = s.t
      s.gps.lastData = s.t
      log('MODEM', 'Waking A7670C: auto-baud 115200, SIM ready, waiting for LTE registration')
      log('GPS', 'UART2 open at 9600 baud. Reading NMEA')
    }
    updateGps()
    updateModem()
    if (s.ussdAt && s.t >= s.ussdAt) {
      s.ussdAt = null
      s.commandResult = 'Sample USSD reply (balance text from the network)'
      s.followUp = true
      log('MODEM', '+CUSD: reply received. Sending result now')
      s.nextSendAt = s.t
    }
    if (s.modem === 'connected') {
      if (s.sending && s.t >= s.sending.end) finishSend()
      else if (!s.sending && s.t >= s.nextSendAt) startSend()
    }
  }

  // which pattern each light should show now (the page animates them in real time)
  function leds() {
    if (s.phase === 'off') return { red: 'off', green: 'off', blue: 'off' }
    if (s.phase === 'boot') return { red: 'on', green: 'off', blue: 'off' }
    const green = s.gps.status === 'connected' ? 'on' : s.gps.status === 'searching' ? 'fast' : 'slow'
    const blue = s.modem === 'registering' || s.sending ? 'flicker' : s.modem === 'connected' ? 'on' : 'off'
    return { red: 'on', green, blue }
  }

  return { s, step, leds, payload, pointAt }
}
