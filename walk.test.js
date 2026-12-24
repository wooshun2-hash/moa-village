import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, bumps, footprint, place } from './walk.js'
import { crossings, intoRiver, riverX, roads } from './streets.js'
import { plots } from './catalog.js'

const table = { x0: -1, x1: 1, z0: -0.5, z1: 0.5 }
const walk = (from, dx, dz, boxes, steps) => {
  let at = from
  for (let i = 0; i < steps; i++)
    advance(at, dx, dz, (x, z) => !bumps(boxes, at, { x, z }) && ((at = { x, z }), true))
  return at
}
test('Furniture stops a walker, lets them slide past, and never traps them', () => {
  const stopped = walk({ x: 0, z: 2 }, 0, -0.1, [table], 40)
  assert(stopped.z >= 0.7 - 1e-9 && stopped.z < 0.85)
  const slid = walk({ x: 0, z: 2 }, 0.07, -0.07, [table], 60)
  assert(slid.x > 1.2 && slid.z < -0.5)
  assert(walk({ x: 0, z: 0 }, 0, 0.1, [table], 20).z > 1.9)
})
test('Turned furniture blocks where it is drawn', () => {
  const b = place({ x0: 0, x1: 2, z0: 0, z1: 1 }, 5, 5, Math.PI / 2)
  for (const [k, v] of Object.entries({ x0: 5, x1: 6, z0: 3, z1: 5 })) assert(Math.abs(b[k] - v) < 1e-9)
})
test('Rugs, flowers and lamps overhead are not in the way', () => {
  const part = (w, h, d, y) => [{ elements: [w, 0, 0, 0, 0, h, 0, 0, 0, 0, d, 0, 0, y, 0, 1] }]
  assert.equal(footprint({ box: [part(3, 0.05, 2, 0.03)] }).length, 0)
  assert.equal(footprint({ box: [part(1, 0.4, 1, 2)] }).length, 0)
  assert.equal(footprint({ ball: [part(0.16, 0.14, 0.16, 0.25)] }).length, 0)
  assert.equal(footprint({ box: [part(0.1, 2, 0.1, 1)] }).length, 1)
  assert.equal(footprint({ box: [part(1.5, 0.1, 0.8, 0.7), part(0.1, 0.7, 0.1, 0.35)] }).length, 1)
})
test('The river is crossed by its bridges only, and every road stays open', () => {
  assert(intoRiver(riverX(30), 30) || crossings.some((c) => Math.abs(c.z - 30) < 2))
  for (const { a, b } of roads)
    for (let t = 0; t <= 1; t += 0.01) assert(!intoRiver(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t))
  for (const p of plots) assert(!intoRiver(p.x, p.z + 2.6))
})
