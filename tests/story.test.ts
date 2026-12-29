import { describe, expect, it, vi } from 'vitest'
import { InstancedMesh, Mesh } from 'three'
import { advance, phase, shot, stories, switchStory } from '../src/story'
import { createWorld } from '../src/world'
import { World } from '../src/kit'
import { Sound } from '../src/audio'

function snapshot(w: World, t: number) {
  w.tick(t)
  w.scene.updateMatrixWorld(true)
  const values: number[] = []
  w.scene.traverse((o) => {
    values.push(...o.matrixWorld.elements, Number(o.visible))
    if (o instanceof InstancedMesh) {
      const a = o.instanceMatrix.array
      if (!a.every(Number.isFinite)) throw Error('Particle transform is not finite')
      values.push(a[12], a[13], a[14])
    }
  })
  return values
}
describe.each(stories.map((story, i) => ({ story, i })))('$story.name', ({ story, i }) => {
  const w = createWorld(i)
  it('has four complete captions and an indexed model for every card', () => {
    expect(story.lines).toHaveLength(4)
    expect(new Set(story.units.map((u) => u[0])).size).toBe(5)
    expect(w.units).toHaveLength(story.units.length)
    for (const [j, card] of story.units.entries()) {
      expect(card.every(Boolean)).toBe(true)
      expect(w.units[j].obj.userData.unit).toBe(j)
      expect(w.units[j].radius).toBeGreaterThan(0)
    }
  })
  it('keeps geometry and every animated transform finite through 90 seconds', () => {
    w.scene.traverse((o) => {
      if (o instanceof Mesh)
        for (const attr of Object.values(o.geometry.attributes)) {
          if (!(attr as { array: Float32Array }).array.every(Number.isFinite))
            throw Error('Bad geometry')
        }
    })
    for (let t = 0; t <= 90; t++)
      if (!snapshot(w, t).every(Number.isFinite)) throw Error('Bad transform at ' + t)
  })
  it('reproduces non-sequential seeks', () => {
    const first = snapshot(w, 27.75)
    snapshot(w, 90)
    snapshot(w, 0)
    snapshot(w, 38)
    expect(snapshot(w, 27.75)).toEqual(first)
  })
  it('keeps both camera formats finite, above water and within the orbit radius', () => {
    for (let t = 0; t <= 90; t += 0.125)
      for (const phone of [true, false]) {
        const { eye, target } = shot(i, t, phone)
        const distance = Math.hypot(...eye.map((n, k) => n - target[k]))
        if (!(eye[1] > 0.4 && distance > 1.25 && distance <= 150)) throw Error('Invalid shot at ' + t)
      }
  })
})
it('switches between theaters with a fresh camera and clock', () => {
  for (const i of [2, 1, 0, 2])
    expect(switchStory(i)).toEqual({ index: i, time: 0, selected: -1, director: true })
  expect(() => switchStory(3)).toThrow()
})
it('handles exact phase boundaries, speed and loop wrap', () => {
  expect([0, 22.49, 22.5, 45, 67.5, 90].map(phase)).toEqual([0, 0, 1, 2, 3, 3])
  expect(advance(89, 1, 2)).toBe(1)
  expect(advance(0, 1, 0.5)).toBe(0.5)
})
it('initializes Web Audio once, replaces the scene layers and closes the context', async () => {
  const start = vi.fn(),
    stop = vi.fn(),
    close = vi.fn(),
    resume = vi.fn()
  const param = { value: 0, setTargetAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }
  const node = () => ({
    connect: node,
    disconnect: vi.fn(),
    gain: param,
    frequency: param,
    pan: param,
    start,
    stop,
  })
  const ctx = vi.fn(
    class {
      createGain = node
      createOscillator = node
      createBufferSource = node
      createStereoPanner = node
      createBiquadFilter = node
      createBuffer = () => ({ getChannelData: () => new Float32Array(256) })
      resume = resume
      close = close
    },
  )
  vi.stubGlobal('AudioContext', ctx)
  try {
    const sound = new Sound()
    expect(sound.muted).toBe(true)
    expect(ctx).not.toHaveBeenCalled()
    await sound.enable(0)
    sound.tick(0, true)
    sound.set(0.4, true)
    await sound.enable(0)
    expect(ctx).toHaveBeenCalledOnce()
    expect(resume).toHaveBeenCalledTimes(2)
    sound.scene(1)
    sound.tick(3, true)
    sound.scene(2)
    sound.tick(0, true)
    expect(stop).toHaveBeenCalled()
    sound.dispose()
    expect(close).toHaveBeenCalledOnce()
    expect(start.mock.calls.length).toEqual(stop.mock.calls.length)
  } finally {
    vi.unstubAllGlobals()
  }
})
