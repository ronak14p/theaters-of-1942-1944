import * as T from 'three'
import { box, cyl, rock, group, pi, sin, cos, World, star, glow } from './kit'
import { height } from './height'
import { clamp } from './story'
const dark = 0x242627,
  olive = 0x555b3b,
  edge = 0x81805c,
  steel = 0x434546
export function infantry(w: World, parent: T.Object3D, seed: number, winter = false, start = 0) {
  const g = group(parent),
    body = group(g, 0, 0.86, 0)
  const cloth = winter ? 0x757665 : seed % 3 === 0 ? 0x8d835e : 0x817656
  box(body, cloth, 0, 0.26, 0, 0.45, 0.59, 0.29)
  box(body, olive, 0, 0.08, 0, 0.47, 0.1, 0.32)
  box(body, 0xbd8a66, 0, 0.68, -0.04, 0.255, 0.29, 0.246)
  for (const side of [-1, 1]) {
    box(body, 0x423931, side * 0.072, 0.69, -0.166, 0.04, 0.025, 0.021)
    box(body, 0x433d2e, side * 0.127, 0.67, -0.088, 0.033, 0.175, 0.041, -0.31)
    box(body, 0x746943, side * 0.106, 0.18, 0.312, 0.035, 0.29, 0.04)
  }
  box(body, 0xd5a07b, 0, 0.65, -0.17, 0.09, 0.08, 0.054)
  cyl(body, 0x383b2a, 0, 0.77, -0.048, 0.224, 0.037)
  rock(body, olive, 0, 0.8, -0.03, 0.225, 0.17, 0.226)
  box(body, 0x645b41, 0, 0.33, 0.21, 0.38, 0.44, 0.2)
  box(body, 0xada079, 0, 0.42, 0.32, 0.34, 0.15, 0.04)
  cyl(body, 0x94865f, 0, 0.56, 0.23, 0.087, 0.45, 0, pi / 2)
  if (winter) box(body, cloth, 0, -0.08, 0, 0.49, 0.23, 0.36)
  const arms = group(body, 0, 0.42, 0)
  const legs: { thigh: T.Group; shin: T.Group; side: number }[] = []
  for (const side of [-1, 1]) {
    box(body, edge, side * 0.147, 0.32, 0, 0.048, 0.5, 0.34)
    box(body, 0x60583c, side * 0.18, 0.09, -0.18, 0.12, 0.15, 0.085)
    const thigh = group(g, 0.116 * side, 0.86, 0),
      shin = group(thigh, 0, -0.39, 0)
    box(thigh, 0x585637, 0, -0.2, 0, 0.19, 0.41, 0.2)
    box(shin, cloth, 0, -0.17, 0, 0.165, 0.36, 0.176)
    box(shin, 0x3c3326, 0, -0.38, -0.04, 0.18, 0.15, 0.29)
    legs.push({ thigh, shin, side })
    box(arms, cloth, side * 0.266, -0.07, -0.035, 0.16, 0.35, 0.17, 0.26)
    box(arms, cloth, side * 0.245, -0.19, -0.224, 0.136, 0.155, 0.36, 0.23, side * 0.22)
    rock(arms, 0xbe8967, side * 0.193, -0.16, -0.398, 0.087)
  }
  const rifle = group(arms, 0, -0.11, -0.425)
  rifle.rotation.set(0.14, -0.64, -0.23)
  box(rifle, 0x4d3022, 0, 0, 0, 0.063, 0.1, 0.78)
  box(rifle, dark, 0, 0.052, -0.084, 0.05, 0.05, 1.04)
  cyl(rifle, steel, 0, 0.062, -0.646, 0.017, 0.27, pi / 2)
  w.frames.push((t) => {
    const moving = clamp((t - start) * 3) * clamp((59 + start - t) * 2)
    const a = t * (winter ? 2 : 6) + seed * 3 + sin(t * 0.49) * 2,
      crouch = winter ? 0.3 : 0.17 * clamp(2 * sin(t * 0.48 + seed) - 0.68) + 0.1 * (1 - moving)
    arms.rotation.x = 0.14 * sin(a) + crouch * 0.81
    body.position.y = 0.86 - crouch + 0.04 * cos(a * 2)
    body.rotation.set(-0.19 - crouch, 0.17 * sin(a), 0.055 * cos(a))
    for (const { thigh, shin, side } of legs) {
      thigh.position.y = 0.86 - crouch
      thigh.rotation.x = crouch * 2.6 + (winter ? 0.12 : 0.64 * moving) * side * sin(a) + 0.17
      shin.rotation.x = -crouch * 3.7 - 0.24 - (winter ? 0 : 0.64 * moving * clamp(side * cos(a)))
    }
  })
  return g
}
export function tank(w: World, parent: T.Object3D, panther = false, half = false) {
  const g = group(parent),
    c = panther ? 0x99917a : olive,
    trim = panther ? 0x726750 : edge
  const length = panther ? 6.6 : 5.85
  for (const s of [-1, 1]) {
    const z = half ? 0.98 : 0
    box(g, dark, 1.17 * s, 0.58, z, 0.61, 1.06, half ? 3.65 : length - 0.26)
    box(g, c, 1.23 * s, 1.18, z, 0.71, 0.125, half ? 3.98 : length)
    for (let j = 0; j < (half ? 5 : 8); j++) {
      const a = half ? -0.4 + j * 0.69 : -length * 0.42 + j * length * 0.12
      const y = j === 0 || j === (half ? 4 : 7) ? 0.71 : 0.49
      cyl(g, 0x171a19, 1.44 * s, y, a, 0.416, 0.16, 0, pi / 2)
      cyl(g, c, 1.51 * s, y, a, 0.337, 0.085, 0, pi / 2)
      cyl(g, trim, 1.57 * s, y, a, 0.134, 0.08, 0, pi / 2)
    }
    for (let j = 0; j < 19; j++) {
      box(g, steel, s * 1.49, 0.157, z + (j - 9) * (half ? 0.19 : length / 20), 0.12, 0.11, 0.09)
    }
    if (half) {
      cyl(g, dark, 1.16 * s, 0.5, -2.1, 0.5, 0.44, 0, pi / 2)
      cyl(g, c, 1.38 * s, 0.5, -2.1, 0.29, 0.055, 0, pi / 2)
      box(g, c, 1.08 * s, 1.65, 1, 0.145, 1, 3.8)
      star(g, 1.16 * s, 1.72, 0.8, 0.34, (s * pi) / 2)
    }
  }
  box(g, c, 0, 1, 0, 2.38, 0.92, length - 0.52)
  if (half) {
    box(g, c, 0, 1.27, -2.03, 1.88, 0.69, 1.61)
    for (let j = -6; j <= 6; j++) box(g, dark, j * 0.11, 1.25, -2.85, 0.05, 0.58, 0.06)
    box(g, 0x353e3d, 0, 1.99, -1.1, 2.16, 0.74, 0.09, -0.21)
    box(g, c, 0, 2.38, -0.37, 2.26, 0.09, 1.54)
    cyl(g, steel, 0, 2.61, 0, 0.07, 0.76)
    box(g, dark, 0, 2.96, -0.44, 0.14, 0.155, 1.54)
    return g
  }
  box(g, c, 0, 1.45, 0, 2.59, 0.72, length - 0.98)
  box(g, trim, 0, 1.32, -length / 2 + 0.36, 2.55, 1.28, 0.22, 0.64)
  // Tread shoes curve up the idler. Tow eyes and spare links break up the glacis.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      box(g, 0x383938, s * 1.17, 0.15 + j * 0.18, -length / 2 + 0.089, 0.618, 0.093, 0.09)
      box(g, 0x393a37, s * 1.17, 0.15 + j * 0.18, length / 2 - 0.089, 0.618, 0.093, 0.09)
    }
    cyl(g, steel, s * 0.66, 0.78, -length / 2 + 0.11, 0.106, 0.19, pi / 2)
    box(g, 0x3e4136, s * 0.7, 1.79, -length / 2 + 0.56, 0.39, 0.13, 0.19)
    box(g, 0x252723, s * 0.7, 1.79, -length / 2 + 0.45, 0.29, 0.064, 0.05)
    for (let j = 0; j < 5; j++) cyl(g, trim, s * 1.59, 0.5, -1.47 + j * 0.71, 0.056, 0.11, 0, pi / 2)
    for (let j = 0; j < 8; j++)
      cyl(g, 0x5c5948, s * 1.475, 1.52, 0.07 + j * 0.18, 0.032, 0.062, 0, pi / 2)
  }
  for (let j = 0; j < 6; j++)
    box(g, steel, -0.38 + j * 0.15, 1.32, -length / 2 + 0.18, 0.115, 0.48, 0.075, 0.64)
  box(g, 0x4b4a3d, 0, 1.31, -length / 2 + 0.122, 0.92, 0.065, 0.073, 0.64)
  cyl(g, 0x625d43, 0, 2.01, 2.1, 0.21, 2.19, 0, pi / 2)
  for (const s of [-1, 1]) cyl(g, 0x383d2c, s * 0.72, 2.01, 2.1, 0.224, 0.11, 0, pi / 2)
  for (let i = 0; i < 9; i++) box(g, dark, 0, 1.83, 1.53 + i * 0.11, 1.42, 0.066, 0.05)
  for (const s of [-1, 1]) {
    box(g, trim, s * 1.32, 1.5, 0.7, 0.28, 0.35, 1.56)
    cyl(g, 0xffe7b9, s * 0.96, 1.56, -length / 2 + 0.32, 0.103, 0.19, pi / 2)
    if (!panther) star(g, s * 1.304, 1.55, -1, 0.26, (s * pi) / 2)
  }
  const turret = group(g, 0, 1.83, -0.21)
  cyl(turret, dark, 0, 0, 0, 1.09, 0.15)
  if (panther) {
    box(turret, c, 0, 0.54, 0, 2.28, 1.03, 2.62)
    for (const side of [-1, 1])
      box(turret, trim, side * 0.96, 1, 0, 0.42, 0.15, 2.66, 0, 0, -side * 0.48)
    cyl(turret, trim, 0, 0.54, -1.43, 0.434, 1.36, 0, pi / 2)
    for (const s of [-1, 1]) {
      box(turret, dark, s * 1.15, 0.54, 0, 0.04, 0.58, 0.16)
      box(turret, dark, s * 1.15, 0.54, 0, 0.04, 0.16, 0.58)
    }
  } else {
    cyl(turret, c, 0, 0.48, 0, 1.26, 0.9)
    rock(turret, c, 0, 0.83, 0, 1.32, 0.36, 1.28)
    box(turret, c, 0, 0.55, 0.94, 1.86, 0.76, 1.15)
    for (const s of [-1, 1]) star(turret, 1.272 * s, 0.531, 0, 0.37, (s * pi) / 2)
  }
  box(turret, trim, 0, 0.52, -1.22, 1.25, 0.76, 0.54)
  cyl(turret, c, 0.46, 1.13, 0.25, 0.42, 0.31)
  cyl(turret, trim, 0.46, 1.31, 0.25, 0.47, 0.085)
  cyl(turret, steel, -0.89, 1.77, 0.49, 0.019, 2.38)
  box(turret, dark, -0.35, 1.34, -0.1, 0.13, 0.4, 0.15)
  box(turret, steel, -0.35, 1.56, -0.42, 0.16, 0.14, 1.17)
  const barrel = group(turret, 0, 0.54, -1.43),
    l = panther ? 4.5 : 3.55
  cyl(barrel, c, 0, 0, -l / 2, 0.122, l, pi / 2)
  cyl(barrel, steel, 0, 0, -l, 0.164, 0.41, pi / 2)
  cyl(barrel, 0x131714, 0, 0, -l - 0.21, 0.108, 0.019, pi / 2)
  const flash = glow(barrel, 0xffc055, 0, 0, -l - 0.3, 0)
  w.frames.push((t) => {
    const a = (t + (panther ? 2.7 : 0.3)) % 6
    turret.rotation.y = 0.4 * sin(t * 0.43) + (panther ? -0.12 : 0.23)
    barrel.position.z = -1.43 + 0.42 * clamp(1 - a * 2.6)
    flash.setScalar(0.78 * clamp(1 - a * 5))
  })
  return g
}
export function craft(w: World, x: number, z: number, delay: number) {
  const g = group(w.scene, x, 0, z),
    c = 0x656d69,
    c2 = 0x444e4f
  box(g, c2, 0, 0.05, 0, 3.37, 0.76, 10.95)
  box(g, 0x645d48, 0, 0.46, 0, 3.1, 0.09, 10.74)
  box(g, c, 0, 1, 5.43, 3.42, 1.63, 0.18)
  box(g, c, 0, 0.92, 3.72, 3.12, 1, 3.25)
  for (const s of [-1, 1]) {
    box(g, c, s * 1.62, 1, 0, 0.19, 1.69, 11)
    box(g, c2, s * 1.731, 0.48, 0, 0.09, 0.29, 11)
    box(g, 0x9a9d8c, s * 1.62, 1.89, 0, 0.24, 0.08, 11)
    for (let i = -5; i <= 5; i++) box(g, c2, s * 1.735, 1.26, i, 0.048, 1.2, 0.065)
    for (let i = 0; i < 3; i++) box(g, 0xd8dccc, s * 1.74, 1.2, -4.65 + i * 0.22, 0.06, 0.55, 0.105)
    cyl(g, c2, s * 1.09, 1.52, 4.32, 0.5, 0.37)
    cyl(g, steel, s * 1.09, 1.93, 4.32, 0.07, 0.73)
    box(g, dark, s * 1.09, 2.25, 3.88, 0.12, 0.16, 1.46)
  }
  const zEnd = z - 4
  w.frames.push((t) => {
    g.position.z = zEnd + 4 * clamp((delay - t) / Math.max(1, delay))
    g.position.y = -0.12 + 0.085 * sin(t * 2 + x)
    g.rotation.z = 0.027 * sin(t * 1.35 + z)
  })
  for (const side of [-1, 1]) {
    for (let i = 0; i < 20; i++)
      for (const y of [0.74, 1.71])
        cyl(g, 0x929283, side * 1.733, y, -5 + i * 0.52, 0.036, 0.073, 0, pi / 2)
    for (let j = 0; j < 4; j++) box(g, 0x384347, side * 1.46, 1.18, j * 2.3 - 4.8, 0.19, 1.26, 0.16)
  }
  const ramp = group(g, 0, 0.5, -5.43)
  box(ramp, c, 0, 1.09, 0, 3.21, 2.2, 0.14)
  for (let i = -4; i < 5; i++) box(ramp, c2, 0.34 * i, 1.09, 0.09, 0.07, 2.18, 0.04)
  for (let j = 0; j < 12; j++) {
    const soldier = infantry(w, g, j, false, delay + 2 + Math.floor(j / 3) * 0.72)
    w.tag(soldier, 1, 3, 0.95)
    w.frames.push((t) => {
      const row = Math.floor(j / 3),
        dist = clamp((t - delay - 2 - row * 0.72) / 59) * (31 + sin(j) * 2.1)
      const dz = -4.4 + row * 1.61 - dist
      const u = clamp((-dz - 5.4) / 2.1)
      let dx = ((j % 3) - 1) * (0.87 + u * (0.72 + 0.038 * j)) + sin(j * 8) * u * 0.62
      // Fan out around the braced gates, then regroup beyond them.
      const gate = x === 10 ? 9 : x === -17 ? -16 : x === 24 ? 23 : undefined
      if (gate !== undefined) {
        const side = Math.sign(x + dx - gate) || 1
        const around = clamp((7.5 - Math.abs(zEnd + dz + 7)) / 4)
        dx += side * Math.max(0, 2.65 - Math.abs(x + dx - gate)) * around
      }
      soldier.position.set(
        dx,
        0.5 * (1 - u) +
          u * (Math.max(-0.42, height(x + dx, zEnd + dz, false)) - g.position.y - dx * g.rotation.z),
        dz,
      )
      soldier.rotation.y = 0.08 * sin(j + t)
    })
  }
  w.frames.push((t) => {
    const u = clamp((t - delay) / 2)
    ramp.rotation.x = -u * 1.75
  })
  w.tag(g, 0, 10, 1)
  return g
}
export function aircraft(w: World, parent: T.Object3D, kind: 'fighter' | 'cargo' | 'dive' | 'parked') {
  const g = group(parent),
    cargo = kind === 'cargo',
    parked = kind === 'parked'
  const c = parked ? 0xc1c1ac : kind === 'dive' ? 0x355476 : 0x687263,
    light = parked ? 0xe5dcbc : 0x8f9b9c
  cyl(g, c, 0, 0, -1.38, 0.598, 3.8, pi / 2)
  cyl(g, c, 0, 0, 2.05, 0.61, 4.16, pi / 2, 0, true)
  rock(g, 0x273f4c, 0, 0.45, -0.52, 0.42, 0.57, 1.31)
  for (let j = 0; j < 3; j++) box(g, c, 0, 0.83, -1.07 + j * 0.55, 0.65, 0.067, 0.078)
  box(g, c, 0, 0.66, 3.35, 0.15, 1.54, 1.19, 0.28)
  box(g, c, 0, 0.1, 3.28, 3.87, 0.13, 0.97)
  for (const side of [-1, 1]) {
    box(g, c, side * 2.73, -0.05, -0.52, 5.61, 0.19, 1.96, 0, -side * 0.086, side * 0.054)
    box(g, light, side * 4.73, 0.08, -0.35, 1.53, 0.119, 1.57, 0, -side * 0.086)
    if (parked) cyl(g, 0xa7392c, side * 4.45, 0.19, -0.36, 0.495, 0.049)
    else {
      cyl(g, 0x213554, side * 4.39, 0.19, -0.36, 0.61, 0.064)
      star(g, side * 4.39, 0.23, -0.36, 0.54, 0, -pi / 2)
      star(g, side * 4.39, -0.12, -0.36, 0.54, 0, pi / 2)
    }
    if (cargo || side === 1) {
      const x = cargo ? side * 2 : 0
      cyl(g, dark, x, 0, -2.9, 0.625, 1.12, pi / 2)
      cyl(g, parked ? dark : 0xe8ac3f, x, 0, -3.37, 0.64, 0.22, pi / 2)
      const prop = group(g, x, 0, -3.56)
      for (let i = 0; i < 3; i++)
        box(
          prop,
          steel,
          -0.75 * sin((i * 2 * pi) / 3),
          0.75 * cos((i * 2 * pi) / 3),
          0,
          0.14,
          1.48,
          0.08,
          0,
          0,
          (i * 2 * pi) / 3,
        )
      if (!parked) w.frames.push((t) => (prop.rotation.z = t * 36))
    }
  }
  return g
}
