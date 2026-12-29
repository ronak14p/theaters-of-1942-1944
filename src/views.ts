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
  const p = obj.localToWorld(v(0, 0, obj.userData.focusZ ?? 0))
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
  const p = center(obj)
  const unit = obj.userData.unit
  const portraitScale = w.index === 2 && unit === 0 ? 1.78 : 1.62
  const radius = obj.userData.radius * (portrait ? portraitScale : 1.06)
  const facing = obj.rotation.y
  // Start on the gun or engine side of the vehicle, in local heading space.
  let base = 0.63
  let tilt = 0.36
  if (w.index === 0) {
    if (unit === 0) base = facing + 2.47 + (obj.userData.focusZ ?? 0) * 0.1
    if (unit === 1) {
      base = facing + 2.53
      tilt = 0.193
    }
    if (unit === 2) base = facing + 2.37
  } else if (w.index === 1) {
    base = [2.44, -2.46, 2.34, 2.218, -0.39][unit] + facing
    if (unit === 3) tilt = 0.248
  } else {
    base = unit === 4 ? -pi * 0.56 : unit === 3 ? 0.82 : facing + 2.26
    if (unit === 0 && portrait) base = facing + 2.53
    if (unit === 1) {
      // Look across the low wing of a banking formation.
      base = facing + (obj.rotation.z > 0 ? -2.39 : 2.39)
      tilt = 0.47
    }
  }
  for (const elevation of [tilt, 0.68, 1.02, 1.42]) {
    for (const bearing of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const a = base + (bearing * pi) / 4
      const offset = v(
        Math.sin(a) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(a) * Math.cos(elevation),
      ).multiplyScalar(radius)
      if (clearView(list, obj, p.clone().add(offset))) return offset
    }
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

// An off-axis projection leaves both the selected point and the orbit pivot
// in world space. The card may occupy a side column or a bottom sheet.
export function frameInspection(
  camera: T.PerspectiveCamera,
  width: number,
  height: number,
  card?: Pick<DOMRect, 'left' | 'top'>,
) {
  if (!card) {
    if (camera.view?.enabled) {
      camera.zoom = 1
      camera.clearViewOffset()
    }
    return
  }
  const beside = card.left > width * 0.3
  camera.zoom = beside
    ? T.MathUtils.clamp((0.77 * card.left) / height, 0.57, 0.96)
    : Math.min(0.93, (1.84 * width) / height)
  const x = beside ? width * 0.5 - card.left * 0.45 : 0
  const y = beside ? height * 0.066 : (height - card.top - 118) * 0.5
  camera.setViewOffset(width, height, x, y, width, height)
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
