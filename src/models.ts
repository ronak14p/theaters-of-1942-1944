import * as T from 'three'
import { box, cyl, group, pi, sin, cos, World, star, finish } from './kit'
import { casting, chamfer, loft, oval, pipe, plate, spar, turned } from './sculpt'
import { film } from './textures'
import { halo, puff } from './air'
import { age } from './events'
import { height, lanes, shermanPath } from './height'
import { clamp, ease, mix } from './story'
const dark = 0x242627,
  steel = 0x434546
const complexions = [0xb5815e, 0xbe8864, 0x986746, 0xb77e5d]
function uniform(body: T.Group, cloth: number, role: number, winter: boolean) {
  const web = winter ? 0x716a51 : 0x77744f,
    canvas = winter ? 0x787564 : 0x83734e
  const skin = complexions[role]
  // A narrow waist under the cartridge belt, broad shoulders and a folded collar.
  casting(
    body,
    cloth,
    0,
    0,
    [
      [-0.054, 0.218, 0.155],
      [0.082, 0.202, 0.142],
      [0.171, 0.192, 0.129],
      [0.266, 0.216, 0.144],
      [0.417, 0.24, 0.158],
      [0.489, 0.234, 0.138],
      [0.537, 0.136, 0.112],
    ],
    12,
  )
  if (winter) {
    casting(
      body,
      cloth,
      0,
      0,
      [
        [-0.237, 0.25, 0.19],
        [-0.128, 0.239, 0.177],
        [0.113, 0.21, 0.143],
      ],
      12,
    )
    casting(body, 0x464439, 0, 0, [
      [0.461, 0.168, 0.147],
      [0.54, 0.149, 0.141],
      [0.596, 0.121, 0.105],
    ])
  }
  casting(
    body,
    0x4c4931,
    0,
    0,
    [
      [0.065, 0.226, 0.163],
      [0.147, 0.225, 0.153],
    ],
    12,
  )
  cyl(body, skin, 0, 0.548, -0.023, 0.083, 0.145)
  // Jacket placket, pockets, folded lapels and the adjustment buckles.
  box(body, 0x75664b, 0, 0.328, -0.145, 0.029, 0.354, 0.022)
  for (const y of [0.208, 0.292, 0.371, 0.453]) cyl(body, 0x494331, 0, y, -0.162, 0.009, 0.008, pi / 2)
  for (const s of [-1, 1]) {
    plate(
      body,
      cloth,
      'z',
      -0.133,
      [
        [0.008 * s, 0.461],
        [0.076 * s, 0.401],
        [0.174 * s, 0.513],
        [0.084 * s, 0.553],
      ],
      0.043,
      0.008,
    )
    box(body, web, s * 0.089, 0.336, -0.132, 0.117, 0.12, 0.039, 0, -s * 0.23)
    box(body, canvas, s * 0.089, 0.38, -0.158, 0.126, 0.037, 0.019, 0, -s * 0.23)
    pipe(
      body,
      web,
      [
        [s * 0.159, 0.111, -0.127],
        [s * 0.136, 0.374, -0.139],
        [s * 0.139, 0.526, -0.063],
        [s * 0.131, 0.517, 0.077],
        [s * 0.118, 0.297, 0.178],
      ],
      0.029,
      8,
    )
    box(body, 0xab9c71, s * 0.135, 0.362, -0.165, 0.061, 0.038, 0.016, 0.16)
    for (let k = 0; k < 2; k++) {
      const x = s * (0.067 + 0.091 * k),
        z = k ? -0.125 : -0.163
      chamfer(body, web, x, 0.122, z, 0.081, 0.124, 0.068, 0.012, 0.008)
      box(body, canvas, x, 0.151, z - 0.034, 0.084, 0.055, 0.019, 0.114)
      cyl(body, 0x403d29, x, 0.131, z - 0.047, 0.008, 0.009, pi / 2)
    }
  }
  // Haversack, blanket roll, straps and a field canteen.
  chamfer(body, 0x4c5039, 0, 0.305, 0.201, 0.342, 0.392, 0.231, 0.049, 0.024)
  chamfer(body, canvas, 0, 0.373, 0.304, 0.295, 0.189, 0.052, 0.021, 0.014)
  cyl(body, web, 0, 0.527, 0.241, 0.084, 0.424, 0, pi / 2)
  for (const s of [-1, 1]) {
    box(body, 0x504933, s * 0.107, 0.318, 0.343, 0.033, 0.347, 0.022)
    box(body, 0xa59b74, s * 0.107, 0.239, 0.359, 0.047, 0.044, 0.016)
    cyl(body, 0x454231, s * 0.104, 0.527, 0.241, 0.091, 0.033, 0, pi / 2)
  }
  oval(body, 0x525840, -0.218, 0.062, 0.099, 0.066, 0.106, 0.079, -0.19)
  // A rolled flap with reinforced stitching sits over the canvas pocket.
  box(body, web, 0, 0.436, 0.336, 0.306, 0.049, 0.019)
  for (const s of [-1, 1]) {
    box(body, 0x423a29, 0.107 * s, 0.239, 0.368, 0.026, 0.024, 0.008)
    box(body, 0x6e6147, 0.107 * s, 0.133, 0.333, 0.029, 0.135, 0.022)
  }
  if (role === 2) {
    chamfer(body, 0x39412f, 0, 0.381, 0.36, 0.377, 0.543, 0.192)
    for (let j = -1; j <= 1; j++) cyl(body, dark, j * 0.1, 0.561, 0.462, 0.027, 0.043, pi / 2)
    box(body, 0x60684b, 0, 0.284, 0.451, 0.35, 0.206, 0.035)
    for (const s of [-1, 1]) {
      box(body, 0x554e37, s * 0.123, 0.349, 0.467, 0.043, 0.38, 0.022)
      box(body, 0x99895d, s * 0.123, 0.297, 0.478, 0.058, 0.049, 0.014)
    }
    spar(body, 0x2b302b, [0.138, 0.629, 0.378], [0.138, 1.283, 0.441], 0.008)
  }
}

