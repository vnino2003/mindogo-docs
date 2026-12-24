// Detailed procedural models of the device's modules and parts.
// Every builder works in millimetres in the case frame orientation (X right, Y toward the back wall, Z up)
// and returns a THREE.Group whose origin is the part's reference point (documented per builder).
// Shapes, colours and layouts follow photos of the built units; sizes are typical module dimensions
// (marked "approximate" in the docs). Silkscreen and labels are drawn on canvas textures.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const PX = 14 // texture pixels per mm
const SILK = '#f1f1ec'
const FONT = 'Inter, "Segoe UI", Arial, sans-serif'

// ── texture helpers ───────────────────────────────────────────────────
// draw(g) gets a 2D context in board millimetres: origin = back-left corner, x → +X, y → −Y (toward the front).
function canvasTex(w, h, bg, draw) {
  const c = document.createElement('canvas')
  c.width = Math.max(8, Math.round(w * PX))
  c.height = Math.max(8, Math.round(h * PX))
  const g = c.getContext('2d')
  g.scale(c.width / w, c.height / h)
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h) }
  draw?.(g, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
function text(g, s, x, y, size, { color = SILK, align = 'center', weight = 600, rot = 0, font = FONT } = {}) {
  g.save()
  g.translate(x, y)
  if (rot) g.rotate(rot)
  g.fillStyle = color
  g.font = `${weight} ${size}px ${font}`
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillText(s, 0, 0)
  g.restore()
}
function pad(g, x, y, r = 0.85, hole = 0.45, square = false) {
  g.fillStyle = '#d9b25a'
  if (square) g.fillRect(x - r, y - r, 2 * r, 2 * r)
  else { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
  g.fillStyle = '#2a2a2a'
  g.beginPath(); g.arc(x, y, hole, 0, Math.PI * 2); g.fill()
}
function mountHole(g, x, y, r = 1.6) {
  g.fillStyle = '#c9c9c9'; g.beginPath(); g.arc(x, y, r + 0.9, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#121212'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
}
function rect(g, x, y, w, h, color, stroke) {
  if (stroke) { g.strokeStyle = color; g.lineWidth = stroke; g.strokeRect(x, y, w, h) } else { g.fillStyle = color; g.fillRect(x, y, w, h) }
}
function traces(g, color, paths, width = 0.25) {
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'
  for (const p of paths) { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
}

// ── geometry helpers ──────────────────────────────────────────────────
class Kit {
  constructor(ctx) { this.ctx = ctx; this.root = new THREE.Group() }
  mat(m) { return typeof m === 'string' ? this.ctx.mat(m) : m }
  add(geo, mat, x = 0, y = 0, z = 0, parent = this.root) {
    const mesh = new THREE.Mesh(geo, Array.isArray(mat) ? mat : this.mat(mat))
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  // box with its bottom at z
  box(w, d, h, mat, x = 0, y = 0, z = 0) { return this.add(new THREE.BoxGeometry(w, d, h), mat, x, y, z + h / 2) }
  rbox(w, d, h, r, mat, x = 0, y = 0, z = 0) { return this.add(new RoundedBoxGeometry(w, d, h, 3, Math.min(r, w / 2, d / 2, h / 2) - 0.001), mat, x, y, z + h / 2) }
  // cylinder: axis 'z' → bottom at z; axis 'x' / 'y' → centred on (x, y, z)
  cyl(r, h, mat, x = 0, y = 0, z = 0, axis = 'z', seg = 28, rTop = r) {
    const m = this.add(new THREE.CylinderGeometry(rTop, r, h, seg), mat, x, y, axis === 'z' ? z + h / 2 : z)
    if (axis === 'z') m.rotation.x = Math.PI / 2
    else if (axis === 'x') m.rotation.z = -Math.PI / 2
    return m
  }
  // board: material array with a canvas texture on the top face
  board(w, d, t, color, tex, x = 0, y = 0, z = 0, bottomTex) {
    const side = this.ctx.mat(color)
    const top = tex ? this.ctx.texMat(color, tex) : side
    const bottom = bottomTex ? this.ctx.texMat(color, bottomTex) : side
    return this.add(new THREE.BoxGeometry(w, d, t), [side, side, side, side, top, bottom], x, y, z + t / 2)
  }
  // label decal on top of a box (z = top surface)
  decal(w, d, tex, x, y, z, rotZ = 0) {
    const m = this.add(new THREE.PlaneGeometry(w, d), this.ctx.texMat('decal', tex, true), x, y, z + 0.02)
    m.rotation.z = rotZ
    return m
  }
  // row of male pins pointing down from z (board bottom) with a black plastic spacer
  malePins(n, x, y, axis = 'y', { spacer = 2.5, length = 11, z = 0, plastic = true } = {}) {
    const geos = []
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 2.54
      const g = new THREE.BoxGeometry(0.64, 0.64, length)
      g.translate(axis === 'x' ? x + o : x, axis === 'y' ? y + o : y, z - length / 2 + 2.2)
      geos.push(g)
    }
    this.add(mergeGeometries(geos), 'gold')
    if (plastic) this.box(axis === 'x' ? n * 2.54 : 2.5, axis === 'y' ? n * 2.54 : 2.5, spacer, 'header', x, y, z - spacer)
  }
  smd(w, d, h, mat, x, y, z) { return this.box(w, d, h, mat, x, y, z) }
  resistorArray(xs, y, z, rot = false) {
    for (const x of xs) {
      this.box(rot ? 0.8 : 1.6, rot ? 1.6 : 0.8, 0.45, 'smdBlack', x, y, z)
      this.box(rot ? 0.8 : 0.3, rot ? 0.3 : 0.8, 0.46, 'solder', x + (rot ? 0 : -0.65), y + (rot ? -0.65 : 0), z)
      this.box(rot ? 0.8 : 0.3, rot ? 0.3 : 0.8, 0.46, 'solder', x + (rot ? 0 : 0.65), y + (rot ? 0.65 : 0), z)
    }
  }
  caps(list, z) { for (const [x, y, rot] of list) this.box(rot ? 0.8 : 1.6, rot ? 1.6 : 0.8, 0.8, 'smdCap', x, y, z) }
  ic(w, d, h, x, y, z, pins = 4, rot = false, label) {
    this.box(w, d, h, 'chip', x, y, z)
    const leadGeos = []
    for (let i = 0; i < pins; i++) {
      const o = (i - (pins - 1) / 2) * (Math.max(w, d) > 4.5 ? 1.27 : 0.95)
      for (const s of [-1, 1]) {
        const g = new THREE.BoxGeometry(rot ? 0.6 : 0.4, rot ? 0.4 : 0.6, 0.25)
        g.translate(rot ? x + s * (w / 2 + 0.3) : x + o, rot ? y + o : y + s * (d / 2 + 0.3), z + 0.15)
        leadGeos.push(g)
      }
    }
    this.add(mergeGeometries(leadGeos), 'solder')
    if (label) this.decal(w * 0.8, d * 0.6, canvasTex(w, d, null, g => text(g, label, w / 2, d / 2, Math.min(w, d) * 0.28, { color: '#9a9a9a', weight: 500 })), x, y, z + h)
  }
  led(x, y, z, color = 'ledRedSmd') { this.box(1.6, 0.8, 0.5, 'smdCap', x, y, z); this.box(1.0, 0.8, 0.55, color, x, y, z + 0.01) }
  // USB-C receptacle lying on a board, opening facing dir ('-x' | '-y')
  usbc(x, y, z, dir = '-y') {
    const alongX = dir === '-y'
    const w = alongX ? 8.9 : 7.4, d = alongX ? 7.4 : 8.9
    this.rbox(w, d, 3.2, 1.2, 'usbMetal', x, y, z)
    const ox = dir === '-x' ? x - d / 2 - 0.01 : x, oy = dir === '-y' ? y - d / 2 - 0.01 : y
    const hole = this.rbox(alongX ? 7.6 : 0.4, alongX ? 0.4 : 7.6, 2.2, 0.9, 'portDark', ox, oy, z + 0.5)
    hole.position[dir === '-x' ? 'x' : 'y'] += 0.15
    this.box(alongX ? 5.6 : 0.42, alongX ? 0.42 : 5.6, 0.6, 'tongue', ox + (dir === '-x' ? 0.2 : 0), oy + (dir === '-y' ? 0.2 : 0), z + 1.3)
  }
  tact(x, y, z, w = 3.6, d = 6, color = 'buttonBlack') {
    this.box(w, d, 1.4, 'usbMetal', x, y, z)
    this.cyl(Math.min(w, d) * 0.32, 0.9, color, x, y, z + 1.4)
  }
  ufl(x, y, z) {
    this.box(2.6, 2.6, 0.5, 'whitePlastic', x, y, z)
    this.cyl(1.0, 1.25, 'gold', x, y, z + 0.5)
  }
  done() { return this.root }
}

// ── ESP32 DevKit V1, 30-pin ─────────────────────────────────────────
// origin: centre of the board bottom. Antenna end toward +Y (back), USB toward −Y (front).
const ESP_LEFT = ['EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND', 'VIN']
const ESP_RIGHT = ['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'TX2', 'RX2', 'D4', 'D2', 'D15', 'GND', '3V3']
function esp32(ctx) {
  const k = new Kit(ctx)
  const W = 28.3, L = 51.5, T = 1.6
  const tex = canvasTex(W, L, '#15171b', g => {
    traces(g, '#202329', [[[3, 20], [8, 24], [20, 24], [24, 30]], [[5, 34], [12, 38], [18, 38]], [[22, 40], [16, 44], [10, 44]]], 0.35)
    for (let i = 0; i < 15; i++) {
      const y = L / 2 - 17.78 + i * 2.54
      pad(g, W / 2 - 12.7, y, 0.85, 0.42, i === 0)
      pad(g, W / 2 + 12.7, y, 0.85, 0.42, i === 0)
      text(g, ESP_LEFT[i], W / 2 - 10.6, y, 0.95, { align: 'left', weight: 500 })
      text(g, ESP_RIGHT[i], W / 2 + 10.6, y, 0.95, { align: 'right', weight: 500 })
    }
    text(g, 'EN', 4.6, L - 4.2, 1.0); text(g, 'BOOT', W - 4.6, L - 4.2, 1.0)
    text(g, 'ESP32', W / 2, L - 13.5, 1.6, { weight: 700 })
    text(g, 'DEVKIT V1', W / 2, L - 11.6, 1.0, { weight: 500 })
  })
  k.board(W, L, T, 'pcbBlack', tex)
  k.malePins(15, -12.7, 0, 'y')
  k.malePins(15, 12.7, 0, 'y')
  // ESP-WROOM-32 module at the back end
  const modTex = canvasTex(18, 25.5, '#101216', g => {
    traces(g, '#c8a24a', [[[2, 1.4], [2, 4.4], [5, 4.4], [5, 1.4], [8, 1.4], [8, 4.4], [11, 4.4], [11, 1.4], [14, 1.4], [14, 4.4], [16, 4.4]]], 0.45)
    for (let i = 0; i < 10; i++) { rect(g, 0, 7 + i * 1.27, 0.7, 0.8, '#c8a24a'); rect(g, 17.3, 7 + i * 1.27, 0.7, 0.8, '#c8a24a') }
  })
  k.board(18, 25.5, 0.8, 'pcbBlack', modTex, 0, L / 2 - 12.75, T)
  const shield = k.box(15.8, 17.6, 2.4, 'shield', 0, L / 2 - 6 - 8.8 - 0.6, T + 0.8)
  k.decal(14.6, 16.4, canvasTex(15.8, 17.6, null, g => {
    text(g, 'ESP32-WROOM-32', 7.9, 3.4, 1.25, { color: '#55595f', weight: 700 })
    rect(g, 2.2, 5.4, 11.4, 0.12, '#7c8086')
    g.strokeStyle = '#6a6e74'; g.lineWidth = 0.12; g.strokeRect(5.4, 12.6, 5, 3.6)
  }), shield.position.x, shield.position.y, T + 0.8 + 2.4)
  // USB-C, buttons, USB-UART bridge, regulator, LEDs
  k.usbc(0, -L / 2 + 3.2, T, '-y')
  k.tact(-9.3, -L / 2 + 4.6, T)
  k.tact(9.3, -L / 2 + 4.6, T)
  k.ic(4, 4, 0.9, 0, -L / 2 + 13, T, 4, true)
  k.box(6.5, 3.5, 1.6, 'chip', -6.5, -6, T); k.box(3, 1.6, 0.4, 'solder', -6.5, -3.6, T) // AMS1117 + tab
  k.led(7.5, -L / 2 + 10, T); k.led(-7.5, -L / 2 + 10, T, 'ledBlueSmd')
  k.caps([[4, -8, 1], [6, -8, 1], [-2, -16, 0], [3.2, -4, 0], [-3, -2, 1]], T)
  k.resistorArray([2, 4, 6], -18.8, T)
  return k.done()
}

// ── A7670C LTE breakout (green board as in the photos) ──────────────
// origin: centre of the board bottom. 7 header pads along the +X edge (H1); IPEX + red LED at the back-left;
// metal can (SIM holder) centre-left; 4 pads along the front edge. Layout traced from the interior photo.
function a7670(ctx, { W = 29, D = 23, pinX = 10.6, pinY = 1.4 } = {}) {
  const k = new Kit(ctx)
  const T = 1.6
  const tex = canvasTex(W, D, '#1f7a3c', g => {
    traces(g, '#2a8f4c', [[[3, 3], [7, 6], [7, 9]], [[16, 3], [19, 6], [23, 6]], [[16, 15], [20, 19], [22, 19]], [[22, 8], [22, 15]]], 0.3)
    for (let i = 0; i < 7; i++) pad(g, W / 2 + pinX, D / 2 - pinY - 7.62 + i * 2.54, 1.0, 0.45, i === 6)
    for (let i = 0; i < 4; i++) rect(g, 17.4 + i * 2.5, D - 3.4, 1.8, 1.4, '#d9b25a')
    for (const [x, y] of [[W - 1.8, 1.8], [W - 1.8, D - 1.8]]) mountHole(g, x, y, 0.9)
    g.strokeStyle = SILK; g.lineWidth = 0.15; g.strokeRect(1.6, 9.6, 14, 12.2)
  })
  k.board(W, D, T, 'pcbGreen', tex)
  k.malePins(7, pinX, pinY, 'y')
  // metal can with a slot (SIM holder), IPEX + LED, passives
  k.box(12.5, 11, 1.5, 'shield', -5.9, -4.6, T)
  k.decal(12.5, 11, canvasTex(12.5, 11, null, g => {
    rect(g, 4.6, 2.2, 3.4, 6.6, 'rgba(90,94,100,0.55)')
    rect(g, 0.8, 0.8, 10.9, 9.4, 'rgba(120,124,130,0.5)', 0.2)
  }), -5.9, -4.6, T + 1.5)
  k.ufl(-12, 9.4, T)
  k.led(-8.6, 9.6, T)
  k.ic(3, 3, 0.9, -4.5, 6.5, T, 3); k.ic(4.5, 3, 1.1, 4, 2.5, T, 4)
  k.box(3, 3, 1.6, 'inductor', -1, 7.5, T)
  k.caps([[-6.5, 2.5, 1], [-1.5, 2.5, 1], [1, 9.8, 0], [4, 9.8, 0], [7.8, 7, 1], [6.5, -2.5, 0], [3.5, -5, 1], [6.5, -6, 1], [1.5, -8.5, 0]], T)
  k.resistorArray([0, 2, 4, 6], 6.3, T, true)
  return k.done()
}

// ── GY-GPS6MV2 (u-blox NEO-6M) ───────────────────────────────────────
// origin: centre of the board bottom. 4-pin header on the −X edge, u.FL at the back-right.
function neo6m(ctx) {
  const k = new Kit(ctx)
  const W = 36, D = 25, T = 1.6
  const pinX = -15.35, pinY = 0.79
  const tex = canvasTex(W, D, '#20448f', g => {
    traces(g, '#2b54a8', [[[4, 4], [10, 4], [14, 8]], [[30, 20], [26, 16], [22, 16]], [[6, 20], [12, 20]]], 0.35)
    for (const [x, y] of [[3, 3], [W - 3, 3], [3, D - 3], [W - 3, D - 3]]) mountHole(g, x, y, 1.5)
    for (let i = 0; i < 4; i++) pad(g, W / 2 + pinX, D / 2 - pinY - 3.81 + i * 2.54, 0.85, 0.42, i === 0)
    ;['VCC', 'RX', 'TX', 'GND'].forEach((s, i) => text(g, s, W / 2 + pinX + 2.4, D / 2 - pinY + 3.81 - i * 2.54, 0.8, { align: 'left', weight: 500 }))
    text(g, 'GY-GPS6MV2', W / 2, 2.2, 1.35, { weight: 700 })
    g.strokeStyle = SILK; g.lineWidth = 0.12; g.strokeRect(12.8, 4.2, 13.4, 17)
  })
  k.board(W, D, T, 'pcbBlue', tex)
  k.malePins(4, pinX, pinY, 'y')
  // NEO-6M module: small PCB + shield with label
  k.board(12.2, 16, 0.8, 'pcbGreenDark', null, 1.8, 1.5, T)
  const sh = k.box(11.6, 15.4, 1.6, 'shield', 1.8, 1.5, T + 0.8)
  k.decal(10.6, 14.2, canvasTex(11.6, 15.4, '#eceef0', g => {
    g.fillStyle = '#d32f2f'; g.beginPath(); g.arc(2.3, 12.8, 0.9, 0, Math.PI * 2); g.fill()
    text(g, 'u-blox', 4, 12.8, 1.15, { color: '#333', align: 'left', weight: 700 })
    text(g, 'NEO-6M', 1.2, 2.4, 1.3, { color: '#333', align: 'left', weight: 700 })
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i * 7 + j * 3 + i * j) % 3 !== 0 || i % 6 === 0 || j % 6 === 0) rect(g, 7 + i * 0.5, 1.3 + j * 0.5, 0.48, 0.48, '#222')
  }), sh.position.x, sh.position.y, T + 0.8 + 1.6)
  k.ufl(13.8, 6.75, T)
  // backup cell, EEPROM, regulator, LED, passives
  k.cyl(2.6, 1.2, 'battery', -8, -9.45, T); k.cyl(2.2, 0.25, 'gold', -8, -9.45, T + 1.2)
  k.ic(4.9, 3.9, 1.4, 4.5, -9.6, T, 4, false)
  k.box(2.9, 1.6, 1.1, 'chip', -9.4, 2.5, T)
  k.led(12.2, -9.5, T, 'ledGreenSmd')
  k.caps([[-9, 6, 0], [-9, 8.2, 0], [-5, -3, 1], [11, -6, 0], [11, 1, 1], [-5, 5, 1]], T)
  k.resistorArray([-2.5, -0.5], -9.6, T)
  return k.done()
}

// ── CD42 charge + boost module ───────────────────────────────────────
// origin: centre of the board bottom. USB-C on the −X edge; GND/OUT/BAT/GND pads on the +X edge.
function cd42(ctx) {
  const k = new Kit(ctx)
  const W = 24.5, D = 19, T = 1.2
  const pins = [5.7, 3.2, -4.2, -6.7] // local Y of GND, OUT, BAT, GND (match CD42_OUT_5V / CD42_BAT)
  const tex = canvasTex(W, D, '#141518', g => {
    traces(g, '#202227', [[[6, 6], [12, 6], [16, 10]], [[8, 15], [14, 15]]], 0.4)
    ;['GND', 'OUT', 'BAT', 'GND'].forEach((s, i) => { pad(g, W - 1.5, D / 2 - pins[i], 0.9, 0.45); text(g, s, W - 3, D / 2 - pins[i], 1.05, { align: 'right', weight: 700 }) })
    text(g, 'VIN', 6.2, 1.9, 1.05, { align: 'left', weight: 700 }); text(g, 'GND', 3.3, D - 1.8, 1.05, { align: 'left', weight: 700 })
    pad(g, 1.6, D - 1.8, 0.9, 0.45, true)
    pad(g, 1.6, 1.8, 0.9, 0.45, true) // VIN pad (wire from the panel USB-C)
    mountHole(g, 9.2, 2.4, 1.1)
  })
  k.board(W, D, T, 'pcbBlack', tex)
  for (const y of pins) k.malePins(1, W / 2 - 1.5, y, 'y', { spacer: 2.5, length: 6 })
  k.usbc(-W / 2 + 2.6, 2.4, T, '-x')
  k.ic(4.9, 3.9, 1.5, -1.5, 1.8, T, 4, true)
  k.box(4.6, 4.6, 3, 'inductorGrey', 5.4, 0.2, T)
  k.tact(-1.6, -6.2, T, 4, 4, 'buttonWhite')
  k.led(-6.6, 7.2, T)
  k.resistorArray([-3.6, -1.8, 0, 1.8], 7.4, T, true)
  k.caps([[3.6, -5.5, 1], [5.8, -5.5, 1], [-6, -4, 0]], T)
  return k.done()
}

// ── DC-DC buck module (3.3 V for the GPS) ────────────────────────────
// origin: centre of the board bottom; long side along Y; IN pads toward +Y, OUT toward −Y.
function buck(ctx, { D = 16.5, pinY = 6.7 } = {}) {
  const k = new Kit(ctx)
  const W = 17, T = 1.2
  const tex = canvasTex(W, D, '#17191d', g => {
    for (const [x, y, s] of [[2.6, 1.8, 'IN+'], [W - 2.6, 1.8, 'IN-'], [2.6, D - 1.8, 'OUT+'], [W - 2.6, D - 1.8, 'OUT-']]) {
      pad(g, x, y, 1.1, 0.5); text(g, s, x, y + (y < 5 ? 2.1 : -2.1), 0.95, { weight: 700 })
    }
    traces(g, '#24272c', [[[3, 4], [6, 8], [6, 14]], [[14, 4], [14, 18]]], 0.6)
  })
  k.board(W, D, T, 'pcbBlack', tex)
  for (const [x, y] of [[-5.9, pinY], [5.9, pinY], [-5.9, -pinY], [5.9, -pinY]]) k.malePins(1, x, y, 'y', { plastic: false, length: 4.5 })
  k.box(5.4, 5.4, 4, 'inductorGrey', -2.6, -1.4, T)
  k.ic(4.9, 3.9, 1.5, 3.4, 2.6, T, 4, false)
  k.box(4.3, 2.6, 2.1, 'smdCap', 3.8, -3.6, T)
  k.caps([[-4.5, 4.4, 0], [0, 4.6, 1], [0.6, -4.8, 0]], T)
  return k.done()
}

// ── LiPo pouch, 53 × 35 × 10 mm ──────────────────────────────────────
// origin: centre of the pouch bottom. Protection board and leads at the −X end.
function lipo(ctx) {
  const k = new Kit(ctx)
  k.rbox(50, 35, 10, 2.4, 'pouch', 1.5, 0, 0)
  k.box(3.4, 33, 8.4, 'kapton', -24.9, 0, 0.8)
  k.decal(44, 31, canvasTex(44, 31, '#e3c34a', g => {
    rect(g, 0, 0, 44, 5, '#1d4fa8')
    text(g, 'Li-Po', 22, 2.5, 2.4, { color: '#fff', weight: 700 })
    text(g, '3.7V  2000mAh', 22, 11.5, 4.2, { color: '#1b1b1b', weight: 800 })
    text(g, '7.4 Wh', 22, 17.5, 2.4, { color: '#1b1b1b', weight: 600 })
  }), 2, 0, 10)
  return k.done()
}

// ── 20 mm round rocker switch, SPST 2-pin (snap-in) ──────────────────
// origin: centre of the front-wall hole on the OUTSIDE surface (Y = 0). Body extends toward +Y.
function rocker(ctx, { wall = 2.8 } = {}) {
  const k = new Kit(ctx)
  k.cyl(11.6, 2.2, 'switchBlack', 0, -1.1, 0, 'y', 40)
  k.cyl(8.6, 2.6, 'rocker', 0, -2.6, 0, 'y', 40)
  const face = k.add(new THREE.PlaneGeometry(17, 17), ctx.texMat('decal', canvasTex(17, 17, null, g => {
    g.strokeStyle = '#f2f2f2'; g.lineWidth = 0.75
    g.beginPath(); g.ellipse(4.6, 8.5, 1.35, 1.75, 0, 0, Math.PI * 2); g.stroke()
    g.lineWidth = 0.8; g.beginPath(); g.moveTo(12.4, 6.6); g.lineTo(12.4, 10.4); g.stroke()
  }), true), 0, -4.0, 0)
  face.rotation.x = Math.PI / 2
  k.cyl(10, 16, 'switchBlack', 0, wall + 8, 0, 'y', 36)
  for (const s of [-1, 1]) k.box(3, 7, 1.6, 'switchBlack', s * 10.2, wall + 2.6, -0.8) // snap tabs
  for (const s of [-1, 1]) {
    k.box(0.8, 7, 4.8, 'usbMetal', s * 3.4, wall + 16 + 3.5, -2.4)
  }
  return k.done()
}

// ── insulated female spade crimp (clear sleeve) on a switch terminal ──
// origin: terminal tip; the wire leaves toward +Y.
function crimp(ctx, { color = 'red' } = {}) {
  const k = new Kit(ctx)
  k.box(1.6, 9, 5.4, 'usbMetal', 0, 4.5, -2.7)
  k.rbox(4.2, 12.5, 6.4, 1.8, 'clearSleeve', 0, 6.2, -3.2)
  k.cyl(1.1, 5, 'wire_' + color, 0, 10.5, 0, 'y')
  return k.done()
}

// ── USB-C panel socket, 2-pin, with stadium flange ───────────────────
// origin: centre of the opening on the OUTSIDE of the left wall (X = −30). Body extends toward +X.
function usbcPanel(ctx) {
  const k = new Kit(ctx)
  const stadium = (w, h, r) => {
    const s = new THREE.Shape()
    s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2)
    s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5)
    return s
  }
  // shapes are drawn in (Y, Z) and extruded along +X
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))
  const extrude = (shape, depth, mat, x, bevel = 0.3) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 24 })
    g.applyMatrix4(basis)
    return k.add(g, mat, x, 0, 0)
  }
  extrude(stadium(16, 8.2, 4.1), 1.4, 'switchBlack', -1.6)          // flange, front face at x = −1.9
  extrude(stadium(8.4, 2.8, 1.4), 0.1, 'portDark', -2.0, 0)           // dark opening
  const ring = stadium(9.2, 3.6, 1.8)
  ring.holes.push(stadium(8.4, 2.8, 1.4))
  extrude(ring, 1.0, 'usbMetal', -2.3, 0)                              // metal shell
  k.box(0.3, 6.4, 0.7, 'tongue', -2.1, 0, -0.35)
  k.box(9, 10.5, 7.6, 'switchBlack', 2.8 + 4.5, 0, -3.8)
  k.rbox(10, 12.5, 9.2, 3, 'tapeBlue', 2.8 + 6.5, 0, -4.6) // insulating tape over the back (as in the photos)
  return k.done()
}

