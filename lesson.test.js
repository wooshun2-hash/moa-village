import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Room } from './room.js'
import { clockText, remaining } from './lesson.js'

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
    const c = {
      readyState: 1,
      inbox: [],
      send: (raw) => c.inbox.push(JSON.parse(raw)),
      close: () => clients.delete(c),
      serializeAttachment: (p) => (c.player = p),
      deserializeAttachment: () => c.player ?? null,
      say: (data) => room.webSocketMessage(c, JSON.stringify(data)),
      last: (type) => c.inbox.findLast((m) => m.type === type),
    }
    clients.add(c)
    c.say(hello)
    c.id = c.last('ready').id
    return c
  }
  return {
    room,
    teach: () => connect({ teacher: key }),
    join: (name) => connect({ name, token: String(++n).padStart(36, '0') }),
  }
}

test('A new student starts on an empty plot', () => {
  const kid = village().join('민수')
  const { house } = kid.last('ready').plots.find((p) => p.id === kid.id)
  assert.deepEqual([house.parts.length, house.plans[0].edges.length], [0, 0])
})
test('The teacher sets the lesson and its clock, and everyone sees the same time', () => {
  const { teach, join } = village()
  const teacher = teach(),
    kid = join('민수')
  teacher.say({ type: 'lesson', n: 3, goal: '  지붕   꾸미기 ', quota: 2 })
  teacher.say({ type: 'lesson', clock: 20 })
  const { lesson } = kid.last('lesson')
  assert.deepEqual([lesson.n, lesson.goal, lesson.quota], [3, '지붕 꾸미기', 2])
  const left = remaining(lesson, 0, lesson.now)
  assert(Math.abs(left - 20 * 60000) < 1000)
  teacher.say({ type: 'lesson', clock: 'pause' })
  assert.equal(kid.last('lesson').lesson.ends, null)
  teacher.say({ type: 'lesson', clock: 'more' })
  assert(kid.last('lesson').lesson.left > 24 * 60000)
  teacher.say({ type: 'lesson', clock: 'go' })
  assert(kid.last('lesson').lesson.ends > Date.now())
  assert.equal(join('지우').last('ready').lesson.n, 3)
  teacher.say({ type: 'lesson', clock: 'stop' })
  assert.equal(remaining(kid.last('lesson').lesson), null)
  const before = kid.inbox.length
  kid.say({ type: 'lesson', n: 9, quota: 10, clock: 5 })
  for (const bad of [{ n: 0 }, { quota: 11 }, { quota: '3' }, { clock: 999 }])
    teacher.say({ type: 'lesson', ...bad })
  const now = kid.last('lesson').lesson
  assert.deepEqual([now.n, now.quota, now.ends], [3, 2, null])
  assert(kid.inbox.length > before)
})
test('Letters reach only the writer, the owner and the teacher, up to the number set', () => {
  const { teach, join } = village()
  const teacher = teach(),
    [a, b, c] = ['민수', '지우', '서연'].map(join)
  const write = (from, house, text = '멋진 집이야', kind = 0) =>
    from.say({ type: 'letter', house, kind, text })
  b.say({ type: 'wrap', on: false })
  write(a, b.id)
  assert.equal(a.last('unsent').why, 'quota')
  teacher.say({ type: 'lesson', quota: 2 })
  write(a, c.id)
  assert.equal(a.last('unsent').why, 'gift')
  write(a, a.id)
  write(a, b.id, '   ')
  assert.equal(a.last('unsent').why, 'empty')
  write(a, b.id, '비밀 후기')
  assert.equal(b.last('letters').letters[0].text, '비밀 후기')
  assert.equal(a.last('letters').letters.length, 1)
  assert.equal(teacher.last('letters').letters.length, 1)
  assert(!JSON.stringify(c.inbox).includes('비밀 후기'))
  assert.deepEqual(c.last('letters').posted, [[b.id, 1]])
  write(a, b.id, '두 번째', 1)
  write(a, b.id, '세 번째')
  assert.equal(a.last('unsent').why, 'quota')
  assert.equal(b.last('letters').letters.length, 2)
  b.say({ type: 'unpost', id: 1 })
  assert.equal(teach().last('ready').letters.length, 2)
  teacher.say({ type: 'unpost', id: 1 })
  assert.deepEqual(
    b.last('letters').letters.map((l) => l.text),
    ['두 번째'],
  )
  teacher.say({ type: 'evict', id: a.id, name: '민수' })
  assert.equal(b.last('letters').letters.length, 0)
})
test('The clock reads in minutes and seconds', () => {
  assert.equal(clockText(20 * 60000), '20:00')
  assert.equal(clockText(61000), '1:01')
  assert.equal(clockText(0), '0:00')
})

test('Children stay with their own house until the teacher opens the village', () => {
  const { teach, join, room } = village()
  const teacher = teach(),
    kid = join('민수')
  assert.equal(kid.last('ready').lesson.walk, false)
  teacher.say({ type: 'lesson', n: 2 })
  assert.equal(kid.last('lesson').lesson.walk, false)
  kid.say({ type: 'lesson', walk: true })
  assert.equal(room.lesson().walk, false)
  teacher.say({ type: 'lesson', walk: true })
  assert.equal(kid.last('lesson').lesson.walk, true)
  teacher.say({ type: 'lesson', walk: 'no' })
  assert.equal(join('지우').last('ready').lesson.walk, true)
  // A village from before this choice stays as open as it was.
  room.set('lesson', JSON.stringify({ n: 4, goal: '', ends: null, left: null, quota: 1 }))
  assert.equal(join('하준').last('ready').lesson.walk, true)
})
