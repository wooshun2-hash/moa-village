import test from 'node:test'
import assert from 'node:assert/strict'
import { vacant } from './demo.js'
import { materials, rough } from './patterns.js'
import {
  covered,
  coverWall,
  addRoom,
  blank,
  drawWall,
  finishAt,
  layout,
  line,
  paintRoom,
  roomsOf,
  withOpenings,
} from './plan.js'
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

test('A room keeps a floor and wallpaper of its own, on both sides of a shared wall', () => {
  const plan = drawWall(room(), line({ x: 10, z: 4 }, { x: 10, z: 12 }))
  const rooms = roomsOf(plan)
  assert.equal(rooms.length, 2)
  const [[a], [b]] = rooms
  let h = { ...vacant(), plans: [plan, blank()], floor: 3 }
  h = paintRoom(h, 0, 'floor', a, 6)
  h = paintRoom(h, 0, 'paper', a, 2)
  h = paintRoom(h, 0, 'paper', b, 5)
  h = paintRoom(h, 0, 'floor', a, 7)
  assert.equal(h.rooms.length, 3)
  assert.deepEqual(
    [a, b].map((c) => finishAt(h, 0, 'floor')(c).i),
    [7, 3],
  )
  const kinds = new Map()
  const m = {
    box() {},
    face(type, i, tint, points) {
      if (type === 'paper')
        kinds.set(i, (kinds.get(i) ?? new Set()).add(points[0][0] < 0 ? 'left' : 'right'))
    },
  }
  drawWalls(
    m,
    stretches(layout(plan).segments, () => false),
    {
      h,
      paper: finishAt(h, 0, 'paper'),
      floor: 0,
      papered: true,
    },
  )
  assert.deepEqual(
    [...kinds].map(([, sides]) => sides.size),
    [1, 1],
  )
})

test('A new house shows bare blocks until each wall and room is finished by hand', () => {
  for (const kind in materials) assert.equal(materials[kind].length, rough + 1)
  let h = { ...vacant(), plans: [room(), blank()] }
  assert(draw(h).faces.some(([type, i]) => type === 'facade' && i === rough))
  assert.deepEqual(covered(h), { wall: [0, 20], floor: [0, 1], paper: [0, 1], ceiling: [0, 1] })
  const outer = h.plans[0].edges
  h = { ...h, plans: [coverWall(h.plans[0], outer, { i: 2 }), blank()] }
  assert(!draw(h).faces.some(([type, i]) => type === 'facade' && i === rough))
  assert.deepEqual(covered(h).wall, [20, 20])
  const [cell] = roomsOf(h.plans[0])[0]
  assert.deepEqual(covered(paintRoom(h, 0, 'floor', cell, 4)).floor, [1, 1])
  // Houses that stood before keep their plain walls.
  const { raw: _, ...older } = { ...vacant(), plans: [room(), blank()] }
  assert(!draw(older).faces.some(([, i]) => i === rough))
})
