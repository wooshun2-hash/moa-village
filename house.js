import { fitting, entrance, windowTrim } from './exterior.js'
import { architecture, sash, insetDoor, wideDoor } from './architecture.js'
import { cellar, heightOf, onFloor, planAt, standOf, storey, widthOf } from './plan.js'
import { patterned } from './walls.js'
import { fit } from './solids.js'
import { extraModel } from './extras.js'
import { attic, roof, roofs } from './roof.js'
import { Vector3 } from 'three'
import { glow, pi, wood, dark, white, gold, flowers } from './shapes.js'
import { lookup } from './catalog.js'
import { koreanLeaf, paperDoor, timber, wallTimber } from './korean.js'
import { deck, windowHole } from './walls.js'
import { object } from './objects.js'
const walls = [
  '#ffebbc',
  '#fffbef',
  '#e7d1ad',
  '#f6efe1',
  '#ecc887',
  '#c78a52',
  '#9edad3',
  '#ffc4a2',
  '#f6efe1',
]
const doors = ['#299f94', '#528492', '#7a5233', '#80583a', '#bb7b45', '#6c4933', '#6eada2', '#ee844b']
function windowPart(m, i, tint) {
  if (i === 8) return sash(m, { window: i, tint: { window: tint } }, 1, 2)
  const h = { window: i, tint: { window: tint } },
    size = i === 1 ? 2.22 : 1.46
  if (i > 8) {
    const n = widthOf('windows', i),
      { height } = windowHole(i)
    for (let k = 0; k < n; k++)
      m.at(k - (n - 1) / 2, 0, 0, 0, () => sash(m, h, 1, height, false, [k > 0, k < n - 1]))
    return
  }
  if (i === 7) return m.at(0, 0, 0, 0, () => sash(m, h, 1, 1, true))
  sash(m, h, 1.3, size)
  windowTrim(m, h, 1.3, 0, size)
}
function doorPart(m, i, tint, width = 0.94, top = 2.26) {
  if (i === 10) return paperDoor(m, tint, { front: true, step: true })
  if (i >= 8) {
    const h = { door: i, tint: { door: tint } }
    for (const n of [-1, 0, 1]) m.at(n, 0, 0, 0, () => wideDoor(m, h, 2.16, [n < 0, n > 0]))
    for (const x of [-1.55, 1.55]) m.box(wood, x, 1.12, 0, 0.1, 2.24, 0.2)
    return m.box(wood, 0, 2.24, 0, 3.2, 0.12, 0.2)
  }
  const c = tint || doors[i],
    arch = i === 0 || i === 7
  // Korean doors stand in plain timber.
  const casing = i === 2 || i === 3 ? timber : white
  const side = width > 1.2 ? 0.13 : 0.075,
    w = width - 2 * side,
    lid = top - 0.1
  // The top of an arch is a true half circle, however wide the door.
  const h = arch ? lid - w / 2 : lid
  // A frame round the opening, so that the room behind shows when the door stands open.
  for (const a of [-1, 1]) {
    m.box(casing, a * (w / 2 + side / 2), arch ? h / 2 : top / 2, -0.02, side, arch ? h : top, 0.12)
    m.box(dark, a * (w / 2 + 0.02), h / 2, 0.02, 0.04, h, 0.21)
  }
  if (arch) {
    const steps = m.simple ? 8 : 18,
      r = w / 2,
      step = width / steps
    for (let j = 0; j < steps; j++) {
      const x = (j + 0.5) * step - width / 2,
        low = h + (Math.abs(x) < r ? Math.sqrt(r * r - x * x) : 0)
      m.box(white, x, (low + top) / 2, -0.02, step + 0.004, top - low, 0.12)
    }
    m.shape('arch', dark, 0, h, 0.05, w + 0.1, w + 0.1, 0.5)
  } else {
    m.box(casing, 0, (h + top) / 2, -0.02, w, top - h, 0.12)
    m.box(dark, 0, h + 0.02, 0.02, w + 0.08, 0.04, 0.21)
  }
  m.round('#cdad86', 0, 0.055, 0.28, width + 0.16, 0.11, 0.66)
  m.leaf(-w / 2, w, -pi * 0.44, () => m.at(w / 2, 0, 0, 0, () => doorLeaf(m, i, c, w, h, arch)), {
    front: true,
  })
}
function doorLeaf(m, i, c, w, h, arch) {
  if (i === 2 || i === 3) return koreanLeaf(m, i, c, w, h)
  m.box(c, 0, h / 2, 0.11, w, h, 0.12)
  if (arch) m.shape('disk', c, 0, h, 0.11, w, 0.12, w, 0, pi / 2)
  // Standing open, a door shows its other side.
  for (const side of [1, -1]) doorFace(m, i, c, w, h, arch, (out) => 0.11 + side * out)
}
function doorFace(m, i, c, w, h, arch, z) {
  // Heights are those of a door of 2.08 m.
  const k = h / 2.08
  if (arch) {
    const eye = w * 0.46
    m.shape('disk', '#28505c', 0, h - 0.04, z(0.07), eye, 0.08, eye, 0, pi / 2)
    m.shape('ring', gold, 0, h - 0.04, z(0.13), eye, eye, 0.64)
    m.box(white, 0, h - 0.04, z(0.13), eye * 0.78, 0.035, 0.04)
    m.box(white, 0, h - 0.04, z(0.13), 0.035, eye * 0.78, 0.04)
  } else {
    const n = [1, 1, 2, 6, 4, 3, 2][i],
      gap = w < 1 ? 0.05 : 0.075
    for (let j = 0; j < n; j++)
      m.box(
        [1, 3, 6].includes(i) ? '#bce4e0' : dark,
        w * ((j + 0.5) / n - 0.5),
        1.27 * k,
        z(0.07),
        w / n - gap,
        1.25 * k,
        0.05,
      )
    if (i === 5)
      m.box(c, 0, 1.27 * k, z(0.12), Math.hypot(w, 1.25 * k) * 0.94, 0.1, 0.1, Math.atan2(1.25 * k, w))
  }
  const boards = arch ? h - eyeRoom(w) : 0.55 * k
  for (let j = -2; j <= 2; j++)
    m.box('#000000', (j * w) / 5, 0.03 + boards / 2, z(0.059), 0.008, boards, 0.005)
  m.ball(gold, w * 0.36, 0.95 * k + (arch ? 0.08 : 0), z(0.145), 0.1, 0.1, 0.17)
}
// How much of an arched door its round window takes, below the arch.
const eyeRoom = (w) => w * 0.23 + 0.16
function outerWall(m, i, c, width) {
  m.box(c || walls[i], width / 4 + 0.36, 1.4, 0, width / 2 - 0.72, 2.8, 0.17)
  m.box(c || walls[i], -(width / 4 + 0.36), 1.4, 0, width / 2 - 0.72, 2.8, 0.17)
  m.box(c || walls[i], 0, 2.54, 0, 1.5, 0.52, 0.17)
}
function panel(m, house, width, front = false) {
  const i = house.wall,
    c = house.tint.wall || walls[i]
  if (front) outerWall(m, i, c, width)
  else m.box(c, 0, 1.4, 0, width, 2.8, 0.17)
  for (const side of [-1, 1]) {
    m.box(
      [1, 2].includes(i) ? '#e5dfcb' : i === 3 ? timber : wood,
      side * (width / 2 - 0.09),
      1.4,
      0,
      0.19,
      2.8,
      0.26,
    )
    if (i === 3 || i === 0) m.box(i === 3 ? timber : wood, side * 0.86, 1.4, 0.065, 0.14, 2.8, 0.15)
    if (i === 5 || i === 6)
      for (let j = 0; j < 11; j++)
        m.box(c, side * (width / 4 + 0.37), j * 0.24 + 0.16, 0.1, width / 2 - 0.79, 0.212, 0.08)
    for (let k = 0; k < Math.floor(width / 1.5); k++)
      m.round('#bc9673', side * (1.1 + 0.69 * k), 0.14, 0.03, 0.675, 0.27, 0.28)
    if (i === 2 || i === 7)
      for (let j = 0; j < 7; j++)
        m.box(
          i === 7 ? '#ed8e6a' : '#c7bba5',
          side * (width * 0.5 - 0.47 - (j % 2) * 0.4),
          0.46 + j * 0.29,
          0.1,
          0.55,
          0.22,
          0.05,
        )
  }
  m.box(i === 1 ? '#777676' : wood, 0, 2.73, 0, width + 0.16, 0.2, 0.29)
}
function wallCard(m, i, c) {
  const color = c || walls[i]
  if (i === 8) {
    // A stretch of it with its veranda, a door and a window on either side.
    const { y, height } = windowHole(8, true)
    m.box(color, 0, storey - 0.29, 0, 4, 0.58, 0.14)
    for (const x of [-1.75, 1.75]) m.box(color, x, storey / 2, 0, 0.5, storey, 0.14)
    for (const x of [-1, 1]) m.at(x, y, 0, 0, () => sash(m, { window: 8, tint: {} }, 1, height))
    m.at(0, 0.12, 0, 0, () => paperDoor(m, null, { front: true, sill: deck.top - 0.12 }))
    return wallTimber(m, null, -2, 2, {
      posts: [-1.95, 1.95],
      spans: [[-2, 2]],
      doors: [0],
      outer: true,
      deck,
    })
  }
  if (patterned.includes(i)) m.finish('wall', i, color, 0, storey / 2, 0, storey, storey, 0.19)
  else m.box(color, 0, storey / 2, 0, storey, storey, 0.19)
  if (i !== 3) return
  for (const x of [-1.4, 0, 1.4]) m.box(timber, x, storey / 2, 0, 0.16, storey, 0.26)
  for (const y of [0.1, storey - 0.08]) m.box(timber, 0, y, 0, storey, 0.18, 0.26)
}
export function sample(m, item, c) {
  if (item.group === 14) return fitting(m, item.type, item.i, c)
  const i = item.shelf ? item.n : item.style
  switch (item.type) {
    case 'extra':
      extraModel(m, item, c)
      break
    case 'paper':
    case 'floor':
    case 'ceiling':
    case 'facade':
      m.finish(item.type, item.i, c, 0, storey / 2, 0, storey, storey, 0.19)
      break
    case 'wall':
      wallCard(m, i, c)
      break
    case 'window':
      windowPart(m, i, c)
      break
    case 'door':
      doorPart(m, i, c)
      break
    case 'roof':
      roof(m, i, c)
      break
    default:
      object(m, item, c)
  }
}
// A ready-made house has a lamp of its own as long as no other hangs from its ceiling.
export const hasOwnLamp = (house) =>
  !house.plans && !house.parts.some((p) => lookup[p.id].group === 5 && lookup[p.id].i >= 8)
