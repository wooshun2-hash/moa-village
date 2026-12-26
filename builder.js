import { lookup } from './catalog.js'
import {
  addRoom,
  addStair,
  allFloors,
  onFloor,
  cellar,
  floorHit,
  over,
  standOf,
  trimFloors,
  under,
  withCellar,
  convert,
  coords,
  along,
  drawWall,
  farWalls,
  isOuter,
  hangAt,
  keepLooks,
  keepSides,
  keepSkins,
  keepStair,
  layout,
  line,
  mates,
  nearestStair,
  nextEdge,
  opening,
  openingSlots,
  pushWall,
  removeFloor,
  roomWalls,
  settle,
  strays,
  shutRooms,
  hasEntrance,
  lot,
  spacedSlots,
  stairPosition,
  validPlans,
  wallRun,
  wideSlots,
  withOpenings,
  withUpper,
  widthOf,
} from './plan.js'
import { windowHole } from './walls.js'

const green = '#18c08a',
  red = '#ff5f45',
  yellow = '#ffc83d'
const pi = Math.PI
export const hints = {
  pick: '벽을 잡고 끌면 방이 커져요',
  room: '바닥을 끌어서 네모를 그려요',
  wall: '집 안에 선을 그으면 방이 나뉘어요',
  doors: '초록 칸을 누르면 문이 달려요',
  windows: '초록 칸을 누르거나 벽을 따라 쭉 끌어요',
  stair: '계단을 놓을 바닥을 눌러요',
  windowsOut: '벽을 누르면 창문이 붙어요. 빈 곳을 끌면 집이 돌아가요',
  doorsOut: '벽을 누르면 문이 붙어요. 방 사이 문은 1층을 눌러요',
  erase: '지울 것을 눌러요. 바닥은 끌어요',
}

const inYard = (p) => lookup[p.id].room === 5
const facingOf = ({ dx, dz }) => (dz < 0 ? 0 : dx > 0 ? 1 : dz > 0 ? 2 : 3)

