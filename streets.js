import { plots } from './catalog.js'

export const roadWidth = 2.58
export const bankWidth = 3.2
const central = plots.filter((_, i) => i % 5 === 2)
const streetNodes = plots.map(({ x, z }) => ({ x, z: z + 6.65 }))

// The river is continuous in world space, including between lots rendered at different detail levels.
export function riverX(z) {
  const row = central.findLastIndex((p) => p.z + 8.5 <= z)
  const current = central[Math.max(0, row)]
  const next = row >= 0 ? central[row + 1] : null
  const t = next ? Math.min(1, (z - current.z - 8.5) / (next.z - current.z - 8.5)) : 0
  const drift = next ? (next.x - current.x) * t * t * (3 - 2 * t) : 0
  return current.x - 10.8 + 0.68 * Math.sin(z * 0.35) + drift
}
export const roads = []
export const crossings = []
const lerp = (a, b, t) => a + (b - a) * t
function connect(a, b, width = roadWidth) {
  roads.push({ a, b, width })
}
function crossing(a, b) {
  // Solve for the intersection along the road rather than assuming a fixed offset from a house.
  let lo = 0,
    hi = 1
  for (let i = 0; i < 24; i++) {
    const t = (lo + hi) / 2
    if (lerp(a.x, b.x, t) < riverX(lerp(a.z, b.z, t))) lo = t
    else hi = t
  }
  const x = lerp(a.x, b.x, hi),
    z = lerp(a.z, b.z, hi)
  const angle = -Math.atan2(b.z - a.z, b.x - a.x)
  return { x, z, angle, halfLength: 2.94 }
}
function junction(row, col) {
  const start = streetNodes[row * 5 + col]
  const offset = col === 0 ? -10.3 : 10.3
  if (col !== 2) return { x: start.x + offset, z: start.z }
  const end = streetNodes[row * 5 + col + 1]
  return { x: start.x + offset, z: lerp(start.z, end.z, offset / (end.x - start.x)) }
}
for (let row = 0; row < central.length; row++) {
  const first = row * 5
  const nodes = streetNodes.slice(first, first + 5)
  connect(junction(row, 0), nodes[0])
  for (let i = 1; i < nodes.length; i++) connect(nodes[i - 1], nodes[i])
  connect(nodes[4], junction(row, 4))
  crossings.push(crossing(nodes[1], nodes[2]))
  for (const col of [0, 2, 4]) {
    if (!row) continue
    const start = junction(row - 1, col),
      end = junction(row, col)
    const bend = { x: end.x + (col === 0 ? -0.65 : 0.65), z: plots[first + col].z - 2.7 }
    connect(start, bend, 2.1)
    connect(bend, end, 2.1)
  }
}

export function clearOfStreets(x, z, radius) {
  const plaza = plots[12]
  if (Math.hypot(x - plaza.x - 1, (z - plaza.z - 8.5) * 1.6) < 6 + radius) return false
  if (Math.abs(x - riverX(z)) < bankWidth / 2 + radius) return false
  return !roads.some(({ a, b, width }) => {
    const dx = b.x - a.x,
      dz = b.z - a.z
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)))
    return Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < width / 2 + radius
  })
}
export function bridgeHeight(x, z) {
  for (const bridge of crossings) {
    const dx = x - bridge.x,
      dz = z - bridge.z
    const sin = Math.sin(bridge.angle),
      cos = Math.cos(bridge.angle)
    const along = Math.abs(dx * cos - dz * sin)
    const across = Math.abs(dx * sin + dz * cos)
    if (across <= roadWidth / 2 && along <= bridge.halfLength)
      return deckHeight(along, bridge.halfLength)
  }
  return 0
}
export function deckHeight(distance, halfLength) {
  return 0.045 + 0.23 * (1 - (distance / halfLength) ** 2)
}
// Water off the bridges, and the railings along them.
export function intoRiver(x, z) {
  for (const { x: X, z: Z, angle, halfLength } of crossings) {
    const dx = x - X,
      dz = z - Z
    const along = Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle)),
      across = Math.abs(dx * Math.sin(angle) + dz * Math.cos(angle))
    if (along > halfLength || across > roadWidth / 2 + 0.13) continue
    return across > roadWidth / 2 - 0.27
  }
  return Math.abs(x - riverX(z)) < 1.45
}