// ── external active GPS antenna (puck with magnet base) ──────────────
// origin: centre of the puck bottom. Cable leaves on the −X side.
function gpsPuck(ctx) {
  const k = new Kit(ctx)
  // black square puck with soft, rounded top edges (shape from the antenna photo; size typical)
  k.rbox(30, 27, 1, 0.4, 'switchBlack', 0, 0, 0)
  const s = new THREE.Shape(), w = 16, d = 14.5, r = 5
  s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r)
  s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r)
  s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d)
  let shell = new THREE.ExtrudeGeometry(s, { depth: 6, bevelThickness: 3.5, bevelSize: 3, bevelSegments: 8, curveSegments: 12 })
  shell.deleteAttribute('uv'); shell.deleteAttribute('normal')
  shell = mergeVertices(shell, 0.01); shell.computeVertexNormals()   // soft shading over the rounded edges
  k.add(shell, 'puck', 0, 0, 4.4)
  k.cyl(1.6, 6, 'switchBlack', -21.5, 0, 3.5, 'x', 20, 2.2)
  return k.done()
}

// ── GPS SMA bulkhead jack (right wall, below the PCB) with the antenna's SMA plug screwed on ──
// Mounted the same way as the LTE jack. origin: centre of the hole on the OUTSIDE of the right wall (X = 115).
// Plug and antenna cable extend toward +X; the u.FL pigtail leaves the jack toward −X inside. Typical SMA proportions.
function gpsSma(ctx) {
  const k = new Kit(ctx)
  // bulkhead jack
  k.cyl(3.1, 12, 'gold', 1, 0, 0, 'x', 24)               // threaded barrel through the wall
  k.cyl(4.6, 2.2, 'gold', 1.1, 0, 0, 'x', 6)             // hex nut
  k.cyl(4.0, 1.0, 'gold', 2.6, 0, 0, 'x', 28)            // washer
  k.cyl(3.9, 2, 'gold', -6, 0, 0, 'x', 6)                // inner hex (inside the wall)
  k.cyl(1.6, 3, 'gold', -8.5, 0, 0, 'x', 16)             // pigtail crimp
  k.cyl(1.0, 3, 'switchBlack', -11.5, 0, 0, 'x', 16, 1.3) // heat-shrink
  // antenna cable: SMA male plug
  k.cyl(4.0, 6.5, 'gold', 6.4, 0, 0, 'x', 6)             // coupling nut (8 mm hex)
  k.cyl(2.4, 4.5, 'gold', 11.9, 0, 0, 'x', 20)           // crimp ferrule
  k.cyl(2.1, 5, 'switchBlack', 16.6, 0, 0, 'x', 20, 1.4) // strain-relief boot
  return k.done()
}

