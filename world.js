import { deck, decks } from './walls.js'
import {
  cellar,
  elevationAt,
  floorHit,
  frontDoor,
  isLot,
  layout,
  onFloor,
  planAt,
  rectangles,
  stairHole,
  standOf,
  storey,
} from './plan.js'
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
import { chartRooms } from './rooms.js'
import { createUnderground } from './underground.js'
import { signPlate } from './sign.js'
import { air, createVeil, foliage } from './look.js'
import { createPace, steps } from './pace.js'
import { createCrowd } from './crowd.js'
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
  for (let z = -45; z < 156; z += 0.55) {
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
      const high = Math.max(0, Math.abs(x) - 61) * 0.19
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
    for (let i = 0; i < 17; i++) {
      const z = i * 9 - 15
      grove(side * (60 + 3 * Math.sin(i * 1.12 + side)), z, i + 100 + side * 25)
      grove(side * (71 + 4 * Math.cos(i + side)), z + 4, i + 280 + side * 25)
      grove(side * (85 + 4 * Math.sin(i + side)), z - 2, i + 390 + side * 25)
      grove(side * (99 + 4 * Math.cos(i + side)), z + 3, i + 480 + side * 25)
    }
  }
  for (let i = -5; i <= 5; i++) {
    if (i === -1) continue
    grove(i * 10, 124 + 2 * Math.cos(i), 630 + i)
    grove(i * 10, -23 + 3 * Math.sin(i), 660 + i)
  }
  forest.userData.solids = []
  for (const [key, m] of sectors) {
    const middle = key.split(',').map((n) => n * 24 + 12)
    const g = m.group()
    g.userData.middle = middle
    forest.add(g)
    forest.userData.solids.push(...footprint(m.parts).filter((b) => b.x0 < 57 && b.x1 > -57))
  }
  return forest
}
// How far a spot on the plot is from the nearest door to the outside.
function toDoor(house, x, z) {
  if (isLot(house)) return Infinity
  if (!house.plans) return Math.hypot(x, z - (house.depth ?? 4.5) / 2)
  return Math.min(
    ...layout(house.plans[0])
      .segments.filter((w) => w.type === 'door' && w.normal)
      .map((w) => Math.hypot(x - w.x, z - w.z)),
  )
}
// The ground a house takes up, as rectangles.
const grounds = new WeakMap()
function groundOf(house) {
  if (!house?.plans || isLot(house))
    return [{ x: 0, z: 0, w: house?.width ?? 6, d: house?.depth ?? 4.5 }]
  if (!grounds.has(house.plans))
    grounds.set(
      house.plans,
      house.plans.slice(0, 3).flatMap((p) => rectangles(layout(p).cells)),
    )
  return grounds.get(house.plans)
}
function terrain(index, simple, frontX, frontZ, ground) {
  // Whether something this wide stays off the house.
  const free = (a, b, radius) =>
    ground.every(
      ({ x, z, w, d }) =>
        Math.hypot(Math.max(0, Math.abs(a - x) - w / 2), Math.max(0, Math.abs(b - z) - d / 2)) > radius,
    )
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
  // What grows behind the house can step aside when it is looked at from the back.
  const behind = new Model()
  behind.simple = true
  behind.rand = rand
  // From afar the smallest flowers are left out, but chance runs the same course either way, so
  // that every tree and bush keeps its place and size.
  const small = simple ? new Model() : m
  small.rand = rand
  if (index < 5) {
    for (let j = 0; j < 24; j++) {
      const a = rand() * 21 - 10.5,
        b = -9 - rand() * 9
      if (!clear(a, b, 1.1)) continue
      behind.at(a, 0, b, 0, () => tree(behind, [1, 5, 1, 2, 3, 1][j % 6]), 0.72 + rand() * 0.72)
    }
  }
  for (let j = 0; j < 7; j++) {
    const a = rand() * 12 - 6,
      b = 9.5 + rand() * 1.2
    if (index !== 12 && clear(a, b, 0.96)) bush(m, a, b, 0.69 + rand())
  }
  for (let i = 0; i < 170; i++) {
    const a = rand() * 21 - 10.5,
      b = rand() * 18 - 11
    if (
      (Math.abs(a) < 3.3 && Math.abs(b) < 2.5) ||
      Math.abs(a) < 0.98 ||
      b > 5.4 ||
      !clear(a, b, 0.36) ||
      !free(a, b, 0.3)
    )
      continue
    if (i % 6 === 1 && Math.abs(a) > 4.3)
      flowers(small, a, 0.035, b, 5, i % 4 === 1 ? '#ffce32' : '#ff9260', 0.149)
  }
  const steps = Math.max(1, Math.round((6.2 - frontZ) / 0.56) - 2)
  path(m, frontX, frontZ + 0.08, frontX, 6.62, 1.58, road)
  // A mailbox by the path of every plot.
  m.at(frontX + 1.2, 0, 4.88, 0, () => {
    m.box('#8b5a34', 0, 0.38, 0, 0.13, 0.76, 0.13)
    m.round('#e2503c', 0, 0.94, 0, 0.42, 0.4, 0.6)
    m.box('#fff6df', 0, 0.98, 0.305, 0.27, 0.06, 0.02)
    m.box('#ffcf5a', 0.235, 1.1, -0.08, 0.04, 0.3, 0.06)
    m.box('#ffcf5a', 0.235, 1.2, 0.03, 0.04, 0.12, 0.18)
  })
  // Its number and name stand on the other side of the path.
  m.at(frontX - 1.24, 0, 4.88, 0, () => {
    for (const side of [-1, 1]) m.box('#8b5a34', side * 0.27, 0.34, 0, 0.07, 0.68, 0.06)
    m.round('#f7f4ea', 0, 0.76, 0, 0.74, 0.45, 0.066)
  })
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
  for (let i = 0; i < 13; i++) {
    const a = -8.25 + rand() * 16.5,
      b = -6.6 - rand() * 1.35
    if (!clear(a, b, 1.24) || !clear(a, b - 0.65, 1.48)) continue
    const size = 0.8 + rand() * 0.79
    if (free(a, b, size * 0.85)) bush(behind, a, b, size)
    if (i % 2 === 0) continue
    const tall = 0.77 + rand() * 0.48
    if (free(a, b - 0.65, tall * 1.8))
      behind.at(a, 0, b - 0.65, 0, () => tree(behind, [1, 2, 5, 1, 0, 3][i % 6]), tall)
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      if (clear(side * 7.9, -5.04 + j * 1.84, 1.04)) {
        const a = side * (7.62 + rand() * 0.5),
          b = -5.04 + j * 1.84,
          size = 0.82 + rand() * 0.48
        if (free(a, b, size * 0.95)) bush(m, a, b, size)
      }
    for (let j = 0; j < 4; j++)
      if ((index !== 2 || side > 0) && clear(side * (2.2 + j * 1.33), 4.97, 0.36))
        flowers(m, side * (2.2 + j * 1.33), 0, 4.97, 9, j % 2 ? '#ff9075' : '#ffca28', 0.197)
    for (let j = 0; j < 5; j++)
      if (clear(side * 7.85, 4.1, 0.8))
        m.ball(
          j % 2 ? '#b8bca2' : '#dddbb6',
          side * (7.45 + rand() * 0.73),
          0.15,
          3.6 + rand(),
          0.6,
          0.49,
          0.53,
        )
  }
  const g = m.group()
  g.userData.behind = behind.group()
  g.userData.solids = [...footprint(m.parts), ...footprint(behind.parts)]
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
  // A little house on it: walls, a door, two windows, a chimney and a roof with eaves.
  m.box('#f0a24e', 0, 1.02, 0.69, 0.66, 0.3, 0.03)
  m.box(wood, 0, 0.97, 0.71, 0.13, 0.2, 0.03)
  for (const x of [-0.21, 0.21]) m.box(white, x, 1.04, 0.71, 0.12, 0.12, 0.03)
  m.box(wood, 0.24, 1.36, 0.68, 0.1, 0.22, 0.03)
  m.shape('gable', '#e9573f', 0, 1.31, 0.7, 0.94, 0.3, 0.05)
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
export function giftBox(m, id) {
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
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  // Asking each shader how it went holds everything up while they are made.
  renderer.debug.checkShaderErrors = !!import.meta.env?.DEV
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = T.NeutralToneMapping
  const scene = new T.Scene()
  scene.background = new T.Color()
  scene.fog = new T.FogExp2('#fff9dd', 0)
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, -160, 300)
  const perspective = new T.PerspectiveCamera(58, 1, 0.08, 82)
  let camera = ortho
  const sun = new T.DirectionalLight()
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { near: 0.1 })
  sun.shadow.normalBias = 0.03
  sun.shadow.radius = 1.7
  const fill = new T.HemisphereLight()
  scene.add(fill, sun, sun.target)
  const nature = createNature(scene)
  const earth = createUnderground(scene)
  let mood = 'day',
    outside = true,
    under = false
  const lamp = new T.Vector3(-0.3, 1, 0.22).normalize()
  // The sky does not reach the ceiling of a room, so rooms have a soft light of their own.
  const room = { day: 2.35, dusk: 2.05, night: 1.5 }
  function setMood(name) {
    mood = moods[name] ? name : 'day'
    const { sun: light, sky, dir, exposure } = moods[mood]
    // Under the ground a lamp takes the place of sun and sky, whatever the hour.
    const [above, beneath, strength] = under ? ['#fff4e4', '#9a7a5c', 1.5] : moods[mood].fill
    fill.color.set(above)
    fill.groundColor.set(beneath)
    fill.intensity = strength
    sun.color.set(under ? '#ffd9a0' : light[0])
    sun.intensity = under ? 0.75 : light[1]
    const glowing = room[under ? 'day' : mood]
    air.roomSky.value.set(mood === 'night' && !under ? '#d5dcff' : '#fffaff').multiplyScalar(glowing)
    air.roomEarth.value.set('#ffe0cd').multiplyScalar(glowing)
    air.sunColor.value.set(light[0])
    air.zenith.value.set(sky[0])
    air.horizon.value.set(sky[1])
    air.sunDir.value.set(...dir).normalize()
    air.night.value = Number(mood === 'night')
    scene.background.set(under ? '#1b110b' : sky[1])
    scene.fog.color.set(sky[1])
    renderer.toneMappingExposure = under ? moods.day.exposure : exposure
    invalidate()
  }
  // How much the machine can afford: 2 everything, 1 less grass and simpler shadows, 0 a still picture.
  let tier = 2,
    sharp = 1.25
  let remember = () => {}
  function afford(step) {
    ;[tier, sharp] = step
    air.wind.value = Number(tier > 0)
    sun.shadow.radius = tier === 2 ? 1.7 : 0
    resize()
  }
  // Shadows are worked out once for the ground round whoever is looking, and again only when they
  // come close to its edge or something there changes. `spare` is how far that lets them go. A wider
  // piece of ground gets a larger map, so shadows stay as sharp as they were.
  const plain = { wide: 1, spare: 2 }
  const casts = {
    house: { range: 16, ...plain },
    village: { range: 88, ...plain },
    street: { range: 31.5, wide: 1.5, spare: 10 },
    map: { range: 51, wide: 1.5, spare: 15 },
  }
  // Something new stands further off, so shadows are due before all of `spare` is used up.
  let sooner = Infinity
  function castOver({ range, wide, spare }, target) {
    const { shadow } = sun,
      size = (tier === 2 ? 2048 : 1024) * wide
    if (shadow.mapSize.x !== size) {
      shadow.mapSize.set(size, size)
      shadow.map?.dispose()
      shadow.map = null
      renderer.shadowMap.needsUpdate = true
    }
    if (
      shadow.camera.right === range &&
      sun.target.position.distanceTo(target) <= Math.min(spare, sooner) &&
      !renderer.shadowMap.needsUpdate
    )
      return
    Object.assign(shadow.camera, {
      left: -range,
      right: range,
      top: range,
      bottom: -range,
      far: range * 6,
    })
    shadow.camera.updateProjectionMatrix()
    // It counts in parts of that depth.
    shadow.bias = -0.00023 / wide
    // The map of the shadows moves by whole dots, so the edges of shadows stay where they are.
    const from = under ? lamp : air.sunDir.value
    const dot = (2 * range) / size,
      side = new T.Vector3(0, 1, 0).cross(from).normalize(),
      rise = from.clone().cross(side)
    for (const axis of [side, rise]) {
      const along = target.dot(axis)
      target.addScaledVector(axis, Math.round(along / dot) * dot - along)
    }
    sun.target.position.copy(target)
    sun.position.copy(target).addScaledVector(from, range * 2.2 + 8)
    renderer.shadowMap.needsUpdate = true
    sooner = Infinity
  }
  const pace = createPace(afford, (n) => remember(n))
  // 'auto' starts with everything and steps down if frames come slowly.
  // It begins near the step that suited this machine before, and `note` hears which one does now.
  function setEffects(choice, before, note = () => {}) {
    remember = note
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (choice === 'low' || (choice === 'auto' && calm)) pace.still()
    else pace.start(choice === 'auto', choice === 'auto' ? before : 0)
  }
  const streets = commonGround()
  const forest = woodland()
  scene.add(streets, forest)
  const nodes = new Map()
  const grid = new T.LineSegments(
    new T.BufferGeometry().setFromPoints(
      [
        ...Array.from({ length: 29 }, (_, i) => [i / 2 - 7, -6, i / 2 - 7, 4]),
        ...Array.from({ length: 21 }, (_, i) => [-7, i / 2 - 6, 7, i / 2 - 6]),
      ].flatMap(([x, z, u, w]) => [new T.Vector3(x, 0, z), new T.Vector3(u, 0, w)]),
    ),
    new T.LineBasicMaterial({ color: 0xffffff }),
  )
  grid.position.y = 0.15
  grid.material.transparent = true
  grid.material.opacity = 0.37
  scene.add(grid)
  const marks = new T.Group()
  scene.add(marks)
  const markBox = new T.BoxGeometry()
  // A bright frame on the floor around the thing whose place is being chosen.
  const glow = new T.Group()
  glow.visible = false
  scene.add(glow)
  const plate = new T.Mesh(
    new T.PlaneGeometry().rotateX(-pi / 2),
    new T.MeshBasicMaterial({ color: '#2fe08f', transparent: true, opacity: 0.4, depthWrite: false }),
  )
  const frame = Array.from(
    { length: 4 },
    () => new T.Mesh(markBox, new T.MeshBasicMaterial({ color: '#12c97a', toneMapped: false })),
  )
  glow.add(plate, ...frame)
  function spotlight(id, at) {
    if (!at) {
      dirty ||= glow.visible
      glow.visible = false
      return
    }
    const w = at.w + 0.3,
      d = at.d + 0.3
    glow.visible = true
    glow.position.set(plots[id].x + at.x, at.y + 0.035, plots[id].z + at.z)
    plate.scale.set(w, 1, d)
    frame.forEach((f, i) => {
      const s = i % 2 ? 1 : -1
      f.position.set(i < 2 ? 0 : (s * w) / 2, 0.02, i < 2 ? (s * d) / 2 : 0)
      f.scale.set(i < 2 ? w + 0.09 : 0.09, 0.05, i < 2 ? 0.09 : d + 0.09)
    })
    dirty = true
  }
  let dirty = true,
    lastKey = ''
  function invalidate() {
    dirty = true
    renderer.shadowMap.needsUpdate = true
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, sharp))
    renderer.setSize(innerWidth, innerHeight, false)
    perspective.aspect = innerWidth / innerHeight
    perspective.updateProjectionMatrix()
    invalidate()
  }
  setMood('day')
  pace.start(true)
  // Houses in the way of the view fade out, and the house itself fades between its views.
  const veils = Array.from({ length: 24 }, createVeil)
  const fading = new Set()
  const fadeTime = 420
  const groves = forest.children.map((g) => ({ groups: [g], at: g.userData.middle }))
  // Seen from high up the whole village is drawn in a few large lots instead of house by house.
  // The woods go by region, so that those out of sight can be left out.
  const regions = Map.groupBy(forest.children, ({ userData: { middle: [x, z] } }) =>
    [Math.round(x / 48), Math.floor((z + 48) / 48)].join(),
  )
  const woods = [...regions.values()].map((sectors) => createCrowd(scene, () => sectors))
  const crowd = createCrowd(scene, () =>
    [...nodes.values()].flatMap((node) => [node.plot, node.hedge.groups[0], node.building]),
  )
  const crowns = forest.children.flatMap((g) =>
    g.children
      .filter((m) => m.geometry === foliage.grove)
      .map((mesh) => ({ mesh, at: g.userData.middle })),
  )
  // Trees far off need fewer corners.
  function thinOut(eye) {
    for (const { mesh, at } of crowns)
      mesh.geometry = (eye ? Math.hypot(at[0] - eye.x, at[1] - eye.z) > 34 : tier < 2)
        ? foliage.far
        : foliage.grove
  }
  function endFade(f) {
    fading.delete(f)
    for (const { groups, veil } of f.sheets) {
      groups.forEach(veil.lift)
      veils.push(veil)
    }
    f.done?.()
    dirty = true
    if (!f.far) renderer.shadowMap.needsUpdate = true
  }
  // One veil per sheet, which may be several groups: from and to say which part of the dots shows.
  // What is `far` away keeps its shadow as it was until the fade is over.
  function startFade(sheets, show, done, t = 0, far = false) {
    if (veils.length < sheets.length) return done?.()
    const f = {
      sheets: sheets.map((g) => ({ groups: [g].flat(), veil: veils.pop() })),
      show,
      done,
      t,
      far,
    }
    f.last = performance.now()
    f.sheets.forEach(({ groups, veil }, i) => {
      groups.forEach(veil.put)
      veil.set(...show(t, i))
    })
    fading.add(f)
    dirty = true
    if (!far) renderer.shadowMap.needsUpdate = true
    return f
  }
  function stepFades() {
    const now = performance.now()
    for (const f of [...fading]) {
      f.t = Math.min(1, f.t + (now - f.last) / fadeTime)
      f.last = now
      if (f.t >= 1) {
        endFade(f)
        continue
      }
      f.sheets.forEach(({ veil }, i) => veil.set(...f.show(f.t, i)))
      dirty = true
      if (tier && !f.far) renderer.shadowMap.needsUpdate = true
    }
  }
  function drop(node) {
    for (const f of [node.veiling, node.hedge?.veiling, node.turning, node.swapping])
      if (f && fading.has(f)) endFade(f)
  }
  const sheetsOf = (it) => it.groups ?? [it.plot, it.building]
  const setVisible = (it, on) => sheetsOf(it).forEach((g) => (g.visible = on))
  function reveal(node, on, soft) {
    if (node.on === on) return
    const first = node.on === undefined
    node.on = on
    let t = 0
    if (node.veiling) {
      t = 1 - node.veiling.t
      node.veiling.done = null
      endFade(node.veiling)
      node.veiling = null
    }
    if (!soft || first) {
      setVisible(node, on)
      dirty = renderer.shadowMap.needsUpdate = true
      return
    }
    setVisible(node, true)
    node.veiling = startFade(
      sheetsOf(node),
      (k) => [0, on ? k : 1 - k],
      () => {
        node.veiling = null
        setVisible(node, on)
      },
      t,
    )
  }
  // The side of the house nearest the eye. It takes a little extra turning to change, so a hand
  // resting on the border does not make the walls come and go.
  function facing(state) {
    const turn = state.yaw / (pi / 2)
    const middle = (state.facing ?? Math.floor(turn)) + 0.5
    if (Math.abs(turn - middle) > 0.58) state.facing = Math.floor(turn)
    return (state.facing ??= Math.floor(turn))
  }
  let latest = null,
    strode = null,
    // Whether houses are still waiting to be built, one with each frame.
    waiting = false
  function refresh(state) {
    let changed = false,
      // Whether the change shows in the shadows right away.
      casting = false,
      builds = 0
    waiting = false
    latest = state
    const { mine, walk, inside, houses, cut, pos, preview } = state
    // The village goes on outside the windows.
    streets.visible = forest.visible = true
    const focus = walk ? pos : plots[mine]
    // Out for a walk, what changes with the distance melts over. A leap elsewhere changes at once.
    const strolling =
      walk && !state.aerial && !!strode && Math.hypot(focus.x - strode.x, focus.z - strode.z) < 2
    // For a while that takes drawing both, which only a quick machine can spare.
    const soft = strolling && tier === 2
    strode = walk && !state.aerial ? { x: focus.x, z: focus.z } : null
    plots.forEach(({ x, z }, i) => {
      const dist = Math.hypot(focus.x - x, focus.z - z)
      const current = nodes.get(i)
      // What comes near turns up a little sooner than it leaves again, so that nothing flips back and
      // forth for someone standing on the border.
      const slack = current ? 2 : 0
      if (!state.aerial && (dist > (walk ? 31 + slack : 23) || (!walk && z - focus.z > 12))) {
        if (current) {
          changed = true
          drop(current)
          nodes.delete(i)
          const gone = [current.hedge.groups[0], current.plot, current.building]
          const clean = () => gone.forEach(dispose)
          if (soft) startFade([gone], (k) => [0, 1 - k], clean, 0, true)
          else clean()
          casting ||= !strolling
        }
        return
      }
      const simple = state.aerial
        ? state.zoom < 0.55 || dist > 23
        : dist > (current && walk ? (current.simple ? 11.5 : 13.5) : 12)
      const node = current || {}
      const melting = [],
        melts = soft && (!current || current.simple !== simple)
      const house = i === mine && preview ? preview : houses[i]
      const gift = !house && !!state.gifts?.[i]
      // Building takes a while, so someone walking gets one house with each frame, not a row at once.
      if (
        strolling &&
        !(current && current.simple === simple && current.house === house && current.gift === gift)
      ) {
        if (builds) {
          waiting = true
          return
        }
        builds++
        if (current && (current.house !== house || current.gift !== gift)) casting = true
        else if (!current || !simple) sooner = Math.min(sooner, current ? 3 : 7)
      }
      const front = house?.plans && frontDoor(house.plans[0])
      const frontX = front?.x ?? 0,
        frontZ = front?.z ?? (house?.depth ?? 4.5) / 2
      const ground = groundOf(house),
        outline = JSON.stringify(ground)
      if (
        !current ||
        node.simple !== simple ||
        frontX !== node.frontX ||
        frontZ !== node.frontZ ||
        outline !== node.outline
      ) {
        node.outline = outline
        node.frontX = frontX
        node.frontZ = frontZ
        if (current) {
          drop(node)
          if (soft && node.simple !== simple) melting.push(node.hedge.groups[0], node.plot)
          else {
            dispose(node.hedge.groups[0])
            dispose(node.plot)
          }
        }
        node.plot = terrain(i, simple, frontX, frontZ, ground)
        scene.add(node.plot)
        node.plot.position.set(x, 0, z)
        const { behind } = node.plot.userData
        behind.position.set(x, 0, z)
        scene.add(behind)
        node.hedge = { groups: [behind] }
        node.sign = null
        nodes.set(i, node)
      }
      const sign = simple ? '' : (state.sign?.(i) ?? '')
      if ((node.sign?.name ?? '') !== sign) {
        node.sign?.plate.removeFromParent()
        node.sign = sign && { name: sign, plate: signPlate(i + 1, sign, invalidate) }
        if (sign) {
          node.sign.plate.position.set(frontX - 1.24, 0.76, 4.88)
          node.plot.add(node.sign.plate)
        }
        changed = true
      }
      const hideRoof = !walk && i === mine && cut
      const level = hideRoof && house?.plans ? state.level : 0
      const clear = !!state.design && i === mine
      const quadrant = !walk && hideRoof ? facing(state) : 0
      // From near by the rooms show through the windows, and through the door when it opens. Someone
      // going in finds everything as it was.
      const peek = !simple && !state.aerial && !!house && !hideRoof && (walk || i === mine)
      if (
        node.house === house &&
        node.gift === gift &&
        node.hideRoof === hideRoof &&
        node.level === level &&
        node.simple === simple &&
        node.quadrant === quadrant &&
        node.clear === clear &&
        !!node.peek === peek &&
        node.walk === walk
      )
        return
      changed = true
      casting ||= !strolling
      if (node.house !== house || node.gift !== gift || !current) {
        chartRooms(i, gift ? null : house)
        const w = (house?.width ?? 6) / 2 + 0.2,
          d = (house?.depth ?? 4.5) / 2 + 0.2
        nature.build(
          i,
          (a, b) =>
            (Math.abs(a - frontX) < 0.95 && b > frontZ - 0.3 && b < 6.8) ||
            (house?.plans && !isLot(house)
              ? [-0.3, 0.3].some((u) => [-0.3, 0.3].some((v) => onFloor(house.plans[0], a + u, b + v)))
              : Math.abs(a) < w && Math.abs(b) < d),
        )
      }
      const turned =
        i === mine &&
        !walk &&
        node.walk === false &&
        house &&
        node.house &&
        (node.hideRoof !== hideRoof || node.level !== level || node.quadrant !== quadrant)
      const swung = node.walk === walk && node.house === house ? (node.leaves ?? []) : []
      drop(node)
      const old = node.building
      if (old && melts) melting.push(old)
      else if (old && !turned) dispose(old)
      const m = new Model()
      m.simple = simple
      m.rooms = peek || hideRoof
      node.simple = simple
      node.quadrant = quadrant
      node.clear = clear
      node.peek = peek
      node.walk = walk
      if (walk && !simple) m.leaves = []
      node.level = level
      if (gift) giftBox(m, i)
      else if (!house) emptyLot(m)
      else {
        if (isLot(house) && !clear) emptyLot(m)
        houseModel(m, house, hideRoof, quadrant, level, clear, peek)
      }
      node.building = m.group()
      node.solids = house && !isLot(house) ? [] : footprint(m.parts)
      node.leaves = (m.leaves ?? []).map((leaf) => {
        const group = m.group(leaf.parts)
        group.position.copy(leaf.hinge)
        node.building.add(group)
        // A door that stands open stays open when the house is drawn anew.
        const same = swung.find((o) => o.front === leaf.front && o.hinge.distanceTo(leaf.hinge) < 0.01)
        if (!same) return { ...leaf, group, angle: null }
        turnLeaf({ ...leaf, group }, same.angle ?? 0)
        return { ...leaf, group, angle: same.angle, target: same.target, swing: same.swing }
      })
      node.house = house
      node.gift = gift
      node.hideRoof = hideRoof
      node.building.position.set(x, 0, z)
      scene.add(node.building)
      node.building.visible = node.plot.visible = node.on ?? true
      if (melts && node.building.visible) {
        const fresh = [node.hedge.groups[0], node.plot, node.building]
        // The new shows through exactly the holes the old leaves.
        node.swapping = startFade(
          melting.length ? [fresh, melting] : [fresh],
          (k, old) => (old ? [k, 1] : [0, k]),
          () => {
            node.swapping = null
            melting.forEach(dispose)
          },
          0,
          true,
        )
      } else melting.forEach(dispose)
      if (turned)
        node.turning = startFade(
          [old, node.building],
          (k, sheet) => (sheet ? [0, k] : [k, 1]),
          () => {
            node.turning = null
            dispose(old)
          },
        )
    })
    if (grid.visible !== (!walk && !!state.grid)) dirty = true
    grid.visible = !walk && !!state.grid
    grid.position.set(
      plots[mine].x,
      0.149 + (cut && (preview ?? houses[mine])?.plans ? standOf(state.level) : 0),
      plots[mine].z,
    )
    if (changed) {
      crowd.stale()
      dirty = true
    }
    if (casting) invalidate()
  }
  // Most doors turn on their hinges, a paper one slides along the wall.
  function turnLeaf({ group, along, hinge }, by) {
    if (along) group.position.copy(hinge).addScaledVector(along, by)
    else group.rotation.y = by
  }
  // Doors and gates open for the walker and shut behind them.
  // Tells whether one has just begun to move, for the sound of it.
  function doors(walker, seconds, inside, opens) {
    let moved = false,
      close = false
    for (const [i, node] of nodes) {
      if (!node.leaves?.length || (inside !== null && inside !== i)) continue
      for (const leaf of node.leaves) {
        const X = plots[i].x + leaf.center.x,
          Z = plots[i].z + leaf.center.z,
          level = leaf.center.y < 0 ? cellar : Math.floor(leaf.center.y / storey + 0.01)
        const reach = leaf.front ? 2.3 : 1.5
        if (leaf.front && inside === null && !node.peek && !node.simple)
          close ||= opens(i) && Math.hypot(walker.x - X, walker.z - Z) < 3.6
        const open =
          (!leaf.front || opens(i)) &&
          walker.level === level &&
          Math.hypot(walker.x - X, walker.z - Z) < reach
        // Front doors open towards the street; others swing away from the walker.
        if (open && !leaf.front && !leaf.angle && !leaf.along) {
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
        turnLeaf(leaf, leaf.angle)
        if (leaf.angle === target) renderer.shadowMap.needsUpdate = true
        dirty = true
      }
    }
    if (close && latest) refresh({ ...latest, pos: walker })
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
  function unwrap(id, scraps = 30) {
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
    const bits = Array.from({ length: scraps }, (_, i) => {
      const g = build((m) => m.box(colors[i % colors.length], 0, 0, 0, 0.17, 0.03, 0.26))
      const a = i * 2.4
      const speed = 1.2 + (i % 7) * 0.45
      return { g, x: Math.cos(a) * speed, z: Math.sin(a) * speed, up: 5.5 + (i % 5) * 0.8 }
    })
    scene.add(root)
    openings.add({ root, lid, sides, bits, age: 0 })
  }
  let owed = 0,
    pulse = 0
  function animate(seconds, still) {
    owed += seconds
    // Thirty frames a second is plenty for leaves and water, and spares the battery.
    // The map is far too much to draw for a few leaves nobody sees move from up there. It stays as it
    // is, like a photograph, until the view or the village changes.
    const lively = tier && outside && !still && !high
    if (lively && owed > 0.03) {
      air.time.value += owed
      dirty = true
      owed = 0
    } else if (owed > 1 || !lively) owed = 0
    if (lively || (high && tier && drawn)) pace.frame(seconds)
    else pace.pause()
    drawn = false
    if (waiting) refresh(latest)
    settle(seconds)
    if (glow.visible) {
      pulse += seconds
      plate.material.opacity = 0.34 + 0.24 * Math.sin(pulse * 5)
      dirty = true
    }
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
  const names = ['x', 'y', 'z', 'polar', 'yaw', 'radius', 'height', 'offset', 'slide']
  // The room a house takes up, so the view can come as close as its size allows.
  // `level` is the storey looked into, or null for the whole house from outside.
  function closeUp(house, level) {
    if (!house) return null
    let [x0, x1, z0, z1] = [house.width ?? 6, house.depth ?? 4.5].flatMap((n) => [-n / 2, n / 2])
    let storeys = 1
    if (house.plans) {
      const wanted = level === null ? house.plans.slice(0, 3) : [planAt(house.plans, level)]
      const rects = wanted.flatMap((p) => rectangles(layout(p).cells))
      if (!rects.length) return null
      x0 = Math.min(...rects.map((r) => r.x - r.w / 2))
      x1 = Math.max(...rects.map((r) => r.x + r.w / 2))
      z0 = Math.min(...rects.map((r) => r.z - r.d / 2))
      z1 = Math.max(...rects.map((r) => r.z + r.d / 2))
      storeys = 1 + floorHit(house.plans, 99)
    }
    const h =
      level === null
        ? storeys * storey +
          (house.roofless ? 0.3 : house.roof === 1 ? 1.6 : house.roof === 8 ? 0.7 : 2.6)
        : 1.6
    return {
      x: (x0 + x1) / 2,
      z: (z0 + z1) / 2,
      w: x1 - x0,
      d: z1 - z0,
      h,
      y: h / 2 + (level && house.plans ? standOf(level) : 0),
    }
  }
  // Follow the hand exactly, but travel smoothly whenever the view jumps.
  function travel(goal, steady) {
    if (steady) {
      glide = null
      return (shown = goal)
    }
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
  // Where the ground opens for the stair to a cellar: in the house one is in, or else the closest.
  function pitOf({ walk, inside, pos, mine, cut, level, houses, preview, aerial, showcase }) {
    if (aerial || showcase || (!walk && (!cut || level === cellar))) return null
    let i = inside ?? mine
    if (walk && inside === null) {
      const far = plots.map((p) => Math.hypot(p.x - pos.x, p.z - pos.z))
      i = far.indexOf(Math.min(...far))
      if (!nodes.get(i)?.peek) return null
    }
    const house = i === mine && preview ? preview : houses[i]
    const stair = planAt(house?.plans, cellar).stair
    if (!stair) return null
    const { x, z } = plots[i],
      [x0, z0, x1, z1] = stairHole(stair)
    return [x + x0, z + z0, x + x1, z + z1]
  }
  // Seen from above, a cellar lies in the earth and not on the lawn.
  const below = ({ walk, aerial, showcase, cut, level }) =>
    !walk && !aerial && !showcase && cut && level === cellar
  function draw(state) {
    // A picture covers the village until someone goes in.
    if (state.title) {
      due = false
      return invalidate()
    }
    const { walk, inside, pos, mine, yaw, pitch, zoom, cut } = state
    const aspect = innerWidth / innerHeight
    const f = walk ? pos : plots[mine]
    const key = [
      state.showcase,
      state.aerial,
      yaw,
      pitch,
      state.tilt,
      zoom,
      cut,
      state.design,
      state.near,
      state.panel,
      walk,
      inside,
      mine,
      f.x,
      f.z,
    ].join()
    stepFades()
    if (key === lastKey && !dirty && !glide) return
    if (cut && !walk && nodes.get(mine)?.quadrant !== facing(state)) refresh(state)
    const orbit = state.showcase || (!walk && !cut)
    const around = state.showcase || !walk
    // How far a spot lies towards the eye from the house, and how far to the side.
    const lie = (x, z) => [
      (x - f.x) * Math.sin(yaw) + (z - f.z) * Math.cos(yaw),
      Math.abs((x - f.x) * Math.cos(yaw) - (z - f.z) * Math.sin(yaw)),
    ]
    if (under !== below(state)) {
      under = !under
      setMood(mood)
      renderer.shadowMap.needsUpdate = true
    }
    earth.show(under, f.x, f.z)
    streets.visible = forest.visible = !under
    if (under) {
      const plans = (state.preview ?? state.houses[mine])?.plans
      const cells = !state.design && plans ? layout(planAt(plans, cellar)).cells : null
      earth.dig(cells, facing(state))
    }
    for (const grove of groves) {
      const [ahead, aside] = lie(...grove.at)
      const slack = grove.on === false ? 1 : 0
      reveal(grove, !around || !(ahead > 10 - slack && aside < 26 + slack), around)
    }
    for (const [id, node] of nodes) {
      if (under) {
        node.on = node.hedge.on = undefined
        node.plot.visible = node.hedge.groups[0].visible = false
        node.building.visible = id === mine
        continue
      }
      if (inside !== null) {
        node.on = node.hedge.on = undefined
        node.plot.visible = node.hedge.groups[0].visible = node.building.visible = true
        continue
      }
      let clear = true
      if (orbit) {
        const [ahead, aside] = lie(plots[id].x, plots[id].z)
        // A house once hidden comes back a little later than it left.
        const slack = node.on === false ? 1 : 0
        clear = !(ahead > 8 - slack && aside < 15 + slack)
      }
      reveal(node, clear, around)
      const ours = Math.abs(plots[id].x - f.x) < 9 && Math.abs(plots[id].z - f.z) < 9
      const back = around && ours && -Math.cos(yaw) > (node.hedge.on === false ? 0.15 : 0.3)
      reveal(node.hedge, clear && !back, around)
    }
    lastKey = key
    dirty = false
    if (outside !== (inside === null)) {
      outside = !outside
    }
    air.lit.value = Number(walk || !cut || under)
    air.below.value = Number(under)
    if (walk && !state.aerial && !state.showcase) {
      scene.fog.density = 0.021
      const moved = eye ? Math.hypot(f.x - eye.x, f.z - eye.z) : Infinity
      // Walking through a door there is nothing to fade, only the eye comes to its new height.
      const near = moved < 1
      if (moved > 3 || (eye.inside !== inside && !near)) fade()
      // Up on the boards of a veranda the eye is higher.
      const deckHere =
        outside &&
        state.houses.some(
          (h, i) =>
            h?.wall === 8 &&
            decks(h).some(
              (d) =>
                f.x - plots[i].x > d.x0 &&
                f.x - plots[i].x < d.x1 &&
                f.z - plots[i].z > d.z0 &&
                f.z - plots[i].z < d.z1,
            ),
        )
      const tall = deckHere ? 1.65 + deck.top : outside ? 1.65 : 1.45
      eye = {
        x: f.x,
        z: f.z,
        inside,
        walked: near ? eye.walked + moved : 0,
        tall: near ? eye.tall + (tall - eye.tall) * Math.min(1, moved * 1.5) : tall,
      }
      shown = glide = null
      camera = perspective
      const floors = !outside && state.houses[inside].plans
      const elevation = floors
        ? elevationAt(floors, state.level, f.x - plots[inside].x, f.z - plots[inside].z)
        : 0
      const bob = tier ? 0.024 * Math.sin(eye.walked * 5.4) : 0
      camera.position.set(f.x, eye.tall + (outside ? bridgeHeight(f.x, f.z) : elevation) + bob, f.z)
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
      const tall = custom ? floorHit(custom, 99) : 0
      let height,
        offset = 0,
        slide = 0,
        near = null
      const polar = state.design ? 0.42 + state.tilt : cut ? 0.64 + state.tilt : pi / 2 - pitch
      if (walk)
        height = (state.showcase ? Math.max(15.85, 16 / aspect) : Math.max(33, 40 / aspect)) / zoom
      else {
        // The house fills what the bars at the top and the bottom leave free.
        const over =
          (
            document.querySelector('.coach, .levels') ?? document.querySelector('.modes')
          )?.getBoundingClientRect().bottom ?? 0
        const under = innerHeight - (innerHeight < 560 ? 54 : 84)
        // The shelves stand at the side, or at the bottom of an upright screen.
        const dock = document.querySelector('#dock')?.getBoundingClientRect()
        const aside = dock && dock.width < innerWidth * 0.6 && dock.right > innerWidth - 40
        const floor = !dock || aside ? under : Math.min(under, dock.top - (innerHeight < 560 ? 0 : 60))
        const left = document.querySelector('.tools.left')?.getBoundingClientRect().right ?? 0,
          turns = document.querySelector('.tools.right')?.getBoundingClientRect(),
          right = aside ? (turns?.left > innerWidth / 2 ? turns.left : dock.left) : innerWidth - left
        const band = Math.max(110, floor - over),
          span = Math.max(200, right - left)
        const [c, n] = [Math.abs(Math.cos(yaw)), Math.abs(Math.sin(yaw))]
        // All of the building ground shows while rooms are drawn, whichever way it is turned.
        let need = state.design ? 1.6 + (14 * n + 10 * c) * Math.cos(polar) : cut ? 8.6 : 8.4 + 3 * tall,
          wide = state.design ? 1 + 14 * c + 10 * n : 13
        near = state.near ? closeUp(state.houses[mine], cut ? state.level : null) : null
        if (near) {
          need = Math.max(
            5,
            1.06 * ((near.w * n + near.d * c) * Math.cos(polar) + near.h * Math.sin(polar)) + 0.7,
          )
          wide = Math.max(6, 1.06 * (near.w * c + near.d * n) + 1.2)
        }
        height = Math.max((need * innerHeight) / band, (wide * innerHeight) / span) / zoom
        offset = ((innerHeight / 2 - (over + floor) / 2) / innerHeight) * height
        slide = ((innerWidth / 2 - (left + right) / 2) / innerHeight) * height
      }
      const v = travel(
        {
          x: f.x + (near?.x ?? 0),
          y: near
            ? near.y
            : state.showcase
              ? 3.52
              : cut
                ? (state.design ? 0.2 : 0.9) + (custom ? standOf(state.level) : 0)
                : 2.2 + 1.4 * tall,
          z: near ? f.z + near.z : f.z + (state.design ? -0.9 : 0.42),
          polar,
          yaw,
          radius: state.aerial ? 135 : 39,
          height,
          offset,
          slide,
        },
        state.aerial && state.steady,
      )
      Object.assign(camera, {
        top: v.height / 2 - v.offset,
        bottom: -v.height / 2 - v.offset,
        left: (-v.height * aspect) / 2 + v.slide,
        right: (v.height * aspect) / 2 + v.slide,
      })
      camera.updateProjectionMatrix()
      const aim = new T.Vector3(v.x, v.y, v.z)
      camera.position.copy(aim).add(new T.Vector3().setFromSphericalCoords(v.radius, v.polar, v.yaw))
      camera.lookAt(aim)
    }
    nature.dig(pitOf(state))
    nature.show({
      under,
      outside: outside && !under,
      grass: state.aerial ? 0 : [0, 0.4, 1][tier],
      view: camera.position,
      focus: f,
      yaw,
      ortho: camera === ortho,
    })
    const wide = state.aerial && zoom < 0.7
    const target = wide ? new T.Vector3(0, 0, 53) : new T.Vector3(f.x, 0, f.z)
    castOver(
      wide
        ? casts.village
        : state.aerial
          ? casts.map
          : camera === perspective
            ? casts.street
            : casts.house,
      target,
    )
    thinOut(camera === perspective && f)
    high = !!state.aerial && zoom < 0.55
    camera.updateMatrixWorld()
    due = true
  }
  // However often the view changed since the last frame, it is drawn once.
  let due = false,
    high = false,
    // Whether the last frame was drawn at all, and how many were.
    drawn = false,
    frames = 0
  function present() {
    if (!due) return
    due = false
    const lots = high && !fading.size && !settling.size
    for (const wood of woods) wood.show(lots)
    crowd.show(lots)
    renderer.render(scene, camera)
    drawn = true
    frames++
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
  let hitAt = null
  // With `walls` only the house itself counts, also behind a tree or a pond.
  function pickObject(x, y, id, walls = false) {
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
    const { building } = nodes.get(id)
    // It may have been built since the last frame.
    building.updateWorldMatrix(true, true)
    const hits = ray.intersectObject(building)
    for (const hit of hits) {
      // Soft shadows on the ground are not things.
      if (hit.object.userData.soft) continue
      const index = hit.object.userData.picks[hit.instanceId]
      if (walls && typeof index === 'number') continue
      if (index === undefined) break
      const { x, z } = plots[id]
      hitAt = { x: hit.point.x - x, y: hit.point.y, z: hit.point.z - z }
      return index
    }
  }
  // The box around everything drawn for one part of the house.
  function extent(id, wanted) {
    const box = new T.Box3(),
      at = new T.Matrix4(),
      one = new T.Box3()
    for (const mesh of nodes.get(id)?.building.children ?? [])
      mesh.userData.picks?.forEach((pick, i) => {
        if (pick !== wanted) return
        mesh.getMatrixAt(i, at)
        mesh.geometry.boundingBox ?? mesh.geometry.computeBoundingBox()
        box.union(one.copy(mesh.geometry.boundingBox).applyMatrix4(at))
      })
    if (box.isEmpty()) return null
    const c = box.getCenter(new T.Vector3()),
      d = box.getSize(new T.Vector3())
    return { x: c.x, y: c.y, z: c.z, w: d.x + 0.08, h: d.y + 0.08, d: d.z + 0.08 }
  }
  // A page that was put away, or a graphics card that had to start over, may have lost the picture.
  document.addEventListener('visibilitychange', () => (dirty = true))
  canvas.addEventListener('webglcontextrestored', invalidate)
  function stats() {
    const gl = renderer.getContext(),
      named = gl.getExtension('WEBGL_debug_renderer_info'),
      { calls, triangles } = renderer.info.render
    return {
      frames,
      step: pace.step,
      steps: steps.length,
      width: canvas.width,
      height: canvas.height,
      dots: renderer.getPixelRatio(),
      calls,
      corners: triangles,
      gpu: gl.getParameter(named?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
    }
  }
  return {
    stats,
    refresh,
    draw,
    present,
    resize,
    point,
    pickObject,
    extent,
    get hitAt() {
      return hitAt
    },
    project,
    origin,
    overlay,
    spotlight,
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
