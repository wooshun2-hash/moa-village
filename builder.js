import { lookup } from './catalog.js'
import {
  addStair,
  convert,
  coords,
  cols,
  drawWall,
  farWalls,
  keepSides,
  layout,
  line,
  nearestStair,
  nextEdge,
  opening,
  openingSlots,
  pushWall,
  roomWalls,
  rows,
  stairFits,
  stairPosition,
  storey,
  validPlans,
  wallRun,
  withUpper,
} from './plan.js'

const green = '#18c08a',
  red = '#ff5f45',
  yellow = '#ffc83d'
const pi = Math.PI
export const hints = {
  pick: '벽을 끌면 방 크기가 바뀌어요. 문·창문·계단도 끌어서 옮겨요.',
  room: '바닥을 대각선으로 끌면 방이 생겨요. 한 번 누르면 기본 방이 놓여요.',
  wall: '바닥을 끌어 벽을 세워요.',
  doors: '벽에 갖다 대면 문이 붙어요.',
  windows: '벽에 갖다 대면 창문이 붙어요.',
  stair: '놓을 자리를 눌러요. 2층이 없으면 같이 만들어져요.',
  erase: '지울 벽, 문, 창문, 계단을 눌러요.',
}

const inYard = (p) => lookup[p.id].room === 5
const facingOf = ({ dx, dz }) => (dz < 0 ? 0 : dx > 0 ? 1 : dz > 0 ? 2 : 3)

