import { afterEach, it, expect, vi } from 'vitest'
import * as T from 'three'
import { Sound } from '../src/audio'
import { World } from '../src/kit'
import { startLoop } from '../src/lifecycle'

afterEach(() => vi.unstubAllGlobals())

function audioHarness() {
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  })
  const makeNode = () => ({
    connect: vi.fn((destination: unknown) => destination),
    disconnect: vi.fn(),
    gain: param(),
    pan: param(),
    frequency: param(),
    threshold: param(),
    knee: param(),
    ratio: param(),
    attack: param(),
    release: param(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null as null | (() => void),
  })
  const nodes: ReturnType<typeof makeNode>[] = []
  function node() {
    const n = makeNode()
    nodes.push(n)
    return n
  }
  const close = vi.fn(),
    resume = vi.fn(),
    suspend = vi.fn(),
    destination = {}
  const ctx = vi.fn(
    class {
      destination = destination
      currentTime = 0
      createGain = node
      createDynamicsCompressor = node
      createOscillator = node
      createBufferSource = node
      createStereoPanner = node
      createBiquadFilter = node
      createBuffer = () => ({ getChannelData: () => new Float32Array(256) })
      suspend = suspend
      resume = resume
      close = close
    },
  )
  vi.stubGlobal('AudioContext', ctx)
  return { ctx, nodes, close, suspend, resume, destination, sound: new Sound() }
}
it('routes the full mix through one compressor with headroom even at full volume', async () => {
  const { sound, nodes, ctx, resume, destination } = audioHarness()
  expect(sound.muted).toBe(true)
  expect(ctx).not.toHaveBeenCalled()
  await sound.enable(0)
  sound.set(0.4, true)
  await sound.enable(0)
  sound.set(1, false)
  expect(ctx).toHaveBeenCalledOnce()
  expect(resume).toHaveBeenCalledTimes(2)
  const [master, compressor] = nodes
  expect(master.connect).toHaveBeenCalledWith(compressor)
  expect(compressor.connect).toHaveBeenCalledWith(destination)
  expect(master.gain.setTargetAtTime.mock.lastCall![0]).toBeLessThan(1)
  expect(compressor.threshold.value).toBeLessThan(0)
  expect(compressor.ratio.value).toBeGreaterThan(1)
  expect(compressor.attack.value).toBeLessThan(0.01)
  sound.dispose()
})
it('disconnects every short effect node on natural completion without stopping it twice', async () => {
  const { sound, nodes } = audioHarness()
  await sound.enable(0)
  const base = nodes.length
  sound.tick(
    0,
    true,
    [{ kind: 'cannon', period: 6, offset: 0, source: new T.Group() }],
    new T.PerspectiveCamera(),
  )
  const effects = nodes.slice(base)
  const sources = effects.filter((n) => n.onended)
  expect(sources.length).toBe(3)
  for (const source of sources) source.onended!()
  for (const n of effects) expect(n.disconnect).toHaveBeenCalledOnce()
  sound.dispose()
  for (const source of sources) expect(source.stop).toHaveBeenCalledOnce()
})
it('changes layers, tolerates an already-ended source, closes once and forgets flyover parameters', async () => {
  const { sound, nodes, close } = audioHarness()
  await sound.enable(1)
  sound.tick(3, true)
  sound.scene(2)
  sound.tick(
    0,
    true,
    [{ kind: 'cannon', period: 6, offset: 0, source: new T.Group() }],
    new T.PerspectiveCamera(),
  )
  nodes
    .find((n) => n.onended)!
    .stop.mockImplementationOnce(() => {
      throw new DOMException('Stopped', 'InvalidStateError')
    })
  sound.dispose()
  sound.dispose()
  expect(close).toHaveBeenCalledOnce()
  expect(sound.muted).toBe(true)
  expect(sound).toHaveProperty('pass', undefined)
  for (const n of nodes) {
    expect(n.disconnect).toHaveBeenCalledOnce()
    if (n.start.mock.calls.length) expect(n.stop).toHaveBeenCalled()
  }
})
it('cancels the latest frame on WebGL loss and cannot restart via stale callbacks', () => {
  const page = new EventTarget(),
    canvas = new EventTarget(),
    frame = vi.fn(),
    release = vi.fn(),
    fallback = vi.fn()
  const queue: FrameRequestCallback[] = []
  const cancel = vi.fn()
  vi.stubGlobal('window', page)
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => queue.push(f))
  vi.stubGlobal('cancelAnimationFrame', cancel)
  const dispose = startLoop(canvas, frame, release, fallback)
  queue[0](1)
  page.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: true }))
  expect(release).not.toHaveBeenCalled()
  canvas.dispatchEvent(new Event('webglcontextlost'))
  queue[1](2)
  canvas.dispatchEvent(new Event('webglcontextlost'))
  dispose()
  expect(cancel).toHaveBeenCalledWith(2)
  expect(frame).toHaveBeenCalledOnce()
  expect(release).toHaveBeenCalledOnce()
  expect(fallback).toHaveBeenCalledOnce()
  expect(queue).toHaveLength(2)
})
it('releases shared scene resources, shader textures, instance buffers and shadow maps exactly once', () => {
  const a = new World(0),
    b = new World(1)
  const texture = new T.Texture(),
    map = new T.Texture()
  const mat = new T.MeshBasicMaterial({ map })
  const geo = new T.BoxGeometry()
  const shader = new T.ShaderMaterial({ uniforms: { texture: { value: texture } } })
  const light = new T.DirectionalLight()
  const instances = new T.InstancedMesh(geo, mat, 3)
  const spies = [geo, mat, map, texture, shader, instances, light.shadow].map((o) =>
    vi.spyOn(o, 'dispose'),
  )
  a.scene.add(instances, light)
  b.scene.add(new T.Mesh(geo, [mat, shader]))
  a.tag(instances, 0, 1, 1)
  a.frames.push(vi.fn())
  const shared = new Set<object>()
  a.dispose(shared)
  b.dispose(shared)
  a.dispose()
  spies.forEach((spy) => expect(spy).toHaveBeenCalledOnce())
  expect(a.scene.children).toHaveLength(0)
  expect(a.frames).toHaveLength(0)
  expect(a.units).toHaveLength(0)
})

