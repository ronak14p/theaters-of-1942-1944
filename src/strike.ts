import * as T from 'three'
import { halo, puff } from './air'
import { group, mesh, pi, World, v, sin, cos } from './kit'
import { height } from './height'
import { clamp, ease } from './story'
import { owner, solids } from './views'

const seaPlane = new T.Plane(v(0, 1, 0), 0)
export function targetPoint(w: World, ray: T.Raycaster) {
  const water = w.index !== 1 ? ray.ray.intersectPlane(seaPlane, v(0, 0, 0)) : null
  for (const hit of ray.intersectObjects(solids(w), false)) {
    if (water && water.distanceTo(ray.ray.origin) < hit.distance) return water
    const obj = owner(hit)
    if (
      obj &&
      (w.soldiers.includes(obj as T.Group) ||
        w.planes.includes(obj as T.Group) ||
        (w.index === 1 && obj.userData.unit === 4))
    )
      return null
    return hit.point
  }
  return water
}
function slot(w: World) {
  const root = group(w.scene)
  root.userData.effect = true
  root.visible = false
  const flash = halo(root, 12, 0.72, 0xffac45)
  const ring = mesh(
    root,
    new T.RingGeometry(0.93, 1, 42),
    new T.MeshBasicMaterial({
      color: 0xffeab9,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
    0,
    0.14,
  )
  ring.rotation.x = -pi / 2
  const scar = mesh(
    root,
    new T.CircleGeometry(1, 22),
    new T.MeshBasicMaterial({
      color: 0x261809,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    0,
    0.09,
  )
  scar.rotation.x = -pi / 2
  const column = Array.from({ length: 7 }, () => puff(root, 0x876b57))
  const chips = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.12),
    new T.MeshBasicMaterial({ color: 0x5a4538 }),
    34,
  )
  chips.frustumCulled = false
  root.add(chips)
  const bomb = mesh(root, new T.SphereGeometry(0.25, 8, 6), new T.MeshBasicMaterial({ color: 0x263237 }))
  bomb.scale.z = 2
  return {
    root,
    flash,
    ring,
    scar,
    column,
    chips,
    bomb,
    elapsed: 0,
    delay: 0,
    plane: undefined as T.Group | undefined,
    from: v(0, 0, 0),
    water: false,
  }
}
export class Strikes {
  pool: ReturnType<typeof slot>[]
  private next = 0
  private debris = new T.Object3D()
  constructor(
    private w: World,
    private audio: (point: T.Vector3, incoming: boolean) => void,
  ) {
    this.pool = Array.from({ length: 6 }, () => slot(w))
  }
  get active() {
    return this.pool.some((s) => s.root.visible)
  }
  clear() {
    for (const s of this.pool) {
      s.root.visible = false
      s.plane = undefined
    }
    this.next = 0
  }
  launch(point: T.Vector3) {
    this.shell(point, 0)
    if (this.w.index !== 2) {
      for (const side of [-1, 1]) {
        const x = point.x + side * 3.55,
          z = point.z - side * 1.51
        const h = height(x, z, this.w.index === 1)
        this.shell(v(x, this.w.index === 0 ? Math.max(0, h) : h, z), side === 1 ? 0.36 : 0.73)
      }
    }
  }
  private shell(point: T.Vector3, stagger: number) {
    const s = this.pool[this.next++ % this.pool.length]
    const w = this.w
    s.root.visible = true
    s.root.position.copy(point)
    s.water = w.index !== 1 && Math.abs(point.y) < 0.2
    s.elapsed = 0
    s.plane = w.planes.length ? w.planes[(this.next - 1) % w.planes.length] : undefined
    if (s.plane) s.from.copy(s.plane.position)
    s.delay = s.plane ? 2.4 : 1.08 + stagger
    s.chips.material.color.setHex(s.water ? 0xcbecff : 0x46382c)
    for (const sprite of s.column)
      sprite.material.color.setHex(s.water ? 0xdeefff : w.index === 1 ? 0xaab1bb : 0x88694e)
    if (!stagger) this.audio(point, true)
  }
  update(delta: number) {
    let shake = 0
    const w = this.w
    for (const s of this.pool) {
      if (!s.root.visible) continue
      s.elapsed += delta
      const t = s.elapsed - s.delay,
        p = s.root.position
      if (t >= 6) {
        s.root.visible = false
        continue
      }
      const scale = w.index === 2 ? 2.3 : 1
      if (s.plane && t < 2) {
        const plane = s.plane
        const u = clamp(s.elapsed / s.delay)
        const exit = p.clone().add(v(-25, 36, -28))
        const end = p.clone().add(v(5, 12, 5))
        const original = plane.position.clone()
        plane.position
          .lerpVectors(s.from, end, ease(u * 1.25))
          .lerp(exit, ease((u - 0.8 + t * 0.29) / 0.74))
          .lerp(original, ease((t - 0.65) / 1.35))
        const k = 1 - ease((t - 0.65) / 1.35)
        plane.rotation.x += k * ((t < -0.44 ? -0.77 : 0.68) - plane.rotation.x)
        plane.rotation.z += k * sin(u * 5) * 0.67
        s.bomb.position
          .copy(plane.position)
          .sub(p)
          .multiplyScalar(1 - ease((t + 0.85) / 0.85))
      }
      s.bomb.visible = !!s.plane && t < 0 && t > -0.85
      if (t >= 0 && t < delta) this.audio(p, false)
      s.flash.visible = t >= 0 && t < 0.7
      s.flash.material.opacity = 2.6 * clamp(1 - t * 1.5)
      s.flash.scale.setScalar(scale * (10 + clamp(t) * 11))
      s.ring.visible = t >= 0 && t < 1.3
      s.ring.scale.setScalar(scale * (0.4 + clamp(t) * 6))
      s.ring.material.opacity = 0.8 * clamp(1 - t)
      s.scar.visible = !s.water && t >= 0
      s.scar.material.opacity = 0.67 * clamp(6 - t)
      s.scar.scale.setScalar(scale * 1.78)
      s.chips.visible = t >= 0 && t < 1.5
      if (s.chips.visible) {
        for (let j = 0; j < s.chips.count; j++) {
          const o = this.debris
          o.position
            .set(cos(j) * t * 4, Math.max(0, t * (8 + sin(j * 12) * 4 - 8 * t)), sin(j) * t * 4)
            .multiplyScalar(scale)
          o.scale.setScalar(scale * clamp(1.5 - t))
          o.rotation.set(j, t * 4, t * 9)
          o.updateMatrix()
          s.chips.setMatrixAt(j, o.matrix)
        }
        s.chips.instanceMatrix.needsUpdate = true
      }
      s.column.forEach((sprite, j) => {
        const u = clamp(t / 3)
        sprite.visible = t >= 0 && t < 3
        sprite.position
          .set(
            sin(j * 13) * (0.6 + u * 2),
            0.45 + (2 + j) * ease(t * 1.4) * (1 - u * 0.35),
            cos(j * 8) * (0.5 + u * 2),
          )
          .multiplyScalar(scale)
        sprite.scale.set(scale * (2 + u * 3), scale * (4 + u * 2), 1)
        sprite.material.opacity = clamp(1 - u) * 0.87
        sprite.material.rotation = sin(j) * 0.46 + u * 0.3
      })
      if (t >= 0 && t < 1.8) {
        shake += sin(t * 42) * 0.022 * Math.exp(-t * 4)
        for (const g of w.soldiers) {
          const distance = g.getWorldPosition(v(0, 0, 0)).distanceTo(p)
          if (distance < 8)
            g.rotation.x = Math.min(g.rotation.x, -1.33 * ease(t * 6) * (1 - ease((t - 1) / 0.8)))
        }
      }
    }
    w.pose()
    return shake
  }
}
