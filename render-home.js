// Draws home-scene.js at twice the size it is shown and saves the pictures in public/.
import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false,
  cacheDir: 'node_modules/.home-vite',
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
  for (const [name, from, to, view] of [
    ['home', [3840, 2160], [2240, 1260], {}],
    // Phones held sideways: the house stands above a taller row of buttons.
    ['home-wide', [3728, 1720], [1864, 860], { fov: 48, look: [0, 4.3, 0] }],
    ['home-tall', [1800, 2400], [1200, 1600], { fov: 58, look: [0, 2.5, 0] }],
  ]) {
    const data = await page.evaluate(
      async ([from, to, view]) => {
        const { render } = await import('/home-scene.js')
        const image = new Image()
        image.src = render(...from, view)
        await image.decode()
        const canvas = Object.assign(document.createElement('canvas'), { width: to[0], height: to[1] })
        const pen = canvas.getContext('2d')
        pen.imageSmoothingQuality = 'high'
        pen.drawImage(image, 0, 0, ...to)
        return canvas.toDataURL('image/webp', 0.82)
      },
      [from, to, view],
    )
    writeFileSync('public/' + name + '.webp', Buffer.from(data.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
  await server.close()
}
