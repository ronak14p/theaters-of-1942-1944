import * as T from 'three'
import { World, group, box, cos, sin, pi, cyl, random, finish, part, rock } from './kit'
import { chamfer, loft, oval, pipe, plate, spar, turned } from './sculpt'
import type { Point } from './story'
import { height } from './height'
import { plume } from './air'

const rust = 0x5d4b3e,
  polish = 0x897157,
  iron = 0x363535,
  stone = 0x8b8879,
  concrete = 0x7d7c70,
  recess = 0x262620,
  timber = 0x463729,
  snow = 0xe6edf4

function bag(g: T.Group, x: number, y: number, z: number, angle: number, winter = false) {
  const seed = x * 35 + angle + 17 * z
  const shade = sin(seed) > 0 ? 0x908364 : 0x786f50
  const turn = angle + 0.068 * sin(seed)
  // A flattened cloth sack with a pinched seam and a ragged cap of snow.
  // Use rounded rectangles that compress under the next course.
  const signed = (n: number) => Math.sign(n) * Math.abs(n) ** 0.68
  function layer(lift: number, radius: number, load = 0) {
    return Array.from({ length: 14 }, (_, i): Point => {
      const a = (-2 * pi * i) / 14
      const k = radius * (1 + 0.066 * sin(seed + a * 3) + load * 0.19 * sin(5 * a + seed))
      const u = 0.519 * signed(cos(a)) * k,
        v = 0.286 * signed(sin(a)) * k
      return [
        x + u * cos(turn) + v * sin(turn),
        y + lift + 0.049 * u * sin(seed) + (0.011 + 0.027 * load) * sin(seed + 2 * a),
        z + v * cos(turn) - u * sin(turn),
      ]
    })
  }
  loft(
    g,
    shade,
    [layer(-0.145, 0.73), layer(-0.089, 0.961), layer(0.044, 1), layer(0.137, 0.829)],
    true,
  )
  loft(g, 0x5e523d, [layer(-0.026, 1.009), layer(-0.006, 1.014)], true, false)
  if (winter)
    loft(
      g,
      snow,
      [layer(0.094, 0.975, 0.49), layer(0.161, 0.823, 0.63), layer(0.187, 0.454, 0.42)],
      true,
    )
}
export function foxhole(w: World, g: T.Group) {
  finish(g, 'cloth')
  if (!w.repeat(g, 'foxhole rim')) return
  for (let k = 0; k < 15; k++) {
    const a = (k * 2 * pi) / 15
    const x = 1.965 * cos(a),
      z = 1.965 * sin(a)
    rock(g, 0x63513e, x, 0.056, z, 0.586, 0.244, 0.469, a)
    for (let j = 0; j < 2; j++) {
      const t = a + j * 0.214
      bag(g, 1.963 * cos(t), 0.261 + 0.268 * j, 1.963 * sin(t), pi / 2 - t, j === 1)
    }
    box(g, 0x4c3928, 1.704 * cos(a), 0.242, 1.704 * sin(a), 0.115, 0.487, 0.109, 0, -a)
  }
}

