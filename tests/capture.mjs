import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const folder = process.argv[2] || 'captures'
await mkdir(folder, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-dev-shm-usage',
    ],
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e)
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text())
    }
  })
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port)
  await page.waitForSelector('nav button', { timeout: 20000 })
  console.log(
    await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }),
  )
  async function seek(t) {
    await page.locator('#seek').evaluate((el, n) => {
      el.value = n
      el.dispatchEvent(new Event('input'))
    }, t)
  }
  async function capture(name) {
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    )
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    console.log(name, 'overflow', overflow)
    assert.equal(overflow, 0)
    await page.screenshot({ path: folder + '/' + name + '.png', timeout: 30000 })
  }
  for (const [i, name] of ['omaha', 'bastogne', 'midway'].entries()) {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.keyboard.press(String(i + 1))
    await seek([6, 5, 5][i])
    await capture(name + '-desktop')
    await seek([26.3, 29, 55][i])
    await capture(name + '-closeup')
    if (i === 2) {
      await page.keyboard.press('h')
      await capture('cinema-mode')
      await page.keyboard.press('h')
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await seek([6, 5, 5][i])
    await capture(name + '-mobile')
  }
  await page.click('#inspect')
  await page.locator('#list button').first().click()
  assert.match(await page.innerText('#details'), /airfield/)
  await page.click('#close')
  await page.keyboard.press('r')
  await page.keyboard.press('m')
  await page.waitForSelector('#volume')
  await page.keyboard.press('m')
  await page.click('#speed')
  assert.equal(await page.innerText('#speed'), '2×')
  await page.keyboard.press('Space')
  await page.waitForFunction(() => +document.querySelector('#seek').value > 5.05)
  await page.keyboard.press('Space')
  await page.keyboard.press('c')
  assert.equal(await page.getAttribute('#free', 'aria-pressed'), 'true')
  await page.keyboard.press('1')
  await page.keyboard.press('r')
  await page.mouse.move(110, 365)
  await page.mouse.down()
  await page.mouse.move(230, 435, { steps: 3 })
  await page.mouse.up()
  assert.equal(await page.getAttribute('#free', 'aria-pressed'), 'true')
  await page.keyboard.press('h')
  await page.mouse.click(164, 402)
  assert.equal(await page.isVisible('header'), true)
  // Exercise real renderer teardown with all three scenes cached.
  await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    gl.getExtension('WEBGL_lose_context').loseContext()
  })
  await page.waitForSelector('main')
  await page.keyboard.press('2')
  assert.equal(await page.innerText('#title h1'), 'Omaha Beach')
  assert.equal(await page.isVisible('canvas'), false)
  const offline = await browser.newPage()
  await offline.addInitScript(() => (HTMLCanvasElement.prototype.getContext = () => null))
  await offline.goto(page.url())
  assert.match(await offline.innerText('main'), /WebGL 2 is unavailable/)
  assert.equal(await offline.isVisible('main'), true)
  await offline.close()
  assert.deepEqual(errors, [])
  console.log('Interaction checks passed. No console or page errors.')
} finally {
  await browser?.close()
  await server.close()
}
