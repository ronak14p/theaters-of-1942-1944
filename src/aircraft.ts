import * as T from 'three'
import { box, cyl, finish, group, mesh, part, pi, sin, cos, World } from './kit'
import { loft, oval, pipe, plate, spar, turned } from './sculpt'
import type { Point } from './story'
import { film } from './textures'

type Model = 'fighter' | 'cargo' | 'dive' | 'parked'
const shadow = 0x19232c,
  white = 0xf2eee0,
  brass = 0xdea53e,
  aluminum = 0x94a3a5
const span = [0.34, 1.3, 2.1, 3.5, 4.73, 5.12, 5.38, 5.49]
function station(x: number) {
  const tip = Math.max(0, x - 4.73) / 0.77
  return {
    chord: (1.255 - 0.095 * x) * Math.sqrt(1 - tip * tip),
    center: -0.53 + 0.061 * x,
    y: -0.226 + Math.max(0, x - 0.86) * 0.087,
    thickness: 0.214 - 0.025 * x,
  }
}
function wing(g: T.Object3D, side: number, c: number, model: Model) {
  const rings = span.map((d) => {
    const { chord, center, y, thickness } = station(d)
    return Array.from({ length: 18 }, (_, j): Point => {
      const a = (j * pi) / 9
      return [side * d, y + thickness * sin(a) * (0.86 + 0.28 * cos(a)), center - chord * cos(a)]
    })
  })
  loft(g, c, side < 0 ? rings.reverse() : rings, true)
  if (model === 'fighter' || model === 'cargo') {
    for (let j = -2; j <= 2; j++) {
      const d = 2.42 + j * 0.31
      const stripes = [d - 0.151, d + 0.151].map((x) => {
        const { chord, center, y, thickness } = station(x)
        return Array.from({ length: 18 }, (_, k): Point => {
          const a = (k * pi) / 9
          return [
            side * x,
            y + (thickness + 0.009) * sin(a) * (0.86 + 0.28 * cos(a)),
            center - (chord + 0.01) * cos(a),
          ]
        })
      })
      loft(g, j % 2 ? shadow : white, side < 0 ? stripes.reverse() : stripes, true, false)
    }
  }
  // Rolled aileron hinge and outboard position light.
  spar(g, shadow, [side * 3.64, 0.09, 0.26], [side * 5.15, 0.19, 0.24], 0.012)
  oval(g, side < 0 ? 0xe23925 : 0x55b884, 5.46 * side, 0.18, -0.31, 0.06, 0.065, 0.128)
  // Beveled, swept stabilizers with a shallow upward cant.
  const tail = new T.ExtrudeGeometry(
    new T.Shape(
      [
        [0.05, 2.57],
        [1.74, 3.02],
        [2.04, 3.23],
        [2.13, 3.5],
        [1.93, 3.72],
        [0.05, 3.85],
      ].map(([x, z]) => new T.Vector2(side * x, z)),
    ),
    { depth: 0.056, bevelThickness: 0.025, bevelSize: 0.039, bevelSegments: 2 },
  )
  tail.rotateX(pi / 2)
  part(g, tail, c, 0, 0.24, 0, 1, 1, 1, 0, 0, side * 0.055)
  spar(g, shadow, [side * 0.21, 0.282, 3.43], [side * 2.08, 0.39, 3.47], 0.011)
}

function diveBrake(w: World, g: T.Object3D, side: number) {
  const flap = group(g, side * 0.76, -0.18, 0.485)
  if (w.repeat(flap, 'split-flap-' + side)) {
    const plate = new T.Shape()
    plate.moveTo(0, 0)
    plate.lineTo(side * 3.85, -0.16)
    plate.lineTo(side * 3.85, 0.27)
    plate.lineTo(0, 0.45)
    plate.closePath()
    // Perforations go through the flap so the sea can be seen between the spars.
    for (let i = 0; i < 17; i++)
      for (let j = 0; j < 2; j++) {
        const hole = new T.Path()
        hole.absarc(side * (0.139 + i * 0.22), 0.116 + j * 0.216 - i * 0.0095, 0.065, 0, 2 * pi, false)
        plate.holes.push(hole)
      }
    const geo = new T.ExtrudeGeometry(plate, { depth: 0.036, bevelEnabled: false, curveSegments: 3 })
    geo.rotateX(pi / 2)
    part(flap, geo, 0xb0392d, 0, 0, 0, 1, 1, 1)
    spar(flap, shadow, [0, 0.01, 0], [side * 3.85, 0.01, -0.16], 0.026)
    for (const x of [0.05, 1.1, 2.44, 3.74])
      spar(flap, aluminum, [side * x, 0.027, -x * 0.041], [side * x, 0.027, 0.433 - x * 0.044], 0.013)
  }
  w.after.push(() =>
    flap.rotation.set(-0.09 - Math.min(1, Math.max(0, -g.rotation.x * 1.5)), 0, side * 0.083, 'ZXY'),
  )
}

