import * as T from 'three'
import { box, cyl, finish, group, mesh, pi, sin, cos, World } from './kit'
import { casting, chamfer, loft, oval, pipe, plate, spar } from './sculpt'
import { paint } from './textures'
import { aircraft } from './aircraft'
import { tracer } from './air'
import type { Point } from './story'

const gray = 0x667683,
  pale = 0x9ca6a6,
  rail = 0x879699,
  dark = 0x24323d,
  steel = 0x465867,
  red = 0x863f32,
  glass = 0x16354a,
  black = 0x121c24

// Each station is a fraction of length, half-beam at the rail, half-beam
// at the waterline and sheer. The stem rakes forward above the boot stripe.
const sections = [
  [-0.506, 0.018, 0.012, 0.66],
  [-0.474, 0.26, 0.136, 0.42],
  [-0.414, 0.558, 0.422, 0.2],
  [-0.343, 0.78, 0.675, 0.06],
  [-0.249, 0.951, 0.886, 0],
  [-0.156, 1, 0.976, 0],
  [0.214, 1, 0.975, 0],
  [0.308, 0.963, 0.867, 0],
  [0.41, 0.87, 0.738, 0.03],
  [0.48, 0.723, 0.56, 0.07],
  [0.499, 0.597, 0.447, 0.105],
]
function hull(g: T.Group, length: number, beam: number, h: number) {
  const profile = (low: number, high: number, band: boolean) =>
    sections.map(([f, rail, chine, sheer]) => {
      const rake = Math.max(0, Math.abs(f) - 0.4) * length * 0.24 * (f < 0 ? 1 : -1)
      const z = f * length,
        y = high + (band ? 0 : sheer * h * 0.24)
      const upper = (band ? chine : rail) * beam,
        lower = chine * beam * (band ? 0.78 : 1)
      const za = band ? z + rake : z,
        zb = z + rake * (band ? 1.7 : 1)
      return [
        [lower, low, zb],
        [upper, y, za],
        [-upper, y, za],
        [-lower, low, zb],
      ] as Point[]
    })
  loft(g, red, profile(-1.53, 0.37, true), false)
  loft(g, gray, profile(0.37, h, false), false)
  for (const s of [-1, 1]) {
    pipe(
      g,
      pale,
      sections.map(([f, b, , sheer]) => [b * beam * s, h + sheer * h * 0.24 + 0.015, f * length]),
      0.074,
      24,
    )
    pipe(
      g,
      dark,
      sections.map(([f, , c]) => [
        c * beam * s,
        0.398,
        f * length + Math.max(0, Math.abs(f) - 0.4) * length * 0.24 * (f < 0 ? 1 : -1),
      ]),
      0.047,
      22,
    )
  }
}

function guard(g: T.Object3D, a: Point, b: Point, h = 0.48, spacing = 1.27) {
  const n = Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / spacing)
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = a[0] + (b[0] - a[0]) * t,
      z = a[2] + (b[2] - a[2]) * t
    spar(g, rail, [x, a[1], z], [x, a[1] + h, z], 0.022)
  }
  for (const r of [0.48, 1])
    spar(g, pale, [a[0], a[1] + h * r, a[2]], [b[0], b[1] + h * r, b[2]], 0.018)
}