export function casemate(w: World, g: T.Group) {
  finish(g, 'stone')
  if (!w.repeat(g, 'casemate')) return
  // Flared base, splinter cheeks, stepped embrasure and projecting roof.
  chamfer(g, concrete, 0, 0.67, 0, 8.436, 3.04, 6.421, 1.363, 0.089)
  // The toe of the revetment continues down into the escarpment. Step
  // its cap under the sandbags so none hang above the sloped ground.
  for (const side of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const x = side * (0.695 + 0.918 * j)
      const crown = 0.105 - 0.183 * j
      chamfer(
        g,
        0x6e6a5c,
        x,
        crown - 1.66,
        3.36 - 0.284 * Math.max(0, j - 2),
        1.196,
        3.32,
        1.136,
        0.218,
        0.038,
      )
      for (let k = 0; k < 3; k++)
        rock(
          g,
          0x746558,
          x + side * 0.17 * sin(j + k),
          crown - 0.56 - k * 0.67,
          3.88 + k * 0.316,
          0.712,
          0.56,
          0.557,
          j + k,
        )
    }
  chamfer(g, 0x676760, 0, 2.13, 0.125, 8.59, 0.323, 6.64, 1.347, 0.061)
  chamfer(g, concrete, 0, 2.755, -1.033, 8.151, 1.662, 4.87, 1.41, 0.073)
  chamfer(g, recess, 0, 2.786, 1.88, 6.194, 1.147, 0.943, 0.313)
  chamfer(g, 0x5d5d57, 0, 3.338, 0.121, 8.057, 0.322, 6.616, 1.21)
  chamfer(g, stone, 0, 3.796, 0.013, 8.882, 0.958, 7.073, 1.283, 0.197)
  chamfer(g, 0x71726a, 0, 4.318, 0.044, 8.339, 0.136, 6.674, 1.222, 0.063)
  for (const y of [0.445, 1.079, 1.71, 3.729]) box(g, 0x665f53, 0, y, 3.225, 5.616, 0.029, 0.037)
  for (const side of [-1, 1]) {
    plate(
      g,
      concrete,
      'y',
      2.763,
      [
        [side * 1.64, 1.042],
        [side * 3.512, 1.051],
        [side * 3.979, 2.3],
        [side * 2.85, 3.249],
        [side * 2.52, 3.249],
      ],
      1.278,
      0.061,
    )
    for (let j = 0; j < 5; j++) {
      box(g, 0x8a8679, side * (1.534 + j * 0.209), 2.794, 1.876 + j * 0.271, 0.266, 1.014, 0.372)
      box(g, 0x5d5b50, side * (1.557 + j * 0.209), 2.777, 2.064 + j * 0.271, 0.258, 0.937, 0.031)
    }
    for (let j = 0; j < 5; j++) {
      const z = 2.998 + sin(j * 47) * 0.077
      rock(g, 0x635e4f, side * (3.96 + 0.161 * j), -0.63 - 0.244 * j, z, 0.588, 0.548, 0.537, j)
    }
    for (let j = 0; j < 4; j++) {
      const x = side * (0.695 + 0.918 * j)
      for (let k = 0; k < 2; k++)
        bag(
          g,
          x + side * 0.352 * k,
          0.237 - 0.183 * j + 0.269 * k,
          3.517 - 0.284 * Math.max(0, j - 2),
          0.273 * side,
        )
    }
    for (let i = 0; i < 6; i++)
      cyl(g, iron, side * (0.236 + 0.455 * i), 1.732, 3.35, 0.051, 0.15, pi / 2)
    cyl(g, 0x706d5f, side * 2.961, 4.573, -1.859, 0.317, 0.52)
    cyl(g, 0x4e4b40, side * 2.961, 4.855, -1.859, 0.369, 0.119)
    for (let j = 0; j < 4; j++)
      pipe(
        g,
        iron,
        [
          [side * (0.388 + j * 0.66), 4.346, 2.787],
          [side * (0.477 + j * 0.66), 4.598, 2.787],
          [side * (0.651 + j * 0.66), 4.346, 2.787],
        ],
        0.026,
        7,
      )
  }
  for (let k = -1; k <= 1; k++) box(g, 0x6b6a5f, 0, 2.263, 1.968 + k * 0.298, 3.188, 0.128, 0.372)
  oval(g, 0x414337, 0, 2.746, 2.285, 0.756, 0.578, 0.651)
  turned(g, iron, 0, 2.741, [
    [2.326, 0.339],
    [2.937, 0.289],
    [3.117, 0.183],
    [4.143, 0.126],
    [4.89, 0.119],
    [4.967, 0.169],
    [5.157, 0.161],
  ])
  cyl(g, 0x161716, 0, 2.741, 5.168, 0.111, 0.044, pi / 2)
  spar(g, iron, [-2.346, 4.337, -1.231], [-2.346, 6.997, -1.231], 0.024)
}

