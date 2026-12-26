import test from 'node:test'
import assert from 'node:assert/strict'
import { starter } from './catalog.js'
import {
  blank,
  validPlans,
  samplePlans,
  convert,
  edge,
  coords,
  layout,
  opening,
  drawWall,
  line,
  rectangles,
  blocked,
  onFloor,
  landing,
  addStair,
  stairPoint,
  stairOpening,
  stairFits,
  stairRoute,
  roomWalls,
  openingSlots,
  wallRun,
  pushWall,
  nearestStair,
  farWalls,
  keepSides,
  nextEdge,
  roofWings,
  lookOf,
  mates,
  frontDoor,
  wideSlots,
  addRoom,
  settle,
  withOpenings,
  hasEntrance,
  isOuter,
  cellar,
  climb,
  elevationAt,
  heightOf,
  keepStair,
  over,
  storey,
  trimFloors,
  withCellar,
  withUpper,
  lot,
} from './plan.js'
test('Templates convert to editable walls. Removing an outer edge opens the room.', () => {
  for (const width of [4, 6, 7.5, 9]) {
    const plans = convert({ ...starter(), width })
    assert(validPlans(plans))
    const p = plans[0]
    assert(layout(p).cells.size > 0)
    assert.equal(layout(drawWall(p, [p.edges[0]], true)).cells.size, 0)
  }
})
test('L plan, windows, openings and two independent floor plates', () => {
  const [p, q] = samplePlans()
  assert(validPlans([p, q]))
  assert.equal(layout(p).cells.size, 188)
  assert.equal(layout(q).cells.size, 99)
  assert.equal(
    rectangles(layout(p).cells).reduce((a, b) => a + b.w * b.d, 0),
    47,
  )
  assert(onFloor(p, 0, 2) && !onFloor(q, 0, 2) && !onFloor(p, 3, 2))
  assert(blocked(p, -1, 0))
  assert(!blocked(p, -1, 1))
  const closed = opening(p, p.doors[1], null)
  assert(blocked(closed, -1, 1))
  assert(!blocked(opening(closed, p.doors[1], 'doors'), -1, 1))
  assert(blocked(p, -2.5, 3))
  assert(onFloor(p, landing(p).x, landing(p).z))
  assert(!validPlans([p, { ...q, doors: [q.windows[0]] }]))
  assert(!validPlans([{ ...p, edges: [edge(lot.x1, 1)] }, q]))
})
test('Stairs automatically create an upstairs landing, cut the floor, and work in both directions', () => {
  const plans = samplePlans()
  const s = plans[0].stair
  assert(stairFits(plans, s))
  const pair = addStair([plans[0], blank()], s)
  assert(validPlans(pair))
  assert(stairFits(pair, s))
  assert.equal(stairOpening(layout(plans[1]).cells, s).size, 89)
  assert(!addStair(plans, { ...s, x: 0 }))
  assert(!addStair(plans, { ...s, x: 8 }))
  for (const dir of [-1, 1]) {
    let level = dir === 1 ? 0 : 1
    for (let j = 0; j < 60; j++) {
      const t = dir === 1 ? j / 10 - 0.5 : 5.5 - j / 10
      const a = stairPoint(s, t),
        b = stairPoint(s, t + dir / 10)
      level = stairRoute(s, level, a.x, a.z, b.x, b.z)
      assert.notEqual(level, null)
    }
    assert.equal(level, dir === 1 ? 1 : 0)
  }
})
test('U-shaped courtyard stays open to the outside', () => {
  let p = blank()
  const path = [
    [1, 1],
    [17, 1],
    [17, 12],
    [13, 12],
    [13, 5],
    [5, 5],
    [5, 12],
    [1, 12],
    [1, 1],
  ]
  for (let j = 1; j < path.length; j++) {
    const [x, z] = path[j - 1],
      [u, v] = path[j]
    p = drawWall(p, line({ x, z }, { x: u, z: v }))
  }
  assert.equal(layout(p).cells.size, 16 * 11 - 8 * 7)
})

