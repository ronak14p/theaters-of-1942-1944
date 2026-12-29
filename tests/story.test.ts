import { describe, expect, it } from 'vitest'
import { Box3, InstancedMesh, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { advance, phase, shot, stories, switchStory } from '../src/story'
import { createWorld } from '../src/world'
import { World } from '../src/kit'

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

function portraitCamera(i: number, t: number) {
  const camera = new PerspectiveCamera(57, 390 / 844, 0.08, 750)
  const { eye, target } = shot(i, t, true)
  camera.position.set(...eye)
  camera.lookAt(...target)
  camera.updateMatrixWorld()
  return camera
}
it('keeps the left Sherman hull clear of both Higgins boats through approach and landing', () => {
  const w = createWorld(0)
  const tank = w.scene.children.find((o) => o.userData.unit === 2 && o.position.x < 0)!
  const craft = w.scene.children.filter(
    (o) => o.userData.unit === 0 && o.position.x < 0 && o.position.x > -20,
  )
  expect(craft).toHaveLength(2)
  // The hull is baked into one rigid body. Exclude disembarked infantry.
  for (let t = 0; t <= 45; t += 0.5) {
    w.tick(t)
    w.scene.updateMatrixWorld()
    const hull = new Box3().setFromObject(tank.children.find((o) => o instanceof Mesh)!)
    for (const boat of craft) {
      const gunwale = new Box3().setFromObject(boat.children.find((o) => o instanceof Mesh)!)
      expect(hull.intersectsBox(gunwale)).toBe(false)
    }
  }
  w.dispose()
})
it('frames the foxhole and entire Sherman barrel in the portrait opening', () => {
  const w = createWorld(1)
  const foxhole = w.units[3].obj.parent!
  for (let t = 0; t <= 22; t += 0.5) {
    w.tick(t)
    w.scene.updateMatrixWorld()
    const camera = portraitCamera(1, t)
    for (const obj of [foxhole, w.units[0].obj]) {
      obj.traverse((child) => {
        if (!(child instanceof Mesh)) return
        const pos = child.geometry.attributes.position
        const v = new Vector3()
        for (let j = 0; j < pos.count; j++) {
          v.fromBufferAttribute(pos, j).applyMatrix4(child.matrixWorld).project(camera)
          if (Math.abs(v.x) > 1) throw Error('Clipped model at ' + t + ' x=' + v.x)
        }
      })
    }
  }
  w.dispose()
})
it('keeps the opening formation below the portrait navigation and in frame', () => {
  const w = createWorld(2)
  const planes = w.scene.children.filter((o) => o.userData.unit === 1)
  expect(planes).toHaveLength(9)
  for (let t = 0; t <= 10; t += 0.25) {
    w.tick(t)
    const camera = portraitCamera(2, t)
    for (const plane of planes) {
      for (const side of [-1, 1]) {
        const tip = plane.localToWorld(new Vector3(side * 5.5, 0.1, 0)).project(camera)
        if (Math.abs(tip.x) > 1 || tip.y > 1 - (2 * 113) / 844)
          throw Error('Clipped wing at ' + t + ' x=' + tip.x + ' y=' + tip.y)
      }
    }
  }
  w.dispose()
})
