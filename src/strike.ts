import * as T from 'three'
import { halo, eruption } from './air'
import { film } from './textures'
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
function slot(w: World, payload?: T.Object3D) {
  const root = group(w.scene)
  root.userData.effect = true
  root.visible = false
  const flash = halo(root, 12, w.index === 2 ? 2.1 : 0.86, 0xffac45)
  // Clip a large flash softly where its billboard crosses the surface,
  // accounting for the camera bank and overhead views.
  flash.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      float altitude=dot(vMapUv-.5,viewMatrix[1].xy);
      diffuseColor.a*=smoothstep(-.034,.018,altitude);`,
    )
  }
  const ring = mesh(
    root,
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      color: 0xffeab9,
      map: film('foam'),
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
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      color: 0x261809,
      map: film('smoke'),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    0,
    0.09,
  )
  scar.rotation.x = -pi / 2
  const column = eruption(root)
  const chips = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.12),
    new T.MeshBasicMaterial({ color: 0x5a4538 }),
    34,
  )
  chips.frustumCulled = false
  root.add(chips)
  // Strike slots live outside the timeline batch. Share its baked payload
  // and steel finish, with no unused ordnance buffers in the land theaters.
  const bomb =
    payload instanceof T.InstancedMesh ? mesh(root, payload.geometry, payload.material) : group(root)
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
  private actorPosition = v(0, 0, 0)
  constructor(
    private w: World,
    private audio: (point: T.Vector3, incoming: boolean) => void,
  ) {
    const payload = w.scene.getObjectByName('ordnance')
    this.pool = Array.from({ length: 6 }, () => slot(w, payload))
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
    s.column.material.uniforms.water.value = Number(s.water)
    s.column.count = s.water ? 204 : 45
    s.column.material.uniforms.tint.value.setHex(
      s.water ? 0xdeefff : w.index === 1 ? 0xaab1bb : w.index === 2 ? 0x453f3d : 0x88694e,
    )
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
        // The scripted payload and wingtip trail belong to the old flight
        // path. The next world tick restores them after this diversion.
        plane.userData.store.visible = t < -0.85
        plane.userData.bomb.visible = false
        for (const trail of plane.userData.vapor) trail.visible = false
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
        const fall = clamp((t + 0.85) / 0.85)
        const store = plane.userData.store as T.Group
        store
          .getWorldPosition(s.bomb.position)
          .sub(p)
          .multiplyScalar(1 - fall * fall)
        s.bomb.rotation.set(-0.77 - 0.78 * fall, plane.rotation.y, 0, 'YXZ')
      }
      s.bomb.visible = !!s.plane && t < 0 && t > -0.85
      if (t >= 0 && t < delta) this.audio(p, false)
      s.flash.visible = t >= 0 && t < 0.7
      s.flash.material.opacity = 2.6 * clamp(1 - t * 1.5)
      s.flash.scale.setScalar(scale * (10 + clamp(t) * 11))
      s.ring.visible = t >= 0 && t < 1.3
      s.ring.scale.setScalar(scale * (0.4 + clamp(t) * 6))
      s.ring.material.opacity = 0.8 * clamp(1 - t * (s.water ? 0.78 : 1))
      s.scar.visible = !s.water && t >= 0
      s.scar.material.opacity = 0.67 * clamp(6 - t)
      s.scar.scale.setScalar(scale * 1.78)
      s.chips.visible = !s.water && t >= 0 && t < 1.5
      if (s.chips.visible) {
        for (let j = 0; j < s.chips.count; j++) {
          const o = this.debris
          // Vary mass, speed, flight angle and spin independently. The
          // lighter fragments travel farther before falling out of view.
          const size = 0.35 + 0.27 * (1 + sin(47.1 * j))
          const angle = j * 2.39996 + 0.43 * sin(6.8 * j)
          const radius = t * (2.4 + 1.91 * cos(4.3 * j) + 1.71 * (1 - size))
          const altitude = t * (6.8 + sin(29.2 * j) * 4.27 + 2.73 * (1 - size) - 9.81 * t)
          o.position.set(cos(angle) * radius, altitude, sin(angle) * radius).multiplyScalar(scale)
          const d = scale * size * clamp(1.5 - t)
          o.scale.set(0.72 * d, d * (1.26 + 0.49 * cos(j * 8)), d * 0.62)
          o.rotation.set(j, t * (4 + sin(j) * 6), t * (9 + cos(51 * j) * 7))
          o.updateMatrix()
          s.chips.setMatrixAt(j, o.matrix)
        }
        s.chips.instanceMatrix.needsUpdate = true
      }
      s.column.visible = t >= 0 && t < 3
      s.column.material.uniforms.phase.value = clamp(t / 3)
      s.column.scale.setScalar(scale * (s.water ? 2.75 : 1.92))
      if (t >= 0 && t < 1.8) {
        shake += sin(t * 42) * 0.022 * Math.exp(-t * 4)
        const strength = ease(t * 6) * (1 - ease((t - 1) / 0.8))
        for (const [g, react] of w.takeCover) {
          const distance = this.actorPosition.setFromMatrixPosition(g.matrixWorld).distanceTo(p)
          if (distance < 8) react(strength * ease((8 - distance) / 2.5))
        }
      }
    }
    w.pose()
    return shake
  }
}