function canopy(w: World, g: T.Object3D, trim: number, cargo: boolean) {
  const glass = group(g)
  finish(glass, 'glass')
  if (!w.repeat(glass, 'glazing-' + g.name)) return
  const sections = cargo
    ? [
        [-3.18, 0.355, 0.43],
        [-2.62, 0.602, 0.77],
        [-1.92, 0.64, 0.78],
        [-1.48, 0.67, 0.6],
      ]
    : [
        [-1.67, 0.27, 0.605],
        [-1.25, 0.4, 0.967],
        [-0.94, 0.407, 1.002],
        [-0.3, 0.415, 1.012],
        [0.08, 0.4, 1.005],
        [0.66, 0.353, 0.9],
        [1.05, 0.288, 0.765],
        [1.53, 0.16, 0.477],
      ]
  const rings = sections.map(([z, width, peak]) => {
    const arch = Array.from({ length: 11 }, (_, j): Point => {
      const a = (j * pi) / 10
      return [width * cos(a), 0.361 + (peak - 0.361) * sin(a) ** 0.58, z]
    })
    pipe(g, trim, arch, !cargo && z === -1.25 ? 0.013 : 0.021, 10)
    return arch
  })
  loft(glass, 0x6594a7, rings, true)
  for (const n of [1, 5, 9])
    pipe(
      g,
      n === 5 ? aluminum : trim,
      rings.slice(n === 5 ? 2 : 0).map((row) => row[n]),
      n === 5 ? 0.019 : 0.026,
    )
  for (const s of [-1, 1]) {
    spar(g, shadow, [s * 0.405, 0.479, -1.48], [s * 0.356, 0.479, 0.95], 0.037)
    if (cargo)
      for (let i = 0; i < 7; i++) {
        oval(glass, 0x253c49, s * 0.68, 0.18, -1.28 + i * 0.511, 0.045, 0.198, 0.15)
      }
  }
  if (!cargo) {
    spar(g, shadow, [0, 0.98, -1.27], [0, 1.32, -1.26], 0.024)
    spar(g, shadow, [0, 1.305, -1.26], [0, 1.493, 3.59], 0.008)
    // Telescopic sight and dorsal defensive gun.
    turned(
      g,
      shadow,
      0,
      0.768,
      [
        [-2.46, 0.042],
        [-2.33, 0.042],
        [-2.33, 0.025],
        [-1.619, 0.025],
        [-1.601, 0.038],
        [-1.578, 0.038],
      ],
      24,
    )
    cyl(g, shadow, 0, 0.768, -1.58, 0.038, 0.012, pi / 2)
    oval(glass, 0x80bac6, 0, 0.768, -1.574, 0.031, 0.031, 0.007)
    for (let i = 0; i < 4; i++) {
      const theta = (i * pi) / 2
      spar(
        g,
        0xc2a86a,
        [0.008 * cos(theta), 0.768 + 0.008 * sin(theta), -1.564],
        [0.027 * cos(theta), 0.768 + 0.027 * sin(theta), -1.564],
        0.00082,
      )
    }
    // The forward eye is ahead of the pilot, under the moving canopy frame.
    box(g, shadow, 0, 0.576, -0.162, 0.565, 0.098, 1.913)
    for (const facing of [-1, 1]) {
      const z = facing < 0 ? -0.588 : 0.49
      const h = facing < 0 ? 0.806 : 0.754
      oval(g, 0x695540, 0, h - 0.179, z, 0.258, 0.156, 0.174)
      oval(g, 0x734e33, 0, h, z, 0.158, 0.173, 0.147)
      oval(g, 0xc39068, 0, h - 0.049, z + 0.092 * facing, 0.119, 0.106, 0.087)
      for (const s of [-1, 1]) {
        cyl(g, 0x21201e, s * 0.146, h - 0.025, z, 0.069, 0.036, 0, pi / 2)
        spar(
          g,
          0xc7ad75,
          [s * 0.189, h - 0.25, z + facing * 0.132],
          [s * 0.12, h - 0.066, z + facing * 0.017],
          0.024,
        )
        oval(g, shadow, s * 0.062, h + 0.008, z + facing * 0.157, 0.076, 0.045, 0.024)
      }
    }
    spar(g, shadow, [0, 0.69, 0.85], [0, 0.79, 1.87], 0.036)
  }
}

