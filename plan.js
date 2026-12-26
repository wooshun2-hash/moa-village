// A wall unit is the edge of one half-tile. Doors and windows each span two parallel units.
// The corners of the building ground, in half metres. The middle of the plot is at 10, 8.
export const lot = { x0: -4, x1: 24, z0: -4, z1: 16 }
// Numbers for edges and for squares. Those within 0..20 by 0..16, where all houses stood once, keep
// the numbers they always had, so that old houses stay as they are. The ones around them follow.
const old = 21,
  half = old * 17,
  first = { x: lot.x0 - 1, z: lot.z0 - 1 },
  wide = lot.x1 - first.x + 2,
  deep = lot.z1 - first.z + 2
const spots = []
export const edge = (x, z, v = false) =>
  x >= 0 && x < old && z >= 0 && z < 17
    ? x + z * old + (v ? half : 0)
    : 2 * half + x - first.x + (z - first.z) * wide + (v ? wide * deep : 0)
for (const v of [false, true])
  for (let z = first.z; z < first.z + deep; z++)
    for (let x = first.x; x < first.x + wide; x++)
      spots[edge(x, z, v)] = { x, z, v, dx: x + Number(!v), dz: z + Number(v) }
export const coords = (id) => spots[id]
// The edge `n` further along the same line, and the one `n` lines over.
export const along = (id, n = 1) => {
  const { x, z, v } = spots[id]
  return v ? edge(x, z + n, true) : edge(x + n, z)
}
const beyond = (id, n) => {
  const { x, z, v } = spots[id]
  return v ? edge(x + n, z, true) : edge(x, z + n)
}
export const nextEdge = (id) => along(id)
// The order edges lie in, line by line.
const rank = (id) => {
  const { x, z, v } = spots[id]
  return (v ? wide * deep : 0) + (z - first.z) * wide + x
}
const inOrder = (a, b) => rank(a) - rank(b)
const onLot = (x, z) => x >= lot.x0 && z >= lot.z0 && x < lot.x1 && z < lot.z1
// The square a spot on the plot lies in.
export const squareAt = (x, z) => edge(Math.floor(x * 2 + 10), Math.floor(z * 2 + 8))
export const blank = () => ({ edges: [], doors: [], windows: [] })
// A house has up to four floors: the ground, the second, the third and, last in the list, a cellar.
export const cellar = 3
export const over = (level) => [1, 2, null, 0][level]
export const under = (level) => [cellar, 0, 1, null][level]
const nothing = blank()
export const planAt = (plans, level) => plans?.[level] ?? nothing
export const allFloors = (plans) => [0, 1, 2, cellar].map((level) => planAt(plans, level))
// Floors that were never built are not kept.
export function trimFloors(plans) {
  const list = [...plans]
  while (list.length > 2 && !list.at(-1).edges.length) list.pop()
  return list
}
// Ground that has not been built on yet.
export const isLot = (h) => !!h?.plans && h.plans.every((p) => !p.edges.length)
export function line(a, b) {
  const ids = [],
    v = Math.abs(b.z - a.z) > Math.abs(b.x - a.x)
  if (v) for (let z = Math.min(a.z, b.z); z < Math.max(a.z, b.z); z++) ids.push(edge(a.x, z, true))
  else for (let x = Math.min(a.x, b.x); x < Math.max(a.x, b.x); x++) ids.push(edge(x, a.z))
  return ids
}
// A window or door may have a shape and colours of its own, kept in the plan under its place:
// `i` the shape, `c` the colour, and for windows `bars`, `shutters` and `bare`.
function validLooks({ looks, windows }) {
  const color = (c) => c == null || (typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c))
  return (
    looks == null ||
    (typeof looks === 'object' &&
      !Array.isArray(looks) &&
      Object.keys(looks).length <= 80 &&
      Object.entries(looks).every(
        ([id, l]) =>
          /^\d{1,4}$/.test(id) &&
          l &&
          Number.isInteger(l.i) &&
          l.i >= 0 &&
          l.i <= (windows.includes(Number(id)) ? 13 : 10) &&
          [l.c, l.bars, l.shutters].every(color) &&
          [undefined, true].includes(l.bare),
      ))
  )
}
// The house as one of its windows or doors sees it: the common look, or the one it has itself.
export function lookOf(h, level, id) {
  const l = h.plans?.[level]?.looks?.[id]
  if (!l) return h
  const tint = { ...h.tint, window: l.c, door: l.c, bars: l.bars, shutters: l.shutters }
  return { ...h, window: l.i, door: l.i, bare: l.bare, tint }
}
// Looks of windows and doors that are gone are forgotten.
export function keepLooks(p) {
  if (!p.looks) return p
  const { looks, ...rest } = p,
    there = Object.entries(looks).filter(
      ([id]) => p.doors.includes(Number(id)) || p.windows.includes(Number(id)),
    )
  return there.length ? { ...rest, looks: Object.fromEntries(there) } : rest
}
// Outer walls may each have a covering of their own, kept by the half metre: { [edge]: { i, c } }.
function validSkins(skins) {
  return (
    skins == null ||
    (typeof skins === 'object' &&
      !Array.isArray(skins) &&
      Object.keys(skins).length <= 400 &&
      Object.entries(skins).every(
        ([id, l]) =>
          /^\d{1,4}$/.test(id) &&
          l &&
          Number.isInteger(l.i) &&
          l.i >= 0 &&
          l.i < 16 &&
          (l.c == null || (typeof l.c === 'string' && /^#[a-f0-9]{6}$/i.test(l.c))),
      ))
  )
}
export function validPlans(plans) {
  return (
    Array.isArray(plans) &&
    plans.length >= 2 &&
    plans.length <= 4 &&
    plans.every((p, level) => {
      if (
        !p ||
        (p.stair != null && (over(level) === null || !validStair(p.stair))) ||
        !Array.isArray(p.edges) ||
        p.edges.length > 400 ||
        !Array.isArray(p.doors) ||
        !Array.isArray(p.windows)
      )
        return false
      const walls = new Set(p.edges)
      if (walls.size !== p.edges.length || p.doors.length + p.windows.length > 80) return false
      for (const id of walls) {
        if (!Number.isInteger(id) || !spots[id]) return false
        const { x, z, dx, dz } = coords(id)
        if (x < lot.x0 || z < lot.z0 || dx > lot.x1 || dz > lot.z1) return false
      }
      return (
        validLooks(p) &&
        validSkins(p.skins) &&
        [...p.doors, ...p.windows].every((id) => walls.delete(id) && walls.delete(nextEdge(id)))
      )
    })
  )
}
export function drawWall(p, ids, erase = false) {
  const edges = new Set(p.edges)
  for (const id of ids)
    if (erase) edges.delete(id)
    else edges.add(id)
  const remains = (id) => edges.has(id) && edges.has(nextEdge(id))
  return { ...p, edges: [...edges], doors: p.doors.filter(remains), windows: p.windows.filter(remains) }
}
export function opening(p, id, kind, look) {
  const end = nextEdge(id)
  if (!p.edges.includes(id) || !p.edges.includes(end)) return null
  const clear = (k) => k !== id && k !== end && nextEdge(k) !== id
  const q = { ...p, doors: p.doors.filter(clear), windows: p.windows.filter(clear) }
  if (kind) q[kind].push(id)
  const { [id]: _, ...looks } = p.looks ?? {}
  if (look && kind) looks[id] = look
  if (p.looks || look) q.looks = looks
  return keepLooks(q)
}
function polygon(points) {
  return points.reduce((p, [x, z], i) => {
    const [u, w] = points[(i + 1) % points.length]
    return drawWall(p, line({ x, z }, { x: u, z: w }))
  }, blank())
}
export function convert(h) {
  if (h.plans) return structuredClone(h.plans)
  const a = 10 - Math.round(h.width ?? 6),
    b = 8 - Math.round(h.depth ?? 4.5)
  let p = polygon([
    [a, b],
    [20 - a, b],
    [20 - a, 16 - b],
    [a, 16 - b],
  ])
  for (const w of h.walls) {
    const point = (x, z) => ({
      x: Math.max(a, Math.min(20 - a, Math.round(x * 2 + 10))),
      z: Math.max(b, Math.min(16 - b, Math.round(z * 2 + 8))),
    })
    p = drawWall(p, line(point(w.x, w.z), point(w.dx, w.dz)))
  }
  p.doors = [edge(9, 16 - b)]
  p.windows = [
    edge(a + 1, 16 - b),
    edge(17 - a, 16 - b),
    edge(a, 7, true),
    edge(20 - a, 7, true),
    edge(9, b),
  ]
  return [p, blank()]
}
export function samplePlans() {
  let lower = polygon([
    [2, 1],
    [18, 1],
    [18, 9],
    [14, 9],
    [14, 14],
    [2, 14],
  ])
  lower = drawWall(lower, line({ x: 8, z: 1 }, { x: 8, z: 14 }))
  lower.doors = [edge(10, 14), edge(8, 9, true)]
  lower.windows = [
    edge(4, 14),
    edge(15, 9),
    edge(2, 6, true),
    edge(18, 4, true),
    edge(14, 11, true),
    edge(4, 1),
    edge(12, 1),
  ]
  let upper = polygon([
    [2, 1],
    [13, 1],
    [13, 10],
    [2, 10],
  ])
  upper.windows = [edge(4, 10), edge(9, 10), edge(2, 5, true), edge(13, 5, true), edge(6, 1)]
  lower.stair = { x: 11, z: 9, dx: 0, dz: -1 }
  return [lower, upper]
}
// Flood from outside the plot. Openings still enclose rooms when computing floors.
const cache = new WeakMap()
export function layout(p) {
  if (cache.has(p)) return cache.get(p)
  const walls = new Set(p.edges),
    cells = new Set()
  // Only the part of the ground that has walls is looked at, with a free line around it.
  let [x0, z0, x1, z1] = [lot.x1, lot.z1, lot.x0, lot.z0]
  const wall = new Uint8Array(spots.length)
  for (const id of walls) {
    const { x, z, dx, dz } = spots[id]
    wall[id] = 1
    x0 = Math.min(x0, x)
    z0 = Math.min(z0, z)
    x1 = Math.max(x1, dx)
    z1 = Math.max(z1, dz)
  }
  if (walls.size) {
    const w = x1 - x0 + 2,
      d = z1 - z0 + 2,
      out = new Uint8Array(w * d),
      queue = [0]
    out[0] = 1
    const go = (at, id) => {
      if (out[at] || wall[id]) return
      out[at] = 1
      queue.push(at)
    }
    for (let i = 0; i < queue.length; i++) {
      const at = queue[i],
        u = at % w,
        k = (at - u) / w,
        x = u + x0 - 1,
        z = k + z0 - 1
      if (u) go(at - 1, edge(x, z, true))
      if (u < w - 1) go(at + 1, edge(x + 1, z, true))
      if (k) go(at - w, edge(x, z))
      if (k < d - 1) go(at + w, edge(x, z + 1))
    }
    for (let k = 1; k < d; k++)
      for (let u = 1; u < w; u++) if (!out[k * w + u]) cells.add(edge(u + x0 - 1, k + z0 - 1))
  }
  const segments = [],
    covered = new Set()
  const kind = (id) => (p.doors.includes(id) ? 'door' : p.windows.includes(id) ? 'window' : 'wall')
  const side = (id) => {
    const { x, z, v } = coords(id)
    const n = cells.has(edge(x - Number(v), z - Number(!v))),
      f = cells.has(edge(x, z))
    return n === f ? 0 : n ? 1 : -1
  }
  for (const id of [...walls].sort(inOrder)) {
    if (covered.has(id)) continue
    const { x, z, v } = coords(id),
      type = kind(id),
      normal = side(id)
    let n = 1,
      u = nextEdge(id)
    if (type !== 'wall') {
      covered.add(u)
      n = 2
    } else
      while (walls.has(u) && kind(u) === 'wall' && normal === side(u)) {
        covered.add(u)
        u = nextEdge(u)
        n++
      }
    const len = n * 0.5
    segments.push({
      id,
      type,
      v,
      normal,
      len,
      x: x * 0.5 - 5 + (v ? 0 : len / 2),
      z: z * 0.5 - 4 + (v ? len / 2 : 0),
    })
  }
  const result = { cells, segments }
  cache.set(p, result)
  return result
}
// The rooms of a floor, biggest first, as sets of cells. Doors and walls part one from another.
const roomCache = new WeakMap()
export function roomsOf(p) {
  if (roomCache.has(p)) return roomCache.get(p)
  const walls = new Set(p.edges),
    left = new Set(layout(p).cells),
    list = []
  for (const first of left) {
    const room = new Set([first])
    left.delete(first)
    for (const id of room) {
      const { x, z } = coords(id)
      for (const [u, w, wall] of [
        [x - 1, z, edge(x, z, true)],
        [x + 1, z, edge(x + 1, z, true)],
        [x, z - 1, edge(x, z)],
        [x, z + 1, edge(x, z + 1)],
      ]) {
        const next = edge(u, w)
        if (walls.has(wall) || !left.has(next)) continue
        left.delete(next)
        room.add(next)
      }
    }
    list.push(room)
  }
  list.sort((a, b) => b.size - a.size)
  roomCache.set(p, list)
  return list
}
// The wallpaper or floor (`type`) at a cell: { i, c }. A room may have one of its own, noted
// in h.rooms by any one of its cells, so that it lasts while the room is stretched.
export function finishAt(h, level, type) {
  const whole = { i: h[type], c: h.tint[type] }
  const own = (h.rooms ?? []).filter((r) => r.level === level && r.type === type)
  if (!own.length) return () => whole
  const at = new Map()
  for (const room of roomsOf(planAt(h.plans, level))) {
    const mine = own.findLast((r) => room.has(r.cell))
    if (mine) for (const id of room) at.set(id, mine)
  }
  return (cell) => at.get(cell) ?? whole
}
export function paintRoom(h, level, type, cell, i, c = null) {
  const list = roomsOf(planAt(h.plans, level))
  const room = list.find((r) => r.has(cell))
  if (!room) return h
  const others = (h.rooms ?? []).filter(
    (r) =>
      r.level !== level ||
      (list.some((one) => one.has(r.cell)) && (r.type !== type || !room.has(r.cell))),
  )
  return { ...h, rooms: [...others, { level, type, cell, i, c }].slice(-160) }
}
// How much of a house begun as bare blocks is finished: outer wall in metres, the rest in rooms.
export function covered(h) {
  const count = { wall: [0, 0], floor: [0, 0], paper: [0, 0], ceiling: [0, 0] }
  h.plans.forEach((p, level) => {
    // Nobody sees the outside of a cellar.
    for (const w of level === cellar ? [] : layout(p).segments) {
      if (!w.normal) continue
      const units = unitsOf(w)
      count.wall[1] += units.length / 2
      count.wall[0] += units.filter((id) => p.skins?.[id]).length / 2
    }
    const rooms = roomsOf(p)
    for (const type of ['floor', 'paper', 'ceiling']) {
      const at = finishAt(h, level, type)
      count[type][1] += rooms.length
      count[type][0] += rooms.filter((room) => at([...room][0]).i >= 0).length
    }
  })
  for (const key in count) count[key] = count[key].map((n) => Math.floor(n))
  return count
}
export function rectangles(cells) {
  const pending = new Set(cells),
    out = []
  for (const id of pending) {
    const { x, z } = coords(id)
    let w = 1,
      d = 1
    while (pending.has(edge(x + w, z))) w++
    outer: while (z + d < lot.z1) {
      for (let i = 0; i < w; i++) if (!pending.has(edge(x + i, z + d))) break outer
      d++
    }
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) pending.delete(edge(x + i, z + j))
    out.push({ x: x / 2 - 5 + w / 4, z: z / 2 - 4 + d / 4, w: w / 2, d: d / 2 })
  }
  return out
}
// The wings of a house of any outline, widest first, each with a ridge along its length.
// A wing meeting an earlier one stops under that ridge, so their slopes cross in a valley.
const wingCache = new WeakMap()
export function roofWings(cells) {
  if (wingCache.has(cells)) return wingCache.get(cells)
  const cols = lot.x1 - lot.x0,
    rows = lot.z1 - lot.z0
  const sum = Array.from({ length: cols + 1 }, () => new Int16Array(rows + 1))
  const count = (grid, a, b, c, d) => grid[c][d] - grid[a][d] - grid[c][b] + grid[a][b]
  const tally = (grid, has) => {
    for (let x = 0; x < cols; x++)
      for (let z = 0; z < rows; z++)
        grid[x + 1][z + 1] =
          grid[x][z + 1] + grid[x + 1][z] - grid[x][z] + Number(has(edge(x + lot.x0, z + lot.z0)))
  }
  tally(sum, (id) => cells.has(id))
  const full = []
  for (let a = 0; a < cols; a++)
    for (let b = 0; b < rows; b++)
      for (let c = a + 1; c <= cols; c++)
        for (let d = b + 1; d <= rows; d++) {
          if (count(sum, a, b, c, d) !== (c - a) * (d - b)) break
          full.push([a, b, c, d])
        }
  const left = new Set(cells),
    fresh = Array.from({ length: cols + 1 }, () => new Int16Array(rows + 1)),
    picked = []
  while (left.size) {
    tally(fresh, (id) => left.has(id))
    let best,
      most = 0
    for (const r of full) {
      const gain = count(fresh, ...r)
      if (!gain) continue
      const score = gain * 1000 + (r[2] - r[0]) * (r[3] - r[1])
      if (score > most) {
        most = score
        best = r
      }
    }
    // What is new about this wing tells which way it grows out of the ones before it.
    let [x0, z0, x1, z1] = [cols, rows, 0, 0]
    for (const id of left) {
      const at = coords(id),
        x = at.x - lot.x0,
        z = at.z - lot.z0
      if (x < best[0] || x >= best[2] || z < best[1] || z >= best[3]) continue
      left.delete(id)
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x + 1)
      z0 = Math.min(z0, z)
      z1 = Math.max(z1, z + 1)
    }
    picked.push({ box: best, fresh: [x0, z0, x1, z1] })
  }
  const wings = []
  for (const { box, fresh } of picked) {
    const partX = fresh[2] - fresh[0] < box[2] - box[0],
      partZ = fresh[3] - fresh[1] < box[3] - box[1]
    const turned = partX === partZ ? box[3] - box[1] > box[2] - box[0] : partZ
    // Ends along the ridge, and sides across it.
    let [from, to, near, far] = turned
      ? [box[1], box[3], box[0], box[2]]
      : [box[0], box[2], box[1], box[3]]
    const joined = [false, false]
    let parent,
      beside = false
    for (const [n, w] of wings.entries()) {
      const [lo, hi] = [w.near, w.far],
        mid = (lo + hi) / 2
      if (w.turned !== turned) {
        if (near < w.from || far > w.to) continue
        if (!joined[0] && from >= lo && from < mid && to > mid) {
          from = mid
          joined[0] = true
        } else if (!joined[1] && to <= hi && to > mid && from < mid) {
          to = mid
          joined[1] = true
        } else continue
        const side = joined[1] && to === mid ? -1 : 1
        w.busy.push({
          side: turned ? side : -side,
          x: (near + far) / 2 / 2 - (w.from + w.to) / 4,
          w: (far - near) / 2,
        })
      } else {
        // Side by side: a lower roof that starts at the other's end wall.
        if (near < lo || far > hi) continue
        if (from >= w.from && from < w.to && to > w.to) {
          from = w.to
          beside = true
          joined[0] = true
        } else if (to <= w.to && to > w.from && from < w.from) {
          to = w.from
          beside = true
          joined[1] = true
        } else continue
      }
      if (parent === undefined || w.far - w.near < wings[parent].far - wings[parent].near) parent = n
    }
    wings.push({ turned, from, to, near, far, joined, parent, beside, busy: [] })
  }
  const result = wings.map(({ turned, from, to, near, far, joined, parent, beside, busy }) => {
    const [midX, midZ] = [5 - lot.x0 / 2, 4 - lot.z0 / 2]
    const along = (from + to) / 4 - (turned ? midZ : midX),
      across = (near + far) / 4 - (turned ? midX : midZ)
    return {
      x: turned ? across : along,
      z: turned ? along : across,
      len: (to - from) / 2,
      span: (far - near) / 2,
      turned,
      // Turning a quarter puts the far end first.
      joined: turned ? [joined[1], joined[0]] : joined,
      parent,
      beside,
      busy: busy.map((b) => (turned ? { ...b, x: -b.x } : b)),
    }
  })
  wingCache.set(cells, result)
  return result
}
export function onFloor(p, x, z) {
  return (
    x >= lot.x0 / 2 - 5 &&
    x < lot.x1 / 2 - 5 &&
    z >= lot.z0 / 2 - 4 &&
    z < lot.z1 / 2 - 4 &&
    layout(p).cells.has(squareAt(x, z))
  )
}
export function touches(w, x, z, r = 0.14) {
  const u = Math.abs(w.x - x),
    v = Math.abs(w.z - z)
  return (w.v ? u : v) < r && (w.v ? v : u) < w.len / 2 + r
}
export function blocked(p, x, z) {
  return layout(p).segments.some((w) => w.type !== 'door' && touches(w, x, z))
}
// Garage doors and wide glass ones only count as the way in when there is no other.
export const wideDoors = [8, 9]
// How many metres of wall one of these takes: the garage and glass doors, and the large windows.
const widths = { doors: { 8: 3, 9: 3 }, windows: { 11: 3, 12: 2, 13: 3 } }
export const widthOf = (kind, i) => widths[kind][i] ?? 1
export const isWide = (p, id) => wideDoors.includes(p.looks?.[id]?.i)
const entries = (p) =>
  layout(p)
    .segments.filter((w) => w.type === 'door' && w.normal)
    .sort((a, b) => isWide(p, a.id) - isWide(p, b.id))
