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
