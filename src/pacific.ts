import * as T from 'three'
import { World, group, pi, sin, cos, mesh } from './kit'
import { aircraft, ordnance } from './aircraft'
import { buildCarrier, buildEscort } from './naval'
import { flak, ocean, plume, splash } from './air'
import { ease, mix } from './story'
// Each bomb reaches its carrier-local target at the end of the same dive.
const impacts = [
  [-18, 0, 18],
  [18, 0, -18],
  [-19, 0, 8],
  [14, 0, 10],
  [-18, 0, 18],
  [18, 0, -18],
  [-3, 7, -12],
  [14, 0, 10],
  [-18, 0, -5],
] as const
const arrival = (j: number) => 3.2 + j * 3.8
function carrier(w: World, x: number, z: number, hero: boolean) {
  const g = group(w.scene, x, 0, z)
  g.userData.finish = 'steel'
  g.userData.ignition = hero ? arrival(6) : x < 0 ? 35 : 51
  w.tag(g, 0, 84, 5)
  buildCarrier(w, g, hero)
  if (hero) {
    plume(w, -3, 7, -12, 2.17, true, g, arrival(6))
    plume(w, 0, 7, 13, 1.68, true, g, arrival(1) + 40)
    plume(w, 0, 7, -19, 1.49, true, g, arrival(4) + 40)
    impacts.forEach(([x, y, z], j) => {
      if (!y) splash(w, x, z, 4.6, arrival(j), j === 1 || j === 4 ? 120 : 40, g)
    })
  } else plume(w, 0, 7, -10, 3.68, true, g, g.userData.ignition)
  w.frames.push((t) => {
    g.position.z = z + 9 - Math.min(t, g.userData.ignition + 10) * 0.2
    g.userData.crippled = t >= g.userData.ignition
    g.userData.wash = 1 - 0.68 * ease((t - g.userData.ignition) / 14)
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
  // Two approaches cross the starboard island. Begin their pull-out above
  // the funnel, retaining the original release time and local impact point.
  const clearance =
    j === 0 || j === 6 ? 7.34 * ease((u - 0.528) / 0.153) * (1 - ease((u - 0.777) / 0.123)) : 0
  const altitude = 45 - approach * (16.2 - sin(j * 2) * 1.8 - (j >= 6 ? 6 : j === 5 ? 2.5 : 0))
  p.position.set(
    58 - u * 76 + sin(j * 62) * 9 - approach * spread * 16 + offset * 0.72,
    altitude - (altitude - 12) * dive + clearance + up * (16 + ease((u - 0.9) / 0.075) * 15),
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
function vapor(w: World, j: number, plane: T.Object3D) {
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
  plane.userData.vapor = ribbons.map(({ trail }) => trail)
  return (t: number, u: number) => {
    const strength = 0.36 * ease((u - 0.29) / 0.22) * (1 - ease((u - 0.8) / 0.16))
    for (const { trail } of ribbons) {
      trail.visible = strength > 0.001
      trail.material.uniforms.strength.value = strength
    }
    if (!ribbons[0].trail.visible) return
    for (let k = 0; k <= steps; k++) {
      const age = (k / steps) * 2.8
      flight(past, j, t - age, Math.max(0, u - age / 40))
      for (const { side, pos } of ribbons) {
        for (let edge = 0; edge < 2; edge++) {
          vertex.set(side * 5.41 + (edge - 0.5) * (0.21 - (0.095 * k) / steps), 0.185, -0.07)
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
    [-91, -17],
  ]) {
    const d = group(w.scene, x, 0, z)
    w.tag(d, 2, 35, 2.1)
    buildEscort(w, d)
    w.frames.push((t) => {
      d.position.z = z - t * 0.51
      d.position.x = x + 10 * sin(t * 0.042)
      d.rotation.set(0.04 * sin(t * 0.73), -0.6 * cos(t * 0.042), 0.075 * sin(t * 0.42))
    })
  }
  for (let j = 0; j < 9; j++) {
    const p = aircraft(w, w.scene, 'dive')
    w.tag(p, 1, 12.9, 0)
    const bomb = group(w.scene)
    ordnance(w, bomb)
    w.planes.push(p)
    if (!j) {
      w.seats[0] = {
        name: 'SBD cockpit',
        slug: 'cockpit',
        anchor: p,
        eye: [0, 0.853, -0.997],
        aim: [0, 1.59, -9],
      }
      w.seats[1] = {
        name: 'Bomb camera',
        slug: 'bomb',
        anchor: bomb,
        eye: [0, 0.88, 2.75],
        aim: [0, 0.13, -4],
      }
    }
    p.userData.bomb = bomb
    const stream = vapor(w, j, p)
    const release = new T.Object3D(),
      local = new T.Vector3()
    w.frames.push((t) => {
      const u = ((t + 68 - j * 3.8) % 40) / 40
      flight(p, j, t, u)
      stream(t, u)
      const b = (u - 0.68) * 10
      bomb.visible = b > 0 && b < 1
      const store = p.userData.store as T.Group
      store.visible = b <= 0
      // Start on the rack in the aircraft's frame. A short downward drop
      // clears the dihedral before the path bends toward the moving deck.
      store.getWorldPosition(bomb.position)
      bomb.quaternion.copy(p.quaternion)
      if (bomb.visible) {
        const target = t > 40 && j === 1 ? [0, 7, 13] : t > 40 && j === 4 ? [0, 7, -19] : impacts[j]
        // Reconstruct the rack at release, never the pulling-out plane's
        // current position. This makes repeat seeks follow the same arc.
        flight(release, j, t - 4 * b, 0.68)
        release.localToWorld(bomb.position.copy(store.position))
        // Resolve the cross-deck motion in the hull's axes. Near-misses
        // pass outside the gun tubs before they reach water level.
        g.worldToLocal(bomb.position)
        bomb.position.set(
          mix(bomb.position.x, target[0], b * (2 - b)),
          mix(bomb.position.y, target[1], b * (0.84 + 0.16 * b)),
          mix(bomb.position.z, target[2], b),
        )
        g.localToWorld(bomb.position)
        const free = ease((b - 0.07) / 0.25)
        if (free < 1) {
          const rack = local.copy(store.position)
          rack.y -= 2.91 * ease(b / 0.22)
          bomb.position.lerp(p.localToWorld(rack), 1 - free)
        }
        bomb.rotation.set(
          mix(release.rotation.x, -1.34, b),
          release.rotation.y,
          release.rotation.z * (1 - b),
          'YXZ',
        )
      }
      if (!j) {
        // Begin below the trailing edge, then move behind the fins once
        // clear of the wings. Keep the underslung view between releases.
        const k = bomb.visible ? ease((b - 0.117) / 0.22) : 0
        const chase = w.seats[1]
        chase.eye[0] = 0.79 * (1 - k)
        chase.eye[1] = mix(-0.69, 0.88, k)
        chase.aim[0] = 0.08 * (1 - k)
        chase.aim[1] = mix(-0.08, 0.13, k)
      }
    })
  }
  flak(w)
}