export const hasEntrance = (p) => entries(p).length > 0
// The door the garden path leads to: the foremost one towards the street.
export const frontDoor = (p) =>
  entries(p)
    .filter((w) => !w.v && w.normal === 1)
    .sort((a, b) => isWide(p, a.id) - isWide(p, b.id) || b.z - a.z)[0]
export function landing(p, stair, step = 5.5) {
  const { cells } = layout(p)
  if (stair) {
    const { x, z } = stairPoint(stair, step)
    return { x, z, yaw: Math.atan2(stair.dx, stair.dz) }
  }
  const [door] = entries(p)
  if (door) {
    const sign = door.normal
    const x = door.x - (door.v ? sign * 0.38 : 0),
      z = door.z - (door.v ? 0 : sign * 0.38)
    if (onFloor(p, x, z) && !blocked(p, x, z))
      return { x, z, yaw: door.v ? (sign * Math.PI) / 2 : sign > 0 ? 0 : Math.PI }
  }
  let best,
    distance = Infinity
  for (const id of cells) {
    const { x: i, z: j } = coords(id),
      x = i * 0.5 - 4.75,
      z = j * 0.5 - 3.75
    const d = Math.hypot(x, z - 2)
    if (d < distance) {
      best = { x, z, yaw: 0 }
      distance = d
    }
  }
  return best
}

