import { entrance, windowTrim } from './exterior.js'
import { Matrix4, Vector3 } from 'three'
import {
  finishAt,
  lookOf,
  isWide,
  wideDoors,
  mates,
  roomsOf,
  farWalls,
  onFloor,
  cellar,
  over,
  planAt,
  stairPoint,
  under,
  stairOpening,
  storey,
  layout,
  rectangles,
} from './plan.js'
import { roof, roofOver, roofs } from './roof.js'
import { white, wood, pi } from './shapes.js'
import { lattice, paperDoor, paperWindow, timber, wallTimber } from './korean.js'
import { deck, drawWalls, grey, stretches, veranda, holeFor } from './walls.js'
import { rough } from './patterns.js'

export const frames = [
  '#8b4928',
  '#333f45',
  '#fdfcf8',
  '#7a5436',
  '#a9713f',
  '#5f4030',
  '#6f8f86',
  '#8b5a34',
  '#7a5436',
  ...Array(5).fill('#30383b'),
]

// One clear pane in a thin frame. Pieces side by side are parted by a slim post only.
function clearWindow(m, i, c, width, height, joined, low) {
  // The long low one stands out from the wall like a box.
  const out = i === 13 && !low ? 0.42 : 0.2,
    bar = i === 13 ? 0.075 : 0.055,
    z = (out - 0.2) / 2
  for (const side of [-1, 1]) m.box(c, 0, (side * (height - bar)) / 2, z, width, bar, out)
  for (const [n, side] of [-1, 1].entries())
    if (joined[n]) m.box(c, side * (width / 2 - 0.0125), 0, 0, 0.025, height, 0.08)
    else m.box(c, (side * (width - bar)) / 2, 0, z, bar, height, out)
  m.shape('glass', '#ffffff', 0, 0, 0, width, height - bar, 0.022)
}
// A window as it is built: a casing against the wall on both sides, a sill, the frame, and glass
// set back between them. Windows side by side (`joined`, left and right) make one wide window.
export function sash(m, h, width, height, round = false, joined = [false, false], low = false) {
  const i = h.window
  const color = h.tint.window || frames[i],
    bars = h.tint.bars || ([0, 5].includes(i) ? white : color)
  if (i === 8) return paperWindow(m, color, width, height, joined, h.bare && !low)
  if (i > 8) return clearWindow(m, i, color, width, height, joined, low)
  if (round) {
    m.shape('pane', '#ffffff', 0, 0, 0, 0.92, 0.92, 0.026)
    m.shape('ring', color, 0, 0, 0, 1.06, 1.06, 2.6)
    if (h.bare) return
    m.box(bars, 0, 0, 0, 0.05, 0.86, 0.07)
    m.box(bars, 0, 0, 0, 0.86, 0.05, 0.07)
    return
  }
  const slim = i === 1
  const bar = slim ? 0.05 : 0.065,
    trim = slim ? 0.05 : 0.085
  const ends = joined.map((on) => (on ? 0 : bar)),
    glassW = width - ends[0] - ends[1],
    glassH = height - 2 * bar,
    middle = (ends[0] - ends[1]) / 2
  // A piece as wide as the window, reaching past its free ends.
  const across = (c, y, z, past, tall, deep) => {
    const [a, b] = joined.map((on) => (on ? 0 : past))
    m.box(c, (b - a) / 2, y, z, width + a + b, tall, deep)
  }
  for (const [n, side] of [-1, 1].entries()) {
    across(color, (side * (height - bar)) / 2, 0, 0, bar, 0.2)
    if (joined[n]) continue
    m.box(color, (side * (width - bar)) / 2, 0, 0, bar, height, 0.2)
  }
  if (!low)
    for (const face of [-1, 1]) {
      // Casings of two shapes may meet, and then one lies over the other.
      const z = face * (0.108 + i * 0.001)
      for (const [n, side] of [-1, 1].entries())
        if (!joined[n]) m.box(color, side * (width / 2 + trim / 2 - 0.012), 0, z, trim, height, 0.045)
      across(color, height / 2 + trim / 2 - 0.012, z, trim - 0.012, trim, 0.05)
      if (slim) across(color, -height / 2 - trim / 2 + 0.012, z, trim - 0.012, trim, 0.05)
      // The sill stands out enough to throw a shadow.
      else across(color, -height / 2 - 0.02, face * 0.15, trim + 0.03, 0.06, 0.16)
    }
  // The Korean window has paper in it.
  if (i === 3) lattice(m, bars, middle, 0, 0, glassW, glassH, h.bare || low)
  else m.shape('glass', '#ffffff', middle, 0, 0, glassW, glassH, 0.022)
  if (h.bare) return
  // Where two windows meet, each has half of the post.
  for (const [n, side] of [-1, 1].entries())
    if (joined[n]) m.box(bars, side * (width / 2 - 0.0125), 0, 0, 0.025, glassH, 0.09)
  if (i === 3) return
  if (i === 2) {
    // Two leaves that slide past each other
    for (const [n, side] of [-1, 1].entries()) {
      const w = glassW / 2 + 0.025,
        x = middle + (side * (glassW - w)) / 2,
        z = side * 0.026
      for (const d of [-1, 1]) {
        m.box(bars, x + (d * (w - 0.045)) / 2, 0, z, 0.045, glassH, 0.05)
        m.box(bars, x, (d * (glassH - 0.045)) / 2, z, w, 0.045, 0.05)
      }
      if (n) m.box('#9aa3a6', x - w / 2 + 0.022, 0, z + 0.03, 0.016, 0.16, 0.016)
    }
    return
  }
  const n = i === 4 ? 5 : 2
  const wide = slim ? 0.03 : 0.038
  for (let j = 1; j < n; j++) m.box(bars, middle + glassW * (j / n - 0.5), 0, 0, wide, glassH, 0.07)
  if (slim) return m.box(bars, middle, height * 0.28, 0, glassW, wide, 0.072)
  const rows = 2
  for (let j = 1; j < rows; j++) m.box(bars, middle, height * (j / rows - 0.5), 0, glassW, wide, 0.072)
}
// The door stands in the wall, so it is only as deep as that.
export function insetDoor(m, h, width, doorPart, top = 2.26) {
  const prev = m.frame
  m.frame = prev.clone().scale(new Vector3(1, 1, 0.32))
  m.at(0, 0, -0.06, 0, () => doorPart(m, h.door, h.tint.door, width, top))
  m.frame = prev
}
// One piece of a door as wide as a car: slatted boards, or glass in a dark frame. `ends` tells on
// which sides the door stops.
export function wideDoor(m, h, height, ends) {
  const glazed = h.door === 9,
    c = h.tint.door || (glazed ? '#3b474c' : '#e9ebe6')
  if (glazed) {
    m.shape('glass', '#ffffff', 0, height / 2, 0, 1, height, 0.022)
    for (const y of [0.05, height - 0.04]) m.box(c, 0, y, 0, 1, 0.09, 0.09)
    for (const [n, side] of [-1, 1].entries())
      m.box(
        c,
        side * (0.5 - (ends[n] ? 0.03 : 0.0125)),
        height / 2,
        0,
        ends[n] ? 0.06 : 0.025,
        height,
        0.09,
      )
    return
  }
  const rows = Math.max(1, Math.round(height / 0.45)),
    tall = height / rows
  m.box(c, 0, height / 2, 0, 1, height, 0.07)
  for (let k = 0; k < rows; k++)
    for (const side of [-1, 1]) m.box(c, 0, (k + 0.5) * tall, side * 0.038, 1, tall - 0.028, 0.026)
  if (height < 1.5) return
  // A row of small panes near the top.
  for (const x of [-0.25, 0.25])
    for (const side of [-1, 1])
      m.box('#a9cdd3', x, height - tall * 1.5, side * 0.053, 0.38, tall * 0.56, 0.012)
}
export function architecture(m, h, cut, level, quadrant, { walls, doorPart, peek }) {
  const color = h.raw ? grey : h.tint.wall || walls[h.wall],
    trim = h.wall === 1 ? '#414a47' : [3, 4, 8].includes(h.wall) ? timber : wood
  // Under tiles or thatch the beams show.
  const cap = h.roof === 3 || h.roof === 4 ? timber : h.tint.roof || roofs[h.roof]
  function scaled(sx, sy, sz, build) {
    const prev = m.frame
    m.frame = prev.clone().scale(new Vector3(sx, sy, sz))
    build()
    m.frame = prev
  }
  for (const [i, p] of h.plans.entries()) {
    const deep = i === cellar
    // Seen from above, a cellar shows down its stair. While it is furnished it stands there alone.
    if (deep ? !(cut ? level === cellar || p.stair : peek) : cut && (level === cellar || i > level))
      continue
    const above = deep ? null : planAt(h.plans, over(i)),
      stairs = deep ? null : planAt(h.plans, under(i)).stair
    const { cells, segments } = layout(p)
    const top = !!above && !above.edges.length
    // Without a roof the rooms lie open to the sky.
    const open = !!h.roofless && top
    // A flat roof lies behind the walls, which go on up a little.
    const flat = h.roof === 8 && top && !open
    // The rooms as they show through the windows and an open front door.
    const seen = !!peek
    // The deck of a roof terrace reaches down into the rooms below it.
    const lid = deep ? 2.79 : top && !open && h.roof === 1 && !h.plain ? 2.56 : 2.88
    const holed = (at) => (cut || peek || (i && h.roofless) ? stairOpening(at, stairs) : at)
    const floors = rectangles(holed(cells))
    const far = cut && level === i && farWalls(p, quadrant)
    m.at(0, !deep ? i * storey : cut && level === cellar ? 0 : -storey - 0.02, 0, 0, () => {
      const laid = finishAt(h, i, 'floor')
      for (const { x, z, w, d } of floors) {
        if (!i) m.shadow(x, 0, z, w + 1.6, d + 1.4)
        // A Korean house stands on a low bed of stone.
        if (!i && !stairs && [3, 4, 8].includes(h.wall))
          m.box('#bdb5a8', x, 0.03, z, w + 0.56, 0.09, d + 0.56)
        m.box(h.framed ? trim : color, x, 0.035, z, w + 0.09, 0.07, d + 0.09)
      }
      if (!i && stairs && [3, 4, 8].includes(h.wall))
        for (const { x, z, v, normal, len } of segments)
          if (normal)
            m.box(
              '#bdb5a8',
              x + (v ? normal * 0.14 : 0),
              0.03,
              z + (v ? 0 : normal * 0.14),
              v ? 0.28 : len + 0.56,
              0.09,
              v ? len + 0.56 : 0.28,
            )
      for (const room of h.rooms ? roomsOf(p) : [cells]) {
        const [cell] = room
        const { i: kind, c } = laid(cell)
        const covered = holed(room)
        // The plain floor is the oak one in a lighter shade.
        for (const { x, z, w, d } of rectangles(covered))
          m.ground(
            'floor',
            ...(kind >= 0 ? [kind, c] : h.raw ? [rough, null] : [0, '#f2c691']),
            x,
            0.122,
            z,
            w,
            d,
          )
      }
      // A ceiling shows from inside, and from above where there is no roof over it.
      if (seen || (open && !cut)) {
        const over = finishAt(h, i, 'ceiling')
        for (const room of h.rooms ? roomsOf(p) : [cells]) {
          const [cell] = room
          const { i: kind, c } = over(cell)
          if (!(kind >= 0) && (open || !seen)) continue
          for (const { x, z, w, d } of rectangles(stairOpening(room, p.stair))) {
            if (kind >= 0) m.ground('ceiling', kind, c, x, lid, z, w, d, true)
            else m.ground('ceiling', ...(h.raw ? [rough, null] : [10, '#fffdf6']), x, lid, z, w, d, true)
            // Rafters are more than a picture.
            if (kind === 3 || kind === 4)
              for (let u = x - w / 2 + 0.35; u < x + w / 2; u += 0.7)
                m.box(kind === 3 ? '#8a5a36' : '#e9dfcd', u, seen ? lid - 0.07 : 2.94, z, 0.13, 0.15, d)
          }
        }
      }
      if ((cut || h.roofless || peek) && p.stair) {
        const { x, z } = stairPoint(p.stair, 0)
        m.pick = 'stair:' + i
        m.at(x, 0.12, z, Math.atan2(-p.stair.dx, -p.stair.dz), () => {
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
          papered: cut || open || seen,
          parapet: flat && !cut ? 0.4 : 0,
          cut,
          capped: open || (cut && i === level),
        },
      )
      const sides = i ? [] : veranda(h)
      // Doors on the veranda stand as high as its boards.
      const rise = deck.top - 0.12
      const raised = new Set(sides.flatMap((run) => run.doors.map((d) => d.id)))
      if (h.wall === 8 && !deep)
        for (const run of stretches(
          segments.filter((s) => s.normal),
          ({ id }) => far && !far.has(id),
        )) {
          const { v, normal, at, from, to, pieces, low } = run
          const middle = (from + to) / 2,
            along = v ? -normal : normal,
            local = (u) => (u - middle) * along
          const own = sides.find(
            (s) => s.v === v && s.at === at && s.normal === normal && s.from <= from && s.to >= to,
          )
          const openings = pieces.filter((s) => s.type !== 'wall')
          // Posts about two metres apart, where the wall is whole.
          const posts = [from, to]
          for (let u = from + 1, last = from; u < to - 0.6; u += 0.5)
            if (u - last > 1.4 && !openings.some((s) => u > s.from - 0.05 && u < s.to + 0.05)) {
              posts.push(u)
              last = u
            }
          m.pick = 'wall:' + i
          m.at(v ? at : middle, 0, v ? middle : at, v ? (normal * pi) / 2 : normal > 0 ? 0 : pi, () =>
            wallTimber(m, h.tint.wall, -(to - from) / 2, (to - from) / 2, {
              posts: posts.map(local),
              spans: (own?.spans ?? []).map(([a, b]) => [local(a), local(b)].sort((p, q) => p - q)),
              doors: (own?.doors ?? []).map((d) => local(d.v ? d.z : d.x)),
              outer: top && !h.roofless && !flat && h.roof !== 1,
              low,
              deck,
            }),
          )
        }
      const beside = (one, step) =>
        segments.some(
          (o) =>
            o.type === 'window' &&
            holeFor(h, i, o.id).height === holeFor(h, i, one.id).height &&
            o.v === one.v &&
            o.normal === one.normal &&
            Math.abs(o.x - one.x - (one.v ? 0 : step)) < 0.01 &&
            Math.abs(o.z - one.z - (one.v ? step : 0)) < 0.01 &&
            !!(far && !far.has(o.id)) === !!(far && !far.has(one.id)),
        )
      for (const segment of segments) {
        const { id, x, z, v, normal, type, len } = segment
        if (type === 'wall') continue
        const low = far && !far.has(id)
        const angle = v ? (normal < 0 ? -pi / 2 : pi / 2) : normal < 0 ? pi : 0
        const own = lookOf(h, i, id)
        m.at(x, 0.12, z, angle, () => {
          const height = low ? 0.64 : 2.82
          m.pick = (type === 'window' ? 'windows:' : 'doors:') + i + ':' + id
          if (type === 'window') {
            const { y, height: size, round } = holeFor(h, i, id)
            // Which way along the wall is this window's own right hand
            const right = v === normal < 0 ? len : -len
            const joined = round ? [false, false] : [beside(segment, -right), beside(segment, right)]
            if (low)
              return m.at(0, height + 0.24, 0, 0, () => sash(m, own, len, 0.5, false, joined, true))
            if (normal) windowTrim(m, own, len, y - 0.12, size, i + ':' + id, joined)
            m.at(0, y - 0.12, 0, 0, () => sash(m, own, len, size, round, joined))
          } else {
            // The frame goes no higher than the door itself.
            const jamb = low ? height : 2.24
            if (own.door === 10)
              return paperDoor(m, own.tint.door, {
                low,
                front: !!normal && !low,
                step: !i && !!normal && !raised.has(id),
                sill: raised.has(id) ? rise : undefined,
                pockets: [-1, 1].map((side) =>
                  [0.6, 0.85].every((far) => {
                    const u = x + side * far * Math.cos(angle),
                      w = z - side * far * Math.sin(angle)
                    return segments.some(
                      (o) =>
                        o.v === v &&
                        Math.abs(v ? o.x - x : o.z - z) < 0.01 &&
                        Math.abs(v ? o.z - w : o.x - u) <= o.len / 2 + 0.01,
                    )
                  }),
                ),
              })
            if (wideDoors.includes(own.door)) {
              const all = mates(p, id),
                at = all.indexOf(id),
                // The porch belongs over the front door, not over the garage.
                onlyWide = p.doors.every((d) => isWide(p, d))
              // Seen along the wall, the first piece lies to the left or to the right.
              const turned = v === normal < 0
              const ends = [at === 0, at === all.length - 1]
              if (!turned) ends.reverse()
              for (const [n, side] of [-1, 1].entries())
                if (ends[n]) m.box(trim, side * 0.475, jamb / 2, 0, 0.089, jamb, 0.225)
              if (!low) m.box(trim, 0, 2.23, 0, 1 + (ends[0] || ends[1] ? 0.07 : 0), 0.14, 0.24)
              m.box('#8d918c', 0, 0.02, 0, 1, 0.04, 0.24)
              m.leaf(-0.5, 1, -pi * 0.46, () =>
                m.at(0.5, 0, 0, 0, () => wideDoor(m, own, low ? 0.6 : 2.16, ends)),
              )
              if (!low && normal && at === Math.floor(all.length / 2))
                entrance(m, onlyWide ? h : { ...h, porch: -1 }, all.length / 2 + 0.2)
              return
            }
            for (const side of [-1, 1]) m.box(trim, side * 0.475, jamb / 2, 0, 0.089, jamb, 0.225)
            if (!low) m.box(trim, 0, 2.23, 0, 1.07, 0.14, 0.24)
            if (raised.has(id) && !low) {
              m.box(trim, 0, rise / 2, 0, 1, rise, 0.17)
              m.frame = m.frame.clone().multiply(new Matrix4().makeTranslation(0, rise, 0))
              if (!normal) m.frame.scale(new Vector3(1, (2.24 - rise) / 2.24, 1))
            }
            if (!low && normal) {
              insetDoor(m, own, 0.92, doorPart, raised.has(id) ? 2.26 - rise : 2.26)
              entrance(m, h, 0.699)
            } else {
              m.box('#dc9d5e', 0, 0.025, 0, 1, 0.05, 0.28)
              if (low || seen)
                m.leaf(
                  -0.427,
                  0.87,
                  -pi * 0.46,
                  () => {
                    m.box(
                      own.tint.door || '#ad7147',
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
      if (deep) {
        // What the ground rests on.
        if (!cut)
          for (const { x, z, w, d } of rectangles(stairOpening(cells, p.stair)))
            m.box('#8f8c86', x, 2.86, z, w, 0.09, d)
      } else if (!open && (!cut || i < level)) {
        // The slab over the ground floor is no roof of its own.
        const slab = top ? 'roof' : undefined
        m.pick = slab
        for (const { x, z, w, d } of rectangles(stairOpening(cells, p.stair))) {
          if (flat) m.box('#b5b2a9', x, 2.95, z, w, 0.07, d)
          else if (top || h.framed) {
            m.box('#484637', x, 2.899, z, w + 0.15, 0.102, d + 0.15)
            m.box(cap, x, 2.965, z, w + 0.16, 0.09, d + 0.16)
          } else m.box(cap, x, 2.94, z, w + 0.1, 0.13, d + 0.1)
          if (top && h.roof === 1 && !h.plain && w >= 4 && d >= 3.4) {
            m.pick = 'deck'
            m.at(x, 2.68, z, 0, () => scaled(w / 7, 1, d / 5.55, () => roof(m, h.roof, h.tint.roof)))
            m.pick = 'roof'
          }
        }
        if (top && h.roof !== 1 && !flat) m.at(0, 3, 0, 0, () => roofOver(m, h.roof, h.tint.roof, cells))
        for (const { x, z, v, normal, len } of segments) {
          if (!normal) continue
          if (!top && h.rail !== 2) {
            for (let j = 0; j < len * 2; j++) {
              const d = j * 0.5 - len / 2 + 0.25
              const u = x + (v ? 0 : d),
                b = z + (v ? d : 0)
              if (
                onFloor(above, u - (v ? normal * 0.25 : 0), b - (v ? 0 : normal * 0.25)) ||
                onFloor(above, u + (v ? normal * 0.25 : 0), b + (v ? 0 : normal * 0.25))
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
          if (flat) m.box(cap, x, storey + 0.43, z, v ? 0.22 : len + 0.22, 0.06, v ? len + 0.22 : 0.22)
          else if (top || h.framed)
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
