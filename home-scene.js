// The picture behind the first screen, built from the same houses and trees as the village.
import * as T from 'three'
import { Model, pi, tree, flowers, bush, random } from './shapes.js'
import { houseModel } from './house.js'
import { roof } from './roof.js'
import { giftBox } from './world.js'
import { extra } from './collection.js'
import { extraModel } from './extras.js'
import { items } from './catalog.js'
import { starter } from './catalog.js'
import { neighbor } from './demo.js'
import { air, patch } from './look.js'

const smooth = T.MathUtils.smoothstep
const ring = 13.5
const around = (deg, r) => [Math.sin((deg * pi) / 180) * r, -Math.cos((deg * pi) / 180) * r]
// [house or gift number, degrees from the back, distance, scale]
const homes = [
  [neighbor(7), -30, 18.5, 1],
  [neighbor(1), 30, 18.5, 1],
  [1, -64, 18.2, 1.1],
  [0, 62, 18.6, 1.1],
  [neighbor(5), -96, 17.6, 1],
  [neighbor(4), 94, 17.8, 1],
  [neighbor(3), -16, 33, 1],
  [neighbor(0), 15, 33, 1],
  [3, -40, 33, 1],
  [neighbor(5), 40, 33, 1],
  [neighbor(9), -62, 32, 1],
  [1, 62, 32, 1],
].map(([house, deg, far, scale]) => {
  const [x, z] = around(deg, far)
  return [house, x, z, Math.atan2(-x, 6 - z), scale]
})
function slope(x, z) {
  const far = Math.max(0, Math.hypot(x, z) - 24)
  return z > 6 ? 0 : Math.min(5, 0.03 * far ** 1.2)
}
const floors = homes.map(([, x, z]) => slope(x, z))
function height(x, z) {
  let y = slope(x, z)
  homes.forEach(([, a, b], i) => {
    const k = 1 - smooth(Math.hypot(x - a, z - b), 5.6, 9.5)
    y += (floors[i] - y) * k
  })
  return y
}
const offLane = (x, z) => {
  const r = Math.hypot(x, z)
  return 1.5 + Math.min(r - 6.6, Math.abs(r - ring) - 1.25, z > 0 ? Math.abs(x) - 1.5 : 99)
}
const nearHome = (x, z, r) => homes.some(([, a, b]) => Math.hypot(x - a, z - b) < r)

