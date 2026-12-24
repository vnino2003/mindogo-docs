// 3D parts of the PROPOSED V2 tracker, in the V2 case frame (mm, hardware/v2/interface.md):
//   looking at the front: +X right, +Y up, +Z toward the viewer. Origin at the case centre, Z = 0 at its rear face.
// Meshes in public/models/v2/tracker.glb come from the V2 CAD (MECH-B1) and the board export (S-2).
// Module bodies reuse viewer/models.js, the same ones as V1, placed at the S-2 header positions.
//
// accuracy:  'cad'    — from the V2 case CAD
//            'fab'    — from the V2 board files
//            'approx' — estimated size or illustrative route
// Extra primitive types: glb {node, mat}, board {outline, holes, z, t, top, bottom}

const EX = -11.7 // centre between the two ESP32 headers
const Z_TOP = 8.1 // carrier, component side
const Z_MOD = Z_TOP + 11 // underside of the plug-in modules
const glb = (node, mat) => ({ type: 'glb', node, mat })
const M = (name, c, args, rot) => ({ type: 'model', name, c, args, rot })
const F = (n, x, y) => M('femaleHeader', [x, y, Z_TOP], { n })

const OUTLINE = [[-46.5, -22.5], [-46.5, -19.3], [-27.5, -19.3], [-27.5, -0.7], [-46.5, -0.7], [-46.5, 22.5], [-37.5, 22.5], [-37.5, 32.5], [37.5, 32.5], [37.5, 22.5], [45.5, 22.5], [45.5, 16.5], [30.5, 16.5], [30.5, 9.5], [45.5, 9.5], [45.5, -1], [30.5, -1], [30.5, -8], [45.5, -8], [45.5, -22.5], [37.5, -22.5], [37.5, -32.5], [11, -32.5], [11, -30.5], [-11, -30.5], [-11, -32.5], [-37.5, -32.5], [-37.5, -22.5]].reverse()

export const groups = [
  { id: 'enclosure', label: 'Case' },
  { id: 'mount', label: 'Cradle and latch' },
  { id: 'pcb', label: 'Carrier PCB' },
  { id: 'modules', label: 'Modules' },
  { id: 'io', label: 'USB-C and lights' },
  { id: 'antennas', label: 'Antennas' },
  { id: 'wiring', label: 'Wiring' },
  { id: 'fasteners', label: 'Screws' },
]

