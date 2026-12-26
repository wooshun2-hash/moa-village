import test from 'node:test'
import assert from 'node:assert/strict'
import { starter } from './catalog.js'
import { extra } from './collection.js'
import { Room } from './room.js'
import { keepInYard } from './yard.js'

function reply(house) {
  const messages = []
  const room = new Room({ getWebSockets: () => [] }, { exec: () => ({ toArray: () => [] }) })
  room.webSocketMessage(
    {
      deserializeAttachment: () => ({ id: 1, name: '모아' }),
      send: (raw) => messages.push(JSON.parse(raw)),
    },
    JSON.stringify({ type: 'save', house, seq: 7 }),
  )
  return messages
}
test('The room reports a refused save, and an out-of-range house can be repaired', () => {
  const h = starter()
  h.parts.push(extra('선인장', 8.75, 3.5))
  assert.deepEqual(reply(h), [{ type: 'rejected', seq: 7 }])
  assert.deepEqual(reply(keepInYard(h)), [{ type: 'saved', seq: 7 }])
})
