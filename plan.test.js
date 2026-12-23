import test from 'node:test'
import assert from 'node:assert/strict'
import { starter } from './catalog.js'
import {
  blank,
  validPlans,
  samplePlans,
  convert,
  edge,
  layout,
  opening,
  drawWall,
  line,
  rectangles,
  blocked,
  onFloor,
  landing,
  addStair,
  stairPoint,
  stairOpening,
  stairFits,
  stairRoute,
} from './plan.js'
test('Templates convert to editable walls. Removing an outer edge opens the room.', () => {
  for (const width of [4, 6, 7.5, 9]) {
    const plans = convert({ ...starter(), width })
    assert(validPlans(plans))
    const p = plans[0]
    assert(layout(p).cells.size > 0)
    assert.equal(layout(drawWall(p, [p.edges[0]], true)).cells.size, 0)
  }
})
test('L plan, windows, openings and two independent floor plates', () => {
  const [p, q] = samplePlans()
  assert(validPlans([p, q]))
  assert.equal(layout(p).cells.size, 188)
  assert.equal(layout(q).cells.size, 99)
  assert.equal(
    rectangles(layout(p).cells).reduce((a, b) => a + b.w * b.d, 0),
    47,
  )
  assert(onFloor(p, 0, 2) && !onFloor(q, 0, 2) && !onFloor(p, 3, 2))
  assert(blocked(p, -1, 0))
  assert(!blocked(p, -1, 1))
  const closed = opening(p, p.doors[1], null)
  assert(blocked(closed, -1, 1))
  assert(!blocked(opening(closed, p.doors[1], 'doors'), -1, 1))
  assert(blocked(p, -2.5, 3))
  assert(onFloor(p, landing(p).x, landing(p).z))
  assert(!validPlans([p, { ...q, doors: [q.windows[0]] }]))
  assert(!validPlans([{ ...p, edges: [edge(20, 1)] }, q]))
})
test('Stairs automatically create an upstairs landing, cut the floor, and work in both directions', () => {
  const plans = samplePlans()
  const s = plans[0].stair
  assert(stairFits(plans, s))
  const pair = addStair([plans[0], blank()], s)
  assert(validPlans(pair))
  assert(stairFits(pair, s))
  assert.equal(stairOpening(layout(plans[1]).cells, s).size, 89)
  assert(!addStair(plans, { ...s, x: 0 }))
  assert(!addStair(plans, { ...s, x: 8 }))
  for (const dir of [-1, 1]) {
    let level = dir === 1 ? 0 : 1
    for (let j = 0; j < 60; j++) {
      const t = dir === 1 ? j / 10 - 0.5 : 5.5 - j / 10
      const a = stairPoint(s, t),
        b = stairPoint(s, t + dir / 10)
      level = stairRoute(s, level, a.x, a.z, b.x, b.z)
      assert.notEqual(level, null)
    }
    assert.equal(level, dir === 1 ? 1 : 0)
  }
})
test('U-shaped courtyard stays open to the outside', () => {
  let p = blank()
  const path = [
    [1, 1],
    [17, 1],
    [17, 12],
    [13, 12],
    [13, 5],
    [5, 5],
    [5, 12],
    [1, 12],
    [1, 1],
  ]
  for (let j = 1; j < path.length; j++) {
    const [x, z] = path[j - 1],
      [u, v] = path[j]
    p = drawWall(p, line({ x, z }, { x: u, z: v }))
  }
  assert.equal(layout(p).cells.size, 16 * 11 - 8 * 7)
})
