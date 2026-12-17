// 3D parts of the device, in CASE coordinates (mm), the same frame as the casing SCAD model (legacy file natsgo_casing.scad):
//   X: -30 (USB-C / switch extension) → 115 (SMA wall)
//   Y:   0 (front wall: LEDs + switch) → 80 (back wall)
//   Z:   0 (outside floor) → 48 (lid top)
// PCB board coordinates (bx, by from the fab files) map to case coordinates as X = 7.5 + bx, Y = 7.5 + by.
// PCB top surface: Z = 2.8 (floor) + 18 (standoffs) + 1.6 (board) = 22.4.
//
// accuracy:  'cad'    — position and size from the casing model (SCAD / STL)
//            'fab'    — position from the PCB fabrication files (netlist / Gerbers)
//            'approx' — module body built from photos with typical dimensions, or an illustrative route
//
// Primitive types: box {c, s}, cyl {c, r, h, axis}, stl {url}, pcb {c, s},
//                  model {name, c, rot?, args?} — detailed part from viewer/models.js placed at c

const Z_PCB = 22.4
const Z_MOD = Z_PCB + 11 // modules: 8.5 mm female header on the PCB + 2.5 mm male-pin spacer (assumed)
const Z_CD42 = Z_PCB + 2.5 // CD42 soldered on short pins over the CD42_OUT_5V / CD42_BAT pads
const Z_BUCK = Z_PCB + 2

export const groups = [
  { id: 'enclosure', label: 'Enclosure' },
  { id: 'pcb', label: 'Carrier PCB' },
  { id: 'modules', label: 'Modules' },
  { id: 'power', label: 'Battery' },
  { id: 'io', label: 'Ports, switch & LEDs' },
  { id: 'antennas', label: 'Antennas' },
  { id: 'wiring', label: 'Wiring' },
  { id: 'fasteners', label: 'Screws' },
]

const corners = (pts, prim) => pts.map(([x, y]) => prim(x, y))
const M = (name, c, args, rot) => ({ type: 'model', name, c, args, rot })

// GPS cable hole, drilled by hand after printing (not in the SCAD/STL). Right wall near the front, below the PCB like the LTE jack (team).
export const GPS_HOLE = [115, 18, 13]

// GPS antenna cable outside the case: SMA plug boot → floor → extra cable coiled flat in front of the
// right end of the case → external puck. Coil size and turns are illustrative (the real cable is long).
const THREE_DEG = Math.PI / 180
const GPS_COIL = (() => {
  const C = [150, -22], turns = 4
  const pts = [[GPS_HOLE[0] + 19, GPS_HOLE[1], GPS_HOLE[2]], [138.5, 14, 8], [141.5, 4, 3], [145.5, -4.6, 1.6]]
  for (let d = 0; d <= turns * 360; d += 20) {
    const t = THREE_DEG * (90 - d), R = 16 + 0.7 * Math.sin(d / 157)
    pts.push([C[0] + R * Math.cos(t), C[1] + 16 - R + R * Math.sin(t), 1.4 + 2.8 * d / 360])
  }
  pts.push([158, -4.6, 11], [165, -2.5, 7], [170.5, 6, 4], [172, 15.5, 3.5])
  return pts
})()

