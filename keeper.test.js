import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Room, newRoomCode, unusedDays } from './room.js'
import { Keeper, answer, forget } from './keeper.js'

const storage = () => {
  const db = new DatabaseSync(':memory:')
  return {
    exec: (query, ...params) => {
      const rows = db.prepare(query).all(...params)
      return { toArray: () => rows }
    },
  }
}
function town() {
  const rooms = new Map(),
    keepers = new Map()
  const from = (map, id, make) => map.get(id) ?? map.set(id, make()).get(id)
  const store = {
    village: (code) => from(rooms, code, () => new Room({ getWebSockets: () => [] }, storage())),
    keeper: (id) => from(keepers, id, () => new Keeper(storage())),
    newCode: newRoomCode,
  }
  return { store, ask: (path, input, user = null) => answer(path, input, user, store) }
}
const kim = { id: 'u1', name: 'Kim' },
  lee = { id: 'u2', name: 'Lee' }

test('A signed-in teacher finds their village again on any device', async () => {
  const { ask } = town()
  const made = await ask('/new', { mode: 'pick' }, kim)
  assert.equal(made.kept, true)
  const { user, rooms } = await ask('/me', {}, kim)
  assert.equal(user.name, 'Kim')
  assert.deepEqual(rooms, [{ code: made.code, key: made.key, people: 0 }])
  assert.deepEqual((await ask('/me', {}, lee)).rooms, [])
  assert.deepEqual(await ask('/me', {}), { user: null })
})
test('A village opened without an account can be put into one, by one teacher and with its key', async () => {
  const { ask, store } = town()
  const { code, key, kept } = await ask('/new', { mode: 'pick' })
  assert.equal(kept, false)
  assert.equal((await ask('/keep', { code, key: 'WRONGWRONG' }, kim)).result, 'code')
  assert.equal((await ask('/keep', { code, key })).result, 'guest')
  assert.equal((await ask('/keep', { code, key }, kim)).result, 'kept')
  assert.equal((await ask('/keep', { code, key }, lee)).result, 'taken')
  assert.deepEqual(store.keeper('u2').list(), [])
  // A slip with the key later on must not take it off the list.
  assert.equal((await ask('/keep', { code, key: 'WRONGWRONG' }, kim)).result, 'kept')
  assert.equal((await ask('/me', {}, kim)).rooms.length, 1)
})
test('Only an unused village that nobody keeps is ever cleared away', async () => {
  const { ask, store } = town()
  const guest = await ask('/new', { mode: 'pick' })
  const days = (store.village(guest.code).due() - Date.now()) / 86400000
  assert.ok(Math.abs(days - unusedDays) < 0.01)
  const kept = await ask('/new', { mode: 'pick' }, kim)
  assert.equal(store.village(kept.code).due(), null)
  // From before accounts: a key, but no date.
  const old = store.village('123456')
  old.set('key', 'ABCDEFGHJK')
  assert.equal(old.due(), null)
  assert.equal((await ask('/keep', { code: '123456', key: 'abcdefghjk' }, kim)).result, 'kept')
})
test('Visits put the day off', async () => {
  const { ask, store } = town()
  const { code } = await ask('/new', { mode: 'pick' })
  const room = store.village(code)
  room.set('used', String(Date.now() - 80 * 86400000))
  room.visited()
  assert.ok(room.due() > Date.now() + 89 * 86400000)
})
test('Deleting a village, and leaving ChubbyEdu, clears only what belongs to that teacher', async () => {
  const { ask, store } = town()
  const [a, b] = [await ask('/new', {}, kim), await ask('/new', {}, kim)]
  const c = await ask('/new', {}, lee)
  assert.equal((await ask('/drop', { code: a.code, key: 'WRONGWRONG' })).result, 'code')
  assert.equal((await ask('/drop', { code: a.code, key: a.key })).result, 'dropped')
  assert.equal(store.village(a.code).exists(), false)
  assert.deepEqual(await forget('u1', store), { rooms: 1 })
  assert.deepEqual(await forget('u1', store), { rooms: 0 })
  assert.equal(store.village(b.code).exists(), false)
  assert.equal(store.village(c.code).exists(), true)
})
test('Guessing keys of a village runs out after ten tries', async () => {
  const { ask } = town()
  const { code, key } = await ask('/new', {})
  for (let i = 0; i < 10; i++) await ask('/drop', { code, key: 'WRONGWRONG' })
  assert.equal((await ask('/drop', { code, key })).result, 'wait')
  assert.equal(await ask('/drop', { code: 'no such code', key }), null)
})
