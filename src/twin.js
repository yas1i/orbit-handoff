// WAJD Orbit · MIT licensed
// A 3D view that draws each record where that system says the tote is.
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { cases, withCamera, withPlate } from './deliveries.mjs'
import { cells, modes, runLine, ORDER, FAILS } from './line.mjs'

export function twin(root, { still = false, zoom = false, view: startView, delivery: startCase = 1, camera: startCamera = false } = {}) {
  if (typeof WebGL2RenderingContext === 'undefined') return (root.hidden = true)
  try {
    return show(root, still, zoom, startView, startCase, startCamera)
  } catch {
    // Without 3D graphics the rest of the page still works.
    root.hidden = true
  }
}
function show(root, still, zoom, startView, startCase, startCamera) {
  const $ = (s) => root.querySelector(s)
const stage = $('.twin-stage')
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!still })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
stage.prepend(renderer.domElement)
const scene = new T.Scene()
scene.background = new T.Color('#12161c')
scene.fog = new T.Fog('#12161c', 75, 135)
const pm = new T.PMREMGenerator(renderer)
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
scene.environmentIntensity = 0.22
scene.add(new T.HemisphereLight('#dff5ff', '#30363d', 0.45))
const sun = new T.DirectionalLight('#fff1dc', 3.3)
sun.position.set(-17, 27, 17)
sun.castShadow = true
sun.shadow.mapSize.set(4096, 4096)
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 80 })
sun.shadow.bias = -0.0004
sun.shadow.normalBias = 0.03
scene.add(sun)
const camera = new T.PerspectiveCamera(30, 1, 4, 260)
const controls = new OrbitControls(camera, renderer.domElement)
controls.maxPolarAngle = 1.35
controls.minDistance = 12
controls.maxDistance = 95
// On a page, the wheel and vertical swipes must still scroll.
controls.enableZoom = controls.enablePan = zoom
if (!zoom) renderer.domElement.style.touchAction = 'pan-y'

const mats = {}
const mat = (c, o = {}) => (mats[c + JSON.stringify(o)] ??= new T.MeshStandardMaterial({ color: c, roughness: 0.78, ...o }))
const unit = new T.BoxGeometry(1, 1, 1)
function box(parent, w, h, d, x, y, z, c, o) {
  const m = new T.Mesh(unit, mat(c, o))
  m.scale.set(w, h, d)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
function cyl(parent, r, h, x, y, z, c, o) {
  const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 24), mat(c, o))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
let seed = 11
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const site = new T.Group()
scene.add(site)

