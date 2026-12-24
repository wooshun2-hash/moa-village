import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Room } from './room.js'

let n = 0
const token = () => String(++n).padStart(36, '0')
function village() {
  const db = new DatabaseSync(':memory:')
  const clients = new Set()
  const room = new Room(
    { getWebSockets: () => [...clients] },
    {
      exec: (query, ...params) => {
        const rows = db.prepare(query).all(...params)
        return { toArray: () => rows }
      },
    },
  )
  const join = (name, key = token(), recover) => {
    const client = {
      readyState: 1,
      inbox: [],
      key,
      send: (raw) => client.inbox.push(JSON.parse(raw)),
      close: (code) => {
        client.closed ??= code
        clients.delete(client)
      },
      serializeAttachment: (p) => (client.player = p),
      deserializeAttachment: () => client.player ?? null,
      say: (data) => room.webSocketMessage(client, JSON.stringify(data)),
      last: (type) => client.inbox.findLast((m) => m.type === type),
    }
    clients.add(client)
    client.say({ name, token: key, recover })
    client.ready = client.last('ready')
    return client
  }
  return { join, db }
}

test('A child gets their own house back on another device, and both devices keep working', () => {
  const { join } = village()
  join('선생님')
  const first = join('민수')
  const { recovery, id, plots } = first.ready
  assert.match(recovery, /^[A-HJ-NP-Z2-9]{6}$/)
  const house = { ...plots.at(-1).house, roof: 5 }
  first.say({ type: 'save', house, seq: 1 })
  assert.equal(join('민수').closed, 4002)
  const tablet = join('민수', token(), ' ' + recovery.toLowerCase())
  assert.equal(tablet.ready.id, id)
  assert.equal(tablet.ready.plots.at(-1).house.roof, 5)
  assert.equal(tablet.ready.fresh, false)
  assert.equal(first.closed, 4003)
  assert.equal(join('민수', tablet.ready.token).ready.id, id)
  assert.equal(join('민수', first.key).ready.id, id)
})
test('Wrong codes are refused and guessing is slowed down', () => {
  const { join } = village()
  const { recovery } = join('민수').ready
  const other = join('지우').ready.recovery
  assert.equal(join('민수', token(), other).closed, 4006)
  for (let i = 0; i < 9; i++) assert.equal(join('없는 아이', token(), 'AAAAAA').closed, 4006)
  assert.equal(join('민수', token(), recovery).closed, 4007)
})
test('Codes and keys never reach classmates, and only the host can list or clear plots', () => {
  const { join, db } = village()
  const host = join('선생님'),
    a = join('민수'),
    b = join('지우')
  assert(host.ready.host && !a.ready.host)
  const secrets = [a.ready.recovery, a.key]
  a.say({ type: 'members' })
  a.say({ type: 'evict', id: b.ready.id, name: '지우' })
  assert(!a.last('members') && !b.closed)
  for (const s of secrets) assert(!JSON.stringify([b.inbox, host.inbox]).includes(s))
  host.say({ type: 'members' })
  assert.deepEqual(
    host.last('members').list.find((m) => m.name === '민수'),
    { id: a.ready.id, name: '민수', code: a.ready.recovery, online: true },
  )
  host.say({ type: 'evict', id: a.ready.id, name: '지우' })
  host.say({ type: 'evict', id: host.ready.id, name: '선생님' })
  assert(!a.closed && !host.closed)
  host.say({ type: 'evict', id: a.ready.id, name: '민수' })
  assert.equal(a.closed, 4005)
  assert.equal(b.last('cleared').id, a.ready.id)
  assert.equal(db.prepare('SELECT count(*) n FROM recovery WHERE id=?').get(a.ready.id).n, 0)
  const next = join('서연')
  assert.equal(next.ready.id, a.ready.id)
  assert.notEqual(next.ready.recovery, a.ready.recovery)
})
test('A full village still lets its own children back in', () => {
  const { join } = village()
  const all = Array.from({ length: 30 }, (_, i) => join('친구' + i))
  assert.equal(join('새 친구').closed, 4001)
  assert.equal(join('친구7').closed, 4002)
  assert.equal(join('친구7', token(), all[7].ready.recovery).ready.id, all[7].ready.id)
})
