import assert from 'node:assert/strict'
import test from 'node:test'
import { describe } from './gauge.js'

const passed = { seconds: 1, ticks: 58, longest: 33.4, before: 100 }
test('it counts frames before the village is there', () => {
  assert.equal(describe(undefined, passed), '58 fps')
})
test('it tells frames, drawings, quality and the graphics card', () => {
  const stats = {
    frames: 130,
    step: 1,
    steps: 6,
    width: 1280,
    height: 720,
    dots: 1,
    calls: 123,
    corners: 391400,
    gpu: 'Mali-G57',
  }
  assert.equal(
    describe(stats, passed),
    '58 fps · max 33 ms · drawn 30\nstep 2/6 · 1280×720 (×1)\ncalls 123 · 391k tri\nMali-G57',
  )
})