// Building
box(site, 46, 0.6, 30, 0, -0.3, 0, '#b9bdc1', { roughness: 0.6 })
box(site, 46.8, 0.5, 30.8, 0, -0.75, 0, '#2b323a')
box(site, 46, 4.6, 0.35, 0, 2.3, -15.1, '#e6e8ea')
box(site, 0.35, 4.6, 30, -23.1, 2.3, 0, '#d9dcdf')
box(site, 46, 0.5, 0.42, 0, 4.6, -15.1, '#46535f')
box(site, 0.42, 0.5, 30, -23.1, 4.6, 0, '#46535f')
for (let x = -20; x < 22; x += 5) box(site, 0.03, 0.01, 30, x, 0.006, 0, '#a9adb2')
for (let z = -12; z < 15; z += 5) box(site, 46, 0.01, 0.03, 0, 0.006, z, '#a9adb2')
// Back wall: ribs, a cable run and high windows
for (let x = -22; x < 23; x += 1.15) box(site, 0.07, 3.3, 0.06, x, 1.7, -14.9, '#cfd4d8')
box(site, 45.8, 0.1, 0.1, 0, 3.42, -14.86, '#2f6fb5')
for (let x = -21.4; x < 22; x += 2.3) box(site, 2.05, 0.72, 0.05, x, 3.95, -14.9, '#a9c6dc', { roughness: 0.12, metalness: 0.2 })
let layer = 0
function paint(w, d, x, z, c) {
  // Each mark sits a hair above the last one, so they never flicker.
  const m = box(site, w, 0.012, d, x, 0.012 + (layer = (layer + 1) % 60) * 0.0004, z, c, { roughness: 0.9 })
  m.castShadow = false
  return m
}
// Floor marking: yellow for traffic lanes, blue for parts, green for finished
// goods, red for held goods, white for people.
const LANE = '#f0b429', PARTS = '#2f6fb5', DONE = '#3d9a5f', HELD = '#d2453b'
const line = (x0, z0, x1, z1, c, w = 0.12) => paint(Math.abs(x1 - x0) + w, Math.abs(z1 - z0) + w, (x0 + x1) / 2, (z0 + z1) / 2, c)
function zone(x, z, w, d, c, fill) {
  if (fill) paint(w, d, x, z, fill)
  for (const s of [-1, 1]) { line(x + (s * w) / 2, z - d / 2, x + (s * w) / 2, z + d / 2, c); line(x - w / 2, z + (s * d) / 2, x + w / 2, z + (s * d) / 2, c) }
}
// Lanes for the vehicles
line(-21, 2.1, -2.4, 2.1, LANE); line(0.4, 2.1, 21.6, 2.1, LANE); line(-21, 4.9, 21.6, 4.9, LANE)
line(-2.4, -5.9, -2.4, 2.1, LANE); line(0.4, -5.9, 0.4, 2.1, LANE)
line(-20.6, -8.2, 11, -8.2, LANE); line(-20.6, -5.95, -2.4, -5.95, LANE); line(0.4, -5.95, 11, -5.95, LANE)
for (let x = -19; x < 21; x += 2.6) if (Math.abs(x + 1) > 1.8) paint(1, 0.09, x, 3.5, '#f5f6f7')
for (let z = -4.8; z < 1.5; z += 2) paint(0.09, 0.9, -1, z, '#f5f6f7')
// Walkway for people along the front, with crossings
paint(43.5, 1.5, 0, 13.7, '#8fa0b0'); line(-21.8, 12.9, 21.8, 12.9, '#f5f6f7'); line(-21.8, 14.5, 21.8, 14.5, '#f5f6f7')
for (const x of [-4.9, 21]) for (let z = 5.5; z < 12.8; z += 0.9) paint(1.3, 0.45, x, z, '#f5f6f7')
for (let z = 2.4; z < 4.8; z += 0.8) paint(1.3, 0.4, -4.9, z, '#f5f6f7')
// Keep clear in front of the doors and by the chargers
function hatch(x, z, w, d) {
  zone(x, z, w, d, LANE)
  for (let k = -w / 2 + 0.45; k < w / 2; k += 0.7) {
    const m = paint(0.16, d * 0.92, x + k, z, LANE)
    m.rotation.y = 0.5
    m.scale.x = 0.16
  }
}
hatch(21.4, -5, 2.2, 2.6)
hatch(5.6, -9.2, 8.2, 1.1)
for (const [x, z] of [[-1, -13], [-1, 13], [12.2, -6.6], [-21, 13]]) {
  box(site, 0.45, 5.2, 0.45, x, 2.6, z, '#858e97')
  for (let k = 0; k < 5; k++) box(site, 0.62, 0.2, 0.62, x, 0.1 + k * 0.2, z, k % 2 ? '#23282e' : '#f2b544')
}
// Dock doors
const doors = [3.5, 7.7].map((x) => {
  box(site, 3, 3.3, 0.02, x, 1.65, -14.91, '#0d191d')
  box(site, 3.3, 0.22, 0.4, x, 3.4, -14.8, '#f2b544')
  const door = new T.Group()
  door.position.set(x, 3.3, -14.8)
  box(door, 3, 3.3, 0.14, 0, -1.65, 0, '#f1f3f5')
  for (let y = 0.55; y < 3.2; y += 0.55) box(door, 3, 0.03, 0.03, 0, -y, 0.08, '#b4bcc4')
  for (const s of [-1, 1]) box(door, 0.62, 0.3, 0.04, s * 0.7, -1.38, 0.08, '#1b2129', { roughness: 0.15 })
  for (const s of [-1, 1]) {
    box(site, 0.2, 0.7, 0.3, x + s * 1.66, 0.6, -14.78, '#23282e')
    for (let k = 0; k < 5; k++) cyl(site, 0.11, 0.2, x + s * 1.95, 0.1 + k * 0.2, -14.2, k % 2 ? '#23282e' : '#f2b544')
  }
  site.add(door)
  return door
})
// Racks. Repeated parts are drawn together to keep the page fast.
const cartons = [], uprights = [], beams = [], pallets = [], smallBins = []
for (const z of [-12.4, -9.2, -5]) {
  for (let i = 0; i <= 7; i++) for (const dz of [-0.6, 0.6]) uprights.push([-20.5 + i * 2.35, 2.2, z + dz, 0.13, 4.4, 0.13])
  for (let l = 0; l < 3; l++) {
    const y = 0.35 + l * 1.45
    for (const dz of [-0.6, 0.6]) beams.push([-12.28, y, z + dz, 16.45, 0.13, 0.1])
    for (let i = 0; i < 7; i++) {
      const x = -19.32 + i * 2.35
      pallets.push([x, y + 0.12, z, 2, 0.1, 1.15])
      if (z === -5) {
        // Small parts sit in coloured bins on the rack nearest the lane.
        for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) for (let h = 0; h < 2; h++) if (rnd() > 0.08) smallBins.push([x + (a - 2.5) * 0.335, y + 0.34 + h * 0.36, z + (b - 1) * 0.37, 0.3, 0.3, 0.33])
        continue
      }
      if (rnd() < 0.13) continue
      const w = 0.62
      for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) {
        const h = 0.45 + Math.floor(rnd() * 3) * 0.2
        cartons.push([x + (a - 1) * 0.66, y + 0.17 + h / 2, z + (b - 0.5) * 0.56, w, h, 0.52])
      }
    }
  }
}
function many(rows, c, colours) {
  const m = new T.InstancedMesh(unit, mat(c), rows.length)
  const o = new T.Object3D()
  rows.forEach(([x, y, z, w, h, d], i) => {
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.updateMatrix()
    m.setMatrixAt(i, o.matrix)
    if (colours) m.setColorAt(i, new T.Color(colours[Math.floor(rnd() * colours.length)]))
  })
  m.castShadow = m.receiveShadow = true
  site.add(m)
}
many(cartons, '#ffffff', ['#c99a62', '#d6ab77', '#b98852', '#e0bd8e', '#8fa8c4'])
many(smallBins, '#ffffff', ['#3d8a5a', '#e0b02a', '#2f6fb5', '#e8ebee', '#3d8a5a', '#c9d2da'])
many(uprights, '#34618f')
many(beams, '#e9853f')
many(pallets, '#8c6a45')
// Office on legs, with stairs. Machines and lockers stand underneath.
const office = new T.Group()
office.position.set(17.4, 0, -11.2)
site.add(office)
const DECK = 2.5
box(office, 10, 0.18, 7, 0, DECK, 0, '#d9dde1')
box(office, 10.1, 0.24, 0.08, 0, DECK, 3.52, '#8a2f3c')
box(office, 0.08, 0.24, 7.1, -5.04, DECK, 0, '#8a2f3c')
for (const x of [-4.8, -1.6, 1.6, 4.8]) for (const z of [-3.2, 0, 3.35]) box(office, 0.14, DECK, 0.14, x, DECK / 2, z, '#23282e')
box(office, 7.6, 2.1, 5, 1.1, DECK + 1.14, -0.8, '#e9ecee')
box(office, 7.9, 0.2, 5.3, 1.1, DECK + 2.28, -0.8, '#2f363e')
for (let k = 0; k < 6; k++) box(office, 1.12, 1.25, 0.05, -2.02 + k * 1.24, DECK + 1.25, 1.72, k === 2 ? '#3a4550' : '#a9c6dc', { roughness: 0.12, metalness: 0.2 })
for (let k = 0; k < 7; k++) box(office, 0.07, 1.4, 0.07, -2.64 + k * 1.24, DECK + 1.25, 1.75, '#23282e')
for (const y of [0.6, 1.25, 1.9]) box(office, 7.5, 0.06, 0.07, 1.1, DECK + y, 1.75, '#23282e')
for (let k = 0; k < 3; k++) box(office, 0.05, 1.25, 1.35, -2.72, DECK + 1.25, -2.4 + k * 1.5, '#a9c6dc', { roughness: 0.12, metalness: 0.2 })
for (const y of [0.5, 1]) { box(office, 10, 0.05, 0.05, 0, DECK + y, 3.45, '#23282e'); box(office, 0.05, 0.05, 6.9, -4.95, DECK + y, 0, '#23282e') }
for (let x = -4.95; x < 5; x += 1.1) box(office, 0.05, 1, 0.05, x, DECK + 0.55, 3.45, '#23282e')
for (let k = 0; k < 10; k++) box(office, 0.3, 0.06, 1, -5.15 - k * 0.27, DECK - 0.12 - k * 0.245, 2.7, '#d9dde1')
for (const z of [2.2, 3.2]) { const rail = box(office, 3.75, 0.07, 0.06, -6.4, DECK / 2 + 0.75, z, '#8a2f3c'); rail.rotation.z = 0.737 }
for (const x of [-3.2, -0.6]) { box(office, 1.5, 1.05, 1.1, x, 0.53, 1.6, '#2f7f83'); box(office, 0.6, 0.34, 0.04, x - 0.2, 0.78, 2.17, '#a9c6dc'); box(office, 1.2, 0.12, 0.8, x, 1.12, 1.6, '#23282e') }
for (let k = 0; k < 4; k++) box(office, 0.6, 1.8, 0.55, 1.9 + k * 0.66, 0.9, 1.4, k % 2 ? '#e2e5e8' : '#cfd4d8')
box(office, 0.75, 0.95, 0.75, -4.1, 0.48, 3.0, '#c0392f')
// Conveyor
const conv = new T.Group()
conv.position.set(-13, 0, 9)
site.add(conv)
const loopShape = (w, d, r) => {
  const p = new T.Shape()
  p.moveTo(-w + r, -d); p.lineTo(w - r, -d); p.absarc(w - r, -d + r, r, -Math.PI / 2, 0); p.lineTo(w, d - r); p.absarc(w - r, d - r, r, 0, Math.PI / 2)
  p.lineTo(-w + r, d); p.absarc(-w + r, d - r, r, Math.PI / 2, Math.PI); p.lineTo(-w, -d + r); p.absarc(-w + r, -d + r, r, Math.PI, Math.PI * 1.5)
  return p
}
function ring(out, inn, y, h, c, o) {
  // out and inn are [half width, half depth, corner radius]
  const p = loopShape(...out)
  p.holes.push(new T.Path(loopShape(...inn).getPoints(10)))
  const m = new T.Mesh(new T.ExtrudeGeometry(p, { depth: h, bevelEnabled: false, curveSegments: 10 }), mat(c, o))
  m.rotation.x = -Math.PI / 2
  m.position.y = y
  m.castShadow = m.receiveShadow = true
  conv.add(m)
}
const RAIL = '#2f6fb5'
ring([6.5, 3.5, 1.9], [5.5, 2.5, 0.9], 0.8, 0.1, '#59646f')
ring([6.58, 3.58, 1.98], [6.48, 3.48, 1.88], 0.78, 0.26, RAIL)
ring([5.52, 2.52, 0.92], [5.42, 2.42, 0.82], 0.78, 0.26, RAIL)
ring([6.86, 3.86, 2.26], [6.78, 3.78, 2.18], 0.012, 0.012, LANE)
const loop = new T.CurvePath(), loopPoints = loopShape(6, 3, 1.4).getPoints(12).map((p) => new T.Vector3(p.x, 0, -p.y))
loopPoints.push(loopPoints[0].clone())
for (let i = 1; i < loopPoints.length; i++) if (loopPoints[i].distanceTo(loopPoints[i - 1]) > 1e-4) loop.add(new T.LineCurve3(loopPoints[i - 1], loopPoints[i]))
const rollerAt = []
for (let k = 0, n = 150; k < n; k++) { const p = loop.getPointAt(k / n), d = loop.getTangentAt(k / n); rollerAt.push([p.x, p.z, Math.atan2(-d.z, d.x)]) }
for (let k = 0; k < 24; k++) { const p = loop.getPointAt(k / 24), d = loop.getTangentAt(k / 24); for (const s of [-1, 1]) box(conv, 0.08, 0.8, 0.08, p.x - d.z * s * 0.48, 0.4, p.z + d.x * s * 0.48, '#4a545e') }
for (const x of [-3.2, 0.7]) {
  // Branches where picked goods leave the loop
  box(conv, 0.86, 0.1, 1.7, x, 0.85, -1.62, '#59646f')
  for (const s of [-1, 1]) { box(conv, 0.08, 0.26, 1.75, x + s * 0.47, 0.9, -1.62, RAIL); box(conv, 0.08, 0.8, 0.08, x + s * 0.42, 0.4, -0.85, '#4a545e') }
  for (let z = -2.4; z < -0.75; z += 0.22) rollerAt.push([x, z, Math.PI / 2])
  box(conv, 0.5, 0.42, 0.5, x, 1.17, -1.15, '#d6ab77')
}
const rollers = new T.InstancedMesh(new T.CylinderGeometry(0.075, 0.075, 0.86, 10).rotateX(Math.PI / 2), mat('#dfe4e8', { roughness: 0.35 }), rollerAt.length)
{ const o = new T.Object3D(); rollerAt.forEach(([x, z, r], i) => { o.position.set(x, 0.9, z); o.rotation.y = r; o.updateMatrix(); rollers.setMatrixAt(i, o.matrix) }) }
rollers.castShadow = rollers.receiveShadow = true
conv.add(rollers)
const riding = []
for (let i = 0; i < 13; i++) riding.push(box(conv, 0.62, 0.36 + (i % 3) * 0.12, 0.56, 0, 0.98 + (0.36 + (i % 3) * 0.12) / 2, 0, ['#d6ab77', '#8fa8c4', '#c99a62'][i % 3]))
function ride(t) {
  riding.forEach((m, i) => {
    const k = (i / riding.length + t * 0.4) % 1, p = loop.getPointAt(k), d = loop.getTangentAt(k)
    m.position.set(p.x, m.position.y, p.z)
    m.rotation.y = Math.atan2(-d.z, d.x)
  })
}
// Assembly line, right to left. A dome camera hangs over each of the six cells.
const shift = runLine(modes[0])
const arms = [], bins = [], boards = [], domes = [], skips = [], LINE = -2.3
const cellX = [19.2, 16, 12.8, 9.6, 6.4, 2.7], stopX = [19.2, 16, 12.8, 9.6, 6.4, 4.2]
const at = (i) => cellX[i]
box(site, 17.6, 0.16, 1, 12.5, 0.86, LINE, '#2f3943')
for (const s of [-1, 1]) box(site, 17.6, 0.24, 0.09, 12.5, 0.92, LINE + s * 0.5, '#8b96a1')
for (let x = 4; x < 21.4; x += 1.6) box(site, 0.12, 0.8, 0.9, x, 0.4, LINE, '#7b858f')
// Chevrons that show which way things move. They sit on the belt or the floor.
const chevron = new T.Shape([[-0.5, -0.42], [-0.1, -0.42], [0.36, 0], [-0.1, 0.42], [-0.5, 0.42], [-0.04, 0]].map(([x, y]) => new T.Vector2(x, y)))
const chevronShape = new T.ShapeGeometry(chevron)
const flows = []
function flow(path, colour, gap, size, y, always) {
  const count = Math.max(1, Math.floor(path.getLength() / gap)), ink = new T.MeshBasicMaterial({ color: colour, toneMapped: false })
  const marks = Array.from({ length: count }, () => {
    const pivot = new T.Group(), m = new T.Mesh(chevronShape, ink)
    m.rotation.x = -Math.PI / 2
    m.scale.setScalar(size)
    pivot.add(m)
    m.layers.set(1)
    site.add(pivot)
    return pivot
  })
  flows.push({ path, marks, y, always })
}
function arm(x) {
  const g = new T.Group()
  g.position.set(x, 0, LINE - 2)
  site.add(g)
  cyl(g, 0.55, 0.5, 0, 0.25, 0, '#333e4a')
  const turn = new T.Group()
  turn.position.y = 0.5
  g.add(turn)
  cyl(turn, 0.38, 0.6, 0, 0.3, 0, '#e9853f')
  const a = new T.Group()
  a.position.y = 0.6
  turn.add(a)
  box(a, 0.32, 1.6, 0.32, 0, 0.8, 0, '#e9853f')
  const b = new T.Group()
  b.position.y = 1.6
  a.add(b)
  cyl(b, 0.25, 0.5, 0, 0, 0, '#333e4a').rotation.x = Math.PI / 2
  box(b, 0.25, 1.4, 0.25, 0, 0.7, 0, '#e9853f')
  box(b, 0.45, 0.14, 0.45, 0, 1.45, 0, '#333e4a')
  const tip = new T.Mesh(new T.SphereGeometry(0.2, 12, 8), new T.MeshBasicMaterial({ color: '#bfe3ff', toneMapped: false }))
  tip.position.y = 1.62
  b.add(tip)
  arms.push({ turn, a, b, tip })
}
// Beam for the cameras and cables
for (const x of [0.75, 21.4]) box(site, 0.2, 5, 0.2, x, 2.5, -0.9, '#66717c')
box(site, 20.85, 0.2, 0.2, 11.07, 5, -0.9, '#66717c')
box(site, 20.6, 0.07, 0.3, 11.07, 5.15, -0.9, '#e0a52a')
cells.forEach((cell, i) => {
  const x = at(i), wide = i === 5 ? 3.5 : 3
  zone(x, -2.6, wide, 6.2, i === 5 ? DONE : '#f5f6f7', i % 2 ? '#aeb4ba' : '#a5abb1')
  floorText(i + 1, x + wide / 2 - 0.45, 0.15, 0.75)
  for (const dx of [-1.45, 0, 1.45]) box(site, 0.09, 1.3, 0.09, x + dx, 0.65, -5.6, LANE)
  for (const y of [0.6, 1.2]) box(site, 2.9, 0.06, 0.06, x, y, -5.6, LANE)
  // Control cabinet, power cable and emergency stop
  box(site, 0.8, 1.7, 0.45, x + 0.95, 0.85, -5.1, '#d9dde1')
  box(site, 0.5, 0.32, 0.03, x + 0.95, 1.25, -4.86, '#8ec9ff', { emissive: '#8ec9ff', emissiveIntensity: 0.6 })
  box(site, 0.05, 3.4, 0.05, x + 1.25, 3.4, -5.1, '#e0a52a')
  box(site, 0.05, 0.05, 4.2, x + 1.25, 5.1, -3, '#e0a52a')
  box(site, 0.09, 1, 0.09, x + 1.35, 0.5, -1.35, LANE)
  cyl(site, 0.11, 0.12, x + 1.35, 1.05, -1.35, '#d2453b')
  if (i !== 4) arm(x)
  else {
    // Test booth over the belt
    for (const dx of [-0.95, 0.95]) box(site, 0.14, 2.1, 1.5, x + dx, 1.05, LINE, '#e2e5e8')
    box(site, 2.05, 0.16, 1.6, x, 2.15, LINE, '#333e4a')
    arms.push(null)
  }
  if (i === 0) {
    // Press frame
    for (const dx of [-0.75, 0.75]) box(site, 0.24, 2.3, 0.5, x + dx, 1.15, LINE - 0.75, '#34618f')
    box(site, 1.75, 0.5, 0.6, x, 2.4, LINE - 0.75, '#34618f')
  }
  if (cell.part) {
    box(site, 1.95, 0.5, 0.9, x - 0.4, 0.25, 0, '#66717c')
    const stack = []
    for (let k = 0; k < 10; k++) stack.push(box(site, 0.32, 0.32, 0.34, x - 1.16 + (k % 5) * 0.38, 0.67, k < 5 ? -0.2 : 0.2, ['#8fa8c4', '#c4c9ce', '#e0a52a', '#d6ab77'][i]))
    bins.push(stack)
    zone(x - 0.2, 1.35, 2.2, 1.1, PARTS)
  }
  // Waste bin, filled as the shift goes on
  box(site, 0.62, 0.72, 0.62, x + 1.05, 0.36, i === 5 ? 0.6 : -0.1, i === 5 ? '#4c7fb0' : '#8a5a34')
  skips.push(box(site, 0.52, 0.1, 0.52, x + 1.05, 0.74, i === 5 ? 0.6 : -0.1, i === 5 ? '#d9c3a0' : '#b9bec4'))
  // Light: green while working, amber while waiting
  box(site, 0.1, 2.9, 0.1, x - 1.35, 1.45, -5.2, '#7b858f')
  const lamp = cyl(site, 0.16, 0.4, x - 1.35, 3.05, -5.2, '#ffffff')
  lamp.material = new T.MeshBasicMaterial({ toneMapped: false })
  const board = sign(2.75, 0.64, 72, '#1b2129', '#ffffff')
  board.position.set(x, 3.75, -5.2)
  board.rotation.order = 'YXZ'
  board.rotation.set(-0.3, 0.55, 0)
  scene.add(board)
  boards.push({ board, lamp })
  const dome = new T.Group()
  dome.position.set(x, 4.88, -0.9)
  cyl(dome, 0.36, 0.16, 0, 0, 0, '#f1f3f5')
  dome.add(new T.Mesh(new T.SphereGeometry(0.31, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#101418', { roughness: 0.1, metalness: 0.5 })))
  dome.children[1].position.y = -0.07
  site.add(dome)
  domes.push(dome)
})
const screen = sign(1.5, 0.62, 118, '#1b2129', '#ffffff')
screen.position.set(at(4), 1.78, LINE + 0.82)
site.add(screen)
const packed = []
box(site, 1.7, 0.16, 1.4, 2.6, 0.08, LINE, '#8c6a45')
for (let k = 0; k < 12; k++) packed.push(box(site, 0.52, 0.42, 0.6, 2.05 + (k % 3) * 0.55, 0.38 + Math.floor(k / 6) * 0.44, LINE - 0.33 + (Math.floor(k / 3) % 2) * 0.66, '#d6b486'))
box(site, 1.5, 0.16, 1.15, 1.9, 0.08, -0.35, '#8c6a45')
box(site, 1.4, 1.1, 1, 1.9, 0.7, -0.35, '#eef1f4', { roughness: 0.3 })
// Products gain a part at each cell
const products = Array.from({ length: 7 }, () => {
  const g = new T.Group()
  g.parts = [
    box(g, 0.95, 0.2, 0.68, 0, 0.1, 0, '#8fa8c4'), box(g, 0.95, 0.16, 0.1, 0, 0.27, -0.27, '#c4c9ce'),
    box(g, 0.12, 0.12, 0.5, 0.34, 0.26, 0.04, '#e0a52a'), box(g, 0.46, 0.34, 0.36, -0.12, 0.37, 0.05, '#d6ab77'),
    box(g, 0.2, 0.05, 0.2, -0.12, 0.57, 0.05, '#3d9a5f'), box(g, 1, 0.62, 0.74, 0, 0.32, 0, '#d6b486'),
  ]
  g.fail = box(g, 0.24, 0.07, 0.24, -0.12, 0.57, 0.05, HELD)
  site.add(g)
  return g
})
let minute = 13, watched = -1
const smooth = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x))
const frameAt = (m) => shift[Math.min(shift.length, Math.max(1, Math.floor(m))) - 1]
// Everything on the line follows one clock, in minutes of the shift. A product
// is worked on for the first 0.7 of each minute, then moves to the next cell.
function runCells(m, boardsOn, flowsOn) {
  const f = frameAt(m), phase = m % 1, move = smooth((phase - 0.72) / 0.26)
  products.forEach((g, k) => {
    const j = k - 1, n = Math.floor(m) - j
    const from = j < 0 ? 21.2 : stopX[j], to = j < 5 ? stopX[j + 1] : stopX[5]
    g.number = n
    g.slot = j
    g.position.set(from + (to - from) * move, 0.95, LINE)
    g.visible = n >= 1 && n <= ORDER && !(j === 5 && (n === FAILS || phase > 0.62)) && !(j === 4 && n === FAILS && phase > 0.72)
    const past = (cell) => j > cell || (j === cell && phase > 0.32)
    g.parts.forEach((p, q) => (p.visible = q === 0 || past(q)))
    if (past(5)) g.parts.forEach((p, q) => (p.visible = q === 5))
    g.fail.visible = n === FAILS && past(4)
    if (g.fail.visible) g.parts[4].visible = false
  })
  arms.forEach((a, i) => {
    if (!a) return
    const busy = f.state[i] === 'Working', work = busy && phase < 0.7
    const reach = smooth(phase / 0.14) * (1 - smooth((phase - 0.58) / 0.14)) * (busy ? 1 : 0)
    a.turn.rotation.y = (1 - reach) * (i === 5 ? 1.1 : -1) + (i === 5 && phase > 0.45 ? -0.55 * smooth((phase - 0.45) / 0.15) * reach : 0)
    a.a.rotation.x = 0.2 + reach * 0.2 + (work ? Math.sin(phase * 60) * 0.02 : 0)
    a.b.rotation.x = 1.35 + reach * 0.42
    a.tip.visible = i === 1 && work && phase > 0.2 && Math.sin(phase * 190) > -0.2
  })
  bins.forEach((stack, i) => stack.forEach((b, k) => (b.visible = k < f.bins[i])))
  const onPallet = f.made - (phase > 0.62 ? 0 : 1)
  packed.forEach((b, k) => (b.visible = k < ((onPallet % 12) + 12) % 12))
  skips.forEach((b, i) => { b.scale.y = 0.04 + Math.min(1, f.waste[i] / 8) * 0.3; b.position.y = 0.72 + b.scale.y / 2 })
  const inTest = Math.floor(m) - 4, failed = inTest === FAILS
  screen.write(phase < 0.32 ? 'Testing' : failed ? `${inTest} FAIL` : `${inTest} PASS`)
  boards.forEach(({ board, lamp }, i) => {
    board.write(`${i + 1} ${cells[i].name}  ${f.kw[i].toFixed(1)} kW`)
    board.visible = boardsOn
    lamp.material.color.set(f.state[i] === 'Working' ? '#4be38a' : '#ffb84d')
  })
  for (const { path, marks, y, always } of flows) marks.forEach((g, k) => {
    g.visible = always || flowsOn
    if (!g.visible) return
    const u = ((k + m * 1.5) % marks.length) / marks.length, p = path.getPointAt(u), d = path.getTangentAt(u)
    g.position.set(p.x, y, p.z)
    g.rotation.y = Math.atan2(-d.z, d.x)
  })
  supply.forEach((v, i) => {
    // Arrives on the minute the cell is refilled, then goes back to the store.
    const next = shift.find((x) => x.refilled[i] && x.minute > m - 1.2)?.minute ?? 999
    const near = smooth((m - (next - 0.9)) / 0.85) * (1 - smooth((m - next - 0.45) / 0.7))
    v.g.position.set(at(i) - 0.2, 0, 5.75 - near * 4.35)
    v.g.rotation.y = Math.PI / 2
    v.near = near
    v.load.visible = m < next + 0.12
    v.load.position.copy(v.g.position).setY(0.64)
    v.load.rotation.y = Math.PI / 2
  })
}
// Bays
const bays = { B1: 6, B2: 11.5, B3: 17 }
const BZ = 9
// s is the way the tote leaves the robot: towards the front, or towards the doors.
const spots = { ...Object.fromEntries(Object.entries(bays).map(([k, x]) => [k, { x, z: BZ, s: 1 }])), D1: { x: 3.5, z: -11.9, s: -1 }, D2: { x: 7.7, z: -11.9, s: -1 } }
function floorWords(text, x, z, w) {
  const m = sign(w, w / 7, 62, '', '#4a545e')
  m.write(text)
  m.rotation.x = -Math.PI / 2
  m.position.set(x, 0.05, z)
  site.add(m)
}
function floorText(text, x, z, s) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = '#2c343d'
  g.font = '700 104px system-ui,sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 64, 70)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  const m = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ map: tex, transparent: true }))
  m.rotation.x = -Math.PI / 2
  m.position.set(x, 0.04, z)
  site.add(m)
}
for (const [name, x] of Object.entries(bays)) {
  zone(x, BZ, 4.4, 4.6, PARTS, '#d5dce3')
  floorText(name[1], x - 1.45, BZ + 1.5, 1.2)
  // Scanner post, not a camera
  box(site, 0.16, 1.9, 0.16, x + 1.85, 0.95, BZ - 1.9, '#333e4a')
  box(site, 0.42, 0.3, 0.3, x + 1.7, 1.95, BZ - 1.8, '#ffb84d')
}
for (const k of ['D1', 'D2']) {
  const { x, z } = spots[k]
  zone(x, z, 3.6, 3.4, DONE, '#d9e0da')
  floorText(k[1], x - 1.2, z + 1.05, 0.9)
}
floorWords('1 DAY STORE', 11.5, 12.15, 7.5)
floorWords('MAIN STORE', -12.3, -3.2, 7)
floorWords('PICKING', -13, 9, 5.5)
floorWords('HELD', 1.4, 9.55, 2.6)
zone(-2, 8.7, 2.5, 4.2, '#b5622a', '#d3cbc4')
floorWords('WASTE', -2, 10.4, 2.6)
for (const [z, c, top] of [[7.4, '#8a5a34', '#b9bec4'], [9.1, '#4c7fb0', '#d9c3a0']]) { box(site, 1.7, 0.95, 1.2, -2, 0.48, z, c); box(site, 1.5, 0.1, 1, -2, 0.96, z, top) }
zone(1.4, 8.3, 2.9, 3.4, HELD, '#dcc9c6')
box(site, 0.9, 0.5, 0.7, 1.1, 0.27, 7.9, '#8fa8c4')
// Quality bench
box(site, 2.2, 0.9, 1.3, 1.3, 0.45, 11.7, '#e2e5e8')
box(site, 2.4, 0.1, 1.5, 1.3, 0.95, 11.7, '#333e4a')
box(site, 0.95, 0.6, 0.07, 1.3, 1.38, 11.5, '#a78bfa')
for (let i = 0; i < 9; i++) {
  const x = -21 + (i % 3) * 1.5, z = 0.2 + Math.floor(i / 3) * 1.3
  if (i !== 4) box(site, 1.1, 0.5 + rnd() * 0.8, 0.95, x, 0.5, z, ['#d6ab77', '#8fa8c4'][i % 2])
}