function head(body: T.Group, role: number, winter: boolean) {
  const skin = complexions[role]
  // Shaped jaw, temples, ears, a nose bridge and shaded sockets below the helmet rim.
  casting(
    body,
    skin,
    0,
    -0.054,
    [
      [0.562, 0.041 + role * 0.005, 0.062, -0.046],
      [0.581, role === 1 ? 0.081 : 0.072, 0.091, -0.027],
      [0.642, 0.099, 0.112, -0.008],
      [0.704, 0.105, 0.116],
      [0.778, 0.098, 0.108],
      [0.806, 0.087, 0.09],
    ],
    12,
  )
  oval(body, skin, 0, 0.655, -0.169, 0.014, 0.033, 0.023, 0.38)
  oval(body, skin, 0, 0.635, -0.181, 0.018, 0.012, 0.014)
  oval(body, 0x8b543e, 0, 0.626, -0.181, 0.013, 0.003, 0.007)
  oval(body, 0xa36952, 0, 0.603, -0.168, 0.018, 0.005, 0.005)
  spar(body, 0x794937, [-0.018, 0.61, -0.171], [0.018, 0.609, -0.171], 0.0036)
  oval(body, skin, 0, 0.586, -0.146, 0.05, 0.026, 0.018)
  for (const side of [-1, 1]) {
    const s = side
    oval(body, skin, s * 0.099, 0.661, -0.044, 0.018, 0.034, 0.025)
    const a = -s * 0.381
    // A broken brow and a shallow lid keep the eyes in shade at the waterline.
    oval(body, skin, s * 0.051, 0.645, -0.146, 0.035, 0.022, 0.014, 0, a)
    oval(body, 0x85543b, s * 0.043, 0.668, -0.155, 0.029, 0.011, 0.007, 0, a)
    oval(body, 0x9d8166, s * 0.042, 0.666, -0.162, 0.014, 0.0044, 0.004, 0, a)
    oval(body, 0x36211c, s * 0.041, 0.666, -0.166, 0.0048, 0.0052, 0.003)
    pipe(
      body,
      0x503326,
      [
        [s * 0.017, 0.68, -0.171],
        [s * 0.043, 0.686, -0.162],
        [s * 0.069, 0.681, -0.147],
      ],
      0.0036,
      4,
    )
    spar(body, 0x674332, [s * 0.024, 0.672, -0.17], [s * 0.058, 0.672, -0.155], 0.0029)
    spar(body, 0x795343, [s * 0.013, 0.611, -0.17], [s * 0.026, 0.607, -0.167], 0.0027)
    pipe(
      body,
      0x3b392c,
      [
        [s * 0.129, 0.756, -0.069],
        [s * 0.104, 0.646, -0.069],
        [s * 0.067, 0.563, -0.111],
        [0, 0.556, -0.122],
      ],
      0.012,
      5,
    )
  }
  const lid = winter ? 0x545a4c : 0x434b34
  casting(
    body,
    0x252d25,
    0,
    -0.057,
    [
      [0.702, 0.159, 0.181],
      [0.717, 0.172, 0.191],
      [0.73, 0.165, 0.183],
    ],
    20,
  )
  casting(
    body,
    lid,
    0,
    -0.057,
    [
      [0.716, 0.168, 0.187],
      [0.736, 0.151, 0.168],
      [0.807, 0.142, 0.151],
      [0.862, 0.111, 0.116],
      [0.892, 0.068, 0.075],
      [0.902, 0.011, 0.01],
    ],
    18,
  )
  casting(
    body,
    winter ? 0x77766a : 0x636243,
    0,
    -0.057,
    [
      [0.741, 0.154, 0.17],
      [0.777, 0.151, 0.164],
    ],
    18,
  )
  // Thin cord netting lies on the crown, never floating out to the brim.
  for (let j = 0; j < 5; j++) {
    const a = (pi * j) / 5
    const arch = Array.from({ length: 11 }, (_, k): [number, number, number] => {
      const b = (k * pi) / 10
      return [0.155 * cos(b) * cos(a), 0.754 + 0.151 * sin(b), -0.057 + 0.169 * cos(b) * sin(a)]
    })
    pipe(body, 0x313829, arch, 0.0025, 10)
  }
  for (const [h, r, d] of [
    [0.804, 0.145, 0.154],
    [0.847, 0.125, 0.129],
  ]) {
    casting(
      body,
      0x313829,
      0,
      -0.057,
      [
        [h, r, d],
        [h + 0.0035, r, d],
      ],
      18,
    )
  }
  if (winter) {
    oval(body, 0xc8cdd2, -0.025, 0.888, -0.05, 0.091, 0.019, 0.083)
    oval(body, 0xb1b7bc, 0.061, 0.866, -0.012, 0.044, 0.009, 0.043, 0, 0, -0.466)
  }
  for (let j = 0; j < 3; j++) {
    const a = j * 0.194 + role * 0.57 + 0.54
    box(
      body,
      j === 0 ? 0x77674a : 0x656646,
      0.153 * sin(a),
      0.773,
      -0.057 + 0.17 * cos(a),
      0.014,
      0.055,
      0.013,
      0,
      a,
      0.217 * sin(j * 2),
    )
  }
}
function longarm(w: World, arms: T.Group, automatic: boolean) {
  const rifle = group(arms, 0.026, -0.096, -0.366)
  rifle.name = 'weapon'
  finish(rifle, 'steel')
  rifle.rotation.set(-0.112, 0.611, -0.043, 'YXZ')
  if (!w.repeat(rifle, automatic ? 'BAR' : 'carbine')) return
  plate(
    rifle,
    0x70442a,
    'x',
    0,
    [
      [-0.465, -0.027],
      [-0.46, 0.018],
      [0.183, 0.027],
      [0.282, 0.01],
      [0.419, 0.012],
      [0.426, -0.102],
      [0.289, -0.069],
      [0.217, -0.029],
      [0.086, -0.033],
    ],
    0.054,
    0.007,
  )
  box(rifle, dark, 0, -0.048, 0.427, 0.065, 0.121, 0.014)
  box(rifle, steel, 0, 0.04, 0.012, 0.068, 0.056, 0.291)
  const reach = automatic ? -0.837 : -0.677
  spar(rifle, dark, [0, 0.038, 0.13], [0, 0.038, reach], 0.018)
  for (const z of [-0.426, -0.309, -0.171]) box(rifle, 0x383531, 0, 0.01, z, 0.068, 0.074, 0.022)
  box(rifle, steel, 0, 0.069, reach + 0.047, 0.019, 0.067, 0.023)
  cyl(rifle, steel, 0.042, 0.046, 0.09, 0.016, 0.053, 0, pi / 2)
  if (automatic) box(rifle, dark, 0, -0.073, -0.041, 0.057, 0.169, 0.109, -0.086)
  pipe(
    rifle,
    0x473822,
    [
      [0, -0.019, -0.426],
      [0, -0.142, -0.072],
      [0, -0.141, 0.196],
      [0, -0.084, 0.37],
    ],
    0.009,
    8,
  )
}

type Leg = {
  thigh: T.Group
  shin: T.Group
  boot: T.Group
  side: number
  ankleY: number
  ankleZ: number
  pitch: number
}
const femur = 0.394,
  calf = 0.367,
  sole = 0.0875

type Footing = (x: number, z: number) => number

// Transform the heel and toe into world space after both hull and squad
// have moved. The two legs can stand on different surfaces at a hinge.
function stride(
  footing: Footing,
  g: T.Group,
  legs: Leg[],
  winter: boolean,
  cycle: number,
  speed: number,
  crouch: number,
) {
  g.updateWorldMatrix(true, false)
  const m = g.matrixWorld.elements
  function floor(x: number, z: number) {
    const wx = m[12] + x * m[0] + z * m[8],
      wz = m[14] + x * m[2] + z * m[10]
    return (footing(wx, wz) - m[13] - x * m[1] - z * m[9]) / m[5]
  }
  const grade = clamp(Math.abs(floor(0, -0.29) - floor(0, 0.29)) / 0.5)
  const reach = speed * (1 - 0.48 * grade)
  let hips = floor(0, 0) + 0.803 - crouch * (winter ? 0.683 : 0.48) - 0.044 * grade
  for (const leg of legs) {
    const u = cycle + (leg.side < 0 ? 0.5 : 0)
    const t = u - Math.floor(u)
    const swing = clamp((t - 0.54) / 0.46)
    const lift = sin(swing * pi) * (0.139 + 0.065 * grade) * clamp(speed * 6)
    const x = leg.thigh.position.x
    const z =
      reach * (t < 0.54 ? (2 * t) / 0.54 - 1 : 1 - 2 * ease(swing)) +
      leg.side * (winter ? 0.135 : 0.078 * (1 - clamp(speed * 6)))
    // Match the sole to the grade, then plant the lower of heel and toe.
    const pitch = clamp(Math.atan((floor(x, z - 0.208) - floor(x, z + 0.086)) / 0.294), -0.49, 0.68)
    const c = cos(pitch),
      s = sin(pitch)
    const toe = floor(x, z - 0.208 * c - sole * s) - 0.208 * s
    const heel = floor(x, z + 0.086 * c - sole * s) + 0.086 * s
    const y = Math.max(toe, heel) + sole * c + lift
    leg.ankleY = y
    leg.ankleZ = z
    leg.pitch = pitch
    hips = Math.min(hips, y + Math.sqrt((femur + calf - 0.004) ** 2 - z * z))
  }
  // Solve the two links in the sagittal plane. The ankle compensates for
  // the knee angle so that the planted foot never rotates with the shin.
  for (const { thigh, shin, boot, ankleY, ankleZ, pitch } of legs) {
    const rise = hips - ankleY
    const length = Math.hypot(rise, ankleZ)
    const hip =
      Math.atan2(-ankleZ, rise) +
      Math.acos(clamp((femur ** 2 + length ** 2 - calf ** 2) / (2 * femur * length), -1, 1))
    const knee = -Math.acos(clamp((length ** 2 - femur ** 2 - calf ** 2) / (2 * femur * calf), -1, 1))
    thigh.position.y = hips
    thigh.rotation.x = hip
    shin.rotation.x = knee
    boot.rotation.x = pitch - hip - knee
  }
  return hips
}

