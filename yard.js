// How far from the middle of a plot an item can stand. The room refuses anything past 6.
export const reach = { x: 5.75, z: 5.25 }
const clamp = (n, max) => Math.max(-max, Math.min(max, n))
export const keepInYard = (h) => ({
  ...h,
  parts: h.parts.map((p) => ({ ...p, x: clamp(p.x, reach.x), z: clamp(p.z, reach.z) })),
})
