import { surface } from './surfaces.js'
import * as T from 'three'
import { clearGlazing, foliage, glazing, grove, lampGlass, painted, pond, pool } from './look.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const geometries = {
  box: new T.BoxGeometry(),
  round: new RoundedBoxGeometry(1, 1, 1, 1, 0.13),
  ball: new T.DodecahedronGeometry(0.52, 0),
  soft: new T.DodecahedronGeometry(0.5, 1),
  cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  cone: new T.CylinderGeometry(0.04, 0.5, 1, 9),
  pot: new T.CylinderGeometry(0.5, 0.37, 1, 10),
  disk: new T.CylinderGeometry(0.5, 0.5, 1, 32),
  ring: new T.TorusGeometry(0.45, 0.05, 6, 24),
}
Object.assign(geometries, foliage, {
  glass: geometries.box,
  pane: new T.CylinderGeometry(0.5, 0.5, 1, 32).rotateX(Math.PI / 2),
  lamp: geometries.round,
  clearGlass: geometries.box,
  water: geometries.disk,
  pool: geometries.box,
})
const material = painted(new T.MeshStandardMaterial({ roughness: 1, flatShading: true }))
const special = {
  glass: glazing,
  pane: glazing,
  clearGlass: clearGlazing,
  clearPane: clearGlazing,
  lamp: lampGlass,
  water: pond,
  pool,
  crown: grove,
  grove,
  fir: grove,
}
const shadeCanvas = document.createElement('canvas')
shadeCanvas.width = shadeCanvas.height = 64
const ctx = shadeCanvas.getContext('2d')
const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
gradient.addColorStop(0, '#392a22af')
gradient.addColorStop(0.55, '#44332658')
gradient.addColorStop(1, '#42362400')
ctx.fillStyle = gradient
ctx.fillRect(0, 0, 64, 64)
geometries.clearPane = geometries.pane
geometries.shade = new T.PlaneGeometry().rotateX(-Math.PI / 2)
const shade = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(shadeCanvas),
  transparent: true,
  depthWrite: false,
})
export const pi = Math.PI
export const wood = '#975033',
  dark = '#6b3d2c',
  white = '#fff5d9',
  leaf = '#68ac46',
  gold = '#ffc34d',
  blue = '#7ac7da'
