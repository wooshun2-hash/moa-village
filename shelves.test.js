import test from 'node:test'
import assert from 'node:assert/strict'
import { shelfAt, shelfOf, sections } from './shelves.js'
import { items } from './catalog.js'
import { additions } from './collection.js'
test('Every shelf has a name of its own, and opens by it', () => {
  const names = Object.values(sections).flatMap((list) => list.map(([name]) => name))
  assert.equal(new Set(names).size, names.length)
  for (const [tab, list] of Object.entries(sections))
    list.forEach(([name], i) => assert.deepEqual(shelfAt(name), [Number(tab), i]))
})
test('Every item lies on exactly one shelf', () => {
  for (const item of [...items, ...additions].filter((i) => i.type !== 'pick' && i.type !== 'wall')) {
    const on = Object.values(sections)
      .flat()
      .filter(([, has]) => has(item))
    assert.equal(on.length, 1, item.id + ' ' + item.name)
    assert.equal(shelfOf(item), on[0][0])
  }
})