export function infantry(
  w: World,
  parent: T.Object3D,
  seed: number,
  winter = false,
  start = 0,
  medic = false,
  footing: Footing = (x, z) =>
    (w.groundHeight?.(x, z) ?? height(x, z, winter)) - (winter ? 0.036 : 0.017),
) {
  const g = group(parent),
    body = group(g, 0, 0.86, 0)
  const role = medic ? 3 : [0, 1, 2, 0][(seed + 4) % 4]
  w.soldiers.push(g)
  finish(g, 'cloth')
  g.userData.role = ['rifle', 'BAR', 'radio', 'medic'][role]
  const cloth = winter
    ? [0x737460, 0x716b5b, 0x686956, 0x787466][role]
    : [0x998965, 0x877856, 0x888464, 0x887454][role]
  // Vary the cut of each jacket without scaling the planted feet or eye anchors.
  body.scale.set(
    1 + 0.049 * sin(4.62 * seed),
    1 + 0.042 * sin(7.31 * seed),
    1 + 0.043 * cos(4.17 * seed),
  )
  if (w.repeat(body, 'uniform-' + role)) uniform(body, cloth, role, winter)
  const neck = group(body, 0, 0.546, 0)
  const face = group(neck, 0, -0.546, 0)
  neck.scale.set(0.898 + 0.048 * cos(5.45 * seed), 0.945 - 0.027 * sin(7.31 * seed), 0.935)
  if (w.repeat(face, 'helmet and face ' + role)) head(face, role, winter)
  const arms = group(body, 0, 0.446, 0)
  const legs: Leg[] = []
  if (w.repeat(arms, 'sleeves-' + role)) {
    for (const s of [-1, 1]) {
      const elbow: [number, number, number] = s > 0 ? [0.297, -0.249, -0.008] : [-0.247, -0.201, -0.208]
      const hand: [number, number, number] = medic
        ? [s * 0.174, -0.157, -0.394]
        : s > 0
          ? [0.112, -0.113, -0.273]
          : [-0.136, -0.096, -0.548]
      oval(arms, cloth, s * 0.223, -0.01, 0, 0.093, 0.102, 0.099)
      spar(arms, cloth, [s * 0.225, -0.016, 0], elbow, 0.094)
      oval(arms, cloth, ...elbow, 0.086, 0.084, 0.084)
      spar(arms, cloth, elbow, hand, 0.072)
      // Bunched sleeves narrow below the elbow, then fold over at the cuff.
      const fold = (t: number): [number, number, number] => [
        mix(elbow[0], hand[0], t),
        mix(elbow[1], hand[1], t),
        mix(elbow[2], hand[2], t),
      ]
      spar(arms, 0x585039, fold(0.79), hand, 0.066)
      spar(arms, cloth, fold(0.154), fold(0.244), 0.081)
      spar(arms, cloth, fold(0.64), fold(0.803), 0.078)
      const skin = winter ? 0x493e30 : complexions[role]
      oval(arms, skin, ...hand, 0.062, 0.05, 0.07)
      const [x, y, z] = hand
      spar(
        arms,
        skin,
        [x - s * 0.044, y + 0.006, z + 0.014],
        [x - s * 0.043, y + 0.046, z - 0.031],
        0.023,
      )
      for (let k = 0; k < 3; k++) {
        const at = z + 0.023 - k * 0.024
        spar(arms, skin, [x + s * 0.042, y - 0.024, at], [x + s * 0.048, y + 0.014, at - 0.009], 0.014)
      }
    }
  }
  if (medic) {
    const bag = group(arms, 0, -0.181, -0.405)
    bag.name = 'medical satchel'
    w.repeat(bag, 'satchel')
    chamfer(bag, 0x777552, 0, 0, 0, 0.38, 0.28, 0.17)
    box(bag, 0xbcaf86, 0, 0.065, -0.091, 0.36, 0.137, 0.029)
    for (const side of [-1, 1]) box(bag, 0x55432a, side * 0.114, 0.02, -0.11, 0.033, 0.205, 0.017)
  } else longarm(w, arms, role === 1)
  for (const side of [-1, 1]) {
    const thigh = group(g, 0.107 * side, 0.86, 0),
      shin = group(thigh, 0, -femur, 0),
      boot = group(shin, 0, -calf, 0)
    if (w.repeat(thigh, 'trouser')) {
      casting(
        thigh,
        winter ? 0x535548 : 0x625d43,
        0,
        0,
        [
          [-0.43, 0.093, 0.118, -0.01],
          [-0.395, 0.098, 0.132, -0.021],
          [-0.347, 0.104, 0.124, -0.009],
          [-0.325, 0.097, 0.113, -0.01],
          [-0.302, 0.092, 0.101],
          [-0.143, 0.102, 0.126],
          [0.069, 0.113, 0.137],
        ],
        10,
      )
    }
    if (w.repeat(shin, 'gaiter')) {
      casting(
        shin,
        winter ? 0x555746 : 0x69684b,
        0,
        0,
        [
          [-0.263, 0.071, 0.079],
          [-0.187, 0.081, 0.099],
          [-0.138, 0.089, 0.094],
          [-0.112, 0.104, 0.119],
          [-0.052, 0.094, 0.105],
          [0.055, 0.09, 0.091],
        ],
        10,
      )
      casting(
        shin,
        0x48382b,
        0,
        0,
        [
          [-0.388, 0.074, 0.101],
          [-0.334, 0.082, 0.098],
          [-0.241, 0.074, 0.077],
          [-0.151, 0.086, 0.099],
        ],
        10,
      )
      for (const y of [-0.183, -0.243]) cyl(shin, 0x72634c, 0, y, 0, 0.09, 0.032)
    }
    if (w.repeat(boot, 'boot')) {
      oval(boot, 0x473729, 0, -0.022, -0.074, 0.084, 0.065, 0.147)
      chamfer(boot, 0x272720, 0, -0.07, -0.061, 0.153, 0.035, 0.294, 0.047, 0.007)
    }
    legs.push({ thigh, shin, boot, side, ankleY: 0, ankleZ: 0, pitch: 0 })
  }
  // The same three files disembark at each beachhead. Offset their gait
  // and gaze so the squads do not march and shoulder their rifles in unison.
  const phase = seed * 2.748 + (w.soldiers.length - 1) * 0.67
  function pose(t: number, duck: number) {
    const moving = clamp((t - start) * 3)
    const relief = winter ? ease((t - 68) / 3) : 0
    g.rotation.x = -0.045 * duck
    const a = t * (winter ? 2 : 5.1) + phase + sin(t * 0.49) * 1.28
    const rest = winter
      ? (0.286 + 0.042 * sin(seed * 2)) * (1 - relief)
      : 0.114 * clamp(2 * sin(t * 0.48 + seed) - 0.68) + 0.11 * (1 - moving)
    const crouch = mix(rest, winter ? 0.56 : 0.694, duck)
    const scan = 0.27 * sin(t * 0.743 + phase * 0.67) + 0.148 * sin(t * 1.14 + seed * 0.89)
    neck.rotation.set(0.102 + 0.89 * crouch + 0.076 * cos(a), scan, 0.048 * cos(t + seed))
    arms.rotation.z = 0.071 * sin(phase * 2.61) + 0.045 * sin(a)
    arms.rotation.y = 0.126 * sin(phase * 1.35 + t * 0.477)
    arms.rotation.x =
      0.103 * cos(phase) + 0.083 * sin(a) + crouch * 0.48 + relief * (1.37 + 0.24 * sin(t * 4))
    if (winter) arms.rotation.x += 0.279 * (0.5 + 0.5 * sin(t * 0.849 + seed * 2.8)) * (1 - relief)
    arms.rotation.x = mix(arms.rotation.x, 0.286, duck)
    body.rotation.set(
      -0.101 - crouch - 0.068 * moving,
      0.121 * sin(a) + 0.066 * sin(seed * 4),
      0.042 * cos(a),
    )
    const step = winter ? 0 : ((0.173 + 0.087 * ease((t - 39) / 2)) * moving) / cos(g.rotation.y)
    const hips = stride(footing, g, legs, winter, a / (2 * pi), step * (1 - 0.42 * duck), crouch)
    body.position.y = hips + 0.011 * cos(a * 2)
  }
  // A live strike can arrive while the timeline is paused. Re-solve the
  // knees at the same footfall and take the strongest overlapping reaction.
  let time = 0,
    cover = 0
  w.after.push((t) => {
    time = t
    cover = 0
    pose(time, 0)
  })
  w.takeCover.set(g, (strength) => {
    if (strength <= cover) return
    cover = strength
    pose(time, cover)
  })
  return g
}

