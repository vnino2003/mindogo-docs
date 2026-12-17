// Single source of facts about the reused GPS/LTE tracking prototype, for every page, the search index,
// the BOM and the 3D explorer. The hardware was built for an earlier bus-tracking project and is reused as
// a MindoGo prototype. Its bus-specific settings are prototype history, not a MindoGo integration.
// Sources (legacy file names, kept as evidence): firmware bus_passenger_counter.ino, carrier PCB fabrication
// files (acha_pcb.zip: Gerbers + FlyingProbeTesting.json netlist), casing model (natsgo_casing.scad + 03.stl),
// device photos, device manual and team confirmation. The firmware and backend sources are NOT in this
// repository; their behaviour is taken from the earlier project's documentation.
// `source` says where a fact comes from; `verify` marks what still needs a check on a built unit.

export const meta = {
  name: 'MindoGo tracking prototype',
  model: 'GPS/LTE tracking prototype',
  legacyModel: 'BPC-100',
  unit: 'DEVICE-03',
  title: 'MindoGo GPS/LTE tracking prototype',
  tagline: 'GPS + 4G LTE tracking unit for MindoGo vehicles',
}

export const overview = {
  summary:
    'The tracking device is a GPS and 4G LTE unit. It reads its position from GPS satellites and sends it to the ' +
    'server about every 10 seconds. It was first built for a bus-tracking project and is reused as the MindoGo prototype.',
  stats: [
    { value: '≈10 s', label: 'Position update interval' },
    { value: '4G LTE', label: 'Cat-1 uplink, 2G fallback' },
    { value: '2000 mAh', label: 'LiPo backup battery' },
    { value: '145 × 80 × 48', label: 'Enclosure, mm' },
  ],
  features: [
    { title: 'Location', text: 'u-blox NEO-6M receiver with an external active GPS antenna; a fix is used only while it is less than 15 s old.' },
    { title: 'Connectivity', text: 'SIMCom A7670C LTE Cat-1 modem with its own HTTPS client, a GOMO prepaid SIM and an external SMA antenna.' },
    { title: 'Power', text: 'Runs from a 5 V USB source in the vehicle through a CD42 charge/boost module; the LiPo keeps it running if that power drops.' },
    { title: 'Status at a glance', text: 'Three front LEDs show power, GPS fix and network state without opening the case.' },
    { title: 'Remote command', text: 'The server reply can carry a one-time USSD command (SIM balance check) queued by an admin.' },
    { title: 'Custom hardware', text: 'A 2-layer carrier PCB and a parametric 3D-printed PETG enclosure designed by the team.' },
  ],
  facts: [
    ['Controller', 'ESP32 DevKit V1 (30-pin)'],
    ['Positioning', 'u-blox NEO-6M GPS receiver'],
    ['Network', 'SIMCom A7670C 4G LTE Cat-1, GOMO SIM'],
    ['Power', '5 V USB → CD42 module, 3.7 V 2000 mAh LiPo backup'],
    ['Update interval', '≈ 10 s (plus send time)'],
    ['Server', 'HTTPS POST to /api/telemetry'],
    ['Enclosure', '3D-printed PETG, 145 × 80 × 48 mm'],
  ],
}

// ── Components ──────────────────────────────────────────────────────────
// category: compute | comms | positioning | power | passive | interface | mechanical
export const categories = {
  compute: 'Compute',
  comms: 'Communication',
  positioning: 'Positioning',
  power: 'Power',
  passive: 'Passive',
  interface: 'Interface',
  mechanical: 'Mechanical',
}

