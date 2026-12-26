import { pavilion, tallGate, tiledWall } from './korean.js'
import { glow, pi, wood, white, blue, dark, gold, leaf, flowers, tree, bush } from './shapes.js'

const palette = ['#ffae42', '#649ba5', '#ec735c', '#7b9b7a', '#e5c282', '#a7673d', '#4fbdad', '#f493ac']
const timbers = ['#ae6238', '#353f50', '#815641', '#663e29', '#bf8745', '#71381e', '#c68e52', '#bd726c']
export function object(m, item, tint, hung = false) {
  const { type, style: s, kind: k } = item
  const c = tint || palette[s],
    frame = timbers[s]
  const w = [1, 0.94, 1.12, 1.08, 0.87, 1.02, 1.16, 0.98][s]
  const h = [1, 0.92, 1.06, 0.75, 0.91, 1.13, 0.9, 1.08][s]
  const count = (s % 4) + 2
  const box = (...a) => m.round(...a)
  // `reach` tells how far out the legs stand: under a round top they would show at the corners.
  function legs(y, width, depth, thick = 0.09, reach = 0.43) {
    if (s === 1 || s === 6) {
      m.cyl(frame, 0, y / 2, 0, thick * 2, y, thick * 2)
      m.cyl(frame, 0, 0.045, 0, width * 0.88, 0.09, depth * 0.88)
    } else
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          m.box(
            frame,
            // What children have put under a table was sorted by where its legs stood at first.
            x * (m.measured ? width * 0.42 : width * reach - thick / 2),
            y / 2,
            z * (m.measured ? depth * 0.41 : depth * reach - thick / 2),
            thick,
            y,
            thick,
            s % 2 ? x * 0.14 : 0,
          )
  }
  function surface(y, width, depth) {
    legs(y, width, depth, 0.09, s === 7 ? 0.33 : 0.43)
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
  function books(x, y, z, n, most = 1) {
    for (let j = 0; j < n; j++) {
      const height = Math.min(most, 0.22 + ((s + j) % 3) * 0.052)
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
          if (s > 5) m.cyl(frame, 0, y - 0.19, 0, width * 0.86, 0.26, 0.77)
          else box(frame, 0, y - 0.19, 0, width * 0.94, 0.26, 0.78)
          m.ball(gold, 0, y - 0.19, 0.41, 0.12, 0.12, 0.1)
        }
      } else if (k === 5 || k === 21 || k === 22) {
        const width = (k === 22 ? 0.8 : 1.41) * w
        for (let j = 0; j < (k === 21 ? 2 : 1); j++)
          m.at(0, j * 1.24, 0, 0, () => {
            legs(0.3, width, 2, 0.14)
            box(frame, 0, 0.31, 0, width, 0.22, 2.08)
            box(white, 0, 0.51, 0, width, 0.24, 2)
            box(c, 0, 0.63, 0.37, width + 0.035, 0.16, 1.32)
            // The back of a sunbed is up where the pillows would be.
            for (const side of k === 22 ? [] : [-1, 1])
              box(white, side * width * 0.215, 0.69, -0.67, width * 0.4, 0.21, 0.46, side * 0.055)
            box(white, 0, 0.726, -0.215, width + 0.02, 0.038, 0.16)
            for (let i = 0; i < 3; i++)
              m.box(frame, 0, 0.713, 0.58 + i * 0.093, width * 0.74, 0.014, 0.028)
            if (k === 21 && j === 0) {
              for (const a of [-1, 1]) box(frame, width * 0.514, 0.94, a * 0.54, 0.085, 1.88, 0.078)
              for (let r = 0; r < 6; r++)
                box(wood, width * 0.514, 0.22 + r * 0.27, 0, 0.076, 0.073, 1.09)
            }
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
        if (k === 7 || k === 12) box(c, 0, y / 2, 0, width, y, 0.59)
        // The front of a rounded box is flat only on its middle three quarters. A line that is any
        // longer would stick out over the edge.
        const flat = width * 0.74
        if (k === 12)
          for (let j = 0; j < s % 4; j++) m.box(frame, 0, y * (0.12 + j * 0.07), 0.29, flat, 0.03, 0.03)
        if (k === 6 || k === 15) {
          // An open case, with what it holds standing inside.
          const body = k === 6 ? frame : c
          for (const a of [-1, 1]) m.box(body, a * (width / 2 - 0.035), y / 2, 0, 0.07, y, 0.59)
          m.box(dark, 0, y / 2, -0.26, width - 0.1, y - 0.04, 0.05)
          m.box(body, 0, y - 0.035, 0, width, 0.07, 0.59)
          for (let j = 0; j < (k === 6 ? 4 : 2); j++) {
            m.box(frame, 0, (j * y) / 4 + 0.03, 0.005, width - 0.1, 0.055, 0.56)
            const room = y / 4 - 0.1
            if (k === 6) books(-width / 2 + 0.16, (j * y) / 4 + 0.057, 0.1, count + 1, room)
            else m.shape('pot', white, 0, (j * y) / 4 + 0.147, 0.05, 0.47, 0.18, 0.43)
          }
          if (k === 15) m.box(c, 0, y * 0.745, 0.03, width - 0.1, y * 0.47, 0.5)
        }
        if (k === 7 || k === 15)
          for (let a of [-1, 1]) {
            box(
              s % 2 ? white : frame,
              a * width * (k === 15 ? 0.225 : 0.2),
              k === 15 ? y * 0.745 : y / 2,
              0.31,
              width * (k === 15 ? 0.43 : 0.385),
              k === 15 ? y * 0.45 : y * 0.9,
              0.08,
            )
            m.ball(gold, a * 0.08, y * 0.6, 0.37, 0.08, 0.08, 0.08)
          }
        if (k === 12) {
          box('#dee2dc', -0.15 * w, 0.45 * y, 0.31, 0.26, 0.26, 0.033)
          box('#8bbbc5', -0.15 * w, 0.46 * y, 0.337, 0.12, 0.037, 0.03)
          for (let j = 0; j < 3; j++)
            box(
              palette[(j + s + 2) % 8],
              (-0.19 + 0.19 * j) * w,
              y * 0.78 + 0.051 * Math.sin(j * 2),
              0.316,
              0.111,
              0.13,
              0.035,
              0.3 * j,
            )
          // The gap between the two doors goes round the sides as well.
          if (!m.measured) m.round(frame, 0, y * 0.65, 0, width + 0.008, 0.035, 0.598)
          box(white, 0.28 * w, y * 0.52, 0.33, 0.07, y * 0.18, 0.12)
        }
      } else if (k === 13 || k === 14) {
        box(c, 0, 0.44, 0, 1.39 * w, 0.87, 0.8)
        box(white, 0, 0.91, 0, 1.48 * w, 0.09, 0.9)
        if (k === 13) {
          box('#869495', 0, 0.971, 0, 0.97, 0.055, 0.59)
          box(blue, 0, 0.999, 0, 0.86, 0.026, 0.46)
          m.cyl(dark, 0, 1.019, 0, 0.099, 0.018, 0.099)
          for (const side of [-1, 1]) {
            box(c, side * 0.34 * w, 0.397, 0.368, 0.64 * w, 0.62, 0.106)
            box(frame, side * 0.13, 0.58, 0.437, 0.123, 0.039, 0.06)
            m.cyl(side === 1 ? '#d36050' : '#64bcd9', side * 0.18, 1.01, -0.32, 0.087, 0.114, 0.087)
          }
          m.cyl(frame, 0, 1.09, -0.32, 0.08, 0.34, 0.08)
          m.box(frame, 0, 1.25, -0.2, 0.08, 0.08, 0.3)
        } else {
          box('#30373e', 0, 0.361, 0.392, 1.18 * w, 0.531, 0.085)
          box('#536771', 0, 0.339, 0.44, 1.04 * w, 0.35, 0.02)
          box('#c2c5c2', 0, 0.57, 0.471, 0.87 * w, 0.045, 0.08)
          for (const a of [-1, 1])
            for (const b of [-1, 1]) {
              m.cyl('#353645', a * 0.344 * w, 0.972, b * 0.206, 0.355, 0.044, 0.355)
              m.cyl('#98a3a2', a * 0.344 * w, 1, b * 0.206, 0.25, 0.021, 0.25)
              m.cyl('#30373e', a * 0.344 * w, 1.015, b * 0.206, 0.17, 0.024, 0.17)
            }
        }
        for (let j = 0; j < count; j++)
          m.ball(white, (j - (count - 1) / 2) * 0.21, 0.72, 0.42, 0.1, 0.1, 0.1)
      } else if (k === 16 || k === 17 || k === 18) {
        if (k === 16) {
          const len = 1.89 * w
          for (const side of [-1, 1])
            for (const z of [-1, 1]) m.ball(frame, side * len * 0.32, 0.104, z * 0.32, 0.16, 0.22, 0.16)
          m.shape('pot', c, 0, 0.39, 0, len, 0.53, 0.97)
          m.cyl(white, 0, 0.66, 0, len + 0.09, 0.1, 1.06)
          m.cyl('#82d8e4', 0, 0.72, 0, len - 0.16, 0.03, 0.85)
          for (let i = 0; i < 8; i++)
            m.ball(
              white,
              -len * 0.26 + Math.sin(i * 2) * 0.19,
              0.76 + (i % 2) * 0.03,
              0.16 * Math.cos(i),
              0.155,
              0.13,
              0.14,
            )
          m.cyl('#909caa', len * 0.43, 0.83, 0, 0.068, 0.39, 0.068)
          box('#909caa', len * 0.37, 1, 0, 0.26, 0.06, 0.07)
          for (const a of [-1, 1])
            m.cyl(a === 1 ? '#ed817a' : '#438dc9', len * 0.413, 0.77, a * 0.121, 0.09, 0.091, 0.09)
        } else if (k === 17) {
          box(c, 0, 0.42, -0.06, 0.83 * w, 0.84, 0.58)
          for (const a of [-1, 1]) {
            box(white, a * 0.2 * w, 0.42, 0.22, 0.37 * w, 0.7, 0.091)
            m.ball(frame, a * 0.075, 0.59, 0.282, 0.067, 0.067, 0.06)
          }
          m.shape('pot', white, 0, 0.91, 0, 0.89 * w, 0.2, 0.71)
          m.cyl('#a2d6de', 0, 1.017, 0, 0.74 * w, 0.018, 0.53)
          m.cyl(dark, 0, 1.034, 0, 0.075, 0.02, 0.075)
          m.cyl(frame, 0, 1.128, -0.276, 0.064, 0.29, 0.064)
          box(frame, 0, 1.27, -0.19, 0.07, 0.059, 0.21)
          box(frame, 0, 1.55, -0.337, 0.78 * w, 0.75, 0.054)
          box('#b7e1e9', 0, 1.55, -0.302, 0.68 * w, 0.65, 0.039)
          box(white, -0.09, 1.61, -0.27, 0.038, 0.41, 0.013, -0.38)
        } else {
          m.cyl(white, 0, 0.189, 0, 0.37, 0.376, 0.47)
          m.shape('pot', white, 0, 0.343, 0.059, 0.62, 0.25, 0.77)
          m.cyl(c, 0, 0.484, 0.063, 0.64, 0.066, 0.78)
          m.cyl('#f6faf3', 0, 0.521, 0.061, 0.51, 0.028, 0.61)
          m.cyl('#98cad5', 0, 0.539, 0.061, 0.33, 0.021, 0.39)
          box(white, 0, 0.614, -0.35, 0.65, 0.77, 0.267)
          box(c, 0, 1.013, -0.35, 0.675, 0.077, 0.299)
          m.cyl('#a7b1b5', 0, 1.06, -0.35, 0.095, 0.03, 0.095)
        }
      } else if (k === 19) {
        box(c, 0, 0.54, 0, w, 1.08, 0.89)
        m.cyl(dark, 0, 0.5, 0.45, 0.71, 0.09, 0.71, 0, pi / 2)
        m.cyl(blue, 0, 0.5, 0.5, 0.53, 0.05, 0.53, 0, pi / 2)
        box(white, 0, 0.956, 0.41, w * 0.96, 0.19, 0.13)
        m.cyl(frame, 0.298, 0.956, 0.49, 0.131, 0.049, 0.131, 0, pi / 2)
        box('#244149', -0.144, 0.956, 0.487, 0.28, 0.104, 0.037)
        box('#88e5cb', -0.14, 0.956, 0.508, 0.132, 0.022, 0.012)
        m.shape('ring', white, 0, 0.5, 0.5, 0.69, 0.69, 0.31)
        for (let j = 0; j < 5; j++)
          m.ball(white, Math.cos(j) * 0.126, 0.391 + j * 0.017, 0.53, 0.092, 0.082, 0.045)
      } else {
        surface(0.48, 1.78 * w, 0.8)
        if (k === 20) {
          // The lower edge stays at the same height above the stand, however tall the screen is.
          const mid = 0.62 + 0.515 * h
          box('#242e3d', 0, mid, 0, 1.65 * w, 1.03 * h, 0.13)
          box('#4f9cb2', 0, mid, 0.075, 1.56 * w, 0.91 * h, 0.025)
          m.cyl('#ffe293', 0.376 * w, mid + 0.17 * h, 0.1, 0.221, 0.032, 0.221, 0, pi / 2)
          for (const a of [-1, 1])
            m.ball(
              a === 1 ? '#67ac76' : '#337868',
              a * 0.284 * w,
              mid - 0.29 * h,
              0.113,
              0.874 * w,
              0.28 * h,
              0.03,
            )
          box('#222c38', 0, 0.579, 0, 0.587, 0.079, 0.3)
          box('#222c38', 0, 0.63, 0, 0.118, 0.18, 0.084)
          box('#b4ecab', 0.626 * w, mid - 0.475 * h, 0.092, 0.046, 0.016, 0.02)
        } else {
          m.cyl(frame, 0, 1.22, -0.19, 1.08, 0.15, 1.35, 0, pi / 2)
          m.cyl('#addbec', 0, 1.22, -0.1, 0.94, 0.07, 1.21, 0, pi / 2)
          pot(0.55, 0.32)
        }
      }
    })
  } else if (type === 'garden') {
    if (k === 0) m.at(0, 0, 0, 0, () => tree(m, s, tint), s === 2 ? 0.78 : s === 7 ? 0.85 : 1)
    if (k === 1 || k === 2) {
      if (k === 1) bush(m, 0, 0, w, tint || leaf)
      else box(frame, 0, 0.16, 0, 1.45 * w, 0.32, 0.58)
      flowers(
        m,
        0,
        k === 1 ? 0.4 * w + 0.17 : 0.25,
        0,
        8 + s,
        c,
        0.28 * (k === 1 ? 1 : h),
        (k === 1 ? 0.42 : 0.62) * w,
        0.2,
      )
    }
    // The Korean kind of these is built apart.
    if (s === 3 && k === 4) return tiledWall(m, tint)
    if (s === 3 && k === 5) return tallGate(m, tint)
    if (s === 3 && k === 15) return pavilion(m, tint)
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
      const y = 1.31 * h,
        n = count + 2
      for (const side of [-1, 1]) {
        m.box(frame, side * 0.905, y / 2, 0, 0.14, y, 0.16)
        m.leaf(side * 0.905, side * -0.9, side * pi * 0.46, () => {
          m.box(frame, side * -0.45, y * 0.77, 0, 0.9, 0.12, 0.12)
          m.box(frame, side * -0.45, 0.2, 0, 0.9, 0.11, 0.11)
          for (let j = 0; j < n; j++) {
            const x = ((j + 0.5) / n - 0.5) * 1.81
            if (x < 0.01 === side < 0) m.box(c, x - side * 0.905, y * 0.5, 0, 0.12, y * 0.79, 0.08)
          }
        })
      }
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
      m.cyl(frame, 0, 1.12, 0, 0.14, 2.24, 0.14)
      if (k === 8) {
        // It ends just inside the hood.
        m.shape('lamp', '#ffed8c', 0, 2.35 - 0.58 * h, 0, 0.44, 0.61 * h, 0.44)
        glow(m, 0, 1.91, 0, 1.6)
      }
      m.shape('cone', c, 0, 2.32, 0, k === 8 ? 0.85 : 2.74 * w, 0.58 * h, k === 8 ? 0.85 : 2.74 * w)
      m.ball(gold, 0, 2.64, 0, 0.17, 0.19, 0.17)
    }
    if (k === 9) {
      m.box(wood, 0, 0.59, 0, 0.14, 1.18, 0.15)
      if (s % 2) m.shape('cone', frame, 0, 1.54, 0, 0.88, 0.36, 0.96)
      box(tint || (s === 0 ? '#ed4e35' : c), 0, 1.14, 0, 0.6 * w, 0.48, 0.64)
      m.box(dark, 0, 1.17, 0.33, 0.37, 0.067, 0.04)
      m.box(white, 0, 1.06, 0.34, 0.27, 0.12, 0.03)
      m.box(gold, 0.3 * w + 0.03, 1.48, 0, 0.066, 0.42, 0.08)
      m.box('#ef5e35', 0.3 * w + 0.03, 1.65, 0.11, 0.08, 0.18, 0.24)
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
        // The posts end inside the roof.
        for (const b of [-1, 1])
          m.box(frame, a * 1.16, 1.3 - 0.3 * h, b * 1.03, 0.14, 2.6 - 0.6 * h, 0.14)
      m.shape('cone', c, 0, 2.59, 0, 3.95 * w, 1.23 * h, 3.88 * w)
    }
  } else {
    if (k === 0 || k === 7) {
      if (k === 0) {
        m.cyl(frame, 0, 0.07, 0, 0.57, 0.13, 0.57)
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
        m.shape('bulb', '#ffed9d', 0, 1.24 * h, 0, 0.21, 0.21, 0.21)
        glow(m, 0, 1.3 * h, 0, 1.5)
      } else {
        pot(0, 0.87 * w)
        m.cyl(frame, 0, 0.27, 0, 0.76 * w, 0.08, 0.76 * w)
        // What burns lies on the rim, however tall the pot is.
        m.at(0, 0.87 * w * 0.86 + 0.045 - 0.79, 0, 0, () => {
          m.cyl(dark, 0, 0.79, 0, 0.8 * w, 0.064, 0.8 * w)
          for (const side of [-1, 1]) box(wood, 0, 0.836, 0, 0.72, 0.097, 0.153, 0, 0, side * 0.56)
          for (let j = -1; j <= 1; j++) {
            m.shape('cone', '#ef5e24', j * 0.175, 1.04, 0, 0.272, j ? 0.48 : 0.744, 0.316, -j * 0.24)
            m.shape('cone', gold, j * 0.139, 0.974, 0.102, 0.179, j ? 0.261 : 0.462, 0.197, -j * 0.22)
          }
        })
      }
    }
    if (k === 1 || k === 3 || k === 6) {
      pot(0, k === 6 ? 0.8 : 0.57)
      if (k === 1)
        for (let j = 0; j < count + 2; j++)
          m.at(0, 0.54, 0, j * 2.4, () =>
            m.ball(j % 2 ? '#58a552' : leaf, 0.19, 0.29, 0, 0.34, 0.99 * h, 0.25, -0.55),
          )
      if (k === 3) flowers(m, 0, 0.42, 0, 8 + s, c, 0.46 * h, 0.2, 0.2)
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
        m.ball(white, (j - (count - 1) / 2) * 0.13, 0.187 + 0.195 * h, 0, 0.07, 0.06, 0.07)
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
      if (!hung) box(c, 0, 0.13, 0, 0.8, 0.26, 0.37)
      m.cyl(hung ? c : frame, 0, 0.57, 0, 0.84, 0.23, 0.84, 0, pi / 2)
      m.cyl(white, 0, 0.57, 0.13, 0.72, 0.07, 0.72, 0, pi / 2)
      for (let j = 0; j < 12; j++)
        m.box(
          dark,
          0.296 * Math.sin((j * pi) / 6),
          0.57 + 0.296 * Math.cos((j * pi) / 6),
          0.172,
          0.021,
          0.059,
          0.013,
          (-j * pi) / 6,
        )
      for (const angle of [-0.89, s * 0.15 + 0.91])
        m.box(
          dark,
          0.112 * Math.sin(angle),
          0.57 + 0.112 * Math.cos(angle),
          0.185,
          0.029,
          0.247,
          0.019,
          -angle,
        )
      m.ball(gold, 0, 0.57, 0.21, 0.061, 0.061, 0.038)
    }
    if (k === 9) {
      box(blue, 0, 0.47, 0, 1.28 * w, 0.86, 0.76)
      box(frame, 0, 0.94, 0, 1.35 * w, 0.11, 0.82)
      box(frame, 0, 0.058, 0, 1.35 * w, 0.114, 0.82)
      for (let j = 0; j < 6; j++)
        m.ball(
          leaf,
          -0.39 * w + 0.079 * j,
          0.239,
          0.381,
          0.081,
          0.266 + 0.1 * Math.sin(j),
          0.041,
          0.18 * Math.cos(j),
        )
      for (let j = 0; j < count; j++) {
        const x = Math.sin(j * 3.7) * 0.35,
          y = 0.322 + j * 0.109
        m.ball(c, x, y, 0.395, 0.223, 0.127, 0.079)
        m.ball(dark, x + 0.055, y + 0.01, 0.428, 0.034, 0.034, 0.026)
        m.shape('cone', c, x - 0.119, y, 0.394, 0.147, 0.111, 0.086, -pi / 2)
        m.ball(white, x + 0.139, y + 0.092, 0.399, 0.047, 0.047, 0.042)
      }
    }
    if (k === 10)
      for (let j = 0; j < count; j++)
        m.at(0, 0.06 + 0.124 * j, 0, j * 0.17, () => {
          const cover = j % 2 ? c : frame
          m.box(white, 0, 0, 0, 0.624, 0.081, 0.413)
          for (const a of [-1, 1]) m.box(cover, 0, 0.051 * a, 0, 0.66, 0.021, 0.46)
          m.box(cover, -0.32, 0, 0, 0.04, 0.112, 0.46)
          m.box('#e36542', 0.16, 0, 0.212, 0.054, 0.01, 0.129)
        })
    if (k === 11) {
      box(c, 0, 0.62 * h, 0, 0.56, 1.24 * h, 0.52)
      for (const y of [0.35, 0.89]) {
        const size = 0.39 * Math.min(1, h)
        m.cyl('#2c333e', 0, y * h, 0.27, size, 0.08, size, 0, pi / 2)
      }
    }
  }
}
