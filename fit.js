// Where a thing can stand: never through a wall, a stair or another thing.
// Boxes are { x0, x1, y0, y1, z0, z1 }, heights measured from the floor of the storey.
import { lookup } from './catalog.js'
import { reach } from './yard.js'
import { layout, onFloor, planAt, stairPoint, storey, under } from './plan.js'
import { place } from './walk.js'
import { deck, decks } from './walls.js'

const pi = Math.PI
const isCeiling = (item) => item.group === 5 && item.i >= 8
// What belongs on a table. The rest of the same shelves stands on the floor.
const tabletop = {
  0: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  1: [3],
  2: [0, 2, 3, 4, 5, 6, 8, 9, 12, 14, 15],
  3: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  4: [0, 1, 2, 6, 7, 8, 10, 11, 12, 13, 14, 15],
  5: [0, 1, 2, 3, 4, 5, 6, 7],
  6: [3, 6, 11, 12, 13],
  7: [5, 12, 13, 14, 15],
  9: [0, 4],
  10: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  17: [14, 15],
}
// Big ornaments are made smaller on a table: vase, cushion, bear, clock, fishbowl, books, speaker.
const shrink = { 3: 0.5, 4: 0.85, 5: 0.58, 8: 0.5, 9: 0.5, 10: 0.8, 11: 0.5 }
export const isSmall = (item) =>
  item.type === 'decor' ? item.kind in shrink : !!tabletop[item.group]?.includes(item.i)
// What hangs on a wall: how high, whether it may lie on a table too, or stand on legs of its own.
const wallThings = {
  extra19: { y: 1.3, table: true },
  extra43: { y: 0 },
  extra68: { y: 0, stands: true },
  extra69: { y: 0, stands: true },
  extra100: { y: 0 },
  extra123: { y: 0, stands: true },
  extra172: { y: 1.4, table: true },
}
const clock = { y: 1.3, k: 0.75, table: true }
export const hanger = (item) => (item.type === 'decor' && item.kind === 8 ? clock : wallThings[item.id])
// Furniture that stands with its back to a wall when it comes into a room.
const backed = {
  furniture: [5, 6, 7, 12, 13, 14, 15, 17, 18, 19, 20, 21, 23],
  extra: [20, 22, 23, 24, 26, 28, 33, 39, 42, 45, 105, 113, 283, 284, 285],
}
const isBacked = (item) => !!backed[item.type]?.includes(item.kind)
// Where small things go by themselves, best first: kinds of furniture, then other pieces.
const desks = [2, 8, 11, 23, 3, 13],
  counters = [8, 13, 2, 3, 11, 23],
  seats = [0, 5, 9, 1],
  chests = [283, 284, 28, 24, 20, 30, 42]