export const components = [
  {
    id: 'esp32', name: 'ESP32 DevKit V1 (30-pin)', category: 'compute', qty: 1, ref: 'U1 / U2 headers',
    model: 'Espressif ESP32-WROOM-32 on a DOIT-style DevKit V1', voltage: '5 V on VIN (on-board 3.3 V regulator)', iface: 'UART1, UART2, GPIO',
    role: 'Main controller. Reads the GPS, builds the telemetry message, drives the LTE modem with AT commands and controls the status LEDs.',
    specs: ['Dual-core Xtensa LX6, up to 240 MHz', '520 KB SRAM, 4 MB flash (typical)', 'Factory MAC address used as device ID (esp32_id)', 'Wi-Fi / Bluetooth on chip — not used'],
    connects: 'UART1 → A7670C (GPIO5 RX, GPIO18 TX) · UART2 → NEO-6M (GPIO16 RX, GPIO17 TX) · GPIO12 / GPIO13 → LEDs',
    datasheet: 'https://www.espressif.com/sites/default/files/documentation/esp32_datasheet_en.pdf',
    source: 'Firmware, PCB netlist, photos',
  },
  {
    id: 'modem', name: 'SIMCom A7670C LTE module', category: 'comms', qty: 1, ref: 'H1',
    model: 'SIMCom A7670C on a breakout board', voltage: '5 V (breakout VIN)', iface: 'UART (AT commands), 115200 baud',
    role: 'Sends the data to the server over 4G LTE (falls back to 2G). Its built-in HTTPS client does the encrypted upload.',
    specs: ['LTE Cat-1 with GSM fallback', 'Built-in HTTP(S) client; HTTPS on SSL profile 0 (modem default settings)', 'GOMO prepaid nano-SIM, APN gomo.ph', 'Short current bursts up to ≈ 2 A when transmitting'],
    connects: '5 V rail with C1 (1000 µF) + C2 (100 nF) · TX/RX to ESP32 · LTE antenna via IPEX → SMA',
    datasheet: null, datasheetNote: 'SIMCom A7670 Series Hardware Design / AT Command Manual',
    source: 'Firmware, PCB netlist, photos',
  },
  {
    id: 'gps', name: 'u-blox NEO-6M GPS module', category: 'positioning', qty: 1, ref: 'J_GPS',
    model: 'u-blox NEO-6M on a GPS breakout board', voltage: '3.3 V from the buck module', iface: 'UART NMEA, 9600 baud',
    role: 'Finds the vehicle position, speed and altitude from GPS satellites.',
    specs: ['50-channel GPS receiver', 'NMEA sentences at 9600 baud, 1 Hz', '≈ 2.5 m horizontal accuracy (open sky)', 'Cold start ≈ 27 s, hot start ≈ 1 s'],
    connects: '3.3 V from the buck module · TX/RX to ESP32 · external active antenna (SMA jack in the right wall, u.FL pigtail to the board)',
    datasheet: 'https://www.u-blox.com/en/product/neo-6-series',
    source: 'Firmware, PCB netlist, photos',
  },
  {
    id: 'cd42', name: 'CD42 charge / boost module', category: 'power', qty: 1, ref: 'CD42_BAT, CD42_OUT_5V',
    model: 'Generic single-cell Li-ion charge + 5 V boost board (black, USB-C input marked VIN)', voltage: 'In 5 V · Batt 3.7 V · Out 5 V', iface: 'Soldered onto the CD42 pads of the PCB',
    role: 'Takes the 5 V input, charges the battery, and outputs a steady 5 V. When input power drops, it keeps the device running from the battery.',
    specs: ['Mounted on top of the carrier PCB at the back-left corner, over the CD42_OUT_5V and CD42_BAT pads', 'Input: 5 V from the panel USB-C socket, wired to its VIN pads', 'Output: 5 V to the device (through the switch)', 'Charges and protects the LiPo (module feature)'],
    connects: 'USB-C input socket · LiPo (via J_BAT / CD42_BAT) · rocker switch → 5 V rail',
    source: 'PCB netlist, photos, team',
  },
  {
    id: 'battery', name: '3.7 V 2000 mAh LiPo battery', category: 'power', qty: 1, ref: 'J_BAT',
    model: 'Lithium-polymer pouch cell, 53 × 35 × 10 mm', voltage: '3.7 V nominal, 4.2 V full', iface: '2-wire to J_BAT',
    role: 'Backup power so tracking continues during short power cuts or when the vehicle is switched off.',
    specs: ['2000 mAh ≈ 7.4 Wh', 'Sits in a printed cradle on the case floor, under the PCB'],
    connects: 'J_BAT connector → CD42 battery terminals',
    source: 'Casing model, PCB netlist, team',
  },
  {
    id: 'buck', name: 'DC-DC 3 A buck step-down module', category: 'power', qty: 1, ref: 'J_in, J_out',
    model: 'Generic adjustable buck converter, set to 3.3 V', voltage: 'In 5 V · Out 3.3 V', iface: 'Soldered to PCB pads',
    role: 'Lowers the 5 V rail to 3.3 V for the GPS module.',
    specs: ['Rated 3 A; the GPS needs only ≈ 50 mA', 'High efficiency, little heat'],
    connects: 'J_in (5 V) / J_in1 (GND) → J_out (3.3 V) / J_out1 (GND) → NEO-6M',
    verify: 'Exact module model (marking on the converter chip)',
    source: 'PCB netlist, team',
  },
  {
    id: 'usbc', name: 'USB-C power socket', category: 'interface', qty: 1, ref: '—',
    model: 'USB-C female panel socket, 2-pin, with an oval black flange', voltage: '5 V', iface: 'Power only, no data',
    role: 'Power and charging input. A USB cable runs from the vehicle\'s 5 V USB socket to this port.',
    specs: ['Left wall of the casing (9.3 × 8.3 mm cutout)', 'Oval flange outside the wall; the back of the socket is wrapped in insulating tape'],
    connects: 'Two wires (5 V, GND) to the CD42 VIN input',
    source: 'Casing model, photos',
  },
  {
    id: 'switch', name: 'Rocker switch (ON / OFF)', category: 'interface', qty: 1, ref: 'J_SW1',
    model: 'Round rocker switch, 20 mm, SPST, 2-pin, snap-in (sold as DC 12–24 V 20 A)', voltage: '5 V switched', iface: 'Spade crimps to J_SW1',
    role: 'Turns the device on and off. It sits between the CD42 output and the 5 V rail, so it cuts power to all electronics.',
    specs: ['I = on, O = off', 'Front wall, in the switch extension', 'Two spade terminals with insulated crimps (clear sleeves), red and black wires'],
    connects: 'CD42_OUT_5V → J_SW1 → VCC_5V',
    source: 'Casing model, PCB netlist, photos',
  },
  {
    id: 'c1', name: 'C1 — 1000 µF electrolytic capacitor', category: 'passive', qty: 1, ref: 'C1',
    model: 'Polarized, radial, 3.5 mm lead pitch', voltage: '5 V rail', iface: '—',
    role: 'Charge reservoir for the LTE modem. It supplies the short current bursts when the modem transmits, so the 5 V rail does not dip and reset the device.',
    specs: ['+ lead on 5 V, − lead on GND (silkscreen "+")', 'Placed next to the modem header H1'],
    connects: 'VCC_5V ↔ GND at the A7670C',
    verify: 'Voltage rating printed on the capacitor (should be ≥ 10 V)',
    source: 'PCB silkscreen, team',
  },
  {
    id: 'c2', name: 'C2 — 100 nF ceramic capacitor', category: 'passive', qty: 1, ref: 'C_LTE_100nF',
    model: 'Ceramic, 2.54 mm pitch', voltage: '5 V rail', iface: '—',
    role: 'Filters fast, high-frequency noise on the modem supply that the large capacitor cannot catch.',
    specs: ['Non-polarized', 'Value named on the PCB footprint'],
    connects: 'VCC_5V ↔ GND at the A7670C',
    source: 'PCB netlist, team',
  },
  {
    id: 'resistors', name: 'R3, R4, R5 — 1 kΩ resistors', category: 'passive', qty: 3, ref: 'R3, R4, R5',
    model: 'Axial, ¼ W', voltage: '—', iface: '—',
    role: 'Limit the current through each status LED.',
    specs: ['R3: 5 V → red LED (≈ 3 mA)', 'R4: GPIO12 → green LED (≈ 1.2 mA)', 'R5: GPIO13 → blue LED (≈ 0.3 mA)'],
    connects: 'Between the driver and each LED connector',
    source: 'PCB netlist, team',
  },
  {
    id: 'leds', name: 'Status LEDs (red, green, blue)', category: 'interface', qty: 3, ref: 'J_PWR_LED, J_GPS_LED, J_NET_LED',
    model: '5 mm LEDs in the front wall', voltage: '5 V / 3.3 V GPIO via 1 kΩ', iface: 'GPIO12, GPIO13',
    role: 'Show power, GPS and network status at a glance.',
    specs: ['Red: power', 'Green: GPS', 'Blue: LTE / network'],
    connects: 'Wired to J_PWR_LED, J_GPS_LED, J_NET_LED',
    source: 'Firmware, casing model, PCB netlist, photos',
  },
  {
    id: 'antennas', name: 'Antennas (LTE + GPS)', category: 'comms', qty: 2, ref: '—',
    model: 'LTE rubber-duck antenna on SMA; external active GPS antenna (puck)', voltage: '—', iface: 'IPEX / u.FL coax',
    role: 'The LTE antenna carries the mobile data signal; the GPS antenna receives satellite signals from outside the case.',
    specs: ['LTE: SMA female jack on the right wall, antenna mounted outside; an IPEX pigtail runs inside from the modem', 'GPS: external active antenna, black square puck with a long black coax cable ending in a gold SMA plug. It is mounted the same way as the LTE antenna: an SMA female jack sits in a hole drilled by hand in the right wall, near the front and below the PCB; the antenna plug screws on outside and a u.FL pigtail runs inside to the NEO-6M. The extra length of the long antenna cable is kept coiled outside the case', 'The internal antenna cradle in the case model is not used'],
    connects: 'IPEX/u.FL connectors on the A7670C and NEO-6M boards',
    verify: 'Exact height of the GPS jack (shown at the LTE jack height, 13 mm above the floor)',
    source: 'Thesis, photos, casing model',
  },
  {
    id: 'pcb', name: 'Carrier PCB', category: 'mechanical', qty: 1, ref: '—',
    model: 'Custom 2-layer board, 100 × 65 mm (EasyEDA Pro)', voltage: '—', iface: '—',
    role: 'Connects all modules: headers for the ESP32, modem and GPS; pads for the CD42, buck converter, battery, switch and LEDs.',
    specs: ['Through-hole parts only', '1.0–1.5 mm power traces, ground pour on both layers', '4 × Ø3.2 mm mounting holes'],
    connects: 'Mounted on four 18 mm standoffs with M3 screws',
    source: 'PCB fabrication files',
  },
  {
    id: 'enclosure', name: 'Enclosure (shell + lid)', category: 'mechanical', qty: 1, ref: '—',
    model: '3D-printed PETG, parametric OpenSCAD model', voltage: '—', iface: '—',
    role: 'Holds and protects the electronics; carries the USB-C port, switch, LEDs and antenna jack.',
    specs: ['145 × 80 × 48 mm outside', '2.8 mm walls, 5 mm corner radius', 'Lid fixed with 4 M3 screws'],
    connects: '—',
    source: 'Casing model (OpenSCAD source, 03.stl)',
  },
]

