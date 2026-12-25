// Where a thing can stand: never through a wall, a stair or another thing.
// Boxes are { x0, x1, y0, y1, z0, z1 }, heights measured from the floor of the storey.
import { lookup } from './catalog.js'
import { layout, onFloor, stairPoint, storey } from './plan.js'
import { place } from './walk.js'

const pi = Math.PI
const isCeiling = (item) => item.group === 5 && item.i >= 8
const isSmall = (item) =>
  (item.type === 'decor' && [3, 5, 8, 9, 10, 11].includes(item.kind)) ||
  (!isCeiling(item) && [0, 2, 3, 4, 5, 7, 10].includes(item.group))
const inYard = (item) => item.room === 5
const levelOf = (p) => p.level ?? 0
export function indoors(house, level, x, z) {
  return house.plans
    ? onFloor(house.plans[level], x, z)
    : !level && Math.abs(x) < (house.width ?? 6) / 2 && Math.abs(z) < (house.depth ?? 4.5) / 2 + 0.05
}
const box = (x, z, w, d, y0 = 0, y1 = 2.8) => ({
  x0: x - w / 2,
  x1: x + w / 2,
  y0,
  y1,
  z0: z - d / 2,
  z1: z + d / 2,
})
const cross = (a, b, slack) =>
  a.x0 + slack < b.x1 &&
  b.x0 + slack < a.x1 &&
  a.z0 + slack < b.z1 &&
  b.z0 + slack < a.z1 &&
  a.y0 + slack < b.y1 &&
  b.y0 + slack < a.y1
const around = (boxes) =>
  boxes.reduce(
    (a, b) => ({
      x0: Math.min(a.x0, b.x0),
      x1: Math.max(a.x1, b.x1),
      y0: Math.min(a.y0, b.y0),
      y1: Math.max(a.y1, b.y1),
      z0: Math.min(a.z0, b.z0),
      z1: Math.max(a.z1, b.z1),
    }),
    { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity },
  )