// Building straight on the 3D house. Everything is measured in half-tile grid units.
export function createBuilder({ game, s, own, change, render, toast, chime }) {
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
    if (h.plans) return h
    if (!shells.has(h)) shells.set(h, { ...h, plans: convert(h), walls: [] })
    return shells.get(h)
  }
  const plans = () => shell().plans
  const plan = () => plans()[s.level]
  const base = () => s.level * storey + 0.12
  const X = (x) => x / 2 - 5,
    Z = (z) => z / 2 - 4
  const quadrant = () => Math.floor(s.yaw / (pi / 2))
  const swap = (p) => plans().map((q, i) => (i === s.level ? p : q))

  function grid(e) {
    const at = game.point(e.clientX, e.clientY, base())
    if (!at) return null
    const o = game.origin(s.mine)
    return { x: (at.x - o.x) * 2 + 10, z: (at.z - o.z) * 2 + 8 }
  }
  const bound = (p) => ({
    x: Math.max(0, Math.min(cols, Math.round(p.x))),
    z: Math.max(0, Math.min(rows, Math.round(p.z))),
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
    if (hole !== null) return { kind: p.doors.includes(hole) ? 'doors' : 'windows', id: hole }
    const at = grid(e),
      stair = plans()[0].stair
    if (at && stair && stairPosition(stair, X(at.x), Z(at.z)).riding) return { kind: 'stair' }
    const id = closest(e, p.edges, 1, 20 * roomy)
    return id === null ? null : { kind: 'wall', id }
  }

  function commit(next, both = swap(next)) {
    if (!validPlans(both)) {
      toast('한 층에 벽 140칸과 문·창문 50개까지 놓을 수 있어요')
      return false
    }
    if (both[0].stair && !stairFits(both, both[0].stair)) {
      toast('계단이 있는 자리예요. 계단을 먼저 옮겨 주세요')
      return false
    }
    const before = plans()
    change({ ...own(), plans: both, walls: [], parts: keepSides(own().parts, before, both, inYard) })
    return true
  }
  function remove(hit) {
    const p = plan()
    if (hit.kind === 'stair') {
      const { stair, ...lower } = plans()[0]
      return commit(null, [lower, plans()[1]])
    }
    if (hit.kind !== 'wall') return commit(opening(p, hit.id, null))
    const had = layout(p).cells.size
    const next = drawWall(p, wallRun(p, hit.id, true), true)
    if (commit(next) && had && !layout(next).cells.size)
      toast('벽이 뚫려서 바닥이 사라졌어요. 벽을 이으면 돌아와요')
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
  function stairBox({ x, z, dx, dz }, c) {
    return Array.from({ length: 5 }, (_, j) => {
      const h = 0.3 * (j + 1)
      return {
        x: X(x + dx * (j + 0.5)),
        y: 0.12 + s.level * storey + h / 2,
        z: Z(z + dz * (j + 0.5)),
        w: dx ? 0.49 : 1,
        h,
        d: dz ? 0.49 : 1,
        c,
      }
    })
  }
  function shapeOf(hit, c) {
    if (hit.kind === 'stair') return plans()[0].stair ? stairBox(plans()[0].stair, c) : []
    if (hit.kind === 'wall')
      return wallBox(wallRun(plan(), hit.id, tool === 'erase'), tallness(hit.id) > 1 ? 2.86 : 0.74, c)
    return [holeBox(hit.kind, hit.id, c)]
  }
  function paint() {
    if (!s.design) {
      label.className = ''
      return game.overlay(s.mine, [])
    }
    const y = s.level * storey + 0.16
    const boxes = [
      ...[0, rows].map((z) => ({
        x: 0,
        y,
        z: Z(z),
        w: cols / 2,
        h: 0.03,
        d: 0.06,
        c: '#ffffff',
        solid: true,
      })),
      ...[0, cols].map((x) => ({
        x: X(x),
        y,
        z: 0,
        w: 0.06,
        h: 0.03,
        d: rows / 2,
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
      spot = [X((a.x + b.x) / 2), y, Z((a.z + b.z) / 2)]
    }
    if (ghost?.type === 'wall') {
      const ids = line(ghost.a, ghost.b)
      boxes.push(...wallBox(ids, 0.8, green))
      text = ids.length / 2 + '칸'
      spot = [X((ghost.a.x + ghost.b.x) / 2), y + 1, Z((ghost.a.z + ghost.b.z) / 2)]
    }
    if (ghost?.type === 'corner')
      boxes.push({ x: X(ghost.a.x), y: y + 0.12, z: Z(ghost.a.z), w: 0.24, h: 0.24, d: 0.24, c: green })
    if (ghost?.type === 'hole') boxes.push(holeBox(ghost.kind, ghost.id, green))
    if (ghost?.type === 'stair') boxes.push(...stairBox(ghost.stair, green))
    if (ghost?.type === 'hit') boxes.push(...shapeOf(ghost.hit, tool === 'erase' ? red : yellow))
    else if (picked && !moving) boxes.push(...shapeOf(picked, yellow))
    if (moving?.kind === 'wall') {
      const cells = layout(moving.plans[s.level]).cells.size / 4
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
    s.preview = moving?.plans ? { ...shell(), plans: moving.plans } : shell()
    game.refresh(s)
    paint()
    game.draw(s)
  }

  function aim(e) {
    if (tool === 'doors' || tool === 'windows') {
      const id = closest(e, openingSlots(plan(), tool), 2, 90)
      ghost = id === null ? null : { type: 'hole', kind: tool, id }
    } else if (tool === 'stair') {
      const at = grid(e)
      const key = at && [Math.round(at.x), Math.round(at.z), turn].join()
      if (ghost?.key && ghost.key === key) return
      const found = at && nearestStair(withoutStair(), at.x, at.z, turn)
      ghost = found && { type: 'stair', key, stair: found.stair }
    }
  }
  // Kept while hovering, so the layouts of these plans stay cached.
  let bare = null
  function withoutStair() {
    if (bare?.of !== plans()) {
      const { stair, ...lower } = plans()[0]
      bare = { of: plans(), plans: withUpper([lower, plans()[1]]) }
    }
    return bare.plans
  }

  function start(e) {
    ghost = null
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
      if (!hit) return false
      drag = { hit }
      ghost = { type: 'hit', hit }
    } else if (tool === 'room' || tool === 'wall') {
      if (!at) return false
      drag = { from: bound(at), free: at }
      ghost = { type: 'corner', a: drag.from }
    } else {
      drag = {}
      aim(e)
    }
    paint()
    game.draw(s)
    return true
  }
  function carry(e) {
    const { hit } = drag
    if (hit.kind === 'wall') {
      const at = grid(e)
      if (!at) return
      const amount = Math.round(coords(hit.id).v ? at.x - drag.at.x : at.z - drag.at.z)
      if (moving && moving.amount === amount) return
      const works = (p) => {
        const both = swap(p)
        return validPlans(both) && (!both[0].stair || stairFits(both, both[0].stair))
      }
      const { plan: next, id, moved } = pushWall(plan(), hit.id, amount, works)
      moving = { kind: 'wall', amount, id, plans: moved ? swap(next) : plans() }
    } else if (hit.kind === 'stair') {
      moving ??= { kind: 'stair', plans: withoutStair() }
      const at = grid(e)
      const stair = plans()[0].stair
      const facing = facingOf(stair)
      const found =
        at &&
        nearestStair(
          withoutStair(),
          at.x + stair.x + stair.dx * 2.5 - drag.at.x,
          at.z + stair.z + stair.dz * 2.5 - drag.at.z,
          facing,
        )
      ghost = found && { type: 'stair', stair: found.stair }
    } else {
      moving ??= { kind: 'hole', plan: opening(plan(), hit.id, null) }
      moving.plans = swap(moving.plan)
      const id = closest(e, openingSlots(moving.plan, hit.kind), 2, 160)
      ghost = id === null ? null : { type: 'hole', kind: hit.kind, id }
    }
    refresh()
  }
  function move(e) {
    if (!drag) return
    if (tool === 'pick') return carry(e)
    if (tool === 'room' || tool === 'wall') {
      const at = grid(e)
      if (!at) return
      const b = bound(at)
      if (tool === 'wall')
        Math.abs(b.x - drag.from.x) > Math.abs(b.z - drag.from.z)
          ? (b.z = drag.from.z)
          : (b.x = drag.from.x)
      ghost = { type: tool, a: drag.from, b }
    } else if (tool === 'erase') {
      const hit = find(e)
      drag.hit = hit
      ghost = hit && { type: 'hit', hit }
    } else aim(e)
    paint()
    game.draw(s)
  }
  function finish(e, moved) {
    if (!drag) return
    const was = { drag, ghost, moving }
    drag = ghost = moving = null
    if (tool === 'pick') {
      if (was.moving?.kind === 'wall') {
        if (was.moving.plans !== plans() && commit(null, was.moving.plans))
          picked = { kind: 'wall', id: was.moving.id }
      } else if (was.moving && was.ghost?.type === 'hole') {
        const { kind, id } = was.ghost
        if (id !== was.drag.hit.id && commit(opening(was.moving.plan, id, kind))) picked = { kind, id }
      } else if (was.moving && was.ghost?.type === 'stair') place(was.ghost.stair)
      else if (was.moving) toast('붙일 자리가 없어서 원래대로 뒀어요')
    } else if (tool === 'room') {
      let ids = was.ghost?.type === 'room' ? roomWalls(was.ghost.a, was.ghost.b) : []
      if (!moved) {
        const x = Math.max(0, Math.min(cols - 8, Math.round(was.drag.free.x) - 4)),
          z = Math.max(0, Math.min(rows - 6, Math.round(was.drag.free.z) - 3))
        ids = roomWalls({ x, z }, { x: x + 8, z: z + 6 })
      }
      if (ids.length) commit(drawWall(plan(), ids))
      else toast('조금 더 크게 끌어 주세요')
    } else if (tool === 'wall') {
      const ids = was.ghost?.type === 'wall' ? line(was.ghost.a, was.ghost.b) : []
      if (ids.length) commit(drawWall(plan(), ids))
    } else if (tool === 'erase') {
      if (was.drag.hit) remove(was.drag.hit)
    } else if (was.ghost?.type === 'hole') commit(opening(plan(), was.ghost.id, tool))
    else if (was.ghost?.type === 'stair') place(was.ghost.stair)
    else if (tool === 'stair') toast('계단은 앞뒤로 3칸쯤 빈 바닥이 필요해요')
    else toast('벽 가까이에 놓아 주세요')
    render()
  }
  function place(stair) {
    const both = addStair(withoutStair(), stair)
    if (both) commit(null, both)
  }
  function hover(e) {
    if (drag) return
    const old = JSON.stringify(ghost)
    if (tool === 'pick' || tool === 'erase') {
      const hit = find(e)
      ghost = hit && { type: 'hit', hit }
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
  // A picked wall can disappear through undo or an edit elsewhere.
  function check() {
    if (!picked) return
    const p = plan()
    const there =
      picked.kind === 'stair'
        ? plans()[0].stair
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
    cancel() {
      drag = ghost = moving = null
      refresh()
    },
    use(next) {
      clear()
      tool = next
    },
    turn() {
      if (picked?.kind === 'stair') {
        const stair = plans()[0].stair,
          { x, z, dx, dz } = stair
        const found = nearestStair(withoutStair(), x + dx * 2.5, z + dz * 2.5, (facingOf(stair) + 1) % 4)
        if (found) place(found.stair)
      } else {
        turn = (turn + 1) % 4
        toast(['위쪽', '오른쪽', '아래쪽', '왼쪽'][turn] + '으로 올라가는 계단')
      }
    },
    erase() {
      if (picked) remove(picked)
      picked = null
    },
    copy() {
      commit(null, withUpper(plans()))
    },
    get tool() {
      return tool
    },
    get picked() {
      return picked
    },
    get plans() {
      return plans()
    },
  }
}
