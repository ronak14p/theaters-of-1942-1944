import * as T from 'three'
import type { Cue } from './events'
import type { Point } from './story'
import { paint, type Finish, type Insignia } from './textures'
export const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos
export const v = (...p: Point) => new T.Vector3(...p)
const cube = new T.BoxGeometry().toNonIndexed(),
  stone = new T.DodecahedronGeometry(1)
const drum = new T.CylinderGeometry(1, 1, 1, 12).toNonIndexed()
const cone = new T.CylinderGeometry(0.04, 1, 1, 8).toNonIndexed()
const starGeo = (() => {
  const s = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.42 : 1
    s[i ? 'lineTo' : 'moveTo'](r * sin((i * pi) / 5), r * cos((i * pi) / 5))
  }
  return new T.ShapeGeometry(s).toNonIndexed()
})()
export function random(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 0x3c6ef35f) | 0) >>> 0) / 0x100000000
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
// Bake rigid parts in local space. Only articulated joints need their own draw calls.
type Batch = { normal: number[]; pos: number[]; color: number[]; uv: number[] }
const batches = new WeakMap<T.Object3D, Batch>()
export function finish(g: T.Object3D, material: Finish, design?: Insignia) {
  g.userData.insignia = design
  g.userData.finish = material
  return g
}
const normalMatrix = new T.Matrix3()
const temp = new T.Vector3(),
  matrix = new T.Matrix4(),
  rgb = new T.Color()