export function random(seed) {
  let n = seed
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}
export class Model {
  constructor(seed = 78) {
    this.parts = {}
    this.finishes = {}
    this.faces = {}
    this.simple = false
    this.frame = new T.Matrix4()
    this.rand = random(seed)
  }
  at(x, y, z, angle, draw, scale = 1) {
    const prev = this.frame
    this.frame = prev
      .clone()
      .multiply(new T.Matrix4().makeRotationY(angle).setPosition(x, y, z))
      .scale(new T.Vector3(scale, scale, scale))
    draw()
    this.frame = prev
  }
  // Everything drawn inside belongs to one named part, so a tap can find it.
  tagged(name, draw) {
    const { pick } = this
    if (typeof pick !== 'number') this.pick = name
    draw()
    this.pick = pick
  }
  shape(type, color, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) {
    // `rooms` tells that there is something to see behind the windows.
    if (this.rooms && type === 'glass') type = 'clearGlass'
    if (this.rooms && type === 'pane') type = 'clearPane'
    if (this.simple && type === 'soft') type = 'ball'
    if (this.simple && type === 'crown') type = 'grove'
    const local = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
    local.setPosition(x, y, z).scale(new T.Vector3(w, h, d))
    ;(this.parts[type] ??= []).push([local.premultiply(this.frame), new T.Color(color), this.pick])
  }
  // Something on a hinge at x. While walking it is kept apart so it can swing by itself;
  // otherwise it is drawn in place, either shut or standing open.
  leaf(x, width, swing, draw, { ajar = false, front = false } = {}) {
    if (!this.leaves) return this.at(x, 0, 0, ajar ? swing : 0, draw)
    const { frame, parts } = this
    const center = new T.Vector3(x + width / 2, 0, 0).applyMatrix4(frame)
    const hinge = new T.Vector3(x, 0, 0).applyMatrix4(frame)
    const facing = new T.Vector3(0, 0, 1).transformDirection(frame)
    this.parts = {}
    // Keep turn and scale only, so swinging does not shear a stretched door.
    this.frame = frame.clone().setPosition(0, 0, 0)
    draw()
    this.leaves.push({ hinge, center, facing, width, swing, front, parts: this.parts })
    this.parts = parts
    this.frame = frame
  }
  finish(type, i, tint, ...args) {
    const key = type + i + (tint ? 'tinted' : '')
    this.finishes[key] = surface(type, i, !!tint)
    this.shape(key, tint || 0xffffff, ...args)
  }
  // A floor whose pattern keeps its size however big the room is.
  ground(type, i, tint, x, y, z, w, d, both = false) {
    const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]
    const corners = [
      [a, e],
      [b, e],
      [b, c],
      [a, c],
    ]
    this.face(
      type,
      i,
      tint,
      corners.map(([u, v]) => [u, y, v]),
      corners.map(([u, v]) => [u / 2.94, -v / 2.94]),
      both,
    )
  }
  // One flat piece of a wall, given by its corners. Pieces of one kind are kept together.
  // `both` shows it from either side.
  face(type, i, tint, points, uvs, both = false) {
    const key = [type, i, tint, this.pick, both].join('|')
    const bucket = (this.faces[key] ??= {
      type,
      i,
      tint,
      pick: this.pick,
      both,
      at: [],
      normal: [],
      uv: [],
    })
    const [a, b, c, d] = points.map((p) => new T.Vector3(...p).applyMatrix4(this.frame))
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize()
    const add = (corners, sign) => {
      for (const k of corners) {
        bucket.at.push(...[a, b, c, d][k].toArray())
        bucket.normal.push(n.x * sign, n.y * sign, n.z * sign)
        bucket.uv.push(...(uvs?.[k] ?? [0, 0]))
      }
    }
    add([0, 1, 2, 0, 2, 3], 1)
    if (both) add([2, 1, 0, 3, 2, 0], -1)
  }
  box(...args) {
    this.shape('box', ...args)
  }
  round(...args) {
    this.shape(this.simple ? 'box' : 'round', ...args)
  }
  ball(...args) {
    this.shape('ball', ...args)
  }
  cyl(...args) {
    this.shape('cylinder', ...args)
  }
  shadow(x, y, z, w, d) {
    this.shape('shade', 0xffffff, x, y + 0.012, z, w, 1, d)
  }
  group(parts = this.parts) {
    const g = new T.Group()
    for (const { type, i, tint, pick, at, normal, uv } of parts === this.parts
      ? Object.values(this.faces)
      : []) {
      const geometry = new T.BufferGeometry()
      for (const [name, list, size] of [
        ['position', at, 3],
        ['normal', normal, 3],
        ['uv', uv, 2],
      ])
        geometry.setAttribute(name, new T.Float32BufferAttribute(list, size))
      const m = new T.InstancedMesh(geometry, type ? surface(type, i, !!tint) : material, 1)
      m.userData.picks = [pick]
      m.userData.own = true
      m.setMatrixAt(0, new T.Matrix4())
      m.setColorAt(0, new T.Color(tint || 0xffffff))
      m.castShadow = m.receiveShadow = true
      g.add(m)
    }
    for (const [type, list] of Object.entries(parts)) {
      const m = new T.InstancedMesh(
        geometries[type] ?? geometries.box,
        type === 'shade' ? shade : (special[type] ?? this.finishes[type] ?? material),
        list.length,
      )
      m.userData.picks = list.map((p) => p[2])
      list.forEach(([matrix, color], i) => {
        m.setMatrixAt(i, matrix)
        m.setColorAt(i, color)
      })
      m.castShadow = m.receiveShadow = type !== 'shade' && !type.startsWith('clear')
      m.userData.soft = type === 'shade'
      g.add(m)
    }
    return g
  }
}
export function dispose(g) {
  g.removeFromParent()
  g.traverse((o) => {
    if (o.isInstancedMesh) o.dispose()
    if (o.userData.own) o.geometry.dispose()
  })
}
// `wide` and `deep` tell how far from the middle they may stand, so that none hangs beside its pot.
export function flowers(
  m,
  x,
  y,
  z,
  count = 8,
  color = 0xff837c,
  size = 0.25,
  wide = 0.56,
  deep = wide * 0.56,
) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.4,
      r = Math.sqrt(m.rand())
    const xx = x + r * wide * Math.sin(a),
      zz = z + r * deep * Math.cos(a),
      h = size * (0.65 + m.rand())
    m.box('#609442', xx, y + h / 2, zz, 0.04, h, 0.04)
    m.ball(i % 3 ? color : white, xx, y + h, zz, size * 0.8, size * 0.68, size * 0.84)
    m.ball(gold, xx, y + h + 0.05, zz + 0.04, 0.084, 0.074, 0.086)
  }
}
export function tree(m, i, c) {
  m.shadow(0, 0, 0, 3.7, 2.7)
  if (i === 2 || i === 5) {
    m.cyl(wood, 0, 0.6, 0, 0.32, 1.2, 0.32)
    for (let k = 0; k < 3; k++)
      m.shape(
        'fir',
        c || ['#308666', '#3b996c', '#66bb72'][k],
        0,
        1.38 + k * 0.73,
        0,
        2.32 - k * 0.45,
        2,
        2.32 - k * 0.45,
      )
    return
  }
  m.cyl(wood, 0, 1.1, 0, 0.38, 2.2, 0.38)
  if (i === 6) {
    for (let k = 0; k < 8; k++)
      m.at(0, 2.3, 0, (k * pi) / 4, () =>
        m.ball(c || leaf, 0.85, 0, 0, 2.5, 0.44, 0.69, k % 2 ? 0.35 : -0.23),
      )
    return
  }
  const palette =
    i === 3 || i === 7
      ? ['#f493a0', '#ffaeb4', '#ffced0']
      : i === 0
        ? ['#539a38', '#77ba38', '#a6cf43']
        : ['#489d49', '#71b343', '#94cd46']
  for (let k = 0; k < 4; k++) {
    m.at(0, 1.1, 0, (k * pi) / 2 + 0.6, () => {
      m.cyl(wood, 0.29, 0.35, 0, 0.2, 1, 0.17, -0.75)
      m.shape('crown', c || palette[k % 2], 0.66, 1.17 + m.rand() * 0.38, 0, 2.07, 2.14, 2.13)
    })
  }
  m.shape('crown', c || palette[2], 0, 3.22, 0, 2.43, 2.02, 2.46)
  if (i === 0 || i === 7)
    for (let k = 0; k < 13; k++)
      m.at(0, 0, 0, k * 2.4, () =>
        m.ball(i === 0 ? '#f85430' : white, 1.46, 2.25 + 0.48 * Math.cos(k * 3), 0, 0.27, 0.31, 0.27),
      )
}
export function bush(m, x, z, s = 1, c = '#74b83f') {
  m.shadow(x, 0, z, s * 2.4, s * 1.35)
  for (let j = -1; j <= 1; j++)
    m.shape(
      'crown',
      j === 0 ? c : '#88c946',
      x + s * 0.49 * j,
      0.36 * s,
      z,
      s,
      (1 - Math.abs(j) * 0.32) * s,
      s,
    )
}
