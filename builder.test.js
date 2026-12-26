import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addRoom,
  blank,
  coords,
  drawWall,
  hasEntrance,
  isOuter,
  layout,
  line,
  lot,
  nextEdge,
  opening,
  openingSlots,
  pushWall,
  removeFloor,
  settle,
  strays,
  validPlans,
  withOpenings,
} from './plan.js'

// The same numbers every time, so a house that breaks can be built again.
function dice(seed) {
  return (n) => {
    seed = (seed * 16807) % 2147483647
    return seed % n
  }
}
const across = (p, id) => {
  const { v, dx: x, dz: z } = coords(id)
  return p.edges.some((e) => {
    const c = coords(e)
    return c.v !== v && ((c.x === x && c.z === z) || (c.dx === x && c.dz === z))
  })
}
test('however rooms are drawn, pushed and rubbed out, the house stays whole', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const roll = dice(seed * 7919)
    const corner = () => ({
      x: lot.x0 + roll(lot.x1 - lot.x0 + 1),
      z: lot.z0 + roll(lot.z1 - lot.z0 + 1),
    })
    let p = withOpenings(addRoom(blank(), { x: 4, z: 4 }, { x: 14, z: 11 }))
    for (let turn = 0; turn < 14; turn++) {
      const kind = roll(5)
      const why = 'house ' + seed + ', turn ' + turn + ', kind ' + kind
      if (kind === 0) {
        const slots = openingSlots(p, 'windows').filter((id) => !p.doors.includes(id) && isOuter(p, id))
        if (slots.length) p = opening(p, slots[roll(slots.length)], 'windows')
        continue
      }
      let next
      if (kind === 1) next = addRoom(p, corner(), corner())
      if (kind === 2) next = removeFloor(p, corner(), corner())
      if (kind === 3) {
        const loose = strays(p)
        const id = p.edges[roll(p.edges.length)]
        next = pushWall(p, id, roll(21) - 10, (q) => validPlans([q, blank()]) && strays(q) <= loose).plan
      }
      if (kind === 4) {
        const [a, b] = [corner(), corner()]
        next = drawWall(p, line(a, { x: b.x, z: a.z }))
      }
      if (!next || !layout(next).cells.size) continue
      const { plan } = settle(p, next)
      if (!validPlans([plan, blank()])) continue
      // Only a hut without a metre of straight wall may stay shut.
      const room = openingSlots(plan, 'doors').some(
        (id) => isOuter(plan, id) && isOuter(plan, nextEdge(id)),
      )
      assert(hasEntrance(plan) || !hasEntrance(p) || !room, 'no way in: ' + why)
      for (const id of [...plan.windows, ...plan.doors]) {
        assert(plan.edges.includes(nextEdge(id)), 'half an opening: ' + why)
        assert(!across(plan, id), 'a wall runs into an opening: ' + why)
      }
      assert(
        plan.windows.every((id) => isOuter(plan, id)),
        'a window between two rooms: ' + why,
      )
      p = plan
    }
  }
})