export function hedgehog(w: World, g: T.Group) {
  finish(g, 'steel')
  if (!w.repeat(g, 'hedgehog')) return
  for (let k = 0; k < 3; k++) {
    const rx = k === 2 ? pi / 2 : 0,
      rz = k === 2 ? 0 : k ? 0.806 : -0.806
    box(g, iron, 0, 0, 0, 0.061, 2.716, 0.184, rx, 0, rz)
    for (const s of [-1, 1]) {
      box(g, rust, 0, -sin(rx) * s * 0.093, cos(rx) * s * 0.093, 0.192, 2.764, 0.039, rx, 0, rz)
      const y = 1.347 * s
      box(g, polish, -sin(rz) * y, cos(rz) * cos(rx) * y, sin(rx) * y, 0.185, 0.029, 0.217, rx, 0, rz)
    }
  }
  for (const side of [-1, 1]) {
    plate(
      g,
      rust,
      'z',
      side * 0.147,
      [
        [-0.383, -0.196],
        [0.009, -0.392],
        [0.373, -0.202],
        [0.369, 0.193],
        [0, 0.39],
        [-0.376, 0.196],
      ],
      0.058,
      0.012,
    )
    for (let i = 0; i < 6; i++)
      cyl(
        g,
        iron,
        0.261 * cos((i * pi) / 3),
        0.26 * sin((i * pi) / 3),
        side * 0.188,
        0.041,
        0.043,
        pi / 2,
      )
  }
}
export function gate(w: World, g: T.Group) {
  finish(g, 'steel')
  if (!w.repeat(g, 'Belgian gate')) return
  for (let k = -4; k <= 4; k++) {
    const x = k * 0.474
    box(g, rust, x, 1.127, 0, 0.112, 2.55, 0.143, -0.254)
    for (const y of [0.173, 1.086, 2.053]) {
      const z = (1.12 - y) * 0.259
      cyl(g, 0x8c7a64, x, y, z + 0.159, 0.052, 0.066, pi / 2)
      box(g, iron, x + 0.057, y, z, 0.036, 0.241, 0.174)
    }
  }
  for (const y of [0.173, 1.086, 2.053])
    box(g, iron, 0, y, (1.12 - y) * 0.259 + 0.087, 4.126, 0.112, 0.117)
  for (const side of [-1, 1]) {
    const x = side * 1.613
    spar(g, rust, [x, 2.139, -0.346], [x, 0, -1.957], 0.083)
    box(g, iron, x, 0.115, -0.857, 0.14, 0.154, 2.46)
    spar(g, polish, [x, 0.213, -1.742], [0, 1.116, 0], 0.056)
    for (const z of [-1.974, 0.359]) cyl(g, 0x4c4641, x, 0.14, z, 0.192, 0.271, 0, pi / 2)
  }
}

function farm(w: World, x: number, z: number, winter: boolean, broken: boolean, angle: number) {
  const base = group(w.scene, x, height(x, z, winter) - 0.053, z)
  base.rotation.y = angle
  finish(base, 'brick')
  const key = (winter ? 'snowy' : 'field') + (broken ? ' ruin' : ' house')
  const brick = winter ? 0x968277 : 0x9b8870
  // The stone shells repeat, but loose masonry follows each site's slope.
  // Outside the footing the snow can be well below the floor of a ruin.
  if (broken) {
    for (let j = 0; j < 32; j++) {
      const dx = 2.95 + sin(j) * 1.515,
        dz = -2.846 * cos(j * 0.42)
      const wx = x + dx * cos(angle) + dz * sin(angle)
      const wz = z + dz * cos(angle) - dx * sin(angle)
      const floor = dx < 3.69 && dz < 0.43 ? base.position.y + 0.096 : -Infinity
      const r = 0.254 + 0.153 * cos(j * 2.855)
      const y = Math.max(height(wx, wz, winter), floor) + r * 0.142
      rock(w.scene, brick, wx, y, wz, r, r * 0.721, r * 0.632, j + angle)
    }
  }
  if (!w.repeat(base, key)) return
  // A buried footing seats the corners on the uneven drifts.
  chamfer(base, 0x62584e, 0, -0.89, -2.756, 7.39, 1.971, 6.39, 0.123)
  // Stone piers leave real recesses for the gable windows and door.
  for (const s of [-1, 1]) {
    for (const [at, width] of [
      [0.998, 0.914],
      [3.046, 1.081],
    ])
      box(base, brick, s * at, 1.908, 0, width, 4.361, 0.641)
    box(base, brick, 1.948 * s, 0.586, 0, 1.202, 1.287, 0.53)
    box(base, brick, 1.986 * s, 3.439, 0, 1.224, 1.478, 0.573)
    for (const j of [-1, 0, 1]) {
      box(base, timber, 1.988 * s + 0.473 * j, 1.941, -0.042, 0.069, 1.531, 0.163)
      box(base, timber, 1.988 * s, 1.929 + j * 0.736, -0.042, 1.056, 0.081, 0.171)
    }
    box(base, timber, 1.988 * s, 2.762, 0.115, 1.328, 0.137, 0.639)
    chamfer(base, winter ? snow : stone, 1.988 * s, 1.167, 0.266, 1.278, 0.157, 0.567, 0.067)
    if (broken && s > 0) {
      for (let k = 0; k < 6; k++) {
        // Step the fractured rear edge inwards, keeping the front flush
        // with the gable. Every exposed course sits on the wall below it.
        const edge = -2.844 + k * 0.349,
          front = 0.22
        box(base, brick, s * 3.316, k * 0.547 + 0.137, (front + edge) / 2, 0.56, 0.548, front - edge)
        if (winter) {
          const lip = k === 5 ? front - edge + 0.2 : 0.4
          chamfer(
            base,
            snow,
            s * 3.316,
            k * 0.547 + 0.447,
            edge - 0.136 + lip / 2,
            0.61,
            0.081,
            lip,
            0.057,
            0.014,
          )
        }
        box(base, stone, s * 3.323, k * 0.547 + 0.137, edge, 0.526, 0.482, 0.437, 0, k * 0.221)
      }
    } else box(base, brick, s * 3.308, 1.769, -2.571, 0.624, 4.546, 5.93)
    for (let j = 0; j < 8; j++)
      box(
        base,
        j % 2 ? 0x6f6760 : 0x827464,
        3.311 * s,
        j * 0.497 + 0.124,
        0.179,
        j % 2 ? 0.681 : 0.547,
        0.483,
        0.426,
      )
    if (broken) box(base, 0x282725, s * 0.945, 2.768, 0.483, 0.149, 2.731, 0.104, 0.071, 0, s * 0.633)
  }
  box(base, brick, 0, 3.374, 0, 1.215, 1.448, 0.684)
  box(base, timber, 0, 2.589, 0.186, 1.418, 0.238, 0.596)
  box(base, brick, 0, 1.697, -5.667, 6.987, 4.525, 0.517)
  for (const end of [0, -5.671])
    plate(
      base,
      brick,
      'z',
      end,
      [
        [-3.622, 3.972],
        [3.622, 3.972],
        [0, 6.758],
      ],
      0.578,
      0.017,
    )
  box(base, 0x261f1b, 0, 4.986, 0.341, 0.639, 0.914, 0.102)
  box(base, timber, 0, 3.98, 0.35, 7.24, 0.188, 0.136)
  for (const side of [-1, 1]) {
    const tilt = -side * 0.654
    for (let j = 0; j < 10; j++) {
      const z = 0.332 - j * 0.691
      box(base, timber, side * 1.836, 5.377, z, 4.956, 0.175, 0.152, 0, 0, tilt)
      if (broken && side > 0 && j > 1 && j < 7) continue
      box(base, 0x514945, side * 1.888, 5.402, z, 4.925, 0.148, 0.709, 0, 0, tilt)
      if (winter) box(base, snow, side * 1.875, 5.518, z, 4.971, 0.172, 0.72, 0, 0, tilt)
    }
  }
  box(base, timber, 0, 6.886, -2.733, 0.197, 0.175, 6.842)
  chamfer(base, 0x796859, -2.064, 4.137, -3.488, 0.812, 7.248, 0.863)
  chamfer(base, stone, -2.064, 7.69, -3.488, 1.044, 0.221, 1.049)
  chamfer(base, winter ? snow : brick, -2.064, 7.899, -3.488, 0.992, 0.211, 1.011)
}

