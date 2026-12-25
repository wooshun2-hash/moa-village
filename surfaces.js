import { painted } from './look.js'
import { drawPattern } from './patterns.js'
import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three'
const cache = new Map()
const facade = [
  '#c28756',
  '#cdcac0',
  '#b06143',
  '#465264',
  '#efd1a2',
  '#697784',
  '#a76639',
  '#a19481',
  '#ffe6bc',
  '#579495',
  '#9d6235',
  '#fff7dd',
  '#e5be8a',
  '#8ec9da',
  '#f2f0df',
  '#efece4',
]
// Walls that are more than a coat of paint: blocks, logs, boards and bricks.
const wall = Array(8).fill('#ffffff')
// `tinted` makes the pattern in greys, so that a chosen colour comes out as that colour.
export function surface(type, i, tinted = false) {
  const key = type + i + tinted
  if (cache.has(key)) return cache.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  const bg = { facade, wall }[type]?.[i] ?? '#ffffff',
    ink = '#31282240',
    cream = '#fff7df'
  let seed = 53
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function rect(color, x, y, w, h) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function dot(color, x, y, r) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  function line(color, x, y, x2, y2, width) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  function grid(cols, rows, draw) {
    const w = 512 / cols,
      h = 512 / rows
    for (let u = 0; u < cols; u++) for (let v = 0; v < rows; v++) draw(u * w, v * h, w, h, u, v)
  }
  function tile(cols, rows, joint, stagger = false, check = null) {
    rect(joint, 0, 0, 512, 512)
    grid(cols, rows, (x, y, w, h, u, v) => {
      const left = x + (stagger && v % 2 ? w / 2 : 0)
      for (let a of [left, left - 512]) {
        rect(check && (u + v) % 2 ? check : bg, a + 1, y + 1, w - 2, h - 2)
        rect('rgba(64,26,14,' + rand() * 0.099 + ')', a + 1, y + 1, w - 2, h - 2)
      }
    })
  }
  rect(bg, 0, 0, 512, 512)
  if (type === 'paper' || type === 'floor') {
    // These cover whole rooms, so they are drawn finer.
    canvas.width = canvas.height = 1024
    ctx.scale(2, 2)
    drawPattern(ctx, type, i, rand)
  } else if (type === 'facade') {
    switch (i) {
      case 0:
      case 9:
        grid(i ? 15 : 25, 1, (x, y, w) => {
          rect(ink, x, 0, w * 0.29, 512)
          rect('#faf3bf63', x + w * 0.3, 0, 3, 512)
        })
        break
      case 1:
        tile(3, 3, '#adaca6')
        grid(3, 3, (x, y, w, h) => {
          dot(ink, x + 15, y + 14, 4)
          dot(ink, x + w - 16, y + h - 15, 4)
        })
        break
      case 2:
      case 3:
      case 12:
        tile([6, 4][i - 2] || 5, i === 2 ? 15 : 9, i === 3 ? '#273340' : '#ede9cf', true)
        break
      case 4:
      case 13:
      case 14:
        tile(i === 4 ? 6 : 9, i === 13 ? 2 : 7, i === 4 ? '#ae7341' : '#66696b')
        break
      case 5:
      case 6:
        tile(1, i === 5 ? 20 : 11, '#583c30')
        break
      case 7:
        grid(10, 12, (x, y, w, h, u, v) => {
          const r = 15 + rand() * 7
          for (const a of [0, 512])
            for (const b of [0, 512])
              dot(v % 2 ? '#a9947f' : '#bfb29e', x + (v % 2) * 15 - a + 12, y - b + 20, r)
        })
        break
      case 8:
        grid(4, 1, (x, y, w) => {
          dot(cream, x + w / 2, 173, 61)
          rect(cream, x + 3, 173, w - 6, 339)
        })
        break
      case 10:
        tile(4, 4, '#482814')
        grid(4, 4, (x, y, w, h) => line('#70432c', x, y, x + w, y + h, 11))
        break
      case 11:
        rect(cream, 0, 0, 512, 49)
        rect('#e98b64', 0, 451, 512, 61)
        break
      case 15:
        tile(2, 2, '#b3b0a7')
        for (let j = 0; j < 30; j++) {
          const x = rand() * 512
          line('#91877a35', x, 0, x - 207, 512, rand() * 8)
        }
    }
  }
  if (type === 'wall') {
    if (i === 2) tile(4, 8, '#b9b3aa', true)
    if (i === 5)
      grid(1, 9, (x, y, w, h) => {
        rect('#ffffff', 0, y, 512, h)
        rect('#00000014', 0, y + h * 0.62, 512, h * 0.38)
        rect('#00000055', 0, y + h - 5, 512, 5)
      })
    if (i === 6) tile(1, 12, '#a9b3b3')
    if (i === 7) tile(6, 14, '#b58a78', true)
  } else if (tinted) {
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height),
      { data } = image
    const light = (k) => data[k] * 0.3 + data[k + 1] * 0.59 + data[k + 2] * 0.11
    let sum = 0
    for (let k = 0; k < data.length; k += 64) sum += light(k)
    const scale = 226 / (sum / (data.length / 64))
    for (let k = 0; k < data.length; k += 4) data[k] = data[k + 1] = data[k + 2] = light(k) * scale
    ctx.putImageData(image, 0, 0)
  }
  const map = new CanvasTexture(canvas)
  map.wrapS = map.wrapT = RepeatWrapping
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  const material = painted(new MeshStandardMaterial({ map, roughness: 0.95 }))
  cache.set(key, material)
  return material
}
