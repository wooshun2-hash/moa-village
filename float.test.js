import test from 'node:test'
import assert from 'node:assert/strict'

// Nothing is drawn here, but the patterns want something to draw on when they load.
const pen = new Proxy({}, { get: () => () => ({ addColorStop() {}, data: [] }), set: () => true })
globalThis.document ??= { createElement: () => ({ getContext: () => pen, style: {} }) }
const { items } = await import('./catalog.js')
const { extraModel } = await import('./extras.js')
const { hanger } = await import('./fit.js')
const { object } = await import('./objects.js')
const { Model } = await import('./shapes.js')

// The boxes round the pieces of a model.
function boxes(m) {
  const out = []
  for (const [type, list] of Object.entries(m.parts)) {
    if (type === 'shade' || type === 'halo') continue
    const straight = [
      'box',
      'round',
      'glass',
      'pane',
      'lamp',
      'ring',
      'clearGlass',
      'grand',
      'guitar',
      'gable',
      'sole',
    ].includes(type)
    for (const [{ elements: e }] of list)
      out.push({
        at: [e[12], e[13], e[14]],
        half: [0, 1, 2].map((i) => {
          const reach = [e[i], e[i + 4], e[i + 8]].map(Math.abs)
          return 0.5 * (straight ? reach[0] + reach[1] + reach[2] : Math.hypot(...reach))
        }),
      })
  }
  return out
}
// Groups of touching pieces, none of which is held by anything.
function floating(list, held) {
  const left = new Set(list),
    out = []
  for (const first of left) {
    const group = new Set([first])
    left.delete(first)
    for (const a of group)
      for (const b of left)
        if (a.at.every((v, k) => Math.abs(v - b.at[k]) < a.half[k] + b.half[k] + 0.025)) {
          group.add(b)
          left.delete(b)
        }
    if (![...group].some(held)) out.push(group.size)
  }
  return out
}
test('No piece of a thing hangs in the air', () => {
  for (const item of items) {
    if (!['furniture', 'garden', 'decor', 'extra'].includes(item.type) || hanger(item)) continue
    const m = new Model()
    ;(item.type === 'extra' ? extraModel : object)(m, item)
    const list = boxes(m)
    const top = Math.max(...list.map((b) => b.at[1] + b.half[1]))
    // Lamps hang from the ceiling, all else stands on the floor.
    const hangs = item.group === 5 && item.i >= 8
    const held = (b) => (hangs ? b.at[1] + b.half[1] > top - 0.03 : b.at[1] - b.half[1] < 0.06)
    assert.deepEqual(floating(list, held), [], item.id + ' ' + item.name)
  }
})
