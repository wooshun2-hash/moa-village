// How far from the middle of a plot an item can stand. The room refuses anything past 8.
export const reach = { x: 7.75, back: 7.25, front: 5.25 }
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
export const inReach = (x, z) => ({
  x: clamp(x, -reach.x, reach.x),
  z: clamp(z, -reach.back, reach.front),
})
export const keepInYard = (h) => ({
  ...h,
  parts: h.parts.map((p) => ({ ...p, ...inReach(p.x, p.z) })),
})
