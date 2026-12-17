// Interactive diagram definitions. Prototype diagrams draw only connections that exist in the PCB
// netlist, the firmware or the server. The MindoGo platform diagram shows the planned system.
// Dashed 'unused' edges mark wires that exist but are not used by the firmware.
const N = (id, x, y, w, h, label, sub, kind, desc, link) => ({ id, x, y, w, h, label, sub, kind, desc, link })

export const systemDiagram = {
  width: 1060, height: 360,
  legend: [{ kind: 'data', label: 'Data' }, { kind: 'rf', label: 'Radio / coax' }],
  nodes: [
    N('sat', 30, 30, 160, 56, 'GPS satellites', 'L1 signals', 'ext', 'GPS constellation; the receiver needs a clear view of the sky.'),
    N('patch', 30, 140, 160, 56, 'GPS antenna', 'external, active', '', 'External active GPS antenna outside the case; it screws onto an SMA jack in a hand-drilled hole in the right wall.', '#/components/antennas'),
    N('neo', 30, 260, 160, 60, 'NEO-6M', 'GPS receiver', '', 'Computes position, speed and time and streams NMEA sentences at 9600 baud.', '#/components/gps'),
    N('esp', 250, 260, 170, 60, 'ESP32', 'controller', 'core', 'Parses NMEA, builds the JSON message every ≈10 s, drives the modem and the LEDs.', '#/components/esp32'),
    N('modem', 480, 260, 170, 60, 'A7670C', 'LTE Cat-1 modem', '', 'Holds the data session and performs the HTTPS POST with its built-in client.', '#/components/modem'),
    N('lte', 480, 140, 170, 56, 'LTE antenna', 'SMA, external', '', 'Rubber-duck antenna on the SMA jack in the right wall.', '#/components/antennas'),
    N('net', 480, 30, 170, 56, 'GOMO LTE network', 'APN gomo.ph', 'ext', 'Mobile operator network and internet path to the server.'),
        N('api', 710, 30, 160, 56, 'Server', '/api/telemetry', 'server', 'Checks the device key, validates the message and saves the position.', '#/communication'),
        N('db', 710, 140, 160, 56, 'Database', 'positions · devices', 'server', 'Stores positions, devices and which vehicle each device belongs to.'),
        N('jobs', 710, 260, 160, 60, 'Offline check', 'after 3 min', 'server', 'Marks a device offline after 3 minutes without a message.'),
  ],
  edges: [
    { from: 'sat', to: 'patch', kind: 'rf', label: 'L1 RF' },
    { from: 'patch', to: 'neo', kind: 'rf', label: 'u.FL coax' },
    { from: 'neo', to: 'esp', kind: 'data', flow: true, label: 'UART2 · NMEA' },
    { from: 'esp', to: 'modem', kind: 'data', flow: true, bidir: true, label: 'UART1 · AT' },
    { from: 'modem', to: 'lte', kind: 'rf', label: 'IPEX → SMA' },
    { from: 'lte', to: 'net', kind: 'rf', bidir: true, label: 'LTE Cat-1' },
    { from: 'net', to: 'api', kind: 'data', flow: true, bidir: true, label: 'HTTPS POST' },
    { from: 'api', to: 'db', kind: 'data', label: 'SQL' },
    { from: 'db', to: 'jobs', kind: 'data', bidir: true, label: 'reads / writes' },
  ],
}