export const parts = [
  // ── Case ──
  {
    id: 'v2Base', name: 'Case, rear half', group: 'enclosure', accuracy: 'cad', casing: true,
    info: { role: 'Holds the carrier, the USB-C socket and both antenna jacks. Side grooves slide onto the cradle rails.', model: 'Printed, PETG for fit prototypes', section: 'checks' },
    prims: [glb('base', 'casing')], explode: [0, 0, 0],
  },
  {
    id: 'v2Lid', name: 'Case lid', group: 'enclosure', accuracy: 'cad', casing: true, hotspot: true, exterior: true,
    info: { role: 'Front cover with the logo and three light windows. Four screws from the back hold it. No wires are attached to it.', model: 'Printed, 104 × 74 mm front', section: 'return' },
    prims: [glb('lid', 'casing'), glb('green', 'v2Green'), glb('art', 'v2White')], explode: [0, 0, 150], anchor: [14, 22, 32],
  },

  // ── Cradle ──
  {
    id: 'v2Cradle', name: 'Cradle', group: 'mount', accuracy: 'cad', hotspot: true, exterior: true,
    info: { role: 'Stays on the vehicle panel, held by two adhesive strips. The tracker slides down into it.', model: 'Printed, 120 × 100 mm', section: 'return' },
    prims: [glb('cradle', 'v2Cradle')], explode: [0, 0, -58], anchor: [-40, 43, 2],
  },
  {
    id: 'v2Latch', name: 'Release latch', group: 'mount', accuracy: 'cad', hotspot: true, exterior: true,
    info: { role: 'Press it toward the wall to release the tracker, then slide the tracker up.', model: 'Printed, two flexible arms', section: 'return' },
    prims: [glb('latch', 'v2Latch')], explode: [0, -34, -58], anchor: [0, -47.5, 24.5],
  },

  // ── Carrier ──
  {
    id: 'v2Pcb', name: 'V2 carrier PCB', group: 'pcb', accuracy: 'fab', hotspot: true,
    info: { role: 'Holds the plug-in modules and shares out 5 V, ground and the serial connections.', model: '92 × 65 mm, two layers', ref: 'S-2', voltage: '5 V rail, 3.3 V for GPS', section: 'board' },
    prims: [{ type: 'board', outline: OUTLINE, holes: [[-34, 29.5], [34, 29.5], [-34, -29.5], [34, -29.5]], r: 1.6, z: 6.5, t: 1.6, box: [-46.5, -32.5, 92, 65], top: 'models/v2/board-top.webp', bottom: 'models/v2/board-bottom.webp' }],
    explode: [0, 0, 26], anchor: [22, 29.5, Z_TOP],
  },
  {
    id: 'v2Headers', name: 'Module headers and lead connectors', group: 'pcb', accuracy: 'fab',
    info: { role: 'Sockets for the ESP32, modem and GPS, and plugs for the USB-C and light leads.', model: '2.54 mm sockets, JST VH and PH', ref: 'A1, A2, A3, J1, J3', section: 'board' },
    prims: [F(15, EX - 12.7, 0), F(15, EX + 12.7, 0), F(7, 29, -17.3), F(4, 5.95, 11.69), glb('connectors', 'whitePlastic')],
    explode: [0, 0, 26],
  },
  {
    id: 'v2C1', name: 'C1 — 1000 µF electrolytic', group: 'pcb', accuracy: 'fab', hotspot: true,
    info: { role: 'Supplies the modem during transmit bursts. It stands beside the modem VIN and GND pins; + is marked on the board.', model: '1000 µF, 10 V or more', ref: 'C1', voltage: 'Across 5 V and GND', section: 'power' },
    prims: [M('electrolytic', [35.4, -17.6, Z_TOP], { r: 4, h: 15 })], explode: [0, 0, 26], anchor: [35.4, -17.6, 24],
  },
  {
    id: 'v2C2', name: 'C2 — 100 nF ceramic', group: 'pcb', accuracy: 'fab',
    info: { role: 'Filters fast noise at the modem VIN and GND pins.', model: '100 nF ceramic', ref: 'C2', voltage: 'Across 5 V and GND', section: 'power' },
    prims: [glb('c2', 'ceramic')], explode: [0, 0, 26],
  },
  {
    id: 'v2SoftStart', name: 'Soft start and small parts', group: 'pcb', accuracy: 'fab',
    info: { role: 'Limits the current surge into C1 at plug-in. The other resistors set the brightness of the three lights.', model: 'MOSFET, diode, resistors, capacitors', ref: 'Q1, D1, R1–R4, C3–C5', section: 'power' },
    prims: [glb('chips', 'chip'), glb('resistors', 'smdBlack'), glb('caps', 'smdCap')], explode: [0, 0, 26],
  },

  // ── Modules ──
  {
    id: 'v2Esp32', name: 'ESP32 DevKit V1', group: 'modules', accuracy: 'approx', hotspot: true,
    info: { role: 'Reads the GPS, controls the modem and drives the LTE and GSM lights.', model: 'ESP32 DevKit V1, 30-pin. Same board as V1', ref: 'A1', voltage: '5 V to VIN', iface: 'Plug-in headers', section: 'power' },
    prims: [M('esp32', [EX, 0, Z_MOD])], explode: [0, 0, 84], anchor: [EX, 10, 24.5],
  },
  {
    id: 'v2Modem', name: 'SIMCom A7670C LTE modem', group: 'modules', accuracy: 'approx', hotspot: true,
    info: { role: 'Sends position to the server over LTE, with 2G as a fallback.', model: 'A7670C breakout. Same board as V1', ref: 'A2', voltage: '5 V to VIN, header pin 1', iface: 'UART on GPIO 5 and 18', section: 'power' },
    prims: [M('a7670', [16.7, -17.3, Z_MOD], { W: 28, D: 26, pinX: 12.3, pinY: 0 })], explode: [8, -8, 84], anchor: [11, -22, 22.6],
  },
  {
    id: 'v2Gps', name: 'u-blox NEO-6M GPS', group: 'modules', accuracy: 'approx', hotspot: true,
    info: { role: 'Finds the vehicle position from GPS satellites.', model: 'GY-GPS6MV2. Same board as V1', ref: 'A3', voltage: '3.3 V from the buck converter', iface: 'UART on GPIO 16 and 17', section: 'power' },
    prims: [M('neo6m', [21.3, 10.9, Z_MOD])], explode: [8, 8, 84], anchor: [23, 12.4, 23.5],
  },
  {
    id: 'v2Buck', name: 'Buck converter, 3.3 V', group: 'modules', accuracy: 'approx', hotspot: true,
    info: { role: 'Turns 5 V into 3.3 V for the GPS board only. Set it to 3.3 V before fitting the GPS.', model: '22 × 17 mm adjustable module. Same one as V1', ref: 'A4', voltage: '5 V in, 3.3 V out', section: 'power' },
    prims: [M('buck', [EX, 1, 10.1], { D: 22, pinY: 9.4 }, 180)], explode: [0, 0, 48], anchor: [EX, 1, 15],
  },

  // ── USB-C and lights ──
  {
    id: 'v2Usb', name: 'USB-C power socket', group: 'io', accuracy: 'cad', hotspot: true,
    info: { role: 'Takes regulated 5 V from the vehicle adapter. A printed keeper holds it against the wall.', model: 'JBL USB-20C-F-022R51K-2P-L, 3 A', voltage: '5 V in', iface: 'Two-wire lead to J1', section: 'power' },
    prims: [glb('usb', 'switchBlack')], explode: [-30, 0, 0], anchor: [-44, -10, 19],
  },
  {
    id: 'v2Plug', name: 'USB-C plug and cable', group: 'io', accuracy: 'approx', hotspot: true, exterior: true,
    info: { role: 'Comes from the vehicle USB adapter. Unplugging it turns the tracker off.', model: 'Right-angle USB-C, 5 V 3 A', section: 'power' },
    prims: [glb('plug', 'black')], explode: [-70, 0, 0], anchor: [-68, -10, 17],
  },
  {
    id: 'v2Keeper', name: 'USB keeper', group: 'io', accuracy: 'cad',
    info: { role: 'Holds the USB-C socket in place and carries the light board.', model: 'Printed', section: 'renders' },
    prims: [glb('keeper', 'v2Keeper')], explode: [-6, 0, 66],
  },
  {
    id: 'v2LightBoard', name: 'Light board', group: 'io', accuracy: 'fab', hotspot: true,
    info: { role: 'Three LEDs behind the front windows: PWR, LTE and GSM. It plugs into the carrier, so the lid has no wires.', model: 'Small PCB with 1206 LEDs', ref: 'D1, D2, D3', section: 'lights' },
    prims: [glb('strip', 'boardGreen'), glb('leds', 'smdCap')], explode: [-6, 0, 98], anchor: [-36, -17, 22],
  },
  {
    id: 'v2Pipes', name: 'Light pipes: PWR, LTE, GSM', group: 'io', accuracy: 'cad', hotspot: true, exterior: true,
    info: { role: 'Carry the light from each LED to its window. PWR shows 5 V. LTE and GSM stay off until the firmware reports the network type.', model: 'Three printed clear pipes', section: 'lights' },
    prims: [glb('pipePWR', 'v2LensOn'), glb('pipeLTE', 'v2Lens'), glb('pipeGSM', 'v2Lens')], explode: [0, 0, 124], anchor: [-31.5, -11, 32.4],
  },

  // ── Antennas ──
  {
    id: 'v2Lte', name: 'LTE antenna', group: 'antennas', accuracy: 'approx', hotspot: true, exterior: true,
    info: { role: 'Carries the mobile data signal. It hangs down so that it clears the GPS plug.', model: 'Black whip on an SMA plug. Size estimated', iface: 'Lower jack, LTE', section: 'return' },
    prims: [M('lteWhip', [58.5, -4.5, 15])], explode: [62, 0, 0], anchor: [70, -62, 20],
  },
  {
    id: 'v2GpsAntenna', name: 'GPS antenna', group: 'antennas', accuracy: 'approx', hotspot: true, exterior: true,
    info: { role: 'Receives GPS signals. Place it where it can see the sky.', model: 'Active puck on a cable. Size estimated', iface: 'Upper jack, GPS', section: 'return' },
    prims: [M('gpsPuck', [78, 140, -4.8], undefined, 90), glb('gpsPlug', 'gold')], explode: [62, 0, 0], anchor: [78, 140, 10],
  },
  {
    id: 'v2SmaGps', name: 'GPS jack', group: 'antennas', accuracy: 'cad',
    info: { role: 'Upper jack on the right side. A short cable inside runs to the GPS board.', model: 'KeMy KM-020241-0100, SMA female', section: 'board' },
    prims: [glb('smaGPS', 'gold')], explode: [30, 0, 0],
  },
  {
    id: 'v2SmaLte', name: 'LTE jack', group: 'antennas', accuracy: 'cad',
    info: { role: 'Lower jack on the right side. A short cable inside runs to the modem.', model: 'KeMy KM-020241-0100, SMA female', section: 'board' },
    prims: [glb('smaLTE', 'gold')], explode: [30, 0, 0],
  },

  // ── Wiring: ends from the board files, routes illustrative ──
  {
    id: 'v2Wires', name: 'Wiring', group: 'wiring', accuracy: 'approx', wiring: true,
    wires: [
      { color: 'red', r: 0.8, pts: [[-35.3, -7.8, 13], [-31.9, -6.7, 13], [-29, -4.6, 13], [-27.4, -1.8, 14.3], [-27.8, 0.8, 16.7], [-28.6, 3.4, 20.7], [-29.5, 6, 24.5], [-30.3, 10.2, 26.8], [-30.9, 14.9, 27.5], [-31, 16.9, 26.5], [-31, 17.6, 24.6]] },
      { color: 'black', r: 0.8, pts: [[-35.3, -12.2, 13], [-32, -10.5, 13], [-30.3, -7.1, 13.1], [-29.4, -3.6, 14.3], [-29.8, -0.8, 17], [-30.5, 1.8, 21.4], [-31.7, 5, 25.2], [-33.1, 9.6, 27], [-34.5, 14.6, 27.5], [-35, 16.8, 26.6], [-35, 17.6, 24.6]] },
      { color: 'white', r: 1.1, pts: [[-38.2, -9, 22.3], [-38.3, -7.8, 24.9], [-38.6, -5.7, 25.4], [-39.1, -2.6, 23.9], [-40, 0.1, 22], [-40.8, 2.1, 20.1], [-41, 2.9, 17]] },
      { color: 'coax', r: 0.57, seg: 120, pts: [[35.4, 13, 15], [30.2, 14.4, 14.5], [25.4, 17.1, 14.3], [21.2, 20.6, 14.6], [18.7, 24.9, 16.6], [18.1, 26.6, 21.5], [18.1, 23.1, 25.5], [18.7, 17.8, 26.4], [22.6, 14.3, 26.6], [27.4, 16.2, 26.8], [27.6, 21.4, 27], [23, 23.8, 27.1], [18.9, 20.5, 27.3], [20.2, 15.5, 27.5], [25.3, 14.4, 27.1], [30.1, 16.3, 25.2], [33.6, 17.6, 22.6]] },
      { color: 'coax', r: 0.57, seg: 120, pts: [[35.4, -4.5, 15], [31.6, -4.1, 15.1], [27.9, -3.6, 16.2], [23, -3.3, 19.3], [18.6, -3.3, 23.2], [13.8, -4.6, 26.1], [10.4, -9.1, 26.6], [11.6, -14.5, 26.6], [16.9, -15.1, 26.6], [18, -9.9, 26.6], [13.1, -7.5, 25.5], [6.6, -7.4, 22.6]] },
      { color: 'coax', r: 1.4, seg: 120, pts: [[78, 13, 15], [84, 13, 15], [89.5, 17, 14], [91.5, 28, 10], [89, 58, 2.5], [82.5, 95, -0.6], [78.3, 112, -1.3], [78, 119, -1.3]] },
    ],
    explode: [0, 0, 0],
  },

  // ── Screws ──
  {
    id: 'v2LidScrews', name: 'Lid screws and inserts (4 × M3)', group: 'fasteners', accuracy: 'cad',
    info: { role: 'Go in from the back of the case. Threaded inserts in the lid receive them.', model: 'M3 × 25', section: 'return' },
    prims: [glb('lidScrews', 'screw'), glb('inserts', 'gold')], explode: [0, 0, -34],
  },
  {
    id: 'v2PcbScrews', name: 'Carrier screws (4 × M3)', group: 'fasteners', accuracy: 'cad',
    info: { role: 'Hold the carrier on its posts.', model: 'M3 × 6', section: 'return' },
    prims: [glb('pcbScrews', 'screw')], explode: [0, 0, 44],
  },
  {
    id: 'v2LatchScrews', name: 'Latch screws (2 × M2.5)', group: 'fasteners', accuracy: 'cad',
    info: { role: 'Hold the latch in the cradle. Routine service does not touch them.', model: 'M2.5 × 6', section: 'return' },
    prims: [glb('latchScrews', 'screw')], explode: [0, -34, -20],
  },
]