// Loose stock, carts, cages and barrels: the things that fill a working floor
function stack(x, z, layers, c = ['#d6ab77', '#c99a62', '#b98852'], turn = 0) {
  const g = new T.Group()
  g.position.set(x, 0, z)
  g.rotation.y = turn
  for (const dz of [-0.45, 0, 0.45]) box(g, 1.3, 0.09, 0.14, 0, 0.05, dz, '#8c6a45')
  box(g, 1.3, 0.05, 1.1, 0, 0.12, 0, '#a07c52')
  for (let l = 0; l < layers; l++) for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) if (l < layers - 1 || rnd() > 0.3) box(g, 0.4, 0.34, 0.5, (a - 1) * 0.42, 0.33 + l * 0.36, (b - 0.5) * 0.53, c[Math.floor(rnd() * c.length)])
  site.add(g)
}
stack(-17.6, -1.6, 3); stack(-15.9, -1.5, 2, undefined, 0.08); stack(-15.4, 0.4, 4); stack(-13.6, 0.5, 3, undefined, -0.06)
stack(10.6, -12.6, 3); stack(10.7, -11.1, 2, ['#8fa8c4', '#aebfd0'])
for (let i = 0; i < 3; i++) {
  // Carts for the pickers
  const x = -9.4 + i * 1.75
  box(site, 1.35, 0.1, 0.8, x, 0.34, 0.6, '#c9a066')
  for (const dx of [-0.62, 0.62]) { box(site, 0.05, 0.8, 0.75, x + dx, 0.75, 0.6, '#23282e'); for (const dz of [-0.3, 0.3]) cyl(site, 0.13, 0.08, x + dx * 0.8, 0.14, 0.6 + dz, '#23282e').rotation.x = Math.PI / 2 }
  box(site, 0.55, 0.36, 0.5, x - 0.25, 0.57, 0.6, ['#d6ab77', '#3d8a5a', '#8fa8c4'][i])
}
for (const [x, z] of [[-3, 12], [-5.9, 1]].slice(0, 1)) {
  // Open steel cage for returns
  box(site, 1.3, 0.1, 0.9, x, 0.16, z, '#e0662a')
  for (const dx of [-0.65, 0, 0.65]) for (const dz of [-0.45, 0.45]) box(site, 0.06, 0.95, 0.06, x + dx, 0.6, z + dz, '#e0662a')
  for (const y of [0.45, 0.75, 1.05]) { for (const dz of [-0.45, 0.45]) box(site, 1.34, 0.05, 0.05, x, y, z + dz, '#e0662a'); for (const dx of [-0.65, 0.65]) box(site, 0.05, 0.05, 0.9, x + dx, y, z, '#e0662a') }
  box(site, 0.7, 0.4, 0.55, x - 0.15, 0.42, z, '#8fa8c4')
}
for (const [x, z, c] of [[-0.45, 6.95, '#2f6fb5'], [-0.45, 7.65, '#3d8a5a'], [-0.45, 8.35, '#2f6fb5']]) { cyl(site, 0.29, 0.85, x, 0.43, z, c); for (const y of [0.28, 0.58]) cyl(site, 0.31, 0.04, x, y, z, c); cyl(site, 0.25, 0.03, x, 0.87, z, '#23282e') }
// Counterbalance forklift. It faces the way it drives, forks first.
function forklift() {
  const g = new T.Group(), Y = '#f0b429', K = '#23282e'
  const b = new T.Mesh(new RoundedBoxGeometry(1.25, 0.62, 0.95, 3, 0.1), mat(Y, { roughness: 0.4 }))
  b.position.set(-0.35, 0.55, 0)
  b.castShadow = b.receiveShadow = true
  g.add(b)
  box(g, 0.34, 0.55, 0.96, -0.98, 0.72, 0, K)
  box(g, 0.45, 0.1, 0.5, -0.45, 0.92, 0, K); box(g, 0.1, 0.45, 0.5, -0.7, 1.15, 0, K)
  for (const x of [-0.82, 0.2]) for (const z of [-0.42, 0.42]) box(g, 0.06, 1.25, 0.06, x, 1.42, z, K)
  box(g, 1.15, 0.06, 0.95, -0.31, 2.05, 0, K)
  for (const z of [-0.26, 0.26]) { box(g, 0.08, 2.1, 0.09, 0.42, 1.12, z, K); box(g, 1.05, 0.06, 0.13, 1, 0.12, z, '#7b858f') }
  box(g, 0.06, 0.5, 0.8, 0.5, 0.4, 0, K)
  for (const [x, r] of [[-0.8, 0.22], [0.12, 0.27]]) for (const z of [-0.46, 0.46]) cyl(g, r, 0.18, x, r, z, '#16191d').rotation.x = Math.PI / 2
  cyl(g, 0.06, 0.12, -0.75, 2.14, 0, '#ff8a1f', { emissive: '#ff8a1f', emissiveIntensity: 1.4 })
  // Driver, seated. Layer 1, like everyone else, so the cameras leave them out.
  const d = new T.Group()
  const body = new T.Mesh(new RoundedBoxGeometry(0.3, 0.55, 0.46, 3, 0.1), mat('#ff8a1f'))
  body.position.set(-0.5, 1.25, 0)
  const head = new T.Mesh(new T.SphereGeometry(0.15, 16, 12), mat('#b98262'))
  head.position.set(-0.48, 1.66, 0)
  const cap = new T.Mesh(new T.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#f5f6f7', { roughness: 0.4 }))
  cap.position.set(-0.48, 1.69, 0)
  d.add(body, head, cap)
  for (const z of [-0.2, 0.2]) { box(d, 0.42, 0.1, 0.1, -0.24, 1.36, z, '#ff8a1f'); box(d, 0.4, 0.13, 0.14, -0.24, 1, z * 0.7, '#2b3646') }
  d.traverse((m) => { m.layers.set(1); m.castShadow = true })
  g.add(d)
  g.driver = d
  scene.add(g)
  return g
}
function palletLoad(c) {
  const g = new T.Group()
  box(g, 1.2, 0.12, 1, 0, 0.06, 0, '#8c6a45')
  for (let l = 0; l < 2; l++) for (const a of [-0.5, 0.5]) for (const q of [-0.5, 0.5]) box(g, 0.56, 0.4, 0.46, a * 1.16, 0.33 + l * 0.41, q * 0.96, c[(l + (a > 0) + (q > 0)) % c.length])
  scene.add(g)
  return g
}
// Mobile robots
function amr(colour) {
  const g = new T.Group()
  const b = new T.Mesh(new RoundedBoxGeometry(1.7, 0.42, 1.25, 4, 0.14), mat('#f4f7f5', { roughness: 0.4 }))
  b.position.y = 0.36
  b.castShadow = b.receiveShadow = true
  g.add(b)
  box(g, 1.4, 0.07, 1, 0, 0.6, 0, '#333e4a')
  box(g, 0.05, 0.1, 0.95, 0.85, 0.36, 0, colour, { emissive: colour, emissiveIntensity: 1.6 })
  box(g, 0.05, 0.1, 0.95, -0.85, 0.36, 0, colour, { emissive: colour, emissiveIntensity: 0.7 })
  for (const x of [-0.5, 0.5]) for (const z of [-0.58, 0.58]) {
    const w = cyl(g, 0.19, 0.12, x, 0.19, z, '#16282c')
    w.rotation.x = Math.PI / 2
  }
  scene.add(g)
  return g
}
function tote(colour) {
  const g = new T.Group()
  const b = new T.Mesh(new RoundedBoxGeometry(1.15, 0.68, 0.85, 3, 0.07), mat(colour, { roughness: 0.55 }))
  b.position.y = 0.34
  b.castShadow = b.receiveShadow = true
  g.add(b)
  box(g, 1.22, 0.1, 0.92, 0, 0.68, 0, '#1b479c')
  box(g, 0.4, 0.26, 0.02, 0.1, 0.36, 0.435, '#ffffff')
  scene.add(g)
  return g
}
const V = (x, z) => new T.Vector3(x, 0, z)
// People at work. They are on layer 1, so the simulated cameras leave them out.
const people = []
function person(x, z, turn, { vest = '#ff8a1f', skin = '#b98262', hat = '#f5f6f7', walk, reach = 0.9 } = {}) {
  const g = new T.Group(), limbs = []
  const limb = (px, py, w, h, c) => {
    const pivot = new T.Group()
    pivot.position.set(px, py, 0)
    box(pivot, w, h, w * 1.1, 0, -h / 2, 0, c)
    g.add(pivot)
    limbs.push(pivot)
    return pivot
  }
  for (const s of [-1, 1]) limb(s * 0.13, 0.85, 0.19, 0.85, '#2b3646')
  const body = new T.Mesh(new RoundedBoxGeometry(0.56, 0.68, 0.32, 3, 0.1), mat(vest))
  body.position.y = 1.16
  body.castShadow = true
  g.add(body)
  for (const y of [1.02, 1.22]) box(g, 0.575, 0.06, 0.335, 0, y, 0, '#f3f3e4')
  for (const s of [-1, 1]) box(limb(s * 0.36, 1.44, 0.14, 0.5, vest), 0.13, 0.13, 0.13, 0, -0.56, 0, skin)
  const head = new T.Mesh(new T.SphereGeometry(0.18, 20, 14), mat(skin))
  head.position.y = 1.7
  const cap = new T.Mesh(new T.SphereGeometry(0.215, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(hat, { roughness: 0.4 }))
  cap.position.y = 1.73
  head.castShadow = cap.castShadow = true
  g.add(head, cap)
  g.position.set(x, 0, z)
  g.rotation.y = turn
  g.scale.setScalar(1.08)
  g.traverse((m) => m.layers.set(1))
  site.add(g)
  people.push({ g, limbs, walk, reach, x, z, turn })
}
const BACK = Math.PI
cellX.forEach((x, i) => person(x + (i === 5 ? 1.2 : -0.75), -1.2, BACK, { skin: ['#b98262', '#e0b08f', '#7a5138', '#c9956f', '#e0b08f', '#b98262'][i], hat: i === 4 ? '#b79cff' : '#f5f6f7' }))
person(-9, 4.95 + 2.4, 0.3, { skin: '#7a5138', vest: '#e8dc2f' })
person(-15.5, 10.4, BACK - 0.2, { skin: '#c9956f', vest: '#e8dc2f' })
person(1.3, 12.55, BACK, { skin: '#e0b08f', hat: '#b79cff' })
person(-14, 13.7, 0, { walk: 9, reach: 0, skin: '#b98262' })
person(13, 13.7, 0, { walk: -8, reach: 0, skin: '#7a5138', vest: '#e8dc2f' })
person(-5.6, -3, BACK / 2, { reach: 0.7, skin: '#c9956f', vest: '#e8dc2f' })
function work(t, there) {
  people.forEach((p, i) => {
    const [legL, legR, armL, armR] = p.limbs
    if (p.walk) {
      const swing = Math.sin(t * 46 + i) * 0.55
      p.g.position.x = p.x + p.walk * there
      p.g.rotation.y = Math.sign(p.walk) * (Math.PI / 2)
      legL.rotation.x = armR.rotation.x = swing
      legR.rotation.x = armL.rotation.x = -swing
    } else {
      armL.rotation.x = -p.reach + Math.sin(t * 19 + i * 1.7) * 0.28
      armR.rotation.x = -p.reach + Math.cos(t * 16 + i * 2.3) * 0.28
      p.g.rotation.y = p.turn + Math.sin(t * 7 + i) * 0.14
    }
  })
}
// Straight lines with rounded corners
function route(points, r = 1.1) {
  const p = new T.CurvePath()
  let from = points[0]
  for (let i = 1; i < points.length - 1; i++) {
    const c = points[i]
    const a = c.clone().add(points[i - 1].clone().sub(c).setLength(r))
    const b = c.clone().add(points[i + 1].clone().sub(c).setLength(r))
    p.add(new T.LineCurve3(from, a))
    p.add(new T.QuadraticBezierCurve3(a, c, b))
    from = b
  }
  p.add(new T.LineCurve3(from, points.at(-1)))
  return p
}
const hero = amr('#5aa9ff')
const heroTote = tote('#2f6fe0')
const others = [
  [route([V(-20, 2.8), V(-8, 2.8), V(-4.6, 2.8)]), '#5aa9ff', 0.05, 1],
  [route([V(-20, -7.1), V(-6, -7.1)]), '', 0, 0.75],
].map(([path, c, a, b]) => ({ path, a, b, g: c ? amr(c) : forklift(), load: c ? tote('#d6ab77') : palletLoad(['#d6ab77', '#c99a62']), fork: !c }))
// Where a load sits: on top of a robot, or on the forks in front.
function carry(o) {
  o.load.position.copy(o.g.position).setY(o.fork ? 0.16 : 0.64)
  if (o.fork) o.load.position.add(new T.Vector3(1.12, 0, 0).applyAxisAngle(o.load.up, o.g.rotation.y))
  o.load.rotation.y = o.g.rotation.y
}
function place(g, path, k) {
  k = Math.min(0.9999, Math.max(0, k))
  const p = path.getPointAt(k), d = path.getTangentAt(k)
  g.position.copy(p)
  g.rotation.y = Math.atan2(-d.z, d.x)
}
// One supply vehicle for each cell that uses parts
const supply = cells.filter((c) => c.part).map(() => ({ g: amr('#ffb84d'), load: tote('#d6ab77') }))
const paths = Object.fromEntries(Object.entries(bays).map(([k, x]) => [k, route([V(-13, -7.1), V(-1.7, -7.1), V(-1.7, 2.8), V(x, 2.8), V(x, BZ - 0.2)])]))
flow(route([V(21, LINE), V(12, LINE), V(4.4, LINE)]), '#e9edf0', 1.3, 0.62, 0.955, true)
paths.D1 = route([V(-0.3, 1.2), V(-0.3, -7.1), V(3.5, -7.1), V(3.5, -11.7)])
// Floor routes: one thin line for each flow, with small arrows at even steps
// pointing the way it moves. Routes keep to their own side and never overlap.
const head = new T.Shape([[-0.2, -0.24], [0.28, 0], [-0.2, 0.24]].map(([x, y]) => new T.Vector2(x, y)))
const headShape = new T.ShapeGeometry(head).rotateX(-Math.PI / 2)
function lane(path, c, clear = [], spots = null) {
  const ink = mat(c, { roughness: 0.9 }), L = path.getLength(), n = Math.round(L / 0.12), at = [], index = []
  for (let k = 0; k <= n; k++) {
    const p = path.getPointAt(k / n), d = path.getTangentAt(k / n)
    for (const s of [-1, 1]) at.push(p.x - d.z * s * 0.035, 0.042, p.z + d.x * s * 0.035)
    if (k < n) index.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  const strip = new T.Mesh(shape, ink)
  strip.material.side = T.DoubleSide
  strip.receiveShadow = true
  site.add(strip)
  // Evenly spaced, or at the given distances along the route.
  const m = Math.max(1, Math.round(L / 2.6))
  for (const u of spots ? spots.map((s) => s / L) : Array.from({ length: m }, (_, k) => (k + 0.5) / m)) {
    const p = path.getPointAt(u), d = path.getTangentAt(u)
    // None on a bend or where two routes cross.
    if (Math.abs(d.x * d.z) > 0.02 || clear.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 1)) continue
    const a = new T.Mesh(headShape, ink)
    a.position.set(p.x, 0.046, p.z)
    a.rotation.y = Math.atan2(-d.z, d.x)
    a.receiveShadow = true
    site.add(a)
  }
}
lane(route([V(-20, -7.1), V(-1.7, -7.1), V(-1.7, 2.8), V(bays.B3, 2.8), V(bays.B3, 6.5)]), PARTS, [[-1.7, 2.8]])
lane(route([V(-20, 2.8), V(-2.6, 2.8)]), PARTS)
for (const x of [bays.B1, bays.B2]) lane(new T.LineCurve3(V(x, 2.8), V(x, 6.5)), PARTS, [[x, 4.2]])
lane(route([V(0.7, -1.9), V(-0.3, -1.9), V(-0.3, -7.1), V(3.5, -7.1), V(3.5, -10)], 0.7), DONE)
lane(route([V(20.6, 4.2), V(-2, 4.2), V(-2, 6.4)]), '#b5622a', [], [bays.B3 + (bays.B3 - bays.B2) / 2, (bays.B3 + bays.B2) / 2, (bays.B2 + bays.B1) / 2, bays.B1 - (bays.B2 - bays.B1) / 2].map((x) => 20.6 - x)) // halfway between the bay lanes it crosses
let trail

// Yard and lorries, shown only for deliveries going out
const yard = new T.Group()
scene.add(yard)
box(yard, 21, 0.6, 21, 5.6, -0.3, -25.9, '#83898f', { roughness: 0.9 })
box(yard, 21.6, 0.5, 21.4, 5.6, -0.75, -25.9, '#2b323a')
for (const x of [1.4, 5.6, 9.8]) box(yard, 0.12, 0.02, 14, x, 0.01, -22.6, '#e6e8ea')
const yardSun = new T.DirectionalLight('#dfeeff', 1.5)
yardSun.position.set(9, 12, -44)
yardSun.target.position.set(5, 0, -26)
yard.add(yardSun, yardSun.target)
function sign(w, h, font, back, ink) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = Math.round((512 * h) / w)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }))
  m.write = (text) => {
    if (m.text === text) return
    m.text = text
    const g = c.getContext('2d')
    g.clearRect(0, 0, c.width, c.height)
    if (back) { g.fillStyle = back; g.fillRect(0, 0, c.width, c.height) }
    g.fillStyle = ink
    g.font = `700 ${font}px system-ui,sans-serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, c.width / 2, c.height * 0.54)
    tex.needsUpdate = true
  }
  return m
}
const lorries = [3.5, 7.7].map((x, i) => {
  const g = new T.Group()
  g.position.x = x
  yard.add(g)
  box(g, 2.6, 2.75, 9.2, 0, 2.45, -20.1, '#f1f5f3')
  box(g, 2.64, 0.35, 9.24, 0, 1.5, -20.1, i ? '#e9853f' : '#2f6fb5')
  box(g, 1.1, 0.3, 12, 0, 0.85, -21.2, '#24353a')
  box(g, 2.5, 2.35, 2.1, 0, 1.95, -26.2, i ? '#e9853f' : '#2f6fb5')
  box(g, 2.2, 0.95, 0.06, 0, 2.45, -27.27, '#16282c', { roughness: 0.15, metalness: 0.3 })
  box(g, 2.5, 0.55, 0.2, 0, 0.8, -27.25, '#24353a')
  for (const s of [-1, 1]) {
    box(g, 0.4, 0.22, 0.05, s * 0.95, 1.3, -27.28, '#fff6d8', { emissive: '#fff0c0', emissiveIntensity: 0.9 })
    for (const z of [-26.3, -22.2, -18.2, -17]) {
      const w = cyl(g, 0.5, 0.34, s * 1.05, 0.5, z, '#16282c')
      w.rotation.z = Math.PI / 2
    }
  }
  g.plate = sign(1.25, 0.3, 92, '#ffffff', '#111111')
  g.plate.position.set(0, 0.84, -27.37)
  g.plate.rotation.y = Math.PI
  g.roof = sign(7.4, 1.7, 100, '', '#2c343d')
  g.roof.rotation.set(-Math.PI / 2, 0, Math.PI / 2)
  g.roof.position.set(0, 3.84, -20.1)
  g.add(g.plate, g.roof)
  return g
})
const plateCamera = new T.Group()
box(plateCamera, 0.16, 3, 0.16, 1.4, 1.5, -33, '#333e4a')
box(plateCamera, 0.4, 0.34, 0.7, 1.4, 3, -32.8, '#ff9ed2')
yard.add(plateCamera)

// The three records. Each is drawn where that system says the tote is.
const kinds = [
  { key: 'fleet', name: 'Robot', colour: '#5aa9ff', y: 2.5 },
  { key: 'station', name: 'Scanner', colour: '#ffb84d', y: 4 },
  { key: 'qa', name: 'Quality', colour: '#b79cff', y: 5.5 },
  { key: 'camera', name: 'Camera', colour: '#ff9ed2', y: 7 },
]
const BAD = '#ff6f61', GOOD = '#5fe39a'
const glow = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false })
for (const k of kinds) {
  k.g = new T.Group()
  const shape = new T.BoxGeometry(1.7, 0.95, 1.25)
  k.fill = new T.Mesh(shape, glow(k.colour, 0.3))
  k.edge = new T.LineSegments(new T.EdgesGeometry(shape), new T.LineBasicMaterial({ color: k.colour, toneMapped: false }))
  k.pole = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 1, 8), glow(k.colour, 0.9))
  k.ring = new T.Mesh(new T.RingGeometry(1.15, 1.3, 48), glow(k.colour, 0.9))
  k.ring.rotation.x = -Math.PI / 2
  k.g.add(k.fill, k.edge)
  scene.add(k.g, k.pole, k.ring)
  for (const m of [k.fill, k.edge, k.pole, k.ring]) m.layers.set(1)
  k.tag = Object.assign(document.createElement('div'), { className: 'twin-tag' })
  stage.append(k.tag)
}
const pillar = new T.Mesh(new T.CylinderGeometry(1.75, 1.75, 6.6, 48, 1, true), glow(GOOD, 0.13))
pillar.material.side = T.DoubleSide
scene.add(pillar)
pillar.layers.set(1)
const gap = new T.Group()
const dash = new T.CylinderGeometry(0.09, 0.09, 0.4, 8)
for (let i = 0; i < 9; i++) gap.add(new T.Mesh(dash, glow(BAD, 1)))
scene.add(gap)
gap.children.forEach((m) => m.layers.set(1))
const tape = new T.Group()
for (const s of [-1, 1]) box(tape, 1.75, 0.07, 0.2, 0, 0.78, 0, BAD, { emissive: BAD, emissiveIntensity: 0.6 }).rotation.y = s * 0.62
tape.children.forEach((m) => m.layers.set(1)) // A marker for the viewer, not a real label.
scene.add(tape)

let cameraOn = startCamera, now = 1, current = cases[1], playing = false, raf = 0
const ease = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x))
const appear = { fleet: 0.64, station: 0.71, qa: 0.78, camera: 0.86 }, END = 0.94
const v = new T.Vector3()
// Simulated ceiling dome. Records and route lines are on layer 1, so it cannot see them.
camera.layers.enable(1)
const gantry = new T.Group()
for (const s of [3.2, 20]) box(gantry, 0.22, 8.6, 0.22, s, 4.3, 5.9, '#66717c')
box(gantry, 17, 0.26, 0.26, 11.6, 8.6, 5.9, '#66717c')
const bulb = new T.Mesh(new T.SphereGeometry(0.42, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#101d21', { roughness: 0.12, metalness: 0.4 }))
bulb.position.set(bays.B2, 8.45, 5.9)
gantry.add(bulb)
scene.add(gantry)
const HALF = 1
const eye = new T.PerspectiveCamera((HALF * 360) / Math.PI, 1, 0.5, 60)
eye.position.set(bays.B2, 7.9, 5.9)
eye.up.set(0, 0, -1)
eye.lookAt(bays.B2, 0, 5.9)
const cellEye = new T.PerspectiveCamera((HALF * 360) / Math.PI, 1, 0.3, 40)
cellEye.up.set(0, 0, -1)
const shot = new T.WebGLRenderTarget(1024, 1024, { samples: 4, type: T.HalfFloatType })
const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const lens = new T.Scene()
const glass = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
  uniforms: { shot: { value: shot.texture }, half_: { value: HALF }, flat_: { value: 0 } },
  vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
  // Equal angles map to equal distances, as in a fisheye lens.
  fragmentShader: `uniform sampler2D shot; uniform float half_, flat_; varying vec2 p;
    void main(){ float r = length(p) * (1. - flat_); if (r > 1.) discard;
      vec2 q = r < .0001 ? vec2(0.) : p / r * tan(r * half_) / tan(half_);
      if (flat_ > .5) q = p;
      gl_FragColor = vec4(texture2D(shot, q * .5 + .5).rgb * (1. - .45 * smoothstep(.7, 1., r)), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  depthTest: false,
}))
lens.add(glass)
const plateEye = new T.PerspectiveCamera(17, 1.75, 0.5, 60)
plateEye.position.set(1.5, 2.9, -36.2)
plateEye.lookAt(3.4, 1.35, -27.3)
plateEye.updateMatrixWorld()
const domeFrame = $('.twin-dome'), domeBox = $('.twin-seen')
function drawDome() {
  const cell = watched, out = !!current.booked && cell < 0, lookFrom = cell >= 0 ? cellEye : out ? plateEye : eye
  if (cell >= 0) { cellEye.position.set(at(cell), 4.4, -0.9); cellEye.lookAt(at(cell), 0, -0.9) }
  const size = domeFrame.clientWidth, tall = domeFrame.clientHeight
  glass.material.uniforms.flat_.value = out ? 1 : 0
  const left = domeFrame.offsetLeft + domeFrame.clientLeft, top = domeFrame.offsetTop + domeFrame.clientTop
  bulb.visible = false
  domes.forEach((d) => (d.visible = false))
  const fog = scene.fog
  scene.fog = null
  renderer.setRenderTarget(shot)
  renderer.render(scene, lookFrom)
  renderer.setRenderTarget(null)
  bulb.visible = true
  domes.forEach((d) => (d.visible = true))
  scene.fog = fog
  renderer.autoClear = false
  renderer.setViewport(left, stage.clientHeight - top - tall, size, tall)
  renderer.render(lens, flat)
  renderer.setViewport(0, 0, stage.clientWidth, stage.clientHeight)
  renderer.autoClear = true
  if (cell >= 0) return
  if (out) {
    lorries[0].plate.getWorldPosition(v).project(plateEye)
    domeBox.style.opacity = now >= appear.camera ? 1 : 0
    domeBox.style.transform = `translate(${left + ((v.x + 1) / 2) * size}px,${top + ((1 - v.y) / 2) * tall}px) translate(-50%,-50%)`
    return
  }
  // Box the tote only once it is on the floor.
  const dx = heroTote.position.x - eye.position.x, dz = heroTote.position.z - eye.position.z
  const flatDistance = Math.hypot(dx, dz) || 0.001
  const r = Math.atan2(flatDistance, eye.position.y - 0.4) / HALF
  domeBox.style.opacity = now > 0.62 && r < 1 ? 1 : 0
  domeBox.style.transform = `translate(${left + (size / 2) * (1 + (r * dx) / flatDistance)}px,${top + (size / 2) * (1 + (r * dz) / flatDistance)}px) translate(-50%,-50%)`
}
let view = 'site', film = '', tour = false
function draw() {
  camera.updateMatrixWorld()
  const c = current, seen = !cameraOn ? null : c.booked ? withPlate(c) : withCamera(c), t = now, path = paths[c.real.bay], { x, z: dz, s: way } = spots[c.real.bay]
  const base = dz - 0.2 * way, home = c.order.bay
  yard.visible = !!c.booked
  if (c.booked) lorries.forEach((l, i) => { l.plate.write(c.doors[i]); l.roof.write(c.doors[i]) })
  ride(t)
  const m = watched >= 0 || tour ? minute : 13 + t * 2.75, inCells = view === 'line' || tour
  runCells(m, film ? false : view === 'site', watched < 0 && (film ? tour : view !== 'bay'))
  const beat = m / 2.75
  work(beat, tour || watched >= 0 ? Math.abs((beat % 2) - 1) : t)
  for (const o of others) {
    place(o.g, o.path, o.a + (o.b - o.a) * ease(t * 1.1))
    carry(o)
  }
  doors.forEach((d, i) => (d.scale.y = c.booked && !i ? 1 - 0.92 * ease((t - 0.4) / 0.12) : 1))
  const drive = ease(t / 0.55), back = ease((t - 0.62) / 0.2)
  place(hero, path, drive)
  const drop = ease((t - 0.55) / 0.07)
  if (drop < 1) {
    heroTote.position.copy(hero.position).setY(0.64)
    heroTote.rotation.y = hero.rotation.y
  }
  if (drop > 0) {
    heroTote.rotation.y = 0
    heroTote.position.set(x, 0.64 * (1 - drop) + 0.02, base + way * drop * 0.55)
    hero.position.z = base - way * (drop * 1.2 + back * (way > 0 ? 4.3 : 3.4))
  }
  // Someone carries the tote to another bay after the scan.
  const moved = c.real.movedTo ? ease((t - 0.84) / 0.05) : 0
  if (moved > 0) {
    heroTote.position.x += (bays[c.real.movedTo] - x) * moved
    heroTote.position.y += Math.sin(moved * Math.PI) * 0.9
  }
  tape.visible = !!c.real.hold && t > 0.86
  tape.position.copy(heroTote.position)
  const plain = inCells
  if (trail) trail.visible = !plain
  const done = t >= END, shown = {}
  for (const k of kinds) {
    const e = k.key === 'camera' ? { bay: seen?.bay || home, status: 'scan' } : c.events.filter((r) => r.source === k.key).at(-1)
    const on = k.key === 'camera' && !seen ? 0 : ease((t - appear[k.key]) / 0.07)
    const bad = done && ((k.key === 'camera' ? !seen?.agrees : k.key === 'station' && e.bay !== home) || (k.key === 'qa' && e.status !== 'release'))
    const colour = bad ? BAD : k.colour, { x: bx, z: sz, s: sw } = spots[e.bay], bz = sz + 0.35 * sw, name = k.key === 'camera' && c.booked ? 'ANPR' : k.name
    shown[k.key] = { on, bad, bx }
    const y = k.y + (1 - on) * 2
    k.g.visible = k.pole.visible = k.ring.visible = on > 0.01 && !plain
    k.g.position.set(bx, y, bz)
    k.g.scale.setScalar(0.6 + on * 0.4)
    k.pole.position.set(bx, y / 2, bz)
    k.pole.scale.y = y
    k.ring.position.set(bx, 0.07 + k.y * 0.004, bz)
    for (const m of [k.fill, k.edge, k.pole, k.ring]) m.material.color.set(colour)
    const spot = `${c.booked ? 'Door' : 'Bay'} ${e.bay[1]}`
    k.say = k.key === 'camera' && c.booked ? c.read : { delivered: spot, scan: spot, release: 'Released', hold: 'On hold' }[e.status]
    k.tag.style.opacity = plain ? 0 : on
    k.tag.classList.toggle('bad', bad)
    k.tag.style.setProperty('--c', colour)
    if (k.tag.dataset.v !== name + k.say) { k.tag.dataset.v = name + k.say; k.tag.innerHTML = `<b>${name}</b> ${k.say}` }
    v.set(bx, y, bz).project(camera)
    // Seen from above the records overlap, so spread their labels out.
    const lift = view === 'top' ? (4 - k.y) * 22 : stage.clientWidth < 700 && k.key === 'station' && e.bay !== home ? -34 : 0
    const side = 0.047 * stage.clientHeight * (42 / camera.position.distanceTo(controls.target))
    k.tag.style.transform = `translate(${Math.min(((v.x + 1) / 2) * stage.clientWidth + side, stage.clientWidth - k.tag.offsetWidth - 6)}px,${((1 - v.y) / 2) * stage.clientHeight - 14 + lift}px)`
    const row = $(`[data-record=${k.key}]`)
    row.hidden = k.key === 'camera' && !seen
    row.childNodes[1].nodeValue = name
    row.className = on > 0.9 ? (bad ? 'bad' : 'on') : ''
    row.querySelector('span').textContent = on > 0.9 ? k.say : 'Waiting'
  }
  const out = seen || c, match = out.decision === 'MATCH', swapped = c.booked && c.doors[0] !== c.booked, blind = out.needless || (match && (c.real.secret || c.real.movedTo || swapped))
  const actual = seen && swapped ? 'D2' : c.real.movedTo ? (seen ? c.real.movedTo : home) : c.real.bay
  pillar.visible = done && match && !plain
  pillar.position.set(spots[home].x, 3.35, spots[home].z + 0.35 * way)
  pillar.material.color.set(blind ? '#ffb84d' : GOOD)
  gap.visible = done && actual !== home && !plain
  if (gap.visible) {
    // From the bay the robot reported to the bay where the tote really is.
    const a = new T.Vector3(spots[home].x + 1.35, 0.25, pillar.position.z), b = new T.Vector3(spots[actual].x - (swapped ? 0.2 : 1.35), 0.25, pillar.position.z)
    gap.children.forEach((m, i) => {
      m.position.lerpVectors(a, b, (i + 0.5) / 9)
      m.scale.setScalar(0.55)
      m.rotation.z = Math.PI / 2
    })
  }
  const r = $('.twin-result')
  r.dataset.state = done ? (blind ? 'blind' : match ? 'good' : 'bad') : 'wait'
  r.querySelector('strong').textContent = done ? out.good : 'Waiting for records'
  r.querySelector('p').textContent = done ? out.text : 'A robot saying "delivered" is not enough on its own.'
  $('.twin-time').value = t * 1000
  gantry.visible = !!seen && !c.booked && !plain
  plateCamera.visible = !!seen
  const out3 = !!c.booked && !plain
  domeFrame.classList.toggle('plate', out3)
  domeBox.classList.toggle('plate', out3)
  renderer.render(scene, camera)
  // Show the frame first: a hidden frame has no size to draw into.
  const feed = plain ? watched >= 0 : !!seen
  domeBox.hidden = !feed || plain
  domeFrame.hidden = !feed
  if (feed) drawDome()
  root.dataset.cell = plain ? (watched >= 0 ? watched + 1 : 'all') : ''
  if (plain) drawCells(m)
}
// Pins over the cameras, boxes on what a camera sees, and the live panel
const layerEl = $('.cell-layer'), panel = $('.cell-panel')
const pins = cells.map((c, i) => {
  const b = Object.assign(document.createElement('button'), { className: 'cell-pin', innerHTML: `<b>${i + 1}</b><span>${c.name} <i></i></span>` })
  b.dataset.cam = i
  b.setAttribute('aria-label', `Camera ${i + 1}, ${c.name}`)
  layerEl.append(b)
  return b
})
const marks = ['Product', 'Parts', 'Vehicle', 'Waste'].map((k) => {
  const d = Object.assign(document.createElement('div'), { className: 'cell-mark', innerHTML: '<span></span>' })
  d.dataset.kind = k
  layerEl.append(d)
  return d
})
$('.cell-picks').innerHTML = cells.map((c, i) => `<button data-cam="${i}">${i + 1}</button>`).join('')
const area = new T.Box3()
function mark(el, object, text) {
  el.hidden = !object
  if (!object) return
  if (Array.isArray(object)) { area.makeEmpty(); object.forEach((o) => area.expandByObject(o)) } else area.setFromObject(object)
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  for (let k = 0; k < 8; k++) {
    v.set(k & 1 ? area.max.x : area.min.x, k & 2 ? area.max.y : area.min.y, k & 4 ? area.max.z : area.min.z).project(camera)
    const x = ((v.x + 1) / 2) * stage.clientWidth, y = ((1 - v.y) / 2) * stage.clientHeight
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  el.style.transform = `translate(${x0 - 4}px,${y0 - 4}px)`
  el.style.width = x1 - x0 + 8 + 'px'
  el.style.height = y1 - y0 + 8 + 'px'
  if (el.firstChild.textContent !== text) el.firstChild.textContent = text
}
const put = (s, text) => { const e = panel.querySelector(s); if (e.textContent !== String(text)) e.textContent = text }
function drawCells(m) {
  const f = frameAt(m), i = watched, phase = m % 1
  pins.forEach((b, k) => {
    v.set(at(k), 5.95, -0.9).project(camera)
    const kw = f.kw[k].toFixed(1) + ' kW', out = b.querySelector('i')
    if (out.textContent !== kw) out.textContent = kw
    b.classList.toggle('waits', f.state[k] !== 'Working')
    b.hidden = i >= 0
    b.style.transform = `translate(${((v.x + 1) / 2) * stage.clientWidth}px,${((1 - v.y) / 2) * stage.clientHeight}px) translate(-50%,-50%)`
  })
  root.querySelectorAll('.cell-picks button').forEach((b, k) => b.setAttribute('aria-pressed', k === i))
  panel.dataset.open = i >= 0
  if (i < 0) {
    marks.forEach((e) => (e.hidden = true))
    put('.cell-title', 'All six cells')
    put('.cell-state', 'Choose a camera')
    panel.dataset.state = ''
  } else {
    const c = cells[i], g = products.find((p) => p.slot === i), n = g.number, failed = i === 4 && n === FAILS && phase > 0.32
    const v2 = supply[i]
    mark(marks[0], g.visible ? g : null, failed ? `Product ${n} failed` : `Product ${n}`)
    marks[0].classList.toggle('bad', failed)
    mark(marks[1], c.part ? bins[i].filter((b) => b.visible) : i === 5 ? packed.filter((b) => b.visible) : null, c.part ? `${f.bins[i]} ${c.part.toLowerCase()} left` : `${packed.filter((b) => b.visible).length} of 12 on pallet`)
    mark(marks[2], v2 && v2.near > 0.05 ? v2.g : null, 'Supply vehicle')
    mark(marks[3], c.scrap ? skips[i] : null, `${f.waste[i].toFixed(1)} kg waste`)
    put('.cell-title', `Camera ${i + 1}: ${c.name}`)
    put('.cell-state', failed ? `Product ${n} failed. Held for quality` : f.state[i] === 'Working' ? `Working on product ${n}` : f.state[i])
    panel.dataset.state = failed ? 'bad' : f.state[i] === 'Working' ? 'good' : 'wait'
    const step = phase < 0.24 ? 0 : phase < 0.48 ? 1 : phase < 0.7 ? 2 : 3
    panel.querySelectorAll('.cell-steps li').forEach((li, k) => {
      const text = k < 3 ? c.steps[k] : failed ? 'Move to held area' : i === 5 ? 'Ready for 3PL' : 'Move to next cell'
      if (li.textContent !== text) li.textContent = text
      li.className = f.state[i] !== 'Working' ? '' : k < step ? 'done' : k === step ? 'now' : ''
    })
    const coming = f.due[i] !== null
    put('[data-live=parts]', c.part ? `${f.bins[i]} of 10` : i === 5 ? `${f.made} packed` : `${(phase < 0.32 ? frameAt(m - 1) : f).passed} of ${(phase < 0.32 ? frameAt(m - 1) : f).tested}`)
    put('[data-name=parts]', c.part ? c.part : i === 5 ? 'Output' : 'Right first time')
    put('[data-live=vehicle]', !c.part ? 'Not needed' : v2.near > 0.9 ? 'At the cell' : coming ? 'Called' : 'In the store')
  }
  put('[data-live=power]', i < 0 ? f.kw.reduce((a, b) => a + b).toFixed(1) + ' kW' : f.kw[i].toFixed(1) + ' kW')
  put('[data-live=energy]', (i < 0 ? f.kwh : f.used[i]).toFixed(2) + ' kWh')
  put('[data-live=waste]', (i < 0 ? f.waste.reduce((a, b) => a + b) : f.waste[i]).toFixed(1) + ' kg')
  if (i < 0) {
    put('[data-name=parts]', 'Packed'); put('[data-live=parts]', `${f.made} of ${ORDER}`)
    put('[data-live=vehicle]', `${supply.filter((x) => x.near > 0.05).length} moving`)
  }
  put('.cell-clock', `Minute ${Math.floor(m)}`)
}
// Where a watcher stands for cell i, a little to the right and above
const cellShot = (i) => [[at(i) + 6.4, 6.6, 8.2], [at(i) - 0.1, 1.05, -1.2]]
const cellStart = [15.9, 17, 17.9, 18.9, 20.2, 21.1], CELL_TIME = 5
let cellFrom = 0
function watch(i) {
  watched = i
  minute = i < 0 ? 13 : cellStart[i]
  cellFrom = minute
  setPlay(false)
  look('line')
  $('.twin-dome span').textContent = i < 0 ? '' : `Camera ${i + 1}, simulated`
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
  queue()
}
const queue = () => { if (!raf) raf = requestAnimationFrame(tick) }
let last = 0
function tick(ms) {
  raf = 0
  if (playing && view === 'line') {
    // One minute of the shift takes 4 seconds. It stops by itself.
    minute += (last ? Math.min(50, ms - last) : 16) / 4000
    last = ms
    tour = true
    if (minute > cellFrom + CELL_TIME) playing = false
  } else if (playing) {
    now = Math.min(1, now + (last ? Math.min(50, ms - last) : 16) / 11000)
    last = ms
    if (now >= 1) setPlay(false)
  }
  if (fly) {
    const k = ease((ms - (fly.at ??= ms)) / 900)
    camera.position.lerpVectors(fly.p0, fly.p1, k)
    controls.target.lerpVectors(fly.t0, fly.t1, k)
    camera.lookAt(controls.target)
    if (k >= 1) { fly = null; controls.update() }
  }
  draw()
  if (playing || fly) queue()
}
function setPlay(on) {
  playing = on
  last = 0
  $('.twin-play').textContent = on ? 'Pause' : 'Play'
  if (on) queue()
}
let fly
const views = { site: [[35, 37, 50], [1, 0, 0.8]], bay: [[25, 13, 31], [11.6, 2.4, 7.5]], line: [[25, 21, 25], [10.8, 0.6, 0]], top: [[0.01, 72, 1.2], [0, 0, 0.6]] }
const outViews = { site: [[37, 49, 47], [-0.5, 0, -5.5]], bay: [[21, 25, 8], [5.6, 1.5, -16.5]], line: [[25, 21, 25], [10.8, 0.6, 0]], top: [[0.01, 92, -7], [0, 0, -7.6]] }
function look(name, instant) {
  if (name !== 'line') { watched = -1; tour = false; if (playing && view === 'line') playing = false } else if (view !== 'line' && watched < 0) { minute = cellFrom = 13; tour = true; playing = true; last = 0 }
  view = name
  root.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === name))
  const [p, t] = (watched >= 0 ? cellShot(watched) : (current.booked ? outViews : views)[name]).map((a) => new T.Vector3(...a))
  // Step back on narrow screens so the whole site still fits.
  p.sub(t).multiplyScalar(Math.max(1, (name === 'bay' || name === 'line' ? 1.05 : 1.6) / camera.aspect)).add(t)
  controls.maxDistance = Math.max(95, p.distanceTo(t) * 1.2)
  scene.fog.near = p.distanceTo(t) + 20
  scene.fog.far = scene.fog.near + 70
  if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    camera.position.copy(p); controls.target.copy(t); controls.update()
  } else fly = { p0: camera.position.clone(), p1: p, t0: controls.target.clone(), t1: t }
  queue()
}
function showCamera() {
  $('.twin-camera').setAttribute('aria-pressed', cameraOn)
  $('.twin-camera span').textContent = cameraOn ? 'On' : 'Off'
  $('.twin-camera').firstChild.nodeValue = current.booked ? 'ANPR camera ' : 'Ceiling camera '
  $('.twin-dome span').textContent = current.booked ? 'Simulated ANPR camera' : 'Simulated ceiling camera'
}
function choose(i, play) {
  const switched = !current.booked !== !cases[i].booked
  current = cases[i]
  root.querySelectorAll('[data-group]').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.group === 'out') === !!current.booked))
  root.querySelectorAll('[data-delivery]').forEach((b) => (b.hidden = !cases[b.dataset.delivery].booked !== !current.booked))
  $('[data-view=bay]').textContent = current.booked ? 'Doors' : 'Bays'
  showCamera()
  if (switched && stage.clientWidth) look(view)
  root.querySelectorAll('[data-delivery]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.delivery === i))
  if (trail) { scene.remove(trail); trail.geometry.dispose() }
  trail = new T.Mesh(new T.TubeGeometry(paths[current.real.bay], 160, 0.07, 6), glow('#2f6fe0', 0.95))
  trail.position.y = 0.06
  trail.layers.set(1)
  scene.add(trail)
  now = play ? 0 : 1
  setPlay(!!play)
  queue()
}
$('.twin-cases').innerHTML = cases.map((c, i) => `<button data-delivery="${i}">${c.name}</button>`).join('')
root.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.delivery) choose(+b.dataset.delivery, !matchMedia('(prefers-reduced-motion: reduce)').matches)
  if (b.dataset.group) choose(b.dataset.group === 'out' ? cases.findIndex((c) => c.name === 'Wrong lorry') : 1, false)
  if (b.dataset.cam) watch(+b.dataset.cam)
  if (b.classList.contains('cell-back')) watch(-1)
  if (b.classList.contains('cell-again')) watch(watched)
  if (b.dataset.view) { watched = -1; look(b.dataset.view) }
  if (b.classList.contains('twin-camera')) { cameraOn = !cameraOn; showCamera(); queue() }
  if (b.classList.contains('twin-play')) { if (!playing && now >= 1) now = 0; setPlay(!playing) }
})
$('.twin-time').addEventListener('input', (e) => { setPlay(false); now = e.target.value / 1000; queue() })
controls.addEventListener('change', queue)
let first = true
new ResizeObserver(() => {
  const w = stage.clientWidth, h = stage.clientHeight
  if (!w || !h) return
  renderer.setSize(w, h)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  look(first && w < 700 ? 'bay' : view, true)
  first = false
}).observe(stage)
if (startView) { view = startView; first = false }
choose(startCase, false)
// For the film: draw delivery i at time t, looking from p towards at.
const api = (i, t, withCam, p, at, boards) => {
  film = boards ? 'boards' : 'plain'
  if (!api.cells) { view = 'site'; tour = false; watched = -1 }
  cameraOn = withCam
  if (current !== cases[i]) choose(i, false)
  showCamera()
  cancelAnimationFrame(raf)
  raf = 0
  fly = null
  now = t
  camera.position.set(...p)
  controls.target.set(...at)
  camera.lookAt(controls.target)
  // Keep the fog behind the building however far away the camera is.
  scene.fog.near = camera.position.distanceTo(controls.target) + 20
  scene.fog.far = scene.fog.near + 70
  draw()
}
// Draw the cells at minute m. cell is the camera being watched, or -1 for all.
api.cell = (cell, m, p, target) => {
  api.cells = true
  view = 'line'
  tour = true
  watched = cell
  minute = m
  api(0, 0.1, false, p, target, cell < 0)
  if (cell >= 0) $('.twin-dome span').textContent = `Camera ${cell + 1}, simulated`
  api.cells = false
}
api.overview = views.line
api.cellShot = cellShot
api.cellStart = cellStart
api.pin = (i) => pins[i]
return api
}
