import { edge as cellAt, isWide, layout, lookOf, nextEdge, storey } from './plan.js'
import { rough } from './patterns.js'

// The walls of one floor, drawn as whole stretches with holes left for the windows and doors,
// so that nothing shows where one piece would meet the next and a pattern runs on unbroken.
const half = 0.0725
const wood = '#975033'
const { PI: pi } = Math
export const patterned = [2, 5, 6, 7]
export const grey = '#aeaca6'
// The boards of the veranda lie this high, and reach this far from the wall.
export const deck = { top: 0.56, deep: 0.95 }
const doorTop = 2.36
// Where the hole for a window lies, above the ground of its storey. On the Korean wall those that
// come down to the floor end at the boards of the veranda.
const holes = {
  1: [0.41, 2.63],
  7: [1.1, 2.1],
  8: [0.36, doorTop],
  10: [0.2, 2.66],
  11: [0.2, 2.66],
  12: [0.72, 2.5],
  13: [1.42, 2.3],
}
export function windowHole(style, raised = false) {
  const [low, high] = holes[style] ?? [0.87, 2.33]
  const from = raised ? Math.max(low, deck.top) : low
  return { y: (from + high) / 2, height: high - from, ...(style === 7 && { round: true }) }
}
export const holeFor = (h, level, id) => windowHole(lookOf(h, level, id).window, h.wall === 8 && !level)

// Pieces that follow each other in one line and face the same way.
export function stretches(segments, isLow) {
  const runs = []
  const sorted = segments
    .map((s) => {
      const u = s.v ? s.z : s.x
      return { ...s, from: u - s.len / 2, to: u + s.len / 2, at: s.v ? s.x : s.z, low: !!isLow(s) }
    })
    .sort((a, b) => a.v - b.v || a.at - b.at || a.from - b.from)
  for (const s of sorted) {
    const run = runs.at(-1)
    const follows =
      run && run.v === s.v && run.at === s.at && run.normal === s.normal && run.low === s.low
    if (follows && Math.abs(run.to - s.from) < 0.01) {
      run.to = s.to
      run.pieces.push(s)
    } else
      runs.push({ v: s.v, at: s.at, normal: s.normal, low: s.low, from: s.from, to: s.to, pieces: [s] })
  }
  // An end is a corner, runs into another wall, carries on in the same line, or stands free.
  for (const run of runs)
    run.ends = [run.from, run.to].map((u) => {
      const inLine = runs.some(
        (r) => r !== run && r.v === run.v && r.at === run.at && (r.from === u || r.to === u),
      )
      if (inLine) return 'on'
      const across = runs.some((r) => r.v !== run.v && r.at === u && r.from <= run.at && r.to >= run.at)
      return across ? 'corner' : 'free'
    })
  return runs
}

// The veranda of the Korean wall: a deck along the side towards the street and along every side with
// a door. It runs on before the doors, and stops only for a garage. How high and how deep it is:
const verandas = new WeakMap()
export function veranda(h) {
  if (h.wall !== 8 || !h.plans) return []
  const [p] = h.plans
  if (!verandas.has(p))
    verandas.set(
      p,
      stretches(
        layout(p).segments.filter((s) => s.normal),
        () => false,
      ).flatMap((run) => {
        const doors = run.pieces.filter((s) => s.type === 'door' && !isWide(p, s.id))
        if (!doors.length && (run.v || run.normal < 0)) return []
        const spans = []
        let start = run.from
        for (const s of [...run.pieces.filter((s) => s.type === 'door' && isWide(p, s.id)), null]) {
          const end = s ? s.from - 0.15 : run.to
          if (end - start > 0.8) spans.push([start, end])
          if (s) start = s.to + 0.15
        }
        return [{ ...run, doors, spans }]
      }),
    )
  return verandas.get(p)
}
// The ground each deck covers.
export const decks = (h) =>
  veranda(h).flatMap(({ v, at, normal, spans }) =>
    spans.map(([a, b]) => {
      const [c, d] = [at, at + normal * deck.deep].sort((m, n) => m - n)
      return v ? { x0: c, x1: d, z0: a, z1: b } : { x0: a, x1: b, z0: c, z1: d }
    }),
  )