// Where to stand in a room to see the most of its ceiling: at one end, facing the other.
export function vantage(p, cell) {
  const room = roomsOf(p).find((r) => r.has(cell)) ?? roomsOf(p)[0]
  if (!room) return null
  const spots = [...room].map((id) => {
    const { x, z } = coords(id)
    return { x: x * 0.5 - 4.75, z: z * 0.5 - 3.75 }
  })
  const middle = {
    x: spots.reduce((n, a) => n + a.x, 0) / spots.length,
    z: spots.reduce((n, a) => n + a.z, 0) / spots.length,
  }
  const away = (a) => Math.hypot(a.x - middle.x, a.z - middle.z)
  const free = spots.filter((a) => onFloor(p, a.x, a.z) && !blocked(p, a.x, a.z))
  const from = (free.length ? free : spots).reduce((a, b) => (away(b) > away(a) ? b : a))
  return { ...from, yaw: Math.atan2(from.x - middle.x, from.z - middle.z) }
}

export const storey = 2.94
// How high a floor lies, and where it is drawn while it is being furnished: a cellar is then lifted
// out of the ground.
export const heightOf = (level) => (level === cellar ? -1 : level) * storey
export const standOf = (level) => (level === cellar ? 0 : level * storey)
// The floor a spot on the outside of the house belongs to.
export const floorHit = (plans, y) =>
  [2, 1].find((n) => y > n * storey + 0.1 && planAt(plans, n).edges.length) ?? 0