export const hardwareDiagram = {
  width: 1040, height: 480,
  legend: [{ kind: 'data', label: 'Signal' }, { kind: 'power', label: 'Power' }, { kind: 'unused', label: 'Wired, unused' }],
  nodes: [
    N('pc', 30, 40, 210, 50, 'Computer (USB)', 'flash · serial log', 'ext', 'USB port of the ESP32 DevKit, used for programming and the 115200-baud debug log.'),
    N('ledG', 30, 120, 210, 50, 'Green LED', 'GPS status', '', '5 mm LED in the front wall, driven by GPIO12 through R4 (1 kΩ).', '#/components/leds'),
    N('ledB', 30, 200, 210, 50, 'Blue LED', 'network status', '', '5 mm LED in the front wall, driven by GPIO13 through R5 (1 kΩ).', '#/components/leds'),
    N('ledR', 30, 330, 210, 50, 'Red LED', 'power', '', 'Lit directly from the 5 V rail through R3 (1 kΩ).', '#/components/leds'),
    N('esp', 380, 150, 220, 150, 'ESP32 DevKit V1', 'U1 / U2 headers', 'core', 'GPIO5/18 = UART1 to the modem, GPIO16/17 = UART2 to the GPS, GPIO12/13 = LEDs, VIN = 5 V.', '#/components/esp32'),
    N('modem', 810, 40, 190, 70, 'A7670C (H1)', 'C1 1000 µF + C2 100 nF', '', 'Header H1: 1 = 5 V, 2 = GND, 3 = TX, 4 = RX. Pins 5–7 unconnected.', '#/components/modem'),
    N('gps', 810, 200, 190, 70, 'NEO-6M (J_GPS)', '3.3 V supply', '', 'J_GPS: 1 = GND, 2 = TX, 3 = RX, 4 = 3.3 V.', '#/components/gps'),
    N('buck', 810, 330, 190, 56, 'Buck module', '5 V → 3.3 V', 'power', 'DC-DC step-down on pads J_in / J_out, supplying only the GPS.', '#/components/buck'),
    N('rail', 300, 410, 380, 44, '5 V rail (VCC_5V)', 'from CD42 via switch', 'rail', 'Switched 5 V from the CD42 output through the rocker switch (J_SW1).', '#/power'),
  ],
  edges: [
    { from: 'esp', to: 'pc', fs: 't', ts: 'r', fo: -50, via: [[440, 65]], kind: 'control', bidir: true, label: 'USB serial' },
    { from: 'esp', to: 'ledG', fs: 'l', ts: 'r', fo: -55, via: [[310, 170], [310, 145]], kind: 'data', label: 'GPIO12 · R4', lx: 340 },
    { from: 'esp', to: 'ledB', fs: 'l', ts: 'r', kind: 'data', label: 'GPIO13 · R5' },
    { from: 'esp', to: 'modem', fs: 'r', ts: 'l', fo: -55, to_: -13, via: [[690, 170], [690, 62]], kind: 'data', flow: true, label: 'GPIO18 → RX', lx: 645, ly: 170 },
    { from: 'modem', to: 'esp', fs: 'l', ts: 'r', fo: 13, to_: -35, via: [[740, 88], [740, 190]], kind: 'data', flow: true, label: 'TX → GPIO5', lx: 775, ly: 88 },
    { from: 'gps', to: 'esp', fs: 'l', ts: 'r', fo: -7, to_: 3, kind: 'data', flow: true, label: 'TX → GPIO16' },
    { from: 'esp', to: 'gps', fs: 'r', ts: 'l', fo: 23, to_: 13, kind: 'unused', label: 'GPIO17 → RX', ly: 266 },
    { from: 'rail', to: 'esp', fs: 't', ts: 'b', fo: 0, kind: 'power', label: 'VIN' },
    { from: 'rail', to: 'buck', fs: 'r', ts: 'l', fo: 0, via: [[765, 432], [765, 358]], kind: 'power', label: '5 V' },
    { from: 'buck', to: 'gps', fs: 't', ts: 'b', kind: 'power', label: '3.3 V' },
    { from: 'rail', to: 'modem', fs: 'b', ts: 'r', fo: 160, via: [[650, 470], [1025, 470], [1025, 75]], kind: 'power', label: '5 V', lx: 1025, ly: 280 },
    { from: 'rail', to: 'ledR', fs: 'l', ts: 'b', via: [[135, 432]], kind: 'power', label: 'R3 1 kΩ' },
  ],
}

