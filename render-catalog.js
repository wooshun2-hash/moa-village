import { chromium } from 'playwright-core'
import { writeFileSync, mkdirSync } from 'node:fs'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false,
  cacheDir: 'node_modules/.catalog-vite',
  server: { host: '127.0.0.1', port: 5176, watch: null },
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  page.on('pageerror', console.error)
  await page.route('**/main.js', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.goto(server.resolvedUrls.local[0])
  const result = await page.evaluate(async () => {
    const { items } = await import('/catalog.js')
    const { Model } = await import('/shapes.js')
    const { starter } = await import('/catalog.js')
    const { sample, houseModel } = await import('/house.js')
    const T = await import('/node_modules/three/build/three.module.js')
    const scene = new T.Scene()
    scene.add(new T.HemisphereLight(0xfffaff, 0xffe0c9, 1.8))
    const sun = new T.DirectionalLight(0xfff5de, 2.25)
    sun.position.set(-3, 7, 5)
    scene.add(sun)
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100)
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    renderer.setClearColor(0x000000, 0)
    const size = 144
    // One picture for every sixteen things in a row, so that a shelf loads only what it shows.
    const strips = []
    const strip = Object.assign(document.createElement('canvas'), { width: size * 16, height: size })
    for (let from = 0; from < items.length; from += 16) {
      const entries = items.slice(from, from + 16)
      renderer.setSize(size * 16, size)
      renderer.clear()
      renderer.autoClear = false

      for (const [index, item] of entries.entries()) {
        const model = new Model()
        sample(model, item)
        delete model.parts.shade
        const group = model.group()
        scene.add(group)
        const bounds = new T.Box3().setFromObject(group)
        if (bounds.isEmpty() || ![...bounds.min, ...bounds.max].every(Number.isFinite))
          throw Error('Invalid model ' + item.id)
        const center = bounds.getCenter(new T.Vector3())
        camera.position
          .set(0.54, item.type === 'roof' ? 0.75 : 0.43, 1)
          .multiplyScalar(18)
          .add(center)
        camera.lookAt(center)
        camera.updateMatrixWorld()
        const extent = new T.Box3()
        const matrix = new T.Matrix4()
        for (const mesh of group.children) {
          mesh.geometry.computeBoundingBox()
          for (let j = 0; j < mesh.count; j++) {
            mesh.getMatrixAt(j, matrix)
            extent.union(
              mesh.geometry.boundingBox
                .clone()
                .applyMatrix4(matrix.premultiply(camera.matrixWorldInverse)),
            )
          }
        }
        camera.zoom = 1.88 / Math.max(extent.max.x - extent.min.x, extent.max.y - extent.min.y)
        camera.position.add(
          new T.Vector3(
            (extent.max.x + extent.min.x) / 2,
            (extent.max.y + extent.min.y) / 2,
            0,
          ).applyQuaternion(camera.quaternion),
        )
        camera.updateProjectionMatrix()
        renderer.setViewport(index * size, 0, size, size)
        renderer.render(scene, camera)
        scene.remove(group)
        group.children.forEach((o) => o.dispose())
      }
      const pen = strip.getContext('2d')
      pen.clearRect(0, 0, strip.width, strip.height)
      pen.drawImage(renderer.domElement, 0, 0)
      strips.push(strip.toDataURL('image/webp', 0.86))
    }
    renderer.setSize(256, 256)
    renderer.clear()
    const icon = new Model()
    houseModel(icon, { ...starter(), parts: [] }, false)
    scene.add(icon.group())
    camera.position.set(7, 8, 17)
    camera.lookAt(0, 2.5, 0)
    camera.zoom = 0.224
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    return [renderer.domElement.toDataURL(), ...strips]
  })
  const [icon, ...strips] = result.map((data) => Buffer.from(data.split(',')[1], 'base64'))
  console.log(strips.length + ' strips rendered with valid model bounds')
  mkdirSync('shelf', { recursive: true })
  strips.forEach((data, i) => writeFileSync('shelf/' + i + '.webp', data))
  writeFileSync('public/house.png', icon)
} finally {
  await browser.close()
  await server.close()
}
