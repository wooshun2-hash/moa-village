// Where the rooms of the village are and how much lamplight falls in them, kept in one small picture
// that every wall and chair looks itself up in. One lamp more or less costs nothing that way.
import { air, roomMap } from './look.js'
import { lookup, plots } from './catalog.js'
import { hasOwnLamp } from './house.js'
import { edge, onFloor, roomsOf } from './plan.js'

// Standing lamps, the shelf of lamps and the paper lamp: how far their light goes, in metres.
export function reachOf(item) {
  if (item.type === 'decor' && item.kind === 0) return 1.7
  if (item.type !== 'extra') return 0
  if (item.group === 5) return item.i >= 8 ? 2.3 : 1.2
  return item.id === 'extra287' ? 1.5 : 0
}
const cell = (x, z) => edge(Math.floor(x * 2 + 10), Math.floor(z * 2 + 8))
function floors(house) {
  if (!house) return []
  const lamps = house.parts.flatMap((p) => {
    const reach = reachOf(lookup[p.id])
    return reach ? [{ x: p.x, z: p.z, level: house.plans ? (p.level ?? 0) : 0, reach }] : []
  })
  if (!house.plans) {
    if (hasOwnLamp(house)) lamps.push({ x: 0, z: 0, level: 0, reach: 2.3 })
    const w = (house.width ?? 6) / 2,
      d = (house.depth ?? 4.5) / 2
    return [{ covers: (x, z) => Math.abs(x) < w && Math.abs(z) < d, lamps }]
  }
  return house.plans.map((p, level) => {
    // Light stays in the room of its lamp.
    const rooms = roomsOf(p)
    return {
      covers: (x, z) => onFloor(p, x, z),
      lamps: lamps
        .filter((l) => l.level === level)
        .map((l) => ({ ...l, room: rooms.find((r) => r.has(cell(l.x, l.z))) })),
    }
  })
}
export function chartRooms(i, house) {
  const { value: map } = air.rooms
  const { data, width } = map.image
  const plot = plots[i],
    levels = floors(house)
  const from = (at, start) => Math.floor((at - start) * roomMap.per)
  const [u0, u1] = [from(plot.x - 8, roomMap.x), from(plot.x + 8, roomMap.x)],
    [w0, w1] = [from(plot.z - 7, roomMap.z), from(plot.z + 5, roomMap.z)]
  let changed = false
  for (let w = w0; w <= w1; w++)
    for (let u = u0; u <= u1; u++) {
      const x = roomMap.x + (u + 0.5) / roomMap.per - plot.x,
        z = roomMap.z + (w + 0.5) / roomMap.per - plot.z
      for (const level of [0, 1, 2, 3]) {
        const floor = levels[level]
        const on = !!floor?.covers(x, z)
        let light = 0
        if (on)
          for (const { x: a, z: b, reach, room } of floor.lamps)
            if (!room || room.has(cell(x, z)))
              light += Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (reach * reach * 0.8))
        const page = level > 1 ? roomMap.d * roomMap.per : 0
        const at = ((w + page) * width + u) * 4 + (level % 2)
        const [was, lit] = [on ? 255 : 0, Math.round(255 * Math.min(1, light))]
        if (data[at] === was && data[at + 2] === lit) continue
        changed = true
        data[at] = was
        data[at + 2] = lit
      }
    }
  if (changed) map.needsUpdate = true
}
