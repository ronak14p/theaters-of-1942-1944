import assert from 'node:assert/strict'
import { build } from 'vite'

// Install before Three creates a context. Fail the capture on a bad shader,
// even when the driver emits no console diagnostic.
export function auditGL() {
  const gl = WebGL2RenderingContext.prototype
  const audit = (window.glAudit = { shaders: 0, programs: 0, features: {}, failures: [], live: {} })
  const compile = gl.compileShader
  gl.compileShader = function (shader) {
    compile.call(this, shader)
    audit.shaders++
    if (!this.getShaderParameter(shader, this.COMPILE_STATUS))
      audit.failures.push(this.getShaderInfoLog(shader))
    const code = this.getShaderSource(shader)
    for (const token of [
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
    ]) {
      if (code.includes(token)) audit.features[token] = true
    }
  }
  const link = gl.linkProgram
  gl.linkProgram = function (program) {
    link.call(this, program)
    audit.programs++
    if (!this.getProgramParameter(program, this.LINK_STATUS))
      audit.failures.push(this.getProgramInfoLog(program))
  }
  for (const label of ['Buffer', 'Framebuffer', 'Program', 'Renderbuffer', 'Texture', 'VertexArray']) {
    const live = new WeakSet()
    const create = gl['create' + label],
      dispose = gl['delete' + label]
    audit.live[label] = 0
    gl['create' + label] = function (...args) {
      const handle = create.apply(this, args)
      if (handle) {
        live.add(handle)
        audit.live[label]++
      }
      return handle
    }
    gl['delete' + label] = function (handle) {
      if (live.delete(handle)) audit.live[label]--
      dispose.call(this, handle)
    }
  }
}

export async function browserClearance(browser) {
  // Build the headless model probe in memory from exactly the same modules
  // as the exhibit. No scene state, debug endpoint or test code ships with it.
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry: 'tests/clearance.ts', formats: ['iife'], name: 'ModelProbe' },
    },
  })
  const bundle = Array.isArray(result) ? result[0] : result
  const page = await browser.newPage()
  try {
    await page.addScriptTag({ content: bundle.output[0].code })
    const results = await page.evaluate(() =>
      [0, 1].map((index) => window.ModelProbe.clearance(index, 60)),
    )
    for (const record of results) {
      assert.equal(record.overlaps, 0)
      assert.equal(record.frames, 5401)
      assert.ok(record.minSpacing > (record.index ? 0.84 : 0.7))
      assert.ok(record.minClearance > (record.index ? 1 : 0.7))
    }
    return results
  } finally {
    await page.close()
  }
}
