import {
  createElement,
  Undo2,
  Redo2,
  BrickWall,
  DoorOpen,
  PanelsTopLeft,
  Eraser,
  Trash2,
  Check,
  X,
  ArrowUpRight,
  Copy,
} from 'lucide'
import {
  addStair,
  stairFits,
  stairPosition,
  blank,
  convert,
  layout,
  validPlans,
  coords,
  line,
  drawWall,
  opening,
  nextEdge,
  rectangles,
  cols,
  rows,
} from './plan.js'

export function openPlanner(h, level, apply) {
  const modal = document.createElement('dialog')
  modal.className = 'planner'
  document.body.append(modal)
  let plans = convert(h),
    tool = 'edges',
    start,
    end,
    anchor,
    history = [],
    future = []
  const btn = (value, icon, text = '', name = text) =>
    '<button type="button" data-plan="' +
    value +
    '" title="' +
    name +
    '" aria-label="' +
    name +
    '">' +
    (icon ? createElement(icon).outerHTML : '') +
    text +
    '</button>'
  modal.innerHTML =
    '<header><h2>벽 세우기</h2><div>' +
    btn(0, null, '1층') +
    btn(1, null, '2층') +
    '</div>' +
    btn('close', X, '', '닫기') +
    '</header>' +
    '<section>' +
    btn('edges', BrickWall, '벽') +
    btn('doors', DoorOpen, '문') +
    btn('windows', PanelsTopLeft, '창문') +
    btn('stair', ArrowUpRight, '계단') +
    btn('erase', Eraser, '지우개') +
    '<span></span>' +
    btn('undo', Undo2, '', '실행 취소') +
    btn('redo', Redo2, '', '다시 실행') +
    '</section>' +
    '<svg class="blueprint" viewBox="-1 -1 22 18" aria-label="집 평면도"></svg>' +
    '<aside></aside><footer>' +
    btn('clear', Trash2, '이 층 비우기') +
    btn('copy', Copy, '1층 복사') +
    '<span></span>' +
    btn('save', Check, '적용') +
    '</footer>'
  const svg = modal.querySelector('.blueprint')
  const note = modal.querySelector('aside')
  const button = (v) => modal.querySelector('[data-plan="' + v + '"]')
  const hints = {
    stair: '1층에서 올라갈 방향으로 끌어요. 2층이 비었으면 외벽도 만들어져요.',
    edges: '격자에서 벽을 끌어 그리거나 시작점과 끝점을 눌러요.',
    doors: '문을 달 벽을 눌러요. 안쪽 벽에도 달 수 있어요.',
    windows: '창문을 달 벽을 눌러요.',
    erase: '벽을 누르거나 끌어 지워요. 문과 창문을 누르면 벽으로 돌아와요.',
  }
  function stroke(x, z, u, w, color, width) {
    return (
      '<line x1="' +
      x +
      '" y1="' +
      z +
      '" x2="' +
      u +
      '" y2="' +
      w +
      '" stroke="' +
      color +
      '" stroke-width="' +
      width +
      '" stroke-linecap="round"/>'
    )
  }
  function mark(point) {
    return (
      '<circle fill="#18a379" stroke="white" stroke-width=".08" r=".24" cx="' +
      point.x +
      '" cy="' +
      point.z +
      '"/>'
    )
  }
  function shape(p, ghost = false) {
    const data = layout(p)
    let str = ''
    for (const { x, z, w, d } of rectangles(data.cells))
      str +=
        '<rect x="' +
        (10 + 2 * x - w) +
        '" y="' +
        (8 + 2 * z - d) +
        '" width="' +
        2 * w +
        '" height="' +
        2 * d +
        '" fill="' +
        (ghost ? '#bdd5c7' : '#ffdfa2') +
        '"/>'
    for (const { id, type, len, v } of data.segments) {
      const { x, z } = coords(id),
        dx = v ? 0 : len * 2,
        dz = v ? len * 2 : 0
      const bar = (a, b, c, w) => stroke(x + dx * a, z + dz * a, x + dx * b, z + dz * b, c, w)
      str += bar(0, 1, ghost ? '#8bab9b' : '#3c534b', 0.2)
      if (type === 'wall' || ghost) continue
      str += bar(0.08, 0.92, type === 'door' ? '#fff8e7' : '#6fd0e2', 0.26)
      if (type === 'door') {
        const sx = v ? 1.35 : 0,
          sz = v ? 0 : -1.35
        str +=
          stroke(x, z, x + sx, z + sz, '#cb7037', 0.15) +
          '<path d="M' +
          (x + sx) +
          ' ' +
          (z + sz) +
          ' Q ' +
          (x + sx + dx * 0.9) +
          ' ' +
          (z + sz + dz * 0.9) +
          ' ' +
          (x + dx * 0.9) +
          ' ' +
          (z + dz * 0.9) +
          '" stroke="#cb7037" stroke-width=".07" fill="none"/>'
      } else str += bar(0.08, 0.92, '#32798c', 0.06)
    }
    return str
  }
  function stairFor(a, b) {
    const x = b.x - a.x,
      z = b.z - a.z
    return {
      ...a,
      dx: Math.abs(x) > Math.abs(z) ? Math.sign(x) : 0,
      dz: Math.abs(x) > Math.abs(z) ? 0 : Math.sign(z) || -1,
    }
  }
  function paint(message) {
    const p = plans[level]
    let str =
      '<defs><pattern id="squares" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M1 0V2 M0 1H2" stroke="#698a7938" stroke-width=".025"/><path fill="none" d="M0 2V0H2" stroke="#698a7977" stroke-width=".05"/></pattern></defs>'
    if (level) str += '<g opacity=".55">' + shape(plans[0], true) + '</g>'
    str +=
      shape(p) +
      '<rect width="20" height="16" fill="url(#squares)" stroke="#7ba08e" stroke-width=".045"/>'
    const stair = tool === 'stair' && start ? stairFor(start, end || start) : plans[0].stair
    if (stair) {
      const { x, z, dx, dz } = stair
      const color = stairFits(plans, stair) || addStair(plans, stair) ? '#168461' : '#e86648'
      str +=
        '<g transform="translate(' +
        x +
        ' ' +
        z +
        ') rotate(' +
        (Math.atan2(dx, -dz) * 180) / Math.PI +
        ')"><rect x="-1" y="-5" width="2" height="5" fill="#faffef" stroke="' +
        color +
        '" stroke-width=".1"/>'
      for (let j = 1; j < 10; j++) str += stroke(-1, -j / 2, 1, -j / 2, color, 0.05)
      str +=
        '<path d="M0 -.45V-4.5M-.5 -3.8L0 -4.5L.5 -3.8" stroke="' +
        color +
        '" stroke-width=".19" fill="none"/></g>'
    }
    if (start || anchor) str += mark(start || anchor)
    let hint = hints[tool]
    if (start && end && tool !== 'stair') {
      const units = line(start, end)
      for (const id of units) {
        const { x, z, dx, dz } = coords(id)
        str += stroke(x, z, dx, dz, tool === 'erase' ? '#ec7146' : '#18a379', 0.24)
      }
      if (units.length) hint = units.length / 2 + '칸'
    }
    svg.innerHTML = str
    note.textContent = message || hint
    for (const b of modal.querySelectorAll('button'))
      b.classList.toggle('on', [tool, String(level), 'save'].includes(b.dataset.plan))
    button('undo').disabled = !history.length
    button('redo').disabled = !future.length
    button('copy').hidden = !level
    button('clear').disabled = !p.edges.length
  }
  function record(p, both) {
    const next = both || [...plans]
    if (!both) next[level] = p
    if (!validPlans(next)) {
      paint('한 층에 벽 140칸과 문·창문 50개까지 놓을 수 있어요.')
      return false
    }
    history.push({ plans, level })
    if (history.length > 80) history.shift()
    plans = next
    future = []
    paint()
    return true
  }
  function undo(from, to) {
    if (!from.length) return
    to.push({ plans, level })
    const entry = from.pop()
    level = entry.level
    plans = entry.plans
    paint()
  }
  function pos(e) {
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    return { x: Math.max(0, Math.min(cols, point.x)), z: Math.max(0, Math.min(rows, point.y)) }
  }
  const snap = ({ x, z }) => ({ x: Math.round(x), z: Math.round(z) })
  svg.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    svg.setPointerCapture(e.pointerId)
    start = anchor || snap(pos(e))
    end = null
    paint()
  }
  svg.onpointermove = (e) => {
    if (!start || !e.isPrimary) return
    end = snap(pos(e))
    paint()
  }
  svg.onpointercancel = () => {
    start = end = anchor = null
    paint()
  }
  svg.onpointerup = (e) => {
    if (!start || !e.isPrimary) return
    const at = pos(e),
      p = plans[level],
      ids = line(start, snap(at))
    const origin = start
    start = end = anchor = null
    if (tool === 'stair') {
      const both = addStair(plans, stairFor(origin, snap(at)))
      if (!both) return paint('두 층에 겹치는 바닥이 필요해요. 계단 앞뒤에 반 칸을 비워 주세요.')
      if (!record(null, both)) return
      return paint('2층과 연결했어요. 계단은 지우개로 없앨 수 있어요.')
    }
    if (
      tool === 'erase' &&
      plans[0].stair &&
      stairPosition(plans[0].stair, at.x / 2 - 5, at.z / 2 - 4).riding
    ) {
      const lower = { ...plans[0] }
      delete lower.stair
      return record(null, [lower, plans[1]])
    }
    if (tool === 'edges' && !ids.length) {
      anchor = snap(at)
      return paint('끝점을 눌러 벽을 완성해요.')
    }
    if (tool === 'edges' || (tool === 'erase' && ids.length))
      return record(drawWall(p, ids, tool === 'erase'))
    const dist = (id, span = 1) => {
      const { x, z, v } = coords(id)
      return Math.hypot(x + (v ? 0 : span / 2) - at.x, z + (v ? span / 2 : 0) - at.z)
    }
    const nearest = (list, n) => list.slice().sort((a, b) => dist(a, n) - dist(b, n))[0]
    if (tool === 'erase') {
      const id = nearest(p.edges, 1)
      if (id == null || dist(id) > 0.95) return paint('없앨 벽이나 문을 눌러요.')
      const hole = [...p.doors, ...p.windows].find((i) => id === i || id === nextEdge(i))
      return record(hole == null ? drawWall(p, [id], true) : opening(p, hole, null))
    }
    const id = nearest(
      p.edges.filter((i) => p.edges.includes(nextEdge(i))),
      2,
    )
    if (id == null || dist(id, 2) > 1.1) return paint('한 칸 이상 이어진 벽을 눌러요.')
    record(opening(p, id, tool))
  }
  modal.onclick = (e) => {
    const v = e.target.closest('button')?.dataset.plan
    if (!v) return
    start = end = anchor = null
    if (v === 'close') return modal.close()
    if (v === 'save') {
      if (plans[0].stair && !stairFits(plans, plans[0].stair))
        return paint('계단에 벽이 겹치거나 바닥이 없어요. 계단을 옮기거나 지워 주세요.')
      if (!validPlans(plans)) return paint('벽의 수를 줄여 주세요.')
      modal.close()
      apply(plans, level)
      return
    }
    if (v === 'undo') return undo(history, future)
    if (v === 'redo') return undo(future, history)
    if (v === 'clear') {
      const both = [...plans]
      both[level] = blank()
      both[0] = { ...both[0] }
      delete both[0].stair
      return record(null, both)
    }
    if (v === 'copy') {
      const p = structuredClone(plans[0])
      delete p.stair
      return record(p)
    }
    if (v === 'stair') level = 0
    if (v === '1' && tool === 'stair') tool = 'edges'
    if (v === '0' || v === '1') level = Number(v)
    else tool = v
    paint()
  }
  modal.onclose = () => modal.remove()
  modal.showModal()
  paint()
}