export const stairSteps = 5
function validStair({ x, z, dx, dz }) {
  return (
    [x, z, dx, dz].every(Number.isInteger) &&
    Math.abs(dx) + Math.abs(dz) === 1 &&
    [0, 5].every(
      (n) => x + dx * n > lot.x0 && x + dx * n < lot.x1 && z + dz * n > lot.z0 && z + dz * n < lot.z1,
    )
  )
}
export function stairPoint(s, t, side = 0) {
  return { x: (s.x + s.dx * t + s.dz * side) / 2 - 5, z: (s.z + s.dz * t - s.dx * side) / 2 - 4 }
}
export function stairPosition(s, x, z) {
  const base = stairPoint(s, 0)
  const u = (x - base.x) * 2,
    v = (z - base.z) * 2
  const along = u * s.dx + v * s.dz,
    across = u * s.dz - v * s.dx
  const riding = along >= 0 && along <= 5 && Math.abs(across) < 1
  return { along, across, riding, height: (storey * along) / 5 }
}
// The ground a stair takes up between two of its steps, in metres.
function stairGround(s, from, to) {
  const [a, b] = [stairPoint(s, from, -1), stairPoint(s, to, 1)]
  return [Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z)]
}
export const stairHole = (s) => stairGround(s, 0, 5)
const meet = (a, b) =>
  a[0] < b[2] - 0.01 && b[0] < a[2] - 0.01 && a[1] < b[3] - 0.01 && b[1] < a[3] - 0.01