export function part(
  g: T.Object3D,
  geo: T.BufferGeometry,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  if (g.userData.copy) return
  let b = batches.get(g)
  if (!b) {
    b = { normal: [], pos: [], color: [], uv: [] }
    batches.set(g, b)
  }
  matrix
    .makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
    .scale(temp.set(w, h, d))
    .setPosition(x, y, z)
  const a = geo.attributes.position
  normalMatrix.getNormalMatrix(matrix)
  rgb.setHex(c)
  const count = geo.index?.count ?? a.count
  // Planar projection per triangle keeps grain density in physical units on
  // extrusions, cylinders and lofts, regardless of subdivision or part scale.
  let axis = 0
  for (let i = 0; i < count; i++) {
    const k = geo.index?.getX(i) ?? i
    temp.fromBufferAttribute(geo.attributes.normal, k).applyNormalMatrix(normalMatrix)
    b.normal.push(temp.x, temp.y, temp.z)
    if (i % 3 === 0) {
      const nx = Math.abs(temp.x),
        ny = Math.abs(temp.y),
        nz = Math.abs(temp.z)
      axis = ny >= nx && ny >= nz ? 1 : nx >= nz ? 0 : 2
    }
    temp.fromBufferAttribute(a, k).applyMatrix4(matrix)
    b.pos.push(temp.x, temp.y, temp.z)
    if (geo.userData.sourceUV) b.uv.push(geo.attributes.uv.getX(k), geo.attributes.uv.getY(k))
    else b.uv.push(axis === 0 ? temp.z : temp.x, axis === 1 ? temp.z : temp.y)
    b.color.push(rgb.r, rgb.g, rgb.b)
  }
}
export function box(
  g: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  part(g, cube, c, x, y, z, w, h, d, rx, ry, rz)
}
export function rock(
  g: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  ry = 0,
) {
  part(g, stone, c, x, y, z, w, h, d, 0, ry)
}
export function cyl(
  g: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  rx = 0,
  rz = 0,
  taper = false,
) {
  part(g, taper ? cone : drum, c, x, y, z, r, h, r, rx, 0, rz)
}
export function star(g: T.Object3D, x: number, y: number, z: number, r: number, ry = 0, rx = 0) {
  part(g, starGeo, 0xfff6d7, x, y, z, r, r, r, rx, ry)
}
export function bake(root: T.Object3D) {
  root.traverse((g) => {
    const b = batches.get(g)
    if (!b) return
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(b.color, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
    geo.setAttribute('normal', new T.Float32BufferAttribute(b.normal, 3))
    let parent: T.Object3D | null = g
    while (parent && !parent.userData.finish) parent = parent.parent
    const mat = paint(parent?.userData.finish ?? 'stone', g.userData.insignia)
    const m = new T.Mesh(geo, mat)
    // Reject occluded foliage before sampling the cut-out needle atlas.
    if (mat.alphaTest) m.renderOrder = 1
    m.userData.baked = true
    m.castShadow = !g.userData.noShadow
    m.receiveShadow = true
    g.add(m)
    batches.delete(g)
  })
}
export function mesh<G extends T.BufferGeometry, M extends T.Material>(
  g: T.Object3D,
  geo: G,
  material: M,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geo, material)
  g.add(m)
  m.position.set(x, y, z)
  return m
}
// Bake each unique joint only once on the GPU. Keep the skeletons for picking and poses.
export function instanceParts(w: World) {
  const sets = new Map<string, T.Object3D[]>()
  w.scene.traverse((o) => {
    const key = o.userData.instance
    if (!key) return
    if (!sets.has(key)) sets.set(key, [])
    sets.get(key)!.push(o)
  })
  for (const [key, joints] of sets) {
    const first = joints[0].children.find((o) => o.userData.baked) as T.Mesh | undefined
    if (!first) continue
    const batch = new T.InstancedMesh(first.geometry, first.material, joints.length)
    const hidden = new T.Matrix4().makeScale(0, 0, 0)
    batch.name = key
    batch.userData.joints = joints
    batch.renderOrder = first.renderOrder
    batch.castShadow = first.castShadow
    batch.receiveShadow = true
    batch.frustumCulled = false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    w.scene.add(batch)
    for (const joint of joints) {
      const part = joint.children.find((o) => o.userData.baked) as T.Mesh | undefined
      if (!part) continue
      part.removeFromParent()
      if (part !== first) part.geometry.dispose()
    }
    w.sync.push(() => {
      let count = 0
      joints.forEach((j, i) => {
        let parent: T.Object3D | null = j
        while (parent?.visible) parent = parent.parent
        batch.setMatrixAt(i, parent ? hidden : j.matrixWorld)
        if (!parent) count = i + 1
      })
      // Cull hidden tail instances while retaining the stable pick indices.
      batch.count = count
      batch.visible = count > 0
      batch.instanceMatrix.needsUpdate = count > 0
      batch.boundingSphere = null
    })
  }
}
export type Seat = { name: string; slug: string; anchor: T.Object3D; eye: Point; aim: Point }
export type Unit = { obj: T.Object3D; radius: number; height: number }
export class World {
  scene = new T.Scene()
  private prototypes = new Set<string>()
  // Only the exemplar allocates vertex buffers. Every copy retains its joint,
  // hierarchy and pick target, including copies hidden by an ancestor.
  repeat(joint: T.Object3D, key: string) {
    joint.userData.instance = key
    joint.userData.copy = this.prototypes.has(key)
    this.prototypes.add(key)
    return !joint.userData.copy
  }
  wakes: { object: T.Group; length: number; beam: number }[] = []
  sun!: T.DirectionalLight
  sky!: T.Mesh
  lightDirection = v(0, 1, 0)
  cues: Cue[] = []
  seats: Seat[] = []
  groundHeight?: (x: number, z: number) => number
  soldiers: T.Group[] = []
  takeCover = new Map<T.Group, (strength: number) => void>()
  tanks: T.Group[] = []
  planes: T.Group[] = []
  fields: T.InstancedMesh[] = []
  after: ((time: number) => void)[] = []
  sync: (() => void)[] = []
  cue(kind: Cue['kind'], source: T.Object3D, period: number, offset: number) {
    const cue = { kind, source, period, offset }
    this.cues.push(cue)
    return cue
  }
  units: Unit[] = []
  frames: ((time: number) => void)[] = []
  rand: () => number
  constructor(public index: number) {
    this.rand = random(710 + index)
  }
  tag(obj: T.Object3D, id: number, radius: number, height: number) {
    obj.userData.unit = id
    obj.userData.radius = radius
    obj.userData.height = height
    this.units[id] ??= { obj, radius, height }
  }
  // Worlds share a few static materials and textures. Release them once per cache.
  dispose(released = new Set<object>()) {
    function free(resource: { dispose: () => void }) {
      if (released.has(resource)) return
      released.add(resource)
      resource.dispose()
    }
    this.scene.traverse((obj) => {
      if (obj instanceof T.DirectionalLight) free(obj.shadow)
      if (obj instanceof T.InstancedMesh) free(obj)
      if (!(obj instanceof T.Mesh || obj instanceof T.Sprite || obj instanceof T.Line)) return
      free(obj.geometry)
      for (const material of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        if (released.has(material)) continue
        for (const value of Object.values(material)) if (value instanceof T.Texture) free(value)
        if (material instanceof T.ShaderMaterial) {
          for (const { value } of Object.values(material.uniforms))
            if (value instanceof T.Texture) free(value)
        }
        free(material)
      }
    })
    this.scene.clear()
    this.scene.environment = null
    this.groundHeight = undefined
    this.frames.length =
      this.after.length =
      this.sync.length =
      this.cues.length =
      this.seats.length =
      this.fields.length =
      this.tanks.length =
      this.planes.length =
      this.soldiers.length =
        0
    this.prototypes.clear()
    this.takeCover.clear()
    this.units.length = this.wakes.length = 0
  }
  tick(t: number) {
    for (const f of this.frames) f(t)
    for (const f of this.after) f(t)
    this.pose()
  }
  pose() {
    this.scene.updateMatrixWorld()
    for (const update of this.sync) update()
  }
}
