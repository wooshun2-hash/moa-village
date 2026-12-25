import { pi, wood, dark, white } from './shapes.js'
import { roofWings } from './plan.js'
export const roofs = [
  '#db5132',
  '#e9dfce',
  '#449ace',
  '#404960',
  '#e8a542',
  '#487767',
  '#ab6c3e',
  '#8761ac',
  '#dcd9d1',
]
const rises = [2.06, 0, 1.03, 1.67, 1.42, 3.05, 1.94, 2.62]
export function attic(m, y, z) {
  m.shape('disk', dark, 0, y, z, 0.94, 0.12, 0.94, 0, pi / 2)
  m.shape('disk', '#69bcd6', 0, y, z + 0.075, 0.78, 0.12, 0.78, 0, pi / 2)
  m.shape('ring', white, 0, y, z + 0.15, 0.92, 0.92, 0.92)
  m.box(white, 0, y, z + 0.15, 0.075, 0.77, 0.05)
  m.box(white, 0, y, z + 0.15, 0.77, 0.075, 0.05)
}
// The roof of the plain house, 6 by 4.5.
export function roof(m, i, tint) {
  const c = tint || roofs[i]
  if (i === 8) {
    // A plain flat roof with a low wall round it.
    m.box('#b5b2a9', 0, 0.2, 0, 6.2, 0.1, 4.7)
    for (const side of [-1, 1]) {
      m.box('#f1e9d8', 0, 0.3, side * 2.35, 6.4, 0.6, 0.18)
      m.box('#f1e9d8', side * 3.11, 0.3, 0, 0.18, 0.6, 4.7)
      m.box(c, 0, 0.63, side * 2.35, 6.48, 0.08, 0.26)
      m.box(c, side * 3.11, 0.63, 0, 0.26, 0.08, 4.7)
    }
    return
  }
  if (i !== 1) return pitched(m, i, tint, { len: 6, span: 4.5, main: true })
  m.box('#343e41', 0, 0.02, 0, 6.65, 0.24, 5.25)
  m.box(c, 0, 0.24, 0, 6.83, 0.28, 5.42)
  for (const side of [-1, 1]) {
    m.box(c, 0, 0.53, side * 2.54, 6.58, 0.36, 0.16)
    m.box(c, side * 3.22, 0.53, 0, 0.16, 0.36, 5.22)
  }
  // Timber roof deck with a shady pergola and planted parapet.
  for (let j = 0; j < 16; j++)
    m.box(j % 2 ? '#cf9462' : '#e5ac74', -0.98, 0.41, (j - 7.5) * 0.235, 3.11, 0.055, 0.225)
  for (const x of [-2.58, 0.61])
    for (const z of [-1.86, 1.22]) m.box('#454649', x, 1.23, z, 0.106, 1.65, 0.106)
  for (const x of [-2.58, 0.61]) m.box('#313d41', x, 2.06, -0.32, 0.15, 0.17, 3.72)
  for (let j = 0; j < 12; j++) m.box('#af6843', -0.99, 2.17, -1.99 + j * 0.306, 3.64, 0.12, 0.174)
  for (let j = 0; j < 11; j++) {
    const x = -2.5 + j * 0.3
    m.ball(j % 2 ? '#74ac45' : '#4c904b', x, 2.219, -1.92, 0.53, 0.274, 0.48)
    if (j % 3 === 0) m.ball('#ffb089', x, 2.34, -1.87, 0.154, 0.146, 0.154)
  }
  for (const x of [-1.65, -0.38]) {
    m.round('#fff5d5', x, 0.66, -0.8, 1.04, 0.37, 1.06)
    m.round('#f7ecd1', x, 0.94, -1.26, 1.05, 0.74, 0.24)
    m.round('#40b39e', x, 0.99, -1.02, 0.61, 0.4, 0.16)
  }
  m.cyl('#734634', -1, 0.68, 0.44, 0.76, 0.45, 0.76)
  for (let j = 0; j < 9; j++) {
    m.box('#444e50', 2.83, 0.68, -1.86 + j * 0.45, 0.48, 0.48, 0.48)
    m.ball(j % 2 ? '#7fbd4b' : '#568e50', 2.83, 0.99, -1.86 + j * 0.45, 0.64, 0.47, 0.62)
  }
}
// Height of the ridge for a wing this wide. Every wing keeps the pitch of its style.
const ridge = (i, span) => Math.min(rises[i] * 1.12, Math.max(0.45, (rises[i] * span) / 4.5))
// Cover a floor of any outline: one roof per wing, meeting in valleys where the house turns.
export function roofOver(m, i, tint, cells) {
  const wings = roofWings(cells)
  const heights = []
  for (const [n, w] of wings.entries()) {
    const top = w.parent === undefined ? Infinity : heights[w.parent]
    heights.push(Math.min(ridge(i, w.span), top))
    let { x, z, len } = w,
      drop = n * 0.008
    if (w.beside) {
      // Tucked under the eaves next door. Hipped roofs lean away, so reach further in.
      const rise = heights[n]
      drop = Math.min(0.32, (0.55 * rise) / (w.span / 2 + 0.61))
      if ([3, 4, 6].includes(i)) {
        const side = (w.joined[0] ? -1 : 1) * 0.6
        len += 1.2
        if (w.turned) z -= side
        else x += side
      }
    }
    m.at(x, -drop, z, w.turned ? pi / 2 : 0, () =>
      pitched(m, i, tint, { ...w, len, rise: heights[n], main: n === 0 }),
    )
  }
}
// One roof along x. An end marked in `joined` runs into another roof, so it has no gable or overhang.
function pitched(
  m,
  i,
  tint,
  { len, span, rise = ridge(i, span), joined = [false, false], main, busy = [] },
) {
  const c = tint || roofs[i]
  const ends = (out) => {
    const a = -len / 2 - (joined[0] ? 0 : out),
      b = len / 2 + (joined[1] ? 0 : out)
    return [(a + b) / 2, b - a]
  }
  if ([3, 4, 6].includes(i)) {
    const steps = i === 4 ? 10 : 16
    const inset = Math.min(1.15, len * 0.19)
    for (let j = 0; j < steps; j++) {
      const p = j / steps
      const y = 0.15 + rise * (1 - p) ** 1.48
      const [x, w] = ends(-inset + p * (inset + 0.95)),
        d = 0.58 + p * (span + 1.41)
      m.round(c, x, y, 0, w, i === 4 ? 0.59 : 0.29, d)
      if (i === 3 && !m.simple) {
        const count = Math.round(w / 0.32)
        for (const side of [-1, 1])
          for (let n = 0; n < count; n++)
            m.cyl(
              '#566077',
              x + ((n + 0.5) / count - 0.5) * w,
              y + 0.12,
              side * (d / 2 - 0.08),
              0.095,
              0.36,
              0.095,
              0,
              pi / 2 + side * 0.42,
            )
      }
    }
    const [x, w] = ends(0.75)
    const edge = (0.58 + ((steps - 1) / steps) * (span + 1.41)) / 2
    const along = (gap, draw) => {
      const count = Math.floor(w / gap)
      for (let n = 0; n < count; n++)
        for (const side of [-1, 1]) draw(x + (n - (count - 1) / 2) * gap, side)
    }
    if (i === 4 && !m.simple)
      along(0.29, (u, side) => {
        m.box('#c68a3b', u, 0.232, side * (edge + 0.005), 0.048, 0.38, 0.04)
        m.ball('#f4c66b', u, 0.074, side * (edge - 0.03), 0.277, 0.267, 0.192)
      })
    if (i === 3) {
      if (!m.simple)
        along(0.306, (u, side) =>
          m.cyl('#65728a', u, 0.256, side * (edge + 0.03), 0.176, 0.163, 0.176, 0, pi / 2),
        )
      for (const [k, side] of [-1, 1].entries())
        if (!joined[k])
          m.round(
            '#363d53',
            side * (len / 2 - inset + 0.24),
            rise + 0.382,
            0,
            0.48,
            0.28,
            0.485,
            side * 0.39,
          )
    }
    const [top, width] = ends(0.25 - inset)
    m.round(i === 3 ? '#343c52' : c, top, rise + 0.28, 0, width, 0.34, 0.47)
    return
  }
  const half = span / 2 + 0.61
  const theta = Math.atan(rise / half),
    slope = Math.hypot(rise, half)
  // The gable walls, stepped finely enough to pass for a slope behind the boards.
  const [fillX, fill] = ends(0.02)
  for (let j = 0; j < 26; j++)
    m.box(
      i === 5 ? wood : white,
      fillX,
      (rise * (j + 0.5)) / 26,
      0,
      fill,
      rise / 26 + 0.012,
      Math.min(span + 0.1, 2 * half * (1 - j / 26)),
    )
  const [x, w] = ends(0.5)
  for (const [k, side] of [-1, 1].entries())
    if (!joined[k] && rise > 1.45)
      m.at(side * (len / 2 + 0.04), 0, 0, (side * pi) / 2, () => attic(m, 0.65, 0))
  for (const side of [-1, 1])
    m.at(0, 0, 0, side === 1 ? 0 : pi, () => {
      const X = x * side
      m.box(dark, X, rise / 2, half / 2, w, 0.23, slope, 0, theta)
      m.box(c, X, rise / 2 + 0.13, half / 2, w + 0.03, 0.18, slope + 0.12, 0, theta)
      if (i === 2) {
        const count = Math.round(w / 0.21)
        for (let j = 0; j < count; j++)
          m.box(
            '#83c2dd',
            X + ((j + 0.5) / count - 0.5) * w,
            rise / 2 + 0.24,
            half / 2,
            0.07,
            0.09,
            slope,
            0,
            theta,
          )
      } else if (!m.simple) {
        const rows = Math.max(3, Math.round(slope / 0.39)),
          count = Math.max(1, Math.round(w / 0.47)),
          size = w / count
        for (let j = 0; j < rows; j++) {
          const p = (j + 0.5) / rows
          for (let k = 0; k < count; k++) {
            let color = c
            if (!tint && i === 0)
              color = ['#ed6941', '#e75d32', '#e96036', '#d9502b', '#f47744'][Math.floor(m.rand() * 5)]
            m.round(
              color,
              X + (k + 0.5 - count / 2) * size,
              rise * (1 - p) + 0.26,
              half * p,
              size + 0.007,
              0.19,
              slope / rows + 0.092,
              0,
              theta - 0.115,
            )
          }
        }
      }
      m.box(wood, X, 0.01, half, w + 0.1, 0.18, 0.19)
      for (const [k, end] of [-1, 1].entries())
        if (!joined[k])
          m.box(
            white,
            end * side * (len / 2 + 0.54),
            rise / 2 + 0.07,
            half / 2,
            0.135,
            0.255,
            slope + 0.23,
            0,
            theta,
          )
    })
  m.round(c, x, rise + 0.29, 0, w + 0.12, 0.29, 0.39)
  if (!main || ![0, 5, 7].includes(i)) return
  m.at(-len * 0.34, 0, Math.min(0.61, span * 0.14) * -1, 0, () => {
    m.box('#c15736', 0, rise + 0.23, 0, 0.74, 1.75, 0.7)
    for (let k = 0; k < 5; k++)
      m.box('#f6925c', k % 2 ? 0.17 : -0.17, rise - 0.23 + k * 0.26, 0.355, 0.31, 0.135, 0.04)
    m.round(dark, 0, rise + 1.14, 0, 0.92, 0.25, 0.87)
    m.round('#ffc58c', 0, rise + 1.23, 0, 0.98, 0.17, 0.93)
    m.box('#6d3928', 0, rise + 1.32, 0, 0.62, 0.04, 0.58)
  })
  // A dormer wants a big slope with nothing built against it.
  if (len < 4.5 || span < 3.4) return
  for (const side of [1, -1]) {
    if (busy.some((b) => b.side === side && Math.abs(b.x) < b.w / 2 + 1.6)) continue
    m.at(0.18 * side, 0, side * (half - 1.06), side === 1 ? 0 : pi, () => {
      for (let j = 0; j < 16; j++) m.box(white, 0, 0.26 + j * 0.099, 0, 2.32 - j * 0.148, 0.12, 1.7)
      for (const k of [-1, 1]) m.box(wood, k * 0.68, 1.03, 0.05, 2.37, 0.21, 1.95, -k * 0.84)
      for (const k of [-1, 1]) m.box(c, k * 0.68, 1.17, 0.05, 2.45, 0.18, 1.99, -k * 0.84)
      attic(m, 0.77, 0.85)
    })
    break
  }
}
