import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crossings, roads, riverX, bankWidth, roadWidth, bridgeHeight } from './streets.js'

test('Each street across the stream has a bridge', () => {
  const spans = roads.filter(({ a, b }) => (a.x - riverX(a.z)) * (b.x - riverX(b.z)) < 0)
  assert.equal(spans.length, 6)
  assert.equal(crossings.length, spans.length)
  for (const { a, b } of spans) {
    assert.equal(
      crossings.filter(
        ({ x, z }) =>
          x > a.x && x < b.x && Math.abs(z - a.z - ((x - a.x) * (b.z - a.z)) / (b.x - a.x)) < 1e-5,
      ).length,
      1,
    )
  }
})

for (const [index, { x, z, angle, halfLength }] of crossings.entries()) {
  test(`Bridge ${index + 1} follows its road and both ends clear the bank`, () => {
    const cos = Math.cos(angle),
      sin = Math.sin(angle)
    const road = roads.find(
      ({ a, b }) => x >= a.x && x <= b.x && Math.abs((x - a.x) * sin + (z - a.z) * cos) < 1e-5,
    )
    assert(road)
    assert.equal(road.width, roadWidth)
    assert(Math.abs(riverX(z) - x) < 0.00001)
    for (const dir of [-1, 1])
      for (let i = -50; i <= 50; i++) {
        const side = (roadWidth * i) / 100
        const ex = x + dir * halfLength * cos + side * sin,
          ez = z - dir * halfLength * sin + side * cos
        assert(ex > road.a.x && ex < road.b.x)
        assert(Math.abs((ex - road.a.x) * sin + (ez - road.a.z) * cos) <= road.width / 2 + 0.001)
        // Check nearby bends as well as the river directly beside each landing.
        for (let j = -2; j <= 2; j += 0.05)
          assert(Math.hypot(ex - riverX(ez + j), j) > bankWidth / 2 + 0.1)
      }
    for (let k = -28; k <= 28; k++) assert(bridgeHeight(x + k * 0.1 * cos, z - k * 0.1 * sin) > 0.04)
  })
}
