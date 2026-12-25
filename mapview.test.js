import test from 'node:test'
import assert from 'node:assert/strict'
import { around, ground, tilt, twoFingers } from './mapview.js'

const screen = { w: 1200, h: 700 }
const view = { pos: { x: 3, z: 40 }, yaw: 0.4, pitch: 0.8, zoom: 1 }
const same = (a, b) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-9)
test('The ground under the hand stays there when the map comes closer, turns or tilts', () => {
  for (const change of [{ zoom: 2 }, { yaw: 2.4 }, { pitch: 1.2 }, { zoom: 0.6, yaw: -1, pitch: 0.6 }]) {
    const next = around(view, change, screen, 300, 500)
    same(ground(next, screen, 300, 500), ground(view, screen, 300, 500))
  }
})
test('A dragged spot follows the hand, and the map ends at the edge of the village', () => {
  const held = ground(view, screen, 600, 350)
  same(ground(around(view, {}, screen, 700, 300, held), screen, 700, 300), held)
  const far = around(view, {}, screen, 90000, 350, held)
  assert.ok(Math.abs(far.pos.x) <= 42)
  assert.equal(around(view, { pitch: 9 }, screen, 0, 0).pitch, tilt[1])
})
test('Two fingers turn, spread and tilt', () => {
  const a = { x: 100, y: 100 },
    b = { x: 200, y: 100 }
  const t = twoFingers([a, b], [a, { x: 100, y: 300 }])
  assert.ok(Math.abs(t.turn - Math.PI / 2) < 1e-9 && t.scale === 2)
  const up = twoFingers(
    [a, b],
    [
      { x: 100, y: 80 },
      { x: 200, y: 80 },
    ],
  )
  assert.ok(up.together && up.up === 20 && up.turn === 0 && up.scale === 1)
})
