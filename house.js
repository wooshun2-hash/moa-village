import { fitting, entrance, windowTrim } from './exterior.js'
import { architecture, sash, insetDoor } from './architecture.js'
import { onFloor, storey } from './plan.js'
import { extraModel } from './extras.js'
import { attic, roof, roofs } from './roof.js'
import { Vector3 } from 'three'
import { pi, wood, dark, white, gold, flowers } from './shapes.js'
import { lookup } from './catalog.js'
import { object } from './objects.js'
const walls = ['#ffebbc', '#fffbef', '#e7d1ad', '#ffefcd', '#ecc887', '#c78a52', '#9edad3', '#ffc4a2']
const frames = ['#8b4928', '#445660', '#f2eee1', '#82412a', '#9f6237', '#744632', '#faf8cd', '#fff2db']
const doors = ['#299f94', '#528492', '#eb664b', '#a45b30', '#bb7b45', '#6c4933', '#6eada2', '#ee844b']
function windowPart(m, i, tint, interior = false) {
  const w = [1.17, 1.68, 1.55, 1.48, 1.17, 1.2, 1.45, 1.13][i],
    h = i === 1 ? 1.94 : 1.22
  const frame = tint || frames[i]
  if (i === 1) {
    sash(m, { window: 1, tint: { window: tint } }, 1.93, 2.24)
    return
  }
  if (i === 7) {
    attic(m, 0, 0)
    return
  }
  m.box(frame, 0, 0, 0, w + 0.16, h + 0.16, 0.12)
  m.box('#417388', 0, 0, 0.08, w, h, 0.065)
  m.shape('glass', '#ffffff', 0, -0.08, 0.117, w - 0.09, h - 0.22, 0.025)
  const count = [2, 2, 3, 5, 4, 2, 2][i],
    trim = i === 0 || i === 5 ? white : frame
  for (let j = 1; j < count; j++) m.box(trim, w * (j / count - 0.5), 0, 0.15, 0.064, h, 0.06)
  if (i !== 1 && i !== 2)
    for (let j = 0; j < (i === 3 ? 4 : 1); j++)
      m.box(trim, 0, i === 3 ? j * 0.25 - 0.37 : 0.08, 0.15, w, 0.06, 0.06)
  if ([0, 5, 6].includes(i)) {
    for (const side of [-1, 1]) {
      const x = side * (w / 2 + 0.21),
        c = tint || (i === 0 ? '#389888' : frame)
      m.round(c, x, 0, 0.06, 0.31, h + 0.1, 0.13)
      for (let k = -3; k <= 3; k++)
        m.box(i === 0 ? '#76b798' : dark, x, k * 0.155, 0.14, 0.26, 0.06, 0.045)
    }
  }
  m.box(white, 0, -h / 2 - 0.1, 0.07, w + 0.35, 0.13, 0.38)
  if (!interior && (i === 0 || i === 6)) {
    m.round(wood, 0, -0.83, 0.23, 1.32, 0.29, 0.34)
    m.box('#c77943', 0, -0.74, 0.23, 1.41, 0.09, 0.41)
    m.ball('#64a935', 0, -0.62, 0.24, 1.45, 0.27, 0.42)
    flowers(m, 0, -0.68, 0.25, 14, '#ff4771', 0.18)
  }
}
function doorPart(m, i, tint) {
  const c = tint || doors[i],
    arch = i === 0 || i === 7
  const w = i === 7 ? 1.63 : 1.23,
    h = arch ? 1.48 : 2.08
  m.box(white, 0, 1.1, -0.065, 1.44, 2.34, 0.08)
  m.box(dark, 0, h / 2, 0, w + 0.22, h, 0.23)
  if (arch) m.shape('disk', dark, 0, h, 0, w + 0.22, 0.22, w + 0.22, 0, pi / 2)
  m.round('#cdad86', 0, 0.055, 0.28, 1.7, 0.11, 0.66)
  m.leaf(-w / 2, w, -pi * 0.44, () => m.at(w / 2, 0, 0, 0, () => doorLeaf(m, i, c, w, h, arch)), {
    front: true,
  })
}
function doorLeaf(m, i, c, w, h, arch) {
  m.box(c, 0, h / 2, 0.11, w, h, 0.12)
  if (arch) {
    m.shape('disk', c, 0, h, 0.11, w, 0.12, w, 0, pi / 2)
    m.shape('disk', '#28505c', 0, h, 0.18, 0.54, 0.08, 0.54, 0, pi / 2)
    m.shape('ring', gold, 0, h, 0.24, 0.54, 0.54, 0.64)
    m.box(white, 0, h, 0.24, 0.42, 0.05, 0.04)
    m.box(white, 0, h, 0.24, 0.05, 0.42, 0.04)
  } else {
    const n = [1, 1, 2, 6, 4, 3, 2][i]
    for (let j = 0; j < n; j++)
      m.box(
        [1, 3, 6].includes(i) ? '#bce4e0' : dark,
        w * ((j + 0.5) / n - 0.5),
        1.27,
        0.18,
        w / n - 0.075,
        1.25,
        0.05,
      )
    if (i === 3) for (let j = 0; j < 5; j++) m.box(c, 0, 0.7 + j * 0.27, 0.22, w, 0.048, 0.04)
    if (i === 5) m.box(c, 0, 1.27, 0.23, 1.51, 0.13, 0.1, 0.84)
  }
  for (let j = -2; j <= 2; j++)
    m.box('#000000', (j * w) / 5, arch ? 0.52 : 0.3, 0.169, 0.008, arch ? 1 : 0.55, 0.005)
  m.ball(gold, 0.43, 0.92, 0.255, 0.17, 0.17, 0.17)
}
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
    m.box([1, 2].includes(i) ? '#e5dfcb' : wood, side * (width / 2 - 0.09), 1.4, 0, 0.19, 2.8, 0.26)
    if (i === 3 || i === 0) m.box(wood, side * 0.86, 1.4, 0.065, 0.14, 2.8, 0.15)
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
export function sample(m, item, c) {
  if (item.group === 14) return fitting(m, item.type, item.i, c)
  const i = item.style
  switch (item.type) {
    case 'extra':
      extraModel(m, item, c)
      break
    case 'paper':
    case 'floor':
    case 'facade':
      m.finish(item.type, item.i, c, 0, 1, 0, 2.94, 2.5, 0.19)
      break
    case 'wall':
      panel(m, { wall: i, tint: { wall: c } }, 3.2)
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
export function houseModel(m, house, cut, inside, quadrant = 0, level = 0, clear = false) {
  const width = house.width ?? 6,
    depth = house.depth ?? 4.5
  if (house.plans) architecture(m, house, cut, inside, level, quadrant, { walls, doorPart })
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
        if (cut && !inside && (((k - quadrant) % 4) + 4) % 4 < 2) continue
        const wide = k % 2 === 0
        m.at(0, 0, 0, (k * pi) / 2, () =>
          m.at(0, 0, wide ? 2.26 : 2.94, 0, () => {
            const size = wide ? 6 : 4.6
            const glassWidth = house.window === 1 ? 1.93 : house.window === 7 ? 1.1 : 1.43
            const glassHeight = house.window === 1 ? 2.24 : 1.46
            const sill = 1.44 - glassHeight / 2
            const frame = house.wall === 1 ? '#3c4748' : wood
            function solid(x, y, w, h) {
              if (w <= 0) return
              m.box(house.tint.wall || walls[house.wall], x, y, 0, w, h, 0.18)
              if (house.facade != null)
                m.finish('facade', house.facade, house.tint.facade, x, y, 0.094, w, h, 0.014)
              if ((cut || inside) && house.paper != null)
                m.finish('paper', house.paper, house.tint.paper, x, y, -0.094, w, h, 0.014)
              if ([5, 6].includes(house.wall) && house.facade == null)
                for (let j = 0.19; j < 2.8; j += 0.249)
                  if (Math.abs(j - y) < h / 2) m.box(wood, x, j, 0.091, w, 0.014, 0.015)
            }
            let left = -size / 2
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
              m.at(x, 1.44, 0, 0, () => sash(m, house, glassWidth, glassHeight))
              if (!inside) m.at(x, 0, 0, 0, () => windowTrim(m, house, glassWidth, 1.44, glassHeight))
              if ([0, 5, 6].includes(house.window)) {
                for (const side of [-1, 1]) {
                  const u = x + side * (glassWidth / 2 + 0.142)
                  m.box(
                    house.tint.window ||
                      ['#339784', '#985d3e', '#efdfbd'][[0, 5, 6].indexOf(house.window)],
                    u,
                    1.44,
                    0.108,
                    0.26,
                    glassHeight,
                    0.055,
                  )
                  for (let j = 0; j < 8; j++)
                    m.box(
                      house.window === 0 ? '#68baa0' : dark,
                      u,
                      0.91 + j * 0.15,
                      0.143,
                      0.22,
                      0.034,
                      0.018,
                    )
                }
                if (!inside && house.window !== 5 && house.ledge == null) {
                  m.round(wood, x, 0.54, 0.195, 1.29, 0.24, 0.31)
                  m.ball('#66ac41', x, 0.68, 0.21, 1.32, 0.25, 0.33)
                  flowers(m, x, 0.66, 0.21, 11, '#ff5b62', 0.176)
                }
              }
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
              if (!inside) {
                insetDoor(m, house, 1.44, doorPart)
                entrance(m, house, 0.927)
              } else
                m.leaf(-0.72, 1.44, -pi * 0.46, () => {
                  m.box(house.tint.door || '#ad7147', 0.72, 1.12, 0, 1.42, 2.22, 0.08)
                  for (const y of [0.62, 1.62])
                    for (const side of [-1, 1]) m.box(wood, 0.72, y, side * 0.045, 1.1, 0.76, 0.02)
                  for (const side of [-1, 1]) m.ball(gold, 1.28, 1.1, side * 0.09, 0.11, 0.11, 0.11)
                })
              if (house.lantern == null)
                for (const s of [-1, 1]) {
                  m.box(dark, s * 0.94, 1.84, 0.123, 0.19, 0.54, 0.21)
                  m.shape('lamp', '#ffdc72', s * 0.94, 1.84, 0.181, 0.22, 0.34, 0.22)
                }
            }
          }),
        )
      }
      if (inside) {
        m.box(white, 0, 2.84, 0, 6.2, 0.12, 4.75)
        for (const x of [-2.1, 0, 2.1]) m.box(wood, x, 2.74, 0, 0.13, 0.14, 4.6)
        if (!house.parts.some((p) => lookup[p.id].group === 5 && lookup[p.id].i >= 8)) {
          m.cyl(dark, 0, 2.55, 0, 0.042, 0.4, 0.042)
          m.shape('pot', gold, 0, 2.31, 0, 0.49, 0.27, 0.49, 0, pi)
          m.ball('#fff3b0', 0, 2.19, 0, 0.24, 0.22, 0.24)
        }
      }
      if (!cut) m.at(0, 2.76, 0, 0, () => roof(m, house.roof, house.tint.roof))
    })
    m.frame = base
    m.at(0, 0.125, 0, 0, () => {
      for (const { x, z, dx, dz, c } of house.walls)
        m.box(
          c || white,
          x + (dx - x) / 2,
          cut && !inside ? 0.53 : 1.32,
          z + (dz - z) / 2,
          Math.abs(dx - x) + 0.11,
          cut && !inside ? 1.06 : 2.64,
          Math.abs(dz - z) + 0.11,
        )
    })
  }
  for (const [index, p] of house.parts.entries()) {
    if (
      house.plans &&
      !inside &&
      (p.level ?? 0) !== (cut ? level : 0) &&
      !(cut && level && lookup[p.id].room === 5)
    )
      continue
    m.pick = index
    const indoors = house.plans
      ? onFloor(house.plans[p.level ?? 0], p.x, p.z)
      : Math.abs(p.x) < width / 2 && Math.abs(p.z) < depth / 2 + 0.05
    if (indoors && !cut) continue
    // Trees and fences would cover the ground being built on.
    if (clear && !indoors) continue
    const item = lookup[p.id]
    if (m.simple && item.type !== 'garden' && item.room !== 5) continue
    const ceiling = item.group === 5 && item.i >= 8
    const onTop =
      indoors &&
      ((item.type === 'decor' && [3, 5, 8, 9, 10, 11].includes(item.kind)) ||
        (!ceiling && [0, 2, 3, 4, 5, 7, 10].includes(item.group)))
    const support =
      onTop &&
      house.parts.find(
        (t) =>
          (t.level ?? 0) === (p.level ?? 0) &&
          lookup[t.id].type === 'furniture' &&
          [2, 3, 5, 8, 11].includes(lookup[t.id].kind) &&
          Math.abs(p.x - t.x) < 0.9 &&
          Math.abs(p.z - t.z) < 0.55,
      )
    const raise = ceiling
      ? 1.95
      : support
        ? ({ 2: 0.82, 3: 0.36, 8: 0.82, 11: 0.82 }[lookup[support.id].kind] ?? 0.65) *
            [1, 0.92, 1.06, 0.75, 0.91, 1.13, 0.9, 1.08][lookup[support.id].style] +
          0.07
        : 0
    m.at(
      p.x,
      (indoors ? 0.125 : 0.025) + raise + (p.level ?? 0) * storey,
      p.z,
      (p.r * pi) / 2,
      () => (item.type === 'extra' ? extraModel(m, item, p.c) : object(m, item, p.c)),
      item.type === 'decor' && item.kind === 5 && raise ? 0.58 : 1,
    )
  }
}
