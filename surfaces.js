import { painted } from './look.js'
import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace } from 'three'
const cache = new Map()
const paper = [
  '#edc4ab',
  '#afdbd8',
  '#f1ede3',
  '#bcd79c',
  '#baccca',
  '#304969',
  '#ffe9e4',
  '#cddecd',
  '#edab90',
  '#b5d7e6',
  '#a2c9b1',
  '#fff2da',
  '#f7eed0',
  '#89c9eb',
  '#9bdddd',
  '#e8daca',
]
const floor = [
  '#ca8955',
  '#fff4dc',
  '#dfddcd',
  '#eddfcf',
  '#fffbf6',
  '#948c84',
  '#c08152',
  '#337986',
  '#b06b51',
  '#dee0a6',
  '#aaaaaa',
  '#f1c690',
  '#a6c2bf',
  '#f6eee0',
  '#5cc5df',
  '#ff9c78',
]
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
export function surface(type, i) {
  const key = type + i
  if (cache.has(key)) return cache.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  const bg = { paper, floor, facade }[type][i],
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
  if (type === 'paper') {
    switch (i) {
      case 0:
        grid(12, 1, (x) => rect(cream, x, 0, 17, 512))
        break
      case 1:
        grid(10, 6, (x, y) => dot(cream, x + 24, y + 36, 10))
        break
      case 2:
        rect('#83a79f', 0, 300, 512, 212)
        rect('#446d62', 0, 300, 512, 11)
        grid(9, 1, (x) => {
          rect(ink, x + 4, 333, 49, 155)
          rect('#94b8a7', x + 7, 337, 43, 146)
        })
        break
      case 3:
        grid(13, 1, (x) => {
          const h = 180 + rand() * 245
          for (let j = 0; j < h; j++)
            rect(x % 2 > 1 ? '#689773' : '#497855', x - j * 0.13, 512 - h + j, j * 0.26, 2)
        })
        break
      case 4:
        tile(5, 3, '#6a918c')
        grid(5, 3, (x, y, w, h) => {
          rect(ink, x + 9, y + 8, w - 18, h - 16)
          rect(bg, x + 12, y + 12, w - 24, h - 24)
        })
        break
      case 5:
        for (let j = 0; j < 110; j++) {
          const x = rand() * 512,
            y = rand() * 512
          rect(cream, x - 4, y, 11, 2)
          rect(cream, x, y - 6, 2, 15)
        }
        break
      case 6:
        grid(8, 5, (x, y) => {
          for (let a = 0; a < 6; a++)
            dot('#f09494', x + 32 + 11 * Math.cos(a * 1.047), y + 52 + 13 * Math.sin(a * 1.047), 8)
          dot('#ffdc76', x + 32, y + 52, 7)
        })
        break
      case 7:
        grid(8, 6, (x, y, w, h, u, v) => {
          if (!u) rect(ink, 0, y, 512, 28)
          if (!v) rect(ink, x, 0, 22, 512)
        })
        break
      case 8:
        grid(9, 6, (x, y, w, h) => {
          dot(cream, x + w / 2, y + h / 2, 22)
          rect(bg, x, y, w, h / 2)
        })
        break
      case 9:
        grid(7, 5, (x, y) => {
          line(cream, x + 13, y + 36, x + 33, y + 56, 6)
          line(cream, x + 33, y + 56, x + 53, y + 36, 6)
        })
        break
      case 10:
      case 11:
      case 12:
        if (i === 11) {
          rect('#d78867', 0, 251, 512, 261)
          rect('#f1c685', 321, 0, 191, 340)
          break
        }
        grid(11, 6, (x, y, w, h) => {
          if (i === 12) {
            rect('#73956b', x + 7, y, 11, h - 3)
            line('#82b33c', x + 16, y + 7, x + 28, y + 58, 8)
          } else {
            line(cream, x, y, x + w, y + h, 4)
            line(cream, x + w, y, x, y + h, 4)
          }
        })
        break
      case 13:
        grid(5, 4, (x, y) => {
          dot(cream, x + 26, y + 51, 17)
          dot(cream, x + 49, y + 42, 25)
          dot(cream, x + 72, y + 53, 15)
        })
        break
      case 14:
        for (let y = 0; y < 512; y += 62)
          for (let x = 0; x < 512; x++) rect(cream, x, y + Math.sin(x * 0.12) * 11, 2, 6)
        break
      case 15:
        grid(72, 86, (x, y, w, h, u, v) => rect((u + v) % 2 ? ink : '#ffffff80', x, y, w, 2))
    }
  } else if (type === 'floor') {
    switch (i) {
      case 0:
      case 11:
        tile(i ? 6 : 3, i ? 22 : 12, '#945c35', true)
        for (let j = 0; j < 250; j++) rect('#6235152a', rand() * 512, rand() * 512, rand() * 71, 1)
        break
      case 1:
        tile(10, 8, '#c5c8c8', false, '#374751')
        break
      case 2:
        tile(6, 5, '#a5a393')
        break
      case 3:
        for (let j = 0; j < 620; j++)
          dot([ink, '#bd8878', '#89b7ab', '#ffffff'][j % 4], rand() * 512, rand() * 512, rand() * 5)
        break
      case 4:
      case 10:
        tile(i === 4 ? 4 : 3, 3, '#a8a59b')
        if (i === 4)
          for (let j = -512; j < 512; j += 85)
            for (let y = 0; y < 512; y++)
              rect('#77889953', j + y * 0.66 + 13 * Math.sin(y * 0.077), y, 1 + rand() * 3, 2)
        break
      case 5:
        grid(17, 13, (x, y) =>
          dot(rand() < 0.45 ? '#b6b4a2' : '#d1beb1', x + 15, y + 18, 10 + rand() * 6),
        )
        break
      case 6:
        grid(8, 6, (x, y, w, h, u, v) => {
          for (let j = 0; j < 4; j++) {
            if ((u + v) % 2) rect(ink, x + (w * j) / 4, y, 3, h)
            else rect(ink, x, y + (h * j) / 4, w, 3)
          }
        })
        break
      case 7:
      case 14:
        tile(24, 18, cream, false, i === 7 ? '#fcd575' : '#529ede')
        break
      case 8:
        tile(6, 13, '#e4ccb0', true)
        break
      case 9:
        tile(4, 2, '#577049')
        grid(4, 2, (x, y, w, h) => rect('#52794a', x, y, 8, h))
        break
      case 12:
        tile(7, 6, '#a8bcac', false, '#68858e')
        break
      case 13:
        tile(7, 6, '#a98c74')
        grid(7, 6, (x, y) => {
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(0.785)
          rect('#413f3d', -9, -9, 18, 18)
          ctx.restore()
        })
        break
      case 15:
        grid(14, 1, (x, y, w, h, u) =>
          rect(['#efd292', '#e28e73', '#8ac4c0', '#a0b3e2', '#f3b9bf'][u % 5], x, 0, w - 1, h),
        )
    }
  } else {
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
        grid(10, 12, (x, y, w, h, u, v) =>
          dot(v % 2 ? '#a9947f' : '#bfb29e', x + (v % 2) * 15, y, 16 + rand() * 9),
        )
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
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const material = painted(new MeshStandardMaterial({ map, roughness: 0.95 }))
  cache.set(key, material)
  return material
}