export const parts = [
  // ── Enclosure (real casing geometry from 03.stl) ──
  {
    id: 'shell', name: 'Bottom shell', doc: 'enclosure', group: 'enclosure', accuracy: 'cad', casing: true,
    prims: [
      { type: 'stl', url: 'models/shell.stl', mat: 'casing' },
      { type: 'cyl', c: [GPS_HOLE[0] + 0.15, GPS_HOLE[1], GPS_HOLE[2]], r: 2.5, h: 0.4, axis: 'x', mat: 'holeDark' },
    ],
    explode: [0, 0, -34], anchor: [-20, 0, 20],
  },
  {
    id: 'lid', name: 'Top lid (DEVICE-03)', doc: 'enclosure', group: 'enclosure', accuracy: 'cad', casing: true, hotspot: true, exterior: true,
    prims: [{ type: 'stl', url: 'models/lid.stl', mat: 'casing' }],
    explode: [0, 0, 78], anchor: [42.5, 46, 49.5],
  },

  // ── Carrier PCB ──
  {
    id: 'pcb', name: 'Carrier PCB', doc: 'pcb', group: 'pcb', accuracy: 'fab', hotspot: true,
    prims: [{ type: 'pcb', c: [57.5, 40, Z_PCB - 0.8], s: [100, 65, 1.6] }],
    explode: [0, 0, 20], anchor: [14, 66, Z_PCB],
  },
  {
    id: 'headers', name: 'Headers and connectors (U1, U2, H1, J_GPS, J_BAT, LED)', doc: 'pcb', group: 'pcb', accuracy: 'fab',
    prims: [
      M('femaleHeader', [33.92, 43.67, Z_PCB], { n: 15 }),
      M('femaleHeader', [59.32, 43.67, Z_PCB], { n: 15 }),
      M('femaleHeader', [102.12, 53.32, Z_PCB], { n: 7 }),
      M('femaleHeader', [64.65, 27.54, Z_PCB], { n: 4 }),
      M('jst', [23.3, 69.2, Z_PCB]),
      { type: 'box', c: [31.18, 12.27, Z_PCB + 1.25], s: [5.08, 2.54, 2.5], mat: 'header' },
      { type: 'box', c: [39.38, 12.3, Z_PCB + 1.25], s: [5.08, 2.54, 2.5], mat: 'header' },
      { type: 'box', c: [47.47, 12.23, Z_PCB + 1.25], s: [5.08, 2.54, 2.5], mat: 'header' },
    ],
    explode: [0, 0, 20],
  },
  ...['r3', 'r4', 'r5'].map((id, i) => {
    const c = [[33.92, 17.5], [48.27, 17.38], [60.08, 12.56]][i]
    return {
      id, name: `${id.toUpperCase()} — 1 kΩ resistor`, doc: 'resistors', group: 'pcb', accuracy: 'fab',
      prims: [
        { type: 'cyl', c: [c[0], c[1], Z_PCB + 1.6], r: 0.35, h: 10.16, axis: 'x', mat: 'metal' },
        { type: 'cyl', c: [c[0], c[1], Z_PCB + 1.6], r: 1.25, h: 6.3, axis: 'x', mat: 'resistor' },
      ],
      explode: [0, 0, 20],
    }
  }),
  {
    id: 'c1', name: 'C1 — 1000 µF electrolytic', doc: 'c1', group: 'pcb', accuracy: 'fab', hotspot: true,
    prims: [M('electrolytic', [102.37, 28.94, Z_PCB], { r: 4, h: 12.5 })],
    explode: [0, 0, 20], anchor: [102.37, 28.94, Z_PCB + 13],
  },
  {
    id: 'c2', name: 'C2 — 100 nF ceramic', doc: 'c2', group: 'pcb', accuracy: 'fab',
    prims: [{ type: 'box', c: [102.75, 36.81, Z_PCB + 3], s: [5, 2.6, 5], mat: 'ceramic' }],
    explode: [0, 0, 20],
  },

  // ── Modules (bodies from photos, positions from the header / pad locations) ──
  {
    id: 'esp32', name: 'ESP32 DevKit V1', doc: 'esp32', group: 'modules', accuracy: 'approx', hotspot: true,
    prims: [M('esp32', [46.62, 43.67, Z_MOD])],
    explode: [0, 0, 44], anchor: [46.62, 54, Z_MOD + 5.3],
  },
  {
    id: 'modem', name: 'SIMCom A7670C LTE', doc: 'modem', group: 'modules', accuracy: 'approx', hotspot: true,
    prims: [M('a7670', [91.5, 51.9, Z_MOD])],
    explode: [8, 4, 52], anchor: [85.6, 47.3, Z_MOD + 3.1],
  },
  {
    id: 'gpsBoard', name: 'u-blox NEO-6M GPS (GY-GPS6MV2)', doc: 'gps', group: 'modules', accuracy: 'approx', hotspot: true,
    prims: [M('neo6m', [80, 26.75, Z_MOD])],
    explode: [6, -6, 44], anchor: [81.8, 28.25, Z_MOD + 4.2],
  },
  {
    id: 'buck', name: 'DC-DC buck converter (3.3 V)', doc: 'buck', group: 'modules', accuracy: 'approx', hotspot: true,
    prims: [M('buck', [72.5, 49, Z_BUCK])],
    explode: [0, 0, 30], anchor: [69.9, 47.6, Z_BUCK + 5.2],
  },
  {
    id: 'cd42', name: 'CD42 charge / boost module', doc: 'cd42', group: 'modules', accuracy: 'approx', hotspot: true,
    prims: [M('cd42', [11.55, 56.5, Z_CD42])],
    explode: [-6, 4, 40], anchor: [11.55, 56.5, Z_CD42 + 2.7],
  },

  // ── Battery ──
  {
    id: 'battery', name: 'LiPo 3.7 V 2000 mAh', doc: 'battery', group: 'power', accuracy: 'cad', hotspot: true,
    prims: [M('lipo', [43.5, 34.5, 2.8])],
    explode: [0, 0, -10], anchor: [45, 34.5, 13],
  },

  // ── Ports, switch, LEDs (positions from the casing cutouts) ──
  {
    id: 'usbc', name: 'USB-C power socket', doc: 'usbc', group: 'io', accuracy: 'cad', hotspot: true, exterior: true,
    prims: [M('usbcPanel', [-30, 40, 19.65])],
    explode: [-24, 0, 0], anchor: [-32.3, 40, 25],
  },
  {
    id: 'switch', name: '20 mm round rocker switch', doc: 'switch', group: 'io', accuracy: 'cad', hotspot: true, exterior: true,
    prims: [
      M('rocker', [-5, 0, 25]),
      M('crimp', [-8.4, 18.8, 25], { color: 'red' }),
      M('crimp', [-1.6, 18.8, 25], { color: 'black' }),
    ],
    explode: [0, -26, 0], anchor: [-5, -4.2, 33],
  },
  ...[['ledRed', 'Red LED (power)', 31, 'ledRed'], ['ledGreen', 'Green LED (GPS)', 39, 'ledGreen'], ['ledBlue', 'Blue LED (network)', 48, 'ledBlue']].map(([id, name, x, mat]) => ({
    id, name, doc: 'leds', group: 'io', accuracy: 'cad', hotspot: id === 'ledGreen', exterior: true,
    prims: [
      { type: 'cyl', c: [x, 3.2, 27], r: 2.5, h: 5.8, axis: 'y', mat },
      { type: 'cyl', c: [x, 0.6, 27], r: 2.45, h: 0.8, axis: 'y', mat },
      { type: 'cyl', c: [x, 6.3, 27], r: 2.9, h: 0.6, axis: 'y', mat },
    ],
    explode: [0, -18, 0], anchor: [x, 0, 31],
  })),

  // ── Antennas ──
  {
    id: 'gpsAntenna', name: 'External active GPS antenna', doc: 'antennas', group: 'antennas', accuracy: 'approx', hotspot: true, exterior: true,
    prims: [M('gpsPuck', [172, 40, 0], undefined, 90)],
    explode: [30, 0, 0], anchor: [172, 40, 14],
  },
  {
    id: 'gpsAdapter', name: 'GPS SMA jack + u.FL pigtail', doc: 'antennas', group: 'antennas', accuracy: 'approx',
    // SMA jack in the hand-drilled hole below the PCB (like the LTE jack); the antenna's plug screws on outside
    prims: [M('gpsSma', GPS_HOLE)],
    explode: [14, 0, 0], anchor: [GPS_HOLE[0] + 6, GPS_HOLE[1], GPS_HOLE[2] + 5],
  },
  {
    id: 'lteAntenna', name: 'LTE antenna on SMA', doc: 'antennas', group: 'antennas', accuracy: 'approx', hotspot: true, exterior: true,
    prims: [M('lteAntenna', [115, 60, 13])],
    explode: [24, 0, 0], anchor: [129.5, 60, 100],
  },

  // ── Wiring (endpoints from the netlist and photos; routes illustrative) ──
  {
    id: 'wires', name: 'Internal wiring', doc: null, group: 'wiring', accuracy: 'approx', wiring: true,
    wires: [
      // panel USB-C → CD42 VIN / GND
      { color: 'red', pts: [[-15.7, 41.5, 21], [-9, 44, 25], [-4, 58, 29], [-0.6, 64.2, Z_CD42 + 1.5], [0.9, 64.2, Z_CD42 + 1.3]] },
      { color: 'black', pts: [[-15.7, 38.5, 18.5], [-9, 40, 22], [-3, 46, 27.5], [-0.6, 48.8, Z_CD42 + 1.5], [0.9, 48.8, Z_CD42 + 1.3]] },
      // rocker switch → J_SW1 (VCC_5V / CD42_OUT_5V)
      { color: 'red', pts: [[-8.4, 31, 25], [-7.5, 36, 27], [1, 41.5, 27.5], [9, 43, 25.5], [13.7, 43.05, Z_PCB + 0.3]] },
      { color: 'black', pts: [[-1.6, 31, 25], [-0.8, 35, 26], [6, 39, 26], [13.7, 40.5, Z_PCB + 0.3]] },
      // LiPo leads → JST on J_BAT (over the back edge of the PCB)
      { color: 'red', pts: [[22.6, 68.6, 28.6], [22.6, 71, 32], [21, 76.3, 27], [19, 76, 14], [15, 62, 9], [16.9, 46, 8]] },
      { color: 'black', pts: [[24, 68.6, 28.6], [24, 71.5, 31], [23, 76.6, 26], [20.5, 76.4, 13], [16, 61, 8], [16.9, 44, 7.6]] },
      // LED legs → LED headers
      ...[[31, 31.18, 12.27], [39, 39.38, 12.3], [48, 47.47, 12.23]].flatMap(([x, px, py]) => [
        { color: 'leg', pts: [[x - 0.6, 6.6, 26.6], [x - 0.6, 9.5, 25.8], [px - 1.27, py, Z_PCB + 2.6]] },
        { color: 'leg', pts: [[x + 0.6, 6.6, 27.4], [x + 0.6, 9.5, 26.6], [px + 1.27, py, Z_PCB + 2.6]] },
      ]),
      // A7670C IPEX → SMA jack (LTE)
      { color: 'coax', r: 0.75, pts: [[79.5, 61.3, Z_MOD + 3.3], [75, 62.5, Z_MOD + 5], [62, 58, Z_MOD + 6.8], [52, 56, Z_MOD + 6.8], [44, 66, Z_MOD + 7.5], [41, 75.5, 42], [50, 77, 42], [70, 77, 39], [95, 76.8, 34], [108, 74, 24], [109.5, 64, 14.5], [110.5, 60, 13]] },
      // NEO-6M u.FL → hand-drilled hole → external GPS antenna
      // u.FL pigtail: NEO-6M u.FL → over C1 → down past the PCB edge → GPS SMA jack below the PCB
      { color: 'coax', r: 0.55, pts: [[93.8, 33.5, Z_MOD + 3.4], [96, 33, 39], [103, 25, 39.5], [109.8, 21, 33], [110.4, 19.5, 22], [108.5, 18.5, 15], [GPS_HOLE[0] - 13, GPS_HOLE[1], GPS_HOLE[2]]] },
      // antenna cable: SMA plug boot outside the wall → external puck
      { color: 'coax', r: 1.4, pts: GPS_COIL, seg: 520 },
    ],
    explode: [0, 0, 0],
  },

  // ── Fasteners ──
  {
    id: 'lidScrews', name: 'Lid screws (4 × M3)', doc: 'enclosure', group: 'fasteners', accuracy: 'cad',
    prims: corners([[-23.7, 6.3], [108.7, 6.3], [-23.7, 73.7], [108.7, 73.7]], (x, y) => ({ type: 'cyl', c: [x, y, 48.9], r: 2.75, h: 1.8, axis: 'z', mat: 'screw' })),
    explode: [0, 0, 96],
  },
  {
    id: 'pcbScrews', name: 'PCB screws (4 × M3)', doc: 'pcb', group: 'fasteners', accuracy: 'cad',
    prims: corners([[12, 12], [103, 12], [12, 68], [103, 68]], (x, y) => ({ type: 'cyl', c: [x, y, Z_PCB + 0.9], r: 2.75, h: 1.8, axis: 'z', mat: 'screw' })),
    explode: [0, 0, 32],
  },
]

