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
import { onFloor } from './plan.js'
import { air } from './look.js'
import { createNature } from './nature.js'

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
    if (crossings.some((c) => Math.abs(z - c.z) < 2.1)) continue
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
    m.shape('water', white, 0, 0.49, 8.7, 3.55, 0.05, 3.18)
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
const moods = {
  day: {
    sun: ['#ffeecb', 2.85],
    fill: ['#eaf4ff', '#e2d6b4', 1.95],
    sky: ['#3d9fe4', '#dcf1f2'],
    dir: [-0.44, 0.8, 0.4],
    exposure: 1,
  },
  dusk: {
    sun: ['#ffb07a', 2.7],
    fill: ['#ffd9d0', '#a98d8c', 1.6],
    sky: ['#5f78c6', '#ffc79b'],
    dir: [-0.72, 0.46, 0.5],
    exposure: 1.02,
  },
  night: {
    sun: ['#a9c2ff', 0.95],
    fill: ['#7f9ce6', '#38456b', 1.35],
    sky: ['#0b1740', '#2f4f86'],
    dir: [-0.4, 0.8, 0.45],
    exposure: 1.12,
  },
}
export function world(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = T.NeutralToneMapping
  const scene = new T.Scene()
  scene.background = new T.Color()
  scene.fog = new T.FogExp2('#fff9dd', 0)
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 300)
  const perspective = new T.PerspectiveCamera(58, 1, 0.08, 82)
  let camera = ortho
  const lamp = new T.PointLight('#ffe6ad', 0, 6, 1.6)
  const windowLight = new T.PointLight('#fffcf0', 0, 7, 1.4)
  scene.add(lamp, windowLight)
  const sun = new T.DirectionalLight()
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { near: 0.1 })
  sun.shadow.normalBias = 0.03
  sun.shadow.bias = -0.00023
  sun.shadow.radius = 1.7
  const fill = new T.HemisphereLight()
  scene.add(fill, sun, sun.target)
  const nature = createNature(scene)
  let mood = 'day',
    outside = true
  // Indoors the sky does not reach the ceiling, so rooms have a soft light of their own.
  const room = { day: 1.95, dusk: 1.75, night: 1.35 }
  function setFill() {
    const [sky, earth, strength] = moods[mood].fill
    fill.color.set(outside ? sky : mood === 'night' ? '#d5dcff' : '#fffaff')
    fill.groundColor.set(outside ? earth : '#ffe0cd')
    fill.intensity = outside ? strength : room[mood]
  }
  let asked = 'day'
  function setMood(name) {
    asked = moods[name] ? name : 'day'
    // The model on the title always stands in daylight.
    mood = staged ? 'day' : asked
    const { sun: light, sky, dir, exposure } = moods[mood]
    sun.color.set(light[0])
    sun.intensity = light[1]
    setFill()
    air.sunColor.value.set(light[0])
    air.zenith.value.set(sky[0])
    air.horizon.value.set(sky[1])
    air.sunDir.value.set(...dir).normalize()
    air.night.value = Number(mood === 'night')
    scene.background.set(staged ? table : sky[1])
    scene.fog.color.set(sky[1])
    renderer.toneMappingExposure = exposure
    invalidate()
  }
  // How much the machine can afford: 2 everything, 1 less grass and fewer pixels, 0 a still picture.
  let tier = 2,
    fixed = false,
    timed = { frames: 0, seconds: 0 }
  function setTier(n) {
    tier = n
    timed = { frames: 0, seconds: 0 }
    air.wind.value = Number(tier > 0)
    const size = tier === 2 ? 2048 : 1024
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
    }
    resize()
  }
  // 'auto' starts with everything and steps down if frames come slowly.
  function setEffects(choice) {
    fixed = choice !== 'auto'
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    setTier(choice === 'low' || (!fixed && calm) ? 0 : 2)
  }
  const streets = commonGround()
  const forest = woodland()
  scene.add(streets, forest)
  const nodes = new Map()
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
    renderer.setPixelRatio(Math.min(devicePixelRatio, staged ? 2 : [1.25, 1, 1.5][tier]))
    renderer.setSize(innerWidth, innerHeight, false)
    perspective.aspect = innerWidth / innerHeight
    perspective.updateProjectionMatrix()
    invalidate()
  }
  // The title shows single houses as models on a plain table.
  const models = [2, 7, 12, 11],
    table = '#f3efe4',
    block = new T.Group()
  let staged = false,
    model = 0,
    changeAt = 0
  for (const [height, y, color] of [
    [0.45, -0.45, '#8cc862'],
    [0.8, -1.25, '#c99a6b'],
  ]) {
    const a = 6.4,
      b = a - 1.2
    const outline = new T.Shape()
    outline.moveTo(-b, -a)
    outline.lineTo(b, -a)
    outline.quadraticCurveTo(a, -a, a, -b)
    outline.lineTo(a, b)
    outline.quadraticCurveTo(a, a, b, a)
    outline.lineTo(-b, a)
    outline.quadraticCurveTo(-a, a, -a, b)
    outline.lineTo(-a, -b)
    outline.quadraticCurveTo(-a, -a, -b, -a)
    const slab = new T.Mesh(
      new T.ExtrudeGeometry(outline, { depth: height, bevelEnabled: false }),
      new T.MeshLambertMaterial({ color }),
    )
    slab.rotation.x = -pi / 2
    slab.position.y = y
    slab.receiveShadow = true
    block.add(slab)
  }
  for (let i = 0; i < 4; i++) {
    const stone = new T.Mesh(
      new T.BoxGeometry(1.35, 0.08, 0.52),
      new T.MeshLambertMaterial({ color: '#f1e3c2' }),
    )
    stone.position.set(i % 2 ? 0.08 : -0.06, 0.03, 3.5 + i * 0.72)
    stone.receiveShadow = true
    block.add(stone)
  }
  scene.add(block)
  function setStage(on) {
    block.visible = on
    if (on) block.position.set(plots[models[model]].x, 0, plots[models[model]].z)
    if (on === staged) return
    staged = on
    setMood(asked)
    streets.visible = forest.visible = !on
    for (const node of nodes.values()) node.building.visible = node.plot.visible = !on
    changeAt = air.time.value + 6
    resize()
  }
  setMood('day')
  setTier(2)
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
      if (node.house !== house || node.gift !== gift || !current) {
        const w = (house?.width ?? 6) / 2 + 0.2,
          d = (house?.depth ?? 4.5) / 2 + 0.2
        nature.build(
          i,
          (a, b) =>
            (Math.abs(a - frontX) < 0.95 && b > frontZ - 0.3 && b < 6.8) ||
            (house?.plans
              ? [-0.3, 0.3].some((u) => [-0.3, 0.3].some((v) => onFloor(house.plans[0], a + u, b + v)))
              : Math.abs(a) < w && Math.abs(b) < d),
        )
      }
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
  // Doors and gates open for the walker and shut behind them.
  // Tells whether one has just begun to move, for the sound of it.
  function doors(walker, seconds, inside, opens) {
    let moved = false
    for (const [i, node] of nodes) {
      if (!node.leaves?.length || (inside !== null && inside !== i)) continue
      for (const leaf of node.leaves) {
        const X = plots[i].x + leaf.center.x,
          Z = plots[i].z + leaf.center.z,
          level = Math.floor(leaf.center.y / storey + 0.01)
        const reach = leaf.front ? 2.3 : 1.5
        const open =
          (!leaf.front || opens(i)) &&
          walker.level === level &&
          Math.hypot(walker.x - X, walker.z - Z) < reach
        // Front doors open towards the street; others swing away from the walker.
        if (open && !leaf.front && !leaf.angle) {
          const side = (walker.x - X) * leaf.facing.x + (walker.z - Z) * leaf.facing.z
          const away = side > 0 ? 1 : -1
          leaf.swing = Math.abs(leaf.swing) * away * Math.sign(leaf.width)
        }
        const target = open ? leaf.swing : 0
        if (leaf.angle !== null && leaf.target !== undefined && leaf.target !== target)
          moved ||= Math.hypot(walker.x - X, walker.z - Z) < 4
        leaf.target = target
        if (leaf.angle === target) continue
        const angle = leaf.angle ?? target
        const next = angle + (target - angle) * Math.min(1, seconds * 9)
        leaf.angle = Math.abs(next - target) < 0.01 ? target : next
        leaf.group.rotation.y = leaf.angle
        if (leaf.angle === target) renderer.shadowMap.needsUpdate = true
        dirty = true
      }
    }
    return moved
  }
  // A thing set down squashes, stretches and settles in a puff of dust.
  const settling = new Set()
  const spring = (t) => 1 - Math.exp(-7 * t) * Math.cos(15 * t)
  function pop(id, index, at) {
    const node = nodes.get(id)
    if (!node?.building || !tier) return
    const home = new T.Matrix4().makeTranslation(at.x, at.y, at.z),
      back = home.clone().invert(),
      parts = []
    for (const mesh of node.building.children)
      mesh.userData.picks?.forEach((pick, i) => {
        if (pick !== index) return
        const rest = new T.Matrix4()
        mesh.getMatrixAt(i, rest)
        parts.push({ mesh, i, rest })
      })
    if (!parts.length) return
    settling.add({ building: node.building, node, parts, home, back, age: 0 })
    puff(plots[id].x + at.x, at.y + 0.08, plots[id].z + at.z, at.size ?? 0.8)
  }
  // The whole house takes the change with a bounce.
  function bounce(id) {
    const node = nodes.get(id)
    if (!node?.building || !tier) return
    settling.add({ building: node.building, node, age: 0 })
    const w = 3.4
    for (const [x, z] of [
      [-w, 2.4],
      [w, 2.4],
      [0, 2.8],
    ])
      puff(plots[id].x + x, 0.2, plots[id].z + z, 1.1)
  }
  function puff(x, y, z, size) {
    const root = new T.Group()
    root.position.set(x, y, z)
    const clouds = Array.from({ length: 9 }, (_, i) => {
      const m = new Model()
      m.shape('soft', i % 2 ? '#fff6e2' : '#f1e3c6', 0, 0, 0, 0.3, 0.3, 0.3)
      const g = m.group()
      g.children[0].castShadow = false
      root.add(g)
      const a = (i / 9) * pi * 2 + i
      return { g, x: Math.cos(a) * size, z: Math.sin(a) * size, big: 0.7 + (i % 3) * 0.3 }
    })
    scene.add(root)
    openings.add({ root, clouds, age: 0 })
  }
  const heartShape = new T.Shape()
  heartShape.moveTo(0, -0.24)
  heartShape.bezierCurveTo(-0.44, 0.06, -0.3, 0.36, 0, 0.14)
  heartShape.bezierCurveTo(0.3, 0.36, 0.44, 0.06, 0, -0.24)
  const heart = new T.ExtrudeGeometry(heartShape, {
      depth: 0.05,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    }),
    heartPaint = new T.MeshLambertMaterial({ color: '#ff5d6c', emissive: '#a3172a' })
  // Hearts rise from a house that was just praised.
  function cheer(id) {
    if (!tier) return
    const root = new T.Group()
    root.position.set(plots[id].x, 2.4, plots[id].z)
    const hearts = Array.from({ length: 10 }, (_, i) => {
      const g = new T.Mesh(heart, heartPaint)
      root.add(g)
      const a = i * 2.4
      return {
        g,
        x: Math.cos(a) * (1 + (i % 4) * 0.7),
        z: Math.sin(a) * (1 + (i % 4) * 0.7),
        wait: i * 0.07,
      }
    })
    scene.add(root)
    openings.add({ root, hearts, age: 0 })
  }
  const squash = new T.Matrix4(),
    whole = new T.Matrix4()
  function settle(seconds) {
    for (const s of settling) {
      s.age += seconds
      const done = s.age > 0.75 || s.node.building !== s.building
      const k = done ? 1 : spring(s.age),
        wide = 1 + (1 - k) * 0.35
      dirty = true
      if (done) {
        settling.delete(s)
        renderer.shadowMap.needsUpdate = true
      }
      if (s.node.building !== s.building) continue
      if (!s.parts) {
        const y = done ? 1 : 1 - Math.exp(-6 * s.age) * Math.cos(17 * s.age) * 0.09
        s.building.scale.set(2 - y, y, 2 - y)
        continue
      }
      squash.makeScale(wide, Math.max(0.05, k), wide)
      whole.copy(s.home).multiply(squash).multiply(s.back)
      for (const { mesh, i, rest } of s.parts) {
        mesh.setMatrixAt(i, done ? rest : squash.copy(whole).multiply(rest))
        mesh.instanceMatrix.needsUpdate = true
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
  let owed = 0
  function animate(seconds, still) {
    owed += seconds
    // Thirty frames a second is plenty for leaves and water, and spares the battery.
    if (tier && outside && !still && owed > 0.03) {
      air.time.value += owed
      dirty = true
      timed.frames++
      timed.seconds += owed
      owed = 0
      if (timed.seconds > 2.5) {
        if (!fixed && timed.seconds / timed.frames > 0.05) setTier(tier - 1)
        timed = { frames: 0, seconds: 0 }
      }
    } else if (owed > 1 || still) {
      owed = 0
      timed = { frames: 0, seconds: 0 }
    }
    if (staged && air.time.value > changeAt) {
      changeAt = air.time.value + 6
      model = (model + 1) % models.length
      setStage(true)
      renderer.shadowMap.needsUpdate = true
      bounce(models[model])
    }
    settle(seconds)
    for (const o of openings) {
      o.age += seconds
      const t = o.age
      dirty = true
      if (o.hearts) {
        if (t > 2.4) {
          scene.remove(o.root)
          openings.delete(o)
        }
        for (const h of o.hearts) {
          const k = Math.max(0, Math.min(1, (t - h.wait) / 1.6))
          h.g.position.set(h.x + Math.sin(t * 4 + h.wait * 30) * 0.12, 3.2 * k, h.z)
          h.g.rotation.y = Math.sin(t * 2.4 + h.wait * 20) * 0.6 + t
          h.g.scale.setScalar(Math.max(0.001, Math.sin(pi * k) ** 0.6))
        }
        continue
      }
      if (o.clouds) {
        const k = t / 0.7
        if (k >= 1) {
          dispose(o.root)
          openings.delete(o)
        }
        for (const c of o.clouds) {
          const out = 1 - (1 - Math.min(1, k)) ** 3
          c.g.position.set(c.x * out, 0.35 * k, c.z * out)
          c.g.scale.setScalar(Math.max(0.001, c.big * Math.sin(pi * Math.min(1, 0.25 + k * 0.75))))
        }
        continue
      }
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
  let shown = null,
    glide = null,
    eye = null
  const names = ['x', 'y', 'z', 'polar', 'yaw', 'radius', 'height', 'offset']
  // Follow the hand exactly, but travel smoothly whenever the view jumps.
  function travel(goal) {
    const now = performance.now()
    const far =
      shown &&
      (Math.hypot(goal.x - shown.x, goal.y - shown.y, goal.z - shown.z) > 1.2 ||
        Math.abs(goal.yaw - shown.yaw) > 0.25 ||
        Math.abs(goal.polar - shown.polar) > 0.25 ||
        Math.abs(Math.log(goal.height / shown.height)) > 0.07)
    if (!shown || !tier) glide = null
    else if (glide ? names.some((n) => Math.abs(goal[n] - glide.goal[n]) > 0.02) : far)
      glide = { from: { ...shown }, goal, start: now, time: glide ? 380 : 620 }
    if (glide) {
      const t = Math.min(1, (now - glide.start) / glide.time)
      const k = 1 - (1 - t) ** 3
      shown = Object.fromEntries(
        names.map((n) => [n, glide.from[n] + (glide.goal[n] - glide.from[n]) * k]),
      )
      if (t === 1) glide = null
    } else shown = goal
    return shown
  }
  const fade = () =>
    canvas.animate?.([{ opacity: 0.15 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' })
  function draw(state) {
    const { walk, inside, pos, mine, yaw, pitch, zoom, cut } = state
    const aspect = innerWidth / innerHeight
    setStage(!!state.title)
    const f = staged ? plots[models[model]] : walk ? pos : plots[mine]
    const key = [
      state.showcase,
      state.title,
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
    if (key === lastKey && !dirty && !glide) return
    if (cut && !walk && nodes.get(mine)?.quadrant !== Math.floor(yaw / (pi / 2))) refresh(state)
    if (staged) {
      for (const [id, node] of nodes) {
        node.building.visible = id === models[model]
        node.plot.visible = false
      }
      streets.visible = forest.visible = false
    } else if (state.showcase || (!walk && !cut)) {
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
    if (outside !== (inside === null)) {
      outside = !outside
      setFill()
    }
    air.outdoors.value = Number(outside)
    if (state.title) {
      // One house after another on a little block of ground, clear of the writing beside it.
      scene.fog.density = 0
      shown = glide = null
      eye = null
      camera = ortho
      const c = plots[models[model]],
        turn = 0.62 + 0.16 * Math.sin(air.time.value * 0.35),
        tall = aspect < 1,
        view = tall ? Math.max(34, 19.5 / aspect) : Math.max(17, 18.4 / (0.55 * aspect)),
        side = tall ? 0 : 0.21 * view * aspect
      Object.assign(ortho, {
        left: (-view * aspect) / 2 - side,
        right: (view * aspect) / 2 - side,
        top: view / 2,
        bottom: -view / 2,
      })
      ortho.position.set(c.x + 60 * Math.sin(turn), 44, c.z + 60 * Math.cos(turn))
      ortho.lookAt(c.x, tall ? -0.6 : 1.7, c.z)
      camera.updateProjectionMatrix()
    } else if (walk && !state.aerial && !state.showcase) {
      scene.fog.density = outside ? 0.021 : 0
      const moved = eye ? Math.hypot(f.x - eye.x, f.z - eye.z) : Infinity
      if (moved > 3 || eye.inside !== inside) fade()
      eye = { x: f.x, z: f.z, inside, walked: moved < 1 ? eye.walked + moved : 0 }
      shown = glide = null
      camera = perspective
      const stairs = !outside && state.houses[inside].plans?.[0].stair
      const step = stairs && stairPosition(stairs, f.x - plots[inside].x, f.z - plots[inside].z)
      const elevation = step?.riding ? step.height : state.level * storey
      const bob = tier ? 0.024 * Math.sin(eye.walked * 5.4) : 0
      camera.position.set(f.x, (outside ? 1.65 + bridgeHeight(f.x, f.z) : 1.45 + elevation) + bob, f.z)
      camera.rotation.order = 'YXZ'
      camera.rotation.set(pitch, yaw, 0)
      camera.fov = Math.min(106, (aspect < 0.8 ? 94 : 68) / zoom)
      camera.updateProjectionMatrix()
    } else {
      scene.fog.density = 0
      if (eye) fade()
      eye = null
      camera = ortho
      const custom = !walk && (state.preview ?? state.houses[mine])?.plans
      const height = state.showcase
        ? Math.max(15.85, 16 / aspect) / zoom
        : state.aerial
          ? Math.max(33, 40 / aspect) / zoom
          : custom
            ? Math.max(cut ? 15 : 21, (cut ? 15 : 21) / aspect) / zoom
            : Math.max(cut ? 11.7 : 15.5, (cut ? 10.9 : innerWidth < 720 ? 12.7 : 16.4) / aspect) / zoom
      const v = travel({
        x: f.x,
        y: state.showcase
          ? 3.52
          : cut
            ? 0.76 + (custom ? state.level * storey + 0.65 : 0)
            : custom
              ? 3.84
              : 1.95,
        z: f.z + 0.42,
        polar: cut ? 0.64 : pi / 2 - pitch,
        yaw,
        radius: state.aerial ? 135 : 39,
        height,
        offset:
          state.aerial || state.showcase
            ? 0
            : (((document.querySelector('#dock')?.offsetHeight || 185) * 0.31) / innerHeight) * height,
      })
      Object.assign(camera, {
        top: v.height / 2 - v.offset,
        bottom: -v.height / 2 - v.offset,
        left: (-v.height * aspect) / 2,
        right: (v.height * aspect) / 2,
      })
      camera.updateProjectionMatrix()
      const aim = new T.Vector3(v.x, v.y, v.z)
      camera.position.copy(aim).add(new T.Vector3().setFromSphericalCoords(v.radius, v.polar, v.yaw))
      camera.lookAt(aim)
    }
    nature.show({
      outside,
      grass: state.aerial ? 0 : [0, 0.4, 1][tier],
      view: camera.position,
      focus: f,
      ortho: camera === ortho,
      staged,
    })
    const wide = state.aerial && zoom < 0.7
    const target = wide ? new T.Vector3(0, 0, 45) : new T.Vector3(f.x, 0, f.z)
    const range = wide ? 76 : state.aerial ? 34 : camera === perspective ? 19 : 14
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
      sun.position.copy(target).addScaledVector(air.sunDir.value, range * 2.2 + 8)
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
  return {
    refresh,
    draw,
    resize,
    point,
    pickObject,
    project,
    origin,
    overlay,
    doors,
    unwrap,
    animate,
    pop,
    bounce,
    cheer,
    setMood,
    setEffects,
    solids,
    woods: forest.userData.solids,
  }
}
