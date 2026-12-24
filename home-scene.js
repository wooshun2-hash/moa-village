// The picture behind the first screen, built from the same houses and trees as the village.
import * as T from 'three'
import { Model, pi, tree, flowers, bush, random, wood } from './shapes.js'
import { houseModel } from './house.js'
import { starter } from './catalog.js'
import { neighbor } from './demo.js'
import { air, patch } from './look.js'

const smooth = T.MathUtils.smoothstep
const homes = [
  // [house, x, z, turn, scale]
  [starter(0), -9.4, 1.2, 0.78, 1],
  [neighbor(1), 9.6, -8, -0.55, 1],
  [neighbor(4), -9.5, -15, 0.5, 1],
  [neighbor(5), 8.6, -25, -0.4, 1],
  [neighbor(7), -13.5, -32, 0.5, 1],
  [neighbor(0), 20, -34, -0.6, 1],
  [neighbor(3), -4.5, -47, 0.25, 1],
  [neighbor(9), 11, -52, -0.35, 1],
  [neighbor(6), -22, -52, 0.6, 1],
  [neighbor(12), 25, -60, -0.5, 1],
  [neighbor(13), -13, -68, 0.3, 1],
  [neighbor(11), 3.5, -72, 0, 1],
]
const lane = (z) =>
  0.6 + 3 * Math.sin((z - 9) * 0.085) * smooth(-z, -16, 6) - 0.04 * z * smooth(z, 0, 14)
