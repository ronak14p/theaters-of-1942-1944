import { preview } from 'vite'
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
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
  // Step the live effects clock independently of variable software raster speed.
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => raf((now) => fn(window.liveTime ?? now))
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
  async function settle() {
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    )
  }
  async function separated(a, b) {
    const [r, s] = await Promise.all([page.locator(a).boundingBox(), page.locator(b).boundingBox()])
    assert.ok(r && s)
    assert.ok(
      r.x + r.width <= s.x || s.x + s.width <= r.x || r.y + r.height <= s.y || s.y + s.height <= r.y,
      a + ' overlaps ' + b,
    )
  }
  async function capture(name) {
    await settle()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    const calls = Number(await page.getAttribute('canvas', 'data-calls'))
    console.log(name, 'overflow', overflow, 'draws', calls)
    if (name.startsWith('omaha')) assert.ok(calls > 0 && calls <= 400)
    const small = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button,input'))
        .filter((el) => el.offsetWidth && (el.offsetWidth < 44 || el.offsetHeight < 44))
        .map((el) => el.id),
    )
    assert.deepEqual(small, [])
    assert.equal(overflow, 0)
    await page.screenshot({ path: folder + '/' + name + '.png', timeout: 30000 })
  }
  async function socialCard() {
    await page.keyboard.press('h')
    await page.setViewportSize({ width: 1200, height: 630 })
    await settle()
    await page.evaluate(() => {
      const panel = document.createElement('div')
      panel.id = 'cover'
      panel.style.cssText =
        'position:fixed;inset:0;background:linear-gradient(0deg,#05131efa,transparent 48%);display:flex;align-items:flex-end;padding:0 0 35px 46px;gap:20px'
      const star = document.querySelector('#brand svg').cloneNode(true)
      star.style.cssText = 'width:104px;height:64px;fill:#ffda95;stroke:none'
      const text = document.createElement('div')
      text.style.cssText = 'font:52px Georgia,serif;letter-spacing:-1px'
      text.innerHTML =
        '<div style="color:#ffda95;font:600 15px monospace;letter-spacing:4px;margin-bottom:5px">MIDWAY &nbsp; / &nbsp; 4 JUNE 1942</div>Theaters of 1942–1944'
      panel.append(star, text)
      document.body.append(panel)
    })
    const image = await page.screenshot()
    const png = execFileSync(
      'magick',
      [
        'png:-',
        '-strip',
        '-dither',
        'FloydSteinberg',
        '-define',
        'dither:diffusion-amount=55%',
        '-colors',
        '256',
        'PNG8:-',
      ],
      {
        input: image,
        env: { ...process.env, MAGICK_THREAD_LIMIT: '2', MAGICK_OCL_DEVICE: 'OFF' },
      },
    )
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630])
    assert.ok(png.length < 400000, 'Social card size ' + png.length)
    await writeFile(new URL('../public/social-card.png', import.meta.url), png)
    console.log('Midway social card', png.length, 'bytes')
    await page.evaluate(() => document.querySelector('#cover').remove())
    await page.keyboard.press('h')
    await page.setViewportSize({ width: 1440, height: 900 })
  }
  async function inspectorLayouts() {
    await page.keyboard.press('r')
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.click('#inspect')
    await page.locator('#list button').first().click()
    for (const [width, height] of [
      [1280, 720],
      [1024, 768],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height })
      await settle()
      await separated('aside', '#utility')
      await separated('aside', '#camera')
      if (width === 844) {
        await page.locator('aside').evaluate((el) => (el.scrollTop = el.scrollHeight))
        const facts = await page.locator('#details em').boundingBox()
        const card = await page.locator('aside').boundingBox()
        assert.ok(facts.y >= card.y && facts.y + facts.height <= card.y + card.height)
      }
      await capture('inspector-' + width + 'x' + height)
    }
    // Return to the original projection after a real orbit. Identical rendered
    // pixels prove the resize path preserved both bearing and zoom.
    await page.setViewportSize({ width: 1024, height: 768 })
    await settle()
    const before = await page.screenshot()
    await page.mouse.move(320, 330)
    await page.mouse.down()
    await page.mouse.move(413, 366, { steps: 2 })
    await page.mouse.up()
    await settle()
    const rotated = await page.screenshot()
    assert.ok(!before.equals(rotated))
    await page.setViewportSize({ width: 1000, height: 750 })
    await settle()
    await page.setViewportSize({ width: 1024, height: 768 })
    await settle()
    assert.ok(rotated.equals(await page.screenshot()), 'Inspector orbit changed during resize')
    await page.click('#close')
    await page.keyboard.press('r')
  }
  const only = process.env.CAPTURE_SCENE
  if (only) assert.ok(['omaha', 'bastogne', 'midway'].includes(only))
  for (const [i, name] of ['omaha', 'bastogne', 'midway'].entries()) {
    if (only && only !== name) continue
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.keyboard.press(String(i + 1))
    await seek(6)
    await capture(name + '-desktop')
    await seek([26.3, 29, 55][i])
    await capture(name + '-closeup')
    await seek(i === 2 ? 29 : 55)
    await capture(name + (i === 2 ? '-contact' : '-turning'))
    await seek([80, 85, 80][i])
    await capture(name + '-finale')
    if (i === 2) await socialCard()
    await seek([32, 55, 55][i])
    await page.click('#ride')
    await capture(name + '-ride')
    if (i === 1) {
      await seek(80)
      await capture('bastogne-foxhole-80')
      await seek(55)
    }
    await page.mouse.move(680, 390)
    await page.mouse.down()
    await page.mouse.move(710, 395)
    await page.mouse.up()
    assert.equal(await page.getAttribute('#ride', 'aria-pressed'), 'true')
    for (let seat = 2; seat <= 3; seat++) {
      await page.click('#seat')
      await capture(name + '-ride-' + seat)
    }
    await page.keyboard.press('r')
    await seek(55)
    if (i === 2) {
      await page.keyboard.press('h')
      await capture('cinema-mode')
      await page.keyboard.press('h')
    }
    await page.click('#quality')
    if (i === 0) {
      await seek(6)
      await page.evaluate(() => (window.liveTime = performance.now() + 1000))
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
      )
      await page.keyboard.press('f')
      await page.mouse.click(743, 536)
      assert.equal(await page.getAttribute('#strike', 'aria-pressed'), 'false')
      for (let k = 0; k < 6; k++)
        await page.evaluate(
          () =>
            new Promise((done) => {
              window.liveTime += 230
              requestAnimationFrame(() => done())
            }),
        )
      await capture('omaha-strike')
      assert.equal(await page.inputValue('#seek'), '6')
      await page.evaluate(() => delete window.liveTime)
    }
    if (i === 1) await inspectorLayouts()
    await page.setViewportSize({ width: 390, height: 844 })
    await seek(6)
    await capture(name + '-mobile')
    if (i === 1) {
      await seek(55)
      await page.click('#ride')
      await separated('#seat', '#caption')
      await separated('#seat', '#utility')
      await capture('bastogne-mobile-ride')
      await page.keyboard.press('r')
    }
    if (!only && i < 2) await page.click('#quality')
  }
  if (!only || only === 'midway') {
    await page.click('#inspect')
    await page.locator('#list button').first().click()
    assert.match(await page.innerText('#details'), /airfield/)
    await page.mouse.move(90, 240)
    await page.mouse.down()
    await page.mouse.move(175, 279, { steps: 2 })
    await page.mouse.up()
    assert.match(await page.innerText('#details'), /airfield/)
    await page.click('#close')
    await page.keyboard.press('r')
    await page.keyboard.press('m')
    await page.waitForSelector('#volume')
    await page.keyboard.press('m')
    await page.click('#speed')
    assert.equal(await page.innerText('#speed'), '2×')
    await page.keyboard.press('Space')
    assert.equal(await page.innerText('#speed'), '0.5×')
    assert.equal(await page.inputValue('#seek'), '6')
    await page.evaluate(() => document.activeElement.blur())
    await page.keyboard.press('Space')
    await page.waitForFunction(() => +document.querySelector('#seek').value > 6.05)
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
    const download = page.waitForEvent('download')
    await page.click('#photo')
    assert.match((await download).suggestedFilename(), /^omaha-.*png$/)
    await seek(89.99)
    await page.evaluate(() => document.activeElement.blur())
    await page.keyboard.press('Space')
    await page.waitForFunction(() => document.querySelector('#title h1').textContent === 'Bastogne')
    await page.keyboard.press('Space')
    await page.keyboard.press('1')
    // Exercise real renderer teardown with all three scenes cached.
    await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      gl.getExtension('WEBGL_lose_context').loseContext()
    })
    await page.waitForSelector('main')
    await page.keyboard.press('2')
    assert.equal(await page.innerText('#title h1'), 'Omaha Beach')
    assert.equal(await page.isVisible('canvas'), false)
    await page.goto(page.url() + '?scene=midway&t=55&cam=cockpit')
    await page.waitForFunction(() => document.querySelector('#seek').value === '55')
    assert.match(await page.innerText('#seat'), /SBD cockpit/)
    const offline = await browser.newPage()
    await offline.addInitScript(() => (HTMLCanvasElement.prototype.getContext = () => null))
    await offline.goto(page.url())
    assert.match(await offline.innerText('main'), /WebGL 2 is unavailable/)
    assert.equal(await offline.isVisible('main'), true)
    await offline.close()
  }
  assert.deepEqual(errors, [])
  console.log('Capture checks passed. No console or page errors.')
} finally {
  await browser?.close()
  await server.close()
}