function engine(w: World, g: T.Object3D, x: number, c: number, parked: boolean, cargo: boolean) {
  const front = cargo ? -2.41 : -3.31
  if (!g.userData.copy) {
    turned(
      g,
      c,
      x,
      0,
      [
        [front - 0.03, 0.482],
        [front - 0.06, 0.56],
        [front, 0.646],
        [front + 0.13, 0.701],
        [front + 0.66, 0.694],
        [front + 0.79, 0.657],
        [front + 0.88, 0.618],
      ],
      24,
    )
    const lead = parked ? shadow : brass
    turned(
      g,
      lead,
      x,
      0,
      [
        [front, 0.648],
        [front + 0.105, 0.709],
        [front + 0.215, 0.71],
      ],
      24,
    )
    turned(
      g,
      shadow,
      x,
      0,
      [
        [front + 0.65, 0.696],
        [front + 0.714, 0.697],
      ],
      24,
    )
    cyl(g, 0x101518, x, 0, front + 0.056, 0.562, 0.1, pi / 2)
    for (let j = 0; j < 14; j++) {
      const a = (j * pi) / 7,
        dx = cos(a),
        dy = sin(a)
      spar(
        g,
        j % 2 ? 0x647078 : 0x465058,
        [x + dx * 0.19, dy * 0.19, front - 0.01],
        [x + dx * 0.481, dy * 0.481, front - 0.01],
        0.081,
      )
      spar(
        g,
        shadow,
        [x + dx * 0.696, dy * 0.696, front + 0.62],
        [x + dx * 0.675, dy * 0.675, front + 0.76],
        0.016,
      )
    }
    turned(
      g,
      aluminum,
      x,
      0,
      [
        [front - 0.414, 0.012],
        [front - 0.391, 0.084],
        [front - 0.284, 0.153],
        [front - 0.133, 0.168],
        [front - 0.124, 0.19],
        [front + 0.03, 0.176],
      ],
      16,
    )
    if (cargo)
      turned(
        g,
        c,
        x,
        0,
        [
          [front + 0.76, 0.66],
          [0.1, 0.52],
          [1.47, 0.054],
        ],
        16,
      )
    if (parked)
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * pi) / 3 + 0.28
        oval(g, shadow, x - 0.72 * sin(a), 0.72 * cos(a), front - 0.233, 0.091, 0.69, 0.021, 0, 0, a)
        oval(g, brass, x - 1.325 * sin(a), 1.325 * cos(a), front - 0.233, 0.054, 0.084, 0.022, 0, 0, a)
      }
  }
  if (!parked) {
    const m = new T.MeshBasicMaterial({
      map: film('rotor'),
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    })
    m.forceSinglePass = true
    const prop = mesh(g, new T.PlaneGeometry(3.18, 3.18), m, x, 0, front - 0.208)
    w.frames.push((t) => (prop.rotation.z = t * 36))
  }
}

export function ordnance(w: World, g: T.Group) {
  finish(g, 'steel')
  if (!w.repeat(g, 'ordnance')) return
  turned(
    g,
    0x464a36,
    0,
    0,
    [
      [-0.98, 0.018],
      [-0.91, 0.109],
      [-0.76, 0.194],
      [-0.61, 0.217],
      [0.35, 0.217],
      [0.76, 0.082],
      [0.94, 0.062],
    ],
    14,
  )
  turned(
    g,
    0xdfae46,
    0,
    0,
    [
      [-0.64, 0.221],
      [-0.59, 0.222],
    ],
    14,
  )
  for (const side of [-1, 1]) {
    plate(
      g,
      0x4a513e,
      'x',
      0,
      [
        [0.4, 0],
        [0.83, side * 0.264],
        [0.99, side * 0.264],
        [0.99, 0],
      ],
      0.023,
    )
    plate(
      g,
      0x4a513e,
      'y',
      0,
      [
        [0, 0.4],
        [0.264 * side, 0.83],
        [0.264 * side, 0.99],
        [0, 0.99],
      ],
      0.023,
    )
  }
}

