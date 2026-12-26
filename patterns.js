// Real building materials for walls, floors and the outside of a house, drawn on a square of 512
// that repeats every storey height (2.94 m), so 174 to the metre.
const size = 512
// The seventeenth of each kind is the bare building: blocks, screed and slab, until something is put on.
export const rough = 16
export const materials = {
  paper: [
    '#ebe5d8',
    '#f4f0e7',
    '#f3efe6',
    '#b98a5f',
    '#e6e4dd',
    '#3f5068',
    '#b9c4b1',
    '#f3f1ea',
    '#b56b52',
    '#c4c1bb',
    '#f1efe8',
    '#dccdb6',
    '#efe6d0',
    '#d9b080',
    '#efece7',
    '#d9d0c0',
    '#aeaca6',
  ],
  floor: [
    '#c99a68',
    '#eeebe4',
    '#d8cfbd',
    '#e9e5dc',
    '#f0ede8',
    '#8d8f8d',
    '#bd8d5c',
    '#f0eee9',
    '#b4705a',
    '#7d5439',
    '#bab7b0',
    '#e0c69f',
    '#b9b0a3',
    '#f1eee6',
    '#dfe5e4',
    '#a9754a',
    '#a5a39d',
  ],
  ceiling: [
    '#d9b080',
    '#7d5439',
    '#f3f1ea',
    '#ece2cf',
    '#f3efe6',
    '#bab7b0',
    '#f1eee6',
    '#efece4',
    '#efe6d0',
    '#3a3b3d',
    '#efe3c8',
    '#8d9478',
    '#ddbd8c',
    '#b98a5f',
    '#eeece6',
    '#3f5068',
    '#b0aea8',
  ],
  facade: [
    '#b58255',
    '#c2bfb8',
    '#a9593f',
    '#54585c',
    '#ddbd8c',
    '#8a9197',
    '#b07b4e',
    '#a79f92',
    '#f1ede4',
    '#5b6167',
    '#4a4038',
    '#dfcfb4',
    '#d8bf95',
    '#80807e',
    '#e4dac8',
    '#e8e5df',
    '#aeaca6',
  ],
}

