import type { Object3D } from 'three'
export type Cue = {
  kind: 'gun' | 'cannon' | 'flak' | 'blast'
  source: Object3D
  period: number
  offset: number
}
export function age(t: number, cue: Cue) {
  return (((t + cue.offset) % cue.period) + cue.period) % cue.period
}
// The same phase drives a flash and its sound, including across skipped animation frames.
export function events(cues: Cue[], last: number, t: number) {
  const span = last < 0 || last > t || t - last > 0.55 ? 0.001 : t - last
  return cues.filter((c) => age(t, c) < span && (c.offset >= 0 || t >= -c.offset))
}
