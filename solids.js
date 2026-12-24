import { Model, pi } from './shapes.js'
import { object } from './objects.js'
import { extraModel } from './extras.js'
import { lookup } from './catalog.js'
import { footprint, place } from './walk.js'

const shapes = new Map()
function shapeOf(id) {
  if (!shapes.has(id)) {
    const item = lookup[id],
      m = new Model()
    // Hinged parts swing out of the way, so they are collected separately and left out.
    m.leaves = []
    const hanging = item.group === 5 && item.i >= 8
    if (!hanging) item.type === 'extra' ? extraModel(m, item) : object(m, item)
    shapes.set(id, footprint(m.parts, item.room === 5 ? undefined : 1.5))
  }
  return shapes.get(id)
}
const cache = new WeakMap()
// Everything standing on one floor of a house and, on the ground floor, in its yard.
export function furnitureSolids(house, level = 0) {
  if (!cache.has(house)) cache.set(house, [])
  return (cache.get(house)[level] ??= house.parts
    .filter((p) => (p.level ?? 0) === level)
    .flatMap((p) => shapeOf(p.id).map((b) => place(b, p.x, p.z, (p.r * pi) / 2))))
}
