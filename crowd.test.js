import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createCrowd, gather } from './crowd.js'

const box = new T.BoxGeometry(),
  paint = new T.MeshBasicMaterial()
function thing(spots, color = 'red') {
  const m = new T.InstancedMesh(box, paint, spots.length)
  spots.forEach((at, i) => {
    m.setMatrixAt(i, new T.Matrix4().makeTranslation(...at))
    m.setColorAt(i, new T.Color(color))
  })
  return m
}
const house = (x, turn, ...things) => {
  const g = new T.Group()
  g.position.x = x
  g.rotation.y = turn
  g.add(...things)
  return g
}
const places = (lot) =>
  Array.from({ length: lot.count }, (_, i) => {
    const m = new T.Matrix4()
    lot.getMatrixAt(i, m)
    return new T.Vector3()
      .setFromMatrixPosition(m)
      .toArray()
      .map((n) => Math.round(n * 1000) / 1000 + 0)
  })

test('things of one kind become one, each where it stood and in its colour', () => {
  const groups = [
    house(10, 0, thing([[1, 0, 0], [2, 0, 3]])),
    house(-10, Math.PI / 2, thing([[1, 0, 0]], 'blue')),
  ]
  const [{ lot }, ...more] = gather(groups)
  assert.equal(more.length, 0)
  assert.deepEqual(places(lot), [[11, 0, 0], [12, 0, 3], [-10, 0, -1]])
  const c = new T.Color()
  lot.getColorAt(2, c)
  assert.equal(c.getHexString(), '0000ff')
})
test('shadows are kept apart, and hidden houses and things on their own are left out', () => {
  const dark = thing([[0, 0, 0]])
  dark.castShadow = true
  const own = thing([[0, 0, 0]])
  own.userData.own = true
  const gone = house(5, 0, thing([[0, 0, 0]]))
  gone.visible = false
  assert.equal(gather([house(0, 0, thing([[0, 0, 0]]), dark, own), gone]).length, 0)
})
test('the houses come back when the view comes closer, and changes show from afar', () => {
  const scene = new T.Scene(),
    a = house(0, 0, thing([[0, 0, 0]])),
    b = house(5, 0, thing([[0, 0, 0]]))
  scene.add(a, b)
  const crowd = createCrowd(scene, () => [a, b])
  const lots = () => scene.children.filter((m) => m.isInstancedMesh)
  crowd.show(true)
  assert.equal(lots()[0].count, 2)
  assert.equal(a.children[0].visible, false)
  a.add(thing([[1, 0, 0]]))
  crowd.stale()
  crowd.show(true)
  assert.equal(lots().length, 1)
  assert.equal(lots()[0].count, 3)
  crowd.show(false)
  assert.equal(lots().length, 0)
  assert.ok([...a.children, ...b.children].every((m) => m.visible))
})
