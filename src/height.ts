import { sin, cos } from './kit'
import { ease } from './story'
export function height(x: number, z: number, winter: boolean) {
  const rough = sin(x * 0.4 + z * 0.24) * 0.22 + cos(z * 0.65 - x * 0.1) * 0.13
  if (winter)
    return (
      -0.05 + ease((Math.abs(x) - 6) / 19) * (2 + rough * 3) + ease((-z - 18) / 33) * (7 + rough * 4)
    )
  return (
    Math.min(2.9, (9 - z) * 0.095) +
    rough * ease(-z / 9) +
    ease((-z - 17) / (11 + 6 * ease((6 - drawDistance(x)) / 4))) * (6.4 + sin(x * 0.17) + rough)
  )
}

export const lanes = [5, -11, 19]
export function shermanPath(x: number, t: number) {
  const distance = (x === -11 ? 15 : 21) * ease(t / 70)
  return { z: (x === -11 ? -1 : x === 5 ? 5 : 10) - distance, distance }
}
export function drawDistance(x: number) {
  return Math.min(Math.abs(x + 10), Math.abs(x - 12))
}