// ── LTE rubber-duck antenna on an SMA bulkhead jack (right wall) ─────
// origin: centre of the SMA hole on the OUTSIDE of the right wall (X = 115). Antenna extends +X then up.
function lteAntenna(ctx) {
  const k = new Kit(ctx)
  k.cyl(3.1, 12, 'gold', 1, 0, 0, 'x', 24)             // threaded barrel through the wall
  k.cyl(4.6, 2.2, 'gold', 1.1, 0, 0, 'x', 6)           // hex nut
  k.cyl(4.0, 1.0, 'gold', 2.6, 0, 0, 'x', 28)          // washer
  k.cyl(4.6, 10, 'antennaBlack', 8, 0, 0, 'x', 32)     // knurled base
  k.add(new THREE.SphereGeometry(5.2, 28, 18), 'antennaBlack', 14.5, 0, 0)
  k.cyl(5.0, 96, 'antennaBlack', 14.5, 0, 4, 'z', 32, 4.1)
  k.add(new THREE.SphereGeometry(4.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 'antennaBlack', 14.5, 0, 100).rotation.x = Math.PI / 2
  return k.done()
}

// ── the same antenna on V2, without its jack: base along +X, then hanging down (−Y) ──
// origin: end of the jack thread where the antenna base starts.
function lteWhip(ctx) {
  const k = new Kit(ctx)
  k.cyl(4.6, 10, 'antennaBlack', 5, 0, 0, 'x', 32)
  k.add(new THREE.SphereGeometry(5.2, 28, 18), 'antennaBlack', 11.5, 0, 0)
  k.cyl(4.1, 96, 'antennaBlack', 11.5, -52, 0, 'y', 32, 5.0)
  k.add(new THREE.SphereGeometry(4.1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 'antennaBlack', 11.5, -100, 0)
  return k.done()
}

// ── female header strip on the carrier PCB ───────────────────────────
// origin: centre of the strip bottom (on the PCB surface).
function femaleHeader(ctx, { n = 8, axis = 'y', h = 8.5 } = {}) {
  const k = new Kit(ctx)
  const L = n * 2.54
  const w = axis === 'x' ? L : 2.54, d = axis === 'y' ? L : 2.54
  k.box(w, d, h, 'header')
  k.decal(w, d, canvasTex(w, d, '#141518', g => {
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * 2.54
      rect(g, (axis === 'x' ? c : 1.27) - 0.5, (axis === 'y' ? c : 1.27) - 0.5, 1, 1, '#050505')
    }
  }), 0, 0, h)
  return k.done()
}

// ── white 2-pin JST-XH housing (battery on J_BAT) ────────────────────
function jst(ctx) {
  const k = new Kit(ctx)
  k.box(7.4, 5.8, 6.2, 'whitePlastic')
  k.box(5.6, 3.2, 0.2, 'portDark', 0, 0.4, 6.2)
  return k.done()
}

// ── radial electrolytic capacitor ────────────────────────────────────
function electrolytic(ctx, { r = 4, h = 12.5 } = {}) {
  const k = new Kit(ctx)
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), ctx.texMat('capacitor', canvasTex(2 * Math.PI * r, h, '#16243f', g => {
    rect(g, 2 * Math.PI * r * 0.62, 0, 5, h, '#9aa6b8')
    for (let i = 0; i < 4; i++) text(g, '−', 2 * Math.PI * r * 0.62 + 2.5, 1.8 + i * 3, 2.2, { color: '#16243f', weight: 800 })
    text(g, '1000µF', 2 * Math.PI * r * 0.3, h / 2, 1.6, { color: '#dde3ec', rot: -Math.PI / 2 })
  })))
  sleeve.rotation.x = Math.PI / 2
  sleeve.position.z = h / 2
  k.root.add(sleeve)
  k.cyl(r - 0.4, 0.3, 'shield', 0, 0, h)
  k.decal(2 * r - 1, 2 * r - 1, canvasTex(8, 8, null, g => { g.strokeStyle = '#7d828a'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(4, 1.5); g.lineTo(4, 6.5); g.moveTo(1.5, 4); g.lineTo(6.5, 4); g.stroke() }), 0, 0, h + 0.3)
  k.cyl(r - 0.2, 0.6, 'rubberBlack', 0, 0, -0.1)
  return k.done()
}