// Building straight on the 3D house. Everything is measured in half-tile grid units.
// `lookFor` tells the shape and colours for the next window or door, or nothing for the common ones.
export function createBuilder({
  game,
  s,
  own,
  change,
  render,
  toast,
  lookFor,
  stamp,
  missDoor,
  outside,
}) {
  const label = document.createElement('div')
  label.id = 'measure'
  document.body.append(label)
  let tool = 'pick',
    turn = 0,
    drag = null,
    picked = null,
    ghost = null,
    moving = null
  const shells = new WeakMap()
  // A template house is shown as editable walls, but only stored that way after the first change.
  function shell() {
    const h = own()
    if (!shells.has(h))
      shells.set(h, { ...h, plans: allFloors(h.plans ?? convert(h)), walls: h.plans ? h.walls : [] })
    return shells.get(h)
  }
  const plans = () => shell().plans
  // Windows and doors can also be hung while looking at the house from outside. The storey is then
  // the one under the hand.
  let storeyAt = 0
  const lev = () => (outside() ? storeyAt : s.level)
  const plan = () => plans()[lev()]
  const base = () => standOf(lev()) + 0.12
  const X = (x) => x / 2 - 5,
    Z = (z) => z / 2 - 4
  const quadrant = () => s.facing ?? Math.floor(s.yaw / (pi / 2))
  const swap = (p) => plans().map((q, i) => (i === lev() ? p : q))

  function grid(e) {
    const at = game.point(e.clientX, e.clientY, base())
    if (!at) return null
    const o = game.origin(s.mine)
    return { x: (at.x - o.x) * 2 + 10, z: (at.z - o.z) * 2 + 8 }
  }
  const bound = (p) => ({
    x: Math.max(lot.x0, Math.min(lot.x1, Math.round(p.x))),
    z: Math.max(lot.z0, Math.min(lot.z1, Math.round(p.z))),
  })
  // Distance on screen from the pointer to an upright line, so tall and low walls feel the same.
  function reach(e, x, z, height) {
    const a = game.project(s.mine, X(x), base(), Z(z)),
      b = game.project(s.mine, X(x), base() + height, Z(z))
    const u = b.x - a.x,
      v = b.y - a.y
    const t = Math.max(
      0,
      Math.min(1, ((e.clientX - a.x) * u + (e.clientY - a.y) * v) / (u * u + v * v || 1)),
    )
    return Math.hypot(a.x + u * t - e.clientX, a.y + v * t - e.clientY)
  }
  const tallness = (id) => (farWalls(plan(), quadrant()).has(id) ? 2.8 : 0.7)
  function middle(id, span) {
    const { x, z, v } = coords(id)
    return [x + (v ? 0 : span / 2), z + (v ? span / 2 : 0)]
  }
  function closest(e, ids, span, limit) {
    let best = null
    for (const id of ids) {
      const gap = reach(e, ...middle(id, span), tallness(id))
      if (gap < limit) {
        limit = gap
        best = id
      }
    }
    return best
  }
  function find(e) {
    const p = plan()
    const roomy = e.pointerType === 'touch' ? 1.4 : 1
    const hole = closest(e, [...p.doors, ...p.windows], 2, 30 * roomy)
    const id = closest(e, p.edges, 1, 20 * roomy)
    // At a corner the wall under the hand comes before a window of the wall beside it.
    const beside = () => {
      const [m, n] = [coords(id), coords(hole)]
      return m.v !== n.v || (m.v ? m.x !== n.x : m.z !== n.z)
    }
    if (hole !== null && (id === null || !beside()))
      return { kind: p.doors.includes(hole) ? 'doors' : 'windows', id: hole }
    const at = grid(e)
    // The stair that goes up from here, or the one that comes up to it.
    for (const from of at ? [lev(), under(lev())] : []) {
      const stair = from !== null && plans()[from].stair
      if (stair && stairPosition(stair, X(at.x), Z(at.z)).riding) return { kind: 'stair', from }
    }
    return id === null ? null : { kind: 'wall', id }
  }

  // A new wall may not cross the stair. When the floor itself changes, the stair makes way.
  function commit(next, both = swap(next), yields = false) {
    const said = []
    if (yields || tool === 'wall') {
      const tidy = both.map((p, i) =>
        p === plans()[i] ? { plan: p, lost: {} } : settle(plans()[i], p, !i),
      )
      both = tidy.map((t) => t.plan)
      const lost = (k) => tidy.some((t) => t.lost[k])
      if (lost('windows')) said.push('벽이 닿은 창문은 뺐어요.')
      if (lost('entrance')) said.push('현관문은 앞쪽에 새로 달았어요.')
      else if (lost('doors')) said.push('벽이 닿은 문은 뺐어요.')
      if (said.length) said.push('취소를 누르면 되돌아가요')
      if (!said.length && !lev() && shutRooms(both[0]) > shutRooms(plans()[0]))
        said.push('새 방으로 들어가는 문도 달아 주세요')
    }
    if (!validPlans(both)) {
      toast('한 층에 벽 200칸과 문·창문 80개까지 놓을 수 있어요')
      return false
    }
    const kept = keepStair(both)
    if (kept.stair !== 'same') {
      if (!yields) {
        toast('여기는 계단이 지나가는 자리예요')
        return false
      }
      both = kept.plans
      said.unshift(kept.stair === 'moved' ? '계단도 같이 옮겼어요.' : '자리가 없어서 계단은 치웠어요.')
    }
    const before = plans()
    both = both.map(keepLooks)
    change(
      {
        ...own(),
        plans: trimFloors(both),
        walls: [],
        parts: keepSides(own().parts, before, both, inYard),
      },
      true,
      said.join(' '),
    )
    if (hasEntrance(before[0]) && !hasEntrance(both[0])) missDoor()
    return true
  }
  function remove(hit) {
    const p = plan()
    if (hit.kind === 'stair') return commit(null, withoutStair(hit.from))
    const all = hit.kind === 'wall' ? [] : mates(p, hit.id)
    if (hit.kind !== 'wall') {
      return commit(all.reduce((q, id) => opening(q, id, null), p))
    }
    if (isOuter(p, hit.id)) return toast('바깥벽은 못 지워요. 지울 바닥을 끌어 보세요')
    commit(drawWall(p, wallRun(p, hit.id, true), true))
  }

  // Translucent shapes that show what a press would do.
  const wallBox = (ids, height, c) =>
    ids.map((id) => {
      const [x, z] = middle(id, 1),
        { v } = coords(id)
      return {
        x: X(x),
        y: base() + height / 2,
        z: Z(z),
        w: v ? 0.2 : 0.5,
        h: height,
        d: v ? 0.5 : 0.2,
        c,
      }
    })
  function holeBox(kind, id, c) {
    const [x, z] = middle(id, 2),
      { v } = coords(id)
    const tall = tallness(id) > 1
    const [y, h] =
      kind === 'doors' ? [tall ? 1.1 : 0.55, tall ? 2.2 : 1.1] : [tall ? 1.48 : 0.75, tall ? 1.46 : 0.8]
    return { x: X(x), y: base() + y, z: Z(z), w: v ? 0.34 : 0.98, h, d: v ? 0.98 : 0.34, c }
  }
  function stairBox({ x, z, dx, dz }, c, level = lev()) {
    return Array.from({ length: 5 }, (_, j) => {
      const h = 0.3 * (j + 1)
      return {
        x: X(x + dx * (j + 0.5)),
        y: standOf(level) + 0.12 + h / 2,
        z: Z(z + dz * (j + 0.5)),
        w: dx ? 0.49 : 1,
        h,
        d: dz ? 0.49 : 1,
        c,
      }
    })
  }
  function shapeOf(hit, c) {
    if (hit.kind === 'stair') {
      const { stair } = plans()[hit.from]
      return stair ? stairBox(stair, c, hit.from === under(lev()) && lev() === 0 ? lev() : hit.from) : []
    }
    if (hit.kind === 'wall')
      return wallBox(wallRun(plan(), hit.id, tool === 'erase'), tallness(hit.id) > 1 ? 2.86 : 0.74, c)
    return mates(plan(), hit.id).map((id) => holeBox(hit.kind, id, c))
  }
  // A frame round a window or door on a wall seen from outside.
  function frameOf(kind, id, look) {
    const c = ghost?.type === 'hole' && !picked ? green : yellow
    const [x, z] = middle(id, 2),
      { v } = coords(id)
    const hole =
      kind === 'doors'
        ? { y: 1.1, height: 2.2 }
        : windowHole(look?.i ?? own().window, own().wall === 8 && !lev())
    const bar = (along, up, wide, tall) => ({
      x: X(x) + (v ? 0 : along),
      y: base() + hole.y + up,
      z: Z(z) + (v ? along : 0),
      w: v ? 0.3 : wide,
      h: tall,
      d: v ? wide : 0.3,
      c,
    })
    const up = hole.height / 2 + 0.03
    return [
      bar(0, up, 1.12, 0.07),
      bar(0, -up, 1.12, 0.07),
      bar(-0.53, 0, 0.07, 2 * up),
      bar(0.53, 0, 0.07, 2 * up),
    ]
  }
  function paintOutside() {
    const looks = plan().looks
    let boxes = []
    if (ghost?.type === 'hole')
      boxes = ghost.ids.flatMap((id) =>
        frameOf(ghost.kind, id, moving ? moving.look : lookFor(ghost.kind)),
      )
    else if (!moving) {
      const hit = ghost?.hit ?? picked
      if (hit) boxes = mates(plan(), hit.id).flatMap((id) => frameOf(hit.kind, id, looks?.[id]))
    }
    label.className = ''
    game.overlay(s.mine, boxes)
  }
  function paint() {
    if (outside()) return paintOutside()
    if (!s.design) {
      label.className = ''
      return game.overlay(s.mine, [])
    }
    const y = standOf(lev()) + 0.16
    const boxes = [
      ...[lot.z0, lot.z1].map((z) => ({
        x: X((lot.x0 + lot.x1) / 2),
        y,
        z: Z(z),
        w: (lot.x1 - lot.x0) / 2,
        h: 0.03,
        d: 0.06,
        c: '#ffffff',
        solid: true,
      })),
      ...[lot.x0, lot.x1].map((x) => ({
        x: X(x),
        y,
        z: Z((lot.z0 + lot.z1) / 2),
        w: 0.06,
        h: 0.03,
        d: (lot.z1 - lot.z0) / 2,
        c: '#ffffff',
        solid: true,
      })),
    ]
    let text = '',
      spot
    if (ghost?.type === 'room') {
      const { a, b } = ghost,
        ids = roomWalls(a, b),
        c = ids.length ? green : red
      boxes.push(...wallBox(ids, 0.8, c))
      const w = Math.abs(a.x - b.x) / 2,
        d = Math.abs(a.z - b.z) / 2
      if (w && d)
        boxes.push({ x: X((a.x + b.x) / 2), y: y + 0.02, z: Z((a.z + b.z) / 2), w, h: 0.03, d, c })
      text = w + ' × ' + d + '칸'
      const loses = c && plan().windows.length && settle(plan(), addRoom(plan(), a, b), !s.level).lost
      if (loses?.windows) text += ' · 창문이 빠져요'
      spot = [X((a.x + b.x) / 2), y, Z((a.z + b.z) / 2)]
    }
    if (ghost?.type === 'wall') {
      const ids = line(ghost.a, ghost.b)
      boxes.push(...wallBox(ids, 0.8, green))
      text = ids.length / 2 + '칸'
      spot = [X((ghost.a.x + ghost.b.x) / 2), y + 1, Z((ghost.a.z + ghost.b.z) / 2)]
    }
    if (ghost?.type === 'rub') {
      const { a, b } = ghost,
        w = Math.abs(a.x - b.x) / 2,
        d = Math.abs(a.z - b.z) / 2
      boxes.push({
        x: X((a.x + b.x) / 2),
        y: y + 0.06,
        z: Z((a.z + b.z) / 2),
        w,
        h: 0.08,
        d,
        c: red,
      })
    }
    if (ghost?.type === 'corner')
      boxes.push({ x: X(ghost.a.x), y: y + 0.12, z: Z(ghost.a.z), w: 0.24, h: 0.24, d: 0.24, c: green })
    if (tool === 'doors' || tool === 'windows')
      for (const id of places(spacedSlots(plan(), tool)))
        if (!moving && ghost?.id !== id && !ghost?.ids?.includes(id))
          boxes.push(holeBox(tool, id, '#8af0c4'))
    if (ghost?.type === 'hole')
      for (const id of ghost.ids ?? [ghost.id]) boxes.push(holeBox(ghost.kind, id, green))
    if (ghost?.type === 'stair') boxes.push(...stairBox(ghost.stair, green))
    if (ghost?.type === 'hit') boxes.push(...shapeOf(ghost.hit, tool === 'erase' ? red : yellow))
    else if (picked && !moving) boxes.push(...shapeOf(picked, yellow))
    if (moving?.kind === 'wall') {
      const cells = layout(moving.plans[lev()]).cells.size / 4
      const [x, z] = middle(moving.id, 1)
      text = '넓이 ' + cells + '칸²'
      spot = [X(x), y + 1, Z(z)]
    }
    game.overlay(s.mine, boxes)
    label.className = text ? 'show' : ''
    if (text) {
      label.textContent = text
      const at = game.project(s.mine, ...spot)
      label.style.left = at.x + 'px'
      label.style.top = at.y + 'px'
    }
  }
  function refresh() {
    let shown = moving?.plans
    if (shown && moving.kind === 'wall') shown = shown.map((p, i) => keepSkins(plans()[i], p))
    // The window itself is seen on the wall before it is let go.
    if (outside() && ghost?.type === 'hole') {
      const look = moving ? moving.look : lookFor(ghost.kind)
      const put = (p, id) => opening(p, id, ghost.kind, look) ?? p
      shown = (shown ?? plans()).map((p, i) => (i === lev() ? ghost.ids.reduce(put, p) : p))
    }
    s.preview = shown ? { ...shell(), plans: shown } : shell()
    game.refresh(s)
    paint()
    game.draw(s)
  }

  // What the hand is on, outside. False when that is not a wall.
  function aimOutside(e) {
    const was = JSON.stringify(ghost)
    ghost = null
    const pick = game.pickObject(e.clientX, e.clientY, s.mine, true)
    const at = typeof pick === 'string' && pick !== 'roof' && pick !== 'deck' ? game.hitAt : null
    const level = at ? floorHit(plans(), at.y) : 0
    if (at && !drag && !picked) storeyAt = level
    let spot = null
    if (at && (drag?.hit || level === storeyAt)) {
      if (drag?.hit) {
        const { kind } = drag.hit
        spot = hangAt(moving.plan, kind, at.x, at.z, moving.count)
        if (spot?.ids) ghost = { type: 'hole', kind, id: spot.ids[0], ids: spot.ids }
      } else {
        for (let count = widthOf(tool, lookFor(tool)?.i); count && !spot?.ids; count--)
          spot = hangAt(plan(), tool, at.x, at.z, count)
        if (spot?.hit) ghost = { type: 'hit', hit: spot.hit }
        else if (spot?.ids) ghost = { type: 'hole', kind: tool, id: spot.ids[0], ids: spot.ids }
      }
    }
    if (JSON.stringify(ghost) !== was) refresh()
    return !!spot
  }
  function aim(e) {
    if (tool === 'doors' || tool === 'windows') {
      // On a small screen many places lie under one finger, so the nearest of all counts.
      const there = closest(e, plan()[tool], 2, 40)
      const id = closest(e, places(spacedSlots(plan(), tool)), 2, 90)
      if (there !== null && (id === null || closest(e, [there, id], 2, Infinity) === there)) {
        ghost = { type: 'hit', hit: { kind: tool, id: there } }
        return
      }
      ghost = id === null ? null : { type: 'hole', kind: tool, id }
      // A wide door takes three places in a row, or as many as there are.
      const wide = widthOf(tool, lookFor(tool)?.i)
      if (ghost && wide > 1)
        for (let count = wide; count > 1 && !ghost.ids; count--)
          ghost.ids = roomFor(e, plan(), tool, count, id)
    } else if (tool === 'stair') {
      const at = grid(e)
      const key = at && [Math.round(at.x), Math.round(at.z), turn].join()
      if (ghost?.key && ghost.key === key) return
      const found = at && nearestStair(withoutStair(), at.x, at.z, turn, 3.5, lev())
      ghost = found && { type: 'stair', key, stair: found.stair }
    }
  }
  // The row of `count` places closest to the hand, holding `id` when it is given.
  function roomFor(e, p, kind, count, id) {
    const rows = wideSlots(p, kind, count).filter(
      (all) => (id === undefined || all.includes(id)) && places(all).length === count,
    )
    const centre = (all) => all[Math.floor(count / 2)]
    const best = closest(e, rows.map(centre), 2, id === undefined ? 160 : Infinity)
    return rows.find((all) => centre(all) === best)
  }
  // Windows side by side, from the one first pressed to the one under the hand.
  function row(e) {
    // Windows already there are passed over and kept.
    const slots = new Set([...openingSlots(plan(), 'windows'), ...plan().windows])
    const list = (dir) => {
      const ids = []
      for (let id = drag.first; slots.has(id); id = along(id, 2 * dir)) {
        ids.push(id)
      }
      return ids
    }
    const [ahead, behind] = [list(1), list(-1)]
    const last = closest(e, [...ahead, ...behind], 2, Infinity)
    const ids = ahead.includes(last) ? ahead : behind
    ghost = { type: 'hole', kind: 'windows', id: drag.first, ids: ids.slice(0, ids.indexOf(last) + 1) }
  }
  // Kept while hovering, so the layouts of these plans stay cached.
  let bare = null
  function withoutStair(from = lev()) {
    if (bare?.of !== plans() || bare.from !== from) {
      const { stair, ...lower } = plans()[from]
      const rest = plans().map((p, i) => (i === from ? lower : p))
      bare = { of: plans(), from, plans: withUpper(rest, from) }
    }
    return bare.plans
  }
  // Earth lies against the outer walls of a cellar.
  const places = (ids) =>
    lev() !== cellar ? ids : tool === 'windows' ? [] : ids.filter((id) => !isOuter(plan(), id))

  // The one-metre tile under a point.
  function tile(at) {
    const x = Math.max(lot.x0, Math.min(lot.x1 - 2, Math.floor(at.x / 2) * 2)),
      z = Math.max(lot.z0, Math.min(lot.z1 - 2, Math.floor(at.z / 2) * 2))
    return { type: 'rub', a: { x, z }, b: { x: x + 2, z: z + 2 } }
  }
  function rub({ a, b }) {
    const next = removeFloor(plan(), a, b)
    const gone = next && lev() !== cellar && !layout(next).cells.size
    if (gone && lev() < 2 && plans()[over(lev())].edges.length)
      toast(
        lev() ? '3층이 올라가 있어요. 3층부터 지워 주세요' : '2층이 올라가 있어요. 2층부터 지워 주세요',
      )
    else if (gone && !lev() && plans()[cellar].edges.length)
      toast('지하실이 있어요. 지하실부터 지워 주세요')
    else if (next) commit(next, undefined, true)
    else toast('집 가운데는 뚫을 수 없어요. 가장자리부터 지워 보세요')
  }
  function start(e) {
    ghost = null
    if (outside()) {
      const was = picked
      picked = null
      if (!aimOutside(e)) {
        picked = was
        return false
      }
      if (ghost?.type === 'hit') picked = ghost.hit
      drag = picked ? { hit: picked, x: e.clientX, y: e.clientY } : {}
      refresh()
      return true
    }
    if (tool === 'pick') {
      const hit = find(e)
      picked = hit
      if (hit) drag = { hit, at: grid(e) }
      render()
      return !!hit
    }
    const at = grid(e)
    if (tool === 'erase') {
      const hit = find(e)
      if (!hit && !at) return false
      drag = { hit, from: at }
      ghost = hit ? { type: 'hit', hit } : tile(at)
    } else if (tool === 'room' || tool === 'wall') {
      if (!at) return false
      drag = { from: bound(at), free: at }
      ghost = { type: 'corner', a: drag.from }
    } else {
      drag = {}
      aim(e)
      // One that is there already can be dragged along the walls, or pressed to change it.
      picked = ghost?.type === 'hit' ? ghost.hit : null
      if (picked) drag = { hit: picked, at: grid(e) }
      else if (tool === 'windows' && ghost && !ghost.ids) drag.first = ghost.id
    }
    paint()
    game.draw(s)
    return true
  }
  function lift(hit) {
    const all = mates(plan(), hit.id)
    moving = { kind: 'hole', count: all.length, look: plan().looks?.[hit.id] }
    moving.plan = all.reduce((p, id) => opening(p, id, null), plan())
    moving.plans = swap(moving.plan)
  }
  function carry(e) {
    if (outside()) {
      if (!moving) lift(drag.hit)
      return aimOutside(e)
    }
    const hole = drag.hit.kind === 'windows' || drag.hit.kind === 'doors'
    if (tool === 'pick' && hole && !moving) {
      // Pulled along the wall a window moves; pulled away from it, the wall comes along.
      const at = grid(e)
      if (!at || !drag.at) return
      const [x, z] = [Math.abs(at.x - drag.at.x), Math.abs(at.z - drag.at.z)]
      if (Math.max(x, z) < 0.6) return
      if (coords(drag.hit.id).v ? x > z : z > x) {
        drag.hit = { kind: 'wall', id: drag.hit.id }
        picked = drag.hit
      }
    }
    const { hit } = drag
    if (hit.kind === 'wall') {
      const at = grid(e)
      if (!at) return
      const amount = Math.round(coords(hit.id).v ? at.x - drag.at.x : at.z - drag.at.z)
      if (moving && moving.amount === amount) return
      // A wall pushed past the ones beside it would tear the house open.
      const loose = strays(plan())
      const works = (p) => validPlans(swap(p)) && strays(p) <= loose
      const { plan: next, id, moved } = pushWall(plan(), hit.id, amount, works)
      moving = { kind: 'wall', amount, id, plans: moved ? swap(next) : plans() }
    } else if (hit.kind === 'stair') {
      moving ??= { kind: 'stair', plans: withoutStair(hit.from) }
      const at = grid(e)
      const { stair } = plans()[hit.from]
      const facing = facingOf(stair)
      const found =
        at &&
        nearestStair(
          withoutStair(hit.from),
          at.x + stair.x + stair.dx * 2.5 - drag.at.x,
          at.z + stair.z + stair.dz * 2.5 - drag.at.z,
          facing,
          3.5,
          hit.from,
        )
      ghost = found && { type: 'stair', stair: found.stair }
    } else {
      if (!moving) lift(hit)
      const ids = roomFor(e, moving.plan, hit.kind, moving.count)
      ghost = ids ? { type: 'hole', kind: hit.kind, id: ids[0], ids } : null
    }
    refresh()
  }
  const isFirst = () => !lev() && !plan().edges.length
  // A first room is never a thin strip: it grows to at least four by three tiles.
  function roomy(a, b) {
    const side = (from, to, least, start, most) => {
      const ahead = to >= from ? 1 : -1
      if (Math.abs(to - from) >= least) return [from, to]
      const end = from + ahead * least
      return end < start ? [start + least, start] : end > most ? [most - least, most] : [from, end]
    }
    const [ax, bx] = side(a.x, b.x, 8, lot.x0, lot.x1),
      [az, bz] = side(a.z, b.z, 6, lot.z0, lot.z1)
    return { a: { x: ax, z: az }, b: { x: bx, z: bz } }
  }
  function move(e) {
    if (!drag) return
    if (drag.hit && tool !== 'erase') return carry(e)
    if (outside()) return aimOutside(e)
    if (tool === 'room' || tool === 'wall') {
      const at = grid(e)
      if (!at) return
      const b = bound(at)
      if (tool === 'wall')
        Math.abs(b.x - drag.from.x) > Math.abs(b.z - drag.from.z)
          ? (b.z = drag.from.z)
          : (b.x = drag.from.x)
      ghost = {
        type: tool,
        a: drag.from,
        b,
        ...(tool === 'room' && isFirst() ? roomy(drag.from, b) : {}),
      }
    } else if (tool === 'erase') {
      const at = grid(e)
      if (!at || !drag.from) return
      const first = tile(drag.from),
        last = tile(at)
      // Whole tiles, from the one first touched to the one under the hand.
      ghost = {
        type: 'rub',
        a: { x: Math.min(first.a.x, last.a.x), z: Math.min(first.a.z, last.a.z) },
        b: { x: Math.max(first.b.x, last.b.x), z: Math.max(first.b.z, last.b.z) },
      }
    } else if (tool === 'windows' && drag.first !== undefined) row(e)
    else aim(e)
    paint()
    game.draw(s)
  }
  function finish(e, moved) {
    if (!drag) return
    const was = { drag, ghost, moving }
    drag = ghost = moving = null
    if (was.drag.hit && tool !== 'erase') {
      if (was.moving?.kind === 'wall') {
        if (was.moving.plans !== plans() && commit(null, was.moving.plans, true))
          picked = { kind: 'wall', id: was.moving.id }
      } else if (was.moving && was.ghost?.type === 'hole') {
        const { kind, id, ids } = was.ghost
        const put = (p, at) => opening(p, at, kind, was.moving.look)
        if (!ids.includes(was.drag.hit.id) && commit(ids.reduce(put, was.moving.plan)))
          picked = { kind, id }
      } else if (was.moving && was.ghost?.type === 'stair') place(was.ghost.stair, was.drag.hit.from)
      else if (was.moving) toast('붙일 자리가 없어서 원래대로 뒀어요')
      // A press with a card in hand puts that shape in its place.
      else if (!moved && ['doors', 'windows'].includes(was.drag.hit.kind) && stamp(was.drag.hit.kind))
        restyle(lookFor(was.drag.hit.kind))
    } else if (tool === 'room') {
      let { a, b } = was.ghost?.type === 'room' ? was.ghost : {}
      if (!moved) {
        const x = Math.max(lot.x0, Math.min(lot.x1 - 8, Math.round(was.drag.free.x) - 4)),
          z = Math.max(lot.z0, Math.min(lot.z1 - 6, Math.round(was.drag.free.z) - 3))
        a = { x, z }
        b = { x: x + 8, z: z + 6 }
      }
      const first = isFirst()
      if (!a || !roomWalls(a, b).length) toast('조금 더 크게 끌어 주세요')
      else if (first) {
        // The first room comes with a door and windows, and is ready to be stretched.
        commit(withOpenings(addRoom(plan(), a, b)))
        tool = 'pick'
      } else commit(addRoom(plan(), a, b), undefined, true)
    } else if (tool === 'wall') {
      const ids = was.ghost?.type === 'wall' ? line(was.ghost.a, was.ghost.b) : []
      if (ids.length) commit(drawWall(plan(), ids))
    } else if (tool === 'erase') {
      if (was.ghost?.type === 'rub') rub(was.ghost)
      else if (was.drag.hit) remove(was.drag.hit)
    } else if (was.ghost?.type === 'hole') {
      const ids = (was.ghost.ids ?? [was.ghost.id]).filter((id) => !plan()[tool].includes(id))
      stamp(tool)
      if (ids.length) commit(ids.reduce((p, id) => opening(p, id, tool, lookFor(tool)) ?? p, plan()))
    } else if (was.ghost?.type === 'stair') place(was.ghost.stair)
    else if (tool === 'windows' && lev() === cellar) toast('지하에는 창문을 달 수 없어요')
    else if (tool === 'stair') toast('계단은 앞뒤로 3칸쯤 빈 바닥이 필요해요')
    else if (!was.ghost) toast(outside() ? '여기에는 달 자리가 없어요' : '벽 가까이에 놓아 주세요')
    render()
  }
  function place(stair, from = lev()) {
    const both = addStair(withoutStair(from), stair, from)
    if (both) commit(null, both)
  }
  function hover(e) {
    if (drag) return
    if (outside()) return aimOutside(e)
    const old = JSON.stringify(ghost)
    if (tool === 'pick' || tool === 'erase') {
      const hit = find(e)
      const at = tool === 'erase' && !hit && grid(e)
      const on = at && onFloor(plan(), X(at.x), Z(at.z))
      ghost = hit ? { type: 'hit', hit } : on ? tile(at) : null
    } else if (tool === 'room' || tool === 'wall') {
      const at = grid(e)
      ghost = at && { type: 'corner', a: bound(at) }
    } else aim(e)
    if (JSON.stringify(ghost) === old) return
    paint()
    game.draw(s)
  }
  function clear() {
    drag = ghost = moving = picked = null
  }
  // Gives the picked window or door another shape or colour.
  function restyle(look) {
    const p = plan(),
      put = (q, id) => opening(q, id, picked.kind, look)
    const all = mates(p, picked.id),
      { kind, id } = picked
    // A window that becomes a wide one takes the free places beside it too.
    const bare = all.reduce((q, at) => opening(q, at, null), p)
    const free = (at) => at === id || (!bare.doors.includes(at) && !bare.windows.includes(at))
    for (let count = widthOf(kind, look?.i); count > all.length; count--) {
      const rows = wideSlots(bare, kind, count).filter(
        (row) => row.includes(id) && row.every((at) => free(at) && isOuter(p, at) === isOuter(p, id)),
      )
      const middle = (row) => Math.abs(row.indexOf(id) - (count - 1) / 2)
      const [row] = rows.sort((a, b) => middle(a) - middle(b))
      if (row) return commit(row.reduce(put, bare))
    }
    return commit(all.reduce(put, p))
  }
  // A picked wall can disappear through undo or an edit elsewhere.
  function check() {
    if (!picked) return
    const p = plan()
    const there =
      picked.kind === 'stair'
        ? plans()[picked.from].stair
        : picked.kind === 'wall'
          ? p.edges.includes(picked.id)
          : p[picked.kind].includes(picked.id) && p.edges.includes(nextEdge(picked.id))
    if (!there) picked = null
  }
  return {
    start,
    move,
    finish,
    hover,
    refresh() {
      check()
      if (ghost?.type === 'hit') ghost = null
      refresh()
    },
    paint,
    clear,
    // Shows how a room is drawn, from nothing (0) to done (1).
    demonstrate(k) {
      if (k === null) {
        if (ghost?.shown) {
          ghost = null
          paint()
        }
        return
      }
      if (drag) return
      const next = {
        type: 'room',
        shown: true,
        a: { x: 5, z: 4 },
        b: { x: 5 + Math.round(10 * k), z: 4 + Math.round(7 * k) },
      }
      if (JSON.stringify(next) === JSON.stringify(ghost)) return
      ghost = next
      paint()
    },
    get busy() {
      return !!drag
    },
    cancel() {
      drag = ghost = moving = null
      refresh()
    },
    use(next) {
      clear()
      tool = next
    },
    // The hand has left the house, for a card or a button.
    leave() {
      if (drag || !ghost) return
      ghost = null
      refresh()
    },
    turn() {
      if (picked?.kind === 'stair') {
        const { from } = picked,
          { stair } = plans()[from],
          { x, z, dx, dz } = stair
        const found = nearestStair(
          withoutStair(from),
          x + dx * 2.5,
          z + dz * 2.5,
          (facingOf(stair) + 1) % 4,
          3.5,
          from,
        )
        if (found) place(found.stair, from)
      } else {
        turn = (turn + 1) % 4
        toast(['위쪽', '오른쪽', '아래쪽', '왼쪽'][turn] + '으로 올라가는 계단')
      }
    },
    erase() {
      if (picked) remove(picked)
      picked = null
    },
    // Puts up the floor over the one in view, or digs a cellar.
    raise(level) {
      commit(null, level === cellar ? withCellar(plans()) : withUpper(plans(), under(level)))
    },
    pick(hit, level = 0) {
      picked = hit
      storeyAt = level
    },
    get level() {
      return lev()
    },
    restyle,
    dropStair() {
      remove({ kind: 'stair', from: lev() })
    },
    get tool() {
      return tool
    },
    get removable() {
      return picked && !(picked.kind === 'wall' && isOuter(plan(), picked.id))
    },
    get picked() {
      return picked
    },
    get plans() {
      return plans()
    },
  }
}