function runningGear(
  w: World,
  g: T.Group,
  c: number,
  trim: number,
  length: number,
  half: boolean,
  panther: boolean,
) {
  const variant = panther ? 'winter' : half ? 'transport' : 'M4'
  const steelTread = panther ? 0x494e51 : 0x45443a
  const radius = half ? 0.414 : 0.502,
    centerY = radius + 0.064
  const rear = half ? 1.053 : 0
  const span = (half ? 3.66 : length - 0.096) - radius * 2
  for (const side of [-1, 1]) {
    function wheel(z: number, r: number, y: number, front = false) {
      const stagger =
        panther && r < 0.43 && Math.floor(((z - rear) * 8) / span + 4) % 2 === 0 ? 0.126 : 0
      const hub = group(g, side * (front ? 1.116 : 1.314 - stagger), y, z)
      finish(hub, 'steel')
      if (w.repeat(hub, variant + ' wheel ' + side + ' ' + r)) {
        const x = side * 0.178
        cyl(hub, 0x212422, 0, 0, 0, r, 0.32, 0, pi / 2)
        cyl(hub, c, x, 0, 0, r * 0.874, 0.069, 0, pi / 2)
        cyl(hub, steelTread, x * 1.221, 0, 0, r * 0.634, 0.044, 0, pi / 2)
        cyl(hub, trim, x * 1.38, 0, 0, r * 0.361, 0.103, 0, pi / 2)
        cyl(hub, c, x * 1.67, 0, 0, r * 0.231, 0.043, 0, pi / 2)
        for (let k = 0; k < 6; k++) {
          const a = (pi * k) / 3
          cyl(hub, dark, x * 1.337, r * 0.523 * sin(a), r * 0.523 * cos(a), r * 0.099, 0.037, 0, pi / 2)
          if (front) box(hub, 0x30322e, 0, r * sin(a), r * cos(a), 0.29, 0.08, 0.05, -a)
        }
      }
      w.after.push(() => (hub.rotation.x = -(g.userData.distance || 0) / r))
    }
    // Recess the continuous backing belt behind the bogies. Individual cleats
    // travel at constant arc speed around both sprockets, including the bends.
    const belt: [number, number][] = []
    for (const end of [1, -1])
      for (let j = 0; j <= 8; j++) {
        const theta = (j * pi) / 8
        belt.push([rear + end * (span / 2 + radius * sin(theta)), centerY - end * radius * cos(theta)])
      }
    plate(g, 0x222622, 'x', side * 1.088, belt, 0.284, 0.019)
    const path = 2 * span + 2 * pi * radius,
      links = half ? 36 : panther ? 57 : 51
    for (let j = 0; j < links; j++) {
      const shoe = group(g)
      finish(shoe, 'steel')
      if (w.repeat(shoe, variant + ' tread')) {
        box(shoe, steelTread, 0, 0, 0, 0.662, 0.092, (path / links) * 0.931)
        for (const s of [-1, 1]) {
          box(shoe, 0x656459, 0.174 * s, -0.056, 0, 0.346, 0.039, 0.06, 0, s * 0.251)
          cyl(shoe, 0x898577, 0.323 * s, 0, 0, 0.044, 0.055, 0, pi / 2)
        }
      }
      w.after.push(() => {
        let u = ((path * j) / links + (g.userData.distance || 0)) % path
        const reverse = u >= path / 2
        if (reverse) u -= path / 2
        const sign = reverse ? -1 : 1
        const a = Math.max(0, u - span) / radius
        shoe.position.set(
          1.217 * side,
          centerY - sign * radius * cos(a),
          rear + sign * (Math.min(u, span) - span / 2 + radius * sin(a)),
        )
        shoe.rotation.x = -a + (reverse ? pi : 0)
      })
    }
    const wheels = panther ? 8 : half ? 5 : 6
    for (const end of [-1, 1]) wheel(rear + (end * span) / 2, radius * 0.87, centerY)
    for (let j = 0; j < wheels; j++) {
      const z = rear + ((j + 0.5) / wheels - 0.5) * (span - (half ? 0.57 : 0.703))
      wheel(z, panther ? 0.405 : half ? 0.235 : 0.322, panther ? 0.533 : half ? 0.358 : 0.434)
    }
    if (panther) {
      // Interleaved wheels on independent trailing arms, under side skirts.
      for (let i = 0; i < 8; i++) {
        const z = ((i - 3.5) * (span - 0.703)) / 8
        spar(g, steel, [1.023 * side, 0.763, z - 0.302], [1.144 * side, 0.531, z], 0.082)
      }
      for (let j = -2; j <= 2; j++) {
        const x = 1.59 * side,
          z = j * 1.123
        plate(
          g,
          j % 2 ? c : 0xadb3b1,
          'x',
          x,
          [
            [z - 0.553, 0.932],
            [z + 0.54, 0.922],
            [z + 0.54, 1.18],
            [z - 0.553, 1.18],
          ],
          0.062,
          0.012,
        )
        for (const k of [-1, 1]) cyl(g, trim, x * 1.029, 1.134, z + k * 0.374, 0.025, 0.038, 0, pi / 2)
      }
    } else
      for (let j = -1; j <= 1; j++) {
        const z = rear + j * (half ? 0.795 : 1.307)
        box(g, c, side * 1.528, centerY + 0.21, z, 0.127, 0.2, half ? 0.464 : 0.712)
        for (const dir of [-1, 1])
          spar(
            g,
            trim,
            [side * 1.572, centerY + 0.235, z],
            [side * 1.567, centerY - 0.13, z + dir * (half ? 0.18 : 0.298)],
            0.057,
          )
        cyl(g, steel, side * 1.581, centerY + 0.334, z, 0.077, half ? 0.476 : 0.626, pi / 2)
        for (const d of [-1, 1])
          cyl(g, trim, side * 1.567, centerY + 0.342, z + d * 0.236, 0.097, 0.085, pi / 2)
      }
    if (half) wheel(-2.079, 0.508, 0.515, true)
    const z = half ? 1.015 : 0
    const len = half ? 3.916 : length
    chamfer(g, c, side * 1.207, half ? 1.063 : 1.153, z, 0.794, 0.096, len, 0.146)
    box(g, trim, side * 1.575, half ? 1.093 : 1.191, z, 0.055, 0.093, len - 0.32)
  }
}

function halftrack(g: T.Group, c: number, trim: number) {
  chamfer(g, c, 0, 0.925, 0, 2.17, 0.655, 5.65, 0.294, 0.049)
  chamfer(g, c, 0, 1.413, -1.969, 1.63, 0.517, 1.733, 0.154, 0.049)
  box(g, dark, 0, 1.206, -2.86, 1.293, 0.85, 0.081)
  for (let j = -6; j <= 6; j++) box(g, c, j * 0.101, 1.212, -2.913, 0.048, 0.8, 0.075)
  box(g, steel, 0, 0.774, -3.088, 2.585, 0.162, 0.187)
  cyl(g, trim, 0, 0.879, -3.247, 0.187, 1.66, 0, pi / 2)
  box(g, 0x213339, 0, 1.953, -1.083, 2.16, 0.679, 0.095, -0.21)
  for (let j = -1; j <= 1; j++) box(g, c, j * 1.075, 1.96, -1.129, 0.088, 0.721, 0.094, -0.21)
  chamfer(g, c, 0, 2.316, -0.488, 2.365, 0.118, 1.422, 0.124)
  for (const s of [-1, 1]) {
    plate(
      g,
      c,
      'x',
      s * 1.123,
      [
        [-1.23, 1.136],
        [-1.19, 1.86],
        [-0.964, 2.305],
        [0.052, 2.29],
        [0.113, 2.053],
        [2.75, 2.049],
        [2.831, 1.141],
      ],
      0.118,
      0.028,
    )
    box(g, trim, s * 1.179, 2.083, 1.411, 0.121, 0.082, 2.743)
    box(g, 0x323d39, s * 1.214, 1.968, -0.584, 0.047, 0.289, 0.612)
    box(g, steel, s * 1.221, 1.637, -0.315, 0.067, 0.055, 0.195)
    // Folded window visors, hinge pins, wipers and running boards.
    box(g, c, s * 1.263, 2.143, -0.584, 0.189, 0.053, 0.689, 0, 0, -0.24 * s)
    spar(g, dark, [s * 0.386, 1.672, -1.259], [s * 0.747, 2.021, -1.137], 0.016)
    spar(g, dark, [s * 0.813, 1.812, -1.201], [s * 0.635, 2.186, -1.134], 0.017)
    for (const y of [1.307, 1.723]) cyl(g, trim, 1.225 * s, y, -1.012, 0.038, 0.166)
    for (let j = 0; j < 6; j++)
      box(g, steel, 0.848 * s, 1.416, -1.422 - j * 0.139, 0.054, 0.263, 0.04, -0.216)
    box(g, c, s * 0.732, 1.665, -2.076, 0.04, 0.064, 1.45)
    for (const z of [-1.567, -2.471]) {
      box(g, dark, s * 0.843, 1.564, z, 0.067, 0.259, 0.064)
      box(g, trim, s * 0.867, 1.596, z, 0.047, 0.11, 0.115)
    }
    pipe(
      g,
      trim,
      [
        [s * 0.696, 1.251, -2.756],
        [s * 0.72, 1.713, -2.769],
        [s * 1.179, 1.72, -2.76],
        [s * 1.184, 1.252, -2.737],
      ],
      0.032,
    )
    box(g, trim, s * 1.206, 0.857, -0.696, 0.44, 0.08, 0.872)
    for (const z of [-1.384, -2.772])
      box(g, trim, s * 1.165, 1.066, z, 0.722, 0.094, 0.362, z < -2 ? -0.437 : 0.437)
    for (let k = 0; k < 3; k++) {
      chamfer(g, 0x68644e, s * 0.771, 1.699, 0.482 + 0.764 * k, 0.339, 0.509, 0.637)
      box(g, 0x453f30, s * 0.771, 1.769, 0.482 + 0.764 * k, 0.347, 0.056, 0.653)
    }
    box(g, trim, s * 1.165, 1.173, -2.088, 0.736, 0.095, 1.423)
    box(g, 0x676443, s * 0.797, 1.388, 1.314, 0.474, 0.214, 2.724)
    cyl(g, dark, s * 0.955, 1.429, -2.739, 0.182, 0.276, pi / 2)
    cyl(g, 0xf7e7b9, s * 0.955, 1.429, -2.886, 0.129, 0.026, pi / 2)
    star(g, 1.216 * s, 1.611, 0.81, 0.346, (s * pi) / 2)
    for (let j = 0; j < 8; j++)
      cyl(g, trim, 1.216 * s, 1.876, 0.255 + j * 0.32, 0.025, 0.033, 0, pi / 2)
  }
  box(g, c, 0, 1.608, 2.777, 2.207, 0.917, 0.151)
  cyl(g, steel, 0, 2.46, 0.009, 0.422, 0.133)
  spar(g, steel, [0, 2.474, 0], [0, 2.866, -0.105], 0.072)
  box(g, dark, 0, 2.916, -0.123, 0.139, 0.172, 0.721)
  cyl(g, steel, 0, 2.956, -0.884, 0.036, 0.957, pi / 2)
  box(g, c, 0.174, 2.817, -0.171, 0.231, 0.28, 0.303)
  for (let j = 0; j < 7; j++) cyl(g, dark, 0, 2.956, -0.508 - j * 0.074, 0.056, 0.025, pi / 2)
  for (const s of [-1, 1]) {
    spar(g, steel, [0.076 * s, 2.916, 0.159], [0.119 * s, 2.837, 0.279], 0.026)
    cyl(g, dark, 0.119 * s, 2.889, 0.28, 0.035, 0.163)
  }
  box(g, trim, 0, 1.658, -2.028, 0.06, 0.086, 1.608)
  for (const s of [-1, 1]) cyl(g, 0x504b36, s * 0.684, 1.593, 2.921, 0.226, 0.718)
}

