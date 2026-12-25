// The Korean house: its roofs, its paper doors and windows, and what stands in and around it.
import { glow, pi } from './shapes.js'
export const timber = '#86603f'
const paper = '#fbf4e2',
  plaster = '#f3ece0',
  tile = '#4b525d',
  stone = '#b7afa2',
  iron = '#2f3336',
  brass = '#c99a3f',
  onggi = ['#5f3825', '#6f4329', '#7d4c2e'],
  bands = ['#c9473f', '#e6b23c', '#4f8f63', '#3f68a8', '#f4efe4']

// A box laid from one point to another.
function bar(m, color, a, b, wide, tall, up = 0) {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    flat = Math.hypot(dx, dz)
  m.box(
    color,
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2 + up,
    (a[2] + b[2]) / 2,
    wide,
    tall,
    Math.hypot(flat, dy),
    0,
    -Math.atan2(dy, flat),
    Math.atan2(dx, dz),
  )
}
// A roof along x that slopes down on all four sides. With tiles, the upper half of each end is an
// upright gable, a white ridge runs along the top and rafters show under the eaves. Thatch is
// round and tied down with straw rope. An end in `joined` runs into another roof.
export function koreanRoof(m, c, { len, span, rise, joined = [false, false], over = 0.85, thatch }) {
  const half = span / 2 + over,
    gable = thatch ? 0 : 0.5,
    base = -0.02
  const far = joined.map((on) => len / 2 + (on ? 0 : over))
  const near = far.map((l, k) => (joined[k] ? l : Math.max(l * 0.32, l - half * (1 - gable) * 0.95)))
  // How far the roof reaches to either side, from the ridge (t = 0) to the eaves (t = 1).
  const reach = (k, t) =>
    t <= gable ? near[k] : near[k] + ((far[k] - near[k]) * (t - gable)) / (1 - gable)
  const height = (t) =>
    base + rise * (thatch ? 1 - 0.35 * t - 0.65 * t * t : (1 - t) * (0.82 + 0.18 * (1 - t)))
  // The eaves rise a little towards the corners; thatch droops there instead.
  const lift = (t, u) =>
    (thatch ? -0.16 : 0.15) * Math.min(1, (half / 3) ** 2) * t ** 3 * Math.abs(u) ** 4
  const front = (t, u, side) => {
    const k = u < 0 ? 0 : 1
    return [
      (k ? 1 : -1) * reach(k, t) * Math.abs(u),
      height(t) + (joined[k] ? 0 : lift(t, u)),
      side * half * t,
    ]
  }
  const end = (t, u, k) => [(k ? 1 : -1) * reach(k, t), height(t) + lift(t, u), half * t * u]
  const rows = m.simple ? 3 : 6,
    columns = m.simple ? 4 : 10
  const sheet = (at, from) => {
    for (let j = 0; j < rows; j++)
      for (let n = 0; n < columns; n++) {
        const [t0, t1] = [from + ((1 - from) * j) / rows, from + ((1 - from) * (j + 1)) / rows],
          [u0, u1] = [(2 * n) / columns - 1, (2 * (n + 1)) / columns - 1]
        m.face(null, 0, c, [at(t0, u0), at(t1, u0), at(t1, u1), at(t0, u1)], null, true)
      }
  }
  // The edge of the eaves, and the boards below it.
  const thick = thatch ? 0.26 : 0.1
  const under = (at, wall) => {
    for (let n = 0; n < columns; n++) {
      const [a, b] = [at(1, (2 * n) / columns - 1), at(1, (2 * (n + 1)) / columns - 1)]
      const down = ([x, y, z]) => [x, y - thick, z]
      m.face(null, 0, thatch ? '#c79a4c' : c, [a, down(a), down(b), b], null, true)
      m.face(null, 0, '#a57c56', [down(a), wall(a), wall(b), down(b)], null, true)
    }
  }
  const inX = (x) => Math.max(-len / 2, Math.min(len / 2, x)),
    inZ = (z) => Math.max(-span / 2, Math.min(span / 2, z))
  const wall = ([x, , z]) => [inX(x), 0.24, inZ(z)]
  for (const side of [-1, 1]) {
    sheet((t, u) => front(t, u, side), 0)
    under((t, u) => front(t, u, side), wall)
  }
  for (const k of [0, 1]) {
    if (joined[k]) continue
    sheet((t, u) => end(t, u, k), gable)
    under((t, u) => end(t, u, k), wall)
  }
  m.box(timber, 0, 0.12, 0, len + 0.12, 0.26, span + 0.12)
  if (thatch) {
    const rope = '#a9803c'
    if (m.simple) return
    for (const side of [-1, 1]) {
      for (let n = 1; n < 12; n++)
        for (let j = 0; j < 4; j++) {
          const u = n / 6 - 1
          bar(m, rope, front(j / 4, u, side), front((j + 1) / 4, u, side), 0.035, 0.035, 0.02)
        }
      for (const t of [0.35, 0.66, 0.93])
        for (let n = 0; n < 10; n++)
          bar(m, rope, front(t, n / 5 - 1, side), front(t, (n + 1) / 5 - 1, side), 0.035, 0.035, 0.02)
    }
    for (const k of [0, 1])
      if (!joined[k])
        for (const t of [0.35, 0.66, 0.93])
          for (let n = 0; n < 6; n++)
            bar(m, rope, end(t, n / 3 - 1, k), end(t, (n + 1) / 3 - 1, k), 0.035, 0.035, 0.02)
    m.round('#cfa354', (near[1] - near[0]) / 2, height(0) + 0.03, 0, near[0] + near[1] + 0.3, 0.2, 0.4)
    return
  }
  for (const k of [0, 1]) {
    if (joined[k]) continue
    const s = k ? 1 : -1,
      x = s * (near[k] - 0.14)
    // The gable: a plastered triangle between two boards.
    for (let j = 0; j < 4; j++) {
      const [t0, t1] = [(gable * j) / 4, (gable * (j + 1)) / 4]
      const at = (t, side) => [x, height(t), side * half * t]
      m.face(null, 0, '#e9dcc6', [at(t0, -1), at(t1, -1), at(t1, 1), at(t0, 1)], null, true)
    }
    for (const side of [-1, 1]) {
      const top = [s * near[k], height(0), 0],
        foot = [s * near[k], height(gable), side * half * gable],
        corner = front(1, s, side)
      bar(m, timber, top, foot, 0.07, 0.24, -0.1)
      // Ridges run down the edge of the gable and out to the corner.
      const mid = front(0.76, s, side)
      for (const [a, b] of [
        [top, foot],
        [foot, mid],
        [mid, corner],
      ]) {
        bar(m, plaster, a, b, 0.17, 0.12, 0.09)
        bar(m, c, a, b, 0.24, 0.09, 0.18)
      }
    }
  }
  // The main ridge, its ends only a little higher than the middle.
  const n = 8,
    whole = near[0] + near[1]
  for (let j = 0; j < n; j++) {
    const at = (q) => {
      const u = 2 * q - 1
      return [-near[0] + whole * q, height(0) + (joined[u < 0 ? 0 : 1] ? 0 : 0.1 * u ** 4), 0]
    }
    const [a, b] = [at(j / n), at((j + 1) / n)]
    bar(m, plaster, a, b, 0.22, 0.2, 0.1)
    bar(m, c, a, b, 0.32, 0.12, 0.25)
  }
  if (m.simple) return
  // Rows of round tiles down the slopes, closed with white plaster at the eaves, and rafters.
  const roll = (from, at) => {
    let a = at(from)
    const steps = from < 0.5 ? 3 : 2
    for (let j = 1; j <= steps; j++) {
      const b = at(from + ((1 - from) * j) / steps)
      bar(m, c, a, b, 0.13, 0.09, 0.035)
      a = b
    }
    m.ball(plaster, a[0], a[1] + 0.005, a[2], 0.15, 0.15, 0.15)
  }
  const start = (k, x) =>
    x <= near[k] ? 0.02 : gable + ((1 - gable) * (x - near[k])) / (far[k] - near[k])
  const gap = 0.31
  for (let x = -far[0] + gap / 2; x < far[1]; x += gap) {
    const k = x < 0 ? 0 : 1,
      from = start(k, Math.abs(x))
    if (from > 0.93) continue
    for (const side of [-1, 1]) {
      const at = (t) => front(t, ((k ? 1 : -1) * Math.abs(x)) / reach(k, t), side)
      roll(from, at)
      const tip = at(0.97)
      bar(m, '#b98a5f', wall(tip), [tip[0], tip[1] - 0.15, tip[2]], 0.1, 0.1)
    }
  }
  for (const k of [0, 1]) {
    if (joined[k]) continue
    for (let z = -half + gap / 2; z < half; z += gap) {
      const from = Math.max(gable, Math.abs(z) / half)
      if (from > 0.93) continue
      const at = (t) => end(t, z / (half * t), k)
      roll(from, at)
      const tip = at(0.97)
      bar(m, '#b98a5f', wall(tip), [tip[0], tip[1] - 0.15, tip[2]], 0.1, 0.1)
    }
  }
}
// White paper behind a lattice of thin sticks: upright ones all over, level ones in three bands.
export function lattice(m, c, x, y, z, w, h, bare = false) {
  m.box(paper, x, y, z, w, h, 0.024)
  if (bare) return
  const n = Math.max(2, Math.round(w / 0.105))
  for (let j = 1; j < n; j++) m.box(c, x + w * (j / n - 0.5), y, z, 0.016, h, 0.05)
  for (const middle of [-0.42, 0, 0.42])
    for (const d of m.simple ? [0] : [-1, 0, 1])
      m.box(c, x, y + (middle + d * 0.045) * h, z, w, 0.016, 0.052)
}
// One leaf of a door: 2 is the gate of planks, 3 the paper door.
export function koreanLeaf(m, i, c, w, h) {
  if (i === 3) {
    for (const side of [-1, 1]) {
      const x = (side * w) / 4,
        half = w / 2 - 0.012
      m.box(c, x, 0.27, 0.11, half, 0.54, 0.07)
      m.box(c, x, h - 0.045, 0.11, half, 0.09, 0.1)
      m.box(c, x, 0.55, 0.11, half, 0.08, 0.1)
      for (const a of [-1, 1]) m.box(c, x + a * (half / 2 - 0.035), h / 2, 0.11, 0.07, h, 0.1)
      lattice(m, c, x, (h + 0.5) / 2, 0.11, half - 0.14, h - 0.68)
      for (const z of [0.04, 0.18]) m.shape('ring', iron, side * 0.05, 1.02, z, 0.1, 0.1, 0.3)
    }
    return
  }
  const planks = 6
  for (let j = 0; j < planks; j++)
    m.box(c, w * ((j + 0.5) / planks - 0.5), h / 2, 0.11, w / planks - 0.012, h, 0.09)
  m.box('#3b2a1e', 0, h / 2, 0.11, w - 0.01, h - 0.01, 0.06)
  for (const y of [0.32, h - 0.3]) {
    for (const z of [0.04, 0.18]) m.box(c, 0, y, z, w - 0.04, 0.13, 0.06)
    for (let j = 0; j < planks; j++)
      m.ball(iron, w * ((j + 0.5) / planks - 0.5), y, 0.215, 0.06, 0.06, 0.04)
  }
  for (const side of [-1, 1]) {
    m.cyl(iron, side * 0.13, 1.06, 0.165, 0.15, 0.03, 0.15, 0, pi / 2)
    m.shape('ring', iron, side * 0.13, 1, 0.2, 0.14, 0.14, 0.35)
  }
}
// One leaf of paper and sticks over a low panel, `x` its middle, standing on y = 0.
export function paperLeaf(m, c, x, w, h) {
  const panel = Math.min(0.34, h * 0.4)
  m.box(c, x, panel / 2, 0, w - 0.01, panel, 0.035)
  m.box(c, x, panel / 2, 0, w - 0.16, panel - 0.14, 0.05)
  for (const y of [0.03, panel, h - 0.03]) m.box(c, x, y, 0, w - 0.01, 0.06, 0.065)
  for (const a of [-1, 1]) m.box(c, x + a * (w / 2 - 0.03), h / 2, 0, 0.05, h, 0.065)
  if (h > 1) lattice(m, c, x, (h + panel) / 2, 0, w - 0.1, h - panel - 0.09)
}
// The fixed window that looks just like the door beside it. Drawn round its middle.
export function paperWindow(m, c, width, height, joined, bare) {
  const bar = 0.06,
    ends = joined.map((on) => (on ? 0 : bar)),
    inner = width - ends[0] - ends[1]
  for (const [n, side] of [-1, 1].entries())
    if (!joined[n]) m.box(c, side * (width / 2 - bar / 2), 0, 0, bar, height, 0.2)
  for (const side of [-1, 1]) m.box(c, 0, side * (height / 2 - bar / 2), 0, width, bar, 0.2)
  const middle = (ends[0] - ends[1]) / 2
  m.at(0, -height / 2 + bar, 0, 0, () => {
    if (bare) return m.box(paper, middle, height / 2 - bar, 0, inner, height - 2 * bar, 0.024)
    for (const side of [-1, 1]) paperLeaf(m, c, middle + (side * inner) / 4, inner / 2, height - 2 * bar)
  })
}
// Two paper leaves on a sill as high as the veranda. They open to both sides.
// `pockets` tells on which sides, left and right, the wall goes on for the leaves to slide into.
export function paperDoor(
  m,
  tint,
  { front = false, low = false, step = false, sill = 0.24, pockets = [true, true] },
) {
  const c = tint || '#7a5436',
    top = low ? 0.62 : 2.24
  m.box(c, 0, sill / 2, 0, 1, sill, 0.16)
  m.box(c, 0, sill, 0, 1, 0.05, 0.22)
  for (const side of [-1, 1]) m.box(c, side * 0.47, top / 2, 0, 0.06, top, 0.2)
  if (!low) m.box(c, 0, top - 0.03, 0, 1, 0.07, 0.2)
  if (step) m.round(stone, 0, 0, 0.42, 0.9, 0.2, 0.4)
  const w = 0.435,
    h = top - sill - (low ? 0.03 : 0.1)
  const [left, right] = pockets
  for (const side of [-1, 1]) {
    // Next to a corner both leaves go to the other side, and between two corners one behind the other.
    const free = side < 0 ? left : right,
      other = side < 0 ? right : left
    const way = free ? side * w * 0.9 : other ? -side * w * 1.88 : side < 0 ? w * 0.95 : 0
    m.leaf(
      side * 0.44,
      -side * w,
      way,
      () =>
        m.at(0, sill + 0.03, side * 0.03, 0, () => {
          paperLeaf(m, c, (-side * w) / 2, w, h)
          if (!low)
            for (const a of [-1, 1])
              m.shape('ring', iron, -side * (w - 0.05), 0.72, a * 0.03, 0.1, 0.1, 0.3)
        }),
      { front, ajar: !front, slides: true },
    )
  }
}
// What stands before the Korean wall. x runs along the wall and z away from it. Round posts on
// footing stones lean on the wall, and where there is a deck a second row carries the eaves.
export function wallTimber(m, tint, from, to, { posts, spans, doors, outer, low, deck }) {
  const post = (x, z, y0, y1, size) => {
    m.cyl(stone, x, y0 + 0.05, z, size + 0.17, 0.1, size + 0.17)
    m.cyl(stone, x, y0 + 0.13, z, size + 0.08, 0.09, size + 0.08)
    m.cyl(timber, x, (y0 + 0.16 + y1) / 2, z, size, y1 - y0 - 0.16, size)
  }
  if (!low) {
    for (const x of posts) post(x, 0.1, 0, 2.86, 0.29)
    m.box(timber, (from + to) / 2, 2.46, 0.1, to - from, 0.15, 0.12)
  }
  const top = deck.top,
    front = deck.deep
  for (const [a, b] of spans) {
    const len = b - a,
      n = Math.max(3, Math.round(len / (m.simple ? 0.8 : 0.24)))
    for (let j = 0; j < n; j++)
      m.box(
        j % 2 ? '#bd8f63' : '#c99c6f',
        a + ((j + 0.5) / n) * len,
        top - 0.03,
        (front + 0.07) / 2,
        len / n - 0.008,
        0.06,
        front - 0.1,
      )
    m.box(timber, (a + b) / 2, top - 0.07, front - 0.02, len, 0.18, 0.1)
    m.box('#3d3027', (a + b) / 2, top / 2 - 0.05, 0.2, len - 0.1, top - 0.1, 0.05)
    // Under the eaves a post stands on every second footing, never in front of a door.
    const count = Math.max(1, Math.round(len / 1.9))
    for (let j = 0; j <= count; j++) {
      let x = a + 0.1 + ((len - 0.2) * j) / count
      const door = doors.find((d) => Math.abs(d - x) < 0.78)
      if (door !== undefined) x = door + (x < door ? -0.78 : 0.78)
      if (x < a + 0.05 || x > b - 0.05) continue
      if (outer && !low) post(x, front - 0.16, 0, 2.84, 0.26)
      else {
        m.cyl(stone, x, 0.06, front - 0.1, 0.34, 0.12, 0.34)
        m.box(timber, x, top / 2, front - 0.1, 0.16, top - 0.1, 0.16)
      }
    }
    if (outer && !low) m.box(timber, (a + b) / 2, 2.84, front - 0.16, len, 0.17, 0.15)
  }
  // A stone to step up from, with a pair of rubber shoes.
  for (const x of doors) {
    if (!spans.some(([a, b]) => x > a && x < b)) continue
    m.round(stone, x, 0.15, front + 0.2, 1.05, 0.3, 0.38)
    for (const a of [-0.08, 0.08]) {
      m.ball('#f8f6f0', x + a, 0.33, front + 0.2, 0.12, 0.1, 0.27)
      m.ball('#5a6b86', x + a, 0.355, front + 0.235, 0.07, 0.07, 0.13)
    }
  }
}
// A jar for soy sauce and pepper paste, with its lid.
function jar(m, x, z, size, y = 0, c = onggi[1]) {
  m.cyl(c, x, y + 0.07 * size, z, 0.5 * size, 0.14 * size, 0.5 * size)
  m.shape('soft', c, x, y + 0.42 * size, z, 0.86 * size, 0.84 * size, 0.86 * size)
  m.cyl(c, x, y + 0.8 * size, z, 0.56 * size, 0.1 * size, 0.56 * size)
  m.cyl(onggi[0], x, y + 0.88 * size, z, 0.64 * size, 0.07 * size, 0.64 * size)
  m.ball(onggi[0], x, y + 0.94 * size, z, 0.14 * size, 0.09 * size, 0.14 * size)
}
export function potPlant(m, tint) {
  jar(m, 0, 0, 0.62, 0, tint || onggi[1])
  m.cyl('#5b4632', 0, 0.56, 0, 0.33, 0.05, 0.33)
  for (let j = 0; j < 7; j++)
    m.at(0, 0, 0, (j * 2 * pi) / 7, () =>
      m.ball(j % 2 ? '#5c9a55' : '#79b25d', 0.17, 0.72, 0, 0.3, 0.12, 0.17, 0.7),
    )
  m.ball('#f7b4c2', 0, 0.86, 0, 0.17, 0.15, 0.17)
}
// A yard wall of stones and earth under a little roof of tiles.
export function tiledWall(m, tint, width = 1.8) {
  m.box(tint || '#d9c3a0', 0, 0.5, 0, width, 0.9, 0.26)
  const list = ['#a39b8f', '#b8b0a3', '#8f887d']
  for (let j = 0; j < 4; j++)
    for (let n = 0; n < 5; n++) {
      const x = ((n + 0.5 + (j % 2 ? 0.22 : -0.1)) / 5 - 0.5) * width * 0.94
      m.round(list[(j + n) % 3], x, 0.12 + j * 0.215, 0, width / 6.4, 0.15, 0.31)
    }
  m.box(timber, 0, 0.99, 0, width, 0.07, 0.36)
  for (const side of [-1, 1]) m.box(tile, 0, 1.08, side * 0.13, width, 0.06, 0.34, 0, side * 0.5)
  for (let n = 0; n < 9; n++)
    for (const side of [-1, 1]) {
      const x = ((n + 0.5) / 9 - 0.5) * width
      m.box('#5d6570', x, 1.115, side * 0.14, 0.075, 0.06, 0.34, 0, side * 0.5)
      m.ball(plaster, x, 1.035, side * 0.292, 0.085, 0.085, 0.05)
    }
  m.box(plaster, 0, 1.18, 0, width, 0.07, 0.12)
  m.box(tile, 0, 1.24, 0, width, 0.07, 0.17)
}
export function tallGate(m, tint) {
  const c = tint || timber
  for (const side of [-1, 1]) {
    m.box(stone, side * 0.92, 0.07, 0, 0.32, 0.14, 0.32)
    m.box(timber, side * 0.92, 1.15, 0, 0.19, 2.2, 0.19)
    m.leaf(side * 0.83, side * -0.82, side * pi * 0.46, () => {
      for (let j = 0; j < 4; j++) m.box(c, side * -(0.1 + j * 0.205), 0.98, 0, 0.196, 1.8, 0.06)
      for (const y of [0.36, 1.6]) m.box(c, side * -0.41, y, 0.045, 0.8, 0.12, 0.04)
      m.shape('ring', iron, side * -0.7, 1, 0.05, 0.13, 0.13, 0.35)
    })
  }
  m.box(timber, 0, 2, 0, 2.02, 0.16, 0.2)
  m.box(plaster, 0, 2.13, 0, 1.8, 0.14, 0.12)
  m.at(0, 2.22, 0, 0, () => koreanRoof(m, tile, { len: 1.9, span: 0.5, rise: 0.52, over: 0.42 }))
}
export function pavilion(m, tint) {
  const size = 2.1
  m.box(stone, 0, 0.05, 0, size + 0.5, 0.1, size + 0.5)
  for (let j = 0; j < 9; j++)
    m.box(j % 2 ? '#b98a5f' : '#c79a6c', 0, 0.4, ((j + 0.5) / 9 - 0.5) * size, size, 0.09, size / 9)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      m.cyl(timber, x * (size / 2 - 0.08), 1.2, z * (size / 2 - 0.08), 0.17, 2.3, 0.17)
      m.cyl(stone, x * (size / 2 - 0.08), 0.13, z * (size / 2 - 0.08), 0.28, 0.14, 0.28)
    }
  // Low railings, open at the front.
  for (const [x, z, w, d] of [
    [0, -1, size, 0.06],
    [-1, 0, 0.06, size],
    [1, 0, 0.06, size],
  ]) {
    for (const y of [0.55, 0.82]) m.box(timber, (x * size) / 2, y, (z * size) / 2, w, 0.06, d)
    for (let j = 0; j < 7; j++) {
      const u = ((j + 0.5) / 7 - 0.5) * size
      m.box(timber, x ? (x * size) / 2 : u, 0.68, z ? (z * size) / 2 : u, 0.05, 0.24, 0.05)
    }
  }
  m.at(0, 2.34, 0, 0, () =>
    koreanRoof(m, tint || tile, { len: size, span: size, rise: 0.95, over: 0.55 }),
  )
}
export function koreanModel(m, i, tint) {
  const legs = (c, x, z, h, size = 0.09) => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(c, a * x, h / 2, b * z, size, h, size)
  }
  const deck = (w, d, y, n) => {
    for (let j = 0; j < n; j++)
      m.box(
        tint || (j % 2 ? '#b98a5f' : '#c99c6f'),
        ((j + 0.5) / n - 0.5) * w,
        y,
        0,
        w / n - 0.012,
        0.06,
        d,
      )
  }
  switch (i) {
    case 0:
      deck(1.9, 1.3, 0.43, 9)
      legs(timber, 0.84, 0.54, 0.4, 0.11)
      for (const z of [-0.6, 0.6]) m.box(timber, 0, 0.36, z, 1.86, 0.1, 0.07)
      break
    case 1:
      deck(2.4, 0.72, 0.43, 11)
      for (const z of [-0.31, 0.31]) m.box(timber, 0, 0.35, z, 2.36, 0.11, 0.09)
      for (const x of [-1.1, 0, 1.1])
        for (const z of [-0.28, 0.28]) {
          m.box(timber, x, 0.24, z, 0.1, 0.2, 0.1)
          m.round(stone, x, 0.07, z, 0.2, 0.14, 0.2)
        }
      // The stone to step up from, with a pair of rubber shoes.
      m.round(stone, 0, 0.09, 0.62, 0.95, 0.18, 0.36)
      for (const x of [-0.08, 0.08]) {
        m.ball('#f8f6f0', x, 0.21, 0.62, 0.12, 0.1, 0.28)
        m.ball('#5a6b86', x, 0.235, 0.655, 0.07, 0.07, 0.13)
      }
      break
    case 2:
      m.round(stone, 0, 0.08, 0, 1.75, 0.16, 1.15)
      for (const [x, z, size, k] of [
        [-0.52, -0.22, 0.78, 0],
        [0.1, -0.26, 0.9, 1],
        [0.62, -0.2, 0.62, 2],
        [-0.24, 0.3, 0.5, 2],
        [0.3, 0.32, 0.44, 0],
        [-0.64, 0.33, 0.36, 1],
      ])
        jar(m, x, z, size, 0.16, tint || onggi[k])
      break
    case 3:
      m.round(tint || '#c8a27a', 0, 0.34, 0, 1.25, 0.68, 0.95)
      m.box('#2c221c', -0.05, 0.22, 0.47, 0.4, 0.36, 0.04)
      for (const [x, h] of [
        [-0.14, 0.24],
        [-0.03, 0.32],
        [0.08, 0.2],
      ])
        m.shape('cone', x < -0.1 ? '#ef7a33' : '#ffc14d', x, 0.06 + h / 2, 0.5, 0.13, h, 0.07)
      m.cyl(iron, -0.05, 0.7, 0, 0.8, 0.07, 0.8)
      m.ball(iron, -0.05, 0.74, 0, 0.74, 0.3, 0.74)
      m.ball(iron, -0.05, 0.9, 0, 0.12, 0.09, 0.12)
      m.box('#b98f69', 0.5, 0.75, -0.3, 0.26, 1.5, 0.26)
      m.box(tile, 0.5, 1.53, -0.3, 0.36, 0.08, 0.36)
      for (const y of [0.08, 0.17]) m.cyl('#8c6242', 0.86, y, 0.2, 0.09, 0.6, 0.09, 0, pi / 2)
      break
    case 4:
      tiledWall(m, tint)
      break
    case 5:
      tallGate(m, tint)
      break
    case 6:
      pavilion(m, tint)
      break
    case 7:
      for (const [x, z, h, r] of [
        [-0.32, 0, 2.3, 0.3],
        [0.05, -0.12, 2.8, -0.2],
        [0.36, 0.08, 2, 0.1],
      ]) {
        m.cyl('#8f6a48', x, h / 2, z, 0.07, h, 0.07)
        m.at(x, h, z, r, () => {
          m.ball(tint || '#a57a50', 0, 0.06, 0, 0.42, 0.14, 0.15)
          m.box(tint || '#a57a50', 0.18, 0.13, 0, 0.06, 0.18, 0.06, -0.3)
          m.ball(tint || '#a57a50', 0.23, 0.23, 0, 0.13, 0.1, 0.1)
          m.shape('cone', '#6e4d33', 0.32, 0.225, 0, 0.05, 0.11, 0.05, -pi / 2)
        })
      }
      for (let j = 0; j < 6; j++)
        m.at(0, 0, 0, j * 1.05, () => m.round(stone, 0.48, 0.07, 0, 0.3, 0.16, 0.24))
      break
    case 8: {
      const c = tint || '#6e3f2a'
      m.cyl(c, 0, 0.36, 0, 0.78, 0.05, 0.78)
      m.shape('ring', c, 0, 0.395, 0, 0.76, 0.76, 0.6, 0, pi / 2)
      for (let j = 0; j < 4; j++)
        m.at(0, 0, 0, pi / 4 + (j * pi) / 2, () => {
          m.box(c, 0.3, 0.25, 0, 0.07, 0.22, 0.09, 0.3)
          m.box(c, 0.3, 0.09, 0, 0.055, 0.19, 0.07, -0.3)
        })
      m.cyl(c, 0, 0.1, 0, 0.5, 0.03, 0.5)
      break
    }
    case 9:
      m.round(tint || '#3f5f95', 0, 0.06, 0, 0.62, 0.12, 0.62)
      m.round('#f4efe4', 0, 0.105, 0, 0.44, 0.05, 0.44)
      for (let j = 0; j < 4; j++)
        m.at(0, 0.135, 0, (j * pi) / 2, () => m.ball('#e58a9a', 0.07, 0, 0, 0.12, 0.02, 0.09))
      m.ball('#e6b23c', 0, 0.14, 0, 0.06, 0.025, 0.06)
      break
    case 10:
      m.round('#f4efe4', 0, 0.08, 0, 1.24, 0.16, 2)
      m.round(tint || '#c95a62', 0, 0.17, 0.28, 1.34, 0.14, 1.42)
      m.round('#f8f4ea', 0, 0.2, -0.37, 1.35, 0.12, 0.26)
      for (let j = 0; j < 5; j++) m.box(bands[j], 0, 0.236, -0.12 + j * 0.075, 1.3, 0.022, 0.075)
      m.cyl('#f8f4ea', 0, 0.25, -0.76, 0.22, 0.62, 0.22, pi / 2)
      for (const side of [-1, 1]) m.cyl('#3f68a8', side * 0.32, 0.25, -0.76, 0.23, 0.05, 0.23, pi / 2)
      break
    case 11: {
      const c = tint || '#7c4a2d'
      m.box(c, 0, 0.45, 0, 1.05, 0.74, 0.48)
      m.box(c, 0, 0.84, 0, 1.13, 0.05, 0.53)
      legs(c, 0.47, 0.19, 0.09, 0.1)
      m.box('#3b2417', 0, 0.55, 0.243, 1.04, 0.012, 0.006)
      m.cyl(brass, 0, 0.58, 0.245, 0.26, 0.015, 0.26, 0, pi / 2)
      m.box('#8f6a26', 0, 0.57, 0.262, 0.07, 0.13, 0.03)
      for (const x of [-0.36, 0.36]) {
        m.box(brass, x, 0.55, 0.246, 0.09, 0.24, 0.012)
        m.shape('ring', brass, x, 0.28, 0.26, 0.13, 0.13, 0.3)
      }
      for (const x of [-0.49, 0.49])
        for (const y of [0.12, 0.78]) m.box(brass, x, y, 0.246, 0.07, 0.07, 0.012)
      break
    }
    case 12: {
      const c = tint || '#6b4630'
      for (const x of [-0.27, 0.27])
        for (const z of [-0.17, 0.17]) m.box(c, x, 0.8, z, 0.045, 1.6, 0.045)
      for (const y of [0.12, 0.5, 0.88, 1.24, 1.59]) m.box(c, 0, y, 0, 0.6, 0.035, 0.4)
      m.box(c, 0, 0.31, 0, 0.54, 0.36, 0.34)
      m.ball(brass, 0, 0.32, 0.18, 0.05, 0.05, 0.03)
      m.shape('soft', '#f5f2ea', 0.02, 1.02, 0, 0.23, 0.24, 0.23)
      m.shape('soft', '#9fb8a3', 0.1, 1.33, 0, 0.13, 0.15, 0.13)
      m.cyl('#9fb8a3', 0.1, 1.42, 0, 0.05, 0.1, 0.05)
      for (let j = 0; j < 4; j++)
        m.box(
          ['#3f5f95', '#e8dcc0', '#a34d43', '#e8dcc0'][j],
          -0.03,
          0.54 + j * 0.05,
          0,
          0.32,
          0.045,
          0.23,
        )
      break
    }
    case 13:
      // A folding screen with one ink landscape running over its panels.
      for (let j = 0; j < 6; j++)
        m.at((j - 2.5) * 0.36, 0, 0, j % 2 ? 0.32 : -0.32, () => {
          m.box(tint || '#2f4468', 0, 0.78, 0, 0.375, 1.5, 0.035)
          m.box(paper, 0, 0.84, 0.02, 0.31, 1.16, 0.006)
          const h = [0.34, 0.52, 0.68, 0.5, 0.62, 0.36][j]
          m.shape('cone', '#8fa3a6', 0.02, 0.4 + h / 2, 0.024, 0.29, h, 0.006)
          m.shape('cone', '#54706f', -0.05, 0.34 + h * 0.3, 0.028, 0.2, h * 0.6, 0.006)
          m.box('#c5d6d6', 0, 0.31, 0.026, 0.3, 0.07, 0.006)
          if (j === 1) m.ball('#d9584a', 0, 1.2, 0.024, 0.11, 0.11, 0.008)
          if (j > 2) m.ball('#54706f', 0.02, 0.44, 0.03, 0.13, 0.07, 0.008)
        })
      break
    case 14: {
      const c = tint || '#f8f6ef'
      m.cyl(c, 0, 0.03, 0, 0.19, 0.06, 0.19)
      m.shape('soft', c, 0, 0.23, 0, 0.45, 0.43, 0.45)
      m.cyl(c, 0, 0.43, 0, 0.2, 0.05, 0.2)
      m.cyl('#cfcabd', 0, 0.457, 0, 0.16, 0.006, 0.16)
      break
    }
    case 15:
      paperLamp(m, tint, 0.3, 0.52)
  }
}
// A lamp of paper on a wooden frame.
export function paperLamp(m, tint, w, h, y = 0, unit = 1) {
  const c = tint || timber,
    bit = 0.026 * unit
  m.shape('lamp', '#fff0c4', 0, y + h / 2 + bit, 0, w - bit, h, w - bit)
  glow(m, 0, y + h / 2, 0, w * 3)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) m.box(c, (x * w) / 2, y + h / 2 + bit, (z * w) / 2, bit, h + 3 * bit, bit)
  for (const at of [bit, h * 0.34, h + bit])
    for (const side of [-1, 1]) {
      m.box(c, 0, y + at, (side * w) / 2, w, bit * 0.85, bit * 0.85)
      m.box(c, (side * w) / 2, y + at, 0, bit * 0.85, bit * 0.85, w)
    }
}
