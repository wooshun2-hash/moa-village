import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Room } from './room.js'
import { starter } from './catalog.js'

let n = 0
const token = () => String(++n).padStart(36, '0')
function village(mode = 'order') {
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
  const teacherKey = mode && room.create(mode)
  const connect = (hello, key) => {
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
    client.say(hello)
    client.ready = client.last('ready')
    return client
  }
  const join = (name, key = token(), recover, extra) =>
    connect({ name, token: key, recover, ...extra }, key)
  const teach = (key = teacherKey) => connect({ teacher: key })
  return { join, teach, room, db }
}

test('A child gets their own house back on another device, and both devices keep working', () => {
  const { join } = village()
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
test('Only the teacher can list, clear and lock, and secrets stay away from classmates', () => {
  const { join, teach, room, db } = village()
  const teacher = teach(),
    a = join('민수'),
    b = join('지우')
  assert(teacher.ready.teacher && !a.ready.host)
  a.say({ type: 'members' })
  a.say({ type: 'evict', id: b.ready.id, name: '지우' })
  a.say({ type: 'settings', locked: true })
  assert(!a.last('members') && !b.closed && !room.settings().locked)
  for (const s of [a.ready.recovery, a.key])
    assert(!JSON.stringify([b.inbox, teacher.inbox]).includes(s))
  for (const c of [a, b]) assert(!JSON.stringify(c.inbox).includes(room.get('key')))
  teacher.say({ type: 'members' })
  assert.deepEqual(
    teacher.last('members').list.find((m) => m.name === '민수'),
    { id: a.ready.id, name: '민수', code: a.ready.recovery, online: true, gift: true, pin: null },
  )
  teacher.say({ type: 'evict', id: a.ready.id, name: '지우' })
  assert(!a.closed)
  teacher.say({ type: 'evict', id: a.ready.id, name: '민수' })
  assert.equal(a.closed, 4005)
  assert.equal(b.last('cleared').id, a.ready.id)
  assert.equal(db.prepare('SELECT count(*) n FROM recovery WHERE id=?').get(a.ready.id).n, 0)
  assert.notEqual(join('서연').ready.recovery, a.ready.recovery)
  teacher.say({ type: 'settings', locked: true })
  assert.equal(join('낯선 사람').closed, 4009)
  assert.equal(join('지우', b.key).ready.id, b.ready.id)
  assert.equal(teach('AAAAAAAAAA').closed, 4006)
  // A teacher has no plot, so nothing they send can move or save.
  teacher.say({ type: 'save', house: starter(), seq: 1 })
  assert(!teacher.last('saved'))
})
test('A code nobody opened leads nowhere, and an open room is never handed out twice', () => {
  const { join, room } = village(null)
  assert.equal(join('민수').closed, 4008)
  assert.match(room.create('random'), /^[A-HJ-NP-Z2-9]{10}$/)
  assert.equal(room.create('order'), null)
  assert.equal(room.settings().mode, 'random')
})
test('First come, first served: children choose an empty plot once', () => {
  const { join, teach } = village('pick')
  const teacher = teach()
  const a = join('민수'),
    b = join('지우')
  assert(!a.ready && a.last('choose').lost === false)
  a.say({ name: '민수', token: a.key, plot: 17 })
  assert.equal(a.last('ready').id, 17)
  // The other child sees it fill up, and asking for it anyway lets them choose again.
  assert.deepEqual([b.last('update').id, b.last('update').name], [17, '민수'])
  assert(!b.last('update').house && teacher.last('update').house)
  b.say({ name: '지우', token: b.key, plot: 17 })
  assert(!b.last('ready') && b.last('choose').lost)
  b.say({ name: '지우', token: b.key, plot: 99 })
  assert(!b.last('ready'))
  b.say({ name: '지우', token: b.key, plot: 4 })
  assert.equal(b.last('ready').id, 4)
  assert.equal(join('민수', a.key).ready.id, 17)
  assert.equal(join('민수', a.key, undefined, { plot: 9 }).ready.id, 17)
  teacher.say({ type: 'settings', mode: 'order' })
  assert.equal(join('서연').ready.id, 2)
})
test('The draw fills all thirty plots without repeats', () => {
  const { join } = village('random')
  const ids = Array.from({ length: 30 }, (_, i) => join('친구' + i).ready.id)
  const all = Array.from({ length: 30 }, (_, i) => i)
  assert.deepEqual(
    [...ids].sort((a, b) => a - b),
    all,
  )
  assert.notDeepEqual(ids, [2, 1, 3, 0, 4, ...all.slice(5)])
})
test('Rooms from before teachers opened them keep working', () => {
  const { join, db, room } = village(null)
  const key = token()
  db.prepare('INSERT INTO plots VALUES(2,?,?,?)').run(key, '선생님', JSON.stringify(starter()))
  const host = join('선생님', key),
    kid = join('민수')
  assert(kid.ready.plots.find((p) => p.id === 2).house)
  assert(host.ready.host && !kid.ready.host && kid.ready.id === 1)
  host.say({ type: 'evict', id: 2, name: '선생님' })
  assert(!host.closed)
  host.say({ type: 'evict', id: 1, name: '민수' })
  assert.equal(kid.closed, 4005)
  assert.equal(room.create('pick'), null)
  assert.equal(join('누구', token(), undefined, { teacher: '' }).closed, 4006)
})
test('A full village still lets its own children back in', () => {
  const { join } = village()
  const all = Array.from({ length: 30 }, (_, i) => join('친구' + i))
  assert.equal(join('새 친구').closed, 4001)
  assert.equal(join('친구7').closed, 4002)
  assert.equal(join('친구7', token(), all[7].ready.recovery).ready.id, all[7].ready.id)
})
test('A house is a gift box to classmates until its owner opens it', () => {
  const { join, teach } = village()
  const teacher = teach(),
    a = join('민수'),
    b = join('지우')
  teacher.say({ type: 'lesson', stage: 3 })
  const seen = (c) => c.ready.plots.find((p) => p.id === a.ready.id)
  assert(seen(a).house && seen(a).gift)
  assert.deepEqual(seen(b), { id: a.ready.id, name: '민수', gift: true })
  const house = { ...starter(3), roof: 6 }
  const count = b.inbox.length
  a.say({ type: 'save', house, seq: 1 })
  // Saving costs classmates nothing, while the teacher keeps up.
  assert(a.last('saved') && b.inbox.length === count)
  assert.equal(teacher.last('update').house.roof, 6)
  assert(!seen(join('서연')).house)
  a.say({ type: 'wrap', on: false })
  assert.deepEqual([b.last('update').house.roof, b.last('update').opened], [6, true])
  assert(!teacher.last('update').gift && a.last('update').opened)
  a.say({ type: 'save', house: { ...house, roof: 2 }, seq: 2 })
  assert.equal(b.last('update').house.roof, 2)
  assert(!b.last('update').opened)
  a.say({ type: 'wrap', on: true })
  assert(b.last('update').gift && !b.last('update').house)
  // Only the owner decides: a classmate's message opens their own box.
  b.say({ type: 'wrap', on: false })
  assert.equal(b.last('update').id, b.ready.id)
  assert(!seen(join('하준')).house)
})
test('Visitors leave one sticker on each finished house, never on a gift box or their own', () => {
  const { join, teach } = village()
  const owner = join('민수')
  const guest = join('지우')
  const teacher = teach()
  const id = owner.ready.id
  teacher.say({ type: 'lesson', stage: 3 })
  const stuck = (client) => client.inbox.filter((m) => m.type === 'praise')
  guest.say({ type: 'praise', id, kind: 1 })
  assert.equal(stuck(owner).length, 0)
  owner.say({ type: 'wrap', on: false })
  guest.say({ type: 'praise', id, kind: 1 })
  assert.deepEqual(stuck(owner), [{ type: 'praise', id, by: guest.ready.id, kind: 1 }])
  owner.say({ type: 'praise', id, kind: 1 })
  for (const kind of [6, -1, 1.5, '1', undefined]) guest.say({ type: 'praise', id, kind })
  guest.say({ type: 'praise', id: 29, kind: 1 })
  assert.equal(stuck(owner).length, 1)
  guest.say({ type: 'praise', id, kind: 4 })
  teacher.say({ type: 'praise', id, kind: 0 })
  assert.deepEqual(teach().ready.praises, [
    [id, -1, 0],
    [id, guest.ready.id, 4],
  ])
  guest.say({ type: 'praise', id, kind: null })
  assert.deepEqual(join('서연').ready.praises, [[id, -1, 0]])
  guest.say({ type: 'praise', id, kind: 2 })
  teacher.say({ type: 'evict', id: guest.ready.id, name: '지우' })
  assert.deepEqual(teach().ready.praises, [[id, -1, 0]])
  assert.equal(guest.closed, 4005)
})
test('Children walk unseen: classmates never hear where anyone is, only the teacher who left', () => {
  const { join, teach, room } = village()
  const teacher = teach(),
    a = join('민수'),
    b = join('지우')
  assert(!('others' in b.ready) && !('others' in teacher.ready))
  const heard = () => [a, b, teacher].map((c) => c.inbox.length)
  const before = heard()
  // Pages opened before this change still send their position.
  a.say({ type: 'move', x: 3, z: 4, level: 0 })
  assert.deepEqual(heard(), before)
  assert(!a.closed)
  a.close()
  room.webSocketClose(a)
  assert.equal(teacher.last('left').id, a.ready.id)
  assert.equal(b.inbox.length, before[1])
  teacher.say({ type: 'members' })
  assert.deepEqual(
    teacher.last('members').list.map((m) => m.online),
    [b.ready.id, a.ready.id].sort((x, y) => x - y).map((id) => id === b.ready.id),
  )
})
test('Nicknames have six letters, and longer ones from before still find their house', () => {
  const { join, db } = village()
  assert.equal(join('가나다라마바사아').ready.name, '가나다라마바')
  const old = join('민수')
  db.exec("UPDATE plots SET name='우리반최고건축가민수' WHERE id=" + old.ready.id)
  // The device that knows the house sends the whole name, any other can type six letters of it.
  assert.equal(join('우리반최고건축가민수', old.key).ready.id, old.ready.id)
  assert.equal(join('우리반최고건').closed, 4002)
  const tablet = join('우리반최고건', token(), old.ready.recovery)
  assert.equal(tablet.ready.id, old.ready.id)
  assert.equal(tablet.ready.name, '우리반최고건축가민수')
  // Who lives there may still take a shorter one.
  assert.equal(join('우리반최고건', old.key).ready.name, '우리반최고건')
})
test('A name and four digits open the house on any device', () => {
  const { join, room } = village()
  const first = join('민수', token(), undefined, { newPin: '0427' })
  assert.equal(first.ready.pinned, true)
  assert(!JSON.stringify(first.inbox).includes('0427'))
  // Someone who is new cannot take the name, nor the house by choosing other digits.
  assert.equal(join('민수', token(), undefined, { newPin: '1111' }).closed, 4002)
  const tablet = join('민수', token(), undefined, { pin: '0427' })
  assert.equal(tablet.ready.id, first.ready.id)
  assert.equal(first.closed, 4003)
  // A shared device holds the key, but pressing the name still asks for the digits.
  assert.equal(join('민수', first.key, undefined, { pin: '9999' }).closed, 4006)
  assert.equal(join('민수', first.key).ready.id, first.ready.id)
  const inside = join('민수', first.key)
  inside.say({ type: 'pin', pin: '12' })
  inside.say({ type: 'pin', pin: '5555' })
  assert.equal(join('민수', token(), undefined, { pin: '0427' }).closed, 4006)
  assert.equal(join('민수', token(), undefined, { pin: '5555' }).ready.id, first.ready.id)
  assert.equal(room.pins().size, 1)
})
test('Wrong digits slow down one house and not the class', () => {
  const { join } = village()
  join('민수', token(), undefined, { newPin: '0427' })
  join('지우', token(), undefined, { newPin: '1234' })
  for (let i = 0; i < 5; i++)
    assert.equal(join('민수', token(), undefined, { pin: '000' + i }).closed, 4006)
  assert.equal(join('민수', token(), undefined, { pin: '0427' }).closed, 4007)
  assert(join('지우', token(), undefined, { pin: '1234' }).ready)
})
test('The names are called over before anyone is let in, and tell nothing else', () => {
  const { join, teach, room } = village()
  const knock = () => {
    const client = join('', '')
    delete client.closed
    client.say({ type: 'who' })
    return client.last('who')
  }
  join('민수', token(), undefined, { newPin: '0427' })
  const old = join('지우')
  assert.equal(old.ready.pinned, false)
  const by = (name) => knock().list.find((m) => m.name === name)
  assert.deepEqual([by('민수'), by('지우')], [{ name: '민수', by: 'pin' }, { name: '지우', by: 'code' }])
  // The teacher lets a child who forgot choose again, also in houses from before there were digits.
  const teacher = teach()
  for (const { id } of [old.ready]) teacher.say({ type: 'unpin', id })
  teacher.say({ type: 'unpin', id: 29 })
  assert.equal(room.pins().size, 2)
  assert.equal(teacher.last('members').list.find((m) => m.name === '지우').pin, 'new')
  assert.equal(by('지우').by, 'new')
  assert.equal(join('지우').closed, 4002)
  const back = join('지우', token(), undefined, { newPin: '7777' })
  assert.equal(back.ready.id, old.ready.id)
  assert.equal(by('지우').by, 'pin')
  // A classmate cannot do that to another.
  back.say({ type: 'unpin', id: 2 })
  assert.equal(by('민수').by, 'pin')
  teacher.say({ type: 'evict', id: back.ready.id, name: '지우' })
  assert.equal(room.pins().size, 1)
})