export function drawWalls(
  m,
  runs,
  { h, paper = () => ({}), floor, color, trim, papered, cut, capped, parapet = 0 },
) {
  // The hanok wall is one with posts.
  const framed = h.framed || h.wall === 3 || h.wall === 8
  for (const run of runs) {
    const { v, at, normal, low, pieces, ends } = run
    const height = low ? 0.76 : storey + (normal ? parapet : 0)
    const out = normal || 1
    m.pick = 'wall:' + floor
    const place = (u, y, side) => (v ? [at + side, y, u] : [u, y, at + side])
    // The paper of the room on this side of the wall, at u along it.
    const paperAt = (side, u) => {
      const across = Math.round(at * 2) + (v ? 10 : 8) - (side > 0 ? 0 : 1),
        along = Math.floor(u * 2 + (v ? 8 : 10))
      return paper(v ? cellAt(across, along) : cellAt(along, across))
    }
    // The covering given to this very half metre.
    const own = (u) => {
      const { skins } = h.plans[floor]
      if (!skins) return
      const p = pieces.find((s) => u <= s.to) ?? pieces.at(-1)
      const n = Math.max(0, Math.min(p.len * 2 - 1, Math.floor((u - p.from) * 2)))
      return skins[p.id + n * (nextEdge(p.id) - p.id)]
    }
    const skin = (side, u) => {
      const outer = side === normal
      const mine = outer && own(u)
      if (mine) return ['facade', mine.i, mine.c]
      const key = [1, 2].includes(floor) && h.upperFacade != null ? 'upperFacade' : 'facade'
      if (outer && h[key] >= 0) return ['facade', h[key], h.tint[key]]
      if (!outer && papered) {
        const { i, c } = paperAt(side, u)
        if (i >= 0) return ['paper', i, c]
        if (h.raw) return ['paper', rough, null]
      }
      if (outer && h.raw) return ['facade', rough, null]
      if (outer && patterned.includes(h.wall)) return ['wall', h.wall, color]
      return [null, 0, color]
    }
    const inside = Math.min(run.to - 0.1, run.from + 0.1)
    // A face lying in the wall, given by its corners going round.
    const face = (side, points) => {
      const flip = side > 0 === v
      const order = flip ? [...points].reverse() : points
      m.face(
        ...skin(side, Math.max(inside, Math.min(run.to - 0.1, points[0][0] / 2 + points[2][0] / 2))),
        order.map(([u, y]) => place(u, y, side * half)),
        order.map(([u, y]) => [(flip ? -u : u) / storey, y / storey]),
      )
    }
    const edge = (a, b) =>
      m.face(
        null,
        0,
        color,
        [place(...a, half), place(...a, -half), place(...b, -half), place(...b, half)],
        null,
        true,
      )
    const from = run.from - (ends[0] === 'corner' && normal ? half : 0),
      to = run.to + (ends[1] === 'corner' && normal ? half : 0)
    const holes = pieces
      .filter((p) => p.type === 'door' || (p.type === 'window' && !low))
      .map((p) => {
        if (p.type === 'door') return { from: p.from, to: p.to, low: 0, high: low ? height : doorTop }
        const { y, height: size, round } = holeFor(h, floor, p.id)
        return { from: p.from, to: p.to, low: y - size / 2, high: y + size / 2, round }
      })
      // Windows side by side share one hole, so no wall shows between them.
      .sort((a, b) => a.from - b.from)
      .reduce((list, o) => {
        const last = list.at(-1)
        const same = last && !o.round && last.to === o.from && last.low === o.low && last.high === o.high
        if (same && o.low > 0) last.to = o.to
        else list.push(o)
        return list
      }, [])
    const cuts = (list) => [...new Set(list)].sort((a, b) => a - b)
    // Paper may change where a room on either side ends.
    const changes = []
    for (let u = run.from + 0.5; u < run.to - 0.01; u += 0.5)
      if (
        [1, -1].some((side) => paperAt(side, u - 0.1) !== paperAt(side, u + 0.1)) ||
        (normal && own(u - 0.1) !== own(u + 0.1))
      )
        changes.push(u)
    const us = cuts([from, to, ...changes, ...holes.flatMap((o) => [o.from, o.to])]),
      ys = cuts([0, height, ...holes.flatMap((o) => [o.low, o.high])])
    const holeAt = (a, c) => holes.find((o) => a >= o.from && a < o.to && c >= o.low && c < o.high)
    for (let i = 0; i + 1 < us.length; i++)
      for (let j = 0; j + 1 < ys.length; j++) {
        const [a, b, c, d] = [us[i], us[i + 1], ys[j], ys[j + 1]]
        if (!holeAt(a, c))
          for (const side of [1, -1])
            face(side, [
              [a, c],
              [b, c],
              [b, d],
              [a, d],
            ])
      }
    for (const o of holes) {
      if (o.round) {
        // The wall comes in from the square to the circle.
        const u = (o.from + o.to) / 2,
          y = (o.low + o.high) / 2,
          r = (o.to - o.from) / 2,
          turn = (n) => (n * pi) / 16
        const circle = (n) => [u + 0.46 * Math.cos(turn(n)), y + 0.46 * Math.sin(turn(n))]
        const square = (n) => {
          const x = Math.cos(turn(n)),
            z = Math.sin(turn(n)),
            far = r / Math.max(Math.abs(x), Math.abs(z))
          return [u + x * far, y + z * far]
        }
        for (let n = 0; n < 32; n++)
          for (const side of [1, -1]) face(side, [circle(n), square(n), square(n + 1), circle(n + 1)])
        for (let n = 0; n < 32; n++) edge(circle(n), circle(n + 1))
        continue
      }
      edge([o.from, o.high], [o.from, o.low])
      edge([o.to, o.low], [o.to, o.high])
      if (o.high < height) edge([o.to, o.high], [o.from, o.high])
      if (o.low) edge([o.from, o.low], [o.to, o.low])
    }
    // What lies open: the top, except in the doorways, and a wall that ends on its own.
    const doors = holes.filter((o) => o.low === 0 && o.high === height)
    const spans = []
    let start = from
    for (const o of doors) {
      if (o.from > start) spans.push([start, o.from])
      start = o.to
    }
    if (to > start) spans.push([start, to])
    if (capped) for (const [a, b] of spans) edge([a, height], [b, height])
    if (ends[0] === 'free') edge([from, 0], [from, height])
    if (ends[1] === 'free') edge([to, 0], [to, height])
    // Boards along the foot and the top, and posts at the corners, only when they are asked for.
    const board = (c, a, b, y, tall, thick) =>
      v
        ? m.box(c, at, y, (a + b) / 2, thick, tall, b - a)
        : m.box(c, (a + b) / 2, y, at, b - a, tall, thick)
    if (low) for (const [a, b] of spans) board('#be9362', a, b, height - 0.04, 0.086, 0.192)
    if (!framed) continue
    let foot = from
    for (const o of [...holes.filter((o) => o.low === 0), { from: to }]) {
      if (o.from > foot) board(trim, foot, o.from, 0.21, 0.18, 0.186)
      foot = o.to
    }
    if (!low) board(trim, from, to, height - 0.04, 0.086, 0.192)
    for (const [k, u] of [run.from, run.to].entries())
      if (ends[k] !== 'on')
        board(
          normal || h.wall === 3 || h.wall === 8 ? trim : wood,
          u - 0.08,
          u + 0.08,
          height / 2,
          height,
          0.19,
        )
    if (normal && !low && !cut && h.wall === 1 && run.to - run.from >= 1.5)
      for (let n = 0; n < 4; n++)
        m.box(
          '#b67d51',
          ...place(run.from + 0.18 + n * 0.12, 1.51, out * 0.12),
          v ? 0.09 : 0.068,
          2.72,
          v ? 0.068 : 0.09,
        )
  }
  m.pick = undefined
}