export const powerDiagram = {
  width: 1000, height: 410,
  legend: [{ kind: 'power', label: 'Power path' }],
  nodes: [
    N('bus', 20, 40, 150, 56, 'Vehicle 5 V USB', '5 V input', 'ext', 'A 5 V USB socket in the vehicle (in the original setup, the bus USB charging socket).'),
    N('usbc', 215, 40, 150, 56, 'USB-C socket', '2-pin, power only', '', 'Panel-mount USB-C on the left wall.', '#/components/usbc'),
    N('cd42', 410, 40, 180, 56, 'CD42 module', 'charge + 5 V boost', 'power', 'Passes 5 V to the device and charges the LiPo; boosts the battery to 5 V when input power is lost.', '#/components/cd42'),
    N('sw', 640, 40, 150, 56, 'Rocker switch', 'J_SW1', '', '20 mm round SPST rocker between the CD42 output and the 5 V rail.', '#/components/switch'),
    N('bat', 410, 160, 180, 56, 'LiPo 3.7 V', '2000 mAh · J_BAT', '', 'Backup battery in the floor cradle under the PCB.', '#/components/battery'),
    N('rail', 40, 262, 920, 26, '5 V rail (VCC_5V)', '', 'rail', 'Switched 5 V distributed on 1.0–1.5 mm traces.'),
    N('esp', 20, 330, 170, 60, 'ESP32 VIN', 'on-board 3.3 V LDO', 'core', 'The DevKit regulator makes 3.3 V for the ESP32 chip only.', '#/components/esp32'),
    N('modem', 215, 330, 200, 60, 'A7670C modem', 'C1 1000 µF + C2 100 nF', '', 'C1 supplies transmit bursts; C2 filters high-frequency noise.', '#/components/modem'),
    N('led', 440, 330, 130, 60, 'Red LED', 'R3 1 kΩ', '', 'Power indicator.', '#/components/leds'),
    N('buck', 595, 330, 160, 60, 'Buck module', '5 V → 3.3 V', 'power', 'Step-down converter for the GPS.', '#/components/buck'),
    N('gps', 790, 330, 170, 60, 'NEO-6M GPS', '3.3 V', '', 'GPS receiver.', '#/components/gps'),
  ],
  edges: [
    { from: 'bus', to: 'usbc', kind: 'power', flow: true, label: 'USB cable' },
    { from: 'usbc', to: 'cd42', kind: 'power', flow: true, label: 'IN' },
    { from: 'cd42', to: 'sw', kind: 'power', flow: true, label: 'OUT 5 V' },
    { from: 'cd42', to: 'bat', fs: 'b', ts: 't', fo: -30, to_: -30, kind: 'power', label: 'charge', lx: 448 },
    { from: 'bat', to: 'cd42', fs: 't', ts: 'b', fo: 30, to_: 30, kind: 'power', label: 'backup', lx: 572 },
    { from: 'sw', to: 'rail', fs: 'b', ts: 't', fo: 0, to_: 215, kind: 'power', flow: true, label: 'VCC_5V' },
    { from: 'rail', to: 'esp', fs: 'b', ts: 't', fo: -395, kind: 'power' },
    { from: 'rail', to: 'modem', fs: 'b', ts: 't', fo: -185, kind: 'power' },
    { from: 'rail', to: 'led', fs: 'b', ts: 't', fo: 5, kind: 'power' },
    { from: 'rail', to: 'buck', fs: 'b', ts: 't', fo: 175, kind: 'power' },
    { from: 'buck', to: 'gps', kind: 'power', flow: true, label: '3.3 V' },
  ],
}

