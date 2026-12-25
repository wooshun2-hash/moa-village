import { painted } from './look.js'
import { drawPattern } from './patterns.js'
import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three'
const cache = new Map()
// `tinted` makes the pattern in greys, so that a chosen colour comes out as that colour.
export function surface(type, i, tinted = false) {
  const key = type + i + tinted
  if (cache.has(key)) return cache.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  const bg = '#ffffff'
  let seed = 53
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function rect(color, x, y, w, h) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function grid(cols, rows, draw) {
    const w = 512 / cols,
      h = 512 / rows
    for (let u = 0; u < cols; u++) for (let v = 0; v < rows; v++) draw(u * w, v * h, w, h, u, v)
  }
  function tile(cols, rows, joint, stagger = false) {
    rect(joint, 0, 0, 512, 512)
    grid(cols, rows, (x, y, w, h, u, v) => {
      const left = x + (stagger && v % 2 ? w / 2 : 0)
      for (let a of [left, left - 512]) {
        rect(bg, a + 1, y + 1, w - 2, h - 2)
        rect('rgba(64,26,14,' + rand() * 0.099 + ')', a + 1, y + 1, w - 2, h - 2)
      }
    })
  }
  rect(bg, 0, 0, 512, 512)
  if (type !== 'wall') {
    // These cover whole rooms, so they are drawn finer.
    canvas.width = canvas.height = 1024
    ctx.scale(2, 2)
    drawPattern(ctx, type, i, rand)
  }
  if (type === 'wall') {
    // Walls that are more than a coat of paint: blocks, logs, boards and bricks, to be tinted.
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