function armorBody(
  g: T.Group,
  c: number,
  trim: number,
  length: number,
  panther: boolean,
  winter: boolean,
) {
  const bow = -length / 2
  const rear = -bow
  // Cast differential nose and a sloping glacis meeting the engine deck.
  const step = panther ? 1.41 : 1.07
  plate(
    g,
    c,
    'x',
    0,
    [
      [bow + 0.09, 0.798],
      [bow + 0.413, 0.434],
      [rear - 0.589, 0.434],
      [rear - 0.283, 1.042],
      [rear - 0.391, 1.738],
      [rear - 0.852, 1.81],
      [bow + step, 1.81],
    ],
    2.42,
    0.075,
  )
  plate(
    g,
    c,
    'x',
    0,
    [
      [bow + 0.541, 1.21],
      [bow + step, 1.819],
      [rear - 0.391, 1.791],
      [rear - 0.293, 1.204],
    ],
    2.694,
    0.053,
  )
  if (panther) {
    // Panther's angular lower bow, welded upper glacis and ball mount.
    plate(
      g,
      c,
      'x',
      0,
      [
        [bow - 0.012, 0.932],
        [bow + 0.496, 0.401],
        [bow + 0.851, 0.427],
        [bow + 1.53, 1.82],
        [bow + 1.344, 1.844],
      ],
      2.61,
      0.04,
    )
    box(g, trim, 0, 0.947, bow - 0.011, 2.594, 0.044, 0.054)
    oval(g, trim, -0.675, 1.419, bow + 0.652, 0.286, 0.241, 0.286, 0)
    oval(g, 0x343837, -0.675, 1.421, bow + 0.449, 0.139, 0.11, 0.129)
    spar(g, dark, [-0.675, 1.416, bow + 0.393], [-0.675, 1.436, bow - 0.038], 0.042)
    for (const side of [-1, 1]) {
      const x = side * 1.273
      plate(
        g,
        trim,
        'x',
        x,
        [
          [bow - 0.122, 0.733],
          [bow - 0.167, 1.027],
          [bow + 0.09, 1.064],
          [bow + 0.531, 0.437],
        ],
        0.101,
        0.021,
      )
      cyl(g, steel, x, 0.887, bow - 0.045, 0.064, 0.12, 0, pi / 2)
      pipe(
        g,
        steel,
        [
          [x, 0.891, bow - 0.081],
          [x, 0.835, bow - 0.292],
          [x, 0.712, bow - 0.322],
          [x, 0.674, bow - 0.089],
        ],
        0.038,
        8,
      )
      // Side-mounted pioneering tools and tow cable.
      pipe(
        g,
        steel,
        [
          [1.417 * side, 1.577, -1.84],
          [1.488 * side, 1.68, -1.284],
          [1.446 * side, 1.64, 0.62],
          [1.493 * side, 1.714, 2.216],
        ],
        0.031,
      )
      for (const z of [-1.664, -0.78, 0.01, 1.843])
        box(g, trim, 1.443 * side, 1.601, z, 0.165, 0.16, 0.072)
      box(g, 0x6c6352, 1.439 * side, 1.428, -0.813, 0.069, 0.073, 1.531)
      chamfer(g, steel, 1.447 * side, 1.438, -1.709, 0.114, 0.192, 0.287, 0.038)
    }
  } else cyl(g, c, 0, 0.801, bow + 0.306, 0.354, 1.919, 0, pi / 2)
  box(g, trim, 0, 1.795, bow + step, 2.57, 0.083, 0.127)
  const tilt = Math.atan((step - 0.12) / 1.02)
  for (const s of [-1, 1]) {
    const x = s * 1.1
    for (let k = 0; k < 6; k++)
      cyl(g, trim, s * 1.402, 1.71, bow + step + 0.138 + k * 0.303, 0.035, 0.052, 0, pi / 2)
    // Tow loop and shackle, armored driver hoods, guarded headlights.
    pipe(
      g,
      trim,
      [
        [s * 0.697, 0.876, bow + 0.02],
        [s * 0.697, 0.789, bow - 0.143],
        [s * 0.697, 0.643, bow + 0.083],
      ],
      0.057,
      7,
    )
    chamfer(g, trim, s * 0.761, 1.846, bow + step + 0.241, 0.531, 0.108, 0.449, 0.13)
    box(g, dark, s * 0.761, 1.916, bow + step + 0.063, 0.357, 0.109, 0.132)
    box(g, trim, s * 0.761, 1.996, bow + step + 0.072, 0.421, 0.063, 0.163)
    if (!panther || s === 1) {
      const light = bow + 0.664
      cyl(g, steel, x, 1.519, light, 0.159, 0.281, pi / 2)
      cyl(g, panther ? trim : 0xfde4af, x, 1.519, light - 0.149, 0.117, 0.027, pi / 2)
      if (panther) box(g, 0x353a39, x, 1.533, light - 0.17, 0.169, 0.046, 0.029)
      pipe(
        g,
        trim,
        [
          [x - 0.194, 1.313, light],
          [x - 0.176, 1.663, light],
          [x, 1.719, light],
          [x + 0.176, 1.663, light],
          [x + 0.208, 1.313, light],
        ],
        0.022,
        10,
      )
    }
    chamfer(g, trim, s * 1.349, 1.421, 0.771, 0.311, 0.364, 1.286, 0.061)
    chamfer(g, c, s * 1.349, 1.621, 0.771, 0.338, 0.069, 1.308, 0.061)
    for (const z of [0.328, 1.214]) box(g, dark, s * 1.512, 1.519, z, 0.047, 0.169, 0.057)
    if (!panther && winter) star(g, s * 1.416, 1.485, -0.731, 0.239, (s * pi) / 2)
    const end = rear - 0.324
    chamfer(g, c, s * 0.94, 1.49, end - 0.047, 0.471, 0.619, 0.457)
    cyl(g, 0x4e4840, s * 0.77, 1.087, end + 0.103, 0.135, 0.812)
    pipe(
      g,
      steel,
      [
        [s * 0.77, 1.29, end + 0.115],
        [s * 0.77, 1.418, end + 0.137],
        [s * 0.77, 1.493, end + 0.355],
      ],
      0.086,
      6,
    )
    cyl(g, dark, s * 0.77, 1.493, end + 0.361, 0.062, 0.018, pi / 2)
    if (winter) {
      oval(g, 0xc2cfd8, s * 1.288, 1.664, 0.789, 0.173, 0.047, 0.606)
      oval(g, 0xc9d7df, s * 0.71, 1.869, rear - 0.83, 0.492, 0.053, 0.306)
    }
  }
  // Spare links are carried on the front plate.
  if (!panther)
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.165
      box(g, steel, x, 1.36, bow + step * 0.45, 0.141, 0.489, 0.094, tilt)
      box(g, 0x77786a, x, 1.37, bow + step * 0.45 - 0.067, 0.046, 0.425, 0.048, tilt)
    }
  if (!panther) box(g, 0x494b3a, 0, 1.34, bow + step * 0.45 - 0.117, 1.198, 0.087, 0.062, tilt)
  for (let j = 0; j < 10; j++) box(g, dark, 0, 1.843, 1.221 + j * 0.108, 1.334, 0.053, 0.056)
  // Tarpaulin roll, tie-downs and a pair of lashed fuel cans.
  cyl(g, 0x807455, 0, 2.011, rear - 0.874, 0.207, 2.165, 0, pi / 2)
  for (const s of [-1, 1]) {
    cyl(g, 0x42432e, s * 0.706, 2.011, rear - 0.874, 0.215, 0.093, 0, pi / 2)
    chamfer(g, 0x51553d, s * 1.079, 1.97, 1.443, 0.293, 0.532, 0.422, 0.064)
    for (const sign of [-1, 1])
      spar(
        g,
        trim,
        [s * 1.237, 1.799, 1.441 + sign * 0.12],
        [s * 1.237, 2.121, 1.441 - sign * 0.12],
        0.018,
      )
    pipe(
      g,
      trim,
      [
        [s * 1.078, 2.196, 1.306],
        [s * 1.078, 2.32, 1.306],
        [s * 1.078, 2.32, 1.531],
        [s * 1.078, 2.194, 1.531],
      ],
      0.025,
      7,
    )
  }
}

