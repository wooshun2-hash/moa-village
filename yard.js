import { lookup } from './catalog.js'

// How far from the middle of a plot an item can stand. The room refuses anything past 6.
export const reach = { x: 5.75, z: 5.25 }
const clamp = (n, max) => Math.max(-max, Math.min(max, n))
export const keepInYard = (h) => ({
  ...h,
  parts: h.parts.map((p) => ({ ...p, x: clamp(p.x, reach.x), z: clamp(p.z, reach.z) })),
})
export function resizeHouse(h, width, depth) {
  const sx = width / (h.width ?? 6),
    sz = depth / (h.depth ?? 4.5)
  const parts = h.parts.map((p) => {
    if (lookup[p.id].type === 'garden')
      return { ...p, z: Math.abs(p.z - 2.67) < 0.01 ? depth / 2 + 0.42 : p.z }
    return { ...p, x: p.x * sx, z: p.z * sz }
  })
  const walls = h.walls.map((w) => ({ ...w, x: w.x * sx, z: w.z * sz, dx: w.dx * sx, dz: w.dz * sz }))
  return keepInYard({ ...h, width, depth, parts, walls })
}