// Whether a stair can go up from this floor: there is floor at both ends, no wall in the way, and
// the stairs that come up to this floor or go on from the next one keep clear of it.
export function stairFits(plans, s, level = 0) {
  if (!validStair(s) || over(level) === null) return false
  for (const [i, n] of [level, over(level)].entries()) {
    const p = planAt(plans, n)
    for (let t = i ? 0.5 : -0.5; t <= (i ? 5.5 : 4.5); t += 0.5)
      for (const k of [-0.5, 0, 0.5]) {
        const { x, z } = stairPoint(s, t, k)
        if (!onFloor(p, x, z) || layout(p).segments.some((w) => touches(w, x, z, 0.1))) return false
      }
  }
  const below = under(level) === null ? null : planAt(plans, under(level)).stair,
    above = planAt(plans, over(level)).stair
  return (
    !(below && meet(stairGround(s, -1, 5), stairGround(below, 0, 6))) &&
    !(above && meet(stairGround(s, 0, 6), stairGround(above, -1, 5)))
  )
}
export function stairRoute(s, level, x, z, u, w) {
  const from = stairPosition(s, x, z),
    to = stairPosition(s, u, w)
  if (!from.riding && !to.riding) return level
  if (!from.riding && (level ? from.along < 5 : from.along > 0)) return null
  if (!to.riding && to.along >= 0 && to.along <= 5) return null
  return Number(to.along >= 2.5)
}
// The floor a step leads to by the stairs of the house, or null where it is blocked.
export function climb(plans, level, x, z, u, w) {
  const up = planAt(plans, level).stair,
    below = under(level),
    down = below !== null && planAt(plans, below).stair
  if (up) {
    const next = stairRoute(up, 0, x, z, u, w)
    if (next === null) return null
    if (next) return over(level)
  }
  if (down) {
    const next = stairRoute(down, 1, x, z, u, w)
    if (next === null) return null
    if (!next) return below
  }
  return level
}
// How high someone stands there, also halfway up a stair.
export function elevationAt(plans, level, x, z) {
  for (const from of [level, under(level)]) {
    const stair = from !== null && planAt(plans, from).stair
    const step = stair && stairPosition(stair, x, z)
    if (step?.riding) return heightOf(from) + step.height
  }
  return heightOf(level)
}
export function stairOpening(cells, s) {
  const result = new Set(cells)
  if (s)
    for (let t = 0.5; t < 5; t++)
      for (const k of [-0.5, 0.5]) {
        const { x, z } = stairPoint(s, t, k)
        result.delete(squareAt(x, z))
      }
  return result
}
const unitsOf = (w) => Array.from({ length: w.len * 2 }, (_, j) => along(w.id, j))
// The outer wall at a spot on the ground, and how far along it that is.
function outerWall(p, x, z) {
  let best = null,
    least = 0.95
  for (const w of layout(p).segments) {
    if (!w.normal) continue
    const along = (w.v ? z - w.z : x - w.x) + w.len / 2
    const past = Math.max(0, -along, along - w.len)
    // At a corner two walls are near. The one that ends before the spot is not meant.
    const off = Math.abs(w.v ? x - w.x : z - w.z) + 4 * past
    if (past > 0.2 || off >= least) continue
    least = off
    best = { w, along: Math.max(0, Math.min(w.len - 0.01, along)) }
  }
  return best
}
// The metre of outer wall there, as its half metres. A window or door is one piece.
export function wallPiece(p, x, z) {
  const at = outerWall(p, x, z)
  if (!at) return null
  const k = 2 * Math.floor(at.along)
  return unitsOf(at.w).slice(k, k + 2)
}
// What is at a spot on an outer wall: a window or door that is there, or else the nearest places
// for `count` of them side by side.
export function hangAt(p, kind, x, z, count = 1) {
  const at = outerWall(p, x, z)
  if (!at) return null
  const { v } = at.w,
    here = coords(at.w.id),
    spot = v ? z * 2 + 8 : x * 2 + 10
  const start = (id) => (v ? coords(id).z : coords(id).x)
  const onLine = (id) => {
    const c = coords(id)
    return c.v === v && (v ? c.x === here.x : c.z === here.z)
  }
  const there = ['doors', 'windows'].flatMap((k) => p[k].map((id) => ({ kind: k, id })))
  const hit = there.find(({ id }) => onLine(id) && Math.abs(start(id) + 1 - spot) < 1)
  const taken = new Set(there.map((o) => o.id))
  let ids = null,
    least = 2.4 + count
  for (const all of wideSlots(p, kind, count)) {
    if (!onLine(all[0]) || !all.every((id) => isOuter(p, id) && !taken.has(id))) continue
    const off = Math.abs((start(all[0]) + start(all.at(-1))) / 2 + 1 - spot)
    if (off >= least) continue
    least = off
    ids = all
  }
  return { hit, ids }
}
// Covers those half metres, or bares them again when `skin` is null.
export function coverWall(p, ids, skin) {
  const skins = { ...p.skins }
  for (const id of ids)
    if (skin) skins[id] = skin
    else delete skins[id]
  const { skins: _, ...rest } = p
  return Object.keys(skins).length ? { ...rest, skins } : rest
}
// When a wall has moved its covering goes along, and what covered walls that are gone is forgotten.
export function keepSkins(before, p) {
  if (!p.skins) return p
  const edges = new Set(p.edges)
  if (Object.keys(p.skins).every((id) => edges.has(Number(id)))) return p
  const old = new Set(before?.edges ?? p.edges),
    gone = [...old].filter((id) => !edges.has(id)).map((id) => ({ id, ...coords(id) }))
  const skins = Object.fromEntries(Object.entries(p.skins).filter(([id]) => edges.has(Number(id))))
  for (const w of layout(p).segments)
    if (w.normal)
      for (const id of unitsOf(w)) {
        if (old.has(id)) continue
        const at = coords(id)
        const from = gone
          .filter((o) => o.v === at.v && (at.v ? o.z === at.z : o.x === at.x))
          .sort((a, b) => Math.abs(a.x - at.x + a.z - at.z) - Math.abs(b.x - at.x + b.z - at.z))[0]
        if (from && p.skins[from.id]) skins[id] = p.skins[from.id]
      }
  const { skins: _, ...rest } = p
  return Object.keys(skins).length ? { ...rest, skins } : rest
}
const outline = (p) =>
  layout(p)
    .segments.filter((w) => w.normal)
    .flatMap(unitsOf)