export const componentById = Object.fromEntries(components.map(c => [c.id, c]))

// ── Behaviour ───────────────────────────────────────────────────────────
export const ledStates = [
  { led: 'Red (power)', color: '#ef4444', pattern: 'Steady on', meaning: 'Device is switched on and powered.' },
  { led: 'Green (GPS)', color: '#22c55e', pattern: 'Steady on', meaning: 'GPS location found and fresh (normal).' },
  { led: 'Green (GPS)', color: '#22c55e', pattern: 'Fast blink (≈ 2× / s)', meaning: 'GPS working, searching for satellites.' },
  { led: 'Green (GPS)', color: '#22c55e', pattern: 'Slow blink (≈ every 1.5 s)', meaning: 'No data from the GPS module.' },
  { led: 'Blue (LTE)', color: '#3b82f6', pattern: 'Steady on', meaning: 'Connected to the mobile network (normal).' },
  { led: 'Blue (LTE)', color: '#3b82f6', pattern: 'Rapid flicker', meaning: 'Connecting, or sending data to the server.' },
  { led: 'Blue (LTE)', color: '#3b82f6', pattern: 'Three quick flashes', meaning: 'Location sent successfully.' },
  { led: 'Blue (LTE)', color: '#3b82f6', pattern: 'Off', meaning: 'No network; retries automatically every 30 s.' },
]