function sheet(points, across, color, material) {
  const g = new T.BufferGeometry(),
    at = [],
    tint = [],
    index = []
  points.forEach((row, i) =>
    row.forEach(([x, y, z], j) => {
      at.push(x, y, z)
      const c = color(x, y, z)
      tint.push(c.r, c.g, c.b)
      if (i && j) {
        const a = i * across + j
        index.push(a - across - 1, a - across, a - 1, a - across, a, a - 1)
      }
    }),
  )
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const m = new T.Mesh(g, material)
  m.receiveShadow = true
  return m
}
function sampleExtra(m, name, x, z, turn) {
  const p = extra(name, x, z)
  m.at(x, 0.05, z, turn, () =>
    extraModel(
      m,
      items.find((i) => i.id === p.id),
    ),
  )
}
export function render(width, heightPx, options = {}) {
  const canvas = document.createElement('canvas')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, heightPx, false)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.06
  const scene = new T.Scene(),
    rand = random(41)
  air.outdoors.value = 1
  air.sunDir.value.set(-0.55, 0.72, 0.5).normalize()
  scene.fog = new T.FogExp2('#bfe4f2', 0.0066)
  scene.add(new T.HemisphereLight('#eaf5ff', '#dfe0a8', 1.95))
  const sun = new T.DirectionalLight('#fff0cc', 3)
  sun.position
    .copy(air.sunDir.value)
    .multiplyScalar(90)
    .add(new T.Vector3(0, 0, -22))
  sun.target.position.set(0, 0, -22)
  sun.castShadow = true
  sun.shadow.mapSize.set(8192, 8192)
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 1, far: 190 })
  sun.shadow.normalBias = 0.04
  sun.shadow.bias = -0.0003
  sun.shadow.radius = 2
  scene.add(sun, sun.target)

  // Sky: deep above, pale at the hills.
  const sky = document.createElement('canvas')
  sky.width = 4
  sky.height = 512
  const pen = sky.getContext('2d'),
    fade = pen.createLinearGradient(0, 0, 0, 512)
  fade.addColorStop(0, '#2f9fe8')
  fade.addColorStop(0.34, '#5fbdf0')
  fade.addColorStop(0.62, '#c4eaf5')
  fade.addColorStop(1, '#e9f7ee')
  pen.fillStyle = fade
  pen.fillRect(0, 0, 4, 512)
  scene.background = new T.CanvasTexture(sky)
  scene.background.colorSpace = T.SRGBColorSpace

  // Ground.
  const meadow = patch(new T.MeshLambertMaterial({ vertexColors: true }), {
    colour: `diffuseColor.rgb*=.9+.2*fbm(vWorld.xz*.35)+.06*noise(vWorld.xz*3.);`,
  })
  const low = new T.Color('#74bf45'),
    high = new T.Color('#a5d957')
  const rows = []
  for (let z = 22; z > -120; z -= z > -30 ? 0.5 : 1) {
    const row = []
    for (let x = -80; x <= 80; x += 0.5) row.push([x, height(x, z), z])
    rows.push(row)
  }
  scene.add(
    sheet(
      rows,
      rows[0].length,
      (x, y, z) => low.clone().lerp(high, 0.5 + 0.5 * Math.sin(x * 0.09 + z * 0.06)),
      meadow,
    ),
  )
  const earth = new T.MeshLambertMaterial({ color: '#f3d79c' })
  const flat = (g, x = 0, z = 0) => {
    const e = new T.Mesh(
      g.rotateX(-pi / 2),
      patch(earth.clone(), {
        colour: `diffuseColor.rgb*=.92+.14*fbm(vWorld.xz*.8)+.05*noise(vWorld.xz*6.);`,
      }),
    )
    e.position.set(x, 0.05, z)
    e.receiveShadow = true
    scene.add(e)
  }
  flat(new T.CircleGeometry(6.6, 90))
  flat(new T.RingGeometry(ring - 1.25, ring + 1.25, 140))
  flat(new T.PlaneGeometry(3, 26), 0, 18)
  const m = new Model(12)
  for (let i = 0; i < 900; i++) {
    const x = (rand() * 2 - 1) * 16,
      z = 20 - rand() * 36
    if (offLane(x, z) > 1.3 || Math.hypot(x, z) < 5) continue
    m.shape(
      'ball',
      ['#fbecc7', '#ecc98a', '#f7e0ae', '#e6c592'][i % 4],
      x,
      0.06,
      z,
      0.4 + rand() * 0.4,
      0.09,
      0.32 + rand() * 0.2,
      0,
      0,
      rand() * 3,
    )
  }
  homes.forEach(([house, x, z, turn, scale], i) => {
    m.at(
      x,
      floors[i],
      z,
      turn,
      () => (typeof house === 'number' ? giftBox(m, house) : houseModel(m, house, false, false)),
      scale,
    )
  })
  // The house being built: walls up, roof on its way down.
  const site = { ...starter(0), width: 6.6, depth: 5, parts: [] }
  const at = m.at
  m.at = function (x, y, ...rest) {
    if (y !== 2.76) at.call(this, x, y, ...rest)
  }
  houseModel(m, site, false, false)
  m.at = at
  const lift = 2.0
  m.at(0, 0.12 + 2.76 + lift, 0, 0.0, () => {
    const base = m.frame
    m.frame = base
      .clone()
      .multiply(new T.Matrix4().makeRotationZ(-0.07))
      .scale(new T.Vector3(1.1, 1, 5 / 4.5))
    roof(m, 0, null)
    m.frame = base
  })
  const pine = '#e2a860',
    oak = '#b97a3f'
  const beam = (a, b, w, colour = pine) => {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b),
      d = to.clone().sub(from),
      mid = from.clone().add(to).multiplyScalar(0.5)
    const e = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()),
      'YXZ',
    )
    m.shape('box', colour, mid.x, mid.y, mid.z, w, d.length(), w, e.z, e.x, e.y)
  }
  // Rafters waiting for the roof.
  for (let k = -3; k <= 3; k++) {
    for (const s of [-1, 1]) beam([k * 1.02, 2.95, s * 2.45], [k * 1.02, 4.25, 0], 0.13)
  }
  beam([-3.3, 4.25, 0], [3.3, 4.25, 0], 0.16, oak)
  // A timber crane holds the roof.
  const top = 8.9
  for (const [a, b] of [
    [-0.4, -0.4],
    [0.4, -0.4],
    [-0.4, 0.4],
    [0.4, 0.4],
  ])
    beam([5.6 + a, 0, -1 + b], [5.6 + a, top, -1 + b], 0.17, oak)
  for (let k = 0; k < 9; k++) {
    const y = k * 1.02 + 0.1
    beam([5.2, y, -0.6], [6, y + 1, -0.6], 0.1)
    beam([5.2, y, -1.4], [5.2, y + 1, -0.6], 0.1)
    beam([5.2, y + 1, -0.6], [6, y + 1, -0.6], 0.1)
  }
  beam([7.8, top, -1], [-1.2, top, 0], 0.26, oak)
  beam([5.6, top + 1.1, -1], [-0.8, top + 0.05, 0], 0.09)
  beam([5.6, top + 1.1, -1], [7.6, top + 0.05, -1], 0.09)
  beam([5.6, top, -1], [5.6, top + 1.2, -1], 0.2, oak)
  m.box('#d9623d', 7.2, top - 0.55, -1, 0.8, 0.8, 0.8)
  beam([0, top, 0], [0, top - 0.8, 0], 0.07, '#6d4a30')
  for (const [x, z] of [
    [-2.4, 1.3],
    [2.4, 1.3],
    [-2.4, -1.3],
    [2.4, -1.3],
  ])
    beam([0, top - 0.8, 0], [x, 2.9 + lift + 1.2 - x * 0.07, z], 0.05, '#6d4a30')
  // Ladder, planks, bricks, paint.
  for (const s of [-0.3, 0.3]) beam([-2.6 + s, 0, 4.1], [-2.6 + s, 4.1, 2.35], 0.1)
  for (let k = 1; k < 9; k++)
    beam([-2.9, k * 0.46, 4.1 - k * 0.196], [-2.3, k * 0.46, 4.1 - k * 0.196], 0.07)
  for (let y = 0; y < 4; y++)
    for (let k = 0; k < 4 - (y > 2); k++)
      m.box(
        [pine, '#eebb78', '#d79a52'][(y + k) % 3],
        4.4,
        0.1 + y * 0.17,
        3.4 + k * 0.36,
        2.9,
        0.14,
        0.32,
      )
  for (let y = 0; y < 4; y++)
    for (let k = 0; k < 5 - y; k++)
      for (let q = 0; q < 2; q++)
        m.box(
          ['#d9623d', '#e87a50', '#c9532f'][(y + k + q) % 3],
          -5.2 + k * 0.52 + y * 0.26,
          0.17 + y * 0.26,
          3.2 + q * 0.3,
          0.48,
          0.23,
          0.27,
        )
  ;['#ff6f91', '#ffd034', '#3fb7e8'].forEach((colour, k) => {
    m.cyl('#f4f4f0', -3.9 + k * 0.62, 0.27, 4.9 + (k % 2) * 0.35, 0.46, 0.46, 0.46)
    m.cyl(colour, -3.9 + k * 0.62, 0.51, 4.9 + (k % 2) * 0.35, 0.4, 0.03, 0.4)
  })
  sampleExtra(m, '수레', 2.9, 5.2, -0.6)
  // Woods over the hills, thinner by the lane.
  for (let i = 0; i < 1500; i++) {
    const z = -6 - rand() * 108,
      x = (rand() * 2 - 1) * (16 + (12 - z) * 0.75)
    if (Math.hypot(x, z) < 24 || nearHome(x, z, 6.8)) continue
    if (rand() > smooth(offLane(x, z), 4, 22) * 0.62 + 0.05) continue
    const kind = [1, 1, 2, 5, 1, 2, 3, 0, 1, 2, 7, 1][Math.floor(rand() * 12)]
    m.simple = z < -30
    m.at(x, height(x, z) - 0.1, z, rand() * 6, () => tree(m, kind), 0.8 + rand() * 0.75)
  }
  m.simple = false
  for (let i = 0; i < 90; i++) {
    const z = 12 - rand() * 70,
      x = (rand() < 0.5 ? -1 : 1) * (2.6 + rand() * 11)
    if (nearHome(x, z, 5.4) || z > 6 || offLane(x, z) < 2.6) continue
    m.at(x, height(x, z), z, rand() * 3, () => bush(m, 0, 0, 0.8 + rand() * 0.8))
  }
  const blooms = []
  for (let i = 0; i < 620; i++) {
    const z = 18 - rand() ** 0.8 * 34,
      x = (rand() < 0.5 ? -1 : 1) * (1.9 + rand() ** 1.2 * 14),
      // Drifts of one colour at a time: white, pink, then a little yellow.
      drift = Math.sin(x * 0.55 + z * 0.8) + Math.sin(z * 0.45 - x * 0.3),
      kind = drift > 0.55 ? 0 : drift < -1.1 ? 1 : 2
    if (nearHome(x, z, 4.4)) continue
    for (let k = 0; k < 2 + rand() * 4; k++) {
      const a = x + (rand() - 0.5) * 1.3,
        b = z + (rand() - 0.5) * 0.9
      if (offLane(a, b) > 1.65) blooms.push([a, b, kind])
    }
  }
  const crowns = m.parts.crown
  scene.add(m.group())

  // Leaves and blossom over every crown near enough to see them.
  const petals = (count, long, wide, lift, out = 0) => {
    const at = [],
      up = []
    for (let k = 0; k < count; k++) {
      const a = (k / count) * pi * 2,
        dot = (d, s, y) => [Math.cos(a) * d - Math.sin(a) * s, y, Math.sin(a) * d + Math.cos(a) * s]
      const base = dot(0, 0, 0),
        left = dot(long * 0.62, -wide, lift * 0.6),
        right = dot(long * 0.62, wide, lift * 0.6),
        tipL = dot(long, -wide * 0.45, lift),
        tipR = dot(long, wide * 0.45, lift)
      at.push(...base, ...right, ...left, ...left, ...right, ...tipR, ...left, ...tipR, ...tipL)
      for (let q = 0; q < 9; q++) up.push(Math.cos(a) * out, 1 - out * 0.6, Math.sin(a) * out)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(up, 3))
    return g
  }
  // Petals are lit alike from both sides.
  const soft = () => {
    const material = new T.MeshLambertMaterial({ side: T.DoubleSide })
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal = normalize(vNormal);',
      )
    }
    return material
  }
  const y1 = new T.Vector3(0, 1, 0),
    v = new T.Vector3(),
    n3 = new T.Vector3(),
    s3 = new T.Vector3(),
    q4 = new T.Quaternion(),
    q5 = new T.Quaternion(),
    p3 = new T.Vector3(),
    full = new T.Matrix4()
  const kinds = { leaf: [], blossom: [] }
  for (const [matrix, colour] of crowns) {
    matrix.decompose(p3, q4, s3)
    const far = 22 - p3.z
    if (far > 62) continue
    const pink = colour.r > colour.g * 1.25,
      size = Math.max(0.1, far * 0.0055),
      count = Math.min(6000, ((pink ? 16 : 5) * s3.x * s3.x) / (size * size))
    for (let i = 0; i < count; i++) {
      v.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize()
      if (v.z < -0.45 || v.y < -0.85) continue
      n3.set(
        v.x + (rand() - 0.5) * 1.1,
        v.y + (rand() - 0.5) * 1.1,
        v.z + (rand() - 0.5) * 1.1,
      ).normalize()
      q5.setFromUnitVectors(y1, n3)
      const at = v
        .clone()
        .multiplyScalar(0.5 + rand() * 0.075)
        .multiply(s3)
        .applyQuaternion(q4)
        .add(p3)
      const tone = colour.clone().multiplyScalar(0.8 + 0.3 * (v.y * 0.5 + 0.5) + rand() * 0.2)
      if (pink) tone.lerp(new T.Color('#fff0f3'), rand() * 0.55 * (v.y * 0.5 + 0.5))
      kinds[pink ? 'blossom' : 'leaf'].push([
        full.compose(at, q5, new T.Vector3().setScalar(size * (0.8 + rand() * 0.6))).clone(),
        tone,
      ])
    }
  }
  const plant = (geometry, list) => {
    const mesh = new T.InstancedMesh(geometry, soft(), list.length)
    list.forEach(([matrix, colour], i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, colour)
    })
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  plant(petals(2, 1.25, 0.55, 0.2), kinds.leaf)
  plant(petals(5, 1, 0.48, 0.28), kinds.blossom)
  // Flowers on stems: daisies, tulips and the like, turned a little towards us.
  const heads = [[], [], []],
    stems = [],
    hearts = []
  for (const [x, z, kind] of blooms) {
    const tall = 0.3 + rand() * 0.28,
      y = height(x, z),
      size = 0.11 + rand() * 0.05
    q5.setFromEuler(new T.Euler(0.5 + rand() * 0.5, rand() * 0.8 - 0.4, (rand() - 0.5) * 0.7))
    const col = new T.Color(['#ff86a8', '#ffd445', '#ffffff'][kind])
    const cup = kind === 0
    heads[cup ? 1 : 0].push([
      full
        .compose(
          new T.Vector3(x, y + tall, z),
          cup ? new T.Quaternion() : q5,
          new T.Vector3().setScalar(size),
        )
        .clone(),
      col.multiplyScalar(0.92 + rand() * 0.16),
    ])
    stems.push([
      full
        .compose(new T.Vector3(x, y + tall / 2, z), new T.Quaternion(), new T.Vector3(1, tall, 1))
        .clone(),
      new T.Color('#5f9a35'),
    ])
    if (!cup)
      hearts.push([
        full
          .compose(
            new T.Vector3(x, y + tall, z).add(new T.Vector3(0, 0.022, 0.012)),
            q5,
            new T.Vector3().setScalar(size * 0.34),
          )
          .clone(),
        new T.Color(kind === 1 ? '#e08a1c' : '#ffc02e'),
      ])
  }
  plant(petals(9, 1, 0.3, 0.12), heads[0])
  const cup = petals(6, 0.62, 0.42, 1.5, 0.9)
  plant(cup, heads[1])
  plant(new T.CylinderGeometry(0.014, 0.018, 1, 5), stems)
  plant(new T.SphereGeometry(1, 10, 8), hearts)

  // Grass, thick up close.
  const blade = new T.BufferGeometry()
  blade.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.035, 0, 0, 0.035, 0, 0, 0.02, 0.2, 0.03, -0.035, 0, 0, 0.02, 0.2, 0.03, 0.05, 0.36, 0.1],
      3,
    ),
  )
  blade.setAttribute('normal', new T.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3))
  const many = 150000,
    grass = new T.InstancedMesh(blade, new T.MeshLambertMaterial({ side: T.DoubleSide }), many),
    o = new T.Object3D(),
    c = new T.Color()
  let n = 0
  for (let i = 0; i < many * 2 && n < many; i++) {
    const z = 21 - rand() ** 1.5 * 46,
      x = (rand() * 2 - 1) * (9 + (19 - z) * 0.75)
    if (offLane(x, z) < 1.45 + rand() * 0.2) continue
    if (homes.some(([, a, b]) => Math.hypot(x - a, z - b) < 3.6)) continue
    o.position.set(x, height(x, z) - 0.02, z)
    o.rotation.set(0, rand() * 7, 0)
    o.scale.setScalar(0.65 + rand() * 0.75)
    o.updateMatrix()
    grass.setMatrixAt(n, o.matrix)
    grass.setColorAt(n++, c.copy(low).lerp(high, 0.25 + rand() * 0.95))
  }
  grass.count = n
  grass.receiveShadow = true
  scene.add(grass)

  // Far hills and clouds.
  const ball = new T.SphereGeometry(1, 48, 32)
  for (const [z, base, tall, seed, top, foot] of [
    [-290, 12, 52, 5, '#86bfe0', '#c3e4ef'],
    [-240, 8, 34, 11, '#8fcdc9', '#c5e8dc'],
    [-180, 4, 20, 23, '#8fcf96', '#b9e3a4'],
  ]) {
    const line = (x) =>
      base +
      tall *
        (0.5 +
          0.28 * Math.sin(x * 0.021 + seed) +
          0.17 * Math.sin(x * 0.047 + seed * 2.3) +
          0.05 * Math.sin(x * 0.13 + seed))
    const a = new T.Color(top),
      b = new T.Color(foot),
      ridge = []
    for (const y of [1, 0])
      ridge.push(
        Array.from({ length: 241 }, (_, k) => [(k - 120) * 2.6, y ? line((k - 120) * 2.6) : -10, z]),
      )
    scene.add(
      sheet(
        ridge,
        241,
        (x, y) => (y > -10 ? a : b),
        new T.MeshBasicMaterial({
          vertexColors: true,
          fog: false,
          side: T.DoubleSide,
          toneMapped: false,
        }),
      ),
    )
  }
  const puff = new T.MeshLambertMaterial({
    color: '#ffffff',
    emissive: '#a9cfe8',
    emissiveIntensity: 0.55,
    fog: false,
  })
  for (const [x, y, size, seed] of [
    [-118, 62, 1, 3],
    [104, 74, 0.95, 9],
    [-168, 98, 0.8, 5],
    [172, 52, 0.8, 21],
  ]) {
    const r = random(seed)
    for (let i = 0; i < 15; i++) {
      const t = i / 14 - 0.5,
        s = (3.5 + 7.5 * (1 - (2 * t) ** 2) * (0.6 + r() * 0.5)) * size,
        b = new T.Mesh(ball, puff)
      b.position.set(x + t * 46 * size, y + s * 0.45 + r() * 2.4 * size, -300 + r() * 8)
      b.scale.set(s * 1.15, s * 0.86, s)
      scene.add(b)
    }
  }
  const aspect = width / heightPx
  const camera = new T.PerspectiveCamera(options.fov ?? 41.5, aspect, 0.1, 500)
  camera.position.set(...(options.eye ?? [0, 6.4, 28]))
  camera.lookAt(...(options.look ?? [0, 4.8, 0]))
  renderer.render(scene, camera)
  return canvas.toDataURL('image/png')
}
