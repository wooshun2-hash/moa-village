import test from 'node:test'
import assert from 'node:assert/strict'
import { diff, patch, seal, createSaver, createHouses } from './wire.js'
import { modern } from './demo.js'

const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
// Anything a house may hold, changed at random.
function thing(r, depth = 0) {
  const kind = Math.floor(r() * (depth > 3 ? 4 : 6))
  if (kind === 0) return Math.round(r() * 1000) / 100
  if (kind === 1) return null
  if (kind === 2) return r() < 0.5
  if (kind === 3) return '글' + Math.floor(r() * 9)
  if (kind === 4) return Array.from({ length: Math.floor(r() * 6) }, () => thing(r, depth + 1))
  return Object.fromEntries(
    Array.from({ length: Math.floor(r() * 5) }, () => ['k' + Math.floor(r() * 7), thing(r, depth + 1)]),
  )
}
function shake(v, r) {
  if (r() < 0.12) return thing(r)
  if (Array.isArray(v)) {
    const list = v.map((x) => (r() < 0.3 ? shake(x, r) : x))
    if (r() < 0.4) list.splice(Math.floor(r() * (list.length + 1)), Math.floor(r() * 3), thing(r))
    return list
  }
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.entries(v)
        .filter(() => r() > 0.1)
        .map(([k, x]) => [k, r() < 0.4 ? shake(x, r) : x]),
    )
  return v
}
test('Any change can be sent as a difference, and leaves the old one as it was', () => {
  const r = random(7)
  for (let i = 0; i < 4000; i++) {
    const a = thing(r),
      b = shake(a, r),
      before = JSON.stringify(a)
    const change = JSON.parse(JSON.stringify(diff(a, b)))
    const made = patch(a, change)
    assert.deepEqual(made, b)
    assert.equal(seal(made), seal(b))
    assert.equal(JSON.stringify(a), before)
  }
})
test('Moving one thing takes a few letters', () => {
  const house = modern()
  const moved = structuredClone(house)
  moved.parts[12].x += 0.25
  assert.ok(JSON.stringify(diff(house, moved)).length < 60)
})
test('The seal does not mind the order of keys, but minds everything else', () => {
  assert.equal(seal({ a: 1, b: [1, 2] }), seal({ b: [1, 2], a: 1 }))
  assert.notEqual(seal({ a: 1, b: [1, 2] }), seal({ a: 1, b: [2, 1] }))
  assert.notEqual(seal({ a: '1' }), seal({ a: 1 }))
  assert.notEqual(seal([[1], 2]), seal([1, [2]]))
})
test('A change made for something else is refused', () => {
  for (const [a, change] of [
    [
      [1, 2],
      [2, 3, 0, []],
    ],
    [
      [1, 2],
      [2, 1, 5, []],
    ],
    [
      [1, 2],
      [2, 0, 1, 'no'],
    ],
    [
      [1, 2],
      [3, 2, [0, 1]],
    ],
    [
      [1, 2],
      [3, -1, [0, 1]],
    ],
    [{}, [3, 0, [0, 1]]],
    [[1], [1, {}]],
    [{}, [9]],
    [{}, [1, JSON.parse('{"__proto__":[0,{"a":1}]}')]],
  ])
    assert.throws(() => patch(a, change))
})
test('While one save is on its way the next ones wait and go out as one', () => {
  const out = []
  const saver = createSaver((m) => out.push(JSON.parse(JSON.stringify(m))))
  const house = (n) => ({ wall: n, parts: [] })
  saver.start(house(0))
  assert.equal(saver.save(house(1)), true)
  saver.save(house(2))
  saver.save(house(3))
  assert.equal(out.length, 1)
  assert.equal(saver.answer('saved', out[0].seq, house(3)), null)
  assert.equal(out.length, 2)
  assert.deepEqual(patch(house(1), out[1].patch), house(3))
  assert.equal(saver.answer('saved', out[1].seq, house(3)), 'saved')
  // Back to what is already there: nothing to send.
  assert.equal(saver.save(house(3)), false)
  // Something that cannot wait goes out at once, on top of what is on its way.
  saver.save(house(4))
  saver.save(house(5))
  saver.flush()
  assert.equal(out.length, 4)
  assert.equal(saver.answer('saved', out[2].seq, house(5)), null)
  assert.equal(saver.answer('saved', out[3].seq, house(5)), 'saved')
  // The village lost count and gets the whole house.
  saver.save(house(6))
  assert.equal(saver.answer('whole', out[4].seq, house(6)), null)
  assert.deepEqual(out[5].house, house(6))
  assert.equal(saver.answer('rejected', out[5].seq, house(6)), 'rejected')
  saver.save(house(7))
  assert.deepEqual(out[6].house, house(7))
})
test('Houses are asked for a few at a time, and only those that are not there yet', () => {
  const out = [],
    came = []
  const houses = createHouses({
    send: (m) => out.push(m.ids),
    order: (ids) => ids.sort((a, b) => a - b),
    arrived: (id) => came.push(id),
  })
  const h = (n) => ({ wall: n })
  houses.keep(1, h(1))
  assert.deepEqual(houses.want(1, seal(h(1))), h(1))
  for (const id of [9, 8, 7, 6, 5, 4, 3, 2]) assert.equal(houses.want(id, seal(h(id))), null)
  houses.ask()
  houses.ask()
  assert.deepEqual(out, [[2, 3, 4, 5, 6, 7]])
  houses.receive([2, 3, 4, 5, 6, 7].map((id) => ({ id, v: seal(h(id)), house: h(id) })))
  assert.deepEqual(out[1], [8, 9])
  // A change on top of a house that is there, and one for a house that is not.
  const step = (a, b) => ({ from: seal(a), v: seal(b), patch: diff(a, b) })
  assert.deepEqual(houses.change(2, step(h(2), h(9))), h(9))
  assert.deepEqual(houses.change(2, step(h(2), h(8))), h(9))
  assert.ok(houses.waiting(2))
  // The one on plot 9 was cleared meanwhile.
  houses.receive([{ id: 8, v: seal(h(8)), house: h(8) }, { id: 9 }])
  assert.deepEqual(out[2], [2])
  assert.deepEqual(came, [2, 3, 4, 5, 6, 7, 8, 9])
})
