import * as T from 'three'
import { Point } from './story'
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
type Batch = { pos: number[]; color: number[] }
const batches = new WeakMap<T.Object3D, Batch>()
const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide })
const temp = new T.Vector3(),
  matrix = new T.Matrix4(),
  rgb = new T.Color()
function part(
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
  let b = batches.get(g)
  if (!b) {
    b = { pos: [], color: [] }
    batches.set(g, b)
  }
  matrix
    .makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
    .scale(temp.set(w, h, d))
    .setPosition(x, y, z)
  const a = geo.attributes.position
  rgb.setHex(c)
  for (let i = 0; i < a.count; i++) {
    temp.fromBufferAttribute(a, i).applyMatrix4(matrix)
    b.pos.push(temp.x, temp.y, temp.z)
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
    geo.computeVertexNormals()
    const m = new T.Mesh(geo, mat)
    m.castShadow = m.receiveShadow = true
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
export function glow(g: T.Object3D, color: number, x: number, y: number, z: number, r: number) {
  return mesh(g, stone, new T.MeshBasicMaterial({ color }), x, y, z).scale.setScalar(r)
}
export type Unit = { obj: T.Object3D; radius: number; height: number }
export class World {
  scene = new T.Scene()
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
    this.frames.length = 0
    this.units.length = 0
  }
  tick(t: number) {
    for (const f of this.frames) f(t)
  }
}