it('suspends the mix when hidden and resumes only with consent', async () => {
  const { sound, resume, suspend } = audioHarness()
  await sound.enable(0)
  sound.visibility(true)
  expect(suspend).toHaveBeenCalledOnce()
  sound.visibility(false)
  expect(resume).toHaveBeenCalledTimes(2)
  sound.set(0.5, true)
  sound.visibility(false)
  expect(resume).toHaveBeenCalledTimes(2)
  sound.dispose()
})

it('clears delayed shots and an incoming whistle on seek while retaining the bed', async () => {
  const { sound, nodes } = audioHarness()
  await sound.enable(2)
  const earlier = nodes.length
  const camera = new T.PerspectiveCamera()
  for (const kind of ['incoming', 'blast'] as const)
    sound.impact(new T.Vector3(34, 0, -20), camera, kind)
  const effects = nodes.slice(earlier).filter((n) => n.onended)
  expect(effects).toHaveLength(4)
  sound.seek()
  for (const n of effects) expect(n.disconnect).toHaveBeenCalledOnce()
  for (const n of nodes.slice(0, earlier)) expect(n.disconnect).not.toHaveBeenCalled()
  sound.dispose()
})

it('starts each distant cannon envelope at full gain on its delayed source onset', async () => {
  const { sound, nodes, ctx } = audioHarness()
  await sound.enable(1)
  ctx.mock.instances[0].currentTime = 8
  const start = nodes.length
  const distance = 171.5
  sound.impact(new T.Vector3(0, 0, -distance), new T.PerspectiveCamera(), 'cannon')
  const effects = nodes.slice(start)
  const amps = effects.filter((n) => n.gain.exponentialRampToValueAtTime.mock.calls.length)
  const voices = effects.filter((n) => n.onended)
  expect(amps).toHaveLength(3)
  const volume = 1.24 / (1 + distance * 0.028)
  for (const [i, amp] of amps.entries()) {
    const onset = 8.5 + [0, 0.018, 0.04][i],
      peak = volume * [0.87, 0.31, 1][i]
    expect(voices[i].start).toHaveBeenCalledWith(onset)
    expect(amp.gain.value).toBe(0)
    expect(amp.gain.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(peak, 12), onset)
    expect(amp.gain.setValueAtTime.mock.calls[0][0]).toBeGreaterThan(peak * 0.5)
    expect(amp.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      0.00001,
      onset + [0.18, 1.17, 2.35][i],
    )
  }
  sound.dispose()
})

it('accepts a single WebGL restore event and withdraws recovery on a permanent page exit', () => {
  const page = new EventTarget()
  vi.stubGlobal('window', page)
  vi.stubGlobal('requestAnimationFrame', () => 1)
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  for (const leave of [false, true]) {
    const canvas = new EventTarget()
    const restore = vi.fn(),
      release = vi.fn()
    const dispose = startLoop(canvas, vi.fn(), release, vi.fn(), restore)
    const loss = new Event('webglcontextlost', { cancelable: true })
    canvas.dispatchEvent(loss)
    expect(loss.defaultPrevented).toBe(true)
    expect(release).toHaveBeenCalledOnce()
    if (leave) page.dispatchEvent(Object.assign(new Event('pagehide'), { persisted: false }))
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    expect(restore).toHaveBeenCalledTimes(leave ? 0 : 1)
    dispose()
    expect(release).toHaveBeenCalledOnce()
  }
})