const builders = { esp32, a7670, neo6m, cd42, buck, lipo, rocker, crimp, usbcPanel, gpsPuck, gpsSma, lteAntenna, lteWhip, femaleHeader, jst, electrolytic }

// Merge meshes that share a material into one mesh (fewer draw calls). Builders get one material per
// name and part from ctx.mat, so a 30-mesh module usually collapses to under ten draws.
function mergeByMaterial(root) {
  root.updateMatrixWorld(true)
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
  const buckets = new Map()
  root.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.map) return
    if (!buckets.has(o.material)) buckets.set(o.material, [])
    buckets.get(o.material).push(o)
  })
  for (const [mat, meshes] of buckets) {
    if (meshes.length < 2) continue
    const geos = meshes.map(m => {
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone())
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
      return g
    })
    const merged = mergeGeometries(geos)
    if (!merged) continue
    geos.forEach(g => g.dispose())
    for (const m of meshes) { m.parent.remove(m); m.geometry.dispose() }
    root.add(new THREE.Mesh(merged, mat))
  }
  return root
}

export function buildModel(name, ctx, args = {}) {
  const b = builders[name]
  if (!b) throw new Error(`Unknown model: ${name}`)
  // one material per name within a model, so meshes can be merged
  const cache = new Map()
  const shared = { ...ctx, mat: n => { if (!cache.has(n)) cache.set(n, ctx.mat(n)); return cache.get(n) } }
  return mergeByMaterial(b(shared, args))
}
