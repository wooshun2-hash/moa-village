// Keeping a walker out of solid things. Boxes are { x0, x1, z0, z1 } on the ground.
const hits = (b, x, z, r) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r
// Something already overlapping never holds the walker, so nobody is trapped where they arrive.
export function bumps(boxes, from, to, r = 0.2) {
  return boxes.some((b) => hits(b, to.x, to.z, r) && !hits(b, from.x, from.z, r))
}
// Turn a box about the origin and move it to where the item stands.
export function place(b, x, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const cx = (b.x0 + b.x1) / 2,
    cz = (b.z0 + b.z1) / 2,
    w = (b.x1 - b.x0) / 2,
    d = (b.z1 - b.z0) / 2
  const X = x + cx * c + cz * s,
    Z = z - cx * s + cz * c
  const W = Math.abs(c) * w + Math.abs(s) * d,
    D = Math.abs(s) * w + Math.abs(c) * d
  return { x0: X - W, x1: X + W, z0: Z - D, z1: Z + D }
}
const round = [
  'ball',
  'soft',
  'bulb',
  'tube',
  'cylinder',
  'cone',
  'pot',
  'disk',
  'crown',
  'grove',
  'fir',
  'water',
]
// The ground covered by a model's parts between shin and head, given each part's matrix elements.
// Outdoors only up to the waist, so branches and gate beams can be passed under.
export function footprint(parts, head = 0.85) {
  const boxes = []
  for (const [type, list] of Object.entries(parts)) {
    if (type === 'shade' || type === 'halo') continue
    const k = round.includes(type) ? 0.45 : 0.5
    for (const [{ elements: e }] of list) {
      const half = (i) => k * (Math.abs(e[i]) + Math.abs(e[i + 4]) + Math.abs(e[i + 8]))
      const w = half(0),
        h = half(1),
        d = half(2)
      const [x, y, z] = [e[12], e[13], e[14]]
      if (y + h < 0.2 || y - h > head) continue
      // Flower heads and stems brush past.
      if (Math.max(w, d) < 0.125 && h < 0.25) continue
      boxes.push({ x0: x - w, x1: x + w, z0: z - d, z1: z + d })
    }
  }
  return boxes.filter(
    (a, i) =>
      !boxes.some(
        (b, j) =>
          j !== i &&
          b.x0 <= a.x0 &&
          b.x1 >= a.x1 &&
          b.z0 <= a.z0 &&
          b.z1 >= a.z1 &&
          (j < i || b.x1 - b.x0 > a.x1 - a.x0 || b.z1 - b.z0 > a.z1 - a.z0),
      ),
  )
}
// Go straight if possible, otherwise slide along whatever is in the way.
export function advance(from, dx, dz, go) {
  if (go(from.x + dx, from.z + dz)) return 1
  const length = Math.hypot(dx, dz)
  if (Math.abs(dx) > length * 0.05 && go(from.x + dx, from.z)) return Math.abs(dx) / length
  if (Math.abs(dz) > length * 0.05 && go(from.x, from.z + dz)) return Math.abs(dz) / length
  return 0
}