export const workflow = [
  { title: 'Power on', text: 'The CD42 supplies 5 V and the red light turns on. The ESP32 starts, sets up the LED pins and opens the GPS serial port. It reads its factory MAC address and its device code (for example DEV-03).' },
  { title: 'Connect to the network', text: 'The ESP32 wakes the A7670C, detects its baud rate, checks the SIM, waits up to 60 s for LTE registration and activates a data connection on the GOMO APN. The blue light flickers, then stays on.' },
  { title: 'Read the GPS', text: 'NMEA sentences from the NEO-6M are parsed continuously. A position counts as fresh only if it is less than 15 s old. The green light blinks until a fix is found.' },
  { title: 'Build the message', text: 'Every 10 s the ESP32 builds a JSON message with the device ID, GPS status, latitude, longitude, speed, altitude, satellites, signal strength and SIM information.' },
  { title: 'Send over HTTPS', text: 'The modem posts the message over HTTPS to the server set in the firmware, with the device API key in a request header. On success the blue light flashes three times.' },
  { title: 'Handle the reply', text: 'The server reply can carry a one-time command (pending_command), such as a SIM balance check over USSD. The device runs it and sends the result in an immediate follow-up message.' },
  { title: 'Recover', text: 'If the modem or network fails, the device retries every 30 s. If no message reaches the server for 3 minutes, the server marks the device offline and alerts the admin.' },
]