// Walls and stairs of one storey.
export function structure(house, level = 0) {
  const boxes = house.walls.map((w) =>
    box(
      (w.x + w.dx) / 2,
      (w.z + w.dz) / 2,
      Math.abs(w.dx - w.x) + 0.11,
      Math.abs(w.dz - w.z) + 0.11,
      0,
      2.6,
    ),
  )
  if (!house.plans) {
    const w = house.width ?? 6,
      d = house.depth ?? 4.5
    for (const s of [-1, 1])
      boxes.push(box(0, s * d * 0.502, w, 0.2), box(s * w * 0.49, 0, 0.18 * (w / 6), d))
    return level ? [] : boxes
  }
  for (const { x, z, v, len } of layout(house.plans[level]).segments)
    boxes.push(v ? box(x, z, 0.16, len + 0.14) : box(x, z, len + 0.14, 0.16))
  const { stair } = house.plans[0]
  if (stair) {
    // The steps, and room to get on and off them.
    const [from, to] = level ? [0, 6] : [-1, 5]
    const { x, z } = stairPoint(stair, (from + to) / 2),
      long = (to - from) / 2
    boxes.push(stair.dx ? box(x, z, long, 1.06, 0, storey) : box(x, z, 1.06, long, 0, storey))
  }
  return boxes
}
export function createFit(boxesOf) {
  const cache = new Map()
  // The boxes of a thing turned the way it stands, still around its own middle.
  function turned(id, r) {
    const key = id + '/' + (r & 3)
    if (!cache.has(key)) {
      const boxes = boxesOf(id).map((b) => ({ ...place(b, 0, 0, (r * pi) / 2), y0: b.y0, y1: b.y1 }))
      cache.set(key, { boxes, hull: around(boxes) })
    }
    return cache.get(key)
  }
  const moved = (b, x, y, z, k = 1) => ({
    x0: b.x0 * k + x,
    x1: b.x1 * k + x,
    y0: b.y0 * k + y,
    y1: b.y1 * k + y,
    z0: b.z0 * k + z,
    z1: b.z1 * k + z,
  })
  // What a small thing rests on, and how high that is.
  function rest(house, p, among = house.parts) {
    const item = lookup[p.id],
      level = levelOf(p)
    if (isCeiling(item)) return { y: indoors(house, level, p.x, p.z) ? 1.95 : 0 }
    if (!isSmall(item) || !indoors(house, level, p.x, p.z)) return { y: 0 }
    let best = { y: 0 }
    for (const t of among) {
      const under = lookup[t.id]
      if (t === p || levelOf(t) !== level || isSmall(under) || isCeiling(under) || inYard(under))
        continue
      const x = p.x - t.x,
        z = p.z - t.z
      const { boxes, hull } = turned(t.id, t.r)
      if (x < hull.x0 || x > hull.x1 || z < hull.z0 || z > hull.z1) continue
      let y = 0
      if (under.type === 'furniture' && [2, 3, 5, 8, 11].includes(under.kind)) {
        if (Math.abs(x) >= 0.9 && !(t.r % 2)) continue
        y =
          ({ 2: 0.82, 3: 0.36, 8: 0.82, 11: 0.82 }[under.kind] ?? 0.65) *
            [1, 0.92, 1.06, 0.75, 0.91, 1.13, 0.9, 1.08][under.style] +
          0.07
      } else {
        const here = boxes.filter((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)
        const top = Math.max(0, ...here.map((b) => b.y1))
        const slab = here.find((b) => b.y1 === top)
        if (top < 0.25 || top > 1.35 || slab.x1 - slab.x0 < 0.4 || slab.z1 - slab.z0 < 0.3) continue
        y = top
      }
      if (y > best.y) best = { y, on: t }
    }
    return best
  }
  function bodies(house, p, among) {
    const item = lookup[p.id],
      { y, on } = rest(house, p, among)
    const k = item.type === 'decor' && item.kind === 5 && y ? 0.58 : 1
    const { boxes } = turned(p.id, p.r)
    const placed = boxes.map((b) => moved(b, p.x, y, p.z, k))
    // Rugs lie under everything.
    const outside = inYard(item) && !indoors(house, levelOf(p), p.x, p.z)
    const hull = around(placed)
    return { solid: placed, hull, on, outside, flat: hull.y1 - hull.y0 < 0.12 && !y }
  }
  // The first thing in the way of p among the others, or null. Yard things may mingle.
  function clash(house, p, others, walls = structure(house, levelOf(p)), known = new Map()) {
    const me = bodies(house, p, others)
    const meets = (boxes, slack) => me.solid.some((a) => boxes.some((b) => cross(a, b, slack)))
    if (
      meets(
        walls.filter((w) => cross(me.hull, w, 0.03)),
        0.03,
      )
    )
      return 'wall'
    if (me.flat || me.outside) return null
    for (const t of others) {
      if (t === p || t === me.on || levelOf(t) !== levelOf(p)) continue
      if (Math.abs(t.x - p.x) > 5 || Math.abs(t.z - p.z) > 5) continue
      if (!known.has(t)) known.set(t, bodies(house, t, others))
      const it = known.get(t)
      if (it.on === p || it.flat || it.outside || !cross(me.hull, it.hull, 0.05)) continue
      if (meets(it.solid, 0.05)) return t
    }
    return null
  }
  const step = 0.125
  const spiral = []
  for (let i = -80; i <= 80; i++)
    for (let j = -80; j <= 80; j++) spiral.push([i * step, j * step, Math.hypot(i, j) * step])
  spiral.sort((a, b) => a[2] - b[2])
  // The free spot nearest to where p is wanted, on the same side of the walls.
  function nearest(house, p, others, limit = 12) {
    const level = levelOf(p),
      walls = structure(house, level),
      known = new Map(),
      side = level > 0 || indoors(house, level, p.x, p.z)
    for (const [dx, dz, far] of spiral) {
      if (far > limit) break
      const at = { ...p, x: p.x + dx, z: p.z + dz }
      if (Math.abs(at.x) > 5.75 || Math.abs(at.z) > 5.25) continue
      if (indoors(house, level, at.x, at.z) !== side) continue
      if (!clash(house, at, others, walls, known)) return far ? at : p
    }
    return null
  }
  // Moves whatever stands in a wall, a stair or another thing to the closest free spot.
  // What fits nowhere is left out of `house` and counted.
  function tidy(house, keepAll = false) {
    const { parts } = house
    const base = new Map()
    for (const p of parts) base.set(p, rest(house, p).on)
    const area = (p) => {
      const { hull } = turned(p.id, p.r)
      return (hull.x1 - hull.x0) * (hull.z1 - hull.z0)
    }
    const order = [...parts].sort(
      (a, b) => Number(isSmall(lookup[a.id])) - Number(isSmall(lookup[b.id])) || area(b) - area(a),
    )
    const settled = new Map()
    let lost = 0
    for (const p of order) {
      const level = levelOf(p)
      // A storey whose walls are open for the moment has no floor to sort things on.
      const floor = !house.plans || layout(house.plans[level]).cells.size
      const under = settled.get(base.get(p))
      const want =
        under && under !== base.get(p)
          ? { ...p, x: p.x + under.x - base.get(p).x, z: p.z + under.z - base.get(p).z }
          : p
      const others = [...settled.values()].filter(Boolean)
      const found = floor || inYard(lookup[p.id]) ? nearest(house, want, others) : p
      if (!found && !keepAll) lost++
      settled.set(p, found ?? (keepAll ? p : null))
    }
    const next = parts.map((p) => settled.get(p)).filter(Boolean)
    const same = next.length === parts.length && next.every((p, i) => p === parts[i])
    return { house: same ? house : { ...house, parts: next }, lost }
  }
  const size = (id, r) => turned(id, r).hull
  return { rest, clash, nearest, tidy, size, indoors: (h, p) => indoors(h, levelOf(p), p.x, p.z) }
}
