import test from 'node:test'
import assert from 'node:assert/strict'
import { items, starter } from './catalog.js'
import { fittings } from './collection.js'
import { samplePlans } from './plan.js'
import { Room } from './room.js'

function save(house) {
  const messages = []
  const room = new Room({ getWebSockets: () => [] }, { exec: () => ({ toArray: () => [] }) })
  room.webSocketMessage(
    {
      deserializeAttachment: () => ({ id: 1, name: '모아' }),
      send: (raw) => messages.push(JSON.parse(raw)),
    },
    JSON.stringify({ type: 'save', house, seq: 1 }),
  )
  return messages.length === 1 && messages[0].type === 'saved'
}

test('Legacy homes and all exterior choices can be saved in a classroom', () => {
  assert(save(starter()))
  const models = items.filter((item) => fittings.includes(item.type))
  assert.equal(new Set(models.map((item) => item.name)).size, 16)
  assert.equal(new Set(items.map((item) => item.id)).size, items.length)
  for (const { type, i } of models) {
    assert(
      save({
        ...starter(),
        plans: samplePlans(),
        facade: 11,
        upperFacade: 0,
        [type]: i,
        tint: { [type]: '#feddaa' },
      }),
    )
    assert(!save({ ...starter(), [type]: (i + 4) % 16 }))
  }
  assert(!save({ ...starter(), upperFacade: 16 }))
})