function turretDetail(t: T.Group, c: number, trim: number, panther: boolean, winter: boolean) {
  cyl(t, dark, 0, 0.063, 0, 1.091, 0.148)
  cyl(t, trim, 0, 0.116, 0, 1.124, 0.076)
  if (panther) {
    const sections = [
      [0.131, 1.218, 1.351],
      [0.33, 1.194, 1.378],
      [1.04, 0.918, 1.175],
    ]
    loft(
      t,
      c,
      sections.map(([y, x, z]) => [
        [x, y, z],
        [x, y, -0.8 * z],
        [0.668 * x, y, -z],
        [-0.668 * x, y, -z],
        [-x, y, -0.8 * z],
        [-x, y, z],
      ]),
    )
    chamfer(t, trim, 0, 1.056, 0.019, 1.829, 0.068, 2.343)
    cyl(t, trim, 0, 0.559, -1.279, 0.452, 1.585, 0, pi / 2)
    turned(t, c, 0, 0.54, [
      [-1.937, 0.188],
      [-1.904, 0.251],
      [-1.671, 0.314],
      [-1.611, 0.332],
    ])
    for (const side of [-1, 1]) {
      const x = side * 0.634
      cyl(t, steel, x, 0.581, -1.709, 0.08, 0.085, pi / 2)
      cyl(t, 0x202431, x, 0.581, -1.756, 0.053, 0.015, pi / 2)
      box(t, trim, x, 0.708, -1.727, 0.211, 0.046, 0.126, -0.184)
      pipe(
        t,
        trim,
        [
          [side * 0.745, 1.054, 0.448],
          [side * 0.745, 1.165, 0.447],
          [side * 0.745, 1.165, 0.726],
          [side * 0.745, 1.049, 0.728],
        ],
        0.024,
        6,
      )
    }
    for (const s of [-1, 1]) {
      box(t, 0x6c716e, s * 1.081, 0.657, 0.124, 0.065, 0.113, 1.913, 0, 0, s * 0.352)
      for (let j = 0; j < 3; j++)
        box(t, 0x515859, s * 1.079, 0.664, 0.51 + j * 0.174, 0.083, 0.407, 0.136, 0, 0, s * 0.359)
    }
  } else {
    casting(
      t,
      c,
      0,
      -0.066,
      [
        [0.102, 1.064, 1.09],
        [0.194, 1.211, 1.182],
        [0.356, 1.269, 1.26],
        [0.69, 1.25, 1.231],
        [0.918, 1.104, 1.12],
        [1.034, 0.914, 0.928],
        [1.079, 0.681, 0.718],
      ],
      24,
    )
    chamfer(t, c, 0, 0.623, 0.956, 1.739, 0.747, 1.034, 0.26, 0.108)
    chamfer(t, trim, 0, 0.75, 1.427, 1.63, 0.246, 0.227, 0.071, 0.026)
    for (const s of [-1, 1]) {
      pipe(
        t,
        trim,
        [
          [s * 0.893, 0.934, -0.23],
          [s * 1.045, 1.044, -0.26],
          [s * 1.045, 1.044, 0.289],
          [s * 0.893, 0.934, 0.312],
        ],
        0.025,
      )
    }
    // Rounded cast mantlet with a stepped coaxial housing.
    oval(t, trim, 0, 0.553, -1.183, 0.782, 0.462, 0.394)
    plate(
      t,
      c,
      'z',
      -1.39,
      [
        [-0.63, 0.219],
        [0.63, 0.219],
        [0.688, 0.754],
        [0.532, 0.914],
        [-0.532, 0.914],
        [-0.688, 0.754],
      ],
      0.228,
      0.071,
    )
    cyl(t, steel, 0.427, 0.564, -1.581, 0.069, 0.31, pi / 2)
    for (const s of [-1, 1])
      for (const y of [0.34, 0.754]) cyl(t, trim, s * 0.551, y, -1.533, 0.046, 0.109, pi / 2)
  }
  // Split hatch, armored vision blocks, antenna base and pintle mount.
  cyl(t, c, 0.46, 1.121, 0.215, 0.403, 0.206)
  cyl(t, dark, 0.46, 1.248, 0.215, 0.376, 0.106)
  for (let i = 0; i < 8; i++) {
    const a = (pi * i) / 4
    box(t, trim, 0.46 + 0.354 * cos(a), 1.259, 0.215 + 0.354 * sin(a), 0.127, 0.14, 0.167, 0, -a)
  }
  cyl(t, c, 0.46, 1.343, 0.215, 0.422, 0.102)
  cyl(t, trim, -0.419, 1.096, -0.049, 0.315, 0.121)
  pipe(
    t,
    steel,
    [
      [0.412, 1.346, 0.236],
      [0.412, 1.459, 0.241],
      [0.61, 1.459, 0.241],
      [0.61, 1.346, 0.236],
    ],
    0.021,
    6,
  )
  cyl(t, steel, -0.806, 1.097, 0.789, 0.093, 0.32)
  pipe(
    t,
    dark,
    [
      [-0.807, 1.218, 0.789],
      [-0.851, 2.016, 0.916],
      [-0.902, 3.06, 1.02],
    ],
    0.017,
    9,
  )
  const x = -0.508
  cyl(t, steel, x, 1.313, 0.282, 0.084, 0.513)
  box(t, dark, x, 1.587, 0.025, 0.166, 0.162, 0.627)
  box(t, trim, x - 0.138, 1.526, 0.027, 0.167, 0.209, 0.247)
  spar(t, steel, [x, 1.621, -0.234], [x, 1.621, -1.342], 0.034)
  spar(t, dark, [x, 1.621, -0.29], [x, 1.621, -0.674], 0.067)
  // Deck sights, charging handle, spade grips and a cooling jacket.
  for (const side of [-1, 1]) {
    spar(t, steel, [x + side * 0.051, 1.582, 0.298], [x + side * 0.096, 1.537, 0.427], 0.024)
    cyl(t, 0x564532, x + side * 0.096, 1.585, 0.422, 0.028, 0.154)
  }
  for (let i = 0; i < 5; i++) cyl(t, steel, x, 1.621, -0.345 - i * 0.066, 0.069, 0.02, pi / 2)
  box(t, steel, x, 1.702, 0.232, 0.069, 0.093, 0.042)
  box(t, dark, x, 1.664, -0.671, 0.029, 0.099, 0.032)
  cyl(t, dark, x, 1.621, -1.333, 0.042, 0.069, pi / 2)
  cyl(t, trim, x + 0.094, 1.601, 0.103, 0.026, 0.126, 0, pi / 2)
  if (winter) {
    oval(t, 0xd4dce0, 0.44, 1.396, 0.135, 0.343, 0.026, 0.221)
    oval(t, 0xd2d9dd, -0.073, 1.049, 0.929, 0.669, 0.061, 0.267)
  }
}
export function tank(
  w: World,
  parent: T.Object3D,
  panther = false,
  half = false,
  status: 'active' | 'wreck' | 'relief' = 'active',
) {
  const g = group(parent),
    winter = w.index === 1
  const c = status === 'wreck' ? 0x5e5b50 : panther ? 0xd9ddd4 : half ? 0x697356 : 0x70784d
  const trim = panther ? 0x838880 : 0x898a64
  finish(g, panther ? 'winter' : 'tank')
  g.userData.relief = status === 'relief'
  g.userData.wreck = status === 'wreck'
  const order = w.tanks.length
  w.tanks.push(g)
  const exhaust = puff(g, winter ? 0x99aabc : 0xc1b29a)
  w.frames.push((t) => {
    const u = (t * 1.26 + order * 0.38) % 1
    exhaust.scale.setScalar(0.48 + u * 1.94)
    exhaust.position.set(0.76 + u * 0.61, 1.31 + u * 0.72, 2.908 + u * 1.37)
    exhaust.material.opacity = g.userData.wreck ? 0 : 0.34 * (1 - u)
  })
  const length = panther ? 6.6 : 5.85
  runningGear(w, g, c, trim, length, half, panther)
  if (half) {
    halftrack(g, c, trim)
    return g
  }
  armorBody(g, c, trim, length, panther, winter)
  const turret = group(g, 0, 1.821, -0.21)
  finish(turret, 'steel', panther ? undefined : 'turret')
  turretDetail(turret, c, trim, panther, winter)
  // The amphibious Sherman carries the shorter 75 mm gun. Reserve the
  // two-port muzzle brake for the long guns of the winter battle.
  const barrel = group(turret, 0, 0.54, -1.43)
  const l = panther ? 4.5 : winter ? 3.55 : 2.38
  const muzzle = -l - (winter ? 0.236 : 0.025)
  barrel.name = 'Gun tube'
  turned(barrel, c, 0, 0, [
    [-l, 0.092],
    [-l + 0.673, 0.101],
    [-0.716, 0.143],
    [-0.654, 0.176],
    [-0.382, 0.176],
    [-0.287, 0.229],
    [-0.176, 0.23],
    [-0.137, 0.269],
    [0.184, 0.258],
  ])
  if (winter) {
    turned(barrel, trim, 0, 0, [
      [muzzle, 0.081],
      [muzzle, 0.145],
      [-l - 0.172, 0.178],
      [-l + 0.101, 0.178],
      [-l + 0.167, 0.124],
      [-l + 0.222, 0.109],
    ])
    for (const side of [-1, 1])
      for (const offset of [-0.097, 0.021])
        box(barrel, 0x232726, side * 0.166, 0, -l + offset, 0.031, 0.118, 0.069)
  } else {
    turned(barrel, trim, 0, 0, [
      [muzzle, 0.052],
      [muzzle, 0.089],
      [-l + 0.007, 0.097],
      [-l + 0.068, 0.095],
    ])
  }
  const bore = winter ? 0.081 : 0.052
  turned(barrel, dark, 0, 0, [
    [muzzle, bore],
    [muzzle + 0.17, bore],
  ])
  cyl(barrel, 0x0d120f, 0, 0, muzzle + 0.169, bore, 0.021, pi / 2)
  barrel.rotation.x = 0.041
  g.userData.turret = turret
  const flash = halo(barrel, 6.13, 0, 0xffc65d)
  flash.material.map = film('blast')
  flash.position.z = muzzle - 0.13
  g.userData.muzzle = flash
  const smoke = puff(barrel, winter ? 0xc2bead : 0xb8a989)
  const cue =
    status === 'active' ? w.cue('cannon', flash, 6, panther ? 2.7 : 0.3 + order * 1.89) : undefined
  w.frames.push((t) => {
    const a = cue ? age(t, cue) : 0
    flash.visible = !!cue && a < 0.22
    flash.material.opacity = clamp(1 - a * 4) * 2.41
    smoke.visible = !!cue && a < 1.71
    smoke.position.set(0.67 * a, 0.83 * a, muzzle - 0.174 - a * 0.52)
    smoke.material.opacity = 0.56 * clamp(1 - a * 0.57)
    smoke.scale.setScalar(1 + a * 2.97)
    turret.rotation.y = cue ? 0.4 * sin(t * 0.43 + order * 1.91) + (panther ? -0.12 : 0.23) : 0
    barrel.position.z = -1.43 + (cue ? 0.42 * clamp(1 - a * 2.6) : 0)
    if (cue) g.rotation.x = (w.index === 0 ? 0.09 : 0) + 0.041 * sin(a * 17) * Math.exp(-a * 4.7)
  })
  return g
}

