import { layout } from './plan.js'
import { stairPosition, storey } from './plan.js'
import { footprint } from './walk.js'
import * as T from 'three'
import { Model, pi, tree, flowers, bush, wood, white, dispose, random } from './shapes.js'
import { plots } from './catalog.js'
import {
  roads,
  riverX,
  crossings,
  roadWidth,
  bankWidth,
  deckHeight,
  bridgeHeight,
  clearOfStreets,
} from './streets.js'
import { houseModel } from './house.js'

function path(m, x, z, endX, endZ, width, c = '#f4ce86', y = 0.005) {
  const length = Math.hypot(endX - x, endZ - z)
  m.box(
    c,
    (x + endX) / 2,
    y,
    (z + endZ) / 2,
    width,
    0.018,
    length + 0.08,
    0,
    0,
    Math.atan2(endX - x, endZ - z),
  )
  m.cyl(c, x, y, z, width, 0.018, width)
}
function commonGround() {
  const m = new Model(289)
  const sand = '#ffdc9b'
  for (const { a, b, width } of roads) {
    path(m, a.x, a.z, b.x, b.z, width, sand)
    m.cyl(sand, b.x, 0.005, b.z, width, 0.018, width)
    for (let i = 0; i < 19; i++) {
      const t = m.rand(),
        x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t
      if (Math.abs(x - riverX(z)) > bankWidth / 2)
        m.ball(
          i % 2 ? '#ffeabb' : '#efbd76',
          x + m.rand() - 0.5,
          0.023,
          z + m.rand() - 0.5,
          0.14 + m.rand() * 0.24,
          0.025,
          0.15,
        )
    }
  }
  for (let z = -45; z < 139; z += 0.55) {
    const x = riverX(z),
      next = riverX(z + 0.55)
    path(m, x, z, next, z + 0.55, bankWidth, '#ffe3aa', 0.026)
    path(m, x, z, next, z + 0.55, 2.76, '#5dcad4', 0.052)
    if (crossings.some((c) => Math.abs(z - c.z) < 2.1)) continue
    m.box('#aff2e3', x + m.rand() * 1.8 - 0.91, 0.071, z, 0.18 + m.rand() * 0.72, 0.016, 0.053)
    if (m.rand() > 0.49) m.ball('#cbc8b5', x + (m.rand() > 0.5 ? 1.4 : -1.4), 0.15, z, 0.58, 0.54, 0.57)
  }
  for (const { x, z, angle, halfLength } of crossings) {
    m.at(x, 0, z, angle, () => {
      const rail = roadWidth / 2 - 0.07
      const pitch = (2 * halfLength) / 17
      for (let j = -8; j <= 8; j++) {
        const at = j * pitch,
          y = deckHeight(at, halfLength)
        m.round(j % 2 ? '#d48645' : '#e19c5d', at, y - 0.078, 0, pitch - 0.009, 0.156, roadWidth)
      }
      for (const side of [-1, 1]) {
        const edge = side * rail
        for (let n = -2; n <= 2; n++) {
          const at = (n * (halfLength - 0.15)) / 2
          const y = deckHeight(at, halfLength)
          m.round(wood, at, y + 0.34, edge, 0.18, 0.94, 0.18)
          m.round('#f2b366', at, y + 0.82, edge, 0.22, 0.08, 0.22)
          if (n === 2) continue
          const dx = (halfLength - 0.15) / 2
          const dy = deckHeight(at + dx, halfLength) - y
          for (const h of [0.28, 0.68])
            m.box(
              wood,
              at + dx / 2,
              y + dy / 2 + h,
              edge,
              Math.hypot(dx, dy),
              0.113,
              0.125,
              Math.atan2(dy, dx),
            )
        }
      }
    })
  }
  return m.group()
}
// Group the woods by area so a close camera can cull distant groves.
function woodland() {
  const forest = new T.Group()
  const sectors = new Map()
  function grove(x, z, seed) {
    const key = Math.floor(x / 24) + ',' + Math.floor(z / 24)
    if (!sectors.has(key)) sectors.set(key, new Model())
    const m = sectors.get(key)
    m.simple = true
    const rand = (m.rand = random(seed))
    m.at(x, 0, z, 0, () => {
      const size = 4 + rand() * 5
      const high = Math.max(0, Math.abs(x) - 52) * 0.19
      const lift = Math.min(6, high) + 0.15
      m.ball(seed % 3 ? '#88c956' : '#92cb48', 0, -0.14, 0, size * 2, lift * 2, size * 1.56)
      for (let j = 0; j < 13; j++) {
        const a = j * 2.4,
          r = Math.sqrt(rand()) * 0.92
        const u = Math.cos(a) * r * size,
          v = Math.sin(a) * r * size * 0.78
        if (!clearOfStreets(x + u, z + v, 2.1)) continue
        const y = Math.max(0, lift * (0.82 - r * r * 0.62) - 0.21)
        if (j % 4 === 1) bush(m, u, v, 1.5 + rand())
        else
          m.at(
            u,
            y,
            v,
            0,
            () => tree(m, [2, 5, 1, 1, 2, 1, 3, 2, 1, 1][Math.floor(rand() * 10)]),
            0.7 + rand() * 1.1,
          )
      }
    })
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const z = i * 9 - 13
      grove(side * (51 + 3 * Math.sin(i * 1.12 + side)), z, i + 100 + side * 25)
      grove(side * (62 + 4 * Math.cos(i + side)), z + 4, i + 280 + side * 25)
      grove(side * (76 + 4 * Math.sin(i + side)), z - 2, i + 390 + side * 25)
      grove(side * (90 + 4 * Math.cos(i + side)), z + 3, i + 480 + side * 25)
    }
  }
  for (let i = -4; i <= 4; i++) {
    if (i === -1) continue
    grove(i * 10, 109 + 2 * Math.cos(i), 630 + i)
    grove(i * 10, -20 + 3 * Math.sin(i), 660 + i)
  }
  forest.userData.solids = []
  for (const m of sectors.values()) {
    forest.add(m.group())
    forest.userData.solids.push(...footprint(m.parts).filter((b) => b.x0 < 47 && b.x1 > -47))
  }
  return forest
}
function terrain(index, simple, frontX, frontZ) {
  const { x, z } = plots[index]
  const m = new Model(index + 74),
    rand = m.rand
  m.simple = true
  const road = '#ffdc9b'
  const clear = (a, b, radius) => clearOfStreets(x + a, z + b, radius)
  if (index === 12) {
    m.cyl('#efcf93', 1, 0.03, 8.5, 12, 0.06, 6.4)
    m.cyl('#ffe8b8', 1, 0.06, 8.5, 11.55, 0.052, 6)
    for (let j = 0; j < 16; j++) {
      const t = (j * pi) / 8
      m.round('#e8bb7c', 1 + 4.5 * Math.cos(t), 0.09, 8.5 + 2.5 * Math.sin(t), 0.42, 0.055, 0.31)
    }
    m.cyl('#d29f6f', 0, 0.21, 8.7, 4, 0.3, 3.6)
    m.cyl('#fff4ce', 0, 0.38, 8.7, 3.88, 0.18, 3.52)
    m.cyl('#51c8df', 0, 0.49, 8.7, 3.55, 0.05, 3.18)
    for (let j = 0; j < 7; j++) {
      const a = (2 * pi * j) / 7
      m.cyl('#5eac68', Math.cos(a) * 1.2, 0.53, 8.7 + Math.sin(a), 0.52, 0.04, 0.49)
      m.ball(j % 2 ? white : '#fd99a1', Math.cos(a) * 1.2, 0.62, 8.7 + Math.sin(a), 0.28, 0.23, 0.28)
    }
    for (let k of [-1, 1]) {
      const x = 3.62 * k
      m.box(wood, x, 0.46, 9.5, 1.92, 0.14, 0.63)
      m.box(wood, x, 0.81, 9.81, 1.92, 0.29, 0.12)
      for (const a of [-1, 1]) m.box(wood, x + 0.79 * a, 0.49, 9.7, 0.15, 0.82, 0.19)
    }
  }
  if (index < 5) {
    for (let j = 0; j < (simple ? 10 : 24); j++) {
      const a = rand() * 18 - 9,
        b = -7 - rand() * 9
      if (!clear(a, b, 1.1)) continue
      m.at(a, 0, b, 0, () => tree(m, [1, 5, 1, 2, 3, 1][j % 6]), 0.72 + rand() * 0.72)
    }
  }
  for (let j = 0; j < 7; j++) {
    const a = rand() * 12 - 6,
      b = 9.5 + rand() * 1.2
    if (index !== 12 && clear(a, b, 0.96)) bush(m, a, b, 0.69 + rand())
  }
  for (let i = 0; i < (simple ? 30 : 125); i++) {
    const a = rand() * 17 - 8.5,
      b = rand() * 16 - 9
    if ((Math.abs(a) < 3.3 && Math.abs(b) < 2.5) || Math.abs(a) < 0.98 || b > 5.4 || !clear(a, b, 0.36))
      continue
    m.ball(i % 3 ? '#a0ce51' : '#abd45c', a, -0.036, b, 0.35 + rand() * 1.5, 0.09, 0.38 + rand() * 0.6)
    m.box('#7eb842', a, 0.052, b, 0.057, 0.104, 0.05, -0.3)
    m.box('#7eb842', a + 0.08, 0.043, b, 0.045, 0.086, 0.042, 0.4)
    if (!simple && i % 6 === 1 && Math.abs(a) > 4.3)
      flowers(m, a, 0.035, b, 5, i % 4 === 1 ? '#ffce32' : '#ff9260', 0.149)
  }
  const steps = Math.max(2, Math.round((6.2 - frontZ) / 0.56))
  path(m, frontX, frontZ + 0.08, frontX, 6.62, 1.58, road)
  for (let i = 0; i < steps; i++)
    m.round(
      i % 2 ? '#ffedc9' : '#fef5d4',
      frontX + rand() * 0.1 - 0.05,
      0.046,
      frontZ + 0.37 + i * 0.56,
      1.1 + rand() * 0.3,
      0.08,
      0.44,
      0,
      0,
      rand() * 0.24 - 0.12,
    )
  for (let i = 0; i < 10; i++) {
    const a = -6.25 + rand() * 12.5,
      b = -4.6 - rand() * 1.35
    if (!clear(a, b, 1.24) || !clear(a, b - 0.65, 1.48)) continue
    bush(m, a, b, 0.8 + rand() * 0.79)
    if (i % 2 === 1)
      m.at(a, 0, b - 0.65, 0, () => tree(m, [1, 2, 5, 1, 0, 3][i % 6]), 0.77 + rand() * 0.48)
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      if (clear(side * 5.9, -3.2 + j * 1.84, 1.04))
        bush(m, side * (5.62 + rand() * 0.5), -3.2 + j * 1.84, 0.82 + rand() * 0.48)
    for (let j = 0; j < 3; j++)
      if ((index !== 2 || side > 0) && clear(side * (2.2 + j * 1.33), 4.97, 0.36))
        flowers(m, side * (2.2 + j * 1.33), 0, 4.97, 9, j % 2 ? '#ff9075' : '#ffca28', 0.197)
    for (let j = 0; j < 5; j++)
      if (clear(side * 5.85, 4.1, 0.8))
        m.ball(
          j % 2 ? '#b8bca2' : '#dddbb6',
          side * (5.45 + rand() * 0.73),
          0.15,
          3.6 + rand(),
          0.6,
          0.49,
          0.53,
        )
  }
  const g = m.group()
  g.userData.solids = footprint(m.parts)
  return g
}
function player(id) {
  const m = new Model()
  const coat = ['#fa7959', '#5c9fe2', '#ffba31', '#dc88be', '#20b198'][id % 5]
  m.shadow(0, 0, 0, 1, 0.77)
  for (let s of [-1, 1]) {
    m.round('#434c56', 0.117 * s, 0.13, 0, 0.17, 0.26, 0.2)
    m.round(wood, 0.117 * s, 0.082, 0.046, 0.205, 0.14, 0.28)
    m.ball('#ffcc9c', s * 0.244, 0.37, 0.01, 0.17, 0.32, 0.18)
    m.ball(coat, s * 0.244, 0.49, 0.01, 0.19, 0.23, 0.21)
  }
  m.shape('pot', coat, 0, 0.42, 0, 0.41, 0.44, 0.45, 0, pi)
  m.round('#ffce9e', 0, 0.88, 0, 0.65, 0.6, 0.6)
  for (let s of [-1, 1]) m.ball('#422e2a', 0.135 * s, 0.89, 0.299, 0.069, 0.1, 0.067)
  m.round('#623723', 0, 1.12, -0.05, 0.71, 0.29, 0.65)
  m.round('#623723', 0, 0.92, -0.22, 0.71, 0.49, 0.27)
  m.cyl(coat, 0, 1.23, 0, 0.86, 0.09, 0.86)
  m.shape('soft', coat, 0, 1.27, 0, 0.66, 0.41, 0.66)
  return m.group()
}
// A staked-out patch of ground with a sign, waiting for its first resident.
function emptyLot(m) {
  m.box('#c9b06f', 0, 0.02, 0, 6.2, 0.04, 4.7)
  m.box('#d9c17d', 0, 0.035, 0, 5.7, 0.04, 4.2)
  for (const x of [-3.1, 3.1])
    for (const z of [-2.35, 2.35]) {
      m.box(wood, x, 0.3, z, 0.13, 0.6, 0.13)
      m.ball('#ff7a5c', x, 0.64, z, 0.2, 0.2, 0.2)
    }
  for (const z of [-2.35, 2.35]) m.box(white, 0, 0.44, z, 6.2, 0.035, 0.035)
  for (const x of [-3.1, 3.1]) m.box(white, x, 0.44, 0, 0.035, 0.035, 4.7)
  for (const x of [-0.42, 0.42]) m.box(wood, x, 0.6, 0.6, 0.11, 1.2, 0.11)
  m.round('#fff1cc', 0, 1.18, 0.62, 1.5, 0.82, 0.13)
  m.box('#e9573f', 0, 1.3, 0.7, 0.62, 0.34, 0.03, pi / 4)
  m.box('#e9573f', 0, 1.08, 0.7, 0.42, 0.32, 0.03)
}
const wraps = [
  ['#ef6f6c', '#fff1c9'],
  ['#4fa8dc', '#fff1c9'],
  ['#f27fb0', '#fff6d6'],
  ['#a886d8', '#ffd3e0'],
  ['#ffb545', '#fffaf0'],
  ['#2fae9b', '#ffd65c'],
]
const boxHeight = 3.3
function giftSide(m, id, w) {
  const [paper, ribbon] = wraps[id % wraps.length]
  m.box(paper, 0, boxHeight / 2, 0, w, boxHeight, 0.12)
  m.box(ribbon, 0, boxHeight / 2, 0.03, 0.62, boxHeight, 0.12)
  for (let j = 0; j < 8; j++) {
    const x = ((j % 4) - 1.5) * w * 0.27 + (j > 3 ? 0.35 : -0.2)
    if (Math.abs(x) > 0.55) m.cyl(ribbon, x, j > 3 ? 2.35 : 0.95, 0.05, 0.36, 0.08, 0.36, 0, pi / 2)
  }
}
function giftLid(m, id) {
  const [paper, ribbon] = wraps[id % wraps.length]
  m.round(paper, 0, 0.26, 0, 6.7, 0.52, 5.3)
  m.box(ribbon, 0, 0.27, 0, 0.64, 0.55, 5.34)
  m.box(ribbon, 0, 0.27, 0, 6.74, 0.55, 0.64)
  for (const a of [0.5, pi - 0.5, pi + 0.5, -0.5])
    m.at(0, 0.62, 0, a, () => m.shape('soft', ribbon, 0.92, 0.25, 0, 1.7, 0.72, 0.8, 0.32))
  m.shape('soft', ribbon, 0, 0.84, 0, 0.72, 0.62, 0.72)
}
const giftSides = [
  [0, 2.5, 0, 6.3],
  [3.1, 0, pi / 2, 5],
  [0, -2.5, pi, 6.3],
  [-3.1, 0, -pi / 2, 5],
]
function giftBox(m, id) {
  m.shadow(0, 0, 0, 9, 7.4)
  for (const [x, z, angle, w] of giftSides) m.at(x, 0, z, angle, () => giftSide(m, id, w))
  m.at(0, boxHeight, 0, 0, () => giftLid(m, id))
  // Fills the box so it blocks a walker anywhere, not only at its sides.
  m.box(wraps[id % wraps.length][0], 0, 1, 0, 6, 2, 4.8)
}
export function world(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene()
  scene.background = new T.Color('#ace1f9')
  scene.fog = new T.FogExp2('#fff9dd', 0.033)
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 300)
  const perspective = new T.PerspectiveCamera(58, 1, 0.08, 82)
  let camera = ortho
  const lamp = new T.PointLight('#ffe6ad', 0, 6, 1.6)
  const windowLight = new T.PointLight('#fffcf0', 0, 7, 1.4)
  scene.add(lamp, windowLight)
  const sun = new T.DirectionalLight('#fff0d2', 2.26)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 0.1, far: 66 })
  sun.shadow.normalBias = 0.022
  sun.shadow.bias = -0.00023
  sun.shadow.radius = 1.55
  scene.add(new T.HemisphereLight('#fffaff', '#ffe2d4', 1.73), sun, sun.target)
  const ground = new T.Mesh(
    new T.PlaneGeometry(540, 540),
    new T.MeshStandardMaterial({ color: '#9bd45c' }),
  )
  ground.rotation.x = -pi / 2
  ground.position.z = 44
  ground.receiveShadow = true
  const streets = commonGround()
  const forest = woodland()
  scene.add(ground, streets, forest)
  const nodes = new Map(),
    people = new Map()
  const grid = new T.GridHelper(12, 24, 0xffffff, 0xffffff)
  grid.position.y = 0.15
  grid.material.transparent = true
  grid.material.opacity = 0.37
  scene.add(grid)
  const marks = new T.Group()
  scene.add(marks)
  const markBox = new T.BoxGeometry()
  let dirty = true,
    lastKey = ''
  function invalidate() {
    dirty = true
    renderer.shadowMap.needsUpdate = true
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.setSize(innerWidth, innerHeight, false)
    perspective.aspect = innerWidth / innerHeight
    perspective.updateProjectionMatrix()
    invalidate()
  }
  resize()
  function refresh(state) {
    let changed = false
    const { mine, walk, inside, houses, cut, pos, preview } = state
    streets.visible = forest.visible = inside === null
    const focus = walk ? pos : plots[mine]
    plots.forEach(({ x, z }, i) => {
      const dist = Math.hypot(focus.x - x, focus.z - z)
      const current = nodes.get(i)
      if (!state.aerial && (dist > (walk ? 27 : 19) || (!walk && z - focus.z > 10))) {
        if (current) {
          changed = true
          dispose(current.plot)
          dispose(current.building)
          nodes.delete(i)
        }
        return
      }
      const simple = state.aerial ? state.zoom < 0.55 || dist > 23 : dist > 12
      const node = current || {}
      const house = i === mine && preview ? preview : houses[i]
      const gift = !house && !!state.gifts?.[i]
      const front =
        house?.plans &&
        layout(house.plans[0])
          .segments.filter((o) => o.type === 'door' && !o.v && o.normal === 1)
          .sort((a, b) => b.z - a.z)[0]
      const frontX = front?.x ?? 0,
        frontZ = front?.z ?? (house?.depth ?? 4.5) / 2
      if (!current || node.simple !== simple || frontX !== node.frontX || frontZ !== node.frontZ) {
        node.frontX = frontX
        node.frontZ = frontZ
        if (current) dispose(node.plot)
        node.plot = terrain(i, simple, frontX, frontZ)
        scene.add(node.plot)
        node.plot.position.set(x, 0, z)
        nodes.set(i, node)
      }
      const hideRoof = walk ? inside === i : i === mine && cut
      const level = hideRoof && house?.plans ? state.level : 0
      const clear = !!state.design && i === mine
      const quadrant = !walk && hideRoof ? Math.floor(state.yaw / (pi / 2)) : 0
      if (
        node.house === house &&
        node.gift === gift &&
        node.hideRoof === hideRoof &&
        node.level === level &&
        node.simple === simple &&
        node.interior === (inside === i) &&
        node.quadrant === quadrant &&
        node.clear === clear &&
        node.walk === walk
      )
        return
      changed = true
      if (node.building) dispose(node.building)
      const m = new Model()
      m.simple = simple
      node.simple = simple
      node.interior = inside === i
      node.quadrant = quadrant
      node.clear = clear
      node.walk = walk
      if (walk && !simple) m.leaves = []
      node.level = level
      if (gift) giftBox(m, i)
      else if (!house) emptyLot(m)
      else houseModel(m, house, hideRoof, walk && inside === i, quadrant, level, clear)
      node.building = m.group()
      node.solids = house ? [] : footprint(m.parts)
      node.leaves = (m.leaves ?? []).map((leaf) => {
        const group = m.group(leaf.parts)
        group.position.copy(leaf.hinge)
        node.building.add(group)
        return { ...leaf, group, angle: null }
      })
      node.house = house
      node.gift = gift
      node.hideRoof = hideRoof
      node.building.position.set(x, 0, z)
      scene.add(node.building)
    })
    for (const [id, node] of nodes) {
      node.plot.visible = inside === null
      node.building.visible = inside === null || id === inside
    }
    lamp.intensity = inside === null ? 0 : 2.6
    windowLight.intensity = inside === null ? 0 : 2.6
    if (inside !== null) {
      const center = plots[inside]
      lamp.position.set(center.x - 0.25, 2.14 + state.level * storey, center.z + 0.37)
      windowLight.position.set(center.x + 1.7, 1.98, center.z - 1.35)
    }
    if (grid.visible !== (!walk && !!state.grid)) dirty = true
    grid.visible = !walk && !!state.grid
    grid.position.set(
      plots[mine].x,
      0.149 + (cut && (preview ?? houses[mine])?.plans ? state.level * storey : 0),
      plots[mine].z,
    )
    if (changed) invalidate()
  }
  // Doors and gates open for whoever comes close and shut behind them.
  function doors(walkers, seconds, inside, opens) {
    for (const [i, node] of nodes) {
      if (!node.leaves?.length || (inside !== null && inside !== i)) continue
      for (const leaf of node.leaves) {
        const X = plots[i].x + leaf.center.x,
          Z = plots[i].z + leaf.center.z,
          level = Math.floor(leaf.center.y / storey + 0.01)
        const reach = leaf.front ? 2.3 : 1.5
        const guest =
          (!leaf.front || opens(i)) &&
          walkers.find((p) => (p.level ?? 0) === level && Math.hypot(p.x - X, p.z - Z) < reach)
        // Front doors open towards the street; others swing away from the person coming.
        if (guest && !leaf.front && !leaf.angle) {
          const side = (guest.x - X) * leaf.facing.x + (guest.z - Z) * leaf.facing.z
          const away = side > 0 ? 1 : -1
          leaf.swing = Math.abs(leaf.swing) * away * Math.sign(leaf.width)
        }
        const target = guest ? leaf.swing : 0
        if (leaf.angle === target) continue
        const angle = leaf.angle ?? target
        const next = angle + (target - angle) * Math.min(1, seconds * 9)
        leaf.angle = Math.abs(next - target) < 0.01 ? target : next
        leaf.group.rotation.y = leaf.angle
        if (leaf.angle === target) renderer.shadowMap.needsUpdate = true
        dirty = true
      }
    }
  }
  // The box springs open: the lid flies off, the sides fall outwards and paper rains down.
  const openings = new Set()
  function unwrap(id) {
    if (!nodes.has(id)) return
    const root = new T.Group()
    root.position.set(plots[id].x, 0, plots[id].z)
    const build = (draw) => {
      const m = new Model()
      draw(m)
      const g = m.group()
      root.add(g)
      return g
    }
    const lid = build((m) => giftLid(m, id))
    const sides = giftSides.map(([x, z, angle, w]) => {
      const g = build((m) => giftSide(m, id, w))
      g.position.set(x, 0, z)
      g.rotation.order = 'YXZ'
      g.rotation.y = angle
      return g
    })
    const colors = wraps.flat()
    const bits = Array.from({ length: 30 }, (_, i) => {
      const g = build((m) => m.box(colors[i % colors.length], 0, 0, 0, 0.17, 0.03, 0.26))
      const a = i * 2.4
      const speed = 1.2 + (i % 7) * 0.45
      return { g, x: Math.cos(a) * speed, z: Math.sin(a) * speed, up: 5.5 + (i % 5) * 0.8 }
    })
    scene.add(root)
    openings.add({ root, lid, sides, bits, age: 0 })
  }
  function animate(seconds) {
    for (const o of openings) {
      o.age += seconds
      const t = o.age
      dirty = true
      if (t > 3.4) {
        dispose(o.root)
        openings.delete(o)
        continue
      }
      o.lid.position.set(t * 1.6, boxHeight + 9 * t - 4.2 * t * t, 0)
      o.lid.rotation.set(t * 1.5, t, t * 2.2)
      o.lid.scale.setScalar(Math.max(0.001, 1 - Math.max(0, t - 1.3) * 1.4))
      const fall = Math.max(0, Math.min(1, (t - 0.25) / 0.8))
      for (const g of o.sides) {
        g.rotation.x = (pi / 2) * fall * fall
        g.scale.setScalar(Math.max(0.001, 1 - Math.max(0, t - 1.9) * 1.2))
      }
      for (const [i, b] of o.bits.entries()) {
        const y = Math.max(0.06, 2 + b.up * t - 3.6 * t * t)
        b.g.position.set(b.x * t, y, b.z * t)
        b.g.rotation.set(t * 5 + i, i, t * 4)
        b.g.scale.setScalar(Math.max(0.001, Math.min(1, (3.4 - t) * 2)))
      }
    }
  }
  // What stands around a plot that is not part of the house: trees, bushes, benches, signs.
  const solids = (i) => [...(nodes.get(i)?.plot.userData.solids ?? []), ...(nodes.get(i)?.solids ?? [])]
  function draw(state) {
    const { walk, inside, pos, mine, yaw, pitch, zoom, cut } = state
    const aspect = innerWidth / innerHeight
    const f = walk ? pos : plots[mine]
    const key = [
      state.showcase,
      state.aerial,
      yaw,
      pitch,
      zoom,
      cut,
      walk,
      inside,
      mine,
      f.x,
      f.z,
    ].join()
    if (key === lastKey && !dirty) return
    if (cut && !walk && nodes.get(mine)?.quadrant !== Math.floor(yaw / (pi / 2))) refresh(state)
    if (state.showcase || (!walk && !cut)) {
      for (const [id, node] of nodes) {
        const dx = plots[id].x - f.x,
          dz = plots[id].z - f.z
        const obstructs = dx * Math.sin(yaw) + dz * Math.cos(yaw) > 8
        if (node.building.visible === obstructs) renderer.shadowMap.needsUpdate = true
        node.building.visible = node.plot.visible = !obstructs
      }
    }
    lastKey = key
    dirty = false
    if (walk && !state.aerial && !state.showcase) {
      scene.fog.density = 0.042
      camera = perspective
      const stairs = inside !== null && state.houses[inside].plans?.[0].stair
      const step = stairs && stairPosition(stairs, f.x - plots[inside].x, f.z - plots[inside].z)
      const elevation = step?.riding ? step.height : state.level * storey
      camera.position.set(f.x, inside === null ? 1.65 + bridgeHeight(f.x, f.z) : 1.45 + elevation, f.z)
      camera.rotation.order = 'YXZ'
      camera.rotation.set(pitch, yaw, 0)
      camera.fov = Math.min(106, (aspect < 0.8 ? 94 : 68) / zoom)
      camera.updateProjectionMatrix()
    } else {
      scene.fog.density = 0
      camera = ortho
      const custom = !walk && (state.preview ?? state.houses[mine])?.plans
      const height = state.showcase
        ? Math.max(15.85, 16 / aspect) / zoom
        : state.aerial
          ? Math.max(33, 40 / aspect) / zoom
          : custom
            ? Math.max(cut ? 15 : 21, (cut ? 15 : 21) / aspect) / zoom
            : Math.max(cut ? 11.7 : 15.5, (cut ? 10.9 : innerWidth < 720 ? 12.7 : 16.4) / aspect) / zoom
      const offset =
        state.aerial || state.showcase
          ? 0
          : (((document.querySelector('#dock')?.offsetHeight || 185) * 0.31) / innerHeight) * height
      Object.assign(camera, {
        top: height / 2 - offset,
        bottom: -height / 2 - offset,
        left: (-height * aspect) / 2,
        right: (height * aspect) / 2,
      })
      camera.updateProjectionMatrix()
      const aim = new T.Vector3(
        f.x,
        state.showcase
          ? 3.52
          : cut
            ? 0.76 + (custom ? state.level * storey + 0.65 : 0)
            : custom
              ? 3.84
              : 1.95,
        f.z + 0.42,
      )
      camera.position
        .copy(aim)
        .add(
          new T.Vector3().setFromSphericalCoords(
            state.aerial ? 135 : 39,
            cut ? 0.64 : pi / 2 - pitch,
            yaw,
          ),
        )
      camera.lookAt(aim)
    }
    const wide = state.aerial && zoom < 0.7
    const target = wide ? new T.Vector3(0, 0, 45) : new T.Vector3(f.x, 0, f.z)
    const range = wide ? 76 : state.aerial ? 34 : 13
    if (
      sun.shadow.camera.right !== range ||
      sun.target.position.distanceTo(target) > 3 ||
      renderer.shadowMap.needsUpdate
    ) {
      Object.assign(sun.shadow.camera, {
        left: -range,
        right: range,
        top: range,
        bottom: -range,
        far: range * 6,
      })
      sun.shadow.camera.updateProjectionMatrix()
      sun.target.position.copy(target)
      sun.position.set(f.x - 9, 17, f.z + 8)
      if (state.aerial)
        sun.position.copy(target).add(new T.Vector3(-22, 41, 20).multiplyScalar(wide ? 3 : 1))
      renderer.shadowMap.needsUpdate = true
    }
    renderer.render(scene, camera)
  }
  function point(x, y, level = 0.1) {
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
    return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -level), new T.Vector3())
  }
  const origin = (id) => plots[id]
  function project(id, x, y, z) {
    const at = new T.Vector3(plots[id].x + x, y, plots[id].z + z).project(camera)
    return { x: ((at.x + 1) / 2) * innerWidth, y: ((1 - at.y) / 2) * innerHeight }
  }
  // See-through boxes drawn over the house while building. Positions are relative to a plot.
  function overlay(id, boxes) {
    if (!boxes.length && !marks.children.length) return
    for (const m of marks.children) m.material.dispose()
    marks.clear()
    marks.position.set(plots[id].x, 0, plots[id].z)
    for (const { x, y, z, w, h, d, c, solid } of boxes) {
      const m = new T.Mesh(
        markBox,
        new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6, depthTest: !!solid }),
      )
      m.position.set(x, y, z)
      m.scale.set(w, h, d)
      m.renderOrder = 5
      marks.add(m)
    }
    dirty = true
  }
  function pickObject(x, y, id) {
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
    const hits = ray.intersectObject(nodes.get(id).building)
    for (const hit of hits) {
      if (hit.object.material.transparent) continue
      const index = hit.object.userData.picks[hit.instanceId]
      if (index !== undefined) return index
      break
    }
  }
  function person(id, p) {
    if (people.has(id) && !p) {
      dispose(people.get(id))
      people.delete(id)
    }
    if (p) {
      if (!people.has(id)) {
        const g = player(id)
        people.set(id, g)
        scene.add(g)
      }
      const g = people.get(id)
      g.rotation.y = Math.atan2(p.x - g.position.x, p.z - g.position.z)
      g.position.set(p.x, Math.max(0.12, bridgeHeight(p.x, p.z)) + (p.level ?? 0) * storey, p.z)
    }
    dirty = true
  }
  return {
    refresh,
    draw,
    resize,
    point,
    person,
    pickObject,
    project,
    origin,
    overlay,
    doors,
    unwrap,
    animate,
    solids,
    woods: forest.userData.solids,
  }
}