export const partById = Object.fromEntries(parts.map(p => [p.id, p]))

// Camera presets (three.js world space: x = X - 42.5, y = Z, z = 40 - Y)
export const views = [
  { id: 'iso', label: 'Isometric', pos: [270, 205, 300], target: [22, 20, 0] },
  { id: 'front', label: 'Front', pos: [0, 30, 390], target: [0, 26, 0] },
  { id: 'rear', label: 'Rear', pos: [0, 30, -390], target: [0, 26, 0] },
  { id: 'left', label: 'Left', pos: [-400, 30, 0], target: [0, 26, 0] },
  { id: 'right', label: 'Right', pos: [400, 30, 0], target: [0, 26, 0] },
  { id: 'top', label: 'Top', pos: [0, 420, 0.5], target: [0, 24, 0] },
  { id: 'bottom', label: 'Bottom', pos: [0, -400, 0.5], target: [0, 24, 0] },
  { id: 'internal', label: 'Internal', pos: [150, 240, 200], target: [8, 20, 0], mode: 'xray' },
  { id: 'pcb', label: 'PCB', pos: [15, 230, 70], target: [15, 22, 0], mode: 'pcb' },
]

export const accuracyLabels = {
  cad: 'From casing CAD',
  fab: 'From PCB fab files',
  approx: 'Shape from photos (approximate)',
}
