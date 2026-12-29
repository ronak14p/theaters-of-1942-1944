import { expect, it } from 'vitest'
import * as T from 'three'
import { createWorld } from '../src/world'
import { v } from '../src/kit'
import { Strikes, targetPoint } from '../src/strike'
import { inspection, clearView, center, solids, mount, globalSpace } from '../src/views'
import { age, events } from '../src/events'

it('keeps every infantry center outside all three DD hulls at half-second intervals', () => {
  const w = createWorld(0),
    point = v(0, 0, 0)
  expect(w.soldiers).toHaveLength(60)
  expect(w.tanks).toHaveLength(3)
  for (let t = 0; t <= 90; t += 0.5) {
    w.tick(t)
    for (const tank of w.tanks)
      for (const man of w.soldiers) {
        const p = tank.worldToLocal(man.getWorldPosition(point))
        if (Math.abs(p.x) < 1.75 && Math.abs(p.z) < 3.05) throw Error('Hull intersection at ' + t)
      }
  }
  w.dispose()
})
it('continues uphill beyond the bluff foot through the final shot', () => {
  const w = createWorld(0)
  for (const t of [80, 88]) {
    w.tick(t)
    const start = w.soldiers.map((m) => m.getWorldPosition(v(0, 0, 0)))
    w.tick(t + 0.5)
    const climbing = start.filter(
      (p, j) => p.y > 3 && p.z < -18 && w.soldiers[j].getWorldPosition(v(0, 0, 0)).z < p.z - 0.2,
    )
    expect(climbing.length).toBeGreaterThanOrEqual(15)
  }
  w.dispose()
})
it('brings three relief tanks up the road and folds all seven canopies', () => {
  const w = createWorld(1)
  const column = w.tanks.filter((o) => o.userData.relief)
  expect(column).toHaveLength(3)
  for (let t = 67; t < 90; t += 0.5) {
    w.tick(t)
    const z = column.map((o) => o.position.z)
    w.tick(t + 0.5)
    column.forEach((o, i) => {
      expect(o.visible).toBe(true)
      expect(o.position.z).toBeLessThan(z[i])
    })
  }
  const loads = w.scene.children.filter((o) => o.userData.unit === 4)
  expect(loads).toHaveLength(7)
  for (const o of loads) expect(o.children[0].scale.y).toBeLessThan(0.05)
  w.dispose()
})
it('cripples three carriers with burning flight decks by the final phase', () => {
  const w = createWorld(2)
  const ships = w.scene.children.filter((o) => o.userData.unit === 0)
  expect(ships).toHaveLength(3)
  for (const t of [70, 80, 90]) {
    w.tick(t)
    for (const ship of ships) {
      expect(ship.userData.crippled).toBe(true)
      expect(
        ship.children.some((o) => o.children.some((c) => c instanceof T.PointLight && c.intensity > 0)),
      ).toBe(true)
    }
  }
  w.dispose()
})
it('bounds Omaha draw submissions including the shadow pass and bloom chain', () => {
  const w = createWorld(0)
  let peak = 0
  for (let t = 0; t <= 90; t += 0.5) {
    w.tick(t)
    let calls = 15
    w.scene.traverseVisible((o) => {
      if (o instanceof T.Mesh || o instanceof T.Sprite) calls += 1 + Number(o.castShadow)
    })
    peak = Math.max(peak, calls)
  }
  expect(peak).toBeLessThanOrEqual(400)
  w.dispose()
})
it.each([0, 1, 2])(
  'frames all five inspectors and three POV mounts in theater %i',
  (i) => {
    const w = createWorld(i)
    for (const t of [0, 30, 55, 80]) {
      for (const [id, { obj }] of w.units.entries()) {
        // The early canopy card takes the visitor to the first visible drop.
        w.tick(i === 1 && id === 4 && t < 45 ? 52 : t)
        for (const portrait of [false, true]) {
          const eye = center(obj).add(inspection(w, obj, portrait))
          expect(clearView(solids(w), obj, eye), [i, id, t, portrait].join('/')).toBe(true)
        }
      }
      const camera = new T.PerspectiveCamera()
      expect(w.seats).toHaveLength(3)
      for (const seat of w.seats)
        expect(mount(camera, seat, 0.1, -0.2).toArray().every(Number.isFinite)).toBe(true)
    }
    w.dispose()
  },
  30000,
)
it.each([0, 1, 2])('runs a live strike over paused theater %i and restores the timeline', (i) => {
  const w = createWorld(i)
  const audio: boolean[] = []
  const pool = new Strikes(w, (_, incoming) => audio.push(incoming))
  expect(pool.pool).toHaveLength(6)
  w.tick(15)
  const pose = () => [...w.soldiers, ...w.tanks, ...w.planes].flatMap((o) => o.matrixWorld.toArray())
  const start = pose()
  pool.launch(w.soldiers[0]?.getWorldPosition(v(0, 0, 0)).addScalar(1) ?? v(0, 0, 0))
  for (let j = 0; j < (i === 2 ? 26 : 13); j++) {
    w.tick(15)
    pool.update(0.1)
  }
  expect(audio).toEqual([true, false])
  expect(pool.pool[0].flash.visible).toBe(true)
  expect(pose()).not.toEqual(start)
  pool.clear()
  w.tick(8)
  w.tick(15)
  expect(pool.active).toBe(false)
  expect(pose()).toEqual(start)
  w.dispose()
})
it('sounds each weapon at its flash even over skipped frames', () => {
  const w = createWorld(0)
  const cannons = w.cues.filter((c) => c.kind === 'cannon')
  expect(new Set(cannons.map((c) => c.offset)).size).toBe(3)
  for (const cue of w.cues) {
    const t = cue.period * 3 - cue.offset + 0.02
    w.tick(t)
    expect(age(t, cue)).toBeCloseTo(0.02)
    expect(cue.source.visible).toBe(true)
    expect(events(w.cues, t - 0.11, t)).toContain(cue)
    expect(events(w.cues, t, t + 0.04)).not.toContain(cue)
  }
  w.dispose()
})
it('reserves Space for a focused button', () => {
  expect(globalSpace('BUTTON')).toBe(false)
  expect(globalSpace('BODY')).toBe(true)
})

it('refuses direct strikes on an instanced infantry target but accepts the sea', () => {
  const w = createWorld(0)
  w.tick(26)
  const man = w.soldiers[0]
  const point = man.getWorldPosition(v(0, 0, 0))
  point.y += 1.1
  const ray = new T.Raycaster(point.clone().add(v(0, 0, -0.85)), v(0, 0, 1))
  expect(targetPoint(w, ray)).toBeNull()
  ray.set(v(14, 6, 32), v(0, -1, 0))
  expect(targetPoint(w, ray)?.y).toBe(0)
  w.dispose()
})
