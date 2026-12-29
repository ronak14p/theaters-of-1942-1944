import * as T from 'three'
import { World, v, Seat, pi } from './kit'

export function owner(hit: T.Intersection) {
  let o: T.Object3D | null =
    hit.instanceId !== undefined
      ? (hit.object.userData.joints?.[hit.instanceId] ?? hit.object)
      : hit.object
  while (o && o.userData.unit === undefined) o = o.parent
  return o
}
export function solids(w: World) {
  const list: T.Mesh[] = []
  w.scene.traverseVisible((o) => {
    if (
      o instanceof T.Mesh &&
      !o.material.transparent &&
      o !== w.sky &&
      !o.parent?.userData.effect &&
      !o.userData.capacity &&
      !(o.material instanceof T.ShaderMaterial)
    )
      list.push(o)
  })
  return list
}
export function center(obj: T.Object3D) {
  const p = obj.getWorldPosition(v(0, 0, 0))
  p.y += obj.userData.height
  return p
}
export function clearView(list: T.Mesh[], obj: T.Object3D, eye: T.Vector3) {
  const to = center(obj).sub(eye)
  const ray = new T.Raycaster(eye, to.clone().normalize(), 0.03, to.length())
  for (const hit of ray.intersectObjects(list, false)) {
    let o = owner(hit)
    if (o === obj) return true
    while (o && o !== obj) o = o.parent
    if (!o) return false
  }
  return true
}
// Prefer a three-quarter view, testing all eight bearings before raising the camera.
export function inspection(w: World, obj: T.Object3D, portrait: boolean) {
  const list = solids(w)
  const p = center(obj),
    radius = obj.userData.radius * (portrait ? 1.62 : 1.06)
  const front = w.index === 0 && obj.userData.unit < 2
  const base = front ? -2.37 : w.index === 2 && obj.userData.unit === 4 ? -pi * 0.56 : 0.82
  for (const elevation of [0.36, 0.68, 1.02, 1.42]) {
    const bearings = Array.from({ length: 8 }, (_, i) => {
      const a = base + ([0, 1, -1, 2, -2, 3, -3, 4][i] * pi) / 4
      const offset = v(
        Math.sin(a) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(a) * Math.cos(elevation),
      ).multiplyScalar(radius)
      return { offset, clear: clearView(list, obj, p.clone().add(offset)) }
    })
    const chosen = bearings.find((c) => c.clear)
    if (chosen) return chosen.offset
  }
  return v(0, radius, 0.01)
}
export function mount(camera: T.PerspectiveCamera, seat: Seat, yaw: number, pitch: number) {
  const eye = seat.anchor.localToWorld(v(...seat.eye))
  const aim = seat.anchor.localToWorld(v(...seat.aim))
  camera.position.copy(eye)
  camera.up.set(0, 1, 0).transformDirection(seat.anchor.matrixWorld)
  camera.lookAt(aim)
  camera.rotateY(yaw)
  camera.rotateX(pitch)
  camera.up.set(0, 1, 0)
  return camera
    .getWorldDirection(v(0, 0, 0))
    .multiplyScalar(9)
    .add(eye)
}
export function globalSpace(tag: string) {
  return !['BUTTON', 'SELECT', 'INPUT', 'TEXTAREA', 'A'].includes(tag)
}

// Drawing-buffer changes and device rotation must leave the user's orbit intact.
export function resizeViewport(
  camera: T.PerspectiveCamera,
  renderer: Pick<T.WebGLRenderer, 'setPixelRatio' | 'setSize'>,
  width: number,
  height: number,
  factor: number,
) {
  camera.aspect = width / height
  camera.fov = camera.aspect < 0.9 ? 57 : 46
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(factor)
  renderer.setSize(width, height, false)
}
export function followSubject(camera: T.PerspectiveCamera, target: T.Vector3, next: T.Vector3) {
  camera.position.sub(target).add(next)
  target.copy(next)
}
