// Things that boxes and balls alone do not make recognisable: each is built part by part, as the
// real one is. Measures are in centimetres, z runs towards whoever uses it.
import { Matrix4, Euler } from 'three'
import { pi, white, wood, leaf, gold, dark } from './shapes.js'
const black = '#29333e',
  gray = '#94a3ac',
  red = '#ed5d4a',
  mint = '#37af94',
  pink = '#ff9bb8',
  oak = '#e6ac69',
  glass = '#76cbd8'
function row(n, gap, draw) {
  for (let i = 0; i < n; i++) draw((i - (n - 1) / 2) * gap, i)
}
// Draws with everything leaning about a point: rx towards the front, rz to the left.
function lean(m, x, y, z, rx, rz, draw) {
  const { frame } = m
  m.frame = frame
    .clone()
    .multiply(new Matrix4().makeRotationFromEuler(new Euler(rx, 0, rz, 'YXZ')).setPosition(x, y, z))
  draw()
  m.frame = frame
}
// A stick from one point to another, both in the plane that faces the user.
function stick(m, color, [x, y], [u, v], z, thick, deep = thick) {
  m.box(
    color,
    (x + u) / 2,
    (y + v) / 2,
    z,
    thick,
    Math.hypot(u - x, v - y),
    deep,
    Math.atan2(x - u, v - y),
  )
}
// The keys of a piano: `w` wide, their front edge at z.
function keyboard(m, w, y, z, deep = 17) {
  const n = 28,
    step = w / n
  m.box(white, 0, y, z - deep / 2, w, 4, deep)
  row(n + 1, step, (x, i) => {
    if (i && i < n) m.box(black, x, y + 2, z - deep / 2, 0.5, 0.6, deep)
    // Groups of two and of three.
    if (i && i < n && i % 7 !== 0 && i % 7 !== 3)
      m.box(black, x, y + 3.6, z - deep * 0.68, step * 0.58, 4, deep * 0.62)
  })
}
function grandPiano(m, tint) {
  const c = tint || black
  m.shape('grand', c, 0, 79, -7, 150, 24, 122)
  // The harp inside shows under the open lid.
  m.shape('grand', gold, 0, 91.4, -8, 140, 1.5, 110)
  row(9, 11, (x, i) => m.box(gray, x - 14, 93, 4 - i * -2.4 - 20, 1, 1, 76 - i * 4.5))
  m.round(c, 0, 68, 62, 150, 7, 27)
  for (const x of [-71.5, 71.5]) m.round(c, x, 76, 62, 7, 17, 27)
  keyboard(m, 136, 73, 74)
  m.round(c, 0, 82, 53, 138, 17, 4)
  // The music desk with a sheet on it.
  m.round(c, 0, 103, 34, 62, 23, 2.5, 0, -0.3)
  m.box(white, -9, 103, 36.2, 17, 21, 1, 0, -0.3)
  m.box(white, 9, 103, 36.2, 17, 21, 1, 0, -0.3)
  // The lid turns on the long straight side and rests on its prop.
  const open = 0.52,
    at = (d) => [-75 + d * Math.cos(open), 93 + d * Math.sin(open)]
  const [x, y] = at(75)
  m.shape('grand', c, x, y, -7, 150, 4, 122, open)
  stick(m, c, [62, 90], at(122), 18, 3)
  for (const [x, z] of [
    [-62, 44],
    [62, 44],
    [-42, -52],
  ]) {
    m.shape('pot', c, x, 38, z, 11, 62, 11)
    m.ball(gold, x, 4, z, 9, 8, 9)
  }
  // The pedals hang from the body on their lyre.
  for (const x of [-7, 7]) m.box(c, x, 40, 34, 3.5, 58, 4)
  m.round(c, 0, 13, 36, 24, 7, 11)
  row(3, 7, (x) => m.round(gold, x, 11, 45, 4, 2, 13))
}
function stagePiano(m, tint) {
  const c = tint || black
  m.round(c, 0, 82, 0, 152, 11, 38)
  m.round(c, 0, 90, -12, 152, 8, 13)
  keyboard(m, 138, 87.5, 18, 16)
  // Buttons, a small screen and the speakers.
  m.box('#8fe0d2', 0, 94.4, -11, 22, 1, 7)
  row(4, 7, (x) => {
    for (const a of [-1, 1])
      m.box([gold, red, mint, white][Math.abs(Math.round(x)) % 4], a * 32 + x, 94.4, -11, 4, 1, 4)
  })
  for (const x of [-62, 62]) row(4, 2.6, (z) => m.box(gray, x, 94.3, -12 + z, 20, 0.8, 1))
  m.round(c, 0, 104, -17, 54, 22, 2, 0, -0.22)
  m.box(white, 0, 105, -15.2, 34, 20, 0.8, 0, -0.22)
  // It stands on crossed bars.
  stick(m, gray, [-52, 5], [52, 75], -3, 5)
  stick(m, gray, [52, 5], [-52, 75], 3, 5)
  m.cyl(black, 0, 40, 0, 9, 13, 9, 0, pi / 2)
  for (const x of [-54, 54]) {
    m.round(black, x, 3.5, 0, 7, 6, 42)
    m.round(black, x, 75, 0, 7, 5, 34)
  }
}
// A guitar or a cello: a waisted body, a neck with strings, and a foot that holds it up.
function strings(m, c, { body: [w, h, d], neck, bow }) {
  const foot = bow ? 13 : 10
  for (const a of [-1, 1]) {
    stick(m, black, [a * 17, 1.5], [a * 3, foot + 12], -9, 2.5)
    m.box(black, a * 9, foot - 1, -2, 3, 3, 16)
  }
  m.box(black, 0, 24, -13, 3, 48, 3, 0, 0.16)
  lean(m, 0, foot, 0, -0.1, 0, () => {
    const edge = '#5a2f1d',
      top = foot + neck
    m.shape('guitar', edge, 0, h / 2, 0, w, h, d)
    m.shape('guitar', c, 0, h / 2, 0.6, w * 0.95, h * 0.96, d)
    const front = d / 2 + 0.6
    m.box(edge, 0, h * 0.72 + (top - h * 0.72) / 2, front, bow ? 5 : 5.5, top - h * 0.72, 3)
    if (bow) {
      // Sound holes on both sides of the bridge, and the tail piece.
      for (const a of [-1, 1]) {
        m.box(black, a * w * 0.21, h * 0.42, front, 1.6, h * 0.2, 0.8, a * 0.16)
        m.ball(black, a * w * 0.185, h * 0.53, front, 3, 3, 1.4)
        m.ball(black, a * w * 0.235, h * 0.31, front, 3, 3, 1.4)
      }
      m.box(oak, 0, h * 0.42, front + 2, 14, 7, 1.6)
      m.box(black, 0, h * 0.2, front + 1.5, 6, h * 0.3, 1.6)
      m.cyl(gray, 0, -5, 0, 1.6, 12, 1.6)
      m.box(edge, 0, top + 4, 1, 4.5, 14, 5)
      m.ball(edge, 0, top + 12, 2.4, 6, 9, 9)
    } else {
      m.cyl(edge, 0, h * 0.62, front - 0.4, w * 0.36, 1, w * 0.36, 0, pi / 2)
      m.cyl(black, 0, h * 0.62, front, w * 0.29, 1, w * 0.29, 0, pi / 2)
      m.box(edge, 0, h * 0.27, front + 0.4, 16, 3.4, 1.6)
      row(9, 4.4, (y) => m.box(gray, 0, h + 21 + y, front + 1.7, 5.4, 0.5, 0.4))
      m.round(edge, 0, top + 7, 0.6 * front, 9, 15, 2.6)
    }
    row(4, 1.1, (x) =>
      m.box(white, x, (h * 0.27 + top) / 2, front + (bow ? 2.9 : 1.9), 0.35, top - h * 0.27, 0.35),
    )
    for (const a of [-1, 1])
      row(bow ? 2 : 3, 4.5, (y) =>
        m.box(bow ? black : gold, a * 6, top + 6 + y, bow ? 1 : 3, 5, 1.8, 1.8),
      )
  })
  if (bow) {
    m.box(dark, 27, 38, 4, 1.8, 74, 1.8, 0.06)
    m.box(white, 25.4, 38, 4, 0.6, 68, 1.4, 0.06)
    m.box(black, 29, 3, 4, 5, 6, 3)
  }
}
function xylophone(m) {
  const colors = [red, '#f58a3d', gold, leaf, mint, glass, '#5a7fd0', '#a879d0']
  for (const a of [-1, 1]) m.box(wood, 0, 4, a * 12, 84, 5, 4, 0, 0, a * 0.09)
  for (const [x, d] of [
    [-41, 34],
    [41, 20],
  ])
    m.round(wood, x, 4, 0, 5, 7, d)
  colors.forEach((color, i) => {
    const x = (i - 3.5) * 9.4,
      d = 43 - i * 2.8
    m.round(color, x, 8.4, 0, 8, 2.6, d)
    for (const a of [-1, 1]) m.ball(white, x, 10, a * (12.3 - x * 0.09 * 0.9), 2, 1.4, 2)
  })
  for (const [x, turn] of [
    [-10, 0.5],
    [12, -0.35],
  ])
    m.at(x, 11, 5, turn, () => {
      m.cyl(oak, 0, 0, 0, 1.4, 30, 1.4, 0, pi / 2)
      m.ball(red, 0, 0.6, -15, 5, 5, 5)
    })
}
function poolTable(m, tint) {
  const cloth = tint || mint
  for (const x of [-96, 96]) for (const z of [-46, 46]) m.round(dark, x, 34, z, 17, 68, 17)
  m.round(wood, 0, 68, 0, 226, 20, 126)
  m.box(cloth, 0, 79, 0, 204, 3, 104)
  // Cushions between the six pockets.
  for (const a of [-1, 1]) {
    m.round(wood, 0, 81, a * 58, 232, 8, 14)
    m.round(wood, a * 109, 81, 0, 14, 8, 116)
    for (const x of [-52, 52]) m.box(cloth, x, 82, a * 50, 88, 5, 5)
    m.box(cloth, a * 100.5, 82, 0, 5, 5, 84)
    for (const x of [-101, 0, 101]) m.cyl('#1c2025', x, 81.4, a * 51, 15, 8, 15)
  }
  row(5, 0, (_, i) =>
    row(i + 1, 6.4, (z, j) =>
      m.ball(
        [red, gold, '#5a7fd0', white, '#a879d0', black][(i * 2 + j) % 6],
        44 + i * 5.7,
        83.6,
        z,
        6,
        6,
        6,
      ),
    ),
  )
  m.ball(white, -52, 83.6, 0, 6, 6, 6)
  m.cyl(oak, -78, 85, 13, 2, 92, 2, pi / 2, 0, 0.3)
}
function pingPong(m, tint) {
  const c = tint || '#2f7fa8'
  for (const x of [-84, 84]) {
    for (const z of [-46, 46]) m.box(gray, x, 36, z, 6, 72, 6)
    m.box(gray, x, 16, 0, 5, 5, 92)
  }
  m.box(c, 0, 74, 0, 232, 6, 128)
  for (const a of [-1, 1]) {
    m.box(white, 0, 77.2, a * 61.5, 228, 0.6, 2.4)
    m.box(white, a * 113, 77.2, 0, 2.4, 0.6, 124)
    m.box(black, 0, 82, a * 67, 3, 20, 3)
  }
  m.box(white, 0, 77.2, 0, 228, 0.6, 1)
  m.box(white, 0, 91, 0, 1.6, 2.4, 134)
  row(4, 3, (y) => m.box('#4d5a66', 0, 84 + y, 0, 0.8, 0.7, 132))
  row(23, 5.8, (z) => m.box('#4d5a66', 0, 84, z, 0.8, 13, 0.7))
  for (const [x, z, turn] of [
    [-78, 28, 0.6],
    [74, -30, -2.4],
  ])
    m.at(x, 78, z, turn, () => {
      m.cyl(red, 0, 0.6, 0, 17, 2, 17)
      m.box(oak, 0, 0.8, 12, 3.4, 2.4, 11)
    })
  m.ball(white, -52, 79, 12, 4, 4, 4)
}
function goal(m) {
  const w = 280,
    h = 172,
    back = -78
  for (const a of [-1, 1]) {
    m.cyl(white, a * (w / 2), h / 2, 0, 9, h, 9)
    m.box(white, a * (w / 2), 3, back / 2, 5, 5, -back)
    m.box(white, a * (w / 2), h - 2, -13, 5, 5, 27)
  }
  m.cyl(white, 0, h, 0, 9, w + 9, 9, pi / 2)
  m.box(white, 0, 3, back, w, 5, 5)
  // The net falls from behind the bar to the ground.
  const net = '#e4ebe8',
    run = back + 26,
    long = Math.hypot(h, run),
    tilt = Math.atan2(-run, h)
  for (const a of [-1, 1]) m.box(white, a * (w / 2), h / 2, -26 + run / 2, 4, long, 4, 0, tilt)
  row(17, 16.5, (x) => m.box(net, x, h / 2, -26 + run / 2, 1.3, long, 1.3, 0, tilt))
  row(17, 16.5, (x) => m.box(net, x, h - 1, -13, 1.3, 1.3, 26))
  row(10, 17, (y) => m.box(net, 0, h / 2 + y, -26 + run / 2 + (y * -run) / h, w, 1.3, 1.3))
  for (const a of [-1, 1])
    row(9, 17, (y) => {
      const deep = 26 - run * (0.5 - y / h)
      m.box(net, a * (w / 2), h / 2 + y, -deep / 2, 1.3, 1.3, deep)
    })
}
// Two legs that meet at the top, seen from the side: x, height and how far apart they stand.
function trestle(m, color, x, h, spread, thick) {
  const long = Math.hypot(h, spread)
  for (const a of [-1, 1])
    m.box(color, x, h / 2, (a * spread) / 2, thick, long, thick, 0, -a * Math.atan2(spread, h))
}
function swing(m, tint) {
  const c = tint || red
  for (const x of [-88, 88]) {
    trestle(m, wood, x, 200, 50, 9)
    m.box(wood, x, 66, 0, 7, 8, 72)
  }
  m.cyl(wood, 0, 202, 0, 12, 200, 12, pi / 2)
  for (const x of [-40, 40]) {
    for (const a of [-1, 1]) {
      m.cyl(oak, x + a * 19, 122, 0, 2.4, 152, 2.4)
      m.cyl(gray, x + a * 19, 202, 0, 14, 4, 14, pi / 2)
      m.ball(gold, x + a * 19, 44, 0, 6, 5, 6)
    }
    m.round(x < 0 ? c : tint || gold, x, 47, 0, 48, 5, 24)
  }
}
function slide(m, tint) {
  const c = tint || red
  // A deck on four posts, a ladder up and the slide down.
  for (const x of [-72, -30]) for (const z of [-27, 27]) m.box(wood, x, 76, z, 7, 152, 7)
  m.round(oak, -51, 104, 0, 50, 7, 60)
  for (const a of [-1, 1]) {
    m.round(gold, -51, 150, a * 27, 52, 6, 6)
    m.box(gold, -51, 128, a * 27, 40, 4, 4)
    stick(m, wood, [-108, 0], [-75, 122], a * 22, 6)
  }
  row(5, 1, (_, i) => m.cyl(gold, -103 + i * 5.7, 18 + i * 21, 0, 5, 46, 5, 0, pi / 2))
  const from = [-30, 108],
    to = [86, 15],
    long = Math.hypot(116, 93),
    turn = Math.atan2(-93, 116),
    mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]
  m.box(c, mid[0], mid[1], 0, long, 5, 44, turn)
  m.box(c, 101, 13.5, 0, 34, 5, 44)
  for (const a of [-1, 1]) {
    m.round(c, mid[0], mid[1] + 6, a * 23, long + 5, 17, 5, turn)
    m.round(c, 102, 19, a * 23, 36, 14, 5)
    m.box(wood, 98, 6, a * 18, 6, 12, 6)
    m.box(wood, 30, 28, a * 18, 6, 57, 6)
  }
}
function seesaw(m, tint) {
  const c = tint || red
  trestle(m, wood, -7, 52, 24, 7)
  trestle(m, wood, 7, 52, 24, 7)
  m.cyl(gray, 0, 53, 0, 7, 42, 7, 0, pi / 2)
  lean(m, 0, 57, 0, 0, 0.27, () => {
    m.round(oak, 0, 0, 0, 260, 7, 24)
    for (const a of [-1, 1]) {
      m.round(c, a * 109, 6, 0, 36, 6, 32)
      m.box(gray, a * 82, 15, 0, 4, 27, 4)
      m.cyl(gold, a * 82, 28, 0, 5, 34, 5, 0, pi / 2)
    }
  })
  // Old tyres catch the ends.
  for (const a of [-1, 1]) m.cyl(black, a * 118, 6, 0, 34, 12, 34)
}
function tent(m, tint) {
  const c = tint || mint
  m.box(dark, 0, 1.5, 0, 220, 3, 206)
  m.shape('gable', c, 0, 77, 0, 224, 150, 200)
  // The way in stands open, its two flaps turned aside.
  m.shape('gable', '#38302c', 0, 60, 98.6, 128, 114, 4)
  for (const a of [-1, 1]) {
    stick(m, white, [a * 40, 4], [a * 5, 112], 102, 13, 5)
    m.ball(gold, a * 27, 50, 105, 8, 8, 5)
  }
  for (const a of [-1, 1]) {
    stick(m, white, [a * 111, 3], [0, 153], a * 100, 6, 5)
    stick(m, white, [-a * 111, 3], [0, 153], a * 100, 6, 5)
  }
  m.box(white, 0, 153, 0, 7, 6, 214)
  for (const a of [-1, 1]) for (const z of [-82, 82]) m.box(wood, a * 113, 5, z, 5, 11, 5, a * 0.4)
  m.round(red, 0, 4, 82, 58, 4, 34)
}
function hammock(m, tint) {
  const c = tint || red,
    n = 15,
    half = 84,
    y = (x) => 52 + 46 * (x / half) ** 2
  for (const a of [-1, 1]) {
    m.cyl(wood, a * 126, 72, 0, 12, 144, 12)
    m.cyl(wood, a * 126, 3, 0, 30, 6, 30)
    m.cyl(oak, a * half, y(half), 0, 4, 88, 4, 0, pi / 2)
    for (const z of [-36, -18, 0, 18, 36]) {
      // Ropes from the bar run together at the post.
      const dx = a * (124 - half),
        dy = 122 - y(half),
        long = Math.hypot(dx, dy, z)
      m.box(
        white,
        a * half + dx / 2,
        y(half) + dy / 2,
        z / 2,
        1.5,
        long,
        1.5,
        Math.atan2(-dx, Math.hypot(dy, z)),
        Math.atan2(-z, dy),
      )
    }
  }
  for (let i = 0; i < n; i++) {
    const x0 = -half + (i * 2 * half) / n,
      x1 = x0 + (2 * half) / n
    m.box(
      i % 3 === 1 ? white : c,
      (x0 + x1) / 2,
      (y(x0) + y(x1)) / 2,
      0,
      Math.hypot(x1 - x0, y(x1) - y(x0)) + 1.5,
      3,
      80,
      Math.atan2(y(x1) - y(x0), x1 - x0),
    )
  }
  m.round(white, -60, 84, 0, 26, 9, 44, -0.6)
}
function bamboo(m, tint) {
  const c = tint || leaf
  m.cyl(dark, 0, 3, 0, 74, 6, 74)
  for (const [x, z, h, k] of [
    [-22, -6, 205, 0],
    [-8, 14, 168, 2],
    [2, -16, 228, 4],
    [15, 8, 190, 1],
    [26, -9, 150, 5],
  ]) {
    m.cyl(c, x, h / 2, z, 7, h, 7)
    for (let y = 30; y < h; y += 34) m.cyl('#4d8a3c', x, y, z, 8.4, 2.4, 8.4)
    for (let j = 0; j < 6; j++)
      m.at(x, h * (0.52 + j * 0.085), z, k + j * 2.3, () => {
        m.ball(j % 2 ? '#5fae4a' : '#7cc457', 15, 2, 0, 32, 3.4, 9, -0.35)
        m.ball('#5fae4a', 11, 5, 5, 24, 3.4, 7, 0.25)
      })
    m.ball('#7cc457', x, h + 7, z, 8, 24, 6, 0.25)
  }
}
function roses(m, tint) {
  const c = tint || red
  for (const [x, y, z, s] of [
    [0, 40, 0, 84],
    [-36, 29, 6, 58],
    [36, 31, -4, 60],
    [8, 27, 24, 54],
    [-10, 30, -24, 54],
  ])
    m.shape('grove', leaf, x, y, z, s, s * 0.92, s)
  for (const [x, y, z] of [
    [-3, 78, 14],
    [22, 70, 20],
    [-26, 62, 26],
    [44, 57, 14],
    [-56, 44, 22],
    [4, 52, 46],
    [28, 42, 45],
    [-28, 38, 41],
    [60, 36, 8],
    [-14, 74, -20],
    [24, 68, -24],
    [-46, 50, -14],
    [48, 50, -22],
    [2, 48, -45],
  ]) {
    m.ball(c, x, y, z, 15, 12, 15)
    m.ball('#ffd7cf', x, y + 4.4, z + 1, 7, 6, 7, 0.4)
  }
}
function greenhouse(m, tint) {
  const c = tint || white,
    w = 184,
    d = 142,
    wall = 112,
    top = 168
  m.round('#b98a63', 0, 6, 0, w, 12, d)
  m.box(dark, 0, 12.6, 0, w - 14, 2, d - 14)
  // Tomatoes on canes and rows of lettuce.
  row(4, 38, (x) => {
    m.box(oak, x, 52, -34, 3, 80, 3)
    row(4, 17, (y, i) => {
      m.ball(leaf, x + (i % 2 ? 6 : -6), 54 + y, -32, 25, 20, 23)
      m.ball(red, x + (i % 2 ? -8 : 9), 52 + y, -22, 9, 9, 9)
    })
    m.ball('#8fce5a', x, 19, 12, 25, 15, 25)
    m.ball(leaf, x, 19, 42, 23, 13, 23)
  })
  const post = (x, z, h) => m.box(c, x, 12 + h / 2, z, 6, h, 6)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      post((x * (w - 6)) / 2, (z * (d - 6)) / 2, wall - 12)
      post((x * (w - 6)) / 6, (z * (d - 6)) / 2, wall - 12)
    }
  const rise = top - wall,
    half = d / 2,
    long = Math.hypot(rise, half),
    tilt = Math.atan2(rise, half)
  for (const a of [-1, 1]) {
    m.shape('clearGlass', white, 0, (wall + 12) / 2, (a * (d - 6)) / 2, w - 8, wall - 14, 1.2)
    m.shape('clearGlass', white, (a * (w - 6)) / 2, (wall + 12) / 2, 0, 1.2, wall - 14, d - 8)
    m.box(c, 0, wall, (a * (d - 4)) / 2, w + 4, 6, 7)
    m.box(c, (a * (w - 6)) / 2, wall, 0, 6, 6, d)
    m.box(c, (a * (w - 6)) / 2, wall + rise / 2, 0, 5, rise, 5)
    m.shape('clearGlass', white, 0, wall + rise / 2 + 1, (a * half) / 2, w - 4, 1.2, long, 0, a * tilt)
    row(5, (w - 6) / 4, (x) => m.box(c, x, wall + rise / 2 + 1, (a * half) / 2, 5, 5, long, 0, a * tilt))
  }
  m.box(c, 0, top + 1, 0, w + 6, 7, 7)
  // The door in the middle of the front.
  m.box(c, 0, 60, d / 2 - 1, 54, 6, 5)
  m.ball(gold, 21, 66, d / 2 + 3, 6, 6, 6)
}
function coffeeMachine(m, tint) {
  const c = tint || red
  m.round(black, 0, 21, -4, 34, 42, 17)
  m.round(gray, 0, 3, 5, 35, 6, 32)
  m.round(c, 0, 38, 3, 36, 15, 32)
  m.box(white, 0, 39, 19.4, 22, 4, 1)
  for (const x of [-7, 0, 7]) m.cyl(black, x, 33.8, 19, 3, 2, 3, 0, pi / 2)
  m.cyl(gray, 0, 28.5, 9, 12, 5, 12)
  m.box(black, 0, 28.5, 20, 4, 4, 15)
  m.cyl(white, 0, 11.4, 9, 13, 11, 13)
  m.cyl('#5b3523', 0, 17, 9, 11, 0.6, 11)
  row(2, 13, (x) => m.cyl(white, x, 48, 0, 10, 6, 10))
}
function riceCooker(m, tint) {
  const c = tint || red
  m.round(white, 0, 13, 0, 38, 24, 36)
  m.round(gray, 0, 25, 0, 38.6, 2.4, 36.6)
  m.round(c, 0, 31, 0, 38, 11, 36)
  m.cyl(gray, 0, 37, -7, 9, 3, 9)
  m.round(black, 0, 14, 18, 25, 15, 1.6)
  m.box('#9fe8da', 0, 17.4, 19, 15, 5, 0.8)
  row(3, 6.4, (x, i) => m.cyl([gray, red, gray][i], x, 10.4, 19, 4, 1, 4, 0, pi / 2))
  m.round(gray, 0, 32, 19, 11, 4, 3)
}
function vacuum(m, tint) {
  const c = tint || red
  m.round(gray, 0, 4, 8, 31, 8, 14)
  m.box(c, 0, 5, 15.4, 27, 3, 1)
  lean(m, 0, 6, 4, -0.2, 0, () => {
    m.cyl(gray, 0, 38, 0, 5, 76, 5)
    // The dust cup, the motor and the grip.
    m.cyl('#bfe3e8', 0, 80, 5, 14, 17, 14)
    m.cyl(c, 0, 92, 5, 15, 8, 15)
    m.round(c, 0, 92, -5, 9, 13, 22)
    m.round(black, 0, 100, -14, 5, 5, 25)
    m.round(black, 0, 88, -21, 5, 22, 5, 0, 0.16)
    m.round(black, 0, 80, -14, 7, 6, 16)
  })
}
function iron(m, tint) {
  const c = tint || mint
  m.shape('sole', gray, 0, 1.4, 0, 30, 2.4, 15)
  m.shape('sole', c, -0.6, 5.4, 0, 27, 6, 13)
  m.shape('sole', white, -2, 9.4, 0, 21, 3, 10)
  m.round(black, -1, 18, 0, 20, 3.6, 4.4, 0.08)
  m.round(black, -9.6, 13, 0, 3.6, 10, 4.4)
  m.round(black, 7.6, 14, 0, 3.4, 9.6, 4.4, 0.35)
  m.cyl(red, 1, 11.4, 0, 5, 1.6, 5)
  m.cyl(black, -15, 9, 0, 1.6, 10, 1.6, 1.1)
}
function dryingRack(m, tint) {
  const c = tint || pink
  for (const x of [-52, 52]) {
    // Crossed legs, seen from the side.
    for (const a of [-1, 1]) m.box(gray, x + a * 1.6, 52, 0, 3, 112, 3, 0, a * 0.4)
    m.box(gray, x, 104, 0, 3.4, 3.4, 66)
    m.ball(black, x, 52, 0, 6, 6, 6)
  }
  m.box(gray, 0, 6, 21, 104, 2.4, 2.4)
  m.box(gray, 0, 6, -21, 104, 2.4, 2.4)
  row(7, 10, (z) => m.cyl(white, 0, 105, z, 2, 104, 2, pi / 2))
  // Washing folded over the rails.
  const hang = (color, x, z, w, h, back = h * 0.8) => {
    m.box(color, x, 106.4 - h / 2, z + 2, w, h, 1.4)
    m.box(color, x, 106.4 - back / 2, z - 2, w, back, 1.4)
    m.box(color, x, 106.8, z, w, 1.4, 5.4)
  }
  hang(c, -24, 30, 42, 56)
  hang(white, -24, 30.6, 42.6, 9, 8)
  hang(glass, 24, 30, 30, 40)
  for (const x of [13, 35]) m.box(glass, x, 100, 32, 14, 13, 1.6, x > 24 ? -0.5 : 0.5)
  hang(gold, 8, 0, 34, 44)
  hang(mint, -30, -20, 40, 50)
}
function cart(m, tint) {
  const c = tint || '#c98a52'
  row(7, 9.6, (z) => m.box(z % 2 ? oak : '#d99b5c', 0, 48, z, 116, 5, 9))
  for (const a of [-1, 1]) {
    // Slatted sides, and a big spoked wheel on each side.
    row(2, 12, (y) => m.box(c, 0, 64 + y, a * 33, 114, 8, 4))
    row(4, 35, (x) => m.box(wood, x, 61, a * 35.6, 5, 28, 3))
    row(2, 12, (y) => m.box(c, a * 56, 64 + y, 0, 4, 8, 64))
    m.shape('ring', dark, -8, 31, a * 45, 62, 62, 110)
    row(4, pi / 4, (turn) => m.box(wood, -8, 31, a * 45, 4, 56, 3, turn + pi / 8))
    m.cyl(gold, -8, 31, a * 47, 11, 9, 11, 0, pi / 2)
    m.box(wood, 90, 53, a * 23, 76, 6, 6, 0.09)
    m.box(wood, 47, 23, a * 23, 6, 46, 6)
  }
  m.cyl(gray, -8, 31, 0, 6, 88, 6, 0, pi / 2)
  m.box(wood, -8, 40, 0, 10, 14, 58)
  m.cyl(wood, 125, 56, 0, 6, 54, 6, 0, pi / 2)
  // The harvest.
  for (const [color, x, z, s] of [
    ['#f28c3a', -36, -12, 31],
    ['#f28c3a', -30, 17, 26],
    [mint, 2, -14, 28],
    ['#8fce5a', 5, 14, 27],
    [red, 33, -15, 20],
    [red, 36, 5, 21],
    [gold, 31, 21, 18],
  ]) {
    m.shape('soft', color, x, 50 + s * 0.42, z, s, s * 0.88, s)
    m.box('#5b8a3a', x, 50 + s * 0.9, z, 3, 7, 3, 0.2)
  }
}
function kennel(m, tint) {
  const roof = tint || red,
    w = 96,
    d = 86,
    wall = 64,
    r = 22,
    spring = 41,
    front = d / 2 - 3
  m.box(wood, 0, 4, 0, w + 6, 8, d + 8)
  for (const a of [-1, 1]) {
    m.box(oak, a * (w / 2 - 3), wall / 2 + 4, 0, 6, wall - 8, d)
    row(3, 15, (y) => m.box('#c78a4a', a * (w / 2 + 0.2), wall / 2 + 5 + y, 0, 0.8, 1.4, d))
    m.box(oak, a * (w / 4 + r / 2), wall / 2 + 4, front, w / 2 - r, wall - 8, 6)
    m.box(white, a * (r + 1.5), spring / 2 + 4, front + 2, 5, spring - 8, 6)
    for (const z of [-1, 1]) m.box(white, a * (w / 2 - 1), wall / 2 + 4, z * (d / 2 - 1), 6, wall - 8, 6)
  }
  m.box(oak, 0, wall / 2 + 4, -d / 2 + 3, w, wall - 8, 6)
  m.box('#53372a', 0, wall / 2 + 4, 4 - d / 2 + 4, w - 12, wall - 8, 2)
  // The way in is a real arch, open to the room behind.
  const steps = 12
  for (let j = 0; j < steps; j++) {
    const x = ((j + 0.5) / steps - 0.5) * 2 * r,
      low = spring + Math.sqrt(r * r - x * x)
    m.box(oak, x, (low + wall + 1) / 2, front, (2 * r) / steps + 0.2, wall + 1 - low, 6)
  }
  m.shape('arch', white, 0, spring, front + 2, 2 * r + 8, 2 * r + 8, 60)
  m.shape('gable', oak, 0, wall + 23, 0, w, 46, d)
  const slant = Math.atan2(46, w / 2)
  for (const a of [-1, 1]) {
    m.box(roof, a * 30.5, 84.5, 0, 82, 7, d + 22, -a * slant)
    // Rows of shingles.
    row(3, 23, (s) =>
      m.box(roof, a * (33 + s * 0.72), 87 - s * 0.69, 0, 23, 7, d + 23, -a * (slant - 0.09)),
    )
  }
  m.round(white, 0, 114, 0, 11, 8, d + 25)
  // A sign with a bone.
  m.round(white, 0, 79, d / 2 + 1, 32, 13, 3)
  m.box(wood, 0, 79, d / 2 + 3, 14, 3, 1.4)
  for (const x of [-7, 7]) for (const y of [-2, 2]) m.ball(wood, x, 79 + y, d / 2 + 3, 5, 5, 2)
  // Someone is home.
  const fur = '#c98a4e'
  m.round('#6fa9c9', 0, 10, 8, 78, 7, 56)
  m.shape('soft', fur, 0, 25, 6, 34, 32, 40)
  m.shape('soft', fur, 0, 38, 30, 29, 26, 26)
  m.shape('soft', white, 0, 32.5, 42, 15, 12, 13)
  m.ball(black, 0, 36, 48, 6, 4.6, 4)
  for (const a of [-1, 1]) {
    m.ball(black, a * 6.4, 41, 41.6, 3.8, 4.8, 3)
    m.ball('#8a5429', a * 14, 38, 28, 8, 20, 12, a * 0.22)
    m.shape('soft', white, a * 9, 14, 40, 10, 8, 14)
  }
}
export const crafted = {
  extra35: coffeeMachine,
  extra36: riceCooker,
  extra101: vacuum,
  extra102: iron,
  extra104: dryingRack,
  extra112: grandPiano,
  extra113: stagePiano,
  extra114: (m, tint) => strings(m, tint || oak, { body: [38, 50, 10], neck: 88 }),
  extra117: xylophone,
  extra118: (m, tint) => strings(m, tint || '#a4532c', { body: [44, 72, 13], neck: 112, bow: true }),
  extra121: poolTable,
  extra122: pingPong,
  extra129: goal,
  extra136: swing,
  extra137: slide,
  extra138: seesaw,
  extra140: tent,
  extra141: hammock,
  extra145: bamboo,
  extra151: roses,
  extra153: greenhouse,
  extra157: cart,
  extra160: kennel,
}