export const gpsStates = [
  ['connected', 'Fresh fix (less than 15 s old)', 'Real coordinates, speed, altitude, HDOP, satellites'],
  ['searching', 'GPS data is arriving but there is no fresh fix', 'Coordinates sent as 0 (ignored by the server)'],
  ['disconnected', 'No data from the GPS module for 5 s', 'Coordinates sent as 0 (ignored by the server)'],
]

export const payload = [
  ['device_code', 'string', 'Label set in firmware, e.g. DEV-03'],
  ['esp32_id', 'MAC', 'ESP32 factory MAC address (xx:xx:xx:xx:xx:xx)'],
  ['gps_status', 'enum', 'connected / searching / disconnected'],
  ['lat, lng', 'number', 'Position in decimal degrees'],
  ['speed_kmh, altitude_m', 'number', 'Speed and altitude from GPS'],
  ['hdop, satellites, gps_fix_age_ms', 'number', 'GPS quality indicators'],
  ['signal_rssi', 'number', 'Mobile signal strength in dBm'],
  ['sim_apn, sim_iccid, modem_imei, sim_operator', 'string', 'SIM and modem identity'],
  ['command_result', 'string', 'Result of the last remote command (if any)'],
  ['sms_inbox', 'array', 'SMS received on the SIM since the last message (if any)'],
]

export const httpSequence = [
  { cmd: 'AT+HTTPINIT', note: 'Start the modem HTTP service' },
  { cmd: 'AT+HTTPPARA="CID",1 · "REDIR",0', note: 'Use PDP context 1; refuse redirects' },
  { cmd: 'AT+HTTPPARA="SSLCFG",0', note: 'Attach SSL profile 0 for https:// URLs (modem default TLS settings)' },
  { cmd: 'AT+HTTPPARA="URL" · "CONTENT"', note: 'Server URL and application/json content type' },
  { cmd: 'AT+HTTPPARA="USERDATA"', note: 'Adds the x-api-key request header' },
  { cmd: 'AT+HTTPDATA=<len>,10000', note: 'Uploads the JSON body to the modem' },
  { cmd: 'AT+HTTPACTION=1', note: 'POST; modem returns status code and length' },
  { cmd: 'AT+HTTPREAD', note: 'Reads the reply (may contain a command)' },
  { cmd: 'AT+HTTPTERM', note: 'Closes the HTTP service' },
]

export const protocols = [
  ['GPS → ESP32', 'UART2, NMEA 0183', '9600 baud, 1 Hz sentences', 'GPIO16 RX / GPIO17 TX'],
  ['ESP32 ↔ A7670C', 'UART1, AT commands', '115200 baud (auto-detected)', 'GPIO5 RX / GPIO18 TX'],
  ['A7670C ↔ network', 'LTE Cat-1 (GSM fallback)', 'GOMO SIM, APN gomo.ph', 'SMA antenna'],
  ['Device → server', 'HTTPS POST (modem TLS, no certificate check), JSON', 'Every ≈ 10 s', '/api/telemetry, x-api-key header'],
  ['Server → device', 'HTTPS response, JSON', 'Per request', '{ status, pending_command }'],
  ['Remote command', 'USSD (AT+CUSD)', 'On demand', 'Result returned in the next message'],
  ['Debug', 'USB serial', '115200 baud', 'ESP32 USB port'],
]

// ── Power ───────────────────────────────────────────────────────────────
export const power = {
  modes: [
    { title: 'Input power present', text: 'The vehicle\'s 5 V USB socket supplies the device. The CD42 powers the device and charges the battery at the same time.' },
    { title: 'Input power lost', text: 'The CD42 switches to the LiPo and boosts it to 5 V. The device keeps tracking without restarting. Estimated runtime ≈ 4–5 hours (not yet measured).' },
    { title: 'Switched off', text: 'The rocker switch cuts the 5 V rail, so all electronics turn off. The battery stays connected to the CD42 behind the switch.' },
  ],
  rails: [
    ['5 V (switched)', 'CD42 output through the rocker switch', 'ESP32 VIN, A7670C modem (with C1 + C2), buck converter input, red LED'],
    ['3.3 V (ESP32)', 'ESP32 on-board regulator', 'ESP32 chip only'],
    ['3.3 V (GPS)', 'DC-DC buck module', 'NEO-6M GPS module'],
    ['Battery 3.7 V', 'LiPo', 'CD42 only'],
  ],
  budget: [
    ['ESP32 (Wi-Fi off)', '40–70 mA @ 3.3 V', '—'],
    ['NEO-6M + antenna', '≈ 30–50 mA @ 5 V (through the buck)', '—'],
    ['A7670C modem', '20–30 mA idle · 300–600 mA sending', 'up to ≈ 2 A (2G bursts)'],
    ['LEDs', '≈ 4.5 mA total', '—'],
    ['Whole device', '≈ 1–1.5 W average at 5 V', '—'],
  ],
}

