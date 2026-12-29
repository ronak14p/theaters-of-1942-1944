import { World, bake, instanceParts } from './kit'
import { atmosphere } from './air'
import { bastogne, omaha } from './land'
import { midway } from './pacific'
import { vehicleContact } from './terrain'
export function createWorld(index: number) {
  const w = new World(index)
  atmosphere(w)
  ;[omaha, bastogne, midway][index](w)
  if (w.tanks.length) vehicleContact(w)
  bake(w.scene)
  instanceParts(w)
  w.tick(0)
  return w
}
