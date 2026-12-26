import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Room, build, explain, gather, visit } from './room.js'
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
  teacher.say({ type: 'lesson', stage: visit })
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

test('A lesson goes from slides over building to visits, and only the teacher moves it on', () => {
  const { teach, join, room } = village()
  const teacher = teach(),
    kid = join('민수')
  assert.equal(kid.last('ready').lesson.stage, gather)
  teacher.say({ type: 'lesson', stage: explain })
  teacher.say({ type: 'lesson', page: 2 })
  assert.equal(kid.last('lesson').lesson.page, 2)
  kid.say({ type: 'lesson', stage: visit })
  for (const stage of [-1, 4, '2', true]) teacher.say({ type: 'lesson', stage })
  assert.equal(room.lesson().stage, explain)
  teacher.say({ type: 'lesson', stage: build })
  assert.equal(join('지우').last('ready').lesson.stage, build)
  // A village from before there were stages stays as open as it was.
  room.set('lesson', JSON.stringify({ n: 4, goal: '', ends: null, left: null, quota: 1 }))
  assert.equal(join('하준').last('ready').lesson.stage, visit)
})
test('Houses stay hidden from classmates until visits begin, even those handed in', () => {
  const { teach, join } = village()
  const teacher = teach(),
    [a, b, c] = ['민수', '지우', '서연'].map(join)
  teacher.say({ type: 'lesson', stage: build, quota: 3 })
  a.say({ type: 'wrap', on: false })
  a.say({ type: 'save', seq: 1, house: a.last('ready').plots.find((p) => p.id === a.id).house })
  const { house } = a.last('ready').plots.find((p) => p.id === a.id)
  assert(a.last('update').opened && !a.last('update').gift)
  assert(!teacher.last('update').gift && teacher.last('update').house)
  for (const m of b.inbox) if (m.type === 'update' && m.id === a.id) assert(m.gift && !m.house)
  assert.deepEqual(join('하준').last('ready').plots[a.id < b.id ? 0 : 1].gift, true)
  b.say({ type: 'letter', house: a.id, kind: 0, text: '안녕' })
  assert.equal(b.last('unsent').why, 'gift')
  b.say({ type: 'praise', id: a.id, kind: 1 })
  assert(!b.last('praise'))
  const seen = (who, id) => who.last('village').plots.find((p) => p.id === id)
  teacher.say({ type: 'lesson', stage: visit })
  assert.deepEqual([seen(b, a.id).gift, seen(b, a.id).house], [false, house])
  // What was not handed in stays a gift box. Its owner has the house as ever.
  assert(seen(a, c.id).gift && !seen(a, c.id).house)
  assert(seen(c, c.id).house)
  teacher.say({ type: 'lesson', stage: build })
  assert(seen(b, a.id).gift && !seen(b, a.id).house)
  assert(!teacher.last('village'))
})
test('While they build, the teacher sees every change and can leave a word or a sticker', () => {
  const { teach, join } = village()
  const teacher = teach(),
    [a, b] = ['민수', '지우'].map(join)
  teacher.say({ type: 'lesson', stage: build })
  const { house } = a.last('ready').plots.find((p) => p.id === a.id)
  const heard = b.inbox.length
  a.say({ type: 'save', seq: 1, house })
  assert.equal(teacher.last('update').id, a.id)
  assert.equal(b.inbox.length, heard)
  teacher.say({ type: 'letter', house: a.id, kind: 1, text: '창문이 멋져요' })
  assert.deepEqual(
    a.last('letters').letters.map((l) => [l.writer, l.text]),
    [[-1, '창문이 멋져요']],
  )
  assert(!JSON.stringify(b.inbox).includes('창문이'))
  teacher.say({ type: 'praise', id: a.id, kind: 2 })
  assert.equal(a.last('praise').by, -1)
})
test('The teacher can stop the screens of the class or have them follow', () => {
  const { teach, join, room } = village()
  const teacher = teach(),
    kid = join('민수')
  const views = () => kid.inbox.filter((m) => m.type === 'view').length
  teacher.say({ type: 'lesson', stage: build })
  teacher.say({ type: 'lesson', hold: 'follow' })
  assert.equal(kid.last('lesson').lesson.hold, null)
  teacher.say({ type: 'lesson', hold: 'lock' })
  assert.equal(kid.last('lesson').lesson.hold, 'lock')
  teacher.say({ type: 'lesson', stage: visit })
  assert.equal(kid.last('lesson').lesson.hold, null)
  teacher.say({ type: 'view', view: { x: 1 } })
  assert.equal(views(), 0)
  kid.say({ type: 'lesson', hold: 'lock' })
  assert.equal(kid.last('lesson').lesson.hold, null)
  teacher.say({ type: 'lesson', hold: 'follow' })
  teacher.say({ type: 'view', view: { x: 1 } })
  teacher.say({ type: 'view', view: { x: 'y'.repeat(700) } })
  kid.say({ type: 'view', view: { x: 2 } })
  assert.equal(views(), 1)
  assert(!teacher.last('view'))
  teacher.say({ type: 'lesson', hold: 'nonsense' })
  assert.equal(kid.last('lesson').lesson.hold, 'follow')
  teacher.say({ type: 'lesson', stage: build })
  assert.equal(kid.last('lesson').lesson.hold, null)
  // A teacher who is gone cannot leave the class with dead screens.
  teacher.say({ type: 'lesson', hold: 'lock' })
  room.webSocketClose(teacher)
  assert.equal(kid.last('lesson').lesson.hold, null)
})
test('The teacher puts words and pictures on the slides', () => {
  const { teach, join, room } = village()
  const teacher = teach(),
    kid = join('민수')
  assert.equal(kid.last('ready').deck, null)
  const id = 'abcdef123456',
    data = 'data:image/jpeg;base64,AAAA'
  teacher.say({ type: 'picture', id, data })
  teacher.say({ type: 'picture', id: 'badpicture1', data: 'data:image/svg+xml;base64,AAAA' })
  teacher.say({ type: 'deck', deck: [{ title: '  오늘은  ', body: '하나\n둘', pic: id, extra: 1 }] })
  assert.deepEqual(kid.last('deck').deck, [{ title: '오늘은', body: '하나\n둘', pic: id }])
  kid.say({ type: 'picture', id })
  assert.equal(kid.last('picture').data, data)
  kid.say({ type: 'deck', deck: null })
  kid.say({ type: 'picture', id, data: data + 'BBBB' })
  for (const deck of [[], 'x', Array(21).fill({ title: '', body: '' })])
    teacher.say({ type: 'deck', deck })
  assert.equal(room.deck().length, 1)
  assert.equal(room.rows('SELECT * FROM pictures').length, 1)
  assert.equal(room.rows('SELECT * FROM pictures')[0].data, data)
  // Pictures no slide uses any more are thrown away.
  teacher.say({ type: 'deck', deck: null })
  assert.equal(room.rows('SELECT * FROM pictures').length, 0)
  assert.equal(teach().last('ready').deck, null)
})
