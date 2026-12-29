import { sin, cos } from './kit'
import { ease } from './story'
// Share the shell holes between terrain, actor placement and smoke. A
// broken lip of sand surrounds each scorched depression.
export const shellHoles = [
  { x: -15.14, z: -14.95, radius: 1.87, fire: 0.92 },
  { x: 1, z: -5.79, radius: 1.81, fire: 0 },
  { x: 15.35, z: -14.81, radius: 1.68, fire: 1.15 },
  { x: -29, z: -6.68, radius: 2.37, fire: 0.92 },
]
export function blastRadius(x: number, z: number) {
  if (z > -2 || z < -19) return 2
  for (const h of shellHoles) {
    const dx = x - h.x,
      dz = z - h.z
    const d2 = dx * dx + dz * dz
    if (d2 < 3.24 * h.radius * h.radius) {
      return (Math.sqrt(d2) / h.radius) * (1 + 0.064 * sin(x * 2.51 + z) + 0.055 * cos(z * 2 - x * 2.3))
    }
  }
  return 2
}

export function height(x: number, z: number, winter: boolean) {
  const rough = sin(x * 0.4 + z * 0.24) * 0.22 + cos(z * 0.65 - x * 0.1) * 0.13
  if (winter) {
    const road = Math.min(Math.abs(x + sin(z * 0.13)), Math.abs(z + 7 + x * 0.24))
    const drift = ease((road - 3.1) / 4.5) * ease((Math.abs(x) - 6) / 7)
    return (
      -0.05 +
      ease((Math.abs(x) - 6) / 19) * (2 + rough * 3) +
      ease((-z - 18) / 33) * (7 + rough * 4) +
      ease((z - 45) / 39) *
        (9.21 + 1.78 * sin(x * 0.119 - z * 0.082) + 1.5 * cos(x * 0.145 + z * 0.136)) +
      drift * (0.59 + 0.37 * sin(z * 0.68 + x * 0.18) + 0.162 * cos(x * 1.84 - z * 0.34))
    )
  }
  // The armor stops on a flat strip at the base of the escarpment.
  const shoulder = tankApron(x) * ease((-z - 8) / 7)
  const q = blastRadius(x, z)
  const crater =
    q < 1.55
      ? -0.31 * (1 - ease(q / 1.04)) + 0.137 * ease((q - 0.44) / 0.51) * (1 - ease((q - 0.97) / 0.57))
      : 0
  const slope = 11 + 6.5 * ease((7.5 - drawDistance(x)) / 3.9)
  return (
    Math.min(2.9, (9 - z) * 0.095) +
    crater +
    rough * ease(-z / 9) * (1 - shoulder * 0.93) +
    ease((-z - 17 - 4.35 * shoulder) / (slope - 3.93 * shoulder)) * (6.4 + sin(x * 0.17) + rough)
  )
}

export const lanes = [5, -11, 19]
export function tankApron(x: number) {
  let dx = Infinity
  for (const a of lanes) dx = Math.min(dx, Math.abs(a - x))
  return 1 - ease((dx - 2.46) / 2.32)
}
export function shermanPath(x: number, t: number) {
  const distance = (x === -11 ? 15 : 21) * ease(t / 70)
  return { z: (x === -11 ? -1 : x === 5 ? 5 : 10) - distance, distance }
}
export function drawDistance(x: number) {
  return Math.min(Math.abs(x + 10), Math.abs(x - 12))
}
