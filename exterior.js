import { dark, wood, white, pi, flowers } from './shapes.js'
const ink = '#334142',
  brass = '#d69949',
  cedar = '#bb7041'
const colors = [
  '#e8dfc4',
  '#ca5435',
  '#935632',
  '#4b525d',
  '#189884',
  '#d26b3a',
  '#a56a3e',
  '#355a5d',
  '#f25459',
  '#80a83f',
  '#354752',
  '#975538',
  '#364346',
  '#c4443a',
  '#a77737',
  '#48424b',
]
export function fitting(m, type, i, tint, w = 1.5) {
  const c = tint || colors[i],
    sides = [-1, 1]
  const box = (...args) => m.box(...args)
  if (type === 'porch') {
    const width = 2.04
    for (const a of sides) {
      box(c, a * 0.8, -0.19, 0.34, 0.115, 0.39, 0.11)
      box(wood, a * 0.8, -0.22, 0.48, 0.086, 0.075, 0.86, 0, -0.54)
    }
    if (i === 0) {
      box(ink, 0, -0.05, 0.62, width + 0.08, 0.083, 1.18)
      box(c, 0, 0.04, 0.62, width + 0.14, 0.132, 1.24)
      for (let j = -4; j <= 4; j++) box(cedar, j * 0.206, -0.105, 0.64, 0.166, 0.036, 1.07)
      for (const a of sides) m.cyl('#ffeaa2', a * 0.61, -0.13, 0.89, 0.108, 0.026, 0.108)
    } else if (i === 1) {
      for (const a of sides) {
        box(white, a * 0.51, 0.1, 0.63, 1.18, 0.16, 1.18, -a * 0.371)
        for (let j = 0; j < 5; j++)
          box(c, a * (0.12 + j * 0.219), 0.39 - j * 0.085, 0.63, 0.277, 0.104, 1.25, -a * 0.27)
      }
      box(wood, 0, -0.079, 1.155, 2.11, 0.105, 0.09)
      box(wood, 0, 0.12, 1.155, 0.094, 0.48, 0.09)
    } else if (i === 2) {
      for (const a of sides) box(c, a * 0.85, -0.03, 0.63, 0.105, 0.13, 1.3)
      for (let j = 0; j < 7; j++) box(c, 0, 0.064, 0.155 + j * 0.191, 2.09, 0.1, 0.137)
      for (let j = 0; j < 9; j++)
        m.ball(j % 2 ? '#6ba74b' : '#91bf51', -0.91 + j * 0.218, 0.15, 1.28, 0.35, 0.29, 0.34)
      for (const a of sides)
        for (let j = 0; j < 4; j++)
          m.ball(
            '#589447',
            a * (0.88 + 0.05 * Math.sin(j * 3)),
            0.03 - 0.116 * j,
            1.33,
            0.154,
            0.228,
            0.19,
          )
    } else {
      for (let j = -8; j <= 8; j++) {
        const y = 0.0012 * j * j
        m.cyl(c, j * 0.139, y, 0.68, 0.19, 1.22, 0.19, 0, pi / 2 + 0.18)
        m.cyl('#f3ece0', j * 0.139, y - 0.105, 1.28, 0.15, 0.046, 0.15, 0, pi / 2)
      }
      box('#86603f', 0, -0.14, 1, 2.36, 0.129, 0.093)
    }
  } else if (type === 'awning') {
    const span = w + 0.12
    if (i === 4 || i === 5) {
      for (let j = -4; j <= 4; j++) {
        const x = (j * span) / 9,
          col = i === 4 && j % 2 ? white : c
        box(col, x, -0.096, 0.401, span / 9 + 0.002, 0.066, 0.689, 0, 0.39)
        if (i === 4) m.round(col, x, -0.271, 0.708, span / 9, 0.182, 0.07)
        else box(col, x, -0.26, 0.708, span / 9 + 0.002, 0.112, 0.075)
      }
    } else if (i === 6) {
      for (let j = 0; j < 5; j++) box(c, 0, -j * 0.026, 0.17 + j * 0.127, span, 0.052, 0.099)
      for (const a of sides) box(ink, a * w * 0.41, -0.102, 0.4, 0.05, 0.074, 0.73, 0, 0.2)
    } else {
      box(c, 0, 0, 0.36, span, 0.073, 0.63)
      for (const a of sides) box(ink, a * w * 0.422, 0.14, 0.387, 0.027, 0.029, 0.58, 0, 0.47)
      box(brass, 0, -0.016, 0.68, span, 0.038, 0.029)
    }
  } else if (type === 'ledge') {
    if (i === 8 || i === 9) {
      m.round(i === 8 ? cedar : ink, 0, -0.037, 0.254, w, 0.235, 0.344)
      box(i === 8 ? wood : brass, 0, 0.043, 0.254, w + 0.04, 0.044, 0.376)
      for (let j = -2; j <= 2; j++)
        m.ball(
          i === 9 ? c : '#609447',
          j * w * 0.192,
          i === 9 ? 0.185 : 0.101,
          0.276,
          w * 0.282,
          i === 9 ? 0.43 : 0.22,
          0.342,
        )
      if (i === 8)
        for (let j = -1; j <= 1; j++)
          flowers(m, j * w * 0.29, 0.05, 0.27, m.simple ? 3 : 7, c, 0.24, w * 0.14, 0.11)
    } else {
      box(i === 10 ? white : cedar, 0, -0.046, 0.289, w + 0.14, 0.1, 0.468)
      for (const h of [0.068, 0.579]) box(c, 0, h, 0.505, w + 0.11, 0.05, 0.049)
      for (let j = -4; j <= 4; j++) {
        box(c, (j * w) / 8, 0.316, 0.506, 0.034, 0.543, 0.04)
        if (i === 10 && j % 2 === 0)
          m.shape('ring', brass, (j * w) / 8, 0.312, 0.507, 0.178, 0.208, 0.184)
      }
      for (const a of sides) box(c, (a * w) / 2, 0.578, 0.29, 0.048, 0.05, 0.46)
      if (i === 11) for (let j = -2; j <= 2; j++) box(c, (j * w) / 5, 0.235, 0.504, w / 7, 0.419, 0.055)
    }
  } else {
    box(ink, 0, 0, 0.131, 0.112, 0.284, 0.092)
    box(c, 0, 0.16, 0.236, 0.063, 0.073, 0.24)
    if (i === 12) {
      box(c, 0, 0, 0.218, 0.146, 0.42, 0.139)
      for (const a of sides) box('#fff4ab', 0, a * 0.2, 0.222, 0.147, 0.049, 0.146)
    } else if (i === 13) {
      // Cheongsachorong: red silk above, blue below.
      m.cyl(c, 0, 0.02, 0.324, 0.27, 0.27, 0.27)
      m.cyl('#365f9f', 0, -0.17, 0.324, 0.27, 0.12, 0.27)
      for (const y of [0.165, -0.24]) m.cyl('#86603f', 0, y, 0.324, 0.29, 0.03, 0.29)
      m.cyl('#fff0c4', 0, 0.187, 0.324, 0.14, 0.02, 0.14)
    } else if (i === 14) {
      m.shape('soft', '#fff3b5', 0, -0.021, 0.322, 0.327, 0.327, 0.327)
      m.shape('cone', c, 0, 0.122, 0.322, 0.393, 0.164, 0.393)
    } else {
      box('#ffda82', 0, -0.065, 0.318, 0.19, 0.317, 0.204)
      for (const a of sides) box(c, 0.092 * a, -0.065, 0.421, 0.031, 0.35, 0.034)
      box(c, 0, -0.243, 0.32, 0.242, 0.055, 0.238)
      m.shape('cone', c, 0, 0.16, 0.32, 0.43, 0.155, 0.421)
    }
  }
}
export function entrance(m, h, spacing) {
  if (h.porch >= 0)
    m.tagged('porch', () => m.at(0, 2.5, 0, 0, () => fitting(m, 'porch', h.porch, h.tint.porch)))
  if (h.lantern >= 0)
    m.tagged('lantern', () => {
      for (const a of [-1, 1])
        m.at(a * spacing, 1.79, 0, 0, () => fitting(m, 'lantern', h.lantern, h.tint.lantern))
    })
}
// `at` names one window of the house, such as 0:123. Its trim can be left off.
// A louvred shutter, or a boarded one with two battens.
function shutter(m, c, size, boarded) {
  const w = 0.28,
    height = size + 0.02
  for (const side of [-1, 1]) m.box(c, (side * (w - 0.045)) / 2, 0, 0, 0.045, height, 0.055)
  if (boarded) {
    for (let k = -1; k <= 1; k++) m.box(c, k * 0.066, 0, -0.004, 0.06, height, 0.035)
    for (const k of [-1, 1]) m.box(c, 0, k * size * 0.32, 0.022, w, 0.09, 0.03)
    return
  }
  for (const k of [-1, 0, 1]) m.box(c, 0, (k * (height - 0.06)) / 2, 0, w, 0.06, 0.055)
  const slats = m.simple ? 4 : 14
  for (let k = 0; k < slats; k++)
    m.box(c, 0, ((k + 0.5) / slats - 0.5) * (height - 0.1), 0, w - 0.08, 0.07, 0.014, 0, 0.6)
}
export function windowTrim(m, h, w, y, size, at = '', joined = []) {
  // Large panes stay bare.
  if (h.window > 9) return
  const on = (kind) => h[kind] >= 0 && !h.off?.includes(kind + ':' + at)
  // Shutters belong to the shape of the window.
  if ([0, 5, 6].includes(h.window)) {
    const i = h.window,
      c = h.tint.shutters || h.tint.window || ['#389888', '#744632', '#f4f1e4'][i && i - 4]
    for (const [n, side] of [-1, 1].entries())
      if (!joined[n]) m.at(side * (w / 2 + 0.23), y, 0.115, 0, () => shutter(m, c, size, i === 5))
  }
  if (on('awning'))
    m.tagged('awning:' + at, () =>
      m.at(0, y + size / 2 + 0.106, 0, 0, () => fitting(m, 'awning', h.awning, h.tint.awning, w)),
    )
  if (on('ledge'))
    m.tagged('ledge:' + at, () =>
      m.at(0, y - size / 2, 0, 0, () => fitting(m, 'ledge', h.ledge, h.tint.ledge, w)),
    )
}