// ── Wiring ──────────────────────────────────────────────────────────────
export const pins = [
  ['VIN', '5 V rail', 'Power input (after the switch)'],
  ['GND', 'Ground', 'Common ground'],
  ['GPIO5 (RX1)', 'A7670C TX', 'Modem → ESP32 data'],
  ['GPIO18 (TX1)', 'A7670C RX', 'ESP32 → modem data'],
  ['GPIO16 (RX2)', 'NEO-6M TX', 'GPS → ESP32 data'],
  ['GPIO17 (TX2)', 'NEO-6M RX', 'ESP32 → GPS (not used by firmware)'],
  ['GPIO12', 'R4 → green LED', 'GPS status light'],
  ['GPIO13', 'R5 → blue LED', 'Network status light'],
  ['USB port', 'Computer', 'Programming and debug log (115200 baud)'],
]

export const connectors = [
  ['H1', 'A7670C modem', '1: 5 V · 2: GND · 3: TX · 4: RX'],
  ['J_GPS', 'NEO-6M GPS', '1: GND · 2: TX · 3: RX · 4: 3.3 V'],
  ['J_in / J_in1', 'Buck input', '5 V · GND'],
  ['J_out / J_out1', 'Buck output', '3.3 V · GND'],
  ['CD42_OUT_5V', 'CD42 output', 'GND · +5 V'],
  ['CD42_BAT', 'CD42 battery side', 'GND · BAT+'],
  ['J_BAT', 'LiPo battery', 'BAT+ · GND'],
  ['J_SW1', 'Rocker switch', '5 V from CD42 · 5 V to rail'],
  ['J_PWR_LED / J_GPS_LED / J_NET_LED', 'Status LEDs', 'GND (cathode) · anode via 1 kΩ'],
]

export const nets = [
  ['VCC_5V', 'J_SW1.2, ESP32 VIN, H1.1, C1+, C2, buck IN+, R3', 'Switched 5 V rail'],
  ['VCC_3V3', 'Buck OUT+, J_GPS.4', '3.3 V for the GPS'],
  ['BAT_PLUS', 'J_BAT.1, CD42_BAT.2', 'Battery positive'],
  ['NET_1', 'CD42_OUT_5V.2, J_SW1.1', 'CD42 output to switch'],
  ['LTE_TX / LTE_RX', 'H1.3 ↔ GPIO5, H1.4 ↔ GPIO18', 'Modem UART'],
  ['GPS_TX / GPS_RX', 'J_GPS.2 ↔ GPIO16, J_GPS.3 ↔ GPIO17', 'GPS UART'],
  ['GND', 'All modules, C1−, C2, LED cathodes', 'Common ground, poured on both layers'],
]

export const pcbFacts = [
  ['Size', '100.0 × 65.0 mm, 2 layers'],
  ['Design tool', 'EasyEDA Pro (fabrication export)'],
  ['Mounting', '4 × Ø3.2 mm holes, 4.5 mm from each edge'],
  ['Traces', '0.2–0.25 mm signal, 1.0–1.5 mm power'],
  ['Copper', 'Ground pour on both layers'],
  ['Parts', 'Through-hole only: headers, pads, axial resistors, radial capacitors'],
  ['Protection', 'None on board (no fuse, TVS or reverse-polarity diode)'],
]

// ── Firmware ────────────────────────────────────────────────────────────
export const firmware = {
  facts: [
    ['Language', 'C++ (Arduino framework for ESP32)'],
    ['Main file', 'bus_passenger_counter/bus_passenger_counter.ino (legacy name; source not in this repository)'],
    ['Libraries', 'TinyGPSPlus (GPS), ArduinoJson (messages), TinyGSM (modem)'],
    ['Per-unit settings', 'secrets.h: device code, APN, server host/URL, API key (not committed to git)'],
    ['Test sketch', 'gsm_https_test/gsm_https_test.ino — checks HTTP and HTTPS through the modem'],
  ],
  timings: [
    ['Telemetry interval', '10 s (timer restarts after each send)'],
    ['Network retry', '30 s'],
    ['GPS "no data" timeout', '5 s'],
    ['GPS fix considered fresh', '15 s'],
    ['Network registration wait', 'up to 60 s'],
    ['Server offline threshold', '3 min (180 s)'],
  ],
}

