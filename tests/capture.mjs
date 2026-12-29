import { preview } from 'vite'
import { auditGL, browserClearance } from './browser-audit.mjs'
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
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    hasTouch: true,
  })
  page.setDefaultTimeout(90000)
  const errors = []
  const screenshots = []
  const report = { screenshots }
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol !== 'blob:' && url.protocol !== 'data:' && url.origin !== origin)
      errors.push('Nonlocal request')
  })
  await page.addInitScript(auditGL)
  page.on('pageerror', (e) => {
    errors.push(e)
    console.error(e)
  })
  page.on('console', (m) => {
    if (
      m.type() === 'error' ||
      (m.type() === 'warning' && /WebGL.*(INVALID|ERROR|failed)/i.test(m.text()))
    ) {
      errors.push(m.text())
      console.error(m.text())
    }
  })
  // Step the live effects clock independently of variable software raster speed.
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => raf((now) => fn(window.liveTime ?? now))
  })
  await page.goto(origin)
  await page.waitForSelector('nav button', { timeout: 90000 })
  report.renderer = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    return gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
  })
  console.log(report.renderer)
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
    await page.evaluate(() => document.activeElement.blur())
    await settle()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    const calls = Number(await page.getAttribute('canvas', 'data-calls'))
    console.log(name, 'overflow', overflow, 'draws', calls)
    assert.ok(calls > 0 && calls <= 280, name + ' draw budget')
    assert.equal(
      await page.evaluate(() => document.querySelector('canvas').getContext('webgl2').getError()),
      0,
    )
    assert.deepEqual(await page.evaluate(() => window.glAudit.failures), [])
    assert.deepEqual(errors, [])
    const small = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button,input'))
        .filter((el) => el.offsetWidth && (el.offsetWidth < 44 || el.offsetHeight < 44))
        .map((el) => el.id),
    )
    assert.deepEqual(small, [])
    assert.equal(overflow, 0)
    const file = name + '.png'
    const { width, height } = page.viewportSize()
    const shot = await page.screenshot({ path: folder + '/' + file, timeout: 90000 })
    assert.deepEqual([shot.readUInt32BE(16), shot.readUInt32BE(20)], [width, height])
    screenshots.push({
      file,
      width,
      height,
      calls,
      overflow,
      undersized: small.length,
      scene: await page.locator('#title h1').textContent(),
      time: Number(await page.inputValue('#seek')),
    })
  }
  async function heroViews(i, name) {
    const views = [
      [
        ['higgins', 8],
        ['infantry', 23.9],
        ['sherman-dd', 55],
        ['casemate', 18],
        ['hedgehog', 21],
      ],
      [
        ['sherman', 7],
        ['panther', 29],
        ['half-track', 24],
        ['rifle-section', 29],
        ['supply', 52],
      ],
      [
        ['deck', 20.1],
        ['dauntless', 16.8],
        ['destroyer', 4],
        ['island', 18],
        ['battery', 29],
      ],
    ]
    for (const [unit, [label, t]] of views[i].entries()) {
      // Drive the public inspector and cinema controls for each field card.
      await page.evaluate(
        ([unit, t]) => {
          document.querySelector('#director').click()
          const seek = document.querySelector('#seek')
          seek.value = t
          seek.dispatchEvent(new Event('input'))
          document.querySelector('#inspect').click()
          document.querySelectorAll('#list button')[unit].click()
          document.querySelector('#hide').click()
        },
        [unit, t],
      )
      await capture(name + '-hero-' + label)
      if (label === 'higgins') {
        await seek(16.6)
        await capture('omaha-landing')
      }
      if (label === 'dauntless') {
        await seek(7.7)
        await capture('midway-dauntless-pass')
      }
      await page.keyboard.press('h')
    }
    await page.keyboard.press('r')
  }
  async function strike(i, name, touch = false) {
    await seek(6)
    await page.evaluate(() => (window.liveTime = performance.now() + 1000))
    await settle()
    if (touch) await page.tap('#strike')
    else await page.keyboard.press('f')
    assert.equal(await page.getAttribute('#strike', 'aria-pressed'), 'true')
    if (touch) await page.touchscreen.tap(241, 526)
    else
      await page.mouse.click(
        ...[
          [805, 478],
          [988, 579],
          [637, 517],
        ][i],
      )
    assert.equal(await page.getAttribute('#strike', 'aria-pressed'), 'false')
    await page.evaluate(
      async (steps) => {
        for (let k = 0; k < steps; k++) {
          window.liveTime += 230
          await new Promise((done) => requestAnimationFrame(done))
        }
      },
      touch ? 14 : [8, 9, 12][i],
    )
    await capture(name + '-strike')
    assert.equal(await page.inputValue('#seek'), '6')
    await seek(6)
    await page.evaluate(() => delete window.liveTime)
  }
  async function socialCard() {
    await seek(59.3)
    await page.keyboard.press('h')
    await capture('midway-dive')
    await page.setViewportSize({ width: 1200, height: 630 })
    await settle()
    await page.evaluate(() => {
      const panel = document.createElement('div')
      panel.id = 'cover'
      panel.style.cssText =
        'position:fixed;inset:0;background:linear-gradient(0deg,#05131eee,transparent 40%);display:flex;align-items:flex-end;padding:0 0 35px 46px;gap:20px'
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
        'dither:diffusion-amount=92%',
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
    await page.tap('#close')
    assert.equal(await page.isVisible('aside'), false)
    report.touchInspector = true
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
    await seek([80, 85, 78.7][i])
    await capture(name + '-finale')
    if (i === 2) await socialCard()
    else {
      await seek(i === 0 ? 72.7 : 8)
      await page.keyboard.press('h')
      await capture(i === 0 ? 'omaha-advance' : 'bastogne-crossroads')
      if (i === 1) {
        await seek(46.65)
        await capture('bastogne-airlift')
      }
      await page.keyboard.press('h')
    }
    await heroViews(i, name)
    await seek([32, 55, 35][i])
    await page.click('#ride')
    await capture(name + '-ride')
    if (i === 0) {
      await seek(6)
      await capture('omaha-ride-approach')
      await seek(32)
    }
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
      if (i === 2 && seat === 3) await seek(55.6)
      await capture(name + '-ride-' + seat)
      if (i === 2 && seat === 2) {
        await seek(39.35)
        await capture('midway-release')
      }
    }
    await page.keyboard.press('r')
    await seek(55)
    if (i === 2) {
      await seek(55.6)
      await page.keyboard.press('h')
      await capture('cinema-mode')
      await page.keyboard.press('h')
    }
    await strike(i, name)
    await page.click('#quality')
    if (i === 1) await inspectorLayouts()
    await page.setViewportSize({ width: 390, height: 844 })
    await seek(6)
    await separated('#phases span:first-child', '#play')
    await separated('#phases span:last-child', '#speed')
    await capture(name + '-mobile')
    await seek([34, 29, 55.6][i])
    await capture(name + '-mobile-action')
    await seek([80, 85, 80][i])
    await capture(name + '-mobile-finale')
    await seek([19, 55, 35][i])
    await page.tap('#ride')
    await separated('#seat', '#caption')
    await separated('#seat', '#utility')
    await capture(name + '-mobile-ride')
    await page.keyboard.press('r')
    await seek(6)
    if (i === 2) {
      await strike(i, 'midway-mobile', true)
      report.touchStrike = true
    }
    if (!only && i < 2) await page.click('#quality')
  }
  if (!only || only === 'midway') {
    await page.tap('#inspect')
    await page.locator('#list button').first().tap()
    assert.match(await page.innerText('#details'), /airfield/)
    await capture('inspector-390x844')
    await page.mouse.move(90, 240)
    await page.mouse.down()
    await page.mouse.move(175, 279, { steps: 2 })
    await page.mouse.up()
    assert.match(await page.innerText('#details'), /airfield/)
    await page.tap('#close')
    assert.equal(await page.isVisible('aside'), false)
    report.touchInspector = true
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
    // In a fixed viewport and quality mode the second circuit must reuse
    // warmed scenes, shader programs, render targets and geometry buffers.
    async function circuit() {
      for (const key of ['2', '3', '1']) {
        await page.keyboard.press(key)
        await settle()
      }
      return page.evaluate(() => window.glAudit.live)
    }
    const first = await circuit()
    const second = await circuit()
    assert.deepEqual(second, first, 'Resource growth on repeated scene switches')
    report.resourcesAfterSceneCycles = [first, second]
    report.gl = await page.evaluate(() => window.glAudit)
    console.log('WebGL audit', report.gl)
    assert.deepEqual(report.gl.failures, [])
    for (const feature of [
      'seaNormal',
      'transmittance',
      'tDepth',
      'localHeight',
      'turfNormal',
      'rockFront',
      'altitude=dot',
      'stampPosition',
      'gl_InstanceID',
      'vMapUv',
    ])
      assert.ok(report.gl.features[feature], feature + ' not compiled')
    await seek(32)
    await page.click('#ride')
    await settle()
    // Exercise real renderer teardown with all three scenes cached.
    await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      window.contextLoss = gl.getExtension('WEBGL_lose_context')
      window.contextLoss.loseContext()
    })
    await page.waitForSelector('main')
    await page.keyboard.press('2')
    assert.equal(await page.innerText('#title h1'), 'Omaha Beach')
    assert.equal(await page.isVisible('canvas'), false)
    await page.evaluate(() => window.contextLoss.restoreContext())
    await page.waitForSelector('canvas[data-calls]')
    assert.equal(await page.isVisible('main'), false)
    assert.equal(await page.inputValue('#seek'), '32')
    assert.equal(await page.innerText('#quality'), 'Lite')
    assert.equal(await page.innerText('#speed'), '0.5×')
    assert.equal(await page.getAttribute('#play', 'aria-label'), 'Play')
    assert.equal(await page.getAttribute('#ride', 'aria-pressed'), 'true')
    assert.match(await page.innerText('#seat'), /Rifleman/)
    await page.keyboard.press('2')
    await settle()
    assert.equal(await page.innerText('#title h1'), 'Bastogne')
    assert.deepEqual(await page.evaluate(() => window.glAudit.failures), [])
    report.recovered = true
    console.log('WebGL context restored, POV, clock, quality, controls verified')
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
  if (!only) {
    report.clearance = await browserClearance(browser)
    console.log('Browser clearance', report.clearance)
  }
  assert.deepEqual(errors, [])
  report.errors = errors
  await writeFile(folder + '/report.json', JSON.stringify(report, null, 2) + '\n')
  console.log('Capture checks passed. No console or page errors.')
} finally {
  await browser?.close()
  await server.close()
}
