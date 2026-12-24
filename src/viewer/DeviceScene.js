// Three.js scene for the MindoGo tracker explorer. opts.model is one entry of viewer/deviceModels.js.
// Parts are defined in case coordinates. V1 stands on a floor: the root group converts case (X, Y, Z-up)
// into three.js world (x = X - 42.5, y = Z, z = 40 - Y). V2 hangs on a wall: its case frame is the world frame.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { deviceModels } from './deviceModels.js'
import { buildModel } from './models.js'

const ACCENT = new THREE.Color('#22d3ee')

function makeMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial(o)
  return {
    casing: std({ color: '#2b2e33', roughness: 0.78, metalness: 0.0 }),
    header: std({ color: '#111214', roughness: 0.6 }),
    boardBlack: std({ color: '#16181c', roughness: 0.55 }),
    boardGreen: std({ color: '#1f6b3a', roughness: 0.5 }),
    boardBlue: std({ color: '#1e3f8f', roughness: 0.5 }),
    shield: std({ color: '#c9ccd1', roughness: 0.32, metalness: 0.85 }),
    metal: std({ color: '#b8bcc2', roughness: 0.35, metalness: 0.9 }),
    silver: std({ color: '#d9dce0', roughness: 0.25, metalness: 0.9 }),
    gold: std({ color: '#d6a743', roughness: 0.3, metalness: 0.95 }),
    chip: std({ color: '#0d0d0f', roughness: 0.45 }),
    inductor: std({ color: '#2c2c2e', roughness: 0.7 }),
    trimmer: std({ color: '#2f63d8', roughness: 0.5 }),
    resistor: std({ color: '#d7c7a1', roughness: 0.6 }),
    capacitor: std({ color: '#1b2a4a', roughness: 0.45 }),
    ceramic: std({ color: '#d98c2b', roughness: 0.5 }),
    ceramicPatch: std({ color: '#cbb48a', roughness: 0.7 }),
    battery: std({ color: '#5b6573', roughness: 0.4, metalness: 0.4 }),
    batteryLabel: std({ color: '#c8b05a', roughness: 0.6 }),
    black: std({ color: '#141518', roughness: 0.6 }),
    rocker: std({ color: '#1c1d20', roughness: 0.35 }),
    rubber: std({ color: '#e9e9e6', roughness: 0.85 }),
    screw: std({ color: '#a9adb3', roughness: 0.3, metalness: 0.9 }),
    ledRed: std({ color: '#ff3b3b', emissive: '#ff2020', emissiveIntensity: 0.9, roughness: 0.2, transparent: true, opacity: 0.92 }),
    ledGreen: std({ color: '#2cff6a', emissive: '#18e050', emissiveIntensity: 0.9, roughness: 0.2, transparent: true, opacity: 0.92 }),
    ledBlue: std({ color: '#4f8dff', emissive: '#2a6bff', emissiveIntensity: 0.9, roughness: 0.2, transparent: true, opacity: 0.92 }),
    ledRedSmd: std({ color: '#ff3030', emissive: '#ff1010', emissiveIntensity: 1.2 }),
    wire_red: std({ color: '#d32f2f', roughness: 0.5 }),
    wire_black: std({ color: '#1a1a1a', roughness: 0.5 }),
    wire_yellow: std({ color: '#e0b020', roughness: 0.5 }),
    wire_leg: std({ color: '#c0c4c8', roughness: 0.3, metalness: 0.9 }),
    wire_coax: std({ color: '#2a2a2a', roughness: 0.6 }),
    // detailed module models (viewer/models.js)
    pcbBlack: std({ color: '#15171b', roughness: 0.5 }),
    pcbGreen: std({ color: '#1f7a3c', roughness: 0.5 }),
    pcbGreenDark: std({ color: '#1c4d2c', roughness: 0.5 }),
    pcbBlue: std({ color: '#20448f', roughness: 0.5 }),
    usbMetal: std({ color: '#9fa4aa', roughness: 0.38, metalness: 0.85 }),
    portDark: std({ color: '#060607', roughness: 0.9 }),
    tongue: std({ color: '#2a2b2e', roughness: 0.5 }),
    buttonBlack: std({ color: '#151515', roughness: 0.5 }),
    buttonWhite: std({ color: '#e8e6e0', roughness: 0.45 }),
    whitePlastic: std({ color: '#ecebe6', roughness: 0.55 }),
    smdBlack: std({ color: '#121212', roughness: 0.5 }),
    smdCap: std({ color: '#b8925e', roughness: 0.55 }),
    solder: std({ color: '#cfd2d6', roughness: 0.25, metalness: 0.9 }),
    inductorGrey: std({ color: '#4a4c50', roughness: 0.7 }),
    ledBlueSmd: std({ color: '#3a7bff', emissive: '#1f5cff', emissiveIntensity: 1.1 }),
    ledGreenSmd: std({ color: '#2cff6a', emissive: '#18e050', emissiveIntensity: 1.0 }),
    pouch: std({ color: '#b9bdc3', roughness: 0.32, metalness: 0.75 }),
    kapton: std({ color: '#c98a1e', roughness: 0.4, transparent: true, opacity: 0.9 }),
    switchBlack: std({ color: '#18191c', roughness: 0.55 }),
    clearSleeve: std({ color: '#f4f4f2', roughness: 0.15, transparent: true, opacity: 0.45, depthWrite: false }),
    tapeBlue: std({ color: '#3b5bd6', roughness: 0.35, transparent: true, opacity: 0.85 }),
    puck: std({ color: '#1b1c1e', roughness: 0.7 }),
    antennaBlack: std({ color: '#17181a', roughness: 0.62 }),
    // V2 case, cradle and lights
    v2Cradle: std({ color: '#212326', roughness: 0.8 }),
    v2Green: std({ color: '#5d7f6b', roughness: 0.75 }),
    v2Latch: std({ color: '#7fa08d', roughness: 0.7 }),
    v2White: std({ color: '#f2f2ee', roughness: 0.6 }),
    v2Keeper: std({ color: '#6b6f74', roughness: 0.75 }),
    v2LensOn: std({ color: '#0c7a34', emissive: '#19e055', emissiveIntensity: 1.3, roughness: 0.3 }),
    v2Lens: std({ color: '#c9d2d3', roughness: 0.3, transparent: true, opacity: 0.9 }),
    wire_white: std({ color: '#e6e6e2', roughness: 0.5 }),
    rubberBlack: std({ color: '#0f0f10', roughness: 0.9 }),
    holeDark: std({ color: '#050505', roughness: 1 }),
    decal: std({ color: '#ffffff', roughness: 0.6, transparent: true, alphaTest: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  }
}

const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export class DeviceScene {
  constructor(container, opts = {}) {
    this.container = container
    this.opts = opts
    this.model = opts.model || deviceModels.v1
    this.wall = this.model.orient === 'wall'
    this.reducedMotion = !!opts.reducedMotion
    this.lite = !!opts.lite
    this.onSelect = opts.onSelect || (() => {})
    this.onHover = opts.onHover || (() => {})
    this.onLoad = opts.onLoad || (() => {})
    this.onError = opts.onError || (() => {})
    this.partObjects = new Map() // id -> { group, meshes, def }
    this.visible = new Map(this.model.parts.map(p => [p.id, true]))
    this.explode = 0
    this.explodeTarget = 0
    this.casingOpacity = 1
    this.selected = null
    this.hovered = null
    this.isolated = null
    this.camTween = null
    this.running = true
    this._init()
  }

  _init() {
    const { container } = this
    const { views } = this.model
    const w = container.clientWidth, h = container.clientHeight
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(this.lite ? 1 : Math.min(window.devicePixelRatio, 2))
    renderer.setSize(w, h)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.shadowMap.enabled = !this.lite
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.domElement.style.touchAction = 'none'
    container.appendChild(renderer.domElement)
    this.renderer = renderer

    const scene = new THREE.Scene()
    this.scene = scene
    const pmrem = new THREE.PMREMGenerator(renderer)
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = this.envTex
    pmrem.dispose()

    const camera = new THREE.PerspectiveCamera(32, w / h, 1, 6000)
    camera.position.set(...views[0].pos)
    this.camera = camera

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(...views[0].target)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.minDistance = 60
    controls.maxDistance = 1100
    controls.autoRotateSpeed = 0.8
    controls.screenSpacePanning = true
    controls.update()
    this.controls = controls

    const hemi = new THREE.HemisphereLight('#ffffff', '#40444c', 0.5)
    scene.add(hemi)
    const key = new THREE.DirectionalLight('#ffffff', 1.6)
    key.position.set(180, 320, 220)
    key.castShadow = !this.lite
    key.shadow.mapSize.set(2048, 2048)
    Object.assign(key.shadow.camera, { left: -220, right: 220, top: 220, bottom: -220, near: 10, far: 900 })
    key.shadow.bias = -0.0004
    scene.add(key)
    const rim = new THREE.DirectionalLight('#9cc8ff', 0.5)
    rim.position.set(-250, 120, -260)
    scene.add(rim)

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.ShadowMaterial({ opacity: 0.16 }))
    if (this.wall) ground.position.z = -4.85 // the vehicle panel behind the cradle
    else { ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05 }
    ground.receiveShadow = true
    scene.add(ground)
    this.ground = ground

    // case → world
    const root = new THREE.Group()
    if (!this.wall) { root.rotation.x = -Math.PI / 2; root.position.set(-42.5, 0, 40) }
    scene.add(root)
    this.root = root

    this.materials = makeMaterials()
    this._buildParts()

    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
    this._bindEvents()

    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(container)
    this.clock = new THREE.Clock()
    renderer.setAnimationLoop(() => this._tick())
  }

  _material(name, partId) {
    const base = this.materials[name] || this.materials.metal
    const m = base.clone()
    m.userData.baseEmissive = base.emissive ? base.emissive.clone() : new THREE.Color(0)
    m.userData.baseEmissiveIntensity = base.emissiveIntensity ?? 1
    m.userData.baseOpacity = base.opacity
    m.userData.baseTransparent = base.transparent
    m.userData.partId = partId
    return m
  }

  // material with a canvas texture (used by viewer/models.js)
  _texMaterial(name, tex, partId, isDecal = false) {
    const m = this._material(isDecal ? 'decal' : name, partId)
    m.color.set('#ffffff')
    m.map = tex
    return m
  }

  _buildParts() {
    const loader = new STLLoader()
    const texLoader = new THREE.TextureLoader()
    let pending = 0
    const done = () => { if (--pending === 0) this.onLoad() }
    pending++
    // one file with all CAD meshes of the model (V2); parts pick their meshes by node name
    let glbNodes = null
    if (this.model.glb) {
      glbNodes = new GLTFLoader().loadAsync(this.model.glb).then(g => {
        const nodes = {}
        g.scene.traverse(o => { if (o.isMesh) nodes[o.name] = o.geometry })
        return nodes
      })
      glbNodes.catch(() => this.onError(this.model.glb))
    }

    for (const def of this.model.parts) {
      const group = new THREE.Group()
      group.userData.partId = def.id
      const meshes = []
      const add = (geo, matName, matOverride) => {
        const mesh = new THREE.Mesh(geo, matOverride || this._material(matName, def.id))
        mesh.castShadow = !this.lite
        mesh.receiveShadow = !this.lite
        mesh.userData.partId = def.id
        group.add(mesh)
        meshes.push(mesh)
        return mesh
      }
      for (const p of def.prims || []) {
        if (p.type === 'box') {
          const m = add(new THREE.BoxGeometry(...p.s), p.mat)
          m.position.set(...p.c)
        } else if (p.type === 'cyl') {
          const m = add(new THREE.CylinderGeometry(p.r, p.r, p.h, 32), p.mat)
          m.position.set(...p.c)
          if (p.axis === 'z') m.rotation.x = Math.PI / 2
          else if (p.axis === 'x') m.rotation.z = Math.PI / 2
        } else if (p.type === 'pcb') {
          const side = this._material('boardGreen', def.id)
          const mk = (url, mirror) => {
            pending++
            const t = texLoader.load(url, done, undefined, done)
            t.colorSpace = THREE.SRGBColorSpace
            t.anisotropy = 8
            if (mirror) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1 }
            const m = this._material('boardGreen', def.id)
            m.color.set('#ffffff')
            m.map = t
            m.roughness = 0.55
            return m
          }
          const top = mk('models/pcb-top.png', false), bottom = mk('models/pcb-bottom.png', true)
          const geo = new THREE.BoxGeometry(...p.s)
          const mesh = new THREE.Mesh(geo, [side, side, side, side, top, bottom])
          mesh.position.set(...p.c)
          mesh.castShadow = mesh.receiveShadow = !this.lite
          mesh.userData.partId = def.id
          group.add(mesh)
          meshes.push(mesh)
        } else if (p.type === 'model') {
          const model = buildModel(p.name, {
            mat: n => this._material(n, def.id),
            texMat: (n, tex, isDecal) => this._texMaterial(n, tex, def.id, isDecal),
          }, p.args)
          model.position.set(...p.c)
          if (p.rot) model.rotation.z = THREE.MathUtils.degToRad(p.rot)
          group.add(model)
          model.traverse(o => {
            if (!o.isMesh) return
            o.castShadow = !this.lite && !o.material.transparent
            o.receiveShadow = !this.lite
            o.userData.partId = def.id
            meshes.push(o)
          })
        } else if (p.type === 'glb') {
          pending++
          glbNodes.then(nodes => {
            add(toCreasedNormals(nodes[p.node], 0.6), p.mat)
            if (def.casing) this._applyCasing()
          }).catch(() => this.onError(p.node)).finally(done)
        } else if (p.type === 'board') {
          this._addBoard(p, def, add, url => {
            pending++
            const t = texLoader.load(url, done, undefined, done)
            t.colorSpace = THREE.SRGBColorSpace
            t.anisotropy = 8
            return t
          })
        } else if (p.type === 'stl') {
          pending++
          loader.load(p.url, geo => {
            geo.computeVertexNormals()
            add(geo, p.mat)
            this._applyCasing()
            done()
          }, undefined, () => { this.onError(p.url); done() })
        }
      }
      for (const wdef of def.wires || []) {
        const curve = new THREE.CatmullRomCurve3(wdef.pts.map(q => new THREE.Vector3(...q)), false, 'catmullrom', 0.3)
        add(new THREE.TubeGeometry(curve, wdef.seg || 48, wdef.r || 0.5, 8, false), 'wire_' + wdef.color)
      }
      const offset = new THREE.Vector3(...(def.explode || [0, 0, 0]))
      this.root.add(group)
      this.partObjects.set(def.id, { group, meshes, def, offset })
    }
    done()
  }

  // Circuit board with a free outline: extruded edge plus a textured face on each side.
  _addBoard(p, def, add, loadTex) {
    const shape = new THREE.Shape(p.outline.map(q => new THREE.Vector2(...q)))
    for (const [x, y] of p.holes) shape.holes.push(new THREE.Path().absarc(x, y, p.r, 0, Math.PI * 2, true))
    const [bx, by, bw, bh] = p.box
    const face = (url, z, back) => {
      const geo = new THREE.ShapeGeometry(shape, 24)
      const pos = geo.attributes.position, uv = geo.attributes.uv
      for (let i = 0; i < pos.count; i++) {
        const u = (pos.getX(i) - bx) / bw
        uv.setXY(i, back ? 1 - u : u, (pos.getY(i) - by) / bh)
      }
      if (back) { // seen from behind
        const idx = geo.index.array
        for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]
        geo.computeVertexNormals()
      }
      const m = this._material('boardGreen', def.id)
      m.color.set('#ffffff')
      m.map = loadTex(url)
      m.roughness = 0.55
      add(geo, null, m).position.z = z
    }
    add(new THREE.ExtrudeGeometry(shape, { depth: p.t, bevelEnabled: false, curveSegments: 24 }), 'boardGreen').position.z = p.z
    face(p.top, p.z + p.t + 0.02, false)
    face(p.bottom, p.z - 0.02, true)
  }

  _bindEvents() {
    const el = this.renderer.domElement
    let down = null
    this._onDown = e => { down = { x: e.clientX, y: e.clientY } }
    this._onUp = e => {
      if (!down) return
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y)
      down = null
      if (moved > 5) return
      const id = this._pick(e)
      this.select(id, true)
      this.onSelect(id)
    }
    this._onMove = e => {
      if (e.pointerType === 'touch') return
      this._lastMove = e
      if (this._moveQueued) return
      this._moveQueued = true
      requestAnimationFrame(() => {
        this._moveQueued = false
        const ev = this._lastMove
        const id = this._pick(ev)
        if (id !== this.hovered) {
          this.hovered = id
          this._refreshHighlight()
          el.style.cursor = id ? 'pointer' : 'grab'
        }
        const r = el.getBoundingClientRect()
        this.onHover(id, ev.clientX - r.left, ev.clientY - r.top)
      })
    }
    this._onLeave = () => { this.hovered = null; this._refreshHighlight(); this.onHover(null) }
    el.addEventListener('pointerdown', this._onDown)
    el.addEventListener('pointerup', this._onUp)
    el.addEventListener('pointermove', this._onMove)
    el.addEventListener('pointerleave', this._onLeave)
    this.controls.addEventListener('start', () => { this.camTween = null; this.userInteracting = true })
    this.controls.addEventListener('end', () => { this.userInteracting = false })
  }

  _pick(e) {
    const r = this.renderer.domElement.getBoundingClientRect()
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const targets = []
    for (const { group, meshes, def } of this.partObjects.values()) {
      if (!group.visible || def.wiring) continue
      if (def.casing && this.casingOpacity < 0.35) continue // see-through casing should not block picking
      targets.push(...meshes)
    }
    const hit = this.raycaster.intersectObjects(targets, false)[0]
    return hit ? hit.object.userData.partId : null
  }

  // ── Public API ────────────────────────────────────────────────────────
  setPartVisible(id, v) { this.visible.set(id, v); this._applyVisibility() }
  setGroupVisible(groupId, v) {
    for (const p of this.model.parts) if (p.group === groupId) this.visible.set(p.id, v)
    this._applyVisibility()
  }
  isPartVisible(id) { return this.visible.get(id) }

  setCasingOpacity(o) { this.casingOpacity = o; this._applyCasing() }

  setExplode(e, instant = false) {
    this.explodeTarget = e
    if (instant || this.reducedMotion) { this.explode = e; this._applyExplode() }
  }

  showCompactView() { this._tweenCamera(...this.model.compactCamera.map(p => new THREE.Vector3(...p))) }

  setAutoRotate(v) { this.controls.autoRotate = v }

  setLite(v) {
    this.lite = v
    this.renderer.setPixelRatio(v ? 1 : Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = !v
    this.scene.traverse(o => { if (o.isMesh && o !== this.ground) { o.castShadow = !v; o.receiveShadow = !v } })
    this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => (m.needsUpdate = true)) })
    this.resize()
  }

  isolate(id) { this.isolated = id; this._applyVisibility() }

  select(id, fromScene = false) {
    this.selected = id && this.partObjects.has(id) ? id : null
    this._refreshHighlight()
    if (this.selected && !fromScene) this.focus(this.selected)
  }

  focus(id) {
    const obj = this.partObjects.get(id)
    if (!obj) return
    const box = new THREE.Box3().setFromObject(obj.group)
    if (box.isEmpty()) return
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3()).length()
    const dir = this.camera.position.clone().sub(this.controls.target).normalize()
    const dist = THREE.MathUtils.clamp(size * 3 + 130, 190, 700) // keep the device in context around the part
    this._tweenCamera(center.clone().add(dir.multiplyScalar(dist)), center)
  }

  setView(viewId) {
    const v = this.model.views.find(x => x.id === viewId)
    if (!v) return
    this._tweenCamera(new THREE.Vector3(...v.pos), new THREE.Vector3(...v.target))
  }

  // Camera for the exploded view, when the model defines one (V2: from the side, so the lid hides nothing)
  // closer < 1 moves the camera in (home page preview)
  setExplodeView(closer = 1) {
    const v = this.model.explodeCamera
    if (!v) return
    const target = new THREE.Vector3(...v[1])
    this._tweenCamera(new THREE.Vector3(...v[0]).sub(target).multiplyScalar(closer).add(target), target)
  }

  reset() {
    this.isolate(null)
    this.select(null, true)
    this.setView('iso')
  }

  // Screen positions of hotspot anchors (in CSS pixels, relative to the canvas)
  hotspotPositions() {
    const out = []
    const w = this.container.clientWidth, h = this.container.clientHeight
    const v = new THREE.Vector3()
    // closed, opaque casing: label only what can be seen from outside
    const shell = this.partObjects.get(this.model.shellId)?.group
    const closed = shell?.visible && this.casingOpacity >= 0.6 && this.explode < 0.1
    for (const { group, def } of this.partObjects.values()) {
      if (!def.hotspot || !group.visible || !def.anchor) continue
      if (def.casing && this.casingOpacity < 0.35) continue
      if (closed && !def.exterior) continue
      v.set(...def.anchor)
      group.localToWorld(v)
      v.project(this.camera)
      if (v.z > 1 || v.z < -1) continue
      out.push({ id: def.id, x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h })
    }
    return out
  }

  screenshot() {
    this.renderer.render(this.scene, this.camera)
    return this.renderer.domElement.toDataURL('image/png')
  }

  setRunning(v) { this.running = v }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight
    if (!w || !h) return
    const aspect = w / h
    this.camera.aspect = aspect
    // keep the horizontal field of view on narrow / portrait stages so the device is not cropped
    const t = Math.tan(THREE.MathUtils.degToRad(16))
    this.camera.fov = aspect >= 1.4 ? 32 : THREE.MathUtils.radToDeg(2 * Math.atan((t * 1.4) / aspect))
    if (this.opts.minFov) this.camera.fov = Math.max(this.camera.fov, this.opts.minFov) // tall models on wide stages
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
  }

  dispose() {
    this.renderer.setAnimationLoop(null)
    this.ro.disconnect()
    const el = this.renderer.domElement
    el.removeEventListener('pointerdown', this._onDown)
    el.removeEventListener('pointerup', this._onUp)
    el.removeEventListener('pointermove', this._onMove)
    el.removeEventListener('pointerleave', this._onLeave)
    this.controls.dispose()
    this.scene.traverse(o => {
      if (o.geometry) o.geometry.dispose()
      if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose() })
    })
    this.envTex.dispose()
    this.renderer.dispose()
    el.remove()
  }

  // ── Internals ─────────────────────────────────────────────────────────
  _applyVisibility() {
    for (const [id, { group, def }] of this.partObjects) {
      let v = this.visible.get(id)
      if (this.isolated) v = id === this.isolated
      if (def.wiring && this.explode > 0.02) v = false
      group.visible = v
    }
  }

  _applyCasing() {
    const o = this.casingOpacity
    for (const { def, meshes } of this.partObjects.values()) {
      if (!def.casing) continue
      for (const m of meshes) {
        const mat = m.material
        mat.transparent = o < 0.999
        mat.opacity = o
        mat.depthWrite = o >= 0.999
        m.castShadow = o > 0.5 && !this.lite
        m.renderOrder = o < 0.999 ? 2 : 0
        mat.needsUpdate = true
      }
    }
  }

  _applyExplode() {
    for (const { group, offset } of this.partObjects.values()) group.position.copy(offset).multiplyScalar(this.explode)
    // keep the shadow catcher under the lowest part
    if (this.wall) this.ground.visible = this.explode < 0.02 // no panel behind the exploded parts
    else this.ground.position.y = Math.min(0, -34 * this.explode) - 0.05
    this._applyVisibility()
  }

  _refreshHighlight() {
    for (const [id, { meshes }] of this.partObjects) {
      const level = id === this.selected ? 0.55 : id === this.hovered ? 0.22 : 0
      for (const mesh of meshes) {
        for (const mat of [].concat(mesh.material)) {
          if (!mat.emissive) continue
          if (level > 0) { mat.emissive.copy(ACCENT); mat.emissiveIntensity = level }
          else { mat.emissive.copy(mat.userData.baseEmissive || new THREE.Color(0)); mat.emissiveIntensity = mat.userData.baseEmissiveIntensity ?? 1 }
        }
      }
    }
  }

  _tweenCamera(pos, target) {
    if (this.reducedMotion) {
      this.camera.position.copy(pos)
      this.controls.target.copy(target)
      this.controls.update()
      return
    }
    this.camTween = { t: 0, dur: 0.75, p0: this.camera.position.clone(), t0: this.controls.target.clone(), p1: pos, t1: target }
  }

  _tick() {
    if (!this.running) return
    const dt = Math.min(this.clock.getDelta(), 0.05)
    if (this.camTween) {
      const tw = this.camTween
      tw.t += dt / tw.dur
      const k = ease(Math.min(tw.t, 1))
      this.camera.position.lerpVectors(tw.p0, tw.p1, k)
      this.controls.target.lerpVectors(tw.t0, tw.t1, k)
      if (tw.t >= 1) this.camTween = null
    }
    if (Math.abs(this.explode - this.explodeTarget) > 0.0005) {
      this.explode += (this.explodeTarget - this.explode) * Math.min(1, dt * 7)
      if (Math.abs(this.explode - this.explodeTarget) < 0.001) this.explode = this.explodeTarget
      this._applyExplode()
    }
    if (this.opts.swing && this.controls.autoRotate) {
      const a = this.controls.getAzimuthalAngle(), v = Math.abs(this.controls.autoRotateSpeed)
      if (a > 0.85) this.controls.autoRotateSpeed = v
      else if (a < -0.6) this.controls.autoRotateSpeed = -v
    }
    this.controls.update()
    this.renderer.render(this.scene, this.camera)
    if (this.opts.onFrame) this.opts.onFrame()
  }
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}
