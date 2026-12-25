import { props } from './plan.js'
import { Model, pi } from './shapes.js'
import { object } from './objects.js'
import { extraModel } from './extras.js'
import { lookup } from './catalog.js'
import { footprint, place } from './walk.js'
import { createFit } from './fit.js'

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
  return (cache.get(house)[level] ??= [
    ...house.parts
      .filter((p) => (p.level ?? 0) === level && !fit.rest(house, p).wall)
      .flatMap((p) => shapeOf(p.id).map((b) => place(b, p.x, p.z, (p.r * pi) / 2))),
    // The posts under an upper floor stand in the way as well.
    ...(house.plans && !level ? props(house.plans) : []).map(({ x, z }) => ({
      x0: x - 0.12,
      x1: x + 0.12,
      z0: z - 0.12,
      z1: z + 0.12,
    })),
  ])
}
const round = [
  'ball',
  'soft',
  'bulb',
  'tube',
  'cylinder',
  'cone',
  'pot',
  'disk',
  'ring',
  'crown',
  'fir',
  'water',
]
// Every solid piece of an item with its height, for telling whether two items run into each other.
function pieces(id, hung) {
  const item = lookup[id],
    m = new Model()
  ;(item.type === 'extra' ? extraModel : object)(m, item, undefined, hung)
  const boxes = []
  for (const [type, list] of Object.entries(m.parts)) {
    if (type === 'shade' || type === 'halo') continue
    const k = round.includes(type) ? 0.45 : 0.5
    for (const [{ elements: e }] of list) {
      const half = (i) => k * (Math.abs(e[i]) + Math.abs(e[i + 4]) + Math.abs(e[i + 8]))
      const [w, h, d] = [half(0), half(1), half(2)]
      boxes.push({
        x0: e[12] - w,
        x1: e[12] + w,
        y0: e[13] - h,
        y1: e[13] + h,
        z0: e[14] - d,
        z1: e[14] + d,
      })
    }
  }
  return boxes
}
export const fit = createFit(pieces)
