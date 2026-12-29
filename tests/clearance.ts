import { createWorld } from '../src/world'
import { v } from '../src/kit'

// Run the same clearance test in Node and in the browser without exposing
// developer hooks in the shipped scene or paying for a collision loop at runtime.
export function clearance(index: number, hertz: number) {
  const w = createWorld(index)
  const poses = w.soldiers.map(() => v(0, 0, 0)),
    point = v(0, 0, 0)
  let minSpacing = Infinity,
    minClearance = Infinity,
    overlaps = 0
  try {
    for (let step = 0; step <= 90 * hertz; step++) {
      w.tick(step / hertz)
      for (const [id, man] of w.soldiers.entries()) {
        const p = man.getWorldPosition(poses[id])
        for (let j = 0; j < id; j++)
          minSpacing = Math.min(minSpacing, Math.hypot(p.x - poses[j].x, p.z - poses[j].z))
        for (const g of w.tanks) {
          const q = g.worldToLocal(point.copy(p))
          const dx = Math.max(0, Math.abs(q.x) - 1.75)
          const dz = Math.max(0, Math.abs(q.z) - (g.userData.finish === 'winter' ? 3.36 : 3.05))
          const gap = Math.hypot(dx, dz)
          minClearance = Math.min(minClearance, gap)
          // Include a uniform/pack radius around the center of each actor.
          if (gap < 0.32) overlaps++
        }
      }
    }
    return {
      index,
      frames: 90 * hertz + 1,
      soldiers: w.soldiers.length,
      tanks: w.tanks.length,
      minSpacing,
      minClearance,
      overlaps,
    }
  } finally {
    w.dispose()
  }
}
