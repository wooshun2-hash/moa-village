import * as T from 'three'
import { Model, pi, tree, flowers, bush, wood, white, dispose } from './shapes.js'
import { plots } from './catalog.js'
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
function terrain(index, simple) {
  const { x, z } = plots[index]
  const m = new Model(index + 74),
    rand = m.rand
  m.simple = true
  const road = '#ffdc9b'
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
      if (index === 2 && Math.abs(a) > 6.7) continue
      m.at(a, 0, b, 0, () => tree(m, [1, 5, 1, 2, 3, 1][j % 6]), 0.72 + rand() * 0.72)
    }
  }
  for (let j = 0; j < 7; j++) {
    const a = rand() * 12 - 6,
      b = 9.5 + rand() * 1.2
    bush(m, a, b, 0.69 + rand())
  }
  for (let i = 0; i < (simple ? 30 : 125); i++) {
    const a = rand() * 17 - 8.5,
      b = rand() * 16 - 9
    if ((Math.abs(a) < 3.3 && Math.abs(b) < 2.5) || Math.abs(a) < 0.98 || b > 5.4) continue
    m.ball(i % 3 ? '#a0ce51' : '#abd45c', a, -0.036, b, 0.35 + rand() * 1.5, 0.09, 0.38 + rand() * 0.6)
    m.box('#7eb842', a, 0.085, b, 0.057, 0.17, 0.05, -0.3)
    m.box('#7eb842', a + 0.08, 0.07, b, 0.045, 0.135, 0.042, 0.4)
    if (!simple && i % 6 === 1 && Math.abs(a) > 4.3)
      flowers(m, a, 0.035, b, 5, i % 4 === 1 ? '#ffce32' : '#ff9260', 0.149)
  }
  const next = index % 5 === 4 ? { x: x + 9, z } : plots[index + 1]
  path(m, 0, 6.65, next.x - x, 6.65 + next.z - z, 2.58, road)
  if (index % 5 === 0) path(m, -9, 6.65, 0, 6.65, 2.58, road)
  if (index % 5 === 0 || index % 5 === 4 || index % 5 === 2) {
    const sign = index % 5 === 0 ? -1 : 1
    const prev = plots[index - 5] || { x, z: z - 18 }
    const a = sign * 7.21
    path(m, a, 7, a + sign * 1.2, -2, 2.1, road)
    path(m, a + sign * 1.2, -2, a + prev.x - x, prev.z - z + 6.8, 2.1, road)
  }
  path(m, 0, 2.43, 0, 6.62, 1.69, road)
  for (let i = 0; i < 6; i++)
    m.round(
      i % 2 ? '#ffedc9' : '#fef5d4',
      rand() * 0.2 - 0.1,
      0.046,
      2.95 + i * 0.56,
      1.1 + rand() * 0.3,
      0.08,
      0.44,
      0,
      0,
      rand() * 0.24 - 0.12,
    )
  for (let i = 0; i < 24; i++) {
    const a = rand() * 15,
      b = 6.65 + ((next.z - z) * a) / 17 + (rand() - 0.5) * 2
    m.ball(i % 2 ? '#ffeabb' : '#efbd76', a, 0.023, b, 0.14 + rand() * 0.34, 0.025, 0.19)
  }
  for (let i = 0; i < 10; i++) {
    const a = -6.25 + rand() * 12.5,
      b = -4.6 - rand() * 1.35
    bush(m, a, b, 0.8 + rand() * 0.79)
    if (i % 2 === 1)
      m.at(a, 0, b - 0.65, 0, () => tree(m, [1, 2, 5, 1, 0, 3][i % 6]), 0.77 + rand() * 0.48)
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      bush(m, side * (5.62 + rand() * 0.5), -3.2 + j * 1.84, 0.82 + rand() * 0.48)
    for (let j = 0; j < 3; j++)
      if (index !== 2 || side > 0)
        flowers(m, side * (2.2 + j * 1.33), 0, 4.97, 9, j % 2 ? '#ff9075' : '#ffca28', 0.197)
    for (let j = 0; j < 5; j++)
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
  // A winding stream on the west side of the central lane.
  if (index % 5 === 2) {
    const prev = plots[index - 5],
      next = plots[index + 5]
    const curve = (t) => {
      const local = t - z
      const target = local < 0 ? prev : next
      const drift = target ? ((target.x - x) * local) / (target.z - z) : 0
      return -8.1 + Math.sin(t * 0.35) * 0.87 + drift
    }
    const start = prev ? (prev.z - z) / 2 : -18
    const end = next ? (next.z - z) / 2 : 18
    for (let t = start; t < end; t += 0.6) {
      const a = curve(z + t),
        b = curve(z + t + 0.6)
      path(m, a, t, b, t + 0.6, 3.2, '#ffe3aa', 0.026)
      path(m, a, t, b, t + 0.6, 2.76, '#5dcad4', 0.052)
      m.round('#aff2e3', a + rand() * 1.8 - 0.91, 0.071, t, 0.18 + rand() * 0.72, 0.016, 0.053)
      if (!simple && t < 4.5 && rand() > 0.44) m.ball('#cbc8b5', a + 1.4, 0.15, t, 0.58, 0.54, 0.57)
    }
    const bridgeZ = 5.62
    m.at(curve(z + bridgeZ), 0.15, bridgeZ, -0.1, () => {
      for (let j = -5; j <= 5; j++)
        m.round(j % 2 ? '#d48645' : '#e19c5d', j * 0.35, 0, 0, 0.335, 0.21, 2.37)
      for (let k of [-1, 1]) {
        m.box(wood, 0, 0.63, k * 1.12, 4, 0.14, 0.12)
        for (let j = -1; j <= 1; j++) m.box(wood, j * 1.79, 0.37, k * 1.12, 0.19, 1, 0.19)
      }
    })
  }
  return m.group()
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
export function world(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene()
  scene.background = new T.Color('#ace1f9')
  scene.fog = new T.FogExp2('#fff9dd', 0.033)
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 115)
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
    new T.PlaneGeometry(200, 220),
    new T.MeshStandardMaterial({ color: '#9bd45c' }),
  )
  ground.rotation.x = -pi / 2
  ground.position.z = 44
  ground.receiveShadow = true
  scene.add(ground)
  const nodes = new Map(),
    people = new Map()
  const grid = new T.GridHelper(12, 24, 0xffffff, 0xffffff)
  grid.position.y = 0.15
  grid.material.transparent = true
  grid.material.opacity = 0.37
  scene.add(grid)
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
    const focus = walk ? pos : plots[mine]
    plots.forEach(({ x, z }, i) => {
      const dist = Math.hypot(focus.x - x, focus.z - z)
      const current = nodes.get(i)
      if (dist > (state.aerial ? 44 : walk ? 27 : 19) || (!walk && z - focus.z > 10)) {
        if (current) {
          changed = true
          dispose(current.plot)
          dispose(current.building)
          nodes.delete(i)
        }
        return
      }
      const simple = dist > (state.aerial ? 23 : 12)
      const node = current || { plot: terrain(i, simple) }
      if (!current) {
        scene.add(node.plot)
        node.plot.position.set(x, 0, z)
        nodes.set(i, node)
      }
      const house = i === mine && preview ? preview : houses[i]
      const hideRoof = walk ? inside === i : i === mine && cut
      const quadrant = !walk && hideRoof ? Math.floor(state.yaw / (pi / 2)) : 0
      if (
        node.house === house &&
        node.hideRoof === hideRoof &&
        node.simple === simple &&
        node.interior === (inside === i) &&
        node.quadrant === quadrant
      )
        return
      changed = true
      if (node.building) dispose(node.building)
      const m = new Model()
      m.simple = simple
      node.simple = simple
      node.interior = inside === i
      node.quadrant = quadrant
      houseModel(m, house, hideRoof, walk && inside === i, quadrant)
      node.building = m.group()
      node.house = house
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
      lamp.position.set(center.x - 0.25, 2.14, center.z + 0.37)
      windowLight.position.set(center.x + 1.7, 1.98, center.z - 1.35)
    }
    if (grid.visible !== (!walk && !!state.grid)) dirty = true
    grid.visible = !walk && !!state.grid
    grid.position.set(plots[mine].x, 0.149, plots[mine].z)
    if (changed) invalidate()
  }
  function draw(state) {
    const { walk, inside, pos, mine, yaw, pitch, zoom, cut } = state
    const aspect = innerWidth / innerHeight
    const f = walk ? pos : plots[mine]
    const key = [state.aerial, yaw, pitch, zoom, cut, walk, inside, mine, f.x, f.z].join()
    if (key === lastKey && !dirty) return
    if (cut && !walk && nodes.get(mine)?.quadrant !== Math.floor(yaw / (pi / 2))) refresh(state)
    lastKey = key
    dirty = false
    if (walk && !state.aerial) {
      scene.fog.density = 0.042
      camera = perspective
      camera.position.set(f.x, inside === null ? 1.65 : 1.45, f.z)
      camera.rotation.order = 'YXZ'
      camera.rotation.set(pitch, yaw, 0)
      camera.fov = Math.min(106, (aspect < 0.8 ? 94 : 68) / zoom)
      camera.updateProjectionMatrix()
    } else {
      scene.fog.density = 0
      camera = ortho
      const height = state.aerial
        ? Math.max(33, 40 / aspect) / zoom
        : Math.max(cut ? 11.7 : 15.5, (cut ? 10.9 : innerWidth < 720 ? 12.7 : 16.4) / aspect) / zoom
      const offset = state.aerial
        ? 0
        : (((document.querySelector('#dock')?.offsetHeight || 185) * 0.31) / innerHeight) * height
      Object.assign(camera, {
        top: height / 2 - offset,
        bottom: -height / 2 - offset,
        left: (-height * aspect) / 2,
        right: (height * aspect) / 2,
      })
      camera.updateProjectionMatrix()
      const aim = new T.Vector3(f.x, cut ? 0.76 : 1.95, f.z + 0.42)
      camera.position
        .copy(aim)
        .add(new T.Vector3().setFromSphericalCoords(39, cut ? 0.64 : pi / 2 - pitch, yaw))
      camera.lookAt(aim)
    }
    if (
      sun.target.position.distanceTo(new T.Vector3(f.x, 0, f.z)) > 3 ||
      renderer.shadowMap.needsUpdate
    ) {
      const range = state.aerial ? 34 : 13
      Object.assign(sun.shadow.camera, {
        left: -range,
        right: range,
        top: range,
        bottom: -range,
        far: range * 6,
      })
      sun.shadow.camera.updateProjectionMatrix()
      sun.target.position.set(f.x, 0, f.z)
      sun.position.set(f.x - 9, 17, f.z + 8)
      if (state.aerial) sun.position.set(f.x - 22, 41, f.z + 20)
      renderer.shadowMap.needsUpdate = true
    }
    renderer.render(scene, camera)
  }
  function point(x, y, level = 0.1) {
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
    return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -level), new T.Vector3())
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
      g.position.set(p.x, 0.12, p.z)
    }
    dirty = true
  }
  return { refresh, draw, resize, point, person, pickObject }
}