const withFloor = (plans, level, p) =>
  Array.from({ length: Math.max(plans.length, level + 1) }, (_, i) =>
    i === level ? p : planAt(plans, i),
  )
// An empty upper floor starts as the outline of the floor below.
export function withUpper(plans, level = 0) {
  const lower = planAt(plans, level),
    next = over(level)
  if (next === null || planAt(plans, next).edges.length) return plans
  const edges = outline(lower)
  const windows = lower.windows.filter((id) => edges.includes(id) && edges.includes(nextEdge(id)))
  return withFloor(
    plans,
    next,
    keepLooks({ edges, doors: [], windows, ...(lower.looks && { looks: lower.looks }) }),
  )
}
// A cellar starts as wide as the ground floor. It has no windows and no way in but the stair.
export const withCellar = (plans) =>
  planAt(plans, cellar).edges.length
    ? plans
    : withFloor(plans, cellar, { ...blank(), edges: outline(plans[0]) })
export function addStair(plans, s, level = 0) {
  const both = withUpper(plans, level)
  const next = both.map((p, i) => (i === level ? { ...p, stair: s } : p))
  return stairFits(next, s, level) ? next : null
}
// The valid stair whose middle is closest to a point, facing the preferred way if it can.
export function nearestStair(plans, x, z, turn, reach = 3.5, level = 0) {
  const pair = withUpper(plans, level)
  for (let k = 0; k < 4; k++) {
    const [dx, dz] = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ][(turn + k) % 4]
    const near = []
    for (let i = Math.ceil(x - 7); i <= x + 7; i++)
      for (let j = Math.ceil(z - 7); j <= z + 7; j++) {
        const gap = Math.hypot(i + dx * 2.5 - x, j + dz * 2.5 - z)
        if (gap <= reach) near.push({ gap, s: { x: i, z: j, dx, dz } })
      }
    const best = near.sort((a, b) => a.gap - b.gap).find(({ s }) => stairFits(pair, s, level))
    if (best) return { stair: best.s, turn: (turn + k) % 4 }
  }
  return null
}