export function landmarks(w: World, winter: boolean) {
  const rng = random(winter ? 727 : 242)
  if (winter) {
    for (const x of [-9.9, 14.7]) {
      farm(w, x, -14.3, true, true, x < 0 ? 0.182 : -0.253)
      plume(w, x + 1, 0.11, -12, 1.14)
    }
    farm(w, 10.55, 26, true, false, pi + 0.318)
    farm(w, -8.26, 36, true, false, pi - 0.17)
  } else {
    for (const [x, z, a] of [
      [-1, -52, -0.31],
      [-23.7, -59, 0.29],
      [8.5, -64, -0.22],
      [26, -48, -0.247],
      [-13, -74, 0.16],
    ])
      farm(w, x, z, false, z === -52, a)
    for (const x of [-19, 1, 23]) plume(w, x, height(x, -58, false), -58, 1.12, false)
  }
  const wood = group(w.scene)
  finish(wood, 'wood')
  for (const s of [-1, 1]) {
    let prior: [number, number, number] | undefined
    for (let j = 0; j < 5; j++) {
      const x = winter ? 5.31 * s : s === 1 ? 19.5 : -3.9,
        z = (winter ? 29 : -35) + (winter ? 1 : -1) * j * 8.7
      const y = height(x, z, winter)
      cyl(wood, 0x514433, x, y + 2.596, z, 0.102, 5.372)
      box(wood, timber, x, y + 4.914, z, 1.873, 0.123, 0.152)
      for (const d of [-1, 1]) {
        const tx = x + d * 0.754
        cyl(wood, 0xb3b4a2, tx, y + 5.097, z, 0.074, 0.224)
        if (prior)
          pipe(
            wood,
            0x2b302d,
            [
              [prior[0] + d * 0.754, prior[1], prior[2]],
              [tx, (prior[1] + y + 5.19) / 2 - 0.59, (z + prior[2]) / 2],
              [tx, y + 5.19, z],
            ],
            0.019,
          )
      }
      prior = [x, y + 5.19, z]
    }
    for (let j = 0; j < 24; j++) {
      const x = winter ? s * 5.63 : s === 1 ? -3.74 : -16.379
      const z = (winter ? 25 : -36) + (winter ? 1 : -1) * j * 1.74
      const y = height(x, z, winter)
      if (j % 13 === 0) continue
      box(wood, 0x625544, x, y + 0.483, z, 0.155, 1.264, 0.161, 0, 0, 0.114 * sin(j * 73))
      for (const h of [0.246, 0.786])
        box(wood, timber, x + 0.074, y + h, z, 0.081, 0.139, 1.867, 0.053 * sin(j))
      if (winter) box(wood, snow, x + 0.074, y + 0.872, z, 0.13, 0.086, 1.846, 0.053 * sin(j))
    }
  }
  if (winter) return
  const grove = group(w.scene),
    crown = group(w.scene)
  finish(grove, 'wood')
  finish(crown, 'leaves')
  const spray = new T.PlaneGeometry()
  spray.userData.sourceUV = true
  for (let j = 0; j < 460; j++) {
    const z = -43 - rng() * 42,
      x = rng() * 99 - 49
    if (Math.abs(x + 10) < 4 || Math.abs(x - 12) < 3.6) continue
    const y = height(x, z, false),
      h = 0.59 + rng() ** 4 * 6.99
    if (h > 2.35) {
      cyl(grove, timber, x, y + 0.313 * h, z, 0.032 * h, h * 0.65, 0, 0, true)
      for (let k = 0; k < 3; k++)
        spar(
          grove,
          0x433c2a,
          [x, y + 0.27 * h, z],
          [x + 0.149 * h * cos(k * 2), y + 0.672 * h, z + 0.149 * h * sin(k * 2)],
          0.018 * h,
        )
    }
    for (let k = 0; k < 11; k++) {
      const a = k * 2.4 + j * 0.867
      const spread = k > 8 ? 0.06 : 0.218
      const px = x + sin(a) * spread * h,
        pz = z + cos(a) * spread * h
      const lift = (h > 2.35 ? 0.53 : 0.22) + k * 0.033
      part(
        crown,
        spray,
        k % 2 ? 0x839654 : 0x617742,
        px,
        y + h * lift,
        pz,
        h * 0.75,
        h * 0.736,
        1,
        0.473 * sin(a * 3.48),
        a * 0.713 + 0.436,
        0.627 * cos(a * 2.58),
      )
    }
  }
}