// ── Enclosure ───────────────────────────────────────────────────────────
export const enclosure = [
  ['Outer size', '145 × 80 × 48 mm (115 mm body + 30 mm switch extension)'],
  ['Shell / lid', '40 mm body + 8 mm lid'],
  ['Material / print', 'PETG, 0.2 mm layers, 25 % gyroid, 3 walls, no supports'],
  ['Walls', '2.8 mm, 5 mm corner radius'],
  ['PCB mounting', '4 standoffs, 18 mm tall, 12 mm from the edges, M3 self-tapping'],
  ['Battery cradle', '53 × 35 × 10 mm pocket on the floor under the PCB'],
  ['GPS antenna cradle', '29 × 32 × 9 mm floor pocket (in the design, not used: the built units have an external antenna)'],
  ['GPS antenna hole', 'Right wall near the front, below the PCB; drilled by hand after printing for the GPS SMA jack; not in the CAD file'],
  ['USB-C port', 'Left wall, 9.3 × 8.3 mm cutout'],
  ['Power switch', 'Front wall, Ø20 mm hole in the extension for the round rocker'],
  ['Status LEDs', 'Front wall, 3 × Ø5 mm holes at 27 mm height'],
  ['LTE antenna', 'Right wall, Ø6.5 mm hole for the SMA jack, 13 mm above the floor'],
  ['Lid', '4 M3 screws into corner bosses; embossed with the unit number (DEVICE-0x)'],
  ['Model files', 'OpenSCAD casing source and print files 01/03/04/05.stl (legacy file names under Limitations → Sources)'],
]

// ── Specifications ──────────────────────────────────────────────────────
export const specs = [
  { group: 'General', rows: [['Device', 'MindoGo GPS/LTE tracking device (prototype)'], ['Function', 'Real-time GPS position telemetry over 4G LTE'], ['Units', 'DEVICE-01, 03, 04, 05 (print files)'], ['Installation', 'Inside the vehicle, powered from a 5 V USB socket']] },
  { group: 'Physical', rows: [['Dimensions', '145 × 80 × 48 mm'], ['Enclosure', 'PETG, 3D-printed, 2.8 mm walls'], ['PCB', '100 × 65 mm, 2-layer'], ['Weight', 'Not measured']] },
  { group: 'Power', rows: [['Input', '5 V via USB-C (power only)'], ['Battery', '3.7 V 2000 mAh LiPo (≈ 7.4 Wh)'], ['Average draw', '≈ 1–1.5 W (estimate)'], ['Backup runtime', '≈ 4–5 h (estimate, not measured)'], ['Switch', '20 mm round SPST rocker on the 5 V rail']] },
  { group: 'Positioning', rows: [['Receiver', 'u-blox NEO-6M, GPS L1'], ['Update', '1 Hz NMEA, 9600 baud'], ['Freshness rule', 'Fix older than 15 s is not used'], ['Antenna', 'External active GPS antenna (u.FL)']] },
  { group: 'Communication', rows: [['Modem', 'SIMCom A7670C, LTE Cat-1 / GSM'], ['SIM', 'GOMO prepaid nano-SIM, APN gomo.ph (prototype configuration)'], ['Protocol', 'HTTPS POST (modem TLS, server certificate not verified), JSON'], ['Interval', '≈ 10 s'], ['Antenna', 'External, SMA']] },
  { group: 'Controller & firmware', rows: [['MCU', 'ESP32 (dual-core, 240 MHz)'], ['Framework', 'Arduino-ESP32, C++'], ['Libraries', 'TinyGPSPlus, ArduinoJson, TinyGSM'], ['Programming', 'USB serial, 115200 baud']] },
  { group: 'Environment', rows: [['Operating temperature', 'Not characterized'], ['Ingress protection', 'Not rated (open LED, USB and switch holes)'], ['Vibration', 'Not tested']] },
]

