import { pi, wood, white, blue, dark, gold, leaf, flowers, tree, bush } from './shapes.js'

const palette = ['#ffae42', '#649ba5', '#ec735c', '#7b9b7a', '#e5c282', '#a7673d', '#4fbdad', '#f493ac']
const timbers = ['#ae6238', '#353f50', '#815641', '#663e29', '#bf8745', '#71381e', '#c68e52', '#bd726c']
export function object(m, item, tint) {
  const { type, style: s, kind: k } = item
  const c = tint || palette[s],
    frame = timbers[s]
  const w = [1, 0.94, 1.12, 1.08, 0.87, 1.02, 1.16, 0.98][s]
  const h = [1, 0.92, 1.06, 0.75, 0.91, 1.13, 0.9, 1.08][s]
  const count = (s % 4) + 2
  const box = (...a) => m.round(...a)
  function legs(y, width, depth, thick = 0.09) {
    if (s === 1 || s === 6) {
      m.cyl(frame, 0, y / 2, 0, thick * 2, y, thick * 2)
      m.cyl(frame, 0, 0.045, 0, width * 0.88, 0.09, depth * 0.88)
    } else
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          m.box(frame, x * width * 0.42, y / 2, z * depth * 0.41, thick, y, thick, s % 2 ? x * 0.14 : 0)
  }
  function surface(y, width, depth) {
    legs(y, width, depth)
    if (s === 6 || s === 7) m.cyl(c, 0, y, 0, width, 0.14, depth)
    else box(c, 0, y, 0, width, 0.14, depth)
  }
  function railing(width, y) {
    for (const x of [-1, 1]) {
      m.box(frame, (x * width) / 2, y / 2, 0, 0.14, y, 0.16)
      m.ball(c, (x * width) / 2, y + 0.05, 0, 0.24, 0.23, 0.24)
    }
    m.box(frame, 0, y * 0.77, 0, width, 0.12, 0.12)
    m.box(frame, 0, 0.2, 0, width, 0.11, 0.11)
    for (let j = 0; j < count + 2; j++)
      m.box(c, ((j + 0.5) / (count + 2) - 0.5) * width, y * 0.5, 0, 0.12, y * 0.79, 0.08)
  }
  function pot(y, size) {
    m.shape('pot', c, 0, y + size * 0.45, 0, size, size * 0.9, size)
    m.cyl(frame, 0, y + size * 0.86, 0, size + 0.06, 0.09, size + 0.06)
  }
  function books(x, y, z, n) {
    for (let j = 0; j < n; j++) {
      const height = 0.22 + ((s + j) % 3) * 0.052
      m.box(palette[(s + j) % 8], x + j * 0.13, y + height / 2, z, 0.115, height, 0.24)
    }
  }
  m.shadow(0, 0, 0, 1.65 * w, 1.22)
  if (type === 'furniture') {
    m.at(0, 0, 0, 0, () => {
      if (k === 0 || k === 1 || k === 4) {
        const width = (k === 0 ? 2.03 : 0.91) * w
        if (k === 4) {
          surface(0.47 * h, width, 0.73)
          m.at(0, 0.43 * h, -0.3, 0, () => railing(width * 0.9, 0.66 * h))
          return
        }
        legs(0.26, width, 0.96, 0.13)
        box(c, 0, 0.35, 0, width, 0.32, 1)
        box(c, 0, 0.72 * h, -0.39, width, 0.86 * h, 0.29)
        for (const side of [-1, 1])
          box(c, side * (width / 2 - 0.065), 0.55, 0, s % 2 ? 0.18 : 0.24, 0.26 + 0.045 * s, 0.99)
        const n = k === 0 ? (s % 2) + 2 : 1
        for (let j = 0; j < n; j++) {
          const x = (width - 0.28) * ((j + 0.5) / n - 0.5)
          box(c, x, 0.58, 0.1, (width - 0.32) / n, 0.21, 0.72)
          box(s % 2 ? white : c, x, 0.86 * h, -0.19, (width - 0.32) / n, 0.51 * h, 0.22, 0, -0.15)
        }
        if (k === 0 && s === 6) box(c, 0.62, 0.39, 0.71, 0.79, 0.55, 1.05)
        if (k === 0) box(white, -width * 0.26, 0.83, 0.08, 0.46, 0.46, 0.2, 0.33, -0.22)
      } else if ([2, 3, 8, 10, 11].includes(k)) {
        const width = { 2: 1.66, 3: 1.4, 8: 1.9, 10: 0.6, 11: 0.8 }[k] * w
        const y = (k === 3 ? 0.36 : k === 10 ? 0.5 : 0.82) * h
        surface(y, width, k === 10 ? 0.6 : 0.9)
        if (k === 2) {
          books(-0.69, y + 0.08, -0.14, count)
          box(white, 0.26, y + 0.09, 0.12, 0.53, 0.035, 0.33)
        }
        if (k === 11) {
          box(frame, 0, y - 0.19, 0, width, 0.26, 0.76)
          m.ball(gold, 0, y - 0.19, 0.42, 0.12, 0.12, 0.1)
        }
      } else if (k === 5 || k === 21 || k === 22) {
        const width = (k === 22 ? 0.8 : 1.41) * w
        for (let j = 0; j < (k === 21 ? 2 : 1); j++)
          m.at(0, j * 1.24, 0, 0, () => {
            legs(0.3, width, 2, 0.14)
            box(frame, 0, 0.31, 0, width, 0.22, 2.08)
            box(white, 0, 0.51, 0, width, 0.24, 2)
            box(c, 0, 0.63, 0.37, width + 0.035, 0.16, 1.32)
            box(white, 0, 0.69, -0.67, width * 0.75, 0.21, 0.46)
            box(frame, 0, 0.68 * h, -0.98, width + 0.04, 0.75 * h, 0.14)
            if (k === 21)
              for (const a of [-1, 1]) m.box(frame, a * width * 0.49, 0.59, -0.98, 0.1, 1.24, 0.1)
            if (k === 22) box(c, 0, 0.81, -0.64, width, 0.14, 0.87, 0, 0.5)
          })
      } else if (k === 9) {
        surface(0.5, 1.88 * w, 0.71)
        m.at(0, 0.5, -0.29, 0, () => railing(1.77 * w, 0.57 * h))
      } else if ([6, 7, 12, 15].includes(k)) {
        const width = (k === 12 ? 0.93 : 1.45) * w,
          y = 1.96 * h
        box(k === 6 ? frame : c, 0, y / 2, 0, width, y, 0.59)
        if (k === 12)
          for (let j = 0; j < s % 4; j++) m.box(frame, 0, 0.24 + j * 0.28, 0.3, width, 0.035, 0.04)
        if (k === 6 || k === 15) {
          for (let j = 0; j < (k === 6 ? 4 : 2); j++) {
            m.box(dark, 0, (j * y) / 4 + 0.23, 0.304, width - 0.14, y / 4 - 0.09, 0.06)
            if (k === 6) books(-width / 2 + 0.16, (j * y) / 4 + 0.075, 0.38, count + 1)
            else m.cyl(white, 0, (j * y) / 4 + 0.13, 0.38, 0.47, 0.19, 0.43)
            m.box(frame, 0, (j * y) / 4 + 0.03, 0.32, width, 0.055, 0.32)
          }
        }
        if (k === 7 || k === 15)
          for (let a of [-1, 1]) {
            box(
              s % 2 ? white : frame,
              (a * width) / 4,
              k === 15 ? y * 0.74 : y / 2,
              0.32,
              width * 0.46,
              k === 15 ? y * 0.44 : y * 0.92,
              0.08,
            )
            m.ball(gold, a * 0.1, y * 0.58, 0.39, 0.09, 0.09, 0.09)
          }
        if (k === 12) {
          m.box(frame, 0, y * 0.65, 0.3, width, 0.035, 0.04)
          box(white, 0.3, y * 0.52, 0.33, 0.07, 0.36, 0.12)
        }
      } else if (k === 13 || k === 14) {
        box(c, 0, 0.44, 0, 1.39 * w, 0.87, 0.8)
        box(white, 0, 0.91, 0, 1.48 * w, 0.09, 0.9)
        if (k === 13) {
          box(blue, 0, 0.96, 0, 0.95, 0.045, 0.55)
          m.cyl(frame, 0, 1.09, -0.32, 0.08, 0.34, 0.08)
          m.box(frame, 0, 1.25, -0.2, 0.08, 0.08, 0.3)
        } else for (let a of [-1, 1]) m.cyl('#353645', a * 0.34, 0.99, 0, 0.46, 0.09, 0.46)
        for (let j = 0; j < count; j++)
          m.ball(white, (j - (count - 1) / 2) * 0.21, 0.72, 0.42, 0.1, 0.1, 0.1)
      } else if (k === 16 || k === 17 || k === 18) {
        const width = k === 16 ? 1.83 * w : 0.86 * w,
          y = k === 17 ? 0.94 : 0.51
        m.cyl(c, 0, y / 2, 0, width * 0.78, y, 0.75)
        m.shape('pot', white, 0, y, 0, width, 0.38, 0.94)
        m.cyl(blue, 0, y + 0.2, 0, width * 0.84, 0.023, 0.72)
        for (let j = 0; j < count; j++)
          m.box(
            frame,
            ((j - (count - 1) / 2) * width) / (count + 1),
            y - 0.27,
            0.366,
            0.038,
            0.34,
            0.035,
          )
        if (k === 18) box(white, 0, 0.79, -0.41, width, 0.89, 0.28)
        else m.cyl(frame, 0.21, y + 0.29, -0.4, 0.09, 0.32, 0.09)
      } else if (k === 19) {
        box(c, 0, 0.54, 0, w, 1.08, 0.89)
        m.cyl(dark, 0, 0.5, 0.45, 0.71, 0.09, 0.71, 0, pi / 2)
        m.cyl(blue, 0, 0.5, 0.5, 0.53, 0.05, 0.53, 0, pi / 2)
        m.ball(white, 0.29, 0.95, 0.46, 0.14, 0.14, 0.14)
      } else {
        surface(0.48, 1.78 * w, 0.8)
        if (k === 20) {
          box('#242e3d', 0, 1.12, 0, 1.65 * w, 1.03 * h, 0.13)
          box('#54778b', 0, 1.12, 0.075, 1.56 * w, 0.91 * h, 0.025)
        } else {
          m.cyl(frame, 0, 1.22, -0.19, 1.08, 0.15, 1.35, 0, pi / 2)
          m.cyl('#addbec', 0, 1.22, -0.1, 0.94, 0.07, 1.21, 0, pi / 2)
          pot(0.55, 0.32)
        }
      }
    })
  } else if (type === 'garden') {
    if (k === 0) {
      m.at(0, 0, 0, 0, () => tree(m, s, tint), s === 2 ? 0.78 : s === 7 ? 0.85 : 1)
      if (s === 4) m.ball('#fca42e', 0, 2.6, 0, 3.4, 2.78, 3.42)
    }
    if (k === 1 || k === 2) {
      if (k === 1) bush(m, 0, 0, w, tint || leaf)
      else box(frame, 0, 0.16, 0, 1.45 * w, 0.32, 0.58)
      flowers(m, 0, k === 1 ? 0.54 : 0.25, 0, 8 + s, c, 0.28 * h)
    }
    if (k === 3) {
      const col = tint || (s === 0 ? white : frame)
      for (let j = 0; j < 6; j++) {
        const x = (j - 2.5) * 0.296,
          y = 0.83 * h + Math.cos(j * 1.25) * s * 0.017
        box(col, x, y / 2, 0, 0.21, y, 0.13)
        m.shape('cone', col, x, y + 0.057, 0, 0.27, 0.16, 0.19)
      }
      for (let y of [0.24, 0.59]) m.box(col, 0, y, -0.068, 1.85, 0.124, 0.09)
    }
    if (k === 4)
      for (let j = 0; j < 3; j++)
        for (let a = -1; a <= 1; a++)
          box(
            tint || '#a9a194',
            a * 0.55 * w + (j % 2) * 0.12,
            0.145 * h + j * 0.27 * h,
            0,
            0.53 * w,
            0.27 * h,
            0.36,
          )
    if (k === 5) {
      railing(1.81, 1.31 * h)
      box(c, 0, 1.37 * h, 0, 2.2, 0.17, 0.53)
    }
    if (k === 6 || k === 7) {
      m.cyl(frame, 0, 0.12, 0, 2.5 * w, 0.24, 2.1)
      m.cyl('#4cd1dd', 0, 0.25, 0, 2.28 * w, 0.035, 1.9)
      if (k === 7) {
        m.cyl(c, 0, 0.73, 0, 0.32, 1, 0.32)
        m.shape('pot', c, 0, 1, 0, 1.13, 0.29, 1)
        m.ball(blue, 0, 1.35, 0, 0.48, 0.48, 0.48)
      } else flowers(m, 0, 0.25, 0, count, c, 0.21)
    }
    if (k === 8 || k === 10) {
      m.cyl(frame, 0, 1, 0, 0.14, 2, 0.14)
      if (k === 8) box('#ffed8c', 0, 1.91, 0, 0.46 * w, 0.61 * h, 0.45)
      m.shape('cone', c, 0, 2.32, 0, k === 8 ? 0.85 : 2.74 * w, 0.58 * h, k === 8 ? 0.85 : 2.74 * w)
      m.ball(gold, 0, 2.64, 0, 0.17, 0.19, 0.17)
    }
    if (k === 9) {
      m.box(wood, 0, 0.59, 0, 0.14, 1.18, 0.15)
      if (s % 2) m.shape('cone', frame, 0, 1.47, 0, 0.88, 0.36, 0.96)
      box(tint || (s === 0 ? '#ed4e35' : c), 0, 1.14, 0, 0.6 * w, 0.48, 0.64)
      m.box(dark, 0, 1.17, 0.33, 0.37, 0.067, 0.04)
      m.box(white, 0, 1.06, 0.34, 0.27, 0.12, 0.03)
      m.box(gold, 0.34, 1.48, 0, 0.066, 0.42, 0.08)
      m.box('#ef5e35', 0.34, 1.65, 0.11, 0.08, 0.18, 0.24)
    }
    if (k === 11 || k === 14)
      for (let j = 0; j < count; j++)
        m.ball(
          tint || '#b5aaa0',
          Math.sin(j * 2.4) * 0.55,
          k === 11 ? 0.034 : 0.2,
          Math.cos(j * 2.4) * 0.44,
          w,
          k === 11 ? 0.12 : h * 0.86,
          w,
        )
    if (k === 12) {
      box(dark, 0, 0.1, 0, 1.7, 0.21, 1.48)
      for (let j = 0; j < count; j++)
        for (let a = -1; a <= 1; a++) {
          const x = (j - (count - 1) / 2) * 0.29
          m.ball(c, x, 0.26, a * 0.45, 0.25, 0.29, 0.25)
          m.ball(leaf, x, 0.43, a * 0.45, 0.32, 0.18, 0.25)
        }
    }
    if (k === 13)
      for (let j = 0; j < count; j++)
        m.at(
          Math.sin(j * 2) * 0.52,
          0,
          Math.cos(j * 2) * 0.52,
          0,
          () => {
            m.cyl(white, 0, 0.28, 0, 0.24, 0.56, 0.24)
            m.ball(c, 0, 0.58, 0, 0.72, 0.55, 0.72)
            m.ball(white, 0.12, 0.76, 0.19, 0.15, 0.14, 0.15)
          },
          0.62 + j * 0.18,
        )
    if (k === 15) {
      if (s > 2) m.at(0, 0.15, -1, 0, () => railing(2.29, 0.8))
      box(frame, 0, 0.09, 0, 2.8, 0.18, 2.52)
      for (const a of [-1, 1])
        for (const b of [-1, 1]) m.box(frame, a * 1.16, 1.12, b * 1.03, 0.14, 2.24, 0.14)
      m.shape('cone', c, 0, 2.59, 0, 3.95 * w, 1.23 * h, 3.88 * w)
    }
  } else {
    if (k === 0 || k === 7) {
      m.cyl(frame, 0, 0.07, 0, 0.57, 0.13, 0.57)
      if (k === 0) {
        m.cyl(frame, 0, 0.74 * h, 0, 0.07, 1.47 * h, 0.07)
        m.shape(
          s % 3 === 1 ? 'cylinder' : s % 3 === 2 ? 'ball' : 'pot',
          c,
          0,
          1.51 * h,
          0,
          0.78 * w,
          0.57,
          0.78 * w,
          0,
          pi,
        )
        m.ball('#ffed9d', 0, 1.24 * h, 0, 0.21, 0.21, 0.21)
      } else {
        pot(0, 0.87 * w)
        m.cyl(frame, 0, 0.27, 0, 0.89 * w, 0.1, 0.89 * w)
        m.shape('cone', '#ff9827', 0, 1, 0, 0.54, 0.85, 0.54)
      }
    }
    if (k === 1 || k === 3 || k === 6) {
      pot(0, k === 6 ? 0.8 : 0.57)
      if (k === 1)
        for (let j = 0; j < count + 2; j++)
          m.at(0, 0.54, 0, j * 2.4, () =>
            m.ball(j % 2 ? '#58a552' : leaf, 0.19, 0.29, 0, 0.34, 0.99 * h, 0.25, -0.55),
          )
      if (k === 3) flowers(m, 0, 0.42, 0, 8 + s, c, 0.46 * h)
      if (k === 6)
        for (let j = 0; j < count; j++)
          m.cyl(frame, 0, 0.15 + j * 0.088, 0, 0.69 + j * 0.017, 0.033, 0.69 + j * 0.017)
      if (k === 6) m.shape('ring', frame, 0, 0.74, 0, 0.71, 0.68, 0.65)
    }
    if (k === 2) {
      box(c, 0, 0.019, 0, 2.15 * w, 0.04, 1.56)
      for (let j = 0; j < count; j++)
        m.box(white, (j - (count - 1) / 2) * 0.32, 0.045, 0, 0.07, 0.008, 1.56)
    }
    if (k === 4) {
      box(c, 0, 0.18, 0, 0.87 * w, 0.39 * h, 0.76)
      for (let j = 0; j < count; j++)
        m.ball(white, (j - (count - 1) / 2) * 0.13, 0.37 * h, 0, 0.07, 0.06, 0.07)
    }
    if (k === 5) {
      m.ball(c, 0, 0.36, 0, 0.73, 0.75, 0.58)
      m.ball(c, 0, 0.93, 0, 0.86, 0.78, 0.65)
      for (const a of [-1, 1]) {
        m.ball(c, a * 0.33, 1.25, 0, 0.32 * w, 0.34 * h, 0.23)
        m.ball(dark, a * 0.15, 1, 0.29, 0.085, 0.1, 0.08)
        m.ball(c, a * 0.37, 0.35, 0, 0.26, 0.39, 0.26)
      }
      m.ball(white, 0, 0.84, 0.27, 0.36, 0.24, 0.21)
    }
    if (k === 8) {
      box(c, 0, 0.13, 0, 0.8, 0.26, 0.37)
      m.cyl(frame, 0, 0.57, 0, 0.84, 0.23, 0.84, 0, pi / 2)
      m.cyl(white, 0, 0.57, 0.13, 0.72, 0.07, 0.72, 0, pi / 2)
      m.box(dark, 0, 0.67, 0.18, 0.034, 0.29, 0.04, s * 0.37)
    }
    if (k === 9) {
      box(blue, 0, 0.47, 0, 1.28 * w, 0.86, 0.76)
      box(frame, 0, 0.94, 0, 1.35 * w, 0.11, 0.82)
      for (let j = 0; j < count; j++)
        m.ball(c, Math.sin(j * 3.7) * 0.41, 0.34 + j * 0.1, 0.39, 0.26, 0.16, 0.09)
    }
    if (k === 10)
      for (let j = 0; j < count; j++)
        m.box(j % 2 ? c : frame, 0, 0.06 + 0.124 * j, 0, 0.66, 0.12, 0.46, 0, 0, j * 0.2)
    if (k === 11) {
      box(c, 0, 0.62 * h, 0, 0.56, 1.24 * h, 0.52)
      for (const y of [0.35, 0.89]) m.cyl('#2c333e', 0, y * h, 0.27, 0.39, 0.08, 0.39, 0, pi / 2)
    }
  }
}
