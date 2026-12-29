import { World, bake } from './kit'
import { atmosphere } from './air'
import { bastogne, omaha } from './land'
import { midway } from './pacific'
export function createWorld(index: number) {
  const w = new World(index)
  atmosphere(w)
  ;[omaha, bastogne, midway][index](w)
  bake(w.scene)
  w.tick(0)
  return w
}
