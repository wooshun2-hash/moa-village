// A wall unit is the edge of one half-tile. Doors and windows each span two parallel units.
export const cols = 20,
  rows = 16
const stride = cols + 1,
  offset = stride * (rows + 1)
export const edge = (x, z, v = false) => x + z * stride + (v ? offset : 0)
export function coords(id) {
  const v = id >= offset,
    x = id % stride,
    z = Math.floor((id % offset) / stride)
  return { x, z, v, dx: x + Number(!v), dz: z + Number(v) }
}
export const nextEdge = (id) => id + (id >= offset ? stride : 1)
export const blank = () => ({ edges: [], doors: [], windows: [] })
export function line(a, b) {
  const ids = [],
    v = Math.abs(b.z - a.z) > Math.abs(b.x - a.x)
  if (v) for (let z = Math.min(a.z, b.z); z < Math.max(a.z, b.z); z++) ids.push(edge(a.x, z, true))
  else for (let x = Math.min(a.x, b.x); x < Math.max(a.x, b.x); x++) ids.push(edge(x, a.z))
  return ids
}
export function validPlans(plans) {
  return (
    Array.isArray(plans) &&
    plans.length === 2 &&
    plans.every((p, level) => {
      if (
        !p ||
        (p.stair != null && (level || !validStair(p.stair))) ||
        !Array.isArray(p.edges) ||
        p.edges.length > 280 ||
        !Array.isArray(p.doors) ||
        !Array.isArray(p.windows)
      )
        return false
      const walls = new Set(p.edges)
      if (walls.size !== p.edges.length || p.doors.length + p.windows.length > 50) return false
      for (const id of walls) {
        if (!Number.isInteger(id) || id < 0 || id >= 2 * offset) return false
        const { dx, dz } = coords(id)
        if (dx > cols || dz > rows) return false
      }
      return [...p.doors, ...p.windows].every((id) => walls.delete(id) && walls.delete(nextEdge(id)))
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
export function opening(p, id, kind) {
  const end = nextEdge(id)
  if (!p.edges.includes(id) || !p.edges.includes(end)) return null
  const clear = (k) => k !== id && k !== end && nextEdge(k) !== id
  const q = { ...p, doors: p.doors.filter(clear), windows: p.windows.filter(clear) }
  if (kind) q[kind].push(id)
  return q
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
    cells = new Set(),
    queue = [[-1, -1]],
    seen = new Set()
  for (let z = 0; z < rows; z++) for (let x = 0; x < cols; x++) cells.add(edge(x, z))
  for (let i = 0; i < queue.length; i++) {
    const [x, z] = queue[i],
      key = x + ',' + z
    if (seen.has(key) || x < -1 || z < -1 || x > cols || z > rows) continue
    seen.add(key)
    if (x >= 0 && z >= 0 && x < cols && z < rows) cells.delete(edge(x, z))
    const across = (u, w, v) =>
      u < 0 || w < 0 || u >= cols + Number(v) || w >= rows + Number(!v) || !walls.has(edge(u, w, v))
    if (across(x, z, true)) queue.push([x - 1, z])
    if (across(x + 1, z, true)) queue.push([x + 1, z])
    if (across(x, z, false)) queue.push([x, z - 1])
    if (across(x, z + 1, false)) queue.push([x, z + 1])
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
  for (const id of [...walls].sort((a, b) => a - b)) {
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
export function rectangles(cells) {
  const pending = new Set(cells),
    out = []
  for (const id of pending) {
    const { x, z } = coords(id)
    let w = 1,
      d = 1
    while (pending.has(edge(x + w, z))) w++
    outer: while (z + d < rows) {
      for (let i = 0; i < w; i++) if (!pending.has(edge(x + i, z + d))) break outer
      d++
    }
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) pending.delete(edge(x + i, z + j))
    out.push({ x: x / 2 - 5 + w / 4, z: z / 2 - 4 + d / 4, w: w / 2, d: d / 2 })
  }
  return out
}
export function onFloor(p, x, z) {
  return (
    x >= -5 &&
    x < 5 &&
    z >= -4 &&
    z < 4 &&
    layout(p).cells.has(edge(Math.floor(x * 2 + 10), Math.floor(z * 2 + 8)))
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
export function landing(p, stair) {
  const { cells, segments } = layout(p)
  if (stair) {
    const { x, z } = stairPoint(stair, 5.5)
    return { x, z, yaw: Math.atan2(stair.dx, stair.dz) }
  }
  const door = segments.find((w) => w.type === 'door' && w.normal)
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

export const storey = 2.94
export const stairSteps = 5
function validStair({ x, z, dx, dz }) {
  return (
    [x, z, dx, dz].every(Number.isInteger) &&
    Math.abs(dx) + Math.abs(dz) === 1 &&
    x >= 1 &&
    x < cols &&
    z >= 1 &&
    z < rows &&
    x + dx * 5 >= 1 &&
    x + dx * 5 < cols &&
    z + dz * 5 >= 1 &&
    z + dz * 5 < rows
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
export function stairFits(plans, s) {
  if (!validStair(s)) return false
  for (const [i, p] of plans.entries()) {
    for (let t = i ? 0.5 : -0.5; t <= (i ? 5.5 : 4.5); t += 0.5)
      for (const k of [-0.5, 0, 0.5]) {
        const { x, z } = stairPoint(s, t, k)
        if (!onFloor(p, x, z) || layout(p).segments.some((w) => touches(w, x, z, 0.1))) return false
      }
  }
  return true
}
export function stairRoute(s, level, x, z, u, w) {
  const from = stairPosition(s, x, z),
    to = stairPosition(s, u, w)
  if (!from.riding && !to.riding) return level
  if (!from.riding && (level ? from.along < 5 : from.along > 0)) return null
  if (!to.riding && to.along >= 0 && to.along <= 5) return null
  return Number(to.along >= 2.5)
}
export function stairOpening(cells, s) {
  const result = new Set(cells)
  if (s)
    for (let t = 0.5; t < 5; t++)
      for (const k of [-0.5, 0.5]) {
        const { x, z } = stairPoint(s, t, k)
        result.delete(edge(Math.floor(x * 2 + 10), Math.floor(z * 2 + 8)))
      }
  return result
}
export function addStair(plans, s) {
  const [lower, upper] = plans
  const next = [{ ...lower, stair: s }, upper]
  if (!upper.edges.length) {
    const exterior = layout(lower).segments.filter((w) => w.normal)
    const edges = exterior.flatMap((w) =>
      Array.from({ length: w.len * 2 }, (_, j) => w.id + j * (w.v ? stride : 1)),
    )
    next[1] = {
      edges,
      doors: [],
      windows: lower.windows.filter((id) => edges.includes(id) && edges.includes(nextEdge(id))),
    }
  }
  return stairFits(next, s) ? next : null
}
