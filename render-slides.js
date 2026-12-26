// Draws the pictures of the slides a village comes with: how a house grows, and one house seen from
// above, from the front and from the right. The worksheet shows the last three as well.
import { chromium } from 'playwright-core'
import { writeFileSync, mkdirSync } from 'node:fs'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false,
  cacheDir: 'node_modules/.catalog-vite',
  server: { host: '127.0.0.1', port: 5177, watch: null },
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
  const pictures = await page.evaluate(async () => {
    const { lookup, part, starter } = await import('/catalog.js')
    const { neighbor, vacant } = await import('/demo.js')
    const { addRoom, blank, withOpenings } = await import('/plan.js')
    const { Model } = await import('/shapes.js')
    const { houseModel, sample } = await import('/house.js')
    const T = await import('/node_modules/three/build/three.module.js')
    const room = addRoom(blank(), { x: 4, z: 3 }, { x: 16, z: 12 })
    const bare = { ...vacant(), plans: [room, blank()] }
    const open = { ...bare, plans: [withOpenings(room), blank()] }
    const { raw: _, roofless: __, ...walls } = open
    const roofed = { ...walls, facade: 8, roof: 0, window: 0, bare: undefined }
    const garden = [
      part('garden0', -4.1, 1.6),
      part('garden16', -1.75, 2.75),
      part('garden16', 1.75, 2.75),
      part('garden11', 4.3, 2.6),
    ]
    // The plan is the ground floor without a roof, with the things in it.
    const things = starter(0).parts.filter((p) => lookup[p.id].room !== 5)
    const inner = { ...walls, facade: 8, roofless: true, floor: 0, parts: things }
    const furnished = { ...roofed, parts: garden }
    const scene = new T.Scene()
    scene.add(new T.HemisphereLight(0xfffaff, 0xffe0c9, 1.9))
    const sun = new T.DirectionalLight(0xfff5de, 2.2)
    sun.position.set(-4, 8, 7)
    scene.add(sun)
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 200)
    const shot = (house, [x, y, z], w, h, wide, tall, at, cut = false) => {
      const group = new T.Group()
      for (const [i, one] of [house].flat().entries()) {
        const m = new Model()
        houseModel(m, one, cut)
        delete m.parts.shade
        const g = m.group()
        g.position.set(
          ...(Array.isArray(house)
            ? [
                [0, 0, 2.5],
                [-6.4, 0, -2.5],
                [6.4, 0, -2.5],
              ][i]
            : [0, 0, 0]),
        )
        group.add(g)
      }
      scene.add(group)
      renderer.setSize(w, h)
      renderer.clear()
      Object.assign(camera, { left: -wide / 2, right: wide / 2, top: tall / 2, bottom: -tall / 2 })
      camera.up.set(0, y > 50 ? 0 : 1, y > 50 ? -1 : 0)
      camera.position.set(at[0] + x, at[1] + y, at[2] + z)
      camera.lookAt(...at)
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
      scene.remove(group)
      return renderer.domElement.toDataURL('image/webp', 0.9)
    }
    const step = (house) => shot(house, [14, 13, 26], 640, 520, 11.6, 9.43, [0, 2.45, 0.2])
    // Little things from the garden for the edges of the worksheet.
    const { giftBox } = await import('/world.js')
    const thing = (id) => {
      const m = new Model()
      typeof id === 'number' ? giftBox(m, id) : sample(m, lookup[id])
      delete m.parts.shade
      const group = m.group()
      const box = new T.Box3().setFromObject(group)
      const middle = box.getCenter(new T.Vector3())
      const size =
        (typeof id === 'number' ? 1.45 : 1.12) * Math.max(...box.getSize(new T.Vector3()).toArray())
      scene.add(group)
      renderer.setSize(480, 480)
      renderer.clear()
      Object.assign(camera, { left: -size / 2, right: size / 2, top: size / 2, bottom: -size / 2 })
      camera.up.set(0, 1, 0)
      camera.position.copy(middle).add(new T.Vector3(8, 9, 20))
      camera.lookAt(middle)
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
      scene.remove(group)
      return renderer.domElement.toDataURL('image/webp', 0.9)
    }
    // The three views share one scale: 60 dots to a metre.
    return {
      gift: thing(4),
      dog: thing('extra160'),
      books: thing('furniture49'),
      stars: thing('extra67'),
      street: shot(
        [neighbor(3), neighbor(0), neighbor(1)],
        [3, 13, 30],
        760,
        520,
        20,
        13.7,
        [0, 2.6, 0],
      ),
      apple: thing('garden0'),
      cherry: thing('garden3'),
      flowers: thing('garden16'),
      sunflower: thing('extra146'),
      mushroom: thing('garden104'),
      step1: step(bare),
      step2: step(open),
      step3: step(roofed),
      step4: step(furnished),
      plan: shot(inner, [0, 60, 0], 540, 420, 9, 7, [0, 0, -0.25], true),
      front: shot(roofed, [0, 0, 60], 540, 420, 9, 7, [0, 3.25, 0]),
      right: shot(roofed, [60, 0, 0], 540, 420, 9, 7, [0, 3.25, -0.25]),
    }
  })
  mkdirSync('public/slides', { recursive: true })
  for (const [name, data] of Object.entries(pictures))
    writeFileSync('public/slides/' + name + '.webp', Buffer.from(data.split(',')[1], 'base64'))
} finally {
  await browser.close()
  await server.close()
}