export const firmwareDiagram = {
  width: 960, height: 600,
  legend: [{ kind: 'data', label: 'Flow' }],
  nodes: [
    N('start', 360, 20, 240, 40, 'Power on · setup()', '', 'terminal', 'Runs once after reset.'),
    N('init', 360, 84, 240, 48, 'Init LEDs + GPS UART2', 'read MAC · device code', '', 'Sets up GPIO12/13, opens UART2 at 9600 baud and reads the factory MAC.'),
    N('gsm', 360, 156, 240, 48, 'initGsm()', 'baud · SIM · LTE · PDP', '', 'Detects the modem baud rate, checks the SIM, waits up to 60 s for registration and activates the data context.'),
    N('loop', 360, 228, 240, 40, 'loop()', '', 'terminal', 'Runs continuously.'),
    N('gpsr', 360, 292, 240, 44, 'Read NMEA', 'TinyGPSPlus', '', 'Feeds every byte from UART2 to the parser; a fix is fresh for 15 s.'),
    N('leds', 360, 360, 240, 44, 'Update status LEDs', 'GPS + network', '', 'Steady, blinking or off patterns from GPS and modem state.'),
    N('ready', 360, 428, 240, 64, 'Modem ready?', '', 'decision', 'gsmReady flag set by initGsm().'),
    N('due', 360, 516, 240, 64, '10 s since last send?', '', 'decision', 'Timer restarts after each send.'),
    N('retry', 40, 436, 220, 48, 'Retry initGsm()', 'every 30 s', '', 'retryGsmIfNeeded() re-runs the modem setup on a 30 s interval.'),
    N('build', 680, 292, 240, 44, 'buildJson()', 'GPS + modem info', '', 'Builds the telemetry JSON with ArduinoJson.'),
    N('post', 680, 360, 240, 44, 'HTTPS POST', '/api/telemetry', 'core', 'postJson(): AT+HTTP sequence with the x-api-key header; three blue flashes on success.', '#/communication'),
    N('cmd', 680, 428, 240, 64, 'Command in reply?', '', 'decision', 'The server reply may carry one queued command.'),
    N('ussd', 680, 516, 240, 48, 'Run USSD', 'result sent right after', '', 'Only commands starting with "ussd:" are executed (AT+CUSD); the result is sent in an immediate follow-up message.'),
  ],
  edges: [
    { from: 'start', to: 'init', kind: 'data' },
    { from: 'init', to: 'gsm', kind: 'data' },
    { from: 'gsm', to: 'loop', kind: 'data' },
    { from: 'loop', to: 'gpsr', kind: 'data' },
    { from: 'gpsr', to: 'leds', kind: 'data' },
    { from: 'leds', to: 'ready', kind: 'data' },
    { from: 'ready', to: 'retry', fs: 'l', ts: 'r', kind: 'data', label: 'no' },
    { from: 'retry', to: 'loop', fs: 't', ts: 'l', fo: 0, to_: 8, via: [[150, 256]], kind: 'data' },
    { from: 'ready', to: 'due', kind: 'data', label: 'yes' },
    { from: 'due', to: 'loop', fs: 'l', ts: 'l', to_: -8, via: [[20, 548], [20, 240]], kind: 'data', label: 'no', lx: 40, ly: 400 },
    { from: 'due', to: 'build', fs: 'r', ts: 'l', via: [[640, 548], [640, 314]], kind: 'data', label: 'yes', lx: 660, ly: 440 },
    { from: 'build', to: 'post', kind: 'data', flow: true },
    { from: 'post', to: 'cmd', kind: 'data' },
    { from: 'cmd', to: 'ussd', kind: 'data', label: 'yes' },
    { from: 'cmd', to: 'loop', fs: 'r', ts: 'r', via: [[945, 460], [945, 248]], kind: 'data', label: 'no', lx: 925, ly: 360 },
    { from: 'ussd', to: 'loop', fs: 'r', ts: 'r', via: [[945, 540], [945, 248]], kind: 'data' },
  ],
}

export const sequence = {
  lanes: [{ id: 'esp', label: 'ESP32' }, { id: 'modem', label: 'A7670C' }, { id: 'srv', label: 'Server' }],
  messages: [
    { from: 'esp', to: 'modem', label: 'AT+HTTPINIT' },
    { from: 'esp', to: 'modem', label: 'AT+HTTPPARA CID · REDIR=0 · SSLCFG' },
    { from: 'esp', to: 'modem', label: 'AT+HTTPPARA URL · CONTENT · USERDATA' },
    { from: 'esp', to: 'modem', label: 'AT+HTTPDATA → JSON body' },
    { from: 'esp', to: 'modem', label: 'AT+HTTPACTION=1' },
    { from: 'modem', to: 'srv', label: 'TLS · POST /api/telemetry (x-api-key)' },
    { from: 'srv', to: 'modem', label: '200 { status: ok, pending_command }', reply: true },
    { from: 'modem', to: 'esp', label: '+HTTPACTION: 1,200,<len>', reply: true },
    { from: 'esp', to: 'modem', label: 'AT+HTTPREAD' },
    { from: 'modem', to: 'esp', label: 'reply body (JSON)', reply: true },
    { from: 'esp', to: 'modem', label: 'AT+HTTPTERM' },
  ],
}

