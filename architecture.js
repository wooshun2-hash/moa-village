import { entrance, windowTrim } from './exterior.js'
import { Vector3 } from 'three'
import { farWalls, onFloor, stairPoint, stairOpening, storey, layout, rectangles } from './plan.js'
import { roof, roofOver, roofs } from './roof.js'
import { white, wood, pi } from './shapes.js'

// Both faces share recessed glass between the wall segments.
export function sash(m, h, width, height) {
  const i = h.window
  const color =
    h.tint.window ||
    ['#fcf1d6', '#384749', '#f6ead4', '#8e5035', '#8b4928', '#6d4738', '#fff7de', '#bb7046'][i]
  const bar = i === 1 ? 0.055 : 0.075
  const glassH = height - 2 * bar,
    glassW = width - 2 * bar
  for (const d of [-1, 1]) {
    m.box(color, (d * (width - bar)) / 2, 0, 0, bar, height, 0.155)
    m.box(color, 0, (d * (height - bar)) / 2, 0, width, bar, 0.155)
  }
  m.shape('glass', '#ffffff', 0, 0, 0, glassW, glassH, 0.026)
  const n = i === 3 ? 4 : i === 4 ? 5 : i === 2 ? 3 : 2
  for (let j = 1; j < n; j++)
    m.box(color, width * (j / n - 0.5), 0, 0, i === 1 ? 0.032 : 0.044, glassH, 0.075)
  if (i !== 1 && i !== 2) {
    const rows = i === 3 ? 4 : 2
    for (let j = 1; j < rows; j++) m.box(color, 0, height * (j / rows - 0.5), 0, glassW, 0.05, 0.076)
  }
  if (i === 1) m.box(color, 0, height * 0.28, 0, glassW, 0.038, 0.08)
  if (i === 7) m.shape('ring', color, 0, 0, 0, width * 0.78, width * 0.78, 0.24)
}
export function insetDoor(m, h, width, doorPart) {
  const prev = m.frame
  m.frame = prev.clone().scale(new Vector3(width / (h.door === 7 ? 1.88 : 1.48), 0.96, 0.32))
  m.at(0, 0, -0.06, 0, () => doorPart(m, h.door, h.tint.door))
  m.frame = prev
}
export function architecture(m, h, cut, inside, level, quadrant, { walls, doorPart }) {
  const stairs = h.plans[0].stair
  const upper = layout(h.plans[1]).cells
  const color = h.tint.wall || walls[h.wall],
    trim = h.wall === 1 ? '#414a47' : wood
  const cap = h.tint.roof || roofs[h.roof]
  function scaled(sx, sy, sz, build) {
    const prev = m.frame
    m.frame = prev.clone().scale(new Vector3(sx, sy, sz))
    build()
    m.frame = prev
  }
  for (const [i, p] of h.plans.entries()) {
    if (cut && !inside && i > level) continue
    const { cells, segments } = layout(p)
    const floors = rectangles(i && cut ? stairOpening(cells, stairs) : cells)
    const far = cut && !inside && level === i && farWalls(p, quadrant)
    m.at(0, i * storey, 0, 0, () => {
      for (const { x, z, w, d } of floors) {
        if (!i) m.shadow(x, 0, z, w + 1.6, d + 1.4)
        m.box(trim, x, 0.035, z, w + 0.09, 0.07, d + 0.09)
        if (h.floor != null) m.finish('floor', h.floor, h.tint.floor, x, 0.092, z, w, 0.06, d)
        else
          for (let j = 0; j < d * 4; j++)
            m.box(j % 2 ? '#e6ae75' : '#efbd87', x, 0.09, z - d / 2 + 0.125 + j * 0.25, w, 0.06, 0.245)
      }
      if (inside)
        for (const { x, z, w, d } of rectangles(i ? cells : stairOpening(cells, stairs)))
          m.box(white, x, 2.91, z, w, 0.06, d)
      if (i === 0 && cut && stairs) {
        const { x, z } = stairPoint(stairs, 0)
        m.pick = 'stair'
        m.at(x, 0.12, z, Math.atan2(-stairs.dx, -stairs.dz), () => {
          const rise = storey / 12,
            run = 2.5 / 12
          for (let n = 0; n < 12; n++) {
            const y = (n + 1) * rise,
              z = -(n + 0.5) * run
            m.box('#ab683d', 0, y / 2, z, 0.96, y, run)
            m.round(n % 2 ? '#c98a4c' : '#fbe3b8', 0, y - 0.022, z, 1, 0.051, run + 0.024)
            if (n % 3 === 0 || n === 11)
              for (const side of [-1, 1]) m.box(trim, side * 0.47, y + 0.34, z, 0.05, 0.74, 0.05)
          }
          for (const side of [-1, 1])
            m.box(
              wood,
              side * 0.47,
              storey / 2 + 0.82,
              -1.25,
              0.082,
              0.082,
              Math.hypot(storey, 2.5),
              0,
              Math.atan2(storey, 2.5),
            )
        })
      }
      for (const { id, x, z, v, normal, type, len } of segments) {
        const low = far && !far.has(id)
        const angle = v ? (normal < 0 ? -pi / 2 : pi / 2) : normal < 0 ? pi : 0
        m.at(x, 0.12, z, angle, () => {
          const height = low ? 0.64 : 2.82
          function panel(y, size) {
            if (size <= 0) return
            m.box(color, 0, y, 0, len + 0.018, size, 0.145)
            for (const side of [-1, 1]) {
              const outer = side === 1 && normal !== 0
              const key = outer ? (i === 1 && h.upperFacade != null ? 'upperFacade' : 'facade') : 'paper'
              if (h[key] >= 0 && (outer || cut))
                m.finish(
                  outer ? 'facade' : 'paper',
                  h[key],
                  h.tint[key],
                  0,
                  y,
                  side * 0.081,
                  len,
                  size,
                  0.02,
                )
            }
          }
          m.pick =
            type === 'window'
              ? 'windows:' + i + ':' + id
              : type === 'door'
                ? 'doors:' + i + ':' + id
                : 'wall:' + i
          if (type === 'window' && !low) {
            const size = h.window === 1 ? 2.22 : 1.46,
              y = h.window === 1 ? 1.4 : 1.48
            if (normal && !inside) windowTrim(m, h, len, y, size, i + ':' + id)
            const sill = y - size / 2,
              top = y + size / 2
            panel(sill / 2, sill)
            panel((height + top) / 2, height - top)
            m.at(0, y, 0, 0, () => sash(m, h, len, size))
            m.box(trim, 0, 0.09, 0, len, 0.18, 0.186)
            m.box(trim, 0, height - 0.04, 0, len, 0.086, 0.192)
          } else if (type !== 'door') {
            panel(height / 2, height)
            m.box(trim, 0, 0.09, 0, len + 0.035, 0.18, 0.186)
            m.box(low ? '#be9362' : trim, 0, height - 0.04, 0, len + 0.04, 0.086, 0.192)
            if (type === 'wall') {
              for (const a of [-1, 1])
                m.box(normal ? trim : wood, (a * len) / 2, height / 2, 0, 0.115, height, 0.19)
              if (!cut && h.wall === 1 && len >= 1.5)
                for (let n = 0; n < 4; n++)
                  m.box('#b67d51', -len / 2 + 0.18 + n * 0.12, 1.39, 0.12, 0.068, 2.72, 0.09)
            } else {
              m.at(0, height + 0.24, 0, 0, () => sash(m, h, len, 0.5))
            }
          } else {
            if (!low) panel(2.53, 0.58)
            for (const side of [-1, 1]) m.box(trim, side * 0.475, height * 0.5, 0, 0.089, height, 0.225)
            if (!low) m.box(trim, 0, 2.23, 0, 1.07, 0.14, 0.24)
            if (!low && !inside && normal) {
              insetDoor(m, h, 0.92, doorPart)
              entrance(m, h, 0.699)
            } else {
              m.box('#dc9d5e', 0, 0.025, 0, 1, 0.05, 0.28)
              if (inside || low)
                m.leaf(
                  -0.427,
                  0.87,
                  -pi * 0.46,
                  () => {
                    m.box(
                      h.tint.door || '#ad7147',
                      0.435,
                      low ? 0.31 : 1.06,
                      0,
                      0.87,
                      low ? 0.62 : 2.12,
                      0.074,
                    )
                    for (const side of [-1, 1])
                      m.ball('#ffcd58', 0.76, low ? 0.48 : 1, side * 0.071, 0.096, 0.096, 0.096)
                  },
                  { ajar: true },
                )
            }
          }
        })
      }
      m.pick = undefined
      if (!cut || (cut && !inside && i < level)) {
        m.pick = 'roof'
        const top = i === 1 || !upper.size
        for (const { x, z, w, d } of rectangles(i ? cells : stairOpening(cells, stairs))) {
          m.box('#484637', x, 2.899, z, w + 0.15, 0.102, d + 0.15)
          m.box(cap, x, 2.965, z, w + 0.16, 0.09, d + 0.16)
          if (top && h.roof === 1 && !h.plain && w >= 4 && d >= 3.4) {
            m.pick = 'deck'
            m.at(x, 2.68, z, 0, () => scaled(w / 7, 1, d / 5.55, () => roof(m, h.roof, h.tint.roof)))
            m.pick = 'roof'
          }
        }
        if (top && h.roof !== 1) m.at(0, 3, 0, 0, () => roofOver(m, h.roof, h.tint.roof, cells))
        for (const { x, z, v, normal, len } of segments) {
          if (!normal) continue
          if (!top && h.rail !== 2) {
            for (let j = 0; j < len * 2; j++) {
              const d = j * 0.5 - len / 2 + 0.25
              const u = x + (v ? 0 : d),
                b = z + (v ? d : 0)
              if (
                onFloor(h.plans[1], u - (v ? normal * 0.25 : 0), b - (v ? 0 : normal * 0.25)) ||
                onFloor(h.plans[1], u + (v ? normal * 0.25 : 0), b + (v ? 0 : normal * 0.25))
              )
                continue
              m.at(u, 3.2, b, v ? pi / 2 : 0, () => {
                m.pick = 'rail'
                m.box(trim, 0, 0.617, 0, 0.505, 0.054, 0.063)
                m.box(trim, 0, 0.081, 0, 0.505, 0.035, 0.043)
                m.box(trim, -0.23, 0.315, 0, 0.042, 0.641, 0.042)
                if (j === len * 2 - 1) m.box(trim, 0.23, 0.315, 0, 0.042, 0.641, 0.042)
                if (h.wall === 1) {
                  m.box('#96c6c5', 0, 0.19, 0, 0.454, 0.189, 0.029)
                  if (j % 4 < 2 && len >= 2 && !h.rail) {
                    m.pick = 'planter'
                    m.box('#465354', 0, 0.067, normal * (v ? 0.29 : -0.29), 0.51, 0.39, 0.38)
                    for (let n = 0; n < 2; n++)
                      m.ball(
                        n ? '#8bbc40' : '#589545',
                        n * 0.24 - 0.13,
                        0.297,
                        normal * (v ? 0.29 : -0.29),
                        0.44,
                        0.406,
                        0.425,
                      )
                  }
                } else for (const a of [-0.068, 0.096]) m.box(wood, a, 0.31, 0, 0.036, 0.564, 0.036)
              })
            }
          }
          m.pick = 'roof'
          m.at(x, 3.04, z, v ? pi / 2 : 0, () => {
            m.box(cap, 0, 0, 0, len + 0.24, 0.21, 0.24)
            if (!top || h.roof === 1) m.box(white, 0, 0.145, 0, len + 0.25, 0.09, 0.255)
          })
        }
        m.pick = undefined
      }
    })
  }
}