function slope(x, z) {
  const away = T.MathUtils.clamp((12 - z) / 95, 0, 1.4)
  const side = Math.max(0, Math.abs(x - lane(z) * 0.5) - 5)
  return (
    Math.min(15, 0.055 * side ** 1.35 * (0.35 + 2 * away)) +
    away * 3.4 +
    0.22 * Math.sin(x * 0.21 + z * 0.13) * Math.sin(z * 0.17 - x * 0.08)
  )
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
const offLane = (x, z) => Math.abs(x - lane(z))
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
  const lanes = []
  for (let z = 22; z > -78; z -= 0.4) {
    const row = [],
      wide = 1.5 + 0.12 * Math.sin(z * 1.7)
    for (let k = -6; k <= 6; k++) {
      const x = lane(z) + (k / 6) * wide
      row.push([x, height(x, z) + 0.05 - 0.05 * Math.abs(k / 6) ** 6, z])
    }
    lanes.push(row)
  }
  const earth = new T.Color('#f3d79c')
  scene.add(sheet(lanes, 13, () => earth, meadow))

  const m = new Model(12)
  // Paving on the lane.
  for (let z = 20; z > -50; z -= 0.62) {
    for (let k = -1; k <= 1; k++) {
      const x = lane(z) + k * 0.92 + (rand() - 0.5) * 0.3,
        zz = z + (rand() - 0.5) * 0.3
      m.shape(
        'ball',
        ['#fbecc7', '#ecc98a', '#f7e0ae', '#e6c592'][Math.floor(rand() * 4)],
        x,
        height(x, zz) + 0.05,
        zz,
        0.66 + rand() * 0.24,
        0.12,
        0.44 + rand() * 0.14,
        0,
        0,
        rand() * 3,
      )
    }
  }
  homes.forEach(([house, x, z, turn, scale], i) => {
    const h = { ...house, parts: house.parts.filter((p) => i || p.x < 4) }
    m.at(x, floors[i], z, turn, () => houseModel(m, h, false, false), scale)
  })
  // Woods over the hills, thinner by the lane.
  for (let i = 0; i < 1500; i++) {
    const z = -6 - rand() * 108,
      x = (rand() * 2 - 1) * (16 + (12 - z) * 0.75)
    const side = offLane(x, z)
    if (side < 7.5 || nearHome(x, z, 7.4)) continue
    if (z > -16 && x < 0) continue
    if (rand() > smooth(side, 4, 22) * 0.62 + 0.05) continue
    const kind = [1, 1, 2, 5, 1, 2, 3, 0, 1, 2, 7, 1][Math.floor(rand() * 12)]
    m.simple = z < -30
    m.at(x, height(x, z) - 0.1, z, rand() * 6, () => tree(m, kind), 0.8 + rand() * 0.75)
  }
  m.simple = false
  for (let i = 0; i < 150; i++) {
    const z = 12 - rand() * 70,
      x = lane(z) + (rand() < 0.5 ? -1 : 1) * (2.6 + rand() * 11)
    if (nearHome(x, z, 5.8) || z > 6) continue
    m.at(x, height(x, z), z, rand() * 3, () => bush(m, 0, 0, 0.8 + rand() * 0.8))
  }
  const blooms = []
  for (let i = 0; i < 620; i++) {
    const z = 18 - rand() ** 0.8 * 34,
      x = lane(z) + (rand() < 0.5 ? -1 : 1) * (1.9 + rand() ** 1.5 * 12),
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
  // The old cherry tree that frames the right side, and green boughs on the left.
  const pinks = ['#ff9ebb', '#ffb0c8', '#ffc2d4', '#ff94b4', '#ffb8cd']
  function bough(x, y, z, r, count, colours, size) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        v = 1 - (2 * (i + 0.5)) / count,
        s = Math.sqrt(1 - v * v),
        k = 0.72 + rand() * 0.34,
        d = size * (0.7 + rand() * 0.7)
      m.shape(
        'crown',
        colours[Math.floor(rand() * colours.length)],
        x + Math.cos(a) * s * r[0] * k,
        y + v * r[1] * k,
        z + Math.sin(a) * s * r[2] * k,
        d,
        d * 0.9,
        d,
        0,
        0,
        rand() * 6,
      )
    }
  }
  const limb = (a, b, w) => {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b),
      d = to.clone().sub(from),
      mid = from.clone().add(to).multiplyScalar(0.5)
    const e = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()),
      'YXZ',
    )
    m.shape('cylinder', wood, mid.x, mid.y, mid.z, w, d.length() * 1.06, w, e.z, e.x, e.y)
  }
  const foot = height(9.4, 8.5)
  limb([9.7, foot - 0.4, 8.5], [9.1, foot + 2.4, 8.4], 1.15)
  limb([9.1, foot + 2.2, 8.4], [9.5, foot + 5.2, 8.2], 0.9)
  limb([9.1, foot + 2.5, 8.4], [6.6, foot + 5.2, 8], 0.5)
  limb([9.4, foot + 4.2, 8.2], [12, foot + 6.5, 8], 0.6)
  bough(10, foot + 6.9, 8, [3.9, 2.3, 2.4], 110, pinks, 1.0)
  bough(6.6, foot + 5.9, 7.9, [2, 0.9, 1.4], 40, pinks, 0.75)
  bough(5.2, foot + 7.6, 7.7, [1.5, 0.5, 1], 18, pinks, 0.6)
  const greens = ['#6fb73d', '#8fce48', '#5aa53f', '#a5d957']
  bough(-9.8, height(-10, 9) + 8.3, 8.6, [2.9, 1, 1.6], 60, greens, 0.8)
  bough(-7.2, height(-10, 9) + 9.1, 8.6, [1.6, 0.4, 1], 18, greens, 0.55)
  for (let i = 0; i < 90; i++) {
    const x = 12 - rand() * 16,
      z = 9 - rand() * 8,
      y = rand() * 7.5
    m.shape(
      'ball',
      pinks[i % 3],
      x,
      height(x, z) + 0.03 + (i % 3 ? 0 : y),
      z,
      0.13,
      0.03,
      0.09,
      rand() * 3,
      rand() * 3,
      0,
    )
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
    const z = 17 - rand() ** 1.7 * 42,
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
    [-290, 26, 84, 5, '#86bfe0', '#c3e4ef'],
    [-240, 16, 50, 11, '#8fcdc9', '#c5e8dc'],
    [-180, 8, 28, 23, '#8fcf96', '#b9e3a4'],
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
    [-92, 62, 0.95, 3],
    [70, 74, 0.8, 9],
    [-150, 96, 0.8, 5],
    [22, 128, 0.55, 14],
    [128, 60, 1.1, 21],
    [-62, 116, 0.5, 33],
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
  const camera = new T.PerspectiveCamera(options.fov ?? 38, aspect, 0.1, 500)
  camera.position.set(...(options.eye ?? [0, height(0, 21) + 3.3, 23]))
  camera.lookAt(...(options.look ?? [0, 5.1, -4]))
  renderer.render(scene, camera)
  return canvas.toDataURL('image/png')
}