function funnel(g: T.Object3D, x: number, y: number, z: number, r: number, h: number) {
  const shell = (t: number, k: number): [number, number, number, number] => [
    y + h * t,
    r * k,
    r * k * 1.32,
    h * t * 0.214,
  ]
  casting(g, steel, x, z, [shell(0, 1.06), shell(0.72, 1), shell(1, 1)])
  casting(g, dark, x, z, [shell(0.735, 1.055), shell(0.97, 1.055), shell(1, 1.084)])
  for (const t of [0.16, 0.41, 0.68, 0.97])
    casting(g, t < 0.9 ? rail : dark, x, z, [shell(t, 1.095), shell(t + 0.018, 1.095)])
  oval(g, black, x, y + h + 0.067, z + h * 0.214, r * 0.923, 0.03, 1.19 * r)
  for (let k = -2; k <= 2; k++) {
    const w = r * Math.sqrt(1 - (0.291 * k) ** 2)
    spar(
      g,
      steel,
      [x - w, y + h + 0.1, z + h * 0.214 + 0.37 * r * k],
      [x + w, y + h + 0.1, z + h * 0.214 + 0.37 * r * k],
      0.03,
    )
  }
  for (const s of [-1, 1]) {
    spar(
      g,
      pale,
      [x + s * r * 1.08, y + 0.29, z],
      [x + s * r * 1.08, y + h * 0.88, z + h * 0.17],
      0.089,
    )
    spar(
      g,
      gray,
      [x + s * r * 1.08, y + h * 0.88, z + h * 0.17],
      [x + s * r * 1.08, y + h * 0.96, z + h * 0.17],
      0.116,
    )
  }
}

function battery(w: World, parent: T.Group, x: number, y: number, z: number, destroyer = false) {
  const g = group(parent, x, y, z)
  finish(g, 'steel')
  if (w.repeat(g, destroyer ? 'twin turret' : 'aa')) {
    cyl(g, steel, 0, 0, 0, 1.02, 0.27)
    cyl(g, black, 0, 0.147, 0, 0.88, 0.105)
    if (destroyer) {
      chamfer(g, gray, 0, 0.73, 0, 2.22, 1.11, 2.37, 0.49, 0.083)
      chamfer(g, pale, 0, 1.28, 0.13, 1.84, 0.104, 1.92)
      cyl(g, gray, 0.52, 1.4, 0.45, 0.235, 0.19)
    } else {
      cyl(g, steel, 0, 0.376, 0, 0.47, 0.47)
      box(g, gray, 0, 0.76, -0.13, 1.57, 0.79, 0.5, 0.25)
      box(g, pale, 0, 1.14, -0.092, 1.64, 0.078, 0.56, 0.25)
      box(g, shadowColor, 0, 0.79, 0.1, 0.88, 0.41, 0.48)
    }
    const elevation = destroyer ? 0.124 : 0.743
    for (const s of [-1, 1]) {
      const p = (d: number): Point => [
        s * 0.315,
        0.84 + sin(elevation) * d,
        (destroyer ? -0.97 : -0.27) - cos(elevation) * d,
      ]
      const len = destroyer ? 3.27 : 2.35
      spar(g, dark, p(-0.21), p(len), destroyer ? 0.093 : 0.068)
      spar(g, steel, p(-0.1), p(0.86), destroyer ? 0.181 : 0.134)
      spar(g, black, p(len - 0.193), p(len + 0.08), destroyer ? 0.129 : 0.091)
      spar(g, rail, p(len + 0.061), p(len + 0.093), destroyer ? 0.133 : 0.094)
      spar(g, 0x060a0d, p(len + 0.09), p(len + 0.097), destroyer ? 0.082 : 0.062)
      if (!destroyer) {
        box(g, gray, 0.58 * s, 0.61, 0.46, 0.28, 0.42, 0.46)
        cyl(g, black, s * 0.59, 0.89, 0.43, 0.21, 0.17, 0, pi / 2)
        cyl(g, rail, s * 0.692, 0.89, 0.43, 0.13, 0.067, 0, pi / 2)
        for (let j = 0; j < 8; j++) {
          const a = (2 * pi * j) / 8
          cyl(g, dark, s * 0.739, 0.89 + 0.101 * cos(a), 0.43 + 0.101 * sin(a), 0.016, 0.046, 0, pi / 2)
          const u = 0.92 + j * 0.069
          spar(g, j % 2 ? rail : dark, p(u), p(u + 0.042), 0.091)
        }
        for (let j = 0; j < 4; j++)
          cyl(g, rail, 0.68 * s, 0.46 + j * 0.184, -0.473 + j * 0.045, 0.041, 0.036, pi / 2)
        spar(g, steel, [s * 0.279, 1.158, 0.034], [s * 0.279, 1.439, 0.164], 0.033)
        pipe(
          g,
          rail,
          Array.from({ length: 15 }, (_, j) => [
            s * 0.279 + 0.109 * cos((pi * j) / 7),
            1.436 + 0.107 * sin((pi * j) / 7),
            0.164,
          ]),
          0.013,
          14,
        )
        box(g, steel, s * 0.468, 0.573, 0.737, 0.393, 0.154, 0.448)
        spar(g, steel, [s * 0.464, 0.172, 0.583], [s * 0.464, 0.578, 0.755], 0.049)
      }
    }
  }
  w.tag(g, 4, destroyer ? 7 : 5.92, 1.03)
  w.frames.push(
    (t) =>
      (g.rotation.y =
        (destroyer ? (z > 0 ? pi : 0) : -Math.sign(x) * 1.37) + 0.63 * sin(t * 0.85 + x + z)),
  )
  return g
}