export function parachute(w: World, load: T.Group, silk: T.Group) {
  if (w.repeat(silk, 'supply silk')) {
    const geo = new T.SphereGeometry(1, 80, 13, 0, 2 * pi, 0.073, pi * 0.533)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i))
      const b = 0.91 + 0.077 * Math.abs(sin(a * 8))
      p.setXYZ(i, p.getX(i) * b, p.getY(i) + 0.108 * (1 - b), p.getZ(i) * b)
    }
    geo.computeVertexNormals()
    part(silk, geo, 0xf6e2af, 0, 0, 0, 1.96, 1.171, 1.96)
    for (let k = 0; k < 16; k++) {
      const a = (k * pi) / 8,
        x = cos(a),
        z = sin(a)
      const hem: [number, number, number] = [x * 1.782, -0.174, z * 1.782]
      pipe(
        silk,
        0x847e65,
        [[x * 0.137, 1.18, z * 0.137], [x * 1.26, 0.835, z * 1.26], [x * 1.748, 0.27, z * 1.748], hem],
        0.014,
        9,
      )
      spar(silk, 0xdbd5b6, hem, [x * 0.337, -3.498, z * 0.337], 0.014)
    }
  }
  if (w.repeat(load, 'supply crate')) {
    chamfer(load, 0x996642, 0, -3.817, 0, 1.017, 0.868, 0.836, 0.047)
    for (const j of [-1, 1]) {
      box(load, 0xe4bb78, j * 0.279, -3.81, 0, 0.098, 0.937, 0.887)
      box(load, 0x634e35, 0, -3.831 + j * 0.247, 0, 1.055, 0.075, 0.891)
      box(load, 0x3d3e2d, j * 0.28, -3.812, 0.446, 0.113, 0.142, 0.017)
    }
  }
}
