import test from 'node:test'
import assert from 'node:assert/strict'
import { convert, layout, opening, validPlans, wideDoors } from './plan.js'
import { starter } from './catalog.js'
import { deck, decks, veranda, windowHole } from './walls.js'
import { Room } from './room.js'

function saves(house) {
  const answers = []
  const room = new Room({ getWebSockets: () => [] }, { exec: () => ({ toArray: () => [] }) })
  room.webSocketMessage(
    {
      deserializeAttachment: () => ({ id: 1, name: '모아' }),
      send: (raw) => answers.push(JSON.parse(raw)),
    },
    JSON.stringify({ type: 'save', house, seq: 1 }),
  )
  return answers.length === 1 && answers[0].type === 'saved'
}

const plain = () => {
  const house = { ...starter(3), width: 8 }
  return { ...house, wall: 8, plans: convert(house) }
}
test('The veranda runs on in front of the door', () => {
  const h = plain()
  const [front] = veranda(h).filter((run) => !run.v && run.normal > 0)
  assert.equal(front.doors.length, 1)
  assert.equal(front.spans.length, 1)
  const [a, b] = front.spans[0]
  assert.ok(front.doors[0].x > a && front.doors[0].x < b)
  assert.ok(decks(h).length >= 1)
  assert.deepEqual(decks({ ...h, wall: 3 }), [])
})
test('It stops for a garage', () => {
  const h = plain()
  const door = layout(h.plans[0]).segments.find((s) => s.type === 'door' && s.normal)
  h.plans[0] = opening(h.plans[0], door.id, 'doors', { i: 8 })
  const front = veranda(h).find((run) => !run.v && run.normal > 0)
  assert.equal(front.doors.length, 0)
  assert.ok(front.spans.every(([a, b]) => b < door.x || a > door.x))
})
test('Every door and window on the shelves can be saved', () => {
  const h = plain()
  const [p] = h.plans
  const door = p.doors[0],
    pane = p.windows[0]
  for (const i of [0, 7, 10, ...wideDoors])
    assert.ok(validPlans([opening(p, door, 'doors', { i }), h.plans[1]]), 'door ' + i)
  for (let i = 0; i <= 13; i++) assert.ok(validPlans([opening(p, pane, 'windows', { i }), h.plans[1]]))
  assert.ok(saves({ ...h, door: 10, window: 8 }))
  assert.ok(!saves({ ...h, wall: 9 }))
  assert.ok(!saves({ ...h, door: 9 }))
  assert.ok(saves({ ...h, window: 10 }))
  assert.ok(!saves({ ...h, window: 11 }))
})
test('The paper window is as tall as the paper door', () => {
  for (const [raised, low] of [
    [false, 0.36],
    [true, deck.top],
  ]) {
    const { y, height } = windowHole(8, raised)
    assert.ok(Math.abs(y + height / 2 - 2.36) < 1e-9 && Math.abs(y - height / 2 - low) < 1e-9)
  }
})