export function aircraft(w: World, parent: T.Object3D, kind: Model) {
  const g = group(parent),
    cargo = kind === 'cargo',
    parked = kind === 'parked',
    dive = kind === 'dive'
  g.name = kind
  finish(g, 'plane', parked ? 'disc' : 'roundel')
  const c = parked ? 0xc3c5ae : dive ? 0x416784 : 0x626b57
  const trim = parked ? 0x646e65 : dive ? 0x274054 : 0x373e31
  if (w.repeat(g, 'airframe-' + kind)) {
    turned(
      g,
      c,
      0,
      0,
      cargo
        ? [
            [-3.94, 0.036],
            [-3.8, 0.32],
            [-3.36, 0.53],
            [-2.5, 0.664],
            [-0.3, 0.724],
            [1.46, 0.634],
            [3.73, 0.18],
            [4.12, 0.043],
          ]
        : [
            [-2.84, 0.605],
            [-2.44, 0.646],
            [-2.25, 0.61],
            [-1.53, 0.632],
            [-0.72, 0.626],
            [0.17, 0.551],
            [1.21, 0.455],
            [2.66, 0.308],
            [3.65, 0.197],
            [4.12, 0.097],
            [4.27, 0.011],
          ],
      24,
      1.071,
    )
    const underside = parked ? 0xd8d7b8 : dive ? 0xabc1c8 : 0x919790
    oval(g, underside, 0, -0.29, -0.35, 0.508, 0.411, 2.48)
    plate(
      g,
      c,
      'x',
      0,
      [
        [2.24, 0.15],
        [2.87, 0.664],
        [3.39, 1.395],
        [3.62, 1.566],
        [3.92, 1.52],
        [4.095, 1.276],
        [4.181, 0.607],
        [4.14, -0.042],
        [3.85, -0.146],
        [3.66, 0.12],
      ],
      0.138,
      0.043,
    )
    plate(
      g,
      trim,
      'x',
      0,
      [
        [3.81, 1.47],
        [4.06, 1.272],
        [4.154, 0.75],
        [4.16, 0.15],
        [3.77, 0.175],
      ],
      0.166,
      0.013,
    )
    for (const s of [-1, 1]) {
      wing(g, s, c, kind)
      if (!cargo) {
        spar(g, trim, [s * 0.535, 0.26, -2.48], [s * 0.545, 0.279, -1.72], 0.078)
        for (let k = 0; k < 6; k++)
          spar(
            g,
            shadow,
            [s * 0.55, -0.193, -2.38 + k * 0.09],
            [s * 0.686, -0.242, -2.31 + k * 0.09],
            0.052,
          )
      }
      if (parked) {
        spar(g, shadow, [s * 1.29, -0.25, -0.66], [s * 1.3, -1.08, -1.07], 0.078)
        cyl(g, shadow, s * 1.31, -1.08, -1.07, 0.285, 0.16, 0, pi / 2)
        cyl(g, aluminum, s * 1.398, -1.08, -1.07, 0.127, 0.018, 0, pi / 2)
      }
    }
    if (parked) {
      spar(g, shadow, [0, -0.11, 3.42], [0, -0.51, 3.51], 0.052)
      cyl(g, shadow, 0, -0.53, 3.52, 0.173, 0.082, 0, pi / 2)
    }
    if (dive) {
      for (const s of [-1, 1])
        spar(g, shadow, [s * 0.21, -0.53, -1.475], [s * 0.17, -0.82, -0.47], 0.039)
    }
  }
  canopy(w, g, trim, cargo)
  if (cargo) for (const x of [-2.03, 2.03]) engine(w, g, x, c, parked, cargo)
  else engine(w, g, 0, parked ? trim : c, parked, false)
  if (dive) {
    for (const s of [-1, 1]) diveBrake(w, g, s)
    const bomb = group(g, 0, -0.872, -0.39)
    ordnance(w, bomb)
    g.userData.store = bomb
  }
  return g
}