// `cut` leaves the roof off, `peek` has everything that shows from within: a house is the same
// one whether someone stands in front of it or in it.
export function houseModel(m, house, cut, quadrant = 0, level = 0, clear = false, peek = false) {
  const width = house.width ?? 6,
    depth = house.depth ?? 4.5
  if (house.plans) architecture(m, house, cut, level, quadrant, { walls, doorPart, peek })
  else {
    const base = m.frame
    m.frame = base.clone().scale(new Vector3(width / 6, 1, depth / 4.5))

    m.shadow(0, 0, 0, 9.2, 7.7)
    if (house.floor != null) m.finish('floor', house.floor, house.tint.floor, 0, 0.061, 0, 6, 0.12, 4.52)
    else
      for (let k = 0; k < 15; k++)
        m.box(k % 2 ? '#e6ae75' : '#efbd87', 0, 0.06, (k - 7) * 0.301, 6, 0.12, 0.297)
    m.at(0, 0.12, 0, 0, () => {
      for (let k = 0; k < 4; k++) {
        if (cut && (((k - quadrant) % 4) + 4) % 4 < 2) continue
        const wide = k % 2 === 0
        m.at(0, 0, 0, (k * pi) / 2, () =>
          m.at(0, 0, wide ? 2.26 : 2.94, 0, () => {
            const size = wide ? 6 : 4.6
            const glassWidth = house.window === 1 ? 1.93 : house.window === 7 ? 1.1 : 1.43
            const glassHeight = house.window === 1 ? 2.24 : 1.46
            const sill = 1.44 - glassHeight / 2
            const frame = house.wall === 1 ? '#3c4748' : [3, 4].includes(house.wall) ? timber : wood
            function solid(x, y, w, h) {
              if (w <= 0) return
              m.box(house.tint.wall || walls[house.wall], x, y, 0, w, h, 0.18)
              if (house.facade != null)
                m.finish('facade', house.facade, house.tint.facade, x, y, 0.094, w, h, 0.014)
              if ((cut || peek) && house.paper != null)
                m.finish('paper', house.paper, house.tint.paper, x, y, -0.094, w, h, 0.014)
              if ([5, 6].includes(house.wall) && house.facade == null)
                for (let j = 0.19; j < 2.8; j += 0.249)
                  if (Math.abs(j - y) < h / 2) m.box(wood, x, j, 0.091, w, 0.014, 0.015)
            }
            let left = -size / 2
            m.pick = 'wall:0'
            for (const x of wide ? [-1.84, 1.84] : [0]) {
              const a = x - glassWidth / 2
              if (k === 0 && x > 0) {
                solid((left - 0.72) / 2, 1.4, -0.72 - left, 2.8)
                solid(0, 2.52, 1.44, 0.56)
                left = 0.72
              }
              solid((a + left) / 2, 1.4, a - left, 2.8)
              solid(x, sill / 2, glassWidth, sill)
              const above = 2.8 - sill - glassHeight
              solid(x, 2.8 - above / 2, glassWidth, above)
              m.pick = 'windows'
              m.at(x, 1.44, 0, 0, () => sash(m, house, glassWidth, glassHeight))
              m.at(x, 0, 0, 0, () => windowTrim(m, house, glassWidth, 1.44, glassHeight))
              if ([0, 6].includes(house.window) && house.ledge == null) {
                m.pick = 'ledge:'
                m.round(wood, x, 0.54, 0.195, 1.29, 0.24, 0.31)
                m.ball('#66ac41', x, 0.68, 0.21, 1.32, 0.25, 0.33)
                flowers(m, x, 0.6, 0.2, 11, '#ff5b62', 0.2, 0.56, 0.1)
              }
              m.pick = 'wall:0'
              left = x + glassWidth / 2
            }
            solid((size / 2 + left) / 2, 1.4, size / 2 - left, 2.8)
            for (const side of [-1, 1]) {
              m.box(frame, side * (size / 2 - 0.07), 1.4, 0, 0.144, 2.8, 0.212)
              if (k === 0) m.box(frame, side * 0.76, 1.14, 0, 0.09, 2.28, 0.212)
            }
            m.box(frame, 0, 2.74, 0, size + 0.05, 0.13, 0.214)
            if (house.wall === 1 && !wide)
              for (let j = 0; j < 6; j++) m.box('#ad6c3d', 1.21 + j * 0.158, 1.4, 0.12, 0.07, 2.65, 0.1)
            if (k === 0) {
              m.pick = 'doors'
              insetDoor(m, house, 1.44, doorPart)
              entrance(m, house, 0.927)
              m.pick = 'lantern'
              if (house.lantern == null)
                for (const s of [-1, 1]) {
                  m.box(dark, s * 0.94, 1.84, 0.123, 0.19, 0.54, 0.21)
                  m.shape('lamp', '#ffdc72', s * 0.94, 1.84, 0.181, 0.22, 0.34, 0.22)
                }
            }
            m.pick = undefined
          }),
        )
      }
      if (peek) {
        // The lowest roofs reach down to here.
        m.box(white, 0, 2.62, 0, 6, 0.04, 4.6)
        for (const x of [-2.1, 0, 2.1]) m.box(wood, x, 2.55, 0, 0.13, 0.12, 4.6)
        if (hasOwnLamp(house)) {
          m.cyl(dark, 0, 2.55, 0, 0.042, 0.4, 0.042)
          m.shape('pot', gold, 0, 2.31, 0, 0.49, 0.27, 0.49, 0, pi)
          m.shape('bulb', '#fff3b0', 0, 2.19, 0, 0.24, 0.22, 0.24)
          glow(m, 0, 2.2, 0, 1.5)
        }
      }
      if (!cut) m.tagged('roof', () => m.at(0, 2.76, 0, 0, () => roof(m, house.roof, house.tint.roof)))
    })
    m.frame = base
    m.at(0, 0.125, 0, 0, () => {
      for (const { x, z, dx, dz, c } of house.walls)
        m.box(
          c || white,
          x + (dx - x) / 2,
          cut ? 0.53 : 1.32,
          z + (dz - z) / 2,
          Math.abs(dx - x) + 0.11,
          cut ? 1.06 : 2.64,
          Math.abs(dz - z) + 0.11,
        )
    })
  }
  for (const [index, p] of house.parts.entries()) {
    if (
      house.plans &&
      !(peek && !cut) &&
      (p.level ?? 0) !== (cut ? level : 0) &&
      !(cut && level && level !== cellar && lookup[p.id].room === 5)
    )
      continue
    m.pick = index
    const indoors = house.plans
      ? onFloor(planAt(house.plans, p.level ?? 0), p.x, p.z)
      : Math.abs(p.x) < width / 2 && Math.abs(p.z) < depth / 2 + 0.05
    if (indoors && !cut && !peek) continue
    // Trees and fences would cover the ground being built on.
    if (clear && !indoors) continue
    const item = lookup[p.id]
    if (m.simple && item.type !== 'garden' && item.room !== 5) continue
    const { y: raise, k = 1, wall } = fit.rest(house, p)
    m.at(
      p.x,
      (indoors ? 0.125 : 0.025) + raise + (cut ? standOf : heightOf)(p.level ?? 0),
      p.z,
      (p.r * pi) / 2,
      () => (item.type === 'extra' ? extraModel : object)(m, item, p.c, wall),
      k,
    )
  }
}