// ── Operations ──────────────────────────────────────────────────────────
export const installation = [
  { title: 'Choose the spot', text: 'Mount the unit inside the vehicle, away from heat sources. Place the external GPS antenna where it can see the sky, with as little metal above it as possible, and route its cable so it is not pinched.' },
  { title: 'Attach the LTE antenna', text: 'Screw the rubber-duck antenna onto the SMA jack on the right wall and stand it upright.' },
  { title: 'Connect power', text: 'Run a USB cable from a 5 V USB source to the USB-C port on the left wall. For vehicles without one, use a fused 12 V → 5 V converter.' },
  { title: 'Switch on', text: 'Flip the rocker switch on the front to I. The red light turns on.' },
  { title: 'Wait for GPS and network', text: 'The blue light flickers, then stays on when the network is connected. The green light stops blinking and stays on once a GPS fix is found (≈ 30 s outdoors from cold).' },
  { title: 'Confirm on the server', text: 'Three quick blue flashes mean a position was delivered. In the admin dashboard, register the device and link it to its vehicle so positions appear on the map.' },
]

export const troubleshooting = [
  { symptom: 'No lights at all', cause: 'No 5 V input, switch off, or battery empty with no input power', action: 'Check the switch is on I, check the USB cable and the vehicle 5 V socket, then leave it on input power to charge.' },
  { symptom: 'Green blinks fast for a long time', cause: 'GPS is working but has no fix', action: 'Check that the external GPS antenna cable is plugged into the NEO-6M u.FL, and place the antenna where it sees open sky with no metal above it. A cold start outdoors takes about 30 s.' },
  { symptom: 'Green blinks slowly', cause: 'No data from the GPS module (5 s timeout)', action: 'Check the GPS module is seated on its header and its antenna cable is connected.' },
  { symptom: 'Blue light stays off', cause: 'No network registration or no data session', action: 'Check the SIM is inserted and has load, and the LTE antenna is attached. The device retries every 30 s.' },
  { symptom: 'Blue flickers but never shows three flashes', cause: 'Network is up but the server rejects or does not answer', action: 'Check the server URL and API key in secrets.h, and that the server is reachable. See the USB serial log.' },
  { symptom: 'Device shown offline on the server', cause: 'No message for 3 minutes', action: 'Check power, lights and signal at the vehicle. An offline flag is also expected when the vehicle is switched off and the battery is empty.' },
  { symptom: 'Unit restarts when the modem transmits', cause: '5 V rail dips during transmit bursts', action: 'Check C1 (1000 µF) is fitted with the right polarity and the USB cable and socket can supply enough current.' },
]

export const limitations = [
  { area: '3D model', text: 'Enclosure and PCB geometry come from the CAD and fabrication files. Module bodies (ESP32 board, A7670C board, GPS board, CD42, buck converter, switch, USB-C socket, GPS antenna) are modelled from photos with typical dimensions; small parts and markings are representative, not a copy of each component. Mounting height on headers is assumed.' },
  { area: '3D model', text: 'Wire routes are approximate: endpoints follow the PCB netlist and photos, the paths between them are illustrative. The hand-drilled GPS jack hole is on the right wall near the front, below the PCB like the LTE jack, as described by the team; its exact height is not recorded.' },
  { area: 'Hardware', text: 'C1 voltage rating, the exact buck converter model and the CD42 output rating are not recorded.' },
  { area: 'Power', text: 'Current draw and battery runtime are datasheet estimates. No measurements are recorded in the project.' },
  { area: 'Testing', text: 'No formal environmental, vibration, temperature or long-duration test records were found in the project files.' },
  { area: 'Vehicles', text: 'Mounting, power and antenna placement on jeepneys and vans still need to be tested.' },
  { area: 'Security', text: 'TLS is used, but the modem does not verify the server certificate. This stays open until certificate validation is configured and tested.' },
  { area: 'Datasheets', text: 'Links are given only where the manufacturer page is known; others are named so they can be looked up.' },
]

// ── Using the device with MindoGo ───────────────────────────────────────
// What changes in the firmware and setup so the existing unit can report to MindoGo.
export const adaptation = [
  ['Server address', 'Point the firmware to the MindoGo server instead of the old test server.'],
  ['Device registration', 'An admin registers the unit in MindoGo and links it to a vehicle.'],
  ['Key', 'Give each unit its own key instead of the shared one.'],
  ['Certificate check', 'Load the server\'s root certificate into the modem and turn on checking.'],
  ['Message format', 'Add the GPS time and a sequence number; stop sending SMS contents.'],
  ['Power and mounting', 'For jeepneys and vans: a fused 12 V to 5 V supply, secure mounting and weather protection.'],
  ['Field test', 'Test GPS fix time, LTE signal, data use and battery time on the actual routes.'],
]
