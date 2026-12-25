// Wallpapers and floors, drawn on a square of 512 that repeats every storey height (2.94 m).
// Colours stay close together so that furniture stands out against them.
export const paperColours = [
  '#f6eee0',
  '#f8f0e4',
  '#f4ecdf',
  '#e8eee2',
  '#e4e7e0',
  '#3a4c74',
  '#fbf3e9',
  '#f7f3ea',
  '#f4dccb',
  '#e3ecef',
  '#ebe2d0',
  '#f8efe0',
  '#f0f2e2',
  '#cfe4ee',
  '#d2e7e3',
  '#ece3d4',
]
export const floorColours = [
  '#d8ab78',
  '#f5eee1',
  '#e6decd',
  '#f2ede4',
  '#f6f3ee',
  '#cdbfa8',
  '#bb865a',
  '#a8d0cf',
  '#c88d71',
  '#dad7a8',
  '#cbc8c2',
  '#ecd2a8',
  '#a9beb8',
  '#f7f2e8',
  '#92d1dd',
  '#f3c9b0',
]
const size = 512

export function drawPattern(ctx, type, i, rand) {
  const bg = (type === 'paper' ? paperColours : floorColours)[i]
  const rect = (c, x, y, w, h) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  const shape = (c, draw) => {
    ctx.fillStyle = c
    ctx.beginPath()
    draw()
    ctx.fill()
  }
  const dot = (c, x, y, r) => shape(c, () => ctx.arc(x, y, r, 0, Math.PI * 2))
  const stroke = (c, width, draw) => {
    ctx.strokeStyle = c
    ctx.lineWidth = width
    ctx.beginPath()
    draw()
    ctx.stroke()
  }
  const line = (c, width, ...points) =>
    stroke(c, width, () => points.forEach(([x, y], n) => ctx[n ? 'lineTo' : 'moveTo'](x, y)))
  // Lighter above nought, darker below.
  const tone = (n) => (n > 0 ? `rgba(255,250,238,${n})` : `rgba(72,44,28,${-n})`)
  // Drawn again over every edge, so that nothing is cut off where the pattern repeats.
  const wrap = (draw) => {
    for (const x of [-size, 0, size])
      for (const y of [-size, 0, size]) {
        ctx.save()
        ctx.translate(x, y)
        draw()
        ctx.restore()
      }
  }
  // Boards lying side by side, each with its own shade, ends and grain.
  const boards = (rows, lengths, vary, colour) => {
    const h = size / rows
    for (let n = 0; n < rows; n++) {
      const w = size / lengths,
        off = ((n * 0.37) % 1) * w
      for (let k = -1; k < lengths; k++) {
        const x = k * w + off,
          shade = (rand() - 0.5) * vary
        const plank = (x) => {
          rect(colour?.(n, k) ?? bg, x, n * h, w, h)
          rect(tone(shade), x, n * h, w, h)
          rect(tone(-0.2), x, n * h, 1.6, h)
        }
        plank(x)
        if (x < 0) plank(x + size)
      }
      for (let g = 0; g < 5; g++) {
        const y = n * h + rand() * h
        rect(tone(-0.05 - rand() * 0.05), rand() * size - 100, y, 90 + rand() * 260, 0.9)
      }
      rect(tone(-0.2), 0, n * h, size, 1.6)
      rect(tone(0.16), 0, n * h + 1.6, size, 1.2)
    }
  }
  // Square tiles with a soft joint. `pick` may give a tile its own colour.
  const tiles = (n, joint, vary, gap = 2, pick) => {
    const w = size / n
    rect(joint, 0, 0, size, size)
    for (let u = 0; u < n; u++)
      for (let v = 0; v < n; v++) {
        const c = pick?.(u, v) ?? bg
        rect(c, u * w + gap / 2, v * w + gap / 2, w - gap, w - gap)
        rect(tone((rand() - 0.5) * vary), u * w + gap / 2, v * w + gap / 2, w - gap, w - gap)
      }
  }
  const speckle = (count, strength) => {
    for (let n = 0; n < count; n++)
      rect(tone((rand() - 0.5) * strength), rand() * size, rand() * size, 1 + rand() * 2, 1 + rand() * 2)
  }
  rect(bg, 0, 0, size, size)
  const papers = [
    // Stripes
    () => {
      for (let x = 0; x < size; x += 64) {
        rect('#dfe5d2', x, 0, 32, size)
        rect('#c9d3b8', x + 4, 0, 1.5, size)
        rect('#c9d3b8', x + 26.5, 0, 1.5, size)
      }
    },
    // Dots
    () => {
      for (let u = 0; u < 8; u++)
        for (let v = 0; v < 16; v++) dot('#e5b39a', u * 64 + (v % 2 ? 48 : 16), v * 32 + 16, 4.6)
    },
    // Panelling below a rail
    () => {
      rect('#b5c6b3', 0, 306, size, 206)
      rect('#d5dfd1', 0, 298, size, 10)
      rect(tone(-0.18), 0, 308, size, 2.5)
      for (let x = 0; x < size; x += 128) {
        rect(tone(-0.13), x + 16, 332, 96, 146)
        rect(tone(0.35), x + 18.5, 334.5, 96, 146)
        rect('#bccbb9', x + 18.5, 334.5, 91, 141)
      }
      rect('#a4b7a3', 0, 494, size, 18)
    },
    // Woods in the mist
    () => {
      const sky = ctx.createLinearGradient(0, 0, 0, size)
      sky.addColorStop(0, '#f1f1e6')
      sky.addColorStop(1, '#d4e0d2')
      rect(sky, 0, 0, size, size)
      for (const [c, count, tall, foot] of [
        ['#c9d8c8', 9, 210, 400],
        ['#a9c2ac', 8, 230, 460],
        ['#86a98f', 6, 215, 512],
      ]) {
        const list = Array.from({ length: count }, (_, n) => [
          ((n + rand() * 0.6) * size) / count,
          tall * (0.7 + rand() * 0.45),
        ])
        for (const shift of [-size, 0, size])
          for (const [x, h] of list)
            for (let k = 0; k < 4; k++) {
              const y = foot - h + (h * k) / 4.6,
                w = h * (0.1 + k * 0.055)
              shape(c, () => {
                ctx.moveTo(x + shift, y)
                ctx.lineTo(x + shift + w, y + h * 0.42)
                ctx.quadraticCurveTo(x + shift, y + h * 0.36, x + shift - w, y + h * 0.42)
              })
            }
        rect(c, 0, foot - 22, size, size)
      }
    },
    // Mouldings
    () => {
      for (const x of [0, 256])
        for (const [y, h] of [
          [28, 296],
          [352, 132],
        ]) {
          line(tone(-0.2), 3, [x + 28, y + h], [x + 28, y], [x + 228, y])
          line(tone(0.8), 3, [x + 28, y + h], [x + 228, y + h], [x + 228, y])
          line(tone(0.7), 2, [x + 36, y + h - 8], [x + 36, y + 8], [x + 220, y + 8])
          line(tone(-0.13), 2, [x + 36, y + h - 8], [x + 220, y + h - 8], [x + 220, y + 8])
        }
    },
    // Night sky
    () => {
      const sky = ctx.createLinearGradient(0, 0, 0, size)
      sky.addColorStop(0, '#2f3f68')
      sky.addColorStop(1, '#5b6796')
      rect(sky, 0, 0, size, size)
      for (let n = 0; n < 70; n++)
        dot(`rgba(255,244,214,${0.35 + rand() * 0.55})`, rand() * size, rand() * 430, 0.9 + rand() * 1.5)
      for (let n = 0; n < 9; n++) {
        const x = 30 + ((n * 197) % 452),
          y = 30 + ((n * 131) % 380),
          r = 6 + rand() * 5
        shape('#ffe9b0', () => {
          for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4,
              far = k % 2 ? r * 0.3 : r
            ctx.lineTo(x + Math.sin(a) * far, y - Math.cos(a) * far)
          }
        })
      }
      dot('#ffeeb9', 392, 104, 34)
      dot('#364771', 407, 94, 30)
    },
    // Small flowers
    () => {
      const bloom = (x, y, r, c, a) => {
        for (const s of [-1, 1])
          shape('#a9bd98', () =>
            ctx.ellipse(x + s * r * 1.5, y + r * 1.5, r * 1.05, r * 0.42, s * 0.7 + a, 0, 7),
          )
        for (let k = 0; k < 5; k++) {
          const t = a + (k * Math.PI * 2) / 5
          dot(c, x + Math.cos(t) * r * 0.8, y + Math.sin(t) * r * 0.8, r * 0.62)
        }
        dot('#f3cf86', x, y, r * 0.42)
      }
      for (let u = 0; u < 4; u++)
        for (let v = 0; v < 4; v++) {
          const x = u * 128 + (v % 2 ? 96 : 32),
            y = v * 128 + 50
          bloom(x, y, 14, (u + v) % 2 ? '#e8a99c' : '#efc3b2', u + v)
          bloom(((x + 56) % 480) + 12, y + 60, 7, '#e9b8ab', u * v)
        }
    },
    // Gingham
    () => {
      for (let n = 0; n < 8; n++) {
        rect('rgba(143,178,168,.36)', n * 64, 0, 32, size)
        rect('rgba(143,178,168,.36)', 0, n * 64, size, 32)
      }
    },
    // Fans
    () => {
      for (let v = -1; v < 17; v++)
        for (let u = -1; u < 9; u++) {
          const x = u * 64 + (v % 2 ? 32 : 0),
            y = v * 32 + 32
          for (const [r, c] of [
            [32, '#fdf4ea'],
            [28.5, '#efcdb8'],
            [19, '#fdf4ea'],
            [16, '#f4dccb'],
            [7, '#e6b79e'],
          ])
            shape(c, () => ctx.arc(x, y, r, Math.PI, 0))
        }
    },
    // Chevrons
    () => {
      for (let y = -64; y < size + 64; y += 32)
        line(
          (y / 32) % 2 ? '#c6d8df' : '#d7e4e9',
          14,
          ...Array.from({ length: 18 }, (_, n) => [n * 32 - 16, y + (n % 2 ? 24 : 0)]),
        )
    },
    // Diamonds
    () => {
      for (let u = 0; u < 9; u++)
        for (let v = 0; v < 5; v++) {
          const x = u * 64,
            y = v * 128
          shape(u % 2 ? '#dccfb7' : '#e2d7c2', () => {
            ctx.moveTo(x, y - 64)
            ctx.lineTo(x + 32, y)
            ctx.lineTo(x, y + 64)
            ctx.lineTo(x - 32, y)
          })
        }
      for (let u = -8; u < 17; u++)
        for (const s of [-1, 1]) line('#fbf6ec', 2.5, [u * 64 + 32, 0], [u * 64 + 32 + s * 256, size])
    },
    // Big soft shapes
    () => {
      dot('#eec58d', 128, 300, 96)
      shape('#dd9c80', () => ctx.arc(330, 512, 168, Math.PI, 0))
      shape('#eab99f', () => ctx.arc(330, 512, 112, Math.PI, 0))
      shape('#f8efe0', () => ctx.arc(330, 512, 58, Math.PI, 0))
      shape('#a9bea5', () => ctx.arc(64, 512, 104, Math.PI, 0))
      dot('#c4d2bd', 420, 150, 46)
    },
    // Bamboo
    () => {
      for (let n = 0; n < 8; n++) {
        const x = n * 64 + 18 + rand() * 16,
          c = n % 2 ? '#c3d0a8' : '#d5ddbf'
        rect(c, x, 0, n % 2 ? 11 : 8, size)
        for (let y = 30 + rand() * 60; y < size; y += 96) {
          rect('#f0f2e2', x - 1, y, 14, 3)
          if (n % 2)
            for (const s of [-1, 1])
              shape('#a9bd8b', () => ctx.ellipse(x + 5 + s * 20, y + 14, 19, 4.6, s * 0.55, 0, 7))
        }
      }
    },
    // Clouds
    () => {
      const puff = (x, y, k) => {
        for (const [a, b, r] of [
          [-24, 4, 15],
          [-6, -8, 20],
          [17, -2, 17],
          [34, 6, 11],
        ])
          dot('#f9fcfb', x + a * k, y + b * k, r * k)
        shape('#f9fcfb', () => ctx.roundRect(x - 40 * k, y + 2 * k, 86 * k, 17 * k, 9 * k))
      }
      wrap(() => {
        puff(96, 80, 1)
        puff(338, 150, 1.25)
        puff(150, 268, 0.75)
        puff(430, 318, 0.85)
        puff(72, 420, 1.2)
        puff(300, 446, 0.8)
      })
    },
    // Waves
    () => {
      for (let y = 0; y < size; y += 64)
        for (const [dy, c, w] of [
          [16, '#eef7f4', 6],
          [34, '#b5d6d0', 3],
        ])
          stroke(c, w, () => {
            for (let x = -4; x <= size + 4; x += 4)
              ctx.lineTo(x, y + dy + Math.sin((x * Math.PI) / 64) * 9)
          })
    },
    // Linen
    () => {
      for (let n = 0; n < size; n += 3) {
        rect(tone((rand() - 0.5) * 0.2), n, 0, 1.5, size)
        rect(tone((rand() - 0.5) * 0.2), 0, n, size, 1.5)
      }
    },
  ]
  const floors = [
    () => boards(16, 2, 0.3),
    () => tiles(8, '#e6dccb', 0.06, 2, (u, v) => ((u + v) % 2 ? '#aebfb2' : null)),
    () => {
      tiles(4, '#cfc5b1', 0.16, 3)
      speckle(700, 0.14)
    },
    // Terrazzo
    () => {
      const chips = ['#d99c80', '#a5bba6', '#e5bd7c', '#b9b3aa', '#8ea3a4', '#e6cdb8']
      for (let n = 0; n < 230; n++) {
        const x = rand() * size,
          y = rand() * size,
          r = 3 + rand() * rand() * 13,
          a = rand() * 6,
          points = Array.from({ length: 5 }, (_, k) => [
            a + k * 1.25 + rand() * 0.5,
            r * (0.6 + rand() * 0.5),
          ])
        wrap(() =>
          shape(chips[n % 6], () =>
            points.forEach(([t, d]) => ctx.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d)),
          ),
        )
      }
    },
    // Marble
    () => {
      tiles(2, '#dcd7cf', 0.04, 2.5)
      for (let n = 0; n < 9; n++) {
        let x = rand() * size,
          y = -20
        const points = [[x, y]]
        while (y < size + 20) points.push([(x += (rand() - 0.35) * 70), (y += 18 + rand() * 40)])
        for (const [w, a] of [
          [16, 0.035],
          [6, 0.05],
          [1.4, 0.16],
        ])
          line(`rgba(120,118,122,${a})`, w * (0.6 + rand() * 0.6), ...points)
      }
    },
    // Pebbles
    () => {
      const stones = ['#e9e0cf', '#dccfb9', '#bfb3a2', '#efe8da', '#cfc6ba', '#b7ada0']
      const n = 13,
        w = size / n
      for (let u = 0; u < n; u++)
        for (let v = 0; v < n; v++) {
          const x = (u + 0.5 + (v % 2) * 0.5) * w + (rand() - 0.5) * 8,
            y = (v + 0.5) * w + (rand() - 0.5) * 8,
            a = w * (0.4 + rand() * 0.12),
            b = w * (0.34 + rand() * 0.1),
            t = rand() * 3,
            c = stones[Math.floor(rand() * 6)]
          wrap(() => {
            shape(tone(-0.16), () => ctx.ellipse(x + 1, y + 3, a, b, t, 0, 7))
            shape(c, () => ctx.ellipse(x, y, a, b, t, 0, 7))
            shape(tone(0.3), () => ctx.ellipse(x - 3, y - 4, a * 0.5, b * 0.38, t, 0, 7))
          })
        }
    },
    // Basket parquet
    () => {
      const w = size / 6
      for (let u = 0; u < 6; u++)
        for (let v = 0; v < 6; v++)
          for (let k = 0; k < 4; k++) {
            const across = (u + v) % 2,
              x = u * w + (across ? 0 : (k * w) / 4),
              y = v * w + (across ? (k * w) / 4 : 0),
              a = across ? w : w / 4,
              b = across ? w / 4 : w
            rect(tone((rand() - 0.5) * 0.3), x, y, a, b)
            rect(tone(-0.2), x, y, across ? a : 1.4, across ? 1.4 : b)
          }
    },
    () =>
      tiles(
        18,
        '#eef4ef',
        0.1,
        3,
        () => ['#a8d0cf', '#bcdcd6', '#8fbfc4', '#d6e8e0', '#cfe3d3'][Math.floor(rand() * 5)],
      ),
    // Long bricks
    () => {
      rect('#e7d3c2', 0, 0, size, size)
      for (let v = 0; v < 16; v++)
        for (let u = -1; u < 4; u++) {
          const x = u * 128 + (v % 2 ? 64 : 0),
            shade = tone((rand() - 0.5) * 0.24)
          for (const c of [bg, shade]) rect(c, x + 1.5, v * 32 + 1.5, 125, 29)
          if (u < 0 && v % 2) for (const c of [bg, shade]) rect(c, x + size + 1.5, v * 32 + 1.5, 125, 29)
        }
    },
    // Tatami
    () => {
      for (const x of [0, 256]) {
        rect(x ? '#d5d3a2' : bg, x, 0, 256, size)
        for (let y = 0; y < size; y += 4) rect(tone(-0.07), x, y, 256, 1.4)
        for (let k = 1; k < 16; k++) rect(tone(-0.05), x + k * 16, 0, 1.2, size)
        rect('#7d8f68', x, 0, 9, size)
        rect('#7d8f68', x + 247, 0, 9, size)
        rect('#93a47c', x + 3, 0, 2, size)
        rect('#93a47c', x + 251, 0, 2, size)
      }
      rect(tone(-0.25), 0, 0, size, 2)
    },
    // Concrete
    () => {
      for (let n = 0; n < 60; n++) {
        const x = rand() * size,
          y = rand() * size,
          r = 30 + rand() * 70,
          c = tone((rand() - 0.5) * 0.07)
        wrap(() => dot(c, x, y, r))
      }
      speckle(1500, 0.18)
      for (const n of [0, 256]) {
        rect(tone(-0.16), n, 0, 2, size)
        rect(tone(-0.16), 0, n, size, 2)
      }
    },
    () => boards(26, 4, 0.22),
    // Carpet squares, laid this way and that
    () => {
      const w = size / 6
      for (let u = 0; u < 6; u++)
        for (let v = 0; v < 6; v++) {
          const turned = (u + v) % 2
          rect(turned ? '#a3b9b3' : '#b3c6c0', u * w, v * w, w, w)
          for (let k = 0; k < w; k += 3.5)
            rect(
              tone((rand() - 0.6) * 0.16),
              u * w + (turned ? k : 0),
              v * w + (turned ? 0 : k),
              turned ? 1.8 : w,
              turned ? w : 1.8,
            )
        }
    },
    // White tiles with a small diamond at every corner
    () => {
      tiles(6, '#d9d0c0', 0.05, 2.5)
      const w = size / 6
      for (let u = 0; u < 7; u++)
        for (let v = 0; v < 7; v++)
          for (const [r, c] of [
            [19, '#d9d0c0'],
            [16.5, '#8fa69b'],
          ])
            shape(c, () => {
              ctx.moveTo(u * w, v * w - r)
              ctx.lineTo(u * w + r, v * w)
              ctx.lineTo(u * w, v * w + r)
              ctx.lineTo(u * w - r, v * w)
            })
    },
    () =>
      tiles(
        14,
        '#dff2f3',
        0.08,
        3,
        () => ['#92d1dd', '#a4dbe3', '#84c6d6', '#b5e2e6'][Math.floor(rand() * 4)],
      ),
    () =>
      boards(
        12,
        2,
        0.1,
        (n) => ['#efb9a4', '#f3cf9f', '#f2e2ab', '#c3d9b0', '#a9d1cc', '#c3c0dd'][n % 6],
      ),
  ]
  ;(type === 'paper' ? papers : floors)[i]()
}
