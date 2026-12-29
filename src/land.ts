import * as T from 'three'
import { random, World, box, group, rock, helmet, cyl, mesh, pi, sin, cos, v } from './kit'
import { aircraft, craft, infantry, tank } from './models'
import { halo, ocean, particles, plume, splash, tracer } from './air'
import { clamp, ease } from './story'
import { height, lanes, shermanPath, drawDistance } from './height'
function ground(w: World, winter = false) {
  const geo = new T.PlaneGeometry(180, 156, 146, 148).rotateX(-pi / 2).translate(0, 0, -28)
  const attr = geo.attributes.position,
    r = w.rand
  const colors = []
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i) + r() * 0.5,
      z = attr.getZ(i) + r() * 0.5
    attr.setXYZ(i, x, height(x, z, winter), z)
    const lane = Math.min(Math.abs(x + sin(z * 0.13)), Math.abs(z + 7 + x * 0.24))
    const tint = winter
      ? lane < 3
        ? Math.abs(lane - 1.5) < 0.48
          ? 0x737f8c
          : 0x9eabb6
        : 0xe2eaf3
      : z > 5
        ? 0x7e7665
        : z > 1
          ? 0x998a72
          : z < -21
            ? 0x788042
            : 0xc6ab83
    colors.push(...new T.Color(tint).multiplyScalar(0.81 + r() * 0.29).toArray())
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const grit = random(120)
  const pixels = new Uint8Array(256 * 256 * 4)
  for (let j = 0; j < pixels.length; j += 4) {
    const a = 222 + Math.floor(grit() * 63 - 31)
    pixels.set([a, a, a, 255], j)
  }
  const tex = new T.DataTexture(pixels, 256, 256)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(22, 19)
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.needsUpdate = true
  mesh(
    w.scene,
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.89, map: tex }),
  ).receiveShadow = true
  for (let i = 0; i < 800; i++) {
    const x = r() * 78 - 39,
      z = r() * 44 - 33,
      y = height(x, z, winter),
      a = 0.04 + r() ** 5 * 0.31
    rock(w.scene, winter ? 0xc7d6e1 : r() < 0.5 ? 0x897b62 : 0x675c4c, x, y, z, a, a * 0.62, a * 0.86)
  }
}
export function omaha(w: World) {
  const r = w.rand,
    s = w.scene
  ground(w)
  ocean(w)
  for (let i = 0; i < 69; i++) {
    const x = r() * 114 - 57,
      z = -21 - r() * 7
    if (drawDistance(x) < 5) continue
    rock(
      s,
      r() < 0.5 ? 0x716452 : 0x574d40,
      x,
      height(x, z, false),
      z,
      0.4 + r() * 1.2,
      0.24 + r() * 0.67,
      0.37 + r(),
      r(),
    )
  }
  for (let i = 0; i < 2200; i++) {
    const x = r() * 96 - 48,
      z = -13 - r() * 20
    if (drawDistance(x) < 3.5) continue
    box(
      s,
      r() < 0.5 ? 0x83763e : 0x565b33,
      x,
      height(x, z, false) + 0.15,
      z,
      0.06,
      0.42 + r() * 0.66,
      0.085,
      0,
      0,
      r() - 0.5,
    )
  }
  for (const x of [0, -21, 24, -44, 48]) {
    const g = group(s, x, height(x, -28, false) - 1.15, -28)
    box(g, 0x76716a, 0, 1, 0, 8, 2.8, 5.4)
    box(g, 0x2d2a27, 0, 2.8, 0, 7, 0.96, 4.9)
    box(g, 0x908878, 0, 3.72, 0, 8.86, 1.22, 6.45)
    for (const side of [-1, 1]) box(g, 0x807b71, 3.66 * side, 2, 0, 1.26, 3.61, 5.8, 0, 0.12 * side)
    cyl(g, 0x282a25, 0, 2.78, 3.5, 0.145, 3.25, pi / 2)
    for (let j = 0; j < 9; j++) box(g, 0x574931, -5 + j * 0.66, 0.84, 3, 0.61, 1.19, 1.21)
    w.tag(g, 3, 13, 2)
    for (let j = 0; j < 5; j++)
      tracer(
        w,
        [x, g.position.y + 2.8, -23],
        [x + r() * 19 - 8, 0.1, r() * 20],
        3.1,
        j * 0.16 + Math.abs(x) * 0.12,
      )
    plume(w, x + 6, g.position.y + 1, -29, 1.22 + r() * 0.55, false)
  }
  for (const [x, z] of [
    [-6.6, 10.5],
    [1.55, 7],
    [8.2, 3],
    [0.1, -3],
    [-6.7, -12],
    [-13.85, 7],
    [-14.5, 1],
    [15, 7],
    [13, -6],
    [-22, 9],
  ]) {
    const h = group(s, x, height(x, z, false) + 0.89, z)
    h.rotation.y = x
    for (const a of [-0.84, 0.84, 0]) {
      box(h, 0x332b24, 0, 0, 0, 0.14, 2.8, 0.17, a ? 0 : pi / 2, 0, a)
      box(h, 0x5f493a, 0, 0.02, 0.09, 0.23, 2.81, 0.052, a ? 0 : pi / 2, 0, a)
    }
    w.tag(h, 4, 4, 0.1)
  }
  for (let i = 0; i < 45; i++) {
    const x = (i % 10) * 6.46 - 29 + r() * 1.5,
      z = 8.4 - Math.floor(i / 10) * 5.4 + r() * 1.3
    if ([5, -11, 19, -3, 10, -17, 24].some((a) => Math.abs(a - x) < 2.15)) continue
    const g = group(s, x, height(x, z, false) + 0.85, z)
    g.rotation.y = r() * pi
    for (let k = 0; k < 3; k++) {
      const rx = k === 2 ? pi / 2 : 0,
        rz = k === 2 ? 0 : k ? 0.81 : -0.81
      box(g, 0x332d28, 0, 0, 0, 0.14, 2.67, 0.14, rx, 0, rz)
      for (const side of [-1, 1])
        box(g, 0x4a4037, 0, -sin(rx) * side * 0.09, cos(rx) * side * 0.09, 0.22, 2.68, 0.05, rx, 0, rz)
    }
    box(g, 0x625449, 0, 0, 0, 0.47, 0.42, 0.39)
    w.tag(g, 4, 4, 0.12)
  }
  for (const x of [-16, 9, 23]) {
    const g = group(s, x, 1.55, -6)
    g.rotation.y = 0.33
    for (let k = -3; k <= 3; k++) box(g, 0x534538, k * 0.54, 1, 0, 0.122, 2.45, 0.11, 0.27)
    for (const y of [0.3, 1.2, 1.9]) box(g, 0x433a2e, 0, y, 0, 3.86, 0.115, 0.15)
    for (const side of [-1, 1]) box(g, 0x493d31, side * 1.5, 0.9, -0.91, 0.14, 2.81, 0.16, 0.85)
  }
  for (const x of [-14, 1, 17, -29]) {
    const z = -10 + sin(x) * 5
    rock(s, 0x604c38, x, height(x, z, false) + 0.08, z, 2.75, 0.19, 2.49)
    for (let i = 0; i < 21; i++)
      rock(
        s,
        0x978065,
        x + cos(i * 0.3) * 2.41,
        height(x, z, false) + 0.14,
        z + sin(i * 0.3) * 2.28,
        0.58,
        0.29,
        0.58,
      )
    plume(w, x, height(x, z, false), z, x === 1 ? 0.61 : x === 17 ? 1.15 : 0.92, x !== 1)
  }
  craft(w, -3, 18, 11)
  craft(w, 10, 19, 6)
  craft(w, -17, 18, 5)
  craft(w, 24, 19.5, 10)
  craft(w, -31, 19, 12)
  w.seats.push({
    name: 'Rifleman',
    slug: 'rifleman',
    anchor: w.soldiers[0],
    eye: [0, 1.6, -0.61],
    aim: [-4.72, 2.44, -9],
  })
  // Soft contact occlusion underneath the boots, including areas shaded by the cliffs.
  const contact = new T.InstancedMesh(
    new T.PlaneGeometry(1.27, 1.42).rotateX(-pi / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      vertexShader: `varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;void main(){gl_FragColor=vec4(.036,.022,.01,.48*(1.-smoothstep(.0,.5,length(p))));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    }),
    w.soldiers.length,
  )
  contact.frustumCulled = false
  s.add(contact)
  const footprint = new T.Object3D()
  w.sync.push(() => {
    w.soldiers.forEach((man, j) => {
      const p = man.getWorldPosition(footprint.position)
      const h = height(p.x, p.z, false)
      footprint.scale.setScalar(p.z < 9 ? 1 : 0)
      p.y = h + 0.038
      footprint.rotation.x = Math.atan((h - height(p.x, p.z + 0.25, false)) * 4)
      footprint.rotation.z = Math.atan((height(p.x + 0.25, p.z, false) - h) * 4)
      footprint.updateMatrix()
      contact.setMatrixAt(j, footprint.matrix)
    })
    contact.instanceMatrix.needsUpdate = true
  })
  for (const x of lanes) {
    const g = tank(w, s)
    w.tag(g, 2, 9, 1.33)
    g.rotation.set(0.09, x === 5 ? 0.17 : -0.27, 0)
    if (x === 5)
      w.seats.push({
        name: 'Tank commander',
        slug: 'commander',
        anchor: g.userData.turret,
        eye: [0.48, 1.78, 0.33],
        aim: [2.4, 1.48, -9],
      })
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        box(
          g,
          k % 2 ? 0x68664c : 0x84805d,
          1.61 * side,
          1.19 + k * 0.086,
          0,
          0.23,
          0.093,
          5.96 - k * 0.055,
        )
        box(g, 0x706f51, 0, 1.2 + k * 0.079, side * 2.93, 3.28, 0.087, 0.12)
      }
      for (let j = -3; j <= 3; j++) box(g, 0x494939, 1.72 * side, 1.32, j * 0.81, 0.052, 0.41, 0.075)
    }
    w.frames.push((t) => {
      const { z, distance } = shermanPath(x, t)
      g.userData.distance = distance
      g.position.set(x, height(x, z, false), z)
    })
  }
  for (let i = 0; i < 8; i++) splash(w, i * 7 - 24, 11 + r() * 9, 1.2 + r(), -i * 1.59)
  for (let j = 0; j < 3; j++) {
    const plane = aircraft(w, s, 'fighter')
    if (j === 0)
      w.seats.push({
        name: 'Fighter',
        slug: 'fighter',
        anchor: plane,
        eye: [0.36, 1.34, -0.72],
        aim: [7.2, -3.3, -9],
      })
    plane.rotation.set(0.18, -pi / 2, 0.29)
    w.frames.push((t) =>
      plane.position.set(((t * 14 + 48) % 212) - 106 - j * 9, 17 + j * 1.6, -10 - j * 11 + sin(t) * 2),
    )
  }
}
function pine(w: World, x: number, z: number, h: number) {
  const g = w.scene,
    y = height(x, z, true)
  cyl(g, 0x3a302e, x, y + 0.3 * h, z, 0.035 * h, h * 0.66)
  for (let k = 0; k < 4; k++) {
    const a = h * (0.24 - k * 0.034),
      b = y + h * (0.32 + 0.17 * k)
    cyl(g, 0x1c3839, x, b, z, a, h * 0.43, 0, 0, true)
    cyl(g, 0xdbe5ef, x, b + 0.055 * h, z, a * 0.93, h * 0.396, 0, 0, true)
    if (Math.abs(x) < 31 && z > -37) {
      for (let j = 0; j < 6; j++) {
        const angle = j * 1.047 + k * 2 + x,
          span = 0.84 + 0.21 * sin(24 * angle + x + z)
        const dx = cos(angle) * span * a * 0.51,
          dz = sin(angle) * span * a * 0.51
        const yb = b - 0.132 * h
        box(g, 0x254443, x + dx, yb, z + dz, a * 0.38, a * 0.21, a * span, 0.45, pi / 2 - angle)
        box(
          g,
          0xddeaf7,
          x + dx,
          yb + 0.027 * h,
          z + dz,
          a * 0.35,
          a * 0.15,
          a * span,
          0.45,
          pi / 2 - angle,
        )
      }
    }
  }
}
export function bastogne(w: World) {
  const r = w.rand,
    s = w.scene
  ground(w, true)
  for (let i = 0; i < 270; i++) {
    const x = (r() < 0.5 ? -1 : 1) * (14 + r() * 48),
      z = r() * 76 - 55
    if (Math.abs(z + 7 + x * 0.24) > 4 && !(x < 0 && z > 5 && x > -23)) pine(w, x, z, 4 + r() * 8)
  }
  for (let i = 0; i < 48; i++) pine(w, r() * 46 - 23, -30 - r() * 23, 5 + r() * 7)
  for (const x of [-9, 14]) {
    const g = group(s, x, 0.1, -14)
    for (let j = 0; j < 9; j++) {
      for (let i = -4; i < 5; i++) {
        if (j + Math.abs(i) > 8 || (i === 0 && j < 4) || (j >= 2 && j < 5 && Math.abs(i) === 2)) continue
        box(g, r() < 0.48 ? 0x716965 : 0x877c6e, i + (j % 2) * 0.12, j * 0.68, 0, 0.98, 0.66, 0.67)
      }
      if (j < 6) box(g, 0x6a625b, -4, j * 0.68, -2, 0.62, 0.67, 4.36)
    }
    box(g, 0x463f38, 2.34, 3.28, -3, 1.2, 7.5, 1.2)
    box(g, 0xf3efe8, 2.34, 7.1, -3, 1.36, 0.23, 1.36)
    plume(w, x + 1, 0, -12, 1.14)
  }
  for (const x of [-6, 7]) {
    const g = group(s, x, 0, x < 0 ? -3 : 5)
    for (let k = 0; k < 20; k++) {
      const a = k * 0.312
      rock(g, 0x837d5b, 2 * cos(a), 0.28, 2 * sin(a), 0.56, 0.28, 0.42, a)
      rock(g, 0xa29a7a, 1.95 * cos(a + 0.17), 0.58, 1.95 * sin(a + 0.17), 0.51, 0.22, 0.45, a)
    }
    for (let k = -1; k <= 1; k++) {
      const man = infantry(w, g, k, true)
      man.position.x = k * 0.85
      if (x < 0 && k === 0)
        w.seats.push({
          name: 'Foxhole',
          slug: 'foxhole',
          anchor: man,
          eye: [0, 1.39, -0.63],
          aim: [6, 1.66, -10],
        })
      w.tag(man, 3, 3, 0.88)
    }
  }
  const hero = tank(w, s)
  hero.rotation.y = 0.52
  w.tag(hero, 0, 9, 1.33)
  w.seats.push({
    name: 'Sherman turret',
    slug: 'turret',
    anchor: hero.userData.turret,
    eye: [0.48, 1.78, 0.33],
    aim: [0.15, 0.52, -9],
  })
  w.frames.push((t) => {
    hero.userData.distance = 6 * ease(t / 62)
    hero.position.set(-1, -0.09, 3 - hero.userData.distance)
  })
  const enemy = tank(w, s, true)
  enemy.rotation.y = pi + 0.33
  w.tag(enemy, 1, 10, 1.5)
  w.frames.push((t) => {
    enemy.userData.distance = 5 * ease(t / 44)
    enemy.position.set(3, -0.09, -19 + enemy.userData.distance)
  })
  const carrier = tank(w, s, false, true)
  w.frames.push((t) => {
    carrier.userData.distance = 3 * ease(t / 40)
    carrier.position.set(6, 0, -carrier.userData.distance)
  })
  carrier.rotation.y = 0.27
  w.tag(carrier, 2, 8, 1.4)
  const wreck = tank(w, s, true, false, 'wreck')
  wreck.position.set(-8, 0, -8)
  wreck.rotation.set(0.24, 1, -0.13)
  plume(w, -7, 1.7, -8, 1.14)
  for (let i = 0; i < 3; i++) {
    const relief = tank(w, s, false, false, 'relief')
    w.tag(relief, 0, 9, 1.33)
    for (const side of [-1, 1]) {
      const lamp = halo(relief, 1.55, 1.59, 0xffda8d)
      lamp.position.set(0.96 * side, 1.56, -2.83)
    }
    w.frames.push((t) => {
      relief.visible = t >= 67
      const travel = 1.28 * Math.max(0, t - 67)
      const z = 32 + i * 8.65 - travel,
        x = -sin(z * 0.13)
      relief.userData.distance = travel
      relief.position.set(x, height(x, z, true), z)
      relief.rotation.y = -0.13 * cos(z * 0.13)
    })
  }
  for (let i = 0; i < 7; i++) tracer(w, [3 + i * 0.37, 2, -12], [-4 + i * 0.82, 1, 5], 5, 2 + i * 0.32)
  for (const x of [-19, 19]) {
    const beam = mesh(
      s,
      new T.CylinderGeometry(4, 0.13, 65, 24, 1, true),
      new T.MeshBasicMaterial({
        color: 0xadceff,
        transparent: true,
        opacity: 0.102,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    beam.geometry.translate(0, 32.5, 0)
    beam.position.set(x, 1, -21)
    w.frames.push((t) => (beam.rotation.z = Math.sign(x) * 0.61 + sin(t * 0.27) * 0.24))
  }
  particles(
    w,
    3500,
    0xe5f5ff,
    (i, t, o) => {
      o.position.set(
        ((i * 34.718 + t * 0.85) % 64) - 32 + sin(i + t),
        27 - ((i * 0.297 + t * 1.7) % 28),
        ((i * 26.353) % 61) - 36 + sin(i * 4 + t),
      )
      o.scale.setScalar(0.012 + 0.029 * (sin(i * 56) * 0.5 + 0.5))
    },
    s,
    true,
  )
  const plane = aircraft(w, s, 'cargo')
  plane.scale.setScalar(1.84)
  plane.rotation.y = -pi / 2
  w.frames.push((t) => plane.position.set((t - 46) * 9, 23, -16))
  for (let i = 0; i < 7; i++) {
    const g = group(s)
    g.userData.finish = 'cloth'
    const silk = group(g)
    helmet(silk, 0xf0e1ad, 0, 0, 0, 1.9, 1.07)
    if (!i)
      w.seats.push({
        name: 'Supply canopy',
        slug: 'canopy',
        anchor: g,
        eye: [0.1, -0.6, 0.2],
        aim: [5, -8, 2],
      })
    for (let k = 0; k < 8; k++) {
      const line = group(silk)
      line.rotation.y = (k * pi) / 4
      box(line, 0xdbd6ba, 0, -1.86, 0.75, 0.026, 3.61, 0.026, 0.41)
    }
    box(g, 0xbc7644, 0, -3.82, 0, 1, 0.87, 0.84)
    box(g, 0xf4c470, 0, -3.81, 0, 0.22, 0.89, 0.87)
    const bulb = new T.PointLight(0xffbd61, 4, 4)
    bulb.position.y = -1.44
    g.add(bulb)
    w.tag(g, 4, 8, -1)
    w.frames.push((t) => {
      const u = clamp((t - 44 - i * 0.52) / 22)
      g.visible = u > 0
      const drift = Math.min(t, 66 + i * 0.52)
      const x = -13 + 4 * i + sin(drift * 0.65 + i) * 1.45
      const z = -17 + 10 * u + 2 * sin(i)
      g.position.set(x, 23 - u * (18.7 - height(x, z, true)), z)
      const collapse = ease((t - 66 - i * 0.52) / 1.6)
      g.rotation.z = 0.15 * sin(drift + i) * (1 - collapse)
      silk.position.set(1.36 * collapse, -4.06 * collapse, 0)
      silk.scale.set(1 - 0.31 * collapse, 1 - 0.963 * collapse, 1 - 0.47 * collapse)
      bulb.intensity = 4 * (1 - collapse)
      g.userData.height = -1 - 2.8 * collapse
      g.userData.radius = 8 - 3 * collapse
    })
  }
}