const shadowColor = 0x30383a
function launch(g: T.Object3D, x: number, y: number, z: number) {
  casting(g, pale, x, z, [
    [y - 0.328, 0.23, 1.53],
    [y, 0.536, 2.19],
    [y + 0.152, 0.561, 2.316],
  ])
  oval(g, 0x594737, x, y + 0.153, z, 0.471, 0.059, 2.069)
  for (let i = -2; i <= 2; i++) box(g, 0xab855f, x, y + 0.222, z + i * 0.76, 0.838, 0.072, 0.199)
  for (const side of [-1, 1]) {
    const a = z + side * 1.36
    pipe(
      g,
      rail,
      [
        [x - Math.sign(x) * 0.81, y - 0.64, a],
        [x - Math.sign(x) * 0.8, y + 0.82, a],
        [x, y + 1.12, a],
      ],
      0.065,
    )
    spar(g, dark, [x, y + 1.12, a], [x, y + 0.13, a], 0.023)
  }
}

// A cut and sewn mast flag. The hoist remains fixed while waves travel
// toward the free edge. Use the same cloth normals and weave as the uniforms.
function pennant(w: World, bridge: T.Group) {
  const cloth = paint('cloth').clone()
  cloth.vertexColors = false
  cloth.customProgramCacheKey = () => 'signal flag'
  cloth.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 flag;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n flag=uv;')
    shader.fragmentShader =
      'varying vec2 flag;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float disc=1.-smoothstep(.278,.294,length((flag-.5)*vec2(1.68,1.)));
      diffuseColor.rgb*=mix(vec3(.92,.89,.84),vec3(.61,.027,.013),disc);`,
      )
  }
  const fabric = new T.PlaneGeometry(1.811, 1.077, 18, 6)
  const flag = mesh(bridge, fabric, cloth, 0.029, 13.69, -1.22)
  flag.receiveShadow = true
  const { position, uv } = fabric.attributes
  if (position instanceof T.BufferAttribute) position.setUsage(T.DynamicDrawUsage)
  w.frames.push((t) => {
    for (let j = 0; j < position.count; j++) {
      const u = uv.getX(j),
        v = uv.getY(j) - 0.5
      const angle = u * 8.92 - 5.23 * t + 0.861 * v
      position.setXYZ(
        j,
        u * 1.762,
        v * 1.077 + u * (0.055 * sin(angle * 1.6) - 0.085),
        u * (0.142 * sin(angle) + 0.061 * cos(angle * 1.483 + t) + 0.127),
      )
    }
    position.needsUpdate = true
    fabric.computeVertexNormals()
  })
}
function island(w: World, g: T.Group, hero: boolean) {
  const bridge = group(g, 6.8, 6.93, -8)
  w.tag(bridge, 3, 22.93, 6.51)
  if (hero)
    w.seats[2] = {
      name: 'Carrier bridge',
      slug: 'bridge',
      anchor: bridge,
      eye: [-2.394, 6.51, -0.97],
      aim: [-6.7, 3.27, 12.2],
    }
  pennant(w, bridge)
  finish(bridge, 'naval')
  if (!w.repeat(bridge, 'carrier tower')) return
  chamfer(bridge, steel, 0, 1.21, 0, 3.17, 2.53, 11.9, 0.71, 0.063)
  chamfer(bridge, gray, 0, 2.51, -0.51, 3.48, 0.21, 11.4, 0.44)
  chamfer(bridge, gray, 0, 3.15, -0.67, 3.04, 1.31, 9.53)
  for (let j = 0; j < 3; j++) {
    const y = 2.77 + 1.33 * j,
      d = 6.76 - j * 0.97,
      z = -2.12,
      wid = 3.4 - j * 0.21
    chamfer(bridge, pale, 0, y, z, wid + 0.68, 0.165, d + 0.79, 0.691)
    chamfer(bridge, gray, 0, y + 0.4, z, wid, 0.73, d, 0.61)
    chamfer(bridge, glass, 0, y + 0.905, z, wid + 0.043, 0.417, d + 0.036, 0.61)
    chamfer(bridge, rail, 0, y + 1.186, z, wid + 0.59, 0.166, d + 0.593, 0.7)
    for (const s of [-1, 1]) {
      for (let k = 0; k <= 7; k++) {
        const at = z + (d - 1.15) * (k / 7 - 0.5)
        box(bridge, pale, s * (wid / 2 + 0.036), y + 0.924, at, 0.066, 0.49, 0.062)
      }
      for (let k = -2; k <= 2; k++)
        box(bridge, pale, k * 0.46, y + 0.913, z + s * (d / 2 + 0.022), 0.056, 0.47, 0.066)
      guard(
        bridge,
        [s * (wid / 2 + 0.318), y + 0.073, z - d / 2 + 0.37],
        [s * (wid / 2 + 0.318), y + 0.073, z + d / 2 - 0.32],
        0.454,
        0.91,
      )
    }
  }
  // Compass platform, extended bridge wing, signal deck and rangefinders.
  chamfer(bridge, pale, 0, 5.39, -1.63, 5.51, 0.18, 3.89)
  guard(bridge, [-2.72, 5.46, -3.21], [-2.72, 5.46, 0], 0.56, 0.74)
  chamfer(bridge, steel, 0, 7.02, -2.21, 2.64, 0.52, 3.65)
  for (let k = 0; k < 6; k++) box(bridge, glass, 0, 0.72 + k * 0.293, -5.984, 1.95, 0.083, 0.066)
  for (const s of [-1, 1]) {
    cyl(bridge, rail, s * 1.12, 7.45, -3.42, 0.36, 0.541)
    cyl(bridge, dark, s * 1.12, 7.71, -3.42, 0.143, 1.11, 0, pi / 2)
    for (let j = 0; j < 11; j++)
      cyl(bridge, black, s * 1.598, 1.64, -4.72 + j * 0.891, 0.179, 0.064, 0, pi / 2)
    for (const z of [0.39, 1.89, 4.28])
      pipe(
        bridge,
        pale,
        [
          [s * 1.716, 0, z],
          [s * 1.716, 2.27, z],
          [s * 1.26, 2.72, z],
        ],
        0.074,
        6,
      )
    spar(bridge, pale, [s * 1.23, 6.62, -2.18], [0, 11.53, -1.28], 0.098)
    spar(bridge, steel, [s * 1.71, 2.68, 0.7], [0, 11.48, -1.3], 0.086)
    spar(bridge, dark, [s * 2.6, 8.51, -1.14], [s * 1.41, 4.127, 0.7], 0.021)
    spar(bridge, dark, [s * 2.71, 9.61, -1.14], [0, 13.524, -1.22], 0.019)
  }
  funnel(bridge, 0, 2.65, 2.41, 1.138, 5.54)
  cyl(bridge, steel, 0, 10.14, -1.22, 0.103, 8.7)
  for (let j = 0; j < 3; j++) {
    const y = 8.51 + j * 1.086
    box(bridge, dark, 0, y, -1.21, 6 - j * 0.64, 0.078, 0.117)
    spar(bridge, steel, [-2 + j * 0.21, y, -1.21], [0, y - 0.746, -1.21], 0.035)
    spar(bridge, steel, [2 - j * 0.21, y, -1.21], [0, y - 0.746, -1.21], 0.035)
  }
  cyl(bridge, gray, 0, 11.52, -1.23, 0.972, 0.213)
  for (let k = -5; k <= 5; k++) box(bridge, dark, k * 0.27, 12.21, -1.34, 0.041, 1.1, 0.081)
  for (let k = -2; k <= 2; k++) box(bridge, rail, 0, 12.21 + k * 0.254, -1.34, 2.838, 0.049, 0.081)
  for (let i = 0; i < 16; i++) box(bridge, rail, -1.63, 0.2 + i * 0.148, -3.52, 0.126, 0.033, 0.41)
}

const outline: [number, number][] = [
  [-6.83, -44.5],
  [6.83, -44.5],
  [7.991, -40.11],
  [7.991, 41.83],
  [7.28, 44.5],
  [-7.28, 44.5],
  [-7.991, 41.83],
  [-7.991, -40.11],
]
function flightDeck(g: T.Group) {
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, z)))
  const plane = new T.ShapeGeometry(shape).rotateX(pi / 2)
  const pos = plane.attributes.position
  plane.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3))
  for (let i = 0; i < pos.count; i++)
    plane.attributes.uv.setXY(i, pos.getX(i) / 16 + 0.5, pos.getZ(i) / 89 + 0.5)
  const top = mesh(g, plane, paint('deck'), 0, 6.921)
  top.name = 'Flight deck'
  top.receiveShadow = true
}
export function buildCarrier(w: World, g: T.Group, hero: boolean) {
  finish(g, 'naval')
  w.wakes.push({ object: g, length: 85, beam: 6.52 })
  if (w.repeat(g, 'carrier hull')) {
    hull(g, 85, 6.311, 4.28)
    // The narrower hangar sits well inside the flight deck's cantilever.
    chamfer(g, gray, 0, 4.36, 0, 12.91, 0.242, 73.79, 1.57)
    chamfer(g, dark, 0, 5.48, 0, 9.06, 2.22, 72.84, 1.14)
    plate(g, steel, 'y', 6.58, outline, 0.556, 0.048)
    plate(g, pale, 'y', 6.876, outline, 0.057, 0.013)
    for (const s of [-1, 1]) {
      box(g, gray, s * 5.89, 5.126, -36, 0.581, 1.97, 2.639)
      for (let j = 0; j < 23; j++) {
        const z = -34.48 + j * 3.108
        box(g, steel, s * 5.346, 5.381, z, 1.36, 1.99, 0.243)
        box(g, pale, s * 5.96, 5.381, z, 0.21, 2.04, 0.286)
        spar(g, gray, [s * 5.93, 4.416, z], [s * 7.615, 6.43, z], 0.143)
        if (j % 5 < 2 && j < 22) {
          box(g, gray, s * 5.72, 5.31, z + 1.57, 0.23, 1.88, 3.112)
          for (let k = 0; k < 4; k++)
            box(g, rail, s * 5.843, 4.76 + k * 0.38, z + 1.545, 0.07, 0.064, 3.01)
        } else if (j < 22) {
          box(g, black, s * 4.76, 5.401, z + 1.55, 0.329, 1.694, 3.06)
          box(g, 0xb68c52, s * 4.949, 5.889, z + 1.55, 0.064, 0.087, 1.616)
        }
      }
      for (let j = 0; j < 44; j++) {
        const z = -26.117 + j * 1.23
        const x = s * (6.319 - Math.max(0, Math.abs(z) - 17) * 0.045)
        cyl(g, black, x, 3.53, z, 0.141, 0.104, 0, pi / 2)
      }
      for (const z of [-25, -5.5, 15.6, 27.5]) launch(g, s * (Math.abs(z) > 20 ? 6.51 : 6.85), 4.91, z)
      box(g, gray, s * 7.78, 6.139, 0, 0.923, 0.177, 79.101)
      guard(g, [s * 8.18, 6.21, -39.36], [s * 8.18, 6.21, 39.43], 0.397, 2.069)
      for (const z of [-30, -19, 9, 22, 33]) {
        chamfer(g, steel, s * 7.11, 4.6, z, 4.271, 0.51, 4.15)
        cyl(g, gray, s * 8.416, 4.832, z, 1.651, 0.546)
        cyl(g, dark, s * 8.416, 5.109, z, 1.49, 0.066)
        // Fixed splinter guard with an opening toward the access catwalk.
        const lip: Point[] = []
        for (let j = -6; j <= 6; j++) {
          const a = (j * pi) / 8
          const x = s * (8.416 + 1.554 * cos(a)),
            end = z + 1.554 * sin(a)
          lip.push([x, 5.451, end])
          if (j % 2 === 0) spar(g, gray, [x, 5.077, end], [x, 5.457, end], 0.033)
          cyl(g, rail, x, 5.115, end, 0.043, 0.054)
        }
        pipe(g, pale, lip, 0.031, 18)
        spar(g, gray, [s * 5.341, 2.4, z], [s * 8.32, 4.61, z], 0.16)
      }
      for (let j = 0; j < 34; j++) box(g, rail, s * 7.51, 6.958, -39 + j * 2.365, 0.419, 0.069, 0.23)
      for (const z of [34.3, 36.1, 37.9, 39.7]) cyl(g, steel, s * 6.541, 6.995, z, 0.13, 0.149)
    }
    for (const z of [34.3, 36.1, 37.9, 39.7]) {
      pipe(
        g,
        dark,
        [
          [-6.56, 7.03, z],
          [0, 6.977, z + 0.306],
          [6.56, 7.03, z],
        ],
        0.035,
        10,
      )
    }
    for (const z of [-40.8, -38.1, 37.5, 39.61]) {
      for (const s of [-1, 1]) {
        spar(g, steel, [s * 1.31, 4.137, z], [s * 4.215, 6.38, z], 0.215)
        spar(g, gray, [s * 3.33, 4.23, z], [s * 3.33, 6.38, z], 0.141)
      }
    }
  }
  flightDeck(g)
  for (const s of [-1, 1])
    for (const z of [-30, -19, 9, 22, 33]) {
      const gun = battery(w, g, 8.416 * s, 5.133, z)
      // Fire from the alternating muzzles of the moving mount, in gun space.
      if (hero && s > 0 && z === 22) {
        for (let j = 0; j < 9; j++)
          tracer(
            w,
            [j % 2 ? 0.315 : -0.315, 2.484, -2.057],
            [sin(j * 2.54) * 1.6, 22, -24],
            3.7,
            j * 0.34,
            gun,
          )
      }
    }
  island(w, g, hero)
  for (let j = 0; j < 10; j++) {
    const p = aircraft(w, g, 'parked'),
      side = j % 2 ? 1 : -1
    p.position.set(side * 3.97, 7.537, 31.2 - Math.floor(j / 2) * 6.05 + side * 0.47)
    p.scale.setScalar(0.509)
    p.rotation.set(0.14, -side * 0.275, 0, 'YXZ')
  }
}

export function buildEscort(w: World, g: T.Group) {
  finish(g, 'naval')
  w.wakes.push({ object: g, length: 35, beam: 2.067 })
  if (w.repeat(g, 'destroyer hull')) {
    hull(g, 35, 2.067, 1.974)
    plate(
      g,
      steel,
      'y',
      2.03,
      [
        [-0.044, -17.694],
        [1.184, -14.6],
        [1.941, -8.29],
        [2.02, 9.53],
        [1.56, 16.77],
        [1.167, 17.34],
        [-1.167, 17.34],
        [-1.56, 16.77],
        [-2.02, 9.53],
        [-1.941, -8.29],
        [-1.184, -14.6],
      ],
      0.209,
      0.04,
    )
    chamfer(g, gray, 0, 2.565, -5.93, 3.207, 1.112, 7.314)
    chamfer(g, rail, 0, 3.352, -5.917, 2.94, 0.849, 4.941)
    chamfer(g, glass, 0, 4.07, -6.226, 2.95, 0.529, 4.301)
    chamfer(g, pale, 0, 4.443, -6.226, 3.53, 0.222, 4.711)
    chamfer(g, gray, 0, 4.784, -5.597, 2.047, 0.687, 2.61)
    for (const s of [-1, 1]) {
      guard(g, [s * 1.961, 2.087, -8.581], [s * 1.961, 2.087, 8.414], 0.387, 1.411)
      for (let j = 0; j < 5; j++) box(g, pale, s * 1.495, 4.12, -7.73 + j * 0.733, 0.069, 0.577, 0.067)
      spar(g, steel, [s * 1.223, 3.71, -4.09], [0, 8.31, -5.32], 0.094)
      spar(g, black, [0, 9.977, -5.32], [s * 1.59, 2.267, 12.28], 0.024)
      launch(g, s * 1.577, 2.732, 3.233)
      for (let j = 0; j < 14; j++) cyl(g, black, s * 2.073, 1.433, -6.56 + j, 0.086, 0.054, 0, pi / 2)
    }
    for (const side of [-1, 1]) {
      guard(g, [side * 1.19, 2.166, -14.494], [side * 1.961, 2.087, -8.581], 0.336, 1.054)
      guard(g, [side * 1.961, 2.087, 8.414], [side * 1.472, 2.145, 16.526], 0.38, 1.156)
      guard(g, [side * 1.717, 4.549, -7.759], [side * 1.717, 4.549, -4.718], 0.424, 0.765)
      cyl(g, rail, side * 0.679, 2.338, -14.993, 0.169, 0.295)
      pipe(
        g,
        black,
        [
          [side * 0.679, 2.436, -14.993],
          [side * 0.391, 2.211, -15.947],
          [side * 0.776, 1.922, -16.12],
        ],
        0.05,
      )
      for (let i = 0; i < 5; i++)
        cyl(g, black, side * 1.633, 2.862, -8.233 + i * 0.826, 0.099, 0.085, 0, pi / 2)
      for (let i = 0; i < 7; i++)
        box(g, rail, side * 1.226, 4.621 + 0.194 * i, -5.517, 0.383, 0.033, 0.104)
      spar(g, dark, [0, 9.77, -5.32], [side * 0.631, 2.309, -15.007], 0.016)
      box(g, gray, side * 0.849, 4.941, -6.163, 0.324, 0.716, 1.634)
      cyl(g, steel, side * 0.682, 5.526, -6.221, 0.197, 0.738, 0, pi / 2)
    }
    cyl(g, gray, 0, 5.319, -6.156, 0.471, 0.432)
    for (const z of [-1.31, 4.699]) funnel(g, 0, 2.07, z, 0.828, 4.242)
    cyl(g, rail, 0, 7.097, -5.32, 0.082, 6.11)
    for (let k = 0; k < 2; k++)
      box(g, steel, 0, 7.556 + k * 1.64, -5.32, 4.095 - k * 0.751, 0.114, 0.117)
    chamfer(g, gray, 0, 2.66, 9.148, 2.91, 1.217, 4.702)
    for (let k = -1; k <= 1; k++) cyl(g, dark, k * 0.52, 3.56, 9.17, 0.223, 3.972, pi / 2)
  }
  for (const z of [-12.32, 13.39]) battery(w, g, 0, 2.29, z, true)
}
