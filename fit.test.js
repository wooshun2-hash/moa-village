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
// A thin thing 60 cm wide, for walls and tables.
const flat = createFit((id) =>
  id.startsWith('furniture')
    ? [{ x0: -0.8, x1: 0.8, y0: 0, y1: 0.8, z0: -0.45, z1: 0.45 }]
    : [{ x0: -0.3, x1: 0.3, y0: 0, y1: 0.4, z0: -0.15, z1: 0.15 }],
)
const shelf = (x, z, r = 0) => part('extra19', x, z, r)
test('a bookshelf goes on a wall by itself, never on the floor', () => {
  const h = room()
  const at = flat.seat(h, shelf(0, 0), [], { auto: true })
  assert(flat.rest(h, at).wall)
  assert(flat.rest(h, at).y > 1)
  // It lies flat against the wall, and not on a window.
  for (const x of [-2, -1, 0, 1, 2])
    for (const z of [-1.5, 0, 1.5]) assert(flat.rest(h, flat.seat(h, shelf(x, z), [])).wall)
  assert.equal(flat.rest(h, shelf(0, 0)).y, 0)
  const second = flat.seat(h, shelf(0, 0), [at], { auto: true })
  assert(Math.hypot(second.x - at.x, second.z - at.z) > 0.5)
})
test('dropped over a desk it stands on the desk, with nothing over the edge', () => {
  const desk = part('furniture16', 0, 0)
  const h = { ...room(), parts: [desk] }
  const at = flat.seat(h, shelf(0.75, 0.4), [desk])
  assert.equal(flat.rest(h, at).on, desk)
  assert(at.x + 0.3 < 0.801 && at.z + 0.15 < 0.451)
  const cup = flat.seat(h, part('extra48', 2, 1), [desk], { auto: true })
  assert.equal(flat.rest(h, cup).on, desk)
  // A piano does not.
  assert.equal(flat.rest(h, part('extra112', 0, 0)).y, 0)
})
test('turning a shelf brings it to a wall that faces that way', () => {
  const h = room()
  for (const turn of [0, 1, 2, 3]) {
    const at = flat.seat(h, shelf(0, 0, turn), [], { turn })
    assert.equal(at.r, turn)
    assert(flat.rest(h, at).wall)
  }
})
test('a shelf follows when its wall is moved', () => {
  const h = room()
  const at = flat.seat(h, shelf(0, 0), [], { auto: true })
  const smaller = {
    ...h,
    plans: [withOpenings(addRoom(vacant().plans[0], { x: 6, z: 5 }, { x: 14, z: 11 })), h.plans[1]],
    parts: [at],
  }
  const { house, lost } = flat.tidy(smaller)
  assert.equal(lost, 0)
  assert(flat.rest(house, house.parts[0]).wall)
})
