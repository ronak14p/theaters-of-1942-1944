import * as T from 'three'
import { box, cyl, rock, World, group, pi, sin, cos, mesh } from './kit'
import { aircraft } from './models'
import { halo, ocean, particles, plume, puff, splash, tracer } from './air'
import { age } from './events'
import { clamp, ease, mix } from './story'
// Each bomb reaches its carrier-local target at the end of the same dive.
const impacts = [
  [-12, 0, 18],
  [16, 0, -18],
  [-14, 0, -5],
  [14, 0, 10],
  [-12, 0, 18],
  [16, 0, -18],
  [-3, 7, -12],
  [14, 0, 10],
  [-14, 0, -5],
] as const
const arrival = (j: number) => 3.2 + j * 3.8
const hull = 0x404e58,
  rail = 0x849299,
  deck = 0xbb8c58,
  ink = 0x263440,
  white = 0xf5e9cd
function wake(w: World, g: T.Group, l: number, b: number) {
  for (const s of [-1, 1]) {
    particles(
      w,
      140,
      0xb3e3ea,
      (i, t, o) => {
        const u = (i / 140 + t * 0.056) % 1
        o.position.set(
          s * (b * (0.62 + 0.6 * ease(u * 6)) + sin(i * 543) * b * 0.17 + u ** 2 * b * 2),
          0.075 + 0.16 * cos(i + 0.8 * t),
          l * (u * 1.55 - 0.49),
        )
        o.scale.set(b * (0.085 + 0.08 * sin(i * 34)), 0.22, l * 0.036 * (1 - u))
      },
      g,
    )
  }
}
function battery(w: World, parent: T.Group, x: number, y: number, z: number) {
  const g = group(parent, x, y, z)
  cyl(g, rail, 0, 0, 0, 1.05, 0.54)
  box(g, hull, 0, 0.59, 0, 1.27, 0.81, 1.3)
  for (const side of [-1, 1]) cyl(g, ink, side * 0.29, 1.34, -0.86, 0.092, 2.65, -0.91)
  w.tag(g, 4, 6, 1)
  w.frames.push((t) => (g.rotation.y = -Math.sign(x) * 1.37 + 0.63 * sin(t * 0.85 + x + z)))
}
function carrier(w: World, x: number, z: number, hero: boolean) {
  const g = group(w.scene, x, 0, z)
  g.userData.finish = 'steel'
  g.userData.ignition = hero ? arrival(6) : x < 0 ? 35 : 51
  w.tag(g, 0, 84, 5)
  box(g, 0x753c31, 0, 0.21, 0, 11, 2.8, 81)
  box(g, hull, 0, 2.6, 0, 12.1, 4.33, 83)
  box(g, rail, 0, 4.82, 0, 13.68, 0.4, 82)
  box(g, ink, 0, 5.79, 0, 11.81, 1.67, 83)
  box(g, hull, 0, 6.38, 0, 15.95, 0.69, 89.4)
  box(g, deck, 0, 6.78, 0, 15.67, 0.19, 89)
  for (let i = -25; i < 26; i++)
    box(g, i % 2 ? 0xb88a5c : 0xad8156, i * 0.3, 6.9, 0, 0.075, 0.017, 88.97)
  for (const s of [-1, 1]) {
    box(g, white, s * 6.7, 6.928, 0, 0.195, 0.04, 87)
    for (let j = 0; j < 29; j++) {
      box(g, rail, 6.58 * s, 5.26, -40 + j * 2.85, 0.27, 2.51, 0.26, 0, 0, -s * 0.52)
      box(g, ink, s * 6.066, 3.32, -40 + j * 2.8, 0.06, 0.47, 0.62)
    }
    for (const p of [-30, -19, 9, 22, 33]) {
      box(g, rail, 7.36 * s, 4.51, p, 3.54, 0.47, 4.6)
      battery(w, g, 8.36 * s, 5, p)
    }
    for (let i = 0; i < 12; i++) box(g, white, s * (0.33 + i * 0.54), 6.94, 42, 0.25, 0.043, 4.8)
  }
  for (let j = 0; j < 19; j++) box(g, white, 0, 6.939, -39 + j * 4.3, 0.18, 0.046, 2.76)
  for (const p of [-25, 11, 27]) box(g, 0x957755, 0, 6.928, p, 7.7, 0.04, 6.9)
  for (let j = 0; j < 9; j++) box(g, ink, 0, 6.98, 17 + j * 1.15, 13, 0.033, 0.08)
  cyl(g, 0xffead1, 0, 6.98, -35, 5.09, 0.039)
  cyl(g, 0xac3727, 0, 7.01, -35, 4.58, 0.042)
  const bridge = group(g, 6.85, 6.92, -8)
  w.tag(bridge, 3, 17, 4)
  if (hero)
    w.seats[2] = {
      name: 'Carrier bridge',
      slug: 'bridge',
      anchor: bridge,
      eye: [-2.19, 6.54, -1.24],
      aim: [-6, 4, 12],
    }
  box(bridge, hull, 0, 1.45, 0, 3.27, 3.21, 11)
  for (let j = 0; j < 3; j++) {
    box(bridge, rail, 0, 3 + j * 1.54, -1.67, 3.64, 0.92, 5.17 - j * 0.73)
    box(bridge, ink, 0, 3.61 + j * 1.54, -1.67, 3.55, 0.44, 5 - j * 0.73)
    box(bridge, rail, 0, 3.88 + j * 1.54, -1.67, 4.04, 0.14, 5.56 - j * 0.73)
  }
  cyl(bridge, hull, 0, 5.21, 3.11, 1.21, 5.6)
  cyl(bridge, ink, 0, 7.89, 3.11, 1.23, 0.76)
  cyl(bridge, ink, 0, 9, -1, 0.132, 10.44)
  for (let j = 0; j < 3; j++) box(bridge, ink, 0, 9 + j * 1.75, -1, 6 - j, 0.15, 0.12)
  box(bridge, white, 1, 13.21, -1, 2, 0.98, 0.08)
  cyl(bridge, 0xc32920, 1, 13.21, -1, 0.35, 0.13, pi / 2)
  for (let j = 0; j < 11; j++) {
    const p = aircraft(w, g, 'parked')
    p.position.set(j % 2 ? 3.81 : -3.81, 7.58, 35 - Math.floor(j / 2) * 5.61)
    p.scale.setScalar(0.556)
    p.rotation.y = j % 2 ? -0.32 : 0.32
  }
  wake(w, g, 87, 6.35)
  if (hero) {
    plume(w, -3, 7, -12, 2.17, true, g, arrival(6))
    plume(w, 3, 7, 13, 1.68, true, g, arrival(1) + 40)
    plume(w, 0, 7, -19, 1.49, true, g, arrival(4) + 40)
    for (let j = 0; j < 9; j++) tracer(w, [8, 6, 22], [25, 25, -10 + j * 5], 3.7, j * 0.34, g)
    impacts.forEach(([x, y, z], j) => {
      if (!y) splash(w, x, z, 4.6, arrival(j), j === 1 || j === 4 ? 120 : 40, g)
    })
  } else plume(w, 0, 7, -10, 3.68, true, g, g.userData.ignition)
  w.frames.push((t) => {
    g.position.z = z + 9 - Math.min(t, g.userData.ignition + 10) * 0.2
    g.userData.crippled = t >= g.userData.ignition
    g.rotation.set(
      0.009 * sin(t * 0.53),
      hero ? -0.19 + 0.12 * sin(t * 0.054) : 0.72 + 0.32 * sin(t * 0.074),
      0.018 * cos(t * 0.6) + 0.055 * ease((t - g.userData.ignition) / 15),
    )
  })
  return g
}
// Sample the path analytically for both the plane and its wake. This also
// keeps the vapor attached after a backwards seek or a change in play speed.
const echelon = [0, -2, -4, 11, -3, -14, -4, -8, -6]
function flight(p: T.Object3D, j: number, t: number, u: number) {
  const dive = ease((u - 0.39) / 0.42),
    up = ease((u - 0.76) / 0.24)
  const approach = 1 - ease((t - 10) / 9)
  const spread = 1 - ease(u / 0.66)
  const offset = echelon[j] * approach * (1 - ease((u - 0.51) / 0.23))
  const altitude = 45 - approach * (16.2 - sin(j * 2) * 1.8 - (j >= 6 ? 6 : j === 5 ? 2.5 : 0))
  p.position.set(
    58 - u * 76 + sin(j * 62) * 9 - approach * spread * 16 + offset * 0.72,
    altitude - (altitude - 12) * dive + up * (16 + ease((u - 0.9) / 0.075) * 15),
    53 - u * 71 + (j % 3) * 8 - approach * spread * 20 - offset * 0.7,
  )
  p.rotation.set(
    -0.94 * sin(dive * pi) + 0.78 * up,
    0.81,
    0.38 * sin(t * 0.53 + j * 12) + up * 0.88,
    'YXZ',
  )
}
// Paired, narrowing streamers follow the bank angle at each past wingtip.
function vapor(w: World, j: number) {
  const steps = 14
  const past = new T.Object3D(),
    vertex = new T.Vector3()
  const ribbons = [-1, 1].map((side) => {
    const geo = new T.PlaneGeometry(1, 1, 1, steps)
    const mat = new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { strength: { value: 0 } },
      vertexShader: `varying vec2 coords;void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 coords;uniform float strength;
    void main(){
     float fade=coords.y*(1.-smoothstep(.12,.5,abs(coords.x-.5)));
     gl_FragColor=vec4(.86,.94,1.,strength*fade);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`,
    })
    const trail = mesh(w.scene, geo, mat)
    trail.frustumCulled = false
    return { trail, side, pos: geo.attributes.position }
  })
  return (t: number, u: number) => {
    const strength = 0.64 * ease((u - 0.29) / 0.22) * (1 - ease((u - 0.8) / 0.16))
    for (const { trail } of ribbons) trail.material.uniforms.strength.value = strength
    for (let k = 0; k <= steps; k++) {
      const age = (k / steps) * 2.8
      flight(past, j, t - age, Math.max(0, u - age / 40))
      for (const { side, pos } of ribbons) {
        for (let edge = 0; edge < 2; edge++) {
          vertex.set(side * 5.41 + (edge - 0.5) * (0.21 - (0.095 * k) / steps), 0.12, 0.48)
          vertex.applyQuaternion(past.quaternion).add(past.position)
          pos.setXYZ(k * 2 + edge, vertex.x, vertex.y, vertex.z)
        }
      }
    }
    for (const { pos } of ribbons) pos.needsUpdate = true
  }
}
export function midway(w: World) {
  ocean(w)
  const g = carrier(w, 0, -9, true)
  carrier(w, -69, -76, false)
  carrier(w, 43, -105, false)
  for (const [x, z] of [
    [-43, 31],
    [91, -57],
    [51, 9],
    [-56, -29],
  ]) {
    const d = group(w.scene, x, 0, z)
    w.tag(d, 2, 35, 2.1)
    box(d, hull, 0, 0.75, 0, 3.87, 2.61, 35)
    box(d, rail, 0, 2, 0, 4, 0.42, 35)
    box(d, hull, 0, 3.7, -5, 3, 3.21, 7)
    box(d, ink, 0, 4.55, -5, 3.13, 0.52, 7.13)
    for (const a of [1, 6]) {
      cyl(d, hull, 0, 4, a, 1.02, 4.4)
      cyl(d, ink, 0, 6, a, 1.05, 0.89)
    }
    cyl(d, rail, 0, 7, -5, 0.13, 7.34)
    box(d, ink, 0, 9, -5, 4, 0.14, 0.14)
    for (const a of [-13, 13]) battery(w, d, 0, 2.6, a)
    wake(w, d, 35, 2)
    w.frames.push((t) => {
      d.position.z = z - t * 0.51
      d.position.x = x + 10 * sin(t * 0.042)
      d.rotation.set(0.04 * sin(t * 0.73), -0.6 * cos(t * 0.042), 0.075 * sin(t * 0.42))
    })
  }
  for (let j = 0; j < 9; j++) {
    const p = aircraft(w, w.scene, 'dive')
    w.tag(p, 1, 14, 0)
    const bomb = group(w.scene)
    rock(bomb, ink, 0, 0, 0, 0.26, 0.27, 0.61)
    w.planes.push(p)
    if (!j) {
      w.seats[0] = {
        name: 'SBD cockpit',
        slug: 'cockpit',
        anchor: p,
        eye: [0, 1.084, -0.39],
        aim: [0, -1, -9],
      }
      w.seats[1] = {
        name: 'Bomb camera',
        slug: 'bomb',
        anchor: bomb,
        eye: [0, 0.88, 2.75],
        aim: [0, 0.13, -4],
      }
    }
    const stream = vapor(w, j)
    w.frames.push((t) => {
      const u = ((t + 68 - j * 3.8) % 40) / 40
      flight(p, j, t, u)
      stream(t, u)
      const b = (u - 0.68) * 10
      bomb.visible = b > 0 && b < 1
      if (bomb.visible) {
        const target = t > 40 && j === 1 ? [3, 7, 13] : t > 40 && j === 4 ? [0, 7, -19] : impacts[j]
        const end = g.localToWorld(new T.Vector3(target[0], target[1], target[2]))
        bomb.position.set(
          mix(p.position.x, end.x, b),
          mix(p.position.y, end.y, b * b),
          mix(p.position.z, end.z, b),
        )
        bomb.rotation.x = -1.1
      } else {
        bomb.position.copy(p.position)
        bomb.position.y -= 1.9
        bomb.rotation.x = -0.54
      }
    })
  }
  for (let i = 0; i < 24; i++) {
    const x = w.rand() * 116 - 61,
      z = w.rand() * 107 - 79,
      y = w.rand() * 24 + 14
    const cloud = group(w.scene, x, y, z)
    const layers = Array.from({ length: 5 }, (_, k) => {
      const smoke = puff(cloud, k % 2 ? 0x35373b : 0x20232b)
      smoke.position.set(w.rand() * 1.9 - 0.95, w.rand() * 1.7 - 0.83, w.rand() * 1.9 - 0.95)
      smoke.scale.setScalar(2.3 + w.rand() * 1.8)
      return smoke
    })
    const ignition = halo(cloud, 7, 0, 0xff661b)
    const core = halo(cloud, 2.25, 0, 0xffda78)
    const cue = w.cue('flak', cloud, 1 / 0.15, (i * 0.347) / 0.15)
    w.frames.push((t) => {
      const u = age(t, cue) * 0.15
      cloud.scale.setScalar((0.68 + (i % 3) * 0.44) * (0.4 + ease(u * 7) * 0.55 + u * 0.44))
      cloud.position.set(x + u * u * 3, y + u * 4, z)
      for (const [k, layer] of layers.entries()) {
        layer.material.rotation = k * 2.12 + u * 1.6
        layer.material.opacity = 0.86 * clamp(14 * u) * clamp(1.68 - u * 1.68)
      }
      core.visible = u < 0.077
      ignition.material.opacity = clamp(1 - u * 7.5) * 1.6
    })
  }
}