const room = (x, z, u, w) => drawWall(blank(), roomWalls({ x, z }, { x: u, z: w }))
const area = (p) => layout(p).cells.size
test('Dragging a wall resizes the room, carries its openings and keeps it closed', () => {
  let p = opening(room(4, 4, 12, 10), edge(6, 10), 'doors')
  const out = pushWall(p, edge(5, 10), 3)
  assert.equal(out.moved, 3)
  assert.equal(area(out.plan), 8 * 9)
  assert.deepEqual(out.plan.doors, [edge(6, 13)])
  const back = pushWall(out.plan, out.id, -3).plan
  assert.deepEqual([...back.edges].sort(), [...p.edges].sort())
  // It stops before swallowing the room and at the edge of the plot.
  assert.equal(area(pushWall(p, edge(5, 10), -20).plan), 8)
  assert.equal(pushWall(p, edge(5, 10), 20).moved, 6)
  assert.equal(area(pushWall(p, edge(4, 5, true), -2).plan), 10 * 6)
  assert.equal(pushWall(p, edge(5, 10), 5, (q) => area(q) < 60).moved, 1)
})
test('Partitions stretch with the wall they meet', () => {
  const p = drawWall(room(4, 4, 12, 10), line({ x: 8, z: 4 }, { x: 8, z: 10 }))
  assert.equal(wallRun(p, edge(5, 10)).length, 8)
  assert.equal(wallRun(p, edge(5, 10), true).length, 4)
  for (const n of [2, -2]) {
    const q = pushWall(p, edge(5, 10), n).plan
    assert.equal(area(q), 8 * (6 + n))
    assert.equal(wallRun(q, edge(8, 5, true)).length, 6 + n)
  }
  // Moving the partition itself leaves the outside alone.
  const q = pushWall(p, edge(8, 5, true), 2).plan
  assert.equal(area(q), area(p))
  assert.equal(q.edges.length, p.edges.length)
})
test('Doors and windows only snap to clear wall', () => {
  let p = drawWall(room(4, 4, 12, 10), line({ x: 8, z: 4 }, { x: 8, z: 10 }))
  p = opening(p, edge(4, 10), 'windows')
  const slots = openingSlots(p, 'doors')
  assert(slots.includes(edge(4, 10)) && !openingSlots(p, 'windows').includes(edge(4, 10)))
  assert(!slots.includes(edge(5, 10)) && slots.includes(edge(6, 10)))
  assert(!slots.includes(edge(7, 10)) && !slots.includes(edge(11, 10)))
  for (const id of slots) {
    const q = opening(p, id, 'doors')
    assert(validPlans([q, blank()]))
    assert(q.edges.includes(nextEdge(id)))
  }
})
test('Stairs find a place near the pointer and turn when they have to', () => {
  const plans = [room(4, 4, 16, 8), blank()]
  const hit = nearestStair(plans, 10, 6, 0)
  assert(hit && hit.stair.dx !== 0)
  assert(addStair(plans, hit.stair))
  assert.equal(nearestStair([room(4, 4, 8, 7), blank()], 6, 5, 0), null)
})
test('Only far outer walls with nothing behind them stand tall', () => {
  const p = room(4, 4, 12, 10)
  for (const [q, back] of [
    [0, [edge(5, 4), edge(4, 5, true)]],
    [1, [edge(5, 10), edge(4, 5, true)]],
    [2, [edge(5, 10), edge(12, 5, true)]],
    [3, [edge(5, 4), edge(12, 5, true)]],
  ]) {
    const far = farWalls(p, q)
    assert.equal(far.size, 14)
    assert(back.every((id) => far.has(id)))
    assert.equal(farWalls(p, q - 4), far)
  }
  const court = drawWall(room(1, 1, 5, 12), roomWalls({ x: 9, z: 1 }, { x: 14, z: 12 }))
  assert(!farWalls(court, 0).has(edge(9, 4, true)) && farWalls(court, 0).has(edge(1, 4, true)))
})
test('Furniture stays inside and garden items stay outside when a wall moves', () => {
  const p = room(4, 4, 12, 10),
    small = pushWall(p, edge(5, 10), -3).plan,
    large = pushWall(p, edge(5, 10), 3).plan
  const tree = (part) => part.id === 'garden0'
  const parts = [
    { id: 'furniture0', x: 0, z: 0.7 },
    { id: 'furniture0', x: 0, z: -1 },
    { id: 'garden0', x: 0, z: 1.5 },
  ]
  const [a, b, c] = keepSides(parts, [p, blank()], [small, blank()], tree)
  assert(onFloor(small, a.x, a.z))
  assert(b === parts[1] && c === parts[2])
  const [d, , f] = keepSides(parts, [p, blank()], [large, blank()], tree)
  assert(d === parts[0] && !onFloor(large, f.x, f.z))
})