// ── MindoGo platform ─────────────────────────────────────────
export const platformDiagram = {
  width: 940, height: 470,
  legend: [{ kind: 'data', label: 'Data flow' }],
  nodes: [
    N('tracker', 30, 40, 200, 56, 'Tracking devices', 'buses · jeepneys · vans', 'core', 'GPS/LTE units are required for buses and modern jeepneys, and optional for traditional jeepneys and vans. They send location about every 10 s.', '#/components'),
    N('driver', 30, 150, 200, 56, 'Driver app', 'phone GPS · tricycles · traditional jeepneys · vans', '', 'Phone GPS for tricycles and for traditional jeepneys or vans without a device, while the driver is on duty.', '#/system/components'),
    N('commuter', 30, 260, 200, 56, 'Commuter app', 'live map · Flutter', '', 'Shows vehicles on a live map with route, details and last-update time.', '#/system/components'),
    N('provider', 30, 390, 200, 56, 'Operator & admin web', 'devices · routes', '', 'Register devices, link them to vehicles, manage routes, watch offline devices.', '#/system/components'),
    N('ingest', 400, 40, 220, 56, 'Device endpoint', 'HTTPS · device keys', 'server', 'Receives device reports, checks each device key, validates the data.', '#/security/device'),
    N('api', 400, 150, 220, 296, 'MindoGo backend', 'locations · vehicles · live updates', 'server', 'Puts device and phone locations into one format, links them to vehicles, marks online/offline, and pushes live updates.', '#/techstack/stack'),
    N('db', 720, 150, 200, 76, 'PostgreSQL + PostGIS', 'vehicles · locations', 'server', 'Vehicles, devices, routes, latest locations and short history.', '#/techstack/stack'),
    N('jobs', 720, 270, 200, 56, 'Offline check', 'every minute', 'server', 'Marks a vehicle offline after 3 minutes without a location and alerts the operator.'),
    N('maps', 720, 390, 200, 56, 'Maps', 'Mapbox', 'ext', 'Map tiles loaded by the apps.', '#/techstack/stack'),
  ],
  edges: [
    { from: 'tracker', to: 'ingest', kind: 'data', flow: true, label: 'HTTPS · every 10 s' },
    { from: 'ingest', to: 'api', fs: 'b', ts: 't', kind: 'data', flow: true, label: 'validated' },
    { from: 'driver', to: 'api', fs: 'r', ts: 'l', to_: -120, kind: 'data', flow: true, label: 'phone GPS' },
    { from: 'api', to: 'commuter', fs: 'l', ts: 'r', fo: -10, kind: 'data', flow: true, label: 'live updates' },
    { from: 'provider', to: 'api', fs: 'r', ts: 'l', to_: 120, kind: 'data', bidir: true, label: 'HTTPS' },
    { from: 'api', to: 'db', fs: 'r', ts: 'l', fo: -110, kind: 'data', bidir: true, label: 'SQL' },
    { from: 'db', to: 'jobs', kind: 'data', bidir: true },
  ],
}

export const trackingSequence = {
  lanes: [{ id: 'dev', label: 'Tracking device' }, { id: 'api', label: 'MindoGo backend' }, { id: 'app', label: 'Commuter app' }],
  messages: [
    { from: 'app', to: 'api', label: 'open map · subscribe to area' },
    { from: 'dev', to: 'api', label: 'HTTPS POST location (device key)' },
    { from: 'api', to: 'dev', label: '200 ok', reply: true },
    { from: 'api', to: 'app', label: 'vehicle moved · new position' },
    { from: 'dev', to: 'api', label: 'next location (≈ 10 s later)' },
    { from: 'api', to: 'app', label: 'vehicle moved · new position' },
    { from: 'api', to: 'app', label: 'no report for 3 min → vehicle offline' },
  ],
}