export function drawPattern(ctx, type, i, rand) {
  const bg = materials[type][i]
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
  const line = (c, width, ...points) => {
    ctx.strokeStyle = c
    ctx.lineWidth = width
    ctx.beginPath()
    points.forEach(([x, y], n) => ctx[n ? 'lineTo' : 'moveTo'](x, y))
    ctx.stroke()
  }
  // Lighter above nought, darker below.
  const tone = (n) => (n > 0 ? `rgba(255,250,240,${n})` : `rgba(52,36,26,${-n})`)
  const vary = (n) => tone((rand() - 0.5) * n)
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
  const speckle = (count, strength, most = 2) => {
    for (let n = 0; n < count; n++)
      rect(vary(strength), rand() * size, rand() * size, 1 + rand() * most, 1 + rand() * most)
  }
  // Soft patches, as on trowelled plaster and poured concrete.
  const clouds = (count, strength, from = 25, to = 90) => {
    for (let n = 0; n < count; n++) {
      const x = rand() * size,
        y = rand() * size,
        r = from + rand() * (to - from),
        s = (rand() - 0.5) * strength
      wrap(() => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, tone(s))
        g.addColorStop(1, tone(s > 0 ? 0.0001 : -0.0001))
        rect(g, x - r, y - r, r * 2, r * 2)
      })
    }
  }
  const plaster = (strength) => {
    clouds(110, strength * 0.4, 15, 60)
    speckle(5200, strength * 1.3, 1.4)
  }
  // Boards lying side by side, each with its own shade, ends and grain. `up` stands them on end.
  const boards = ({ rows, lengths = 0, change = 0.24, joint = -0.32, gap = 1.6, up = false }) => {
    ctx.save()
    if (up) {
      ctx.translate(0, size)
      ctx.rotate(-Math.PI / 2)
    }
    const h = size / rows
    for (let n = 0; n < rows; n++) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, n * h, size, h)
      ctx.clip()
      rect(vary(change), 0, n * h, size, h)
      if (lengths) {
        const w = size / lengths,
          off = ((n * 0.382) % 1) * w
        for (let k = -1; k < lengths; k++) {
          const shade = vary(change)
          for (const x of k < 0 ? [off - w, off - w + size] : [k * w + off]) {
            rect(shade, x, n * h, w, h)
            rect(tone(joint), x, n * h, gap, h)
          }
        }
      }
      for (let g = 0; g < 7; g++) {
        const y = n * h + rand() * h,
          bend = (rand() - 0.5) * h * 0.4,
          a = rand() * size
        ctx.strokeStyle = tone(-0.05 - rand() * 0.08)
        ctx.lineWidth = 0.7 + rand() * 0.8
        for (const x of [a, a - size]) {
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.bezierCurveTo(x + 90, y + bend, x + 190, y - bend, x + 300, y)
          ctx.stroke()
        }
      }
      ctx.restore()
      rect(tone(joint), 0, n * h, size, gap)
      rect(tone(0.14), 0, n * h + gap, size, 1)
    }
    ctx.restore()
  }
  // Bricks and blocks laid half over each other.
  const bricks = ({ cols, rows, joint, gap = 3, change = 0.3, others = [], stagger = true }) => {
    const w = size / cols,
      h = size / rows
    rect(joint, 0, 0, size, size)
    for (let v = 0; v < rows; v++)
      for (let u = stagger && v % 2 ? -1 : 0; u < cols; u++) {
        const c = rand() < 0.3 && others.length ? others[Math.floor(rand() * others.length)] : bg,
          shade = vary(change),
          x = u * w + (stagger && v % 2 ? w / 2 : 0)
        for (const a of u < 0 ? [x, x + size] : [x]) {
          rect(c, a + gap / 2, v * h + gap / 2, w - gap, h - gap)
          rect(shade, a + gap / 2, v * h + gap / 2, w - gap, h - gap)
          rect(tone(0.16), a + gap / 2, v * h + gap / 2, w - gap, 1.3)
          rect(tone(-0.16), a + gap / 2, (v + 1) * h - gap / 2 - 1.3, w - gap, 1.3)
        }
      }
  }
  const veins = (count, colour = '118,114,116') => {
    for (let n = 0; n < count; n++) {
      let x = rand() * size,
        y = -30
      const points = [[x, y]]
      while (y < size + 30) points.push([(x += (rand() - 0.3) * 60), (y += 14 + rand() * 34)])
      wrap(() => {
        for (const [w, a] of [
          [22, 0.02],
          [8, 0.03],
          [1.3, 0.13],
        ])
          line(`rgba(${colour},${a})`, w * (0.5 + rand() * 0.7), ...points)
      })
    }
  }
  // Slats with a shadow between them.
  const slats = (n, change = 0.16) => {
    const w = size / n
    for (let k = 0; k < n; k++) {
      const g = ctx.createLinearGradient(k * w, 0, (k + 1) * w, 0)
      g.addColorStop(0, tone(-0.5))
      g.addColorStop(0.16, tone(-0.12))
      g.addColorStop(0.42, tone(0.14))
      g.addColorStop(0.8, tone(-0.06))
      g.addColorStop(1, tone(-0.46))
      rect(vary(change), k * w, 0, w, size)
      for (let j = 0; j < 3; j++) rect(tone(-0.06), k * w + rand() * w, 0, 0.9, size)
      rect(g, k * w, 0, w, size)
    }
  }
  const joints = (cols, rows, strength = -0.24, width = 2) => {
    for (let n = 0; n < cols; n++) {
      rect(tone(strength), (n * size) / cols, 0, width, size)
      rect(tone(0.12), (n * size) / cols + width, 0, 1, size)
    }
    for (let n = 0; n < rows; n++) {
      rect(tone(strength), 0, (n * size) / rows, size, width)
      rect(tone(0.12), 0, (n * size) / rows + width, size, 1)
    }
  }
  // A frame of moulding that catches the light from above.
  const moulding = (x, y, w, h, k = 1) => {
    for (const [inset, dark, light, width] of [
      [0, -0.2, 0.75, 3 * k],
      [8, 0.6, -0.12, 2 * k],
    ]) {
      const [a, b, c, d] = [x + inset, y + inset, x + w - inset, y + h - inset]
      line(tone(dark), width, [a, d], [a, b], [c, b])
      line(tone(light), width, [a, d], [c, d], [c, b])
    }
  }
  const stones = (cols, rows, colours, joint) => {
    rect(joint, 0, 0, size, size)
    const w = size / cols,
      h = size / rows
    for (let v = 0; v < rows; v++) {
      // Each course is cut into stones of different length.
      let x = (v % 2) * w * 0.4
      const end = x + size
      while (x < end - 1) {
        let long = w * (0.65 + rand() * 0.9)
        if (end - x - long < w * 0.5) long = end - x
        const c = colours[Math.floor(rand() * colours.length)],
          shade = vary(0.22),
          left = x,
          round = 4 + rand() * 5
        for (const a of [left, left - size]) {
          for (const fill of [c, shade])
            shape(fill, () => ctx.roundRect(a + 2, v * h + 2, long - 4, h - 4, round))
          rect(tone(0.18), a + 8, v * h + 3, long - 16, 1.6)
          rect(tone(-0.18), a + 8, (v + 1) * h - 5, long - 16, 1.6)
        }
        x += long
      }
    }
    speckle(2200, 0.2)
  }
  rect(bg, 0, 0, size, size)
  const papers = [
    // Silk with a faint stripe
    () => {
      for (let x = 0; x < size; x += 64) {
        rect('#e2dbcb', x, 0, 32, size)
        rect(tone(0.35), x, 0, 1.2, size)
        rect(tone(-0.07), x + 32, 0, 1.2, size)
      }
      for (let n = 0; n < size; n += 2) rect(vary(0.05), n, 0, 1, size)
    },
    () => plaster(0.07),
    // Panelling below a rail
    () => {
      speckle(1500, 0.05)
      rect('#e3dfd4', 0, 306, size, 206)
      rect('#f7f4ec', 0, 296, size, 12)
      rect(tone(-0.2), 0, 308, size, 2.5)
      for (let x = 0; x < size; x += 128) moulding(x + 14, 330, 100, 140)
      rect('#f7f4ec', 0, 488, size, 24)
      rect(tone(-0.18), 0, 487, size, 1.6)
    },
    () => slats(32),
    () => {
      for (const x of [0, 256]) {
        moulding(x + 24, 30, 208, 292)
        moulding(x + 24, 350, 208, 118)
      }
      rect('#f0eee8', 0, 488, size, 24)
      rect(tone(-0.18), 0, 487, size, 1.6)
    },
    () => plaster(0.08),
    () => plaster(0.08),
    () => boards({ rows: 14, change: 0.03, joint: -0.22 }),
    () =>
      bricks({
        cols: 12,
        rows: 36,
        joint: '#cfc3b4',
        gap: 2.6,
        change: 0.26,
        others: ['#a55d45', '#c27c61', '#9b5a48'],
      }),
    () => {
      plaster(0.12)
      joints(2, 2, -0.2)
      for (const x of [64, 192, 320, 448])
        for (const y of [64, 192, 320, 448]) shape(tone(-0.26), () => ctx.arc(x, y, 3.6, 0, 7))
    },
    () => bricks({ cols: 10, rows: 20, joint: '#cfcbc2', gap: 2.4, change: 0.07 }),
    () => plaster(0.16),
    // Mulberry paper with its fibres
    () => {
      clouds(50, 0.06)
      for (let n = 0; n < 260; n++) {
        const x = rand() * size,
          y = rand() * size,
          a = rand() * 6,
          l = 8 + rand() * 26
        line(tone(n % 3 ? -0.07 : 0.4), 0.8, [x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l])
      }
      joints(3, 2, -0.05, 1.2)
    },
    () => boards({ rows: 20, lengths: 1, change: 0.16 }),
    () => {
      veins(8)
      joints(2, 2, -0.16, 1.8)
    },
    () => {
      for (let n = 0; n < size; n += 2.5) {
        rect(vary(0.16), n, 0, 1.3, size)
        rect(vary(0.16), 0, n, size, 1.3)
      }
    },
    () => {
      bricks({
        cols: 6,
        rows: 12,
        joint: '#8f8d87',
        gap: 3.4,
        change: 0.13,
        others: ['#a5a39d', '#b6b4ae'],
      })
      speckle(4200, 0.2)
    },
  ]
  // Herringbone, one plank at a time.
  const herringbone = () => {
    const w = size / 24,
      l = w * 6
    for (let u = -8; u < 34; u++)
      for (let v = -3; v < 5; v++)
        for (const across of [0, 1]) {
          const x = u * w + (across ? 0 : 0),
            y = u * w + v * l * 2 + (across ? 0 : w)
          const [a, b] = across ? [l, w] : [w, l]
          const seed = (((u * 7 + v * 13 + across * 5) % 24) + 24) % 24
          const shade = tone((((seed * 11) % 24) / 24 - 0.5) * 0.26)
          rect(bg, x, y, a, b)
          rect(shade, x, y, a, b)
          rect(tone(-0.28), x, y, a, 1.3)
          rect(tone(-0.28), x, y, 1.3, b)
        }
  }
  const floors = [
    () => boards({ rows: 16, lengths: 2 }),
    // Marble squares in two greys
    () => {
      const w = size / 6
      for (let u = 0; u < 6; u++)
        for (let v = 0; v < 6; v++) if ((u + v) % 2) rect('#8f9493', u * w, v * w, w, w)
      veins(6, '150,148,146')
      joints(6, 6, -0.14, 1.4)
    },
    () => {
      clouds(60, 0.12, 20, 60)
      speckle(1800, 0.16)
      joints(4, 4, -0.2)
    },
    // Terrazzo
    () => {
      const chips = ['#b7b1a6', '#8f8d88', '#cdb89c', '#a79c8d', '#d8d3c8', '#766f68']
      for (let n = 0; n < 620; n++) {
        const x = rand() * size,
          y = rand() * size,
          r = 1.6 + rand() * rand() * 7,
          a = rand() * 6
        const points = Array.from({ length: 5 }, (_, k) => [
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
    () => {
      veins(9)
      joints(3, 3, -0.13, 1.6)
    },
    () => {
      bricks({
        cols: 3,
        rows: 5,
        joint: '#6b6c6a',
        gap: 3,
        change: 0.2,
        others: ['#7f8584', '#9a9893', '#85807a'],
      })
      clouds(60, 0.16, 12, 50)
      speckle(1600, 0.16)
    },
    herringbone,
    // Small white hexagons
    () => {
      rect('#c9c6be', 0, 0, size, size)
      const w = size / 16,
        h = size / 18
      for (let v = -1; v < 19; v++)
        for (let u = -1; u < 17; u++) {
          const x = (u + (((v % 2) + 2) % 2) / 2) * w,
            y = v * h
          for (const c of [bg, tone((((u * 5 + v * 3) % 7) / 7) * -0.035 - 0.001)])
            shape(c, () => {
              for (let k = 0; k < 6; k++) {
                const a = (k * Math.PI) / 3 + Math.PI / 6
                ctx.lineTo(x + Math.cos(a) * w * 0.535, y + Math.sin(a) * h * 0.61)
              }
            })
        }
    },
    () =>
      bricks({
        cols: 7,
        rows: 21,
        joint: '#cbb9a6',
        gap: 2.6,
        change: 0.26,
        others: ['#a4634f', '#bf8068'],
      }),
    () => boards({ rows: 16, lengths: 2, change: 0.3 }),
    () => {
      plaster(0.14)
      joints(1, 1, -0.14)
    },
    () => boards({ rows: 20, lengths: 2, change: 0.12, joint: -0.2 }),
    // Carpet
    () => speckle(26000, 0.34, 2.4),
    // White octagons with a small dark square at each corner
    () => {
      const w = size / 8
      clouds(30, 0.04)
      joints(8, 8, -0.16, 1.6)
      for (let u = 0; u < 9; u++)
        for (let v = 0; v < 9; v++)
          for (const [r, c] of [
            [15, '#cfcac0'],
            [13, '#5f6664'],
          ])
            shape(c, () => {
              ctx.moveTo(u * w, v * w - r)
              ctx.lineTo(u * w + r, v * w)
              ctx.lineTo(u * w, v * w + r)
              ctx.lineTo(u * w - r, v * w)
            })
    },
    () => bricks({ cols: 14, rows: 14, joint: '#f6f7f5', gap: 3, change: 0.12, stagger: false }),
    () => boards({ rows: 12, change: 0.2, joint: -0.75, gap: 5 }),
    () => {
      plaster(0.16)
      clouds(26, 0.09, 50, 130)
      speckle(2600, 0.16)
    },
  ]
  const facades = [
    () => slats(26),
    () => {
      plaster(0.13)
      joints(3, 3, -0.24)
      for (let u = 0; u < 6; u++)
        for (let v = 0; v < 6; v++)
          shape(tone(-0.28), () => ctx.arc((u + 0.5) * (size / 6), (v + 0.5) * (size / 6), 3.4, 0, 7))
    },
    () =>
      bricks({
        cols: 12,
        rows: 36,
        joint: '#cbbba8',
        gap: 2.6,
        change: 0.28,
        others: ['#96503a', '#b96c50', '#8c4c3b'],
      }),
    () => {
      bricks({
        cols: 3,
        rows: 8,
        joint: '#3e4144',
        gap: 2.6,
        change: 0.14,
        others: ['#5e6266', '#4b4f53'],
      })
      speckle(3000, 0.2)
    },
    () => {
      for (let n = 0; n < 40; n++) {
        const y = rand() * size
        line(tone(-0.05), 0.8, [0, y], [170, y + 5], [340, y - 5], [size, y])
      }
      joints(3, 2, -0.26)
    },
    () => {
      for (let y = 0; y < size; y += size / 20) {
        const h = size / 20,
          g = ctx.createLinearGradient(0, y, 0, y + h)
        g.addColorStop(0, tone(0.22))
        g.addColorStop(0.8, tone(-0.08))
        g.addColorStop(1, tone(-0.5))
        rect(g, 0, y, size, h)
      }
    },
    () => boards({ rows: 18, lengths: 1, change: 0.2, joint: -0.5, gap: 2.4 }),
    () => stones(6, 13, ['#a79f92', '#b9b0a1', '#928b81', '#c4baa8', '#9c9184'], '#6f6960'),
    () => plaster(0.1),
    // Zinc with standing seams
    () => {
      clouds(40, 0.08, 40, 120)
      for (let x = 0; x < size; x += size / 7) {
        rect(tone(-0.4), x, 0, 3, size)
        rect(tone(0.26), x + 3, 0, 2, size)
      }
    },
    () => {
      boards({ rows: 20, lengths: 0, change: 0.24, joint: -0.6, gap: 2.4, up: true })
      speckle(2600, 0.14)
    },
    () => plaster(0.17),
    () => {
      bricks({
        cols: 5,
        rows: 11,
        joint: '#b9a37e',
        gap: 2.6,
        change: 0.16,
        others: ['#cfb387', '#dfc9a3'],
      })
      speckle(2200, 0.13)
    },
    () =>
      bricks({
        cols: 12,
        rows: 36,
        joint: '#a9a8a4',
        gap: 2.4,
        change: 0.24,
        others: ['#747574', '#8d8c89', '#6c6d6d'],
      }),
    () =>
      bricks({
        cols: 12,
        rows: 36,
        joint: '#f3eee4',
        gap: 2.6,
        change: 0.14,
        others: ['#dccfb9', '#ebe3d4'],
      }),
    () => {
      veins(7)
      joints(2, 3, -0.22)
    },
    () => {
      bricks({
        cols: 6,
        rows: 12,
        joint: '#8f8d87',
        gap: 3.4,
        change: 0.13,
        others: ['#a5a39d', '#b6b4ae'],
      })
      speckle(4200, 0.2)
    },
  ]
  const ceilings = [
    () => boards({ rows: 20, lengths: 1, change: 0.16 }),
    () => boards({ rows: 18, lengths: 1, change: 0.26 }),
    () => boards({ rows: 14, change: 0.03, joint: -0.22 }),
    () => boards({ rows: 10, change: 0.05, joint: -0.16 }),
    () => plaster(0.07),
    papers[9],
    () => {
      for (const x of [0, 256]) for (const y of [0, 256]) moulding(x + 22, y + 22, 212, 212)
    },
    // Coffers, with their shade
    () => {
      for (const x of [0, 128, 256, 384])
        for (const y of [0, 128, 256, 384]) {
          rect(tone(-0.13), x + 16, y + 16, 96, 96)
          rect(tone(-0.12), x + 16, y + 16, 96, 9)
          moulding(x + 12, y + 12, 104, 104)
        }
    },
    papers[12],
    () => plaster(0.08),
    () => plaster(0.08),
    () => plaster(0.08),
    facades[4],
    () => slats(32),
    // Acoustic tiles
    () => {
      for (let n = 0; n < 2600; n++)
        shape(tone(-0.2), () => ctx.arc(rand() * size, rand() * size, 0.6 + rand() * 0.9, 0, 7))
      joints(5, 5, -0.2)
    },
    () => plaster(0.08),
    () => {
      plaster(0.12)
      joints(5, 1, -0.16)
    },
  ]
  ;({ paper: papers, floor: floors, ceiling: ceilings, facade: facades })[type][i]()
}