export const partById = Object.fromEntries(parts.map(p => [p.id, p]))

// Camera presets (world space = case frame; the tracker hangs on a wall)
export const views = [
  { id: 'iso', label: 'Isometric', pos: [222, 112, 430], target: [16, 20, 5] },
  { id: 'front', label: 'Front', pos: [14, 24, 500], target: [14, 24, 0] },
  { id: 'rear', label: 'Rear', pos: [14, 24, -500], target: [14, 24, 0] },
  { id: 'left', label: 'Left', pos: [-420, 0, 10], target: [0, 0, 10] },
  { id: 'right', label: 'Right', pos: [520, 22, 10], target: [0, 22, 10] },
  { id: 'top', label: 'Top', pos: [0, 420, 11], target: [0, 0, 10] },
  { id: 'bottom', label: 'Bottom', pos: [0, -420, 11], target: [0, 0, 10] },
  { id: 'internal', label: 'Internal', pos: [70, 50, 270], target: [2, -2, 12], mode: 'xray' },
  { id: 'pcb', label: 'PCB', pos: [0, -20, 215], target: [0, 0, 8], mode: 'pcb' },
]

export const accuracyLabels = {
  cad: 'From the V2 case CAD',
  fab: 'From the V2 board files',
  approx: 'Estimated size',
}
