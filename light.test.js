import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Room } from './room.js'
import { starter } from './catalog.js'
import { diff, patch, seal } from './wire.js'

let n = 0
function village() {
  const db = new DatabaseSync(':memory:')
  const clients = new Set()
  const exec = (query, ...params) => {
    const rows = db.prepare(query).all(...params)
    return { toArray: () => rows }
  }
  const room = new Room({ getWebSockets: () => [...clients] }, { exec })
  const key = room.create('order')
  const connect = (hello) => {
    const client = {
      readyState: 1,
      inbox: [],
      send: (raw) => client.inbox.push(raw === 'pong' ? raw : JSON.parse(raw)),
      close: (code) => {
        client.closed ??= code
        clients.delete(client)
      },
      serializeAttachment: (p) => (client.player = p),
      deserializeAttachment: () => client.player ?? null,
      say: (data) =>
        room.webSocketMessage(client, typeof data === 'string' ? data : JSON.stringify(data)),
      last: (type) => client.inbox.findLast((m) => m.type === type),
    }
    clients.add(client)
    client.say(hello)
    client.ready = client.last('ready')
    return client
  }
  const join = (name, more = { light: true }) =>
    connect({ name, token: String(++n).padStart(36, '0'), ...more })
  return { join, teach: (more = { light: true }) => connect({ teacher: key, ...more }), room }
}
const wallOf = (v) => ({ ...starter(), wall: v })

test('A light screen saves and hears only what changed, an older one still gets whole houses', () => {
  const { join, teach } = village()
  const child = join('민수'),
    id = child.ready.id
  child.say({ type: 'save', seq: 1, house: wallOf(1) })
  const light = teach(),
    old = teach({})
  assert.equal(light.ready.plots[0].house, undefined)
  assert.equal(light.ready.plots[0].v, seal(wallOf(1)))
  assert.deepEqual(old.ready.plots[0].house, wallOf(1))
  light.say({ type: 'houses', ids: [id, 29, 'x'] })
  assert.deepEqual(light.last('houses').list, [
    { id, v: seal(wallOf(1)), house: wallOf(1) },
    { id: 29 },
    { id: 'x' },
  ])
  const [a, b] = [wallOf(1), wallOf(2)]
  child.say({ type: 'save', seq: 2, from: seal(a), v: seal(b), patch: diff(a, b) })
  assert.deepEqual(child.last('saved'), { type: 'saved', seq: 2 })
  const news = light.last('update')
  assert.equal(news.house, undefined)
  assert.equal(news.from, seal(a))
  assert.deepEqual(patch(a, news.patch), b)
  assert.deepEqual(old.last('update').house, b)
  // A child with an older page is heard by both as well.
  old.inbox.length = light.inbox.length = 0
  const other = join('지우', {})
  other.say({ type: 'save', seq: 1, house: wallOf(4) })
  assert.equal(light.last('update').v, seal(wallOf(4)))
  assert.deepEqual(old.last('update').house, wallOf(4))
})
test('A change made for another house is not kept: the whole house is asked for', () => {
  const { join, room } = village()
  const child = join('민수')
  child.say({ type: 'save', seq: 1, house: wallOf(1) })
  const [a, b, c] = [1, 2, 3].map(wallOf)
  for (const data of [
    { from: seal(b), v: seal(c), patch: diff(b, c) },
    { from: seal(a), v: seal(c), patch: diff(a, b) },
    { from: seal(a), v: seal(b), patch: [1, { parts: [2, 9, 9, []] }] },
    { from: seal(a), v: seal(b), patch: 'x' },
  ]) {
    child.say({ type: 'save', seq: 2, ...data })
    assert.equal(child.inbox.at(-1).type, 'whole')
    assert.equal(child.closed, undefined)
  }
  const bad = { ...a, wall: 99 }
  child.say({ type: 'save', seq: 3, from: seal(a), v: seal(bad), patch: diff(a, bad) })
  assert.equal(child.inbox.at(-1).type, 'rejected')
  assert.equal(room.residents({ teacher: true })[0].house.wall, 1)
})
test('A light screen cannot ask for a house that is still a secret', () => {
  const { join, teach } = village()
  const teacher = teach(),
    a = join('민수'),
    b = join('지우')
  a.say({ type: 'save', seq: 1, house: wallOf(3) })
  const ask = () => {
    b.say({ type: 'houses', ids: [a.ready.id] })
    return b.last('houses').list[0]
  }
  assert.deepEqual(ask(), { id: a.ready.id })
  assert.ok(!JSON.stringify(b.inbox).includes(seal(wallOf(3))))
  teacher.say({ type: 'lesson', stage: 3 })
  // Not handed in: still a box.
  assert.deepEqual(ask(), { id: a.ready.id })
  a.say({ type: 'wrap', on: false })
  assert.equal(b.last('update').v, seal(wallOf(3)))
  assert.equal(b.last('update').opened, true)
  assert.deepEqual(ask().house, wallOf(3))
  const stranger = join('하은', { light: true })
  assert.equal(stranger.ready.plots.find((p) => p.id === a.ready.id).v, seal(wallOf(3)))
  // The village anew: marks only, and the own house is not sent back.
  teacher.say({ type: 'lesson', stage: 2 })
  teacher.say({ type: 'lesson', stage: 3 })
  assert.ok(!JSON.stringify(b.last('village')).includes('parts'))
})
test('Whoever comes back with the same house does not get it again', () => {
  const { join } = village()
  const child = join('민수')
  child.say({ type: 'save', seq: 1, house: wallOf(3) })
  const token = child.ready.token
  assert.equal(
    join('민수', { light: true, token, own: seal(wallOf(3)) }).ready.plots[0].house,
    undefined,
  )
  assert.deepEqual(
    join('민수', { light: true, token, own: seal(wallOf(2)) }).ready.plots[0].house,
    wallOf(3),
  )
})
test('News of one letter is sent instead of all of them, and only to who may read it', () => {
  const { join, teach } = village()
  const teacher = teach(),
    a = join('민수'),
    b = join('지우'),
    c = join('하은')
  for (const child of [a, b, c]) child.say({ type: 'wrap', on: false })
  teacher.say({ type: 'lesson', stage: 3 })
  teacher.say({ type: 'lesson', quota: 2 })
  a.say({ type: 'letter', house: b.ready.id, kind: 0, text: '멋지다' })
  for (const who of [teacher, a, b]) assert.equal(who.last('mail').letter.text, '멋지다')
  assert.deepEqual(c.last('mail'), { type: 'mail', house: b.ready.id, n: 1 })
  teacher.say({ type: 'unpost', id: teacher.last('mail').letter.id })
  assert.equal(b.last('mail').gone, 1)
  assert.equal(c.last('mail').n, 0)
})
test('A line can be tried at any time', () => {
  const { join } = village()
  const child = join('민수')
  child.say('ping')
  assert.equal(child.inbox.at(-1), 'pong')
  assert.equal(child.closed, undefined)
})
