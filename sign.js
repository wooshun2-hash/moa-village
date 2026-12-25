// The plate with a number and a name that stands in front of every plot.
import * as T from 'three'
import { painted } from './look.js'

const face = new T.PlaneGeometry(0.68, 0.39)
const font = '"Pretendard Variable", sans-serif'
const plates = new Map()
function plate(number, name, redraw) {
  const key = number + '|' + name
  if (plates.has(key)) return plates.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 368
  const ctx = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  function draw() {
    ctx.fillStyle = '#f7f4ea'
    ctx.fillRect(0, 0, 640, 368)
    ctx.fillStyle = '#24508f'
    ctx.beginPath()
    ctx.roundRect(14, 14, 612, 340, 34)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `800 176px ${font}`
    ctx.fillText(number, 320, 122)
    // A long name is written smaller.
    let size = 92
    do ctx.font = `700 ${size}px ${font}`
    while (ctx.measureText(name).width > 560 && (size -= 4) > 30)
    ctx.fillText(name, 320, 276)
    map.needsUpdate = true
  }
  draw()
  document.fonts?.load(`800 92px ${font}`, number + name).then(() => {
    draw()
    redraw()
  })
  const material = painted(new T.MeshStandardMaterial({ map, roughness: 0.7 }))
  plates.set(key, material)
  return material
}
export function signPlate(number, name, redraw) {
  const material = plate(String(number), name, redraw)
  const g = new T.Group()
  for (const side of [1, -1]) {
    const mesh = new T.Mesh(face, material)
    mesh.position.z = side * 0.036
    if (side < 0) mesh.rotation.y = Math.PI
    mesh.receiveShadow = true
    g.add(mesh)
  }
  return g
}
