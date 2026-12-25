import { entrance, windowTrim } from './exterior.js'
import { Vector3 } from 'three'
import {
  finishAt,
  roomsOf,
  farWalls,
  onFloor,
  stairPoint,
  stairOpening,
  storey,
  layout,
  rectangles,
} from './plan.js'
import { roof, roofOver, roofs } from './roof.js'
import { white, wood, pi } from './shapes.js'
import { drawWalls, stretches, windowHole } from './walls.js'

export const frames = [
  '#8b4928',
  '#445660',
  '#f2eee1',
  '#82412a',
  '#9f6237',
  '#744632',
  '#faf8cd',
  '#fff2db',
]

// Both faces share recessed glass between the wall segments.
export function sash(m, h, width, height, round = false) {
  const i = h.window
  const color = h.tint.window || frames[i],
    bars = h.tint.bars || ([0, 5].includes(i) ? white : color)
  if (round) {
    m.shape('pane', '#ffffff', 0, 0, 0, 0.92, 0.92, 0.026)
    m.shape('ring', h.tint.window || '#8b5a34', 0, 0, 0, 1.06, 1.06, 2)
    if (h.bare) return
    m.box(bars, 0, 0, 0, 0.056, 0.86, 0.075)
    m.box(bars, 0, 0, 0, 0.86, 0.056, 0.075)
    return
  }
  const bar = i === 1 ? 0.055 : 0.075
  const glassH = height - 2 * bar,
    glassW = width - 2 * bar
  for (const d of [-1, 1]) {
    m.box(color, (d * (width - bar)) / 2, 0, 0, bar, height, 0.175)
    m.box(color, 0, (d * (height - bar)) / 2, 0, width, bar, 0.175)
  }
  m.shape('glass', '#ffffff', 0, 0, 0, glassW, glassH, 0.026)
  if (h.bare) return
  const n = i === 3 ? 4 : i === 4 ? 5 : i === 2 ? 3 : 2
  for (let j = 1; j < n; j++)
    m.box(bars, width * (j / n - 0.5), 0, 0, i === 1 ? 0.032 : 0.044, glassH, 0.075)
  if (i !== 1 && i !== 2) {
    const rows = i === 3 ? 4 : 2
    for (let j = 1; j < rows; j++) m.box(bars, 0, height * (j / rows - 0.5), 0, glassW, 0.05, 0.076)
  }
  if (i === 1) m.box(bars, 0, height * 0.28, 0, glassW, 0.038, 0.08)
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
    const top = i === 1 || !upper.size
    // Without a roof the rooms lie open to the sky.
    const open = !!h.roofless && top
    const floors = rectangles(i && (cut || h.roofless) ? stairOpening(cells, stairs) : cells)
    const far = cut && !inside && !h.lid && level === i && farWalls(p, quadrant)
    m.at(0, i * storey, 0, 0, () => {
      const laid = finishAt(h, i, 'floor')
      for (const { x, z, w, d } of floors) {
        if (!i) m.shadow(x, 0, z, w + 1.6, d + 1.4)
        m.box(h.framed ? trim : color, x, 0.035, z, w + 0.09, 0.07, d + 0.09)
      }
      for (const room of h.rooms ? roomsOf(p) : [cells]) {
        const [cell] = room
        const { i: kind, c } = laid(cell)
        const covered = i && (cut || h.roofless) ? stairOpening(room, stairs) : room
        // The plain floor is the oak one in a lighter shade.
        for (const { x, z, w, d } of rectangles(covered))
          m.ground('floor', kind >= 0 ? kind : 0, kind >= 0 ? c : '#f2c691', x, 0.122, z, w, d)
      }
      // A ceiling shows from inside, while it is being chosen, and where there is no roof above it.
      const lid = h.lid && cut && level === i
      if (inside || lid || (open && !cut)) {
        const over = finishAt(h, i, 'ceiling')
        for (const room of h.rooms ? roomsOf(p) : [cells]) {
          const [cell] = room
          const { i: kind, c } = over(cell)
          if (!(kind >= 0) && (open || !inside)) continue
          for (const { x, z, w, d } of rectangles(i ? room : stairOpening(room, stairs))) {
            if (kind >= 0) m.ground('ceiling', kind, c, x, 2.88, z, w, d, true)
            else m.box(white, x, 2.91, z, w, 0.06, d)
            // Rafters are more than a picture.
            if (kind === 3 || kind === 4)
              for (let u = x - w / 2 + 0.35; u < x + w / 2; u += 0.7)
                m.box(kind === 3 ? '#8a5a36' : '#e9dfcd', u, inside ? 2.81 : 2.94, z, 0.13, 0.15, d)
          }
        }
      }
      if (i === 0 && (cut || h.roofless) && stairs) {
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
      drawWalls(
        m,
        stretches(segments, ({ id }) => far && !far.has(id)),
        {
          h,
          paper: finishAt(h, i, 'paper'),
          floor: i,
          color,
          trim,
          papered: cut || open,
          cut,
          capped: open || (cut && i === level),
        },
      )
      for (const { id, x, z, v, normal, type, len } of segments) {
        if (type === 'wall') continue
        const low = far && !far.has(id)
        const angle = v ? (normal < 0 ? -pi / 2 : pi / 2) : normal < 0 ? pi : 0
        m.at(x, 0.12, z, angle, () => {
          const height = low ? 0.64 : 2.82
          m.pick = (type === 'window' ? 'windows:' : 'doors:') + i + ':' + id
          if (type === 'window') {
            const { y, height: size, round } = windowHole(h.window)
            if (low) return m.at(0, height + 0.24, 0, 0, () => sash(m, h, len, 0.5))
            if (normal && !inside) windowTrim(m, h, len, y - 0.12, size, i + ':' + id)
            m.at(0, y - 0.12, 0, 0, () => sash(m, h, len, size, round))
          } else {
            // The frame goes no higher than the door itself.
            const jamb = low ? height : 2.24
            for (const side of [-1, 1]) m.box(trim, side * 0.475, jamb / 2, 0, 0.089, jamb, 0.225)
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
      if (!open && (!cut || (!inside && i < level))) {
        // The slab over the ground floor is no roof of its own.
        const slab = top ? 'roof' : undefined
        m.pick = slab
        for (const { x, z, w, d } of rectangles(i ? cells : stairOpening(cells, stairs))) {
          if (top || h.framed) {
            m.box('#484637', x, 2.899, z, w + 0.15, 0.102, d + 0.15)
            m.box(cap, x, 2.965, z, w + 0.16, 0.09, d + 0.16)
          } else m.box(cap, x, 2.94, z, w + 0.1, 0.13, d + 0.1)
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
          m.pick = slab
          if (top || h.framed)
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
