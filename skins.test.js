import test from 'node:test'
import assert from 'node:assert/strict'
import {
  convert,
  coverWall,
  hangAt,
  keepSkins,
  layout,
  mates,
  nextEdge,
  opening,
  validPlans,
  wallPiece,
} from './plan.js'
import { starter } from './catalog.js'

const [p, up] = convert({ ...starter(), width: 8 })
const front = layout(p).segments.filter((w) => w.normal > 0 && !w.v)
const z = front[0].z
test('A press covers one metre of wall, and a window or a door as a whole', () => {
  const long = front.find((w) => w.type === 'wall' && w.len >= 1)
  const ids = wallPiece(p, long.x - long.len / 2 + 0.3, z + 0.07)
  assert.equal(ids.length, 2)
  assert.equal(ids[1], nextEdge(ids[0]))
  const door = front.find((w) => w.type === 'door')
  assert.deepEqual(wallPiece(p, door.x + 0.3, z), [door.id, nextEdge(door.id)])
  assert.equal(wallPiece(p, 0, 0), null)
})
test('Coverings are checked, and can be taken off again', () => {
  const ids = wallPiece(p, -3.8, z)
  const q = coverWall(p, ids, { i: 0, c: '#ffffff' })
  assert.ok(validPlans([q, up]))
  assert.equal(coverWall(q, ids, null).skins, undefined)
  for (const bad of [{ i: 16 }, { i: -1 }, { i: 1, c: 'red' }, null])
    assert.ok(!validPlans([{ ...p, skins: { [ids[0]]: bad } }, up]))
  assert.ok(!validPlans([{ ...p, skins: [] }, up]))
})
test('A covering goes along with a wall that is moved, and is forgotten with one that is gone', () => {
  const small = convert({ ...starter(), width: 8, depth: 4 })[0],
    large = convert({ ...starter(), width: 8, depth: 5 })[0]
  const at = layout(small).segments.find((w) => w.normal > 0 && !w.v).z
  const ids = wallPiece(small, -3.8, at)
  const q = coverWall(small, ids, { i: 6 })
  const moved = keepSkins(q, { ...large, skins: q.skins })
  const there = wallPiece(large, -3.8, layout(large).segments.find((w) => w.normal > 0 && !w.v).z)
  assert.deepEqual(Object.keys(moved.skins).map(Number), there)
  assert.equal(keepSkins(q, { ...q, edges: [], doors: [], windows: [] }).skins, undefined)
})

test('A wide window is one thing, and hangs where the hand is', () => {
  const long = front.find((w) => w.type === 'wall' && w.len >= 1)
  const spot = hangAt(p, 'windows', long.x, z, 1)
  assert.equal(spot.ids.length, 1)
  assert.equal(hangAt(p, 'windows', 0, 0), null)
  const bare = { ...p, windows: [] }
  const { ids } = hangAt(bare, 'windows', -3, z, 2)
  const q = ids.reduce((r, id) => opening(r, id, 'windows', { i: 12 }), bare)
  assert.ok(validPlans([q, up]))
  assert.deepEqual(mates(q, ids[1]), ids)
  const [one] = layout(q).segments.filter((w) => w.id === ids[0])
  assert.deepEqual(hangAt(q, 'windows', one.x, z).hit, { kind: 'windows', id: ids[0] })
})
