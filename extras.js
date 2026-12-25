import { koreanModel, paperLamp, potPlant as onggiPlant } from './korean.js'
import { pi, white, wood, leaf, gold, dark } from './shapes.js'
const black = '#29333e',
  gray = '#94a3ac',
  glass = '#76cbd8',
  red = '#ed5d4a',
  mint = '#37af94',
  pink = '#ff9bb8',
  light = '#ffef99',
  oak = '#e6ac69'
// `hung` leaves out the legs of what hangs on a wall.
export function extraModel(m, item, tint, hung = false) {
  if (item.group === 17) return koreanModel(m, item.i, tint)
  if (item.id === 'extra29') return koreanModel(m, 13, tint)
  if (item.id === 'extra148') return onggiPlant(m, tint)
  const c = tint || [mint, oak, red, pink, glass, gold, white, red, mint, leaf, pink][item.group]
  const k = item.i
  const box = (...args) => m.round(...args)
  const ball = (...args) => m.ball(...args)
  const cyl = (...args) => m.cyl(...args)
  const cone = (...args) => m.shape('cone', ...args)
  const pot = (...args) => m.shape('pot', ...args)
  const disk = (color, x, y, z, size, depth = 5) => cyl(color, x, y, z, size, depth, size, 0, pi / 2)
  const ring = (color, x, y, z, size) => m.shape('ring', color, x, y, z, size, size, size)
  function row(n, gap, draw) {
    for (let i = 0; i < n; i++) draw((i - (n - 1) / 2) * gap, i)
  }
  function radial(n, draw) {
    for (let j = 0; j < n; j++) m.at(0, 0, 0, (j * 2 * pi) / n, () => draw(j))
  }
  function panel(color, w, h, d) {
    box(color, 0, h / 2, 0, w, h, d)
  }
  function screen(w, h, y, z = 0) {
    box(black, 0, y, z, w, h, 5)
    box('#387995', 0, y, z + 3, w - 5, h - 5, 1)
    if (w > 35) {
      disk('#ffe399', w * 0.28, y + h * 0.17, z + 4, h * 0.25, 0.77)
      ball('#42ae99', w * 0.13, y - h * 0.19, z + 4, w * 0.53, h * 0.29, 1.4)
      box('#b1e3ec', 0, y - h * 0.37, z + 4, w - 9, 1.5, 0.85)
      row(4, 3, (x, i) => box([white, pink, gold, mint][i], x, y - h * 0.37, z + 4.6, 1.5, 1, 0.24))
    }
    box(glass, -w * 0.18, y + h * 0.12, z + 4, w * 0.42, 3, 1)
    box(white, -w * 0.25, y - h * 0.04, z + 4, w * 0.25, 2, 1)
  }
  function keys(w, y, z, count = 9) {
    box(black, 0, y, z, w, 3, 18)
    row(count, w / (count + 1), (x) =>
      row(3, 5, (d) => box(white, x, y + 2, z + d, w / (count + 2), 2, 4)),
    )
  }
  function post(height, width = 6, color = black) {
    cyl(color, 0, height / 2, 0, width, height, width)
    cyl(color, 0, 2, 0, width * 5, 4, width * 5)
  }
  function table(y, w, d, top = c) {
    box(top, 0, y, 0, w, 7, d)
    row(2, w - 12, (x) => row(2, d - 12, (z) => box(dark, x, y / 2, z, 6, y, 6)))
  }
  function drawers(w, y, d, n) {
    panel(c, w, y, d)
    row(n, y / n, (dy) => {
      box(oak, 0, y / 2 + dy, d / 2, w - 3, y / n - 3, 4)
      box(dark, 0, y / 2 + dy, d / 2 + 3, w * 0.27, 3, 3)
    })
  }
  function potPlant(y) {
    pot(oak, 0, y * 0.17, 0, y * 0.32, y * 0.34, y * 0.32)
    cyl(dark, 0, y * 0.34, 0, y * 0.3, 3, y * 0.3)
  }
  function bulb(x, y, z, size) {
    m.shape('soft', light, x, y, z, size, size, size)
  }
  function eyes(y, z) {
    row(2, 13, (x) => ball(black, x, y, z, 4, 5, 4))
  }
  function controls(w, y, z, n = 3) {
    row(n, w / n, (x) => disk(black, x, y, z, 4, 3))
  }
  function draw() {
    switch (item.group) {
      case 0:
        switch (k) {
          case 0:
            panel(black, 26, 48, 45)
            row(2, 18, (y) => {
              disk(c, 0, 22 + y, 23, 16)
              disk(black, 0, 22 + y, 26, 10)
              row(3, pi / 3, (a) => box(gray, 0, 22 + y, 29, 1.5, 10, 1, a))
              disk(c, 0, 22 + y, 29.4, 3, 1)
            })
            box(white, 6, 44, 23, 6, 2, 1)
            break
          case 1:
            post(22, 7)
            screen(85, 49, 37)
            break
          case 2:
            keys(49, 2, 0, 12)
            break
          case 3:
            m.shape('soft', c, 0, 4, 0, 10, 8, 17)
            box(black, 0, 7, -2, 1, 1, 8)
            box(black, 0, 7, 3, 2, 3, 4)
            break
          case 4:
            keys(42, 2, 5)
            screen(42, 28, 16, -6)
            break
          case 5:
            box(black, 0, 13, 0, 18, 26, 2, 0, -0.21)
            box(glass, 0, 13, 1.2, 16, 22, 1, 0, -0.21)
            break
          case 6:
            ring(c, 0, 18, 0, 33)
            row(2, 29, (x) => box(black, x, 10, 0, 10, 19, 15))
            break
          case 7:
            panel(white, 56, 29, 39)
            box(black, 0, 11, 20, 43, 8, 5)
            box(c, 0, 29, 0, 53, 5, 38)
            box(white, 0, 9, 27, 29, 1, 21)
            break
          case 8:
            panel(black, 16, 43, 28)
            row(2, 16, (x) => box(c, x, 23, 0, 4, 46, 31, x * 0.012))
            break
          case 9:
            panel(black, 39, 7, 28)
            cyl(gray, -8, 13, 0, 3, 14, 3)
            ball(red, -8, 21, 0, 11, 11, 11)
            disk(c, 9, 8, 1, 7)
            break
          case 10:
            screen(28, 15, 9)
            row(2, 31, (x, i) => {
              box(i ? red : c, x, 9, 0, 6, 16, 5)
              disk(black, x, 10, 3, 4, 2)
            })
            break
          case 11:
            panel(c, 26, 16, 11)
            disk(black, 0, 8, 7, 15, 9)
            disk(glass, 0, 8, 12, 9)
            box(black, 0, 17, 0, 11, 5, 9)
            break
          case 12:
            panel(white, 38, 14, 30)
            disk(black, 10, 7, 16, 12)
            disk(c, 10, 7, 18, 8)
            controls(12, 7, 16)
            break
          case 13:
            panel(c, 53, 9, 46)
            cyl(black, -4, 10, 0, 38, 3, 38)
            cyl(red, -4, 12, 0, 11, 2, 11)
            box(gray, 17, 14, 0, 3, 3, 31, 0, 0, -0.22)
            break
          case 14:
            panel(c, 42, 26, 16)
            ring(dark, 0, 25, 0, 25)
            disk(black, -9, 13, 8, 18)
            box(white, 10, 17, 9, 15, 6, 3)
            break
          case 15:
            panel(black, 9, 18, 2)
            box('#376486', 0, 9, 1, 8, 15, 1)
            row(3, 2.2, (x, i) =>
              row(4, 2.3, (y, j) =>
                box([pink, glass, white, gold, mint][(i + j) % 5], x, 9 + y, 1.6, 1.6, 1.6, 0.24),
              ),
            )
            disk(white, 0, 2, 1, 1, 1)
        }
        break
      case 1:
        switch (k) {
          case 0:
            panel(c, 240, 46, 88)
            box(c, -76, 23, 77, 88, 46, 96)
            box(c, 0, 61, -38, 240, 58, 22)
            row(3, 72, (x) => box(white, x, 68, -22, 62, 46, 18))
            break
          case 1:
            m.shape('soft', c, 0, 29, 0, 114, 61, 105)
            m.shape('soft', c, 0, 51, -24, 93, 76, 59)
            m.shape('soft', white, 0, 49, 6, 54, 27, 25)
            row(2, 83, (x) => m.shape('soft', c, x, 38, 4, 31, 44, 76))
            break
          case 2:
            row(10, 14, (x) => box(c, x, 85, 0, 8, 170, 11))
            row(2, 121, (x) => box(black, x, 4, 0, 14, 8, 42))
            break
          case 3:
            row(2, 61, (x) => box(c, x, 23, 0, 5, 46, 34))
            box(c, 0, 3, 0, 66, 6, 35)
            row(6, 8, (x, i) => box([mint, red, gold][i % 3], x, 21, 0, 7, 35 - i, 29))
            break
          case 4:
            drawers(112, 80, 41, 3)
            row(2, 24, (x) => ball(white, x, 89, 3, 21, 15, 32))
            break
          case 5:
            post(172, 7, wood)
            radial(6, (i) => box(c, 14, 124 + i * 7, 0, 40, 6, 6, 0.47))
            break
          case 6:
            panel(c, 163, 116, 51)
            box(black, 0, 49, 25, 112, 92, 6)
            box(wood, 0, 113, 0, 184, 13, 67)
            row(4, 19, (x, i) => cone(i % 2 ? gold : red, x, 28, 32, 33, 56, 22))
            break
          case 7:
            panel(c, 69, 169, 17)
            box(glass, 0, 86, 9, 59, 149, 4)
            m.shape('glass', white, 0, 86, 12, 59, 149, 2)
            row(2, 55, (x) => box(wood, x, 7, 0, 9, 14, 44))
            break
          case 8:
            drawers(210, 49, 54, 2)
            row(2, 130, (x) => box(dark, x, 29, 30, 6, 44, 4))
            break
          case 9:
            table(45, 79, 75)
            box(c, 0, 82, -37, 78, 87, 9, 0, -0.18)
            row(2, 67, (x) => {
              row(7, 17, (z) => box(wood, x, 3 + z * z * 0.004, z, 7, 7, 19, 0, -z * 0.008))
              box(wood, x, 66, 0, 7, 6, 75)
              box(wood, x, 55, 29, 6, 22, 6)
            })
            box(white, 0, 54, 0, 59, 12, 57)
            break
          case 10:
            row(2, 123, (x) => box(black, x, 84, 0, 5, 168, 6))
            box(black, 0, 165, 0, 130, 6, 6)
            row(5, 20, (x, i) => {
              box([c, red, mint][i % 3], x, 106, 0, 15, 93, 43)
              box(gray, x, 157, 0, 2, 12, 2)
            })
            break
          case 11:
            table(36, 136, 72, white)
            row(2, 72, (z) => row(12, 12, (x) => box(c, x, 53, z, 5, 86, 5)))
            row(2, 132, (x) => box(c, x, 50, 0, 6, 98, 72))
            break
          case 12:
            drawers(81, 121, 55, 5)
            break
          case 13:
            row(3, 56, (x, i) =>
              m.at(x, 0, 0, i % 2 ? 0.38 : -0.38, () => {
                panel(wood, 60, 166, 6)
                box(c, 0, 86, 4, 54, 149, 2)
              }),
            )
            break
          case 14:
            table(32, 116, 62)
            box(wood, 0, 47, -26, 113, 30, 6)
            break
          case 15:
            post(54, 10)
            radial(5, () => box(black, 20, 6, 0, 43, 5, 7))
            box(black, 0, 54, 0, 67, 14, 66)
            box(black, 0, 100, -29, 62, 104, 16)
            row(2, 50, (x) => box(c, x, 105, -19, 9, 89, 12))
            box(c, 0, 136, -15, 37, 19, 11)
            radial(5, () => ball(black, 38, 4, 0, 9, 10, 11))
            row(2, 62, (x) => {
              box(gray, x, 67, 3, 4, 26, 5)
              box(black, x, 82, 0, 8, 7, 38)
            })
            box(c, 0, 66, -14, 42, 9, 18)
        }
        break
      case 2:
        switch (k) {
          case 0:
          case 1:
          case 10: {
            const w = [60, 77][k] || 68,
              h = [35, 91][k] || 83
            panel(c, w, h, 53)
            box(k === 10 ? gray : black, 0, h * 0.44, 27, w - 7, h * 0.71, 4)
            box(white, 0, h * 0.74, 31, w * 0.7, 3, 4)
            controls(w * 0.82, h * 0.9, 28, k === 0 ? 2 : 5)
            if (k === 1) row(4, 12, (y) => box(gray, 0, 37 + y, 30, 49, 2, 1))
            break
          }
          case 2:
            panel(c, 35, 22, 24)
            row(2, 9, (z) => {
              box(black, 0, 22, z, 29, 2, 5)
              box(oak, 0, 26, z, 23, 10, 4)
            })
            break
          case 3:
            panel(black, 33, 45, 23)
            box(c, 0, 38, 12, 36, 14, 31)
            box(gray, 0, 4, 13, 34, 6, 31)
            cyl(white, 0, 14, 19, 15, 13, 15)
            break
          case 4:
            cyl(white, 0, 15, 0, 38, 30, 38)
            ball(c, 0, 29, 0, 39, 14, 39)
            box(black, 0, 16, 19, 20, 9, 4)
            break
          case 5:
            pot(c, 0, 10, 0, 19, 20, 24)
            pot(glass, 0, 34, 0, 24, 31, 24)
            cyl(black, 0, 51, 0, 26, 4, 26)
            break
          case 6:
            pot(c, 0, 17, 0, 21, 30, 20, 0, pi)
            ring(black, 12, 15, 0, 19)
            cone(black, -10, 23, 0, 10, 13, 10, 0.69)
            break
          case 7:
            panel(white, 42, 121, 39)
            cyl(glass, 0, 141, 0, 34, 44, 34)
            box(black, 0, 89, 20, 34, 27, 4)
            controls(24, 98, 24, 2)
            break
          case 8:
            panel(c, 37, 43, 35)
            box(black, 0, 15, 17, 34, 23, 6)
            box(gray, 0, 21, 22, 7, 27, 8)
            disk(black, 0, 35, 18, 9)
            break
          case 9:
            cyl(c, 0, 8, 0, 37, 16, 37)
            box(black, 0, 11, 22, 24, 6, 8)
            cyl(oak, 0, 16, 0, 31, 3, 31)
            for (let i = -2; i <= 2; i++) {
              box(wood, i * 5, 18, 0, 1, 1, 22)
              box(wood, 0, 18, i * 5, 22, 1, 1)
            }
            disk(c, 0, 30, -17, 36, 7)
            disk(black, 0, 30, -12, 29, 3)
            break
          case 11:
            box(gray, 0, 187, 0, 89, 11, 58)
            box(gray, 0, 221, -12, 37, 63, 29)
            break
          case 12:
            panel(black, 61, 7, 54)
            row(2, 29, (x) => row(2, 25, (z) => m.shape('ring', red, x, 7.7, z, 21, 21, 5, 0, pi / 2)))
            break
          case 13:
            panel(c, 141, 88, 69)
            box(white, 0, 92, 0, 146, 10, 74)
            box(gray, 0, 82, 37, 51, 7, 5)
            break
          case 14:
            panel(red, 43, 21, 39)
            box(glass, 0, 42, 0, 41, 45, 37)
            box(red, 0, 69, 0, 47, 13, 44)
            row(5, 7, (x) => ball(light, x, 27, 19, 9, 13, 6))
            break
          case 15:
            panel(c, 45, 8, 41)
            box(black, 0, 25, -14, 44, 6, 37, 0, 1.2)
            row(8, 5, (x) => box(gray, x, 9, 0, 2, 3, 34))
        }
        break
      case 3:
        switch (k) {
          case 0:
            cyl(c, 0, 9, 0, 16, 18, 16)
            cyl(dark, 0, 18, 0, 14, 1, 14)
            ring(c, 9, 9, 0, 12)
            break
          case 1:
            ball(c, 0, 14, 0, 35, 27, 31)
            cone(c, -16, 19, 0, 14, 28, 12, 0.8)
            ring(c, 17, 15, 0, 21)
            ball(gold, 0, 29, 0, 7, 7, 7)
            break
          case 2:
            pot(white, 0, 7, 0, 29, 14, 29)
            cyl(red, 0, 14, 0, 25, 1, 25)
            break
          case 3:
            row(4, 3, (y) => pot(white, 0, 7 + y, 0, 34, 2, 34))
            break
          case 4:
            post(19, 2, gray)
            pot(glass, 0, 25, 0, 17, 17, 17)
            break
          case 5:
            panel(oak, 45, 3, 29)
            box(wood, 26, 2, 0, 12, 3, 11)
            break
          case 6:
            cyl(c, 0, 11, 0, 36, 22, 36)
            row(2, 40, (x) => box(black, x, 16, 0, 12, 5, 6))
            cyl(gray, 0, 23, 0, 39, 3, 39)
            ball(black, 0, 27, 0, 8, 6, 8)
            break
          case 7:
            pot(black, 0, 4, 0, 36, 8, 36)
            box(wood, 29, 8, 0, 29, 4, 6, 0.14)
            ball(white, 0, 9, 0, 22, 3, 18)
            ball(gold, 0, 11, 0, 9, 5, 9)
            break
          case 8:
            cyl(c, 0, 15, 0, 14, 30, 14)
            cyl(gray, 0, 32, 0, 15, 6, 15)
            break
          case 9:
            pot(oak, 0, 7, 0, 41, 15, 40)
            radial(7, (i) => ball([leaf, gold, red][i % 3], 11, 19, 0, 14, 15, 14))
            break
          case 10:
            cyl(c, 0, 9, 0, 37, 18, 37)
            cyl(white, 0, 18, 0, 38, 4, 38)
            radial(6, () => {
              cyl(red, 11, 25, 0, 2, 12, 2)
              bulb(11, 32, 0, 3)
            })
            break
          case 11:
            pot(glass, 0, 12, 0, 18, 24, 18)
            row(3, 7, (x) => ball(c, x, 26, 0, 12, 13, 13))
            ball(red, 0, 34, 0, 7, 8, 7)
            break
          case 12:
            pot(gold, 0, 7, 0, 20, 14, 20, 0, pi)
            cyl(dark, 0, 14, 0, 17, 3, 17)
            break
          case 13:
            ;[oak, leaf, red, light, oak].forEach((col, i) => box(col, 0, 2 + i * 4, 0, 21, 4, 19))
            break
          case 14:
            panel(black, 49, 3, 25)
            row(3, 15, (x) => {
              ball(white, x, 8, 0, 14, 9, 18)
              box(red, x, 13, 0, 13, 4, 18)
            })
            break
          case 15:
            cyl(oak, 0, 3, 0, 47, 6, 47)
            cyl(gold, 0, 6, 0, 42, 3, 42)
            radial(8, () => cyl(red, 14, 8, 0, 8, 2, 8))
        }
        break

      case 4:
        switch (k) {
          case 0:
          case 11:
            cyl(k ? wood : c, 0, 9, 0, 16, 18, 16)
            row(k ? 4 : 7, 2, (x, i) => {
              const y = 22 + (i % 3) * 3
              box(k ? wood : [gold, red, mint][i % 3], x, y, 0, 2, 23, 2, -x * 0.04)
              if (k) ball(dark, x * 1.5, y + 14, 0, 4, 9, 4)
            })
            break
          case 1:
            post(20, 4, wood)
            ball(glass, 0, 30, 0, 42, 42, 42)
            for (let j = 0; j < 6; j++)
              m.at(0, 30, 0, j * 2.4, () =>
                ball(j % 2 ? leaf : '#bcd868', 0, Math.sin(j * 2) * 8, 18, 13, 17, 6, j * 0.8),
              )
            cyl(wood, 0, 30, 0, 1.5, 49, 1.5, 0.23)
            ring(gold, 0, 30, 0, 49)
            break
          case 2:
            panel(black, 27, 5, 19)
            box(c, 7, 26, 0, 6, 43, 9)
            box(black, 0, 19, 0, 26, 4, 21)
            cyl(gray, -4, 11, 0, 6, 12, 6)
            disk(black, 8, 31, 5, 7, 5)
            cyl(black, -7, 56, 0, 12, 7, 11, -0.23)
            cyl(gray, -4, 41, 0, 11, 27, 10, -0.23)
            break
          case 3:
            radial(3, () => box(gray, 17, 49, 0, 4, 104, 5, 0.33))
            cyl(c, 0, 112, 0, 26, 93, 26, 1.04)
            cyl(black, -41, 136, 0, 29, 8, 29, 1.04)
            break
          case 4:
          case 5:
            if (!hung) row(2, 141, (x) => box(wood, x, 76, 0, 7, 153, 10))
            box(wood, 0, 123, 0, 164, 108, 12)
            box(k === 4 ? '#30705c' : oak, 0, 123, 7, 152, 97, 5)
            if (k === 4) row(3, 15, (y) => box(white, -25, 120 + y, 11, 68, 3, 1))
            else row(3, 40, (x, i) => box([c, pink, light][i], x, 124, 11, 31, 39, 3, 0.15 * i))
            break
          case 6:
            row(2, 19, (x) => {
              box(c, x, 2, 0, 20, 3, 28)
              box(white, x, 5, 0, 19, 4, 27, -x * 0.014)
            })
            break
          case 7:
            panel(black, 18, 3, 24)
            box(glass, 0, 4, -7, 16, 2, 7)
            row(4, 4, (x) => row(3, 4, (z) => box(white, x, 4, z + 4, 3, 2, 3)))
            break
          case 8:
            box(gold, 0, 1, 0, 33, 2, 3)
            box(gold, -15, 1, -11, 3, 2, 24)
            box(gold, 0, 1, -11, 40, 2, 3, 0, 0, -0.63)
            break
          case 9:
            row(2, 57, (x) => box(wood, x, 79, 0, 6, 171, 7, x * 0.006))
            box(white, 0, 106, 6, 85, 92, 9)
            disk(gold, 14, 123, 12, 29)
            box(mint, 0, 80, 12, 84, 36, 3)
            break
          case 10:
            ball(oak, 0, 3, 0, 39, 5, 28)
            row(5, 6, (x, i) => ball([red, c, gold, mint, pink][i], x, 6, 5, 6, 3, 6))
            break
          case 12:
            row(2, 46, (x) => box(dark, x, 16, 0, 4, 32, 9))
            row(4, 7, (y, j) => {
              box(wood, 0, 17 + y, 0, 46, 1, 1)
              row(6, 5, (x, i) => ball(i < j ? gold : red, x, 17 + y, 0, 5, 5, 5))
            })
            break
          case 13:
            row(2, 31, (y) => cyl(wood, 0, 18 + y, 0, 23, 4, 23))
            row(2, 20, (x) => cyl(gold, x, 18, 0, 2, 31, 2))
            cone(c, 0, 11, 0, 18, 14, 18)
            cone(c, 0, 25, 0, 18, 14, 18, pi)
            break
          case 14:
            row(3, 7, (y) => box(gray, 0, 10 + y, 0, 31, 3, 36))
            row(2, 29, (x) => box(c, x, 12, 0, 2, 24, 37))
            break
          case 15:
            panel(wood, 43, 4, 34)
            box(oak, 0, 16, -3, 44, 4, 35, 0, 0.84)
            box(wood, 0, 6, 9, 45, 7, 4)
        }
        break
      case 5:
        if (k > 7) {
          cyl(black, 0, 66, 0, 2, 38, 2)
          cyl(gray, 0, 85, 0, 13, 4, 13)
        }
        switch (k) {
          case 0:
            cyl(white, 0, 13, 0, 13, 26, 13)
            ball(c, 0, 28, 0, 43, 26, 43)
            bulb(0, 19, 0, 16)
            break
          case 1:
            panel(black, 27, 6, 21)
            box(c, -8, 24, 0, 4, 43, 4, 0.4)
            box(black, 1, 47, 0, 38, 4, 4, 0.25)
            pot(c, 20, 46, 0, 21, 16, 21, 0, pi)
            bulb(20, 37, 0, 12)
            break
          case 2:
            post(17, 4)
            ring(c, 0, 37, 0, 42)
            bulb(-12, 34, 0, 23)
            break
          case 3:
            row(3, 19, (x) => bulb(x, 17, 0, x ? 28 : 43))
            break
          case 4:
            panel(wood, 24, 6, 25)
            row(3, 9, (x) => cone(c, x, 20, 0, 15, x ? 31 : 54, 16, x * -0.038))
            break
          case 5:
            row(3, 16, (x, i) => {
              cyl(white, x, 11 + i * 3, 0, 13, 22 + i * 6, 13)
              bulb(x, 26 + i * 6, 0, 6)
            })
            break
          case 6:
            ring(wood, 0, 43, 0, 27)
            cyl(light, 0, 21, 0, 24, 33, 24)
            row(2, 35, (y) => cyl(c, 0, 21 + y, 0, 31, 7, 31))
            break
          case 7:
            pot(gray, 0, 7, 0, 22, 14, 22, 0, pi)
            cyl(glass, 0, 30, 0, 19, 37, 19)
            row(3, 11, (y, i) => ball(red, i % 2 ? 3 : -3, 29 + y, 7, 11, 14, 8))
            cyl(gray, 0, 51, 0, 17, 9, 17)
            break
          case 8:
            m.shape('ring', c, 0, 45, 0, 86, 86, 86, 0, pi / 2)
            radial(6, () => box(black, 21, 49, 0, 41, 2, 2))
            break
          case 9:
            cyl(c, 0, 52, 0, 6, 24, 6)
            radial(6, () => {
              box(c, 28, 42, 0, 56, 4, 5)
              bulb(54, 51, 0, 17)
              cone(glass, 47, 27, 0, 9, 27, 9, pi)
            })
            break
          case 10:
            box(black, 0, 52, 0, 151, 6, 8)
            row(4, 39, (x) => {
              cyl(c, x, 38, 0, 19, 25, 19, x * 0.006)
              bulb(x, 27, 0, 17)
            })
            break
          case 11:
            pot(oak, 0, 36, 0, 61, 41, 61, 0, pi)
            row(4, 9, (dy, i) => cyl(wood, 0, 37 + dy, 0, 61 - i * 4, 3, 61 - i * 4))
            bulb(0, 18, 0, 21)
            break
          case 12:
            paperLamp(m, tint, 42, 46, 10, 100)
            break
          case 13:
            for (let j = 0; j < 5; j++) {
              const a = (j * 2 * pi) / 5
              cone(c, -11 * Math.sin(a), 31 + 11 * Math.cos(a), 0, 22, 37, 12, a)
            }
            bulb(0, 31, 2, 23)
            break
          case 14:
            radial(5, () => box(wood, 37, 49, 0, 74, 4, 19, 0.03))
            bulb(0, 40, 0, 32)
            break
          case 15:
            box(black, 0, 71, 0, 129, 5, 7)
            row(3, 50, (x) => {
              cyl(black, x, 52, 0, 2, 41, 2)
              cone(c, x, 32, 0, 42, 31, 42)
              bulb(x, 19, 0, 18)
            })
        }
        break
      case 6:
        switch (k) {
          case 0:
            post(93, 7, c)
            ring(black, 0, 91, 0, 61)
            disk(gray, 0, 91, 0, 15)
            row(3, pi / 3, (a) => ball(c, 0, 91, 0, 11, 51, 9, a))
            break
          case 1:
            cyl(c, 0, 7, 0, 44, 14, 44)
            cyl(black, 7, 15, 0, 12, 6, 12)
            break
          case 2:
            panel(c, 47, 81, 39)
            row(7, 6, (y) => box(gray, 0, 47 + y, 20, 38, 3, 3))
            break
          case 3:
            ball(glass, 0, 21, 0, 32, 41, 32)
            cyl(c, 0, 6, 0, 31, 12, 31)
            cone(c, 0, 40, 0, 21, 17, 19)
            break
          case 4:
            box(c, 0, 217, 0, 112, 37, 32)
            box(black, 0, 209, 16, 96, 7, 4)
            break
          case 5:
            panel(gray, 36, 12, 23)
            box(black, 0, 62, -16, 7, 119, 7, 0, -0.26)
            cyl(c, 0, 104, -26, 19, 43, 19, 0, -0.26)
            break
          case 6:
            panel(gray, 25, 5, 16)
            box(c, 0, 9, 0, 21, 9, 15)
            ring(c, 0, 14, 0, 15)
            break
          case 7:
            row(2, 1, (x) => box(gray, 0, 46, x * 24, 5, 124, 5, x * 1.6))
            ball(c, 0, 93, 0, 153, 12, 58)
            break
          case 8:
            row(2, 85, (x) => {
              box(gray, x, 57, 0, 4, 114, 4)
              box(gray, x, 113, 0, 4, 4, 58)
            })
            row(5, 13, (z) => box(gray, 0, 113, z, 102, 3, 3))
            box(pink, -17, 82, 26, 51, 67, 4)
            break
          case 9:
            panel(c, 99, 13, 96)
            row(2, 95, (x) => {
              m.shape('glass', white, x, 104, 0, 4, 207, 96)
              row(2, 92, (z) => box(gray, x, 105, z, 5, 211, 5))
              box(gray, x, 207, 0, 5, 5, 96)
              box(gray, x * 0.38, 208, 45, 63, 6, 5)
            })
            box(gray, 0, 202, -36, 6, 7, 22)
            row(2, 14, (x) => disk(black, x, 106, -36, 9, 11))
            box(gray, 0, 107, -43, 6, 205, 7)
            cyl(black, 0, 202, -24, 31, 6, 31)
            break
          case 10:
            table(103, 69, 41, oak)
            row(4, 11, (y, i) => box(i % 2 ? c : glass, 0, 125 + y, 0, 57, 10, 36))
            break
          case 11:
            panel(glass, 22, 4, 15)
            ball(c, 0, 7, 0, 16, 7, 12)
            break
          case 12:
            cyl(glass, 0, 10, 0, 13, 19, 13)
            row(2, 7, (x) => {
              box(c, x, 21, 0, 2, 29, 2, -x * 0.05)
              box(mint, x * 1.7, 35, 0, 3, 7, 4)
            })
            break
          case 13:
            cyl(c, 0, 9, 0, 16, 32, 16, pi / 2)
            box(black, -6, 3, 0, 7, 21, 7, 0.25)
            break
          case 14:
            panel(c, 38, 5, 38)
            box(black, 0, 5, -11, 17, 2, 7)
            break
          case 15:
            pot(gray, 0, 23, 0, 44, 46, 41)
            cyl(c, 0, 48, 0, 47, 8, 45)
            box(black, 0, 54, 0, 17, 7, 6)
        }
        break
      case 7:
        switch (k) {
          case 0:
          case 1:
            table(82, 162, k ? 44 : 128, black)
            box(white, 0, 88, k ? 12 : 63, 152, 6, 18)
            row(24, 6, (x, i) => {
              box(black, x, 91, k ? 12 : 63, 0.7, 1, 18)
              if (i % 7 !== 2 && i % 7 !== 6) box(black, x, 93, k ? 8 : 59, 3, 4, 11)
            })
            row(3, 9, (x) => box(gold, x, 6, 25, 6, 5, 21))
            if (!k) {
              box(black, 69, 123, 21, 3, 79, 3, -0.17)
              box(wood, 0, 82, -2, 141, 6, 84)
            }
            if (!k) box(black, 0, 116, -8, 164, 9, 126, -0.36)
            break
          case 2:
          case 6:
            ball(k === 2 ? oak : wood, 0, 30, 0, 49, 51, 17)
            ball(oak, 0, 57, 0, 37, 33, 13)
            box(dark, 0, 93, 0, 9, k === 2 ? 73 : 106, 9)
            disk(black, 0, 40, 9, 18)
            box(white, 0, 85, 8, 2, 97, 2)
            break
          case 3:
            disk(red, 0, 34, 0, 67, 56)
            disk(white, 0, 34, 29, 58)
            row(2, 75, (x) => {
              cyl(c, x, 73, 0, 36, 37, 36)
              cyl(gold, x, 105, -18, 46, 4, 46)
              cyl(gray, x, 54, -18, 3, 107, 3)
              cyl(white, x, 92, 0, 36, 2, 36)
              cyl(black, x, 55, 0, 37, 3, 37)
            })
            break
          case 4:
            post(134)
            cyl(gray, 0, 138, 0, 11, 31, 11, 0.95)
            ball(black, -13, 147, 0, 18, 18, 18)
            break
          case 5:
            row(8, 10, (x, i) => box([gold, red, mint, glass][i % 4], x, 7, 0, 9, 9, 46 - 3 * i))
            break
          case 7:
            post(113, 5)
            box(black, 0, 119, 0, 58, 43, 7, 0, -0.37)
            box(white, 0, 119, 4, 46, 35, 4, 0, -0.37)
            break
          case 8:
            panel(c, 74, 169, 61)
            screen(62, 61, 119, 32)
            box(black, 0, 75, 44, 72, 12, 34)
            cyl(gray, -14, 85, 48, 3, 9, 3)
            ball(gold, -14, 92, 48, 13, 13, 13)
            break
          case 9:
          case 10:
            table(82, 232, 128, k === 9 ? mint : glass)
            if (k === 10) box(white, 0, 98, 0, 3, 33, 137)
            else {
              row(2, 129, (z) => box(wood, 0, 89, z, 244, 12, 8))
              row(5, 12, (z, i) => ball([white, red, gold, c, black][i], 21, 91, z, 12, 12, 12))
            }
            break
          case 11:
            if (!hung) post(145, 6)
            ;[black, white, mint, red].forEach((col, i) => disk(col, 0, 138, i * 3, 81 - i * 22))
            break
          case 12:
            panel(wood, 58, 5, 58)
            row(8, 7, (x, i) =>
              row(8, 7, (z, j) => {
                if ((i + j) % 2) box(white, x, 3, z, 7, 5, 7)
                if (j === 0 || j === 7) cone(j ? white : black, x, 11, z, 6, 12, 6)
              }),
            )
            break
          case 13:
            panel(c, 59, 31, 42)
            row(2, 51, (x) => {
              cyl(glass, x, 31, 0, 24, 59, 24)
              cone(gold, x, 69, 0, 30, 27, 30)
            })
            break
          case 14:
            row(3, 43, (x, i) => {
              box([gold, red, mint][i], x, 21, 0, 39, 29, 28)
              disk(black, x, 9, 14, 17)
              if (i === 2) cyl(black, x, 39, 0, 10, 21, 10)
            })
            break
          case 15:
            panel(c, 59, 17, 31)
            box(glass, 0, 19, 0, 36, 19, 29)
            row(2, 39, (x) => row(2, 29, (z) => disk(black, x, 7, z, 15, 7)))
        }
        break

      case 8:
        switch (k) {
          case 0:
            post(247, 11)
            box(white, 0, 242, 0, 124, 81, 8)
            m.shape('ring', red, 0, 221, 32, 58, 58, 58, 0, pi / 2)
            break
          case 1:
            row(2, 281, (x) => box(white, x, 86, 0, 8, 172, 8))
            box(white, 0, 172, 0, 289, 8, 8)
            row(19, 15, (x) => box(gray, x, 86, 0, 2, 171, 2))
            row(10, 16, (y) => box(gray, 0, 86 + y, 0, 281, 2, 2))
            break
          case 2:
            cyl(wood, 0, 47, 0, 6, 94, 6)
            pot(oak, 0, 66, 0, 12, 57, 12)
            ball(white, 18, 7, 0, 13, 13, 13)
            break
          case 3:
            box(dark, 0, 22, 0, 5, 45, 6)
            ring(c, 0, 58, 0, 43)
            row(5, 6, (x) => box(white, x, 58, 0, 1, 33, 1))
            break
          case 4:
            box(gray, 0, 13, 0, 54, 6, 6)
            row(2, 41, (x) => cyl(black, x, 13, 0, 26, 13, 26, pi / 2))
            break
          case 5:
            panel(black, 81, 21, 191)
            row(2, 71, (x) => box(c, x, 67, -65, 6, 135, 7))
            screen(69, 36, 126, -65)
            break
          case 6:
            row(2, 106, (x) => {
              ring(black, x, 34, 0, 66)
              row(6, pi / 6, (a) => box(gray, x, 34, 0, 1.3, 57, 1, a))
              disk(black, x, 34, 0, 8)
            })
            box(c, 46, 65, 0, 6, 77, 6, 0.21)
            box(black, 39, 101, 0, 6, 7, 43)
            ring(gray, 0, 30, 5, 19)
            box(black, 0, 30, 7, 5, 25, 5, 0.45)
            row(2, 54, (x) => box(c, x, 34, 0, 56, 5, 4))
            row(2, 53, (x) => box(c, x, 56, 0, 6, 81, 6, -x * 0.029))
            box(c, 0, 77, 0, 105, 7, 7)
            box(black, -39, 86, 0, 32, 9, 22)
            break
          case 7:
            box(c, 0, 12, 0, 99, 6, 29)
            row(2, 64, (x) => row(2, 21, (z) => disk(black, x, 6, z, 12, 11)))
            break
          case 8:
            row(2, 162, (x) => row(2, 72, (z) => box(wood, x, 98, z, 9, 215, 9, 0, z * 0.01)))
            box(wood, 0, 195, 0, 194, 12, 12)
            row(2, 54, (x) => box(gray, x, 118, 0, 3, 154, 3))
            box(c, 0, 41, 0, 62, 7, 39)
            break
          case 9:
            box(c, 0, 69, 0, 252, 12, 61, -0.53)
            row(2, 49, (z) => box(wood, -103, 68, z, 7, 136, 7))
            row(6, 21, (y) => box(oak, -103, 68 + y, 0, 9, 6, 91))
            break
          case 10:
            cone(glass, 0, 27, 0, 53, 56, 42)
            box(oak, 0, 54, 0, 266, 9, 32, 0.29)
            row(2, 219, (x) => box(c, x, 65 + x * 0.29, 0, 36, 7, 41, 0.29))
            break
          case 11:
            panel(oak, 188, 23, 174)
            box('#ffe5a4', 0, 22, 0, 173, 5, 159)
            cone(c, 26, 41, 0, 39, 41, 39)
            break
          case 12:
            cone(c, 0, 98, 0, 292, 195, 292)
            cone(dark, 0, 56, 86, 113, 114, 104)
            break
          case 13:
            row(2, 234, (x) => box(wood, x, 76, 0, 11, 153, 12))
            row(7, 34, (x) => box(c, x, 61 + x * x * 0.006, 0, 42, 9, 87, x * 0.008))
            break
          case 14:
            radial(3, () => box(gray, 26, 38, 0, 5, 84, 5, 0.32))
            pot(black, 0, 80, 0, 91, 41, 91)
            row(8, 8, (z) => box(gray, 0, 103, z, 63, 3, 4))
            break
          case 15:
            panel(white, 329, 21, 211)
            m.shape('pool', white, 0, 21, 0, 299, 6, 184)
            row(2, 54, (x) => {
              m.shape('ring', gray, x, 31, 98, 47, 47, 47, 0, pi / 2, pi / 2)
              box(gray, x, 24, 78, 4, 32, 4)
            })
            row(3, 8, (y) => box(gray, 0, 14 + y, 77, 58, 3, 6))
            row(8, 33, (x, i) => box('#b4f1ed', x, 24.7, Math.sin(i * 2) * 69, 24, 0.65, 2))
            m.shape('ring', pink, -88, 27, 14, 68, 68, 68, 0, pi / 2)
        }
        break
      case 9:
        switch (k) {
          case 0:
            potPlant(66)
            cyl(leaf, 0, 53, 0, 17, 69, 17)
            row(2, 30, (x) => ball(leaf, x, 51, 0, 15, 35, 16, -x * 0.03))
            ball(pink, 0, 89, 0, 15, 15, 15)
            break
          case 1:
            row(5, 18, (x, i) => {
              cyl(leaf, x, 104, 0, 8, 208, 8)
              row(5, 33, (y) => ball(mint, x + 9, 113 + y, 0, 36, 11, 8, i * 0.5))
            })
            break
          case 2:
          case 3:
            cyl(leaf, 0, 52, 0, 5, 102, 5)
            row(2, 12, (x) => ball(leaf, x, 43, 0, 32, 15, 14, x * 0.084))
            if (k === 2) {
              disk(gold, 0, 112, 0, 53, 16)
              disk(dark, 0, 112, 9, 32)
            } else pot(pink, 0, 109, 0, 34, 29, 34)
            break
          case 4:
            panel(wood, 67, 16, 43)
            cyl(dark, 0, 39, 0, 11, 51, 11, 0.34)
            row(3, 21, (x) => ball(mint, x, 64 + x * 0.48, 0, 45, 27, 37))
            break
          case 5:
            row(2, 152, (x) => box(wood, x, 88, 0, 12, 176, 14))
            for (let j = 0; j <= 12; j++) {
              const a = (pi * j) / 12
              ball(leaf, 76 * Math.cos(a), 174 + 72 * Math.sin(a), 0, 41, 39, 39)
              ball(pink, 76 * Math.cos(a), 173 + 72 * Math.sin(a), 19, 17, 18, 16)
            }
            break
          case 6:
            cyl(leaf, 0, 4, 0, 64, 7, 64)
            radial(7, () => ball(pink, 9, 12, 0, 21, 18, 9, 0.44))
            ball(gold, 0, 18, 0, 14, 12, 14)
            break
          case 7:
            ball(leaf, 0, 46, 0, 133, 92, 91)
            row(6, 19, (x, i) => ball(red, x, 64 + (i % 2) * 15, 28, 24, 22, 25))
            break
          case 8:
            potPlant(127)
            radial(13, () => ball(mint, 32, 72, 0, 88, 16, 19, 0.75))
            break
          case 9:
            panel(glass, 181, 139, 142)
            row(2, 87, (x) => box(c, x * 0.55, 166, 0, 112, 10, 155, -x * 0.007))
            row(4, 59, (x) => box(white, x, 72, 72, 6, 145, 6))
            break
          case 10:
            radial(9, () => ball(gray, 53, 9, 0, 31, 25, 31))
            radial(4, () => cone(red, 15, 33, 0, 29, 61, 33))
            cone(gold, 0, 42, 0, 28, 92, 28)
            break
          case 11:
            cyl(gray, 0, 41, 0, 121, 82, 121)
            cyl(black, 0, 82, 0, 94, 3, 94)
            row(2, 107, (x) => box(wood, x, 127, 0, 11, 143, 13))
            cone(red, 0, 212, 0, 197, 75, 196)
            break
          case 12:
            pot(white, 0, 98, 0, 99, 193, 117, 0, pi)
            cone(red, 0, 219, 0, 152, 84, 152)
            row(2, pi / 2, (a) => box(oak, 0, 163, 69, 21, 237, 8, a + 0.58))
            disk(wood, 0, 163, 79, 35)
            break
          case 13:
            box(wood, 0, 46, 0, 115, 44, 75)
            row(2, 83, (x) => disk(black, x, 23, 39, 46, 12))
            row(2, 51, (z) => box(oak, 77, 58, z, 66, 9, 9, 0.2))
            break
          case 14:
            cyl(c, 0, 19, 0, 43, 39, 43)
            cyl(c, -32, 28, 0, 9, 46, 9, 0.9)
            ring(c, 24, 21, 0, 31)
            break
          case 15:
            post(126, 8, wood)
            box(oak, 0, 143, 0, 44, 43, 41)
            disk(black, 0, 143, 21, 19)
            cone(red, 0, 176, 0, 79, 37, 79)
        }
        break
      case 10:
        switch (k) {
          case 0:
            panel(oak, 108, 82, 97)
            row(2, 63, (x) => box(red, x, 96, 0, 79, 11, 116, -x * 0.018))
            box(dark, 0, 27, 49, 49, 54, 5)
            disk(dark, 0, 54, 49, 49)
            break
          case 1:
            panel(wood, 89, 12, 65)
            row(3, 29, (x, i) => {
              cyl(oak, x, 31 + i * 26, 0, 13, 62 + i * 52, 13)
              cyl(c, x, 62 + i * 52, 0, 49, 11, 49)
            })
            break
          case 2:
            ball(c, 0, 37, 0, 87, 78, 81)
            disk(dark, 0, 32, 33, 47, 13)
            row(2, 46, (x) => cone(c, x, 75, 0, 23, 29, 18))
            break
          case 3:
            pot(c, 0, 8, 0, 36, 16, 36, 0, pi)
            cyl(dark, 0, 15, 0, 28, 3, 28)
            break
          case 4:
            box(white, 0, 7, 0, 34, 8, 9)
            row(2, 31, (x) => row(2, 9, (z) => ball(white, x, 6, z, 12, 12, 12)))
            break
          case 5:
            cyl(wood, 0, 5, 0, 55, 9, 55)
            radial(12, () => box(gold, 24, 41, 0, 2, 68, 2))
            cone(c, 0, 81, 0, 58, 31, 58)
            break
          case 6:
            panel(wood, 64, 6, 27)
            ring(c, 0, 37, 0, 62)
            row(3, pi / 3, (a) => box(gray, 0, 37, 0, 3, 57, 3, a))
            break
          case 7:
            ball(white, 0, 23, 0, 39, 49, 38)
            ball(c, 0, 49, 0, 46, 41, 39)
            row(2, 18, (x) => ball(c, x, 79, 0, 12, 44, 13, -x * 0.02))
            eyes(52, 18)
            break
          case 8:
            ball(gold, 0, 13, 0, 39, 25, 34)
            ball(gold, 0, 31, 6, 28, 28, 28)
            ball(red, 0, 28, 21, 17, 6, 13)
            eyes(35, 18)
            break
          case 9:
            panel(black, 26, 42, 21)
            box(c, 0, 53, 0, 42, 28, 29)
            eyes(56, 15)
            row(2, 38, (x) => box(c, x, 28, 0, 9, 26, 11))
            break
          case 10:
            cyl(white, 0, 41, 0, 29, 71, 29)
            cone(red, 0, 93, 0, 32, 39, 32)
            radial(3, () => cone(c, 17, 19, 0, 17, 41, 19))
            disk(glass, 0, 54, 14, 16)
            break
          case 11:
            pot(wood, 0, 11, 0, 83, 22, 32)
            box(wood, 0, 48, 0, 3, 83, 4)
            cone(white, 13, 52, 0, 38, 57, 6, 0.31)
            break
          case 12:
            panel(oak, 45, 36, 6)
            box(white, 0, 18, 4, 39, 31, 2)
            ball(gold, 10, 24, 6, 9, 9, 3)
            cone(mint, -4, 12, 6, 26, 19, 2)
            break
          case 13:
            row(3, 24, (x, i) => {
              cone(mint, x, 23, 0, 48, 49 + i * 12, 46)
              cone(white, x, 44 + i * 5, 0, 19, 17, 18)
            })
            break
          case 14:
            ring(black, 0, 52, 0, 21)
            panel(c, 37, 52, 25)
            box(oak, 0, 17, 15, 29, 21, 12)
            break
          case 15:
            panel(c, 49, 72, 29)
            row(2, 36, (x) => {
              disk(black, x, 3, 9, 9)
              box(gray, x * 0.61, 82, 0, 4, 41, 4)
            })
            box(black, 0, 102, 0, 28, 4, 6)
        }
        break
    }
  }
  m.at(0, 0, 0, 0, draw, 0.01)
}
