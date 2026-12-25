import test from 'node:test'
import assert from 'node:assert/strict'
import { part } from './catalog.js'
import { vacant } from './demo.js'
import { createFit } from './fit.js'
import {
  addRoom,
  addStair,
  isLot,
  keepStair,
  layout,
  removeFloor,
  spacedSlots,
  withOpenings,
} from './plan.js'

// Every thing is a one-metre cube, so distances are easy to follow.
const fit = createFit(() => [{ x0: -0.5, x1: 0.5, y0: 0, y1: 1, z0: -0.5, z1: 0.5 }])
const room = () => {
  const h = vacant()
  h.plans = [withOpenings(addRoom(h.plans[0], { x: 4, z: 4 }, { x: 16, z: 12 })), h.plans[1]]
  return h
}
const sofa = (x, z) => part('furniture0', x, z)

test('a new plot is empty and the first room comes with a way in', () => {
  assert(isLot(vacant()))
  const h = room()
  assert(!isLot(h))
  assert.equal(h.plans[0].doors.length, 1)
  assert(h.plans[0].windows.length > 0)
})
test('things stop at walls and at each other', () => {
  const h = room()
  assert.equal(fit.clash(h, sofa(0, 0), []), null)
  assert.equal(fit.clash(h, sofa(-3, 0), []), 'wall')
  const other = sofa(0.5, 0)
  assert.equal(fit.clash(h, sofa(0, 0), [other]), other)
  const spot = fit.nearest(h, sofa(0, 0), [other])
  assert.equal(fit.clash(h, { ...sofa(0, 0), ...spot }, [other]), null)
})
test('an old house is put in order without losing anything', () => {
  const h = { ...room(), parts: [sofa(-3, 0), sofa(0, 0), sofa(0.25, 0)] }
  const { house } = fit.tidy(h, true)
  assert.equal(house.parts.length, 3)
  for (const p of house.parts)
    assert.equal(
      fit.clash(
        house,
        p,
        house.parts.filter((q) => q !== p),
      ),
      null,
    )
})
test('rubbing out a corner leaves an L-shaped house with closed walls', () => {
  const [p] = room().plans
  const next = removeFloor(p, { x: 10, z: 8 }, { x: 16, z: 12 })
  assert.equal(layout(p).cells.size - layout(next).cells.size, 24)
  assert(layout(next).cells.size > 0)
})
test('a stair steps aside when its floor goes', () => {
  const both = addStair(room().plans, { x: 6, z: 11, dx: 0, dz: -1 })
  assert(both)
  assert.equal(keepStair(both).stair, 'same')
  const lower = removeFloor(both[0], { x: 4, z: 4 }, { x: 8, z: 12 })
  const kept = keepStair([lower, both[1]])
  assert.equal(kept.stair, 'moved')
  const none = keepStair([{ ...both[0], edges: [], doors: [], windows: [] }, both[1]])
  assert.equal(none.stair, 'gone')
  assert.equal(none.plans[0].stair, undefined)
})
test('places offered for windows never overlap', () => {
  const [p] = room().plans
  const slots = spacedSlots(p, 'windows')
  assert(slots.length > 6)
  assert.equal(new Set(slots).size, slots.length)
})
