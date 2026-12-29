import assert from 'node:assert/strict'
import test from 'node:test'
import { createPace, steps } from './pace.js'

// Runs for a while on a machine that needs `cost(step)` seconds for a frame.
function run(cost, seconds = 60) {
  let step
  const pace = createPace((s) => (step = steps.indexOf(s)))
  pace.start(true)
  const seen = [step]
  for (let t = 0; t < seconds; ) {
    const took = cost(step)
    pace.frame(took)
    t += took
    if (seen.at(-1) !== step) seen.push(step)
  }
  return seen
}
test('a quick machine keeps everything', () => {
  assert.deepEqual(run(() => 0.0167), [0])
})
test('a slow machine steps down until it runs smoothly', () => {
  assert.deepEqual(run((s) => [0.04, 0.03, 0.0167][s] ?? 0.0167), [0, 1, 2])
})
test('a screen with thirty frames a second gets its full picture back', () => {
  assert.deepEqual(run(() => 0.0333), [0, 1, 2, 0])
})
test('only a machine that crawls ends with a still picture', () => {
  assert.equal(run(() => 0.12).at(-1), steps.length - 1)
  const better = (s) => 0.048 * 0.88 ** s
  assert.equal(run(better).at(-1), steps.length - 2)
})
test('a few late frames change nothing', () => {
  let n = 0
  assert.deepEqual(run(() => (n++ % 10 ? 0.0167 : 0.2)), [0])
})
test('chosen by hand it stays as chosen', () => {
  let step
  const pace = createPace((s) => (step = s))
  pace.start(false)
  for (let i = 0; i < 500; i++) pace.frame(0.1)
  assert.equal(step, steps[0])
  pace.still()
  for (let i = 0; i < 500; i++) pace.frame(0.01)
  assert.equal(step, steps.at(-1))
})

test('it begins near where the machine ended up before, and says where it ends up now', () => {
  let step
  const found = []
  const pace = createPace(
    (s) => (step = steps.indexOf(s)),
    (n) => found.push(n),
  )
  const go = (cost, last) => {
    pace.start(true, last)
    const first = step
    for (let t = 0; t < 20; t += cost(step)) pace.frame(cost(step))
    return [first, step, found.at(-1)]
  }
  assert.deepEqual(go(() => 0.0167, undefined), [0, 0, 0])
  assert.deepEqual(go((s) => (s < 3 ? 0.03 : 0.0167), 3), [2, 3, 3])
  assert.deepEqual(go(() => 0.0167, 3), [2, 2, 2])
  assert.equal(go(() => 0.0167, 5)[0], 3)
})
test('a very slow machine takes two steps at once', () => {
  assert.deepEqual(run((s) => (s < 3 ? 0.045 - s * 0.006 : 0.0167)), [0, 2, 3])
})