function boatBody(w: World, g: T.Group) {
  const skin = 0x778686,
    chine = 0x3f5056,
    rail = 0x9ca79f
  const timbers = group(g)
  finish(timbers, 'wood')
  if (w.repeat(timbers, 'timber hull')) {
    loft(
      timbers,
      0x465751,
      [
        [-5.45, 1.316, 1.512],
        [-4.31, 1.385, 1.641],
        [1.86, 1.393, 1.698],
        [4.41, 1.281, 1.592],
        [5.412, 1.133, 1.467],
      ].map(([z, low, high]) => [
        [low, -0.54, z],
        [high, 0.411, z],
        [-high, 0.411, z],
        [-low, -0.54, z],
      ]),
    )
    chamfer(timbers, 0x8e7957, 0, 0.449, -1.177, 3.058, 0.093, 8.29, 0.12)
    for (let j = -4; j <= 4; j++) {
      box(timbers, 0x503d2d, j * 0.312, 0.498, -1.393, 0.019, 0.005, 7.923)
      for (const z of [-4.886, -0.713, 1.365])
        cyl(timbers, steel, j * 0.312 + 0.13, 0.501, z, 0.021, 0.009)
    }
    for (const s of [-1, 1]) {
      loft(
        timbers,
        0x827f6c,
        [
          [-5.427, 1.48, 1.981],
          [-4.148, 1.575, 1.87],
          [0.86, 1.633, 1.691],
          [4.37, 1.563, 1.794],
          [5.4, 1.456, 1.876],
        ].map(([z, x, y]) => [
          [x * s - 0.071, 0.379, z],
          [x * s + 0.071, 0.379, z],
          [x * s + 0.071, y, z],
          [x * s - 0.071, y, z],
        ]),
      )
    }
  }
  // Keep the rigid shell on the pick target. Sides share the same timber skin
  // but every boat can carry its own hull number.
  chamfer(g, chine, 0, -0.021, 0.021, 3.152, 0.622, 10.787, 0.326, 0.039)
  plate(
    g,
    skin,
    'z',
    5.361,
    [
      [-1.197, -0.33],
      [1.197, -0.33],
      [1.509, 1.833],
      [-1.509, 1.833],
    ],
    0.167,
    0.042,
  )
  chamfer(g, skin, 0, 0.966, 3.675, 2.96, 1.021, 3.254, 0.274, 0.041)
  chamfer(g, chine, 0, 1.509, 3.66, 3.024, 0.1, 3.38, 0.18)
  for (const s of [-1, 1]) {
    const lengthwise: [number, number, number][] = [
      [-5.43, 1.461, 1.982],
      [-4.15, 1.578, 1.873],
      [0.86, 1.638, 1.696],
      [4.37, 1.568, 1.794],
      [5.42, 1.456, 1.876],
    ]
    for (let j = 1; j < lengthwise.length; j++) {
      const [z0, x0, h0] = lengthwise[j - 1],
        [z, x, h] = lengthwise[j]
      spar(g, rail, [s * x0, h0, z0], [s * x, h, z], 0.091)
      spar(g, chine, [s * (x0 + 0.037), 0.481, z0], [s * (x + 0.037), 0.481, z], 0.119)
      for (let row = 0; row < 4; row++) {
        const v = 0.23 + row * 0.182
        spar(
          g,
          0x49534e,
          [s * (x0 + 0.071), h0 * v + 0.49 * (1 - v), z0],
          [s * (x + 0.071), h * v + 0.49 * (1 - v), z],
          0.009,
        )
      }
    }
    for (let k = 0; k <= 12; k++) {
      const z = -5.176 + k * 0.844
      const x = 1.623 - 0.017 * Math.abs(z) - 0.046 * Math.max(Math.abs(z) - 4, 0)
      const h = 1.706 + Math.abs(z) * 0.04
      spar(g, chine, [s * (x + 0.087), 0.501, z], [s * (x + 0.087), h - 0.077, z], 0.042)
      spar(g, chine, [s * (x - 0.103), 0.503, z], [s * (x - 0.103), h - 0.076, z], 0.051)
      for (const y of [0.651, h - 0.16]) cyl(g, rail, s * (x + 0.134), y, z, 0.027, 0.027, 0, pi / 2)
    }
    // Sheaves, short bitts, and the armoured gun troughs aft.
    cyl(g, dark, s * 1.469, 1.824, -5.179, 0.146, 0.182, 0, pi / 2)
    cyl(g, rail, s * 1.565, 1.824, -5.179, 0.086, 0.042, 0, pi / 2)
    for (const z of [-3.49, 2.21, 4.58]) {
      const y = z < 0 ? 1.863 : 1.809
      cyl(g, steel, s * 1.566, y + 0.043, z, 0.064, 0.193)
      box(g, chine, s * 1.566, y + 0.14, z, 0.096, 0.055, 0.291)
    }
    cyl(g, skin, s * 1.008, 1.596, 4.32, 0.527, 0.282)
    cyl(g, dark, s * 1.008, 1.745, 4.32, 0.452, 0.038)
    cyl(g, steel, s * 1.008, 1.905, 4.32, 0.069, 0.598)
    box(g, dark, s * 1.008, 2.197, 4.128, 0.176, 0.164, 0.559)
    spar(g, steel, [s * 1.008, 2.217, 4.114], [s * 1.008, 2.314, 3.155], 0.033)
    spar(g, dark, [s * 1.008, 2.212, 3.971], [s * 1.008, 2.254, 3.608], 0.055)
    box(g, skin, s * 1.16, 2.149, 4.115, 0.167, 0.205, 0.237)
    // Stencil A1 through A5 between the forward ribs. Reverse the layout
    // on the port side so both inscriptions read from left to right.
    const glyphs = ['abcefg', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg']
    for (const [column, glyph] of [glyphs[0], glyphs[w.wakes.length]].entries()) {
      for (const segment of glyph) {
        const code = 'abcdefg'.indexOf(segment)
        const horizontal = code === 0 || code === 3 || code === 6
        const dz = [0, 1, 1, 0, -1, -1, 0][code] * 0.109
        const dy = [2, 1, -1, -2, -1, 1, 0][code] * 0.103
        const z = -3.91 - s * ((column - 0.5) * 0.36 + dz)
        const x = 1.66 + 0.01158 * (z + 4.148)
        box(
          g,
          0xeee8ce,
          s * x,
          1.234 + dy,
          z,
          0.009,
          horizontal ? 0.06 : 0.197,
          horizontal ? 0.267 : 0.059,
          0,
          0.01158 * s,
        )
      }
    }
  }
  // Coxswain behind a raked splinter shield and the slotted engine cover.
  chamfer(g, skin, -0.768, 1.653, 2.359, 1.225, 0.903, 0.691, 0.209)
  box(g, rail, -0.768, 2.154, 2.117, 1.156, 0.297, 0.1, -0.226)
  box(g, 0x243135, -0.768, 2.231, 2.057, 0.684, 0.108, 0.045, -0.226)
  for (const s of [-1, 1]) box(g, skin, -0.768 + s * 0.532, 2.084, 2.447, 0.114, 0.429, 0.747)
  const helm = group(g, -0.768, 1.526, 3.176)
  finish(helm, 'cloth')
  if (w.repeat(helm, 'coxswain')) {
    const jacket = 0x5e6149
    // Line the open well, plant both hands on the wheel and brace his back
    // against the coaming. The throat and crown meet the same scale as the squad.
    chamfer(helm, chine, 0, 0.052, 0.012, 0.863, 0.091, 0.86, 0.144)
    casting(
      helm,
      jacket,
      0,
      0,
      [
        [-0.04, 0.182, 0.13],
        [0.185, 0.214, 0.146],
        [0.411, 0.255, 0.167],
        [0.478, 0.216, 0.141],
        [0.531, 0.131, 0.096],
      ],
      12,
    )
    chamfer(helm, 0x93834e, 0, 0.235, 0.162, 0.395, 0.42, 0.11, 0.038)
    box(helm, 0x514c32, 0, 0.269, 0.219, 0.417, 0.047, 0.022)
    cyl(helm, 0x70523b, 0, 0.557, -0.021, 0.079, 0.127)
    head(helm, 0, false)
    pipe(
      helm,
      0x2c3433,
      Array.from({ length: 17 }, (_, j) => [
        0.202 * cos((j * pi) / 8),
        0.359 + 0.158 * sin((j * pi) / 8),
        -0.426 - 0.122 * sin((j * pi) / 8),
      ]),
      0.021,
      18,
    )
    for (const s of [-1, 1]) {
      const x = s * 0.163
      pipe(
        helm,
        0x86713c,
        [
          [x, 0.124, 0.216],
          [x, 0.462, 0.19],
          [x, 0.513, 0.011],
          [x, 0.377, -0.128],
        ],
        0.041,
        8,
      )
      oval(helm, jacket, s * 0.232, 0.397, -0.003, 0.093, 0.093, 0.088)
      spar(helm, jacket, [s * 0.226, 0.411, 0], [s * 0.288, 0.21, -0.139], 0.082)
      oval(helm, jacket, s * 0.288, 0.21, -0.139, 0.081, 0.086, 0.08)
      spar(helm, jacket, [s * 0.288, 0.21, -0.139], [x, 0.411, -0.452], 0.066)
      oval(helm, 0xb5815e, x, 0.43, -0.468, 0.052, 0.052, 0.059)
      spar(helm, steel, [0, 0.356, -0.427], [s * 0.192, 0.373, -0.439], 0.014)
    }
    spar(helm, steel, [0, 0.356, -0.427], [0, 0.28, -0.581], 0.049)
  }
  chamfer(g, skin, 0.48, 1.663, 2.676, 0.952, 0.215, 0.946)
  for (let j = -3; j <= 3; j++) box(g, dark, 0.48, 1.771, 2.676 + j * 0.109, 0.673, 0.027, 0.053)
  for (let i = 0; i < 4; i++)
    pipe(
      g,
      0x948066,
      Array.from({ length: 13 }, (_, k) => [
        0.251 * cos((k * pi) / 6),
        1.581 + i * 0.04,
        4.74 + 0.318 * sin((k * pi) / 6),
      ]),
      0.021,
      14,
    )
}

export function craft(w: World, x: number, z: number, delay: number) {
  const g = group(w.scene, x, 0, z)
  finish(g, 'wet')
  w.wakes.push({ object: g, length: 11, beam: 1.71 })
  boatBody(w, g)
  const ramp = group(g, 0, 0.5, -5.43)
  finish(ramp, 'steel')
  if (w.repeat(ramp, 'bow gate')) {
    plate(
      ramp,
      0x667578,
      'z',
      0,
      [
        [-1.41, 0],
        [1.41, 0],
        [1.466, 1.948],
        [1.28, 2.16],
        [-1.28, 2.16],
        [-1.466, 1.948],
      ],
      0.114,
      0.022,
    )
    for (const side of [-1, 1]) {
      box(ramp, 0x404d53, side * 1.33, 1.041, 0, 0.106, 2.071, 0.227)
      cyl(ramp, 0x323b3d, side * 1.19, 0.029, 0, 0.104, 0.634, 0, pi / 2)
      for (let k = 0; k < 9; k++)
        cyl(ramp, 0x94a19b, side * 1.331, 0.186 + k * 0.219, -0.123, 0.028, 0.031, pi / 2)
    }
    for (let j = -4; j <= 4; j++) box(ramp, 0x414f51, 0.301 * j, 1.079, -0.076, 0.079, 2.11, 0.09)
    for (let j = 0; j < 9; j++) box(ramp, 0x7f8d8d, 0, 0.141 + j * 0.233, 0.075, 2.524, 0.052, 0.05)
    box(ramp, 0x465259, 0, 2.127, 0, 2.536, 0.077, 0.181)
    star(ramp, 0, 1.134, -0.131, 0.363, pi)
  }
  const cables = [-1, 1].map((side) => {
    const cable = group(g, side * 1.426, 1.824, -5.179)
    if (w.repeat(cable, 'gate cable')) cyl(cable, dark, 0, 0.5, 0, 0.019, 1)
    return cable
  })
  const zEnd = z - 4
  const shore = w.groundHeight ?? ((x: number, z: number) => height(x, z, false))
  const beach = shore(x, zEnd + ramp.position.z - 2.14)
  let lowered = -pi / 2
  // The first rank moves only when the gate is down. Project the tread
  // ribs through its hinge angle, then undo the deck roll at the toe.
  const footing: Footing = (wx, wz) => {
    const d = g.position.z + ramp.position.z - wz
    const land = ease((d - 2.02) / 0.28)
    const sand = land ? shore(wx, wz) - 0.017 : 0
    if (land === 1) return sand
    const rib = ramp.position.y - (0.099 + Math.max(0, d) * cos(lowered)) / sin(lowered)
    const deck = mix(0.496, rib, ease((d + 0.154) / 0.224))
    const support = g.position.y + (deck + (wx - x) * sin(g.rotation.z)) / cos(g.rotation.z)
    return mix(support, sand, land)
  }
  w.frames.push((t) => {
    g.userData.wash = 1 - 0.76 * ease((t - delay) / 3)
    g.position.z = zEnd + 4 * clamp((delay - t) / Math.max(1, delay))
    const open = ease((t - delay) / 2)
    const bob = 1 - open * 0.72
    g.position.y = -0.12 + 0.074 * bob * sin(t * 2 + x)
    g.rotation.z = 0.023 * bob * sin(t * 1.35 + z)
    // Rest the lip on the beach even as the grounded hull settles in the surf.
    const drop = (beach + 0.018 - g.position.y) / cos(g.rotation.z) - ramp.position.y
    lowered = -Math.acos(clamp(drop / 2.16, -1, 1))
    ramp.rotation.x = open * lowered
    // The deployed ramp adds two meters at the near edge of the inspection view.
    g.userData.focusZ = -2.13 * open
    g.userData.radius = 11.34 + 1.18 * open
    const dy = 1.996 * cos(ramp.rotation.x) - 1.324
    const dz = 1.996 * sin(ramp.rotation.x) - 0.251
    for (const cable of cables) {
      cable.rotation.x = Math.atan2(dz, dy)
      cable.scale.y = Math.hypot(dy, dz)
    }
  })

  for (let j = 0; j < 12; j++) {
    const medic = j === 10 && (x === -3 || x === 10)
    const soldier = infantry(w, g, j, false, delay + 2 + Math.floor(j / 3) * 0.72, medic, footing)
    w.tag(soldier, 1, 3.24, 0.95)
    const row = Math.floor(j / 3),
      file = (j % 3) - 1
    const exit = x === -31 ? -12.85 : x === -17 ? -10 : x === -3 ? -7.15 : x === 10 ? 10.45 : 13.55
    const detour = x === -17 ? -3 : x === 10 ? 3.05 : x === 24 ? 2.7 : 0
    const ashore = (wz: number) => clamp((zEnd - wz - 5.4) / 2.1)
    function path(wz: number, t: number) {
      const inland = ease((-wz - 8) / 18)
      const gate = ease((2 - wz) / 6) * (1 - ease((-wz - 9) / 6))
      const spacing = mix(0.87 + ease((zEnd - wz - 7.14) / 2.37) * 0.76, 0.86, Math.max(gate, inland))
      let center = mix(x + gate * detour, exit, inland)
      // Steer the entire file group around a moving hull. Clamping individual
      // soldiers to its edge would put several men at the same point.
      for (const lane of lanes) {
        const side = Math.sign(x - lane)
        const gap = Math.abs(wz - shermanPath(lane, t).z)
        const reserve = x === -31 && lane === -11 ? 2.85 : 0
        center +=
          side *
          Math.max(0, 3.075 + spacing + reserve - side * (center - lane)) *
          ease((10 - gap) / 5.6)
      }
      return center - x + file * spacing + ashore(wz) * (0.085 - 0.065 * inland) * sin(j * 8)
    }
    w.frames.push((t) => {
      // Break ranks slightly on the road inland. Sample the path on either
      // side to turn into the bends, even on a reverse seek or a large jump.
      const dist =
        Math.max(0, t - delay - 2 - row * 0.72) * (0.526 + sin(file + 1) * 0.025) +
        Math.max(0, t - 40) * 0.26
      const laneZ = zEnd - 4.4 + row * 1.61 - dist
      const wz = laneZ + 0.59 * ease((-laneZ - 24) / 9) * sin(1.382 * x + 4.11 * j)
      const u = ashore(wz)
      const dx = path(wz, t)
      const bend = Math.atan(path(wz + 0.5, t - 0.72) - path(wz - 0.5, t + 0.72))
      const heading = 0.08 * sin(j + t) + ease((6 - wz) / 6) * clamp(bend, -0.73, 0.73)
      // Retain pick ownership under the boat. Invert the hull's roll as the
      // men step off, so the waves cannot sway a squad already on the ridge.
      const slope = g.rotation.z,
        c = cos(slope),
        s = sin(slope)
      const deck = 0.511 + 0.081 * ease((zEnd - wz - 5.04) / 0.47)
      const y = Math.max(-0.42, height(x + dx, wz, false)) - g.position.y
      soldier.position.set(mix(dx, dx * c + y * s, u), mix(deck, y * c - dx * s, u), wz - zEnd)
      soldier.rotation.set(0, heading, -slope * u, 'ZYX')
    })
  }
  w.tag(g, 0, 11.34, 1)
  return g
}
export { aircraft } from './aircraft'