const cellsOf = (...boxes) => {
  const cells = new Set()
  for (const [a, b, c, d] of boxes)
    for (let x = a; x < c; x++) for (let z = b; z < d; z++) cells.add(edge(x, z))
  return cells
}
const under = (w, x, z) => {
  const [along, across] = w.turned ? [z - w.z, x - w.x] : [x - w.x, z - w.z]
  return Math.abs(along) < w.len / 2 && Math.abs(across) < w.span / 2
}
test('An L gets two ridges and a U three, each side wing running into the one it grows from', () => {
  const ell = roofWings(cellsOf([2, 2, 18, 8], [11, 8, 18, 14]))
  assert.deepEqual(
    ell.map((w) => w.turned),
    [false, true],
  )
  assert.deepEqual(ell[0].joined, [false, false])
  assert.equal(ell[1].joined.filter(Boolean).length, 1)
  assert.equal(ell[1].parent, 0)
  const u = roofWings(cellsOf([2, 1, 18, 6], [2, 6, 7, 14], [13, 6, 18, 14]))
  assert.equal(u.length, 3)
  assert.equal(u.flatMap((w) => w.joined).filter(Boolean).length, 2)
  // The courtyard stays open to the sky.
  assert(!u.some((w) => under(w, 0, 2)))
})
test('Roof wings cover every outline exactly', () => {
  let seed = 9
  const pick = (n) => (seed = (seed * 16807) % 2147483647) % n
  for (let run = 0; run < 150; run++) {
    const cells = cellsOf(
      ...Array.from({ length: 1 + pick(5) }, () => {
        const a = pick(17),
          b = pick(13)
        return [a, b, Math.min(20, a + 2 + pick(12)), Math.min(16, b + 2 + pick(10))]
      }),
    )
    const wings = roofWings(cells)
    for (let x = 0; x < 20; x++)
      for (let z = 0; z < 16; z++) {
        const covered = wings.some((w) => under(w, x / 2 - 4.75, z / 2 - 3.75))
        assert.equal(covered, cells.has(edge(x, z)), run + ': ' + x + ',' + z)
      }
  }
})
test('A window keeps its own look, also when its wall moves, and loses it when it goes', () => {
  const house = { ...starter(), width: 6 }
  const plans = convert(house)
  const id = plans[0].windows[0]
  const look = { i: 5, c: '#38b7a3', bare: true }
  const p = opening(plans[0], id, 'windows', look)
  const h = { ...house, window: 2, plans: [p, plans[1]] }
  assert(validPlans(h.plans))
  assert.equal(lookOf(h, 0, id).window, 5)
  assert.equal(lookOf(h, 0, id).tint.window, '#38b7a3')
  assert.equal(
    lookOf(
      h,
      0,
      p.windows.find((w) => w !== id),
    ).window,
    2,
  )
  const pushed = pushWall(p, id, coords(id).v ? 1 : -1)
  assert(pushed.moved)
  assert(validPlans([pushed.plan, plans[1]]))
  const [[at, kept]] = Object.entries(pushed.plan.looks)
  assert.deepEqual(kept, look)
  assert(pushed.plan.windows.includes(Number(at)))
  assert.equal(opening(p, id, null).looks, undefined)
})
test('Looks sent to the server are checked', () => {
  const [p, up] = convert(starter())
  const id = p.windows[0]
  const ok = (looks) => validPlans([{ ...p, looks }, up])
  assert(ok({ [id]: { i: 0 } }))
  for (const bad of [[], 3, { x: { i: 0 } }, { [id]: null }, { [id]: { i: 14 } }, { [id]: { i: -1 } }])
    assert(!ok(bad))
  assert(!ok({ [id]: { i: 0, c: 'red' } }))
  assert(!ok({ [id]: { i: 0, bare: 'yes' } }))
  assert(!ok(Object.fromEntries(Array.from({ length: 81 }, (_, n) => [n, { i: 0 }]))))
})
test('A wide door is one door made of the places side by side', () => {
  const plain = convert({ ...starter(), width: 9 })[0]
  const p = { ...plain, doors: [], windows: [] }
  const [row] = wideSlots(p, 'doors', 3)
  assert.equal(row.length, 3)
  const wide = row.reduce((q, id) => opening(q, id, 'doors', { i: 8 }), p)
  assert.equal(wide.doors.length, 3)
  for (const id of row) assert.deepEqual(mates(wide, id), row)
  const narrow = row.reduce((q, id) => opening(q, id, 'doors', { i: 2 }), p)
  assert.deepEqual(mates(narrow, row[1]), [row[1]])
  assert(validPlans([wide, convert(starter())[1]]))
})
test('The garden path leads to the ordinary door, also beside a garage', () => {
  const p = { ...convert({ ...starter(), width: 9 })[0], doors: [], windows: [] }
  const south = Math.max(...p.edges.filter((id) => !coords(id).v).map((id) => coords(id).z))
  const row = wideSlots(p, 'doors', 3).find((all) => coords(all[0]).z === south && !coords(all[0]).v)
  const garage = row.reduce((q, id) => opening(q, id, 'doors', { i: 8 }), p)
  assert(row.includes(frontDoor(garage).id))
  const at = openingSlots(garage, 'doors').filter((id) => !coords(id).v && coords(id).z === south)
  const both = opening(garage, at.at(-1), 'doors', { i: 0 })
  assert.equal(frontDoor(both).id, at.at(-1))
})
test('a room set against windows takes them out, and the house keeps a front door', () => {
  const house = opening(withOpenings(room(4, 4, 14, 10)), edge(14, 6, true), 'windows')
  const outer = (p) => p.windows.every((id) => isOuter(p, id))
  // Beside the house: only the window between the two rooms goes.
  const wing = settle(house, addRoom(house, { x: 14, z: 4 }, { x: 18, z: 10 }))
  assert.equal(wing.plan.windows.length, house.windows.length - 1)
  assert.deepEqual([outer(wing.plan), wing.lost.windows, wing.lost.entrance], [true, true, undefined])
  // A corner that meets the middle of a window.
  const corner = settle(house, addRoom(house, { x: 14, z: 7 }, { x: 18, z: 12 }))
  assert.ok(!corner.plan.windows.includes(edge(14, 6, true)))
  // In front: the old door leads into the new room and a new one leads out.
  const porch = settle(house, addRoom(house, { x: 4, z: 10 }, { x: 14, z: 14 }))
  assert.deepEqual(
    [porch.plan.doors.length, hasEntrance(porch.plan), outer(porch.plan)],
    [2, true, true],
  )
  assert.ok(validPlans([porch.plan, blank()]))
  // Away from any window nothing changes.
  const apart = settle(house, addRoom(house, { x: 0, z: 4 }, { x: 4, z: 10 }))
  assert.deepEqual([apart.plan.windows.length, apart.lost.windows], [house.windows.length, false])
})
test('Walls of houses from before the ground grew keep their numbers and their places', () => {
  for (let z = 0; z <= 16; z++)
    for (let x = 0; x <= 20; x++) {
      assert.equal(edge(x, z), x + z * 21)
      assert.equal(edge(x, z, true), x + z * 21 + 357)
    }
  const seen = new Set()
  for (const v of [false, true])
    for (let z = lot.z0; z <= lot.z1; z++)
      for (let x = lot.x0; x <= lot.x1; x++) {
        const id = edge(x, z, v)
        assert(!seen.has(id))
        seen.add(id)
        assert.deepEqual(coords(id), { x, z, v, dx: x + Number(!v), dz: z + Number(v) })
      }
})
test('A house fills the whole ground, over the line where it once ended', () => {
  const p = withOpenings(addRoom(blank(), { x: lot.x0, z: lot.z0 }, { x: lot.x1, z: lot.z1 }))
  assert(validPlans([p, blank()]))
  assert.equal(layout(p).cells.size, 28 * 20)
  assert.deepEqual(rectangles(layout(p).cells), [{ x: 0, z: -1, w: 14, d: 10 }])
  assert.equal(layout(p).segments.filter((w) => w.v).length, 2)
  assert.equal(wallRun(p, edge(lot.x0, 0, true)).length, 20)
  assert.equal(pushWall(p, edge(lot.x0, 0, true), 3).moved, 3)
  assert(onFloor(p, 6.9, -5.9) && !onFloor(p, 7.1, 0) && !onFloor(p, 0, 4.1))
})
test('Stairs lead from the cellar to the third floor and never stand in one another', () => {
  let plans = withUpper(withCellar([withOpenings(room(2, 1, 18, 14)), blank()]))
  assert.equal(plans.length, 4)
  assert.equal(plans[cellar].windows.length, 0)
  assert(!hasEntrance(plans[cellar]))
  for (const level of [cellar, 0, 1]) {
    const hit = nearestStair(plans, 6, 7, 0, 30, level)
    plans = addStair(plans, hit.stair, level)
    assert(plans, 'stair from ' + level)
  }
  assert(validPlans(plans))
  for (const [level, p] of plans.entries())
    if (p.stair) {
      assert(stairFits(plans, p.stair, level))
      // The same place one floor up is where this one arrives.
      if (level !== 1) assert(!stairFits(plans, p.stair, over(level)))
      // On foot from the bottom to the top and back.
      let at = level
      const walk = (from, to) => {
        const n = 40
        for (let i = 1; i <= n; i++) {
          const a = stairPoint(p.stair, from + ((to - from) * (i - 1)) / n),
            b = stairPoint(p.stair, from + ((to - from) * i) / n)
          at = climb(plans, at, a.x, a.z, b.x, b.z)
          assert(at !== null)
        }
      }
      walk(-0.5, 5.5)
      assert.equal(at, over(level))
      walk(5.5, -0.5)
      assert.equal(at, level)
      const { x, z } = stairPoint(p.stair, 2.5)
      assert(Math.abs(elevationAt(plans, level, x, z) - heightOf(level) - storey / 2) < 1e-9)
    }
  assert(!validPlans([...plans.slice(0, 2), { ...plans[2], stair: plans[0].stair }]))
  // Without floors above or below only the first two are kept.
  assert.equal(trimFloors([...plans.slice(0, 2), blank(), blank()]).length, 2)
  // When the third floor goes, so does its stair.
  const less = keepStair(plans.map((p, i) => (i === 2 ? blank() : p)))
  assert.equal(less.stair, 'gone')
  assert(!less.plans[1].stair && less.plans[0].stair && less.plans[cellar].stair)
})