function wallsAt(walls, x, z) {
  return [edge(x - 1, z), edge(x, z), edge(x, z - 1, true), edge(x, z, true)].filter((id) =>
    walls.has(id),
  )
}
const ends = (id) => {
  const { x, z, dx, dz } = coords(id)
  return [
    [x, z],
    [dx, dz],
  ]
}
const isV = (id) => spots[id].v
// The straight stretch of wall through an edge. It can stop where another wall meets it.
export function wallRun(p, id, stopAtCorners = false) {
  const walls = new Set(p.edges),
    run = [id]
  for (const dir of [-1, 1])
    for (let at = id; ;) {
      const [x, z] = ends(at)[dir === 1 ? 1 : 0]
      const met = wallsAt(walls, x, z)
      const next = along(at, dir)
      if (!met.includes(next) || (stopAtCorners && met.some((e) => isV(e) !== isV(id)))) break
      run.push(next)
      at = next
    }
  return run.sort(inOrder)
}
export function roomWalls(a, b) {
  const x = Math.min(a.x, b.x),
    u = Math.max(a.x, b.x),
    z = Math.min(a.z, b.z),
    w = Math.max(a.z, b.z)
  if (u - x < 2 || w - z < 2) return []
  return [
    ...line({ x, z }, { x: u, z }),
    ...line({ x, z: w }, { x: u, z: w }),
    ...line({ x, z }, { x, z: w }),
    ...line({ x: u, z }, { x: u, z: w }),
  ]
}
// Places a door or window can go: two free wall units in a row with no wall meeting them midway.
export function openingSlots(p, kind) {
  const walls = new Set(p.edges)
  const holes = new Map(
    [...p.doors, ...p.windows].flatMap((id) => [id, nextEdge(id)].map((e) => [e, id])),
  )
  return p.edges.filter((id) => {
    const b = nextEdge(id)
    if (!walls.has(b)) return false
    const [x, z] = ends(id)[1]
    if (wallsAt(walls, x, z).some((e) => isV(e) !== isV(id))) return false
    // An existing opening can be swapped for the other kind, but never cut in half.
    const [h, g] = [holes.get(id), holes.get(b)]
    return (h === undefined && g === undefined) || (h === id && g === id && !p[kind].includes(id))
  })
}
const beside = (id) => {
  const { x, z, v } = coords(id)
  return [x - Number(v), z - Number(!v), x, z]
}
// Redraws the outer walls around a set of floor tiles. Inner walls stay, except those in `open`.
export function reshape(p, cells, open = () => false) {
  const inside = (x, z) => cells.has(edge(x, z))
  const edges = new Set(
    p.edges.filter((id) => {
      const [a, b, c, d] = beside(id)
      return inside(a, b) && inside(c, d) && !open(id)
    }),
  )
  for (const id of cells) {
    const { x, z } = coords(id)
    if (!inside(x, z - 1)) edges.add(edge(x, z))
    if (!inside(x, z + 1)) edges.add(edge(x, z + 1))
    if (!inside(x - 1, z)) edges.add(edge(x, z, true))
    if (!inside(x + 1, z)) edges.add(edge(x + 1, z, true))
  }
  const remains = (id) => {
    if (!edges.has(id) || !edges.has(nextEdge(id))) return false
    const [x, z] = ends(id)[1]
    return !wallsAt(edges, x, z).some((e) => isV(e) !== isV(id))
  }
  return { ...p, edges: [...edges], doors: p.doors.filter(remains), windows: p.windows.filter(remains) }
}
function tilesIn(a, b) {
  const tiles = new Set()
  for (let x = Math.max(lot.x0, Math.min(a.x, b.x)); x < Math.min(lot.x1, Math.max(a.x, b.x)); x++)
    for (let z = Math.max(lot.z0, Math.min(a.z, b.z)); z < Math.min(lot.z1, Math.max(a.z, b.z)); z++)
      tiles.add(edge(x, z))
  return tiles
}
// Wide doors and windows stand side by side as one. All the pieces of the one at `id`.
export function mates(p, id) {
  const kind = p.doors.includes(id) ? 'doors' : 'windows'
  const shape = (at) => (p[kind].includes(at) ? (p.looks?.[at]?.i ?? 0) : 0)
  const all = [id]
  if (widthOf(kind, shape(id)) === 1) return all
  for (const step of [-2, 2])
    for (let at = along(id, step); shape(at) === shape(id); at = along(at, step)) all.push(at)
  return all.sort(inOrder)
}
// The places for something `count` openings wide, each as the list of its openings.
export function wideSlots(p, kind, count) {
  const free = new Set(openingSlots(p, kind))
  return [...free].flatMap((id) => {
    const all = [id]
    while (all.length < count && free.has(along(all.at(-1), 2))) all.push(along(all.at(-1), 2))
    return all.length === count ? [all] : []
  })
}
// Places for doors or windows that do not overlap, so each can be shown and pressed on its own.
export function spacedSlots(p, kind) {
  const taken = new Set([...p.doors, ...p.windows].flatMap((id) => [id, nextEdge(id)]))
  return openingSlots(p, kind)
    .sort(inOrder)
    .filter((id) => {
      if (taken.has(id) || taken.has(nextEdge(id))) return false
      taken.add(id)
      taken.add(nextEdge(id))
      return true
    })
}
// A dragged box makes the floor it overlaps larger. Beside or within a house it is a room of its own.
export function addRoom(p, a, b) {
  const { cells } = layout(p),
    tiles = tilesIn(a, b)
  const shared = [...tiles].filter((id) => cells.has(id)).length
  if (!shared || shared === tiles.size) return drawWall(p, roomWalls(a, b))
  const outer = new Set()
  for (const w of layout(p).segments) if (w.normal) for (const id of unitsOf(w)) outer.add(id)
  return reshape(p, new Set([...cells, ...tiles]), (id) => outer.has(id))
}
// Rubs out the floor in a dragged box and closes the walls behind it.
export function removeFloor(p, a, b) {
  const { cells } = layout(p),
    tiles = tilesIn(a, b)
  const next = reshape(p, new Set([...cells].filter((id) => !tiles.has(id))))
  return layout(next).cells.size < cells.size ? next : null
}
export const isOuter = (p, id) => {
  const { cells } = layout(p),
    [a, b, c, d] = beside(id)
  const inside = (x, z) => cells.has(edge(x, z))
  return inside(a, b) !== inside(c, d)
}
// Where a house without an outer door gets one: towards the street and near the middle if it can,
// and in place of a window only when there is no bare wall.
function wayIn(p) {
  const xs = p.edges.flatMap((id) => [coords(id).x, coords(id).dx])
  const middle = (Math.min(...xs) + Math.max(...xs)) / 2 - 1
  const outer = new Map(
    layout(p)
      .segments.filter((w) => w.normal)
      .flatMap((w) => unitsOf(w).map((id) => [id, w.normal])),
  )
  const cost = (id) => {
    const { x, z, v } = coords(id)
    const glass = p.windows.some((w) => w === id || w === nextEdge(id) || nextEdge(w) === id)
    const close = p.windows.some((w) => [along(id, -2), along(id, 2)].includes(w))
    return (
      (v ? 400 : outer.get(id) > 0 ? 0 : 200) +
      (glass ? 100 : close ? 8 : 0) -
      z * 2 +
      Math.abs(x - middle)
    )
  }
  return openingSlots(p, 'doors')
    .filter((id) => outer.has(id) && outer.has(nextEdge(id)))
    .sort((a, b) => cost(a) - cost(b))[0]
}
// Tidies the openings after rooms or walls changed. A window that now looks into another room
// goes, and so does anything with a wall against its middle. A house that could be entered still can.
export function settle(before, after, ground = true) {
  // Those that already joined two rooms stay, also when their wall was moved.
  const within = before.windows.filter((id) => !isOuter(before, id))
  const moved = within.filter((id) => !after.windows.includes(id)).length
  const inner = (id) =>
    !isOuter(after, id) && !within.includes(id) && !(moved && !before.windows.includes(id))
  const walls = new Set(after.edges)
  const cut = (id) => {
    const all = mates(after, id)
    return all
      .flatMap((at, i) => [...(i ? [ends(at)[0]] : []), ends(at)[1]])
      .some(([x, z]) => wallsAt(walls, x, z).some((e) => isV(e) !== isV(id)))
  }
  let plan = {
    ...after,
    windows: after.windows.filter((id) => !mates(after, id).some(inner) && !cut(id)),
    doors: after.doors.filter((id) => !cut(id)),
  }
  const lost = {
    windows: before.windows.length > plan.windows.length,
    doors: before.doors.length > plan.doors.length,
  }
  const old = ground && frontDoor(before)
  if (ground && hasEntrance(before) && !hasEntrance(plan) && layout(plan).cells.size) {
    const id = wayIn(plan)
    if (id !== undefined) {
      const look = old && !isWide(before, old.id) ? before.looks?.[old.id] : undefined
      plan = opening(plan, id, 'doors', look)
      lost.entrance = true
    }
  }
  return { plan: keepLooks(plan), lost }
}
// How many rooms no door leads into.
export function shutRooms(p) {
  return roomsOf(p).filter(
    (room) =>
      !p.doors.some((id) => {
        const [a, b, c, d] = beside(id)
        return room.has(edge(a, b)) || room.has(edge(c, d))
      }),
  ).length
}
// How many wall units stand on open ground, with no floor on either side.
export function strays(p) {
  const { cells } = layout(p)
  const inside = (x, z) => cells.has(edge(x, z))
  return p.edges.filter((id) => {
    const [a, b, c, d] = beside(id)
    return !inside(a, b) && !inside(c, d)
  }).length
}
// Finds the stairs a place in a changed house, or does without them.
export function keepStair(plans) {
  let said = 'same'
  for (const level of [0, cellar, 1]) {
    const { stair, ...lower } = planAt(plans, level)
    if (!stair || stairFits(plans, stair, level)) continue
    const bare = plans.map((p, i) => (i === level ? lower : p))
    const facing = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ].findIndex(([dx, dz]) => dx === stair.dx && dz === stair.dz)
    const found =
      layout(lower).cells.size &&
      layout(planAt(plans, over(level))).cells.size &&
      nearestStair(bare, stair.x + stair.dx * 2.5, stair.z + stair.dz * 2.5, facing, 12, level)
    plans = found ? bare.map((p, i) => (i === level ? { ...lower, stair: found.stair } : p)) : bare
    if (!found) said = 'gone'
    else if (said === 'same') said = 'moved'
  }
  return { plans, stair: said }
}
// A front door in the middle of the street side, windows beside it and one at the back.
export function withOpenings(p) {
  let q = p
  const add = (kind, side, want) => {
    const flat = openingSlots(q, kind).filter((id) => !isV(id))
    const row = side * Math.max(...flat.map((id) => side * coords(id).z))
    const best = flat
      .filter((id) => coords(id).z === row)
      .sort((a, b) => Math.abs(coords(a).x - want) - Math.abs(coords(b).x - want))[0]
    if (best !== undefined && ![...q.doors, ...q.windows].includes(best)) q = opening(q, best, kind)
  }
  const xs = p.edges.flatMap((id) => [coords(id).x, coords(id).dx])
  const from = Math.min(...xs),
    to = Math.max(...xs)
  add('doors', 1, (from + to) / 2 - 1)
  if (to - from >= 8) {
    add('windows', 1, from + 1)
    add('windows', 1, to - 3)
  }
  add('windows', -1, (from + to) / 2 - 1)
  return q
}
// Slide a whole wall sideways, stretching or trimming the walls attached to it.
function pushOnce(p, run, dir) {
  const v = isV(run[0])
  const { x, z } = coords(run[0])
  if (v ? x + dir < lot.x0 || x + dir > lot.x1 : z + dir < lot.z0 || z + dir > lot.z1) return null
  const walls = new Set(p.edges)
  if (run.some((id) => walls.has(beyond(id, dir)))) return null
  for (const id of run) walls.delete(id)
  const joints = new Map(run.flatMap(ends).map(([a, b]) => [a + ',' + b, [a, b]]))
  const kept = new Set(walls)
  for (const [a, b] of joints.values()) {
    const link = v ? edge(dir > 0 ? a : a - 1, b) : edge(a, dir > 0 ? b : b - 1, true)
    const others = wallsAt(walls, a, b).filter((e) => e !== link)
    if (walls.has(link) && !others.length) kept.delete(link)
    if (!walls.has(link) && others.length) kept.add(link)
  }
  const moved = new Set(run)
  const shift = (id) => (moved.has(id) ? beyond(id, dir) : id)
  for (const id of run) kept.add(beyond(id, dir))
  const stays = (id) => kept.has(id) && kept.has(nextEdge(id))
  return {
    ...p,
    edges: [...kept],
    doors: p.doors.map(shift).filter(stays),
    windows: p.windows.map(shift).filter(stays),
    ...(p.looks && {
      looks: Object.fromEntries(Object.entries(p.looks).map(([id, l]) => [shift(Number(id)), l])),
    }),
  }
}
// Push one half-tile at a time and stop at the last arrangement that still works.
export function pushWall(p, id, amount, works = () => true) {
  const dir = Math.sign(amount)
  let run = wallRun(p, id),
    at = 0
  for (; at < Math.abs(amount); at++) {
    const next = pushOnce(p, run, dir)
    if (!next || !works(next)) break
    p = next
    run = run.map((e) => beyond(e, dir))
  }
  return { plan: p, id: beyond(id, at * dir), moved: at * dir }
}
// Outer walls on the far side of the camera can stand full height without hiding a room.
const farCache = new WeakMap()
export function farWalls(p, quadrant) {
  const q = ((quadrant % 4) + 4) % 4
  if (!farCache.has(p)) farCache.set(p, [])
  const known = farCache.get(p)
  if (known[q]) return known[q]
  const { cells, segments } = layout(p)
  const facing = { v: q < 2 ? 1 : -1, h: q === 0 || q === 3 ? 1 : -1 }
  const result = new Set()
  for (const w of segments) {
    if (!w.normal || w.normal === (w.v ? facing.v : facing.h)) continue
    const units = unitsOf(w)
    const open = units.every((id) => {
      let { x, z } = coords(id)
      // Edge coordinates name the cell after the wall; step back when outside is before it.
      if (w.normal < 0) w.v ? x-- : z--
      for (; onLot(x, z); w.v ? (x += w.normal) : (z += w.normal))
        if (cells.has(edge(x, z))) return false
      return true
    })
    if (open) for (const id of units) result.add(id)
  }
  return (known[q] = result)
}
// After walls move, furniture stays in the house and yard items stay in the yard.
export function keepSides(parts, before, after, inYard) {
  return parts.map((p) => {
    const level = p.level ?? 0
    const was = onFloor(planAt(before, level), p.x, p.z)
    if (was === onFloor(planAt(after, level), p.x, p.z) || (!was && !inYard(p))) return p
    const { cells } = layout(planAt(after, level))
    let best = p,
      gap = Infinity
    for (let i = lot.x0; i < lot.x1; i++)
      for (let j = lot.z0; j < lot.z1; j++) {
        if (cells.has(edge(i, j)) !== was) continue
        const x = i / 2 - 4.75,
          z = j / 2 - 3.75,
          d = Math.hypot(x - p.x, z - p.z)
        if (d < gap) {
          gap = d
          best = { ...p, x, z }
        }
      }
    return best
  })
}
