import test from 'node:test'
import assert from 'node:assert/strict'
import { items } from './catalog.js'
import { sections } from './shelves.js'

test('everything in the catalog is on exactly one shelf', () => {
  const shelves = Object.values(sections).flat()
  for (const item of items) {
    const on = shelves.filter(([, has]) => has(item)).map(([name]) => name)
    assert.equal(on.length, 1, item.id + ' ' + item.name + ': ' + on)
  }
})
