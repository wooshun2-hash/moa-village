import test from 'node:test'
import assert from 'node:assert/strict'
import { starter } from './catalog.js'
import { extra } from './collection.js'
import { Room } from './room.js'
import { keepInYard, reach, resizeHouse } from './yard.js'

function reply(house) {
  const messages = []
  const room = new Room({ getWebSockets: () => [] }, { exec() {} })
  room.webSocketMessage(
    {
      deserializeAttachment: () => ({ id: 1, name: '모아' }),
      send: (raw) => messages.push(JSON.parse(raw)),
    },
    JSON.stringify({ type: 'save', house, seq: 7 }),
  )
  return messages
}
const yard = () => {
  const h = starter()
  for (const x of [-reach.x, 4.5, reach.x])
    for (const z of [-reach.z, reach.z]) h.parts.push(extra('선인장', x, z))
  return h
}

test('A house of any size can be saved with items at the edge of the yard', () => {
  for (const width of [4, 6, 7.5, 9])
    for (const depth of [3, 4.5, 7])
      assert.deepEqual(reply(resizeHouse(yard(), width, depth)), [{ type: 'saved', seq: 7 }])
})
test('Items inside the yard keep their proportions when the house grows', () => {
  const h = starter()
  h.parts = [extra('선인장', 2, -1)]
  const [p] = resizeHouse(h, 9, 4.5).parts
  assert.equal(p.x, 3)
  assert.equal(p.z, -1)
})
test('The room reports a refused save, and an out-of-range house can be repaired', () => {
  const h = starter()
  h.parts.push(extra('선인장', 6.75, 3.5))
  assert.deepEqual(reply(h), [{ type: 'rejected', seq: 7 }])
  assert.deepEqual(reply(keepInYard(h)), [{ type: 'saved', seq: 7 }])
})
