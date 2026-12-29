import * as T from 'three'
import { part, v, sin, cos, pi } from './kit'
import type { Point } from './story'

type Pair = [number, number]
type Solid = T.Object3D
const ball = new T.SphereGeometry(1, 12, 7)
const rod = new T.CylinderGeometry(1, 1, 1, 7)
const pin = new T.CylinderGeometry(1, 1, 1, 5)
export function oval(
  g: Solid,
  c: number,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  tilt = 0,
  yaw = 0,
  roll = 0,
) {
  part(g, ball, c, x, y, z, rx, ry, rz, tilt, yaw, roll)
}

export function spar(g: Solid, c: number, from: Point, to: Point, r: number) {
  const dx = to[0] - from[0],
    dy = to[1] - from[1],
    dz = to[2] - from[2]
  const length = Math.hypot(dx, dy, dz)
  if (!length) return
  part(
    g,
    r < 0.05 ? pin : rod,
    c,
    from[0] + dx / 2,
    from[1] + dy / 2,
    from[2] + dz / 2,
    r,
    length,
    r,
    Math.acos(dy / length),
    Math.atan2(dx, dz),
  )
}

export function pipe(g: Solid, c: number, route: Point[], radius: number, steps = 12) {
  if (g.userData.copy) return
  const path = new T.CatmullRomCurve3(route.map((p) => v(...p)))
  const geometry = new T.TubeGeometry(path, steps, radius, 5, false)
  part(g, geometry, c, 0, 0, 0, 1, 1, 1)
}

// Extrude in side (z,y), plan (x,z) or frontal (x,y) elevation. The bevel is
// taken out of the requested thickness to keep mating faces flush.
export function plate(
  g: Solid,
  c: number,
  axis: 'x' | 'y' | 'z',
  center: number,
  outline: Pair[],
  depth: number,
  bevel = 0,
) {
  if (g.userData.copy) return
  const shape = new T.Shape(outline.map(([a, b]) => new T.Vector2(axis === 'x' ? -a : a, b)))
  const r = Math.min(bevel, depth * 0.4)
  const geo = new T.ExtrudeGeometry(shape, {
    depth: depth - 2 * r,
    bevelEnabled: r > 0,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 1,
    steps: 1,
  })
  geo.translate(0, 0, -depth / 2 + r)
  if (axis === 'x') geo.rotateY(pi / 2)
  if (axis === 'y') geo.rotateX(pi / 2)
  part(
    g,
    geo,
    c,
    axis === 'x' ? center : 0,
    axis === 'y' ? center : 0,
    axis === 'z' ? center : 0,
    1,
    1,
    1,
  )
}

export function chamfer(
  g: Solid,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  trim = Math.min(w, d) * 0.14,
  bevel = 0.018,
) {
  const a = x - w / 2,
    b = x + w / 2,
    u = z - d / 2,
    f = z + d / 2,
    t = trim
  plate(
    g,
    c,
    'y',
    y,
    [
      [a + t, u],
      [b - t, u],
      [b, u + t],
      [b, f - t],
      [b - t, f],
      [a + t, f],
      [a, f - t],
      [a, u + t],
    ],
    h,
    bevel,
  )
}

// Radius and distance stations along local z. Revolve the continuous profile,
// including lips and recessed openings, as a single piece.
export function turned(
  g: Solid,
  c: number,
  x: number,
  y: number,
  stations: Pair[],
  segments = 20,
  scaleY = 1,
) {
  if (g.userData.copy) return
  const geo = new T.LatheGeometry(
    stations.map(([z, r]) => new T.Vector2(r, z)),
    segments,
  )
  geo.rotateX(pi / 2)
  part(g, geo, c, x, y, 0, 1, scaleY, 1)
}

// Loft equal-length sections. Hulls retain hard chines, while cloth and castings
// share normals between stations. Caps are separate so the rim stays crisp.
export function loft(g: Solid, c: number, rings: Point[][], smooth = false, cap = true) {
  if (g.userData.copy) return
  const points = rings.flat(2),
    width = rings[0].length,
    indices: number[] = []
  for (let j = 1; j < rings.length; j++) {
    for (let k = 0; k < width; k++) {
      const a = (j - 1) * width + k,
        b = (j - 1) * width + ((k + 1) % width)
      indices.push(a, b, b + width, a, b + width, a + width)
    }
  }
  if (cap)
    for (const far of [false, true]) {
      const base = points.length / 3,
        rim = rings[far ? rings.length - 1 : 0]
      points.push(...rim.flat())
      for (let j = 1; j < width - 1; j++) {
        if (far) indices.push(base, base + j, base + j + 1)
        else indices.push(base, base + j + 1, base + j)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setIndex(indices)
  const faces = smooth ? geo : geo.toNonIndexed()
  faces.computeVertexNormals()
  part(g, faces, c, 0, 0, 0, 1, 1, 1)
}

// y, lateral radius, longitudinal radius, optional fore/aft offset
export function casting(
  g: Solid,
  c: number,
  x: number,
  z: number,
  profile: [number, number, number, number?][],
  segments = 16,
) {
  if (g.userData.copy) return
  loft(
    g,
    c,
    profile.map(([y, w, d, shift = 0]) =>
      Array.from({ length: segments }, (_, i): Point => {
        const a = (2 * pi * i) / segments
        return [x + w * sin(a), y, z + shift + d * cos(a)]
      }),
    ),
    true,
  )
}