function likes(item, under) {
  if (under.type === 'furniture') {
    const cushion = item.type === 'decor' && item.kind === 4
    const list = cushion ? seats : item.room === 3 ? counters : desks
    return list.indexOf(under.kind)
  }
  const at = under.type === 'extra' ? chests.indexOf(under.kind) : -1
  return at < 0 ? -1 : 10 + at
}
const inYard = (item) => item.room === 5
const holds = (item) => !isSmall(item) && !isCeiling(item) && !inYard(item) && item.group !== 10
const levelOf = (p) => p.level ?? 0
export function indoors(house, level, x, z) {
  return house.plans
    ? onFloor(planAt(house.plans, level), x, z)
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
// The stair that goes up from a floor and the one that comes up to it.
const stairsOn = ({ plans }, level) =>
  [
    { stair: planAt(plans, level).stair, from: -1, to: 5 },
    { stair: under(level) !== null && planAt(plans, under(level)).stair, from: 0, to: 6 },
  ].filter((s) => s.stair)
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
  for (const { x, z, v, len } of layout(planAt(house.plans, level)).segments)
    boxes.push(v ? box(x, z, 0.16, len + 0.14) : box(x, z, len + 0.14, 0.16))
  if (!level) for (const d of decks(house)) boxes.push({ ...d, y0: 0, y1: deck.top })
  for (const { stair, from, to } of stairsOn(house, level)) {
    // The steps, and room to get on and off them.
    const { x, z } = stairPoint(stair, (from + to) / 2),
      long = (to - from) / 2
    boxes.push(stair.dx ? box(x, z, long, 1.06, 0, storey) : box(x, z, 1.06, long, 0, storey))
  }
  return boxes
}
export function createFit(boxesOf) {
  const cache = new Map()
  // The boxes of a thing turned the way it stands, still around its own middle.
  function turned(id, r, hung = false) {
    const key = id + '/' + (r & 3) + (hung ? 'w' : '')
    if (!cache.has(key)) {
      const boxes = boxesOf(id, hung).map((b) => ({
        ...place(b, 0, 0, (r * pi) / 2),
        y0: b.y0,
        y1: b.y1,
      }))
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
  // How a thing lies with a wall behind it: its reach to both sides, and the gap to its middle.
  function against(id, r) {
    const hook = hanger(lookup[id]),
      { k = 1 } = hook ?? {},
      { hull } = turned(id, r, !!hook),
      v = !!(r & 1),
      n = r & 2 ? -1 : 1
    const back = v ? (n > 0 ? hull.x0 : -hull.x1) : n > 0 ? hull.z0 : -hull.z1
    return {
      v,
      n,
      from: (v ? hull.z0 : hull.x0) * k,
      to: (v ? hull.z1 : hull.x1) * k,
      gap: 0.085 - back * k,
      top: hull.y1,
    }
  }
  // Straight stretches of wall. Windows count only for what stays below them.
  function stretches(house, level, low) {
    const runs = []
    for (const w of layout(planAt(house.plans, level)).segments) {
      if (w.type !== 'wall' && !(low && w.type === 'window')) continue
      const across = w.v ? w.x : w.z,
        middle = w.v ? w.z : w.x
      runs.push({ v: w.v, across, from: middle - w.len / 2, to: middle + w.len / 2, ids: [w.id] })
    }
    runs.sort((a, b) => a.v - b.v || a.across - b.across || a.from - b.from)
    return runs.reduce((all, run) => {
      const last = all.at(-1)
      if (
        last &&
        last.v === run.v &&
        last.across === run.across &&
        Math.abs(last.to - run.from) < 0.01
      ) {
        last.to = run.to
        last.ids.push(...run.ids)
      } else all.push(run)
      return all
    }, [])
  }
  // Whether a thing hangs on a wall, without a window or door behind it.
  function hung(house, p) {
    if (!house.plans || !hanger(lookup[p.id]) || !indoors(house, levelOf(p), p.x, p.z)) return false
    const { v, n, from, to, gap } = against(p.id, p.r)
    const [across, along] = v ? [p.x, p.z] : [p.z, p.x]
    const behind = layout(planAt(house.plans, levelOf(p))).segments.filter(
      (w) => w.type === 'wall' && w.v === v && Math.abs((across - (v ? w.x : w.z)) * n - gap) < 0.05,
    )
    return [from + 0.04, (from + to) / 2, to - 0.04].every((d) =>
      behind.some((w) => Math.abs(along + d - (v ? w.z : w.x)) < w.len / 2 + 0.02),
    )
  }
  // What a thing rests on, and how high that is.
  function rest(house, p, among = house.parts) {
    const item = lookup[p.id],
      level = levelOf(p)
    if (isCeiling(item)) return { y: indoors(house, level, p.x, p.z) ? 1.95 : 0 }
    if (hung(house, p)) return { y: hanger(item).y, k: hanger(item).k ?? 1, wall: true }
    if (!isSmall(item) || !indoors(house, level, p.x, p.z)) return { y: 0 }
    let best = { y: 0 }
    for (const t of among) {
      const under = lookup[t.id]
      if (t === p || levelOf(t) !== level || !holds(under)) continue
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
      if (y > best.y) best = { y, on: t, k: item.type === 'decor' ? shrink[item.kind] : 1 }
    }
    return best
  }
  function bodies(house, p, among) {
    const item = lookup[p.id],
      { y, on, k = 1, wall } = rest(house, p, among)
    const { boxes } = turned(p.id, p.r, wall)
    const placed = boxes.map((b) => moved(b, p.x, y, p.z, k))
    // Rugs lie under everything.
    const outside = inYard(item) && !indoors(house, levelOf(p), p.x, p.z)
    const hull = around(placed)
    return { solid: placed, hull, on, outside, flat: hull.y1 - hull.y0 < 0.12 && !y && !wall }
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
      if (Math.abs(at.x) > reach.x || at.z < -reach.back || at.z > reach.front) continue
      if (indoors(house, level, at.x, at.z) !== side) continue
      if (!clash(house, at, others, walls, known)) return far ? at : p
    }
    return null
  }
  // The free place against a wall nearest to where p is wanted. `turn` asks for walls facing one
  // way, `first` names the walls to look at before the others.
  function hang(house, p, others, { turn, first } = {}) {
    if (!house.plans) return null
    const level = levelOf(p),
      walls = structure(house, level),
      hook = hanger(lookup[p.id]),
      low = !hook && against(p.id, 0).top < 1.1,
      known = new Map(),
      spots = []
    const steps = stairsOn(house, level).flatMap(({ stair }) =>
      [0, 2, 4, 5.5].map((s) => stairPoint(stair, s)),
    )
    for (const w of stretches(house, level, low)) {
      for (const r of w.v ? [1, 3] : [0, 2]) {
        if (turn !== undefined && turn !== r) continue
        const { n, from, to, gap } = against(p.id, r)
        // A little room is kept to the frame of a window, where there is any.
        const spare = Math.max(0, Math.min(0.1, (w.to - w.from - (to - from)) / 2)),
          start = w.from - from + spare,
          end = w.to - to - spare
        if (end < start - 0.01) continue
        const places = [Math.max(start, Math.min(end, w.v ? p.z : p.x)), (start + end) / 2]
        for (let at = start; at <= end; at += step) places.push(at)
        for (const at of places) {
          const across = w.across + gap * n,
            [x, z] = w.v ? [across, at] : [at, across]
          if (!indoors(house, level, x, z)) continue
          let far = Math.hypot(x - p.x, z - p.z)
          if (first && !w.ids.some((id) => first.has(id))) far += 20
          // Not out of sight behind the stair.
          if (first && steps.some((s) => Math.hypot(x - s.x, z - s.z) < 1.3)) far += 10
          spots.push([{ ...p, x, z, r }, far])
        }
      }
    }
    spots.sort((a, b) => a[1] - b[1])
    const fits = ([at]) => (!hook || hung(house, at)) && !clash(house, at, others, walls, known)
    return spots.find(fits)?.[0] ?? null
  }
  // The free place on top of a table nearest to where p is wanted, with nothing over the edge.
  function atop(house, p, others, table) {
    const walls = structure(house, levelOf(p)),
      known = new Map(),
      { hull } = turned(table.id, table.r),
      item = lookup[p.id],
      k = item.type === 'decor' ? shrink[item.kind] : 1,
      me = turned(p.id, p.r).hull
    const within = (low, high, at) => (low > high ? (low + high) / 2 : Math.max(low, Math.min(high, at)))
    const fitted = (x, z) => ({
      ...p,
      x: within(table.x + hull.x0 - me.x0 * k, table.x + hull.x1 - me.x1 * k, x),
      z: within(table.z + hull.z0 - me.z0 * k, table.z + hull.z1 - me.z1 * k, z),
    })
    for (const [dx, dz, far] of spiral) {
      if (far > 2.2) break
      const at = fitted(p.x + dx, p.z + dz)
      if (rest(house, at, others).on === table && !clash(house, at, others, walls, known)) return at
    }
    return null
  }
  // Where a thing goes when it is let go at p, or by itself when `auto` is set.
  function seat(house, p, others, { auto, limit, turn, first, onWall } = {}) {
    const item = lookup[p.id],
      hook = hanger(item)
    const onTop = () => {
      if (!isSmall(item) && !hook?.table) return null
      if (!auto) {
        const { on } = rest(house, p, others)
        return on ? atop(house, p, others, on) : null
      }
      if (inYard(item)) return null
      return others
        .filter((t) => levelOf(t) === levelOf(p) && likes(item, lookup[t.id]) >= 0)
        .sort((a, b) => likes(item, lookup[a.id]) - likes(item, lookup[b.id]))
        .map((t) => () => atop(house, { ...p, x: t.x, z: t.z }, others, t))
        .reduce((found, look) => found ?? look(), null)
    }
    if (!hook) {
      const back = auto && isBacked(item) && hang(house, p, others, { first })
      return back || (onTop() ?? nearest(house, p, others, limit))
    }
    // A cooker hood looks for the stove.
    const stove =
      auto &&
      item.id === 'extra43' &&
      others.find((t) => levelOf(t) === levelOf(p) && /^furniture11[2-9]$/.test(t.id))
    const wanted = stove ? { ...p, x: stove.x, z: stove.z } : p
    const wall = () => hang(house, wanted, others, { turn, first: stove ? undefined : first })
    if (auto) return wall() ?? onTop() ?? (hook.stands ? nearest(house, p, others, limit) : null)
    const top = !onWall && onTop()
    if (top) return top
    const at = wall()
    if (hook.stands && (!at || Math.hypot(at.x - p.x, at.z - p.z) > 1))
      return nearest(house, p, others, limit)
    return at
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
    // When walls change, what hung on them follows to the closest wall.
    const settle = (p, others) => {
      const hook = hanger(lookup[p.id])
      if (!keepAll && hook && house.plans) {
        const { wall, on } = rest(house, p, others)
        const at = !wall && !on && hang(house, p, others)
        if (at && (!hook.stands || Math.hypot(at.x - p.x, at.z - p.z) < 0.8)) return at
      }
      return nearest(house, p, others)
    }
    const settled = new Map()
    let lost = 0
    for (const p of order) {
      const level = levelOf(p)
      // A storey whose walls are open for the moment has no floor to sort things on.
      const floor = !house.plans || layout(planAt(house.plans, level)).cells.size
      const under = settled.get(base.get(p))
      const want =
        under && under !== base.get(p)
          ? { ...p, x: p.x + under.x - base.get(p).x, z: p.z + under.z - base.get(p).z }
          : p
      const others = [...settled.values()].filter(Boolean)
      const found = floor || inYard(lookup[p.id]) ? settle(want, others) : p
      if (!found && !keepAll) lost++
      settled.set(p, found ?? (keepAll ? p : null))
    }
    const next = parts.map((p) => settled.get(p)).filter(Boolean)
    const same = next.length === parts.length && next.every((p, i) => p === parts[i])
    return { house: same ? house : { ...house, parts: next }, lost }
  }
  const size = (id, r, hung) => turned(id, r, hung).hull
  return { rest, clash, nearest, seat, tidy, size, indoors: (h, p) => indoors(h, levelOf(p), p.x, p.z) }
}
