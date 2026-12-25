import test from 'node:test'
import assert from 'node:assert/strict'
import { vacant } from './demo.js'
import { addRoom, blank, layout, withOpenings } from './plan.js'
import { drawWalls, stretches } from './walls.js'

const room = () => withOpenings(addRoom(blank(), { x: 4, z: 4 }, { x: 16, z: 12 }))
function draw(house) {
  const boxes = []
  const faces = []
  const m = { box: (c) => boxes.push(c), face: (...a) => faces.push(a) }
  drawWalls(
    m,
    stretches(layout(room()).segments, () => false),
    { h: house, floor: 0, trim: 'trim' },
  )
  return { boxes, faces }
}
test('A wall is one stretch from corner to corner, whatever windows and doors are in it', () => {
  const runs = stretches(layout(room()).segments, () => false)
  assert.equal(runs.length, 4)
  assert(runs.every((r) => r.ends.every((e) => e === 'corner')))
})
test('Posts and boards come only when they are asked for', () => {
  assert.equal(draw(vacant()).boxes.length, 0)
  assert(draw({ ...vacant(), framed: true }).boxes.length > 0)
})
test('A new house has nothing on it that was not chosen', () => {
  const h = vacant()
  assert(h.roofless && h.bare && h.rail === 2 && !h.framed)
  for (const key of ['porch', 'awning', 'ledge', 'lantern', 'facade', 'paper', 'floor'])
    assert.equal(h[key], undefined)
})
