import * as T from 'three'
import { World, type Seat, box, group, rock, mesh, pi, sin, cos } from './kit'
import { aircraft, craft, infantry, tank } from './models'
import { halo, ocean, particles, plume, splash, tracer } from './air'
import { clamp, ease, mix } from './story'
import { height, lanes, shermanPath, shellHoles } from './height'
import { ground, pine, bluffs } from './terrain'
import { casemate, foxhole, gate, hedgehog, landmarks, parachute } from './landmarks'
export function omaha(w: World) {
  const r = w.rand,
    s = w.scene
  const floor = ground(w)
  ocean(w)
  bluffs(w)
  landmarks(w, false)
  for (const x of [0, -21, 24, -44, 48]) {
    const g = group(s, x, height(x, -28, false) - 1.15, -28)
    casemate(w, g)
    w.tag(g, 3, 13, 2)
    for (let j = 0; j < 5; j++)
      tracer(
        w,
        [x, g.position.y + 2.74, -22.44],
        [x + r() * 19 - 8, 0.1, r() * 20],
        3.1,
        j * 0.16 + Math.abs(x) * 0.12,
      )
    const vent = x + (x === -21 ? 1.64 : 4.91)
    plume(w, vent, floor(vent, -29) - 0.46, -29, 1.22 + r() * 0.55, false)
  }
  // Leave continuous corridors through the beach for the three moving
  // Shermans and for each file of the five landing parties.
  for (const [x, z] of [
    [-6.6, 10.5],
    [1.55, 7],
    [14.31, 3],
    [0.38, -16.4],
    [-6.7, -12],
    [-13.85, 7],
    [-24.8, 1],
    [15, 7],
    [15.26, -6],
    [-22, 9],
    [-27.1, 6.1],
    [-24.8, -4.47],
    [-23.3, -10.5],
    [-6.86, 3.13],
    [-6.92, -4.27],
    [14.83, -1.52],
    [-26.9, -8.4],
    [-34.74, 1.36],
    [-35.6, -7.24],
    [29.55, 6.21],
    [29.09, -1.11],
    [30.07, -10.45],
    [35.84, 3.88],
    [37.35, -6.81],
    [-40.82, 5.7],
    [-40.33, -5.61],
  ]) {
    const h = group(s, x, height(x, z, false) + 0.89, z)
    h.rotation.y = x
    if (z === -6) {
      h.scale.setScalar(0.84)
      h.position.y -= 0.16
    }
    hedgehog(w, h)
    w.tag(h, 4, 4, 0.1)
  }
  for (const x of [-16.06, 9.6, 23.49]) {
    const g = group(s, x, 1.55, -6)
    g.rotation.y = 0.048
    g.scale.x = x > 20 ? 0.855 : 0.948
    gate(w, g)
  }
  for (const { x, z, radius, fire } of shellHoles) {
    for (let i = 0; i < 28; i++) {
      const a = i * 2.4 + x
      const d = radius * (1.025 + 0.225 * sin(i * 17.7 + z))
      const dx = x + cos(a) * d,
        dz = z + sin(a) * d
      const r = 0.17 + 0.101 * sin(i * 7.51 + x)
      rock(
        s,
        i % 3 ? 0x876950 : 0x654839,
        dx,
        height(dx, dz, false) - 0.052,
        dz,
        r * 1.16,
        r * 0.625,
        r * 0.977,
        a,
      )
    }
    plume(w, x, height(x, z, false), z, fire || 0.42, !!fire)
  }
  const landfall = 11
  craft(w, -3, 18, landfall)
  craft(w, 10, 19, 6)
  craft(w, -17, 18, 5)
  craft(w, 24, 19.5, 10)
  craft(w, -31, 19, 12)
  const rifleman: Seat = {
    name: 'Rifleman',
    slug: 'rifleman',
    anchor: w.soldiers[0],
    eye: [0, 1.6, -0.61],
    aim: [-4.72, 2.44, -9],
  }
  w.seats.push(rifleman)
  // The first rank is just a step from the raised bow gate. Look over the
  // port gunwale and turn to the beach as the ramp swings clear.
  w.frames.push((t) => {
    const turn = ease((t - landfall - 0.56) / 1.84)
    rifleman.eye[1] = mix(1.724, 1.6, turn)
    rifleman.eye[2] = mix(-0.254, -0.61, turn)
    rifleman.aim[0] = mix(-8.47, -4.72, turn)
    rifleman.aim[2] = mix(-3.76, -9, turn)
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
      fragmentShader: `varying vec2 p;void main(){gl_FragColor=vec4(.016,.012,.008,.72*(1.-smoothstep(.0,.5,length(p))));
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
      const h = floor(p.x, p.z)
      footprint.scale.setScalar(p.z < 9 ? 1.17 : 0)
      p.y = h + 0.038
      footprint.rotation.x = Math.atan((h - floor(p.x, p.z + 0.25)) * 4)
      footprint.rotation.z = Math.atan((floor(p.x + 0.25, p.z) - h) * 4)
      footprint.updateMatrix()
      contact.setMatrixAt(j, footprint.matrix)
    })
    contact.instanceMatrix.needsUpdate = true
  })
  for (const x of lanes) {
    const g = tank(w, s)
    w.tag(g, 2, 10.4, 1.51)
    g.rotation.set(0.094, x === 5 ? 0.17 : -0.27, 0)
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
  for (let i = 0; i < 8; i++) {
    // Set the closest impact outside the opening view of the Sherman.
    const x = i === 4 ? 7.4 : i * 7 - 24
    splash(w, x, 11 + r() * 9, (1.2 + r()) * (i === 4 ? 0.76 : 1), -i * 1.59)
  }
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
  // A distant wood frames the southern road in the reverse shots.
  for (let i = 0; i < 68; i++) {
    const x = (i % 2 ? 1 : -1) * (14 + 23 * r()),
      z = 17 + r() * 26
    if (Math.abs(x - 10.55) > 7) pine(w, x, z, 5 + 7 * r())
  }
  // The relief road curves behind this wooded ridge in the reverse shot.
  for (let i = 0; i < 42; i++) {
    const x = i % 2 ? 6 + 21 * r() : -6 - 21 * r()
    pine(w, x, 43 + 24 * r(), 6 + 6 * r())
  }
  for (let j = 0; j < 19; j++) pine(w, j * 1.8 - 16, 70 + 8 * r(), 6 + 8 * r())
  landmarks(w, true)
  for (const x of [-6, 7]) {
    const g = group(s, x, 0, x < 0 ? -3 : 5)
    foxhole(w, g)
    for (const k of [0, -1, 1]) {
      const man = infantry(w, g, k, true)
      // Fan the section across the rim with staggered shooting stances.
      man.position.set(k * 0.85, 0, k === 1 ? 0.201 : k * 0.172)
      man.rotation.y = -k * 0.39
      if (x < 0 && k === 0)
        w.seats.push({
          name: 'Foxhole',
          slug: 'foxhole',
          anchor: man,
          eye: [0, 1.39, -0.63],
          aim: [6, 1.66, -10],
        })
      w.tag(man, 3, 3.64, 0.849)
    }
  }
  const hero = tank(w, s)
  hero.rotation.y = 0.52
  w.tag(hero, 0, 10.46, 1.51)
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
  w.tag(enemy, 1, 11.5, 1.5)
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
    w.tag(relief, 0, 10.46, 1.51)
    for (const side of [-1, 1]) {
      const lamp = halo(relief, 1.224, 1.519, 0xffdf9c)
      lamp.position.set(1.1 * side, 1.519, -2.477)
      // The luminous reflector stays attached to the glacis at raking angles.
      const lens = mesh(
        relief,
        new T.SphereGeometry(0.111, 12, 7),
        new T.MeshBasicMaterial({ color: new T.Color(5.1, 3.48, 1.81) }),
        1.1 * side,
        1.519,
        -2.422,
      )
      lens.scale.z = 0.34
    }
    w.frames.push((t) => {
      relief.visible = t >= 67
      // Ease all three vehicles to a stop together. The lead gun traverses
      // right before reaching the back of the stationary tank.
      const brake = clamp((t - 88.125) / 1.875)
      const travel = 1.28 * Math.max(0, t - 67) - 1.2 * brake * brake
      if (i === 0) relief.userData.turret.rotation.y = -0.58 * ease((t - 83) / 5)
      const z = 32 + i * 8.65 - travel,
        x = -sin(z * 0.13)
      relief.userData.distance = travel
      relief.position.set(x, height(x, z, true), z)
      relief.rotation.y = -0.13 * cos(z * 0.13)
    })
  }
  for (let i = 0; i < 7; i++) tracer(w, enemy.userData.muzzle, [-4 + i * 0.82, 1, 5], 5, 2 + i * 0.32)
  for (const x of [-19, 19]) {
    const beam = mesh(
      s,
      new T.CylinderGeometry(4, 0.13, 65, 24, 12, true),
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        vertexShader: `varying float shaft;
          void main(){
            vec4 eye=modelViewMatrix*vec4(position,1.);
            float edge=max(0.,dot(normalMatrix*normal,normalize(-eye.xyz)));
            shaft=pow(edge,2.65)*pow(1.-uv.y,1.23)*smoothstep(.0,.12,uv.y);
            gl_Position=projectionMatrix*eye;
          }`,
        fragmentShader: `varying float shaft;
          void main(){
            gl_FragColor=vec4(.46,.68,1.,.149*shaft);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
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
  // The loads open in the slipstream, clear of the enlarged wing and tail.
  // Keep the touchdown strip off the wreck and both swept gun barrels.
  const landingZ = [-7, -3.37, -9.57, -9.43, -7.25, -9.35, -7.56]
  w.frames.push((t) => plane.position.set((t - 45.15) * 8.81, 27.23, -16))
  for (let i = 0; i < 7; i++) {
    const g = group(s)
    g.userData.finish = 'cloth'
    const silk = group(g)
    parachute(w, g, silk)
    if (i === 3)
      w.seats.push({
        name: 'Supply canopy',
        slug: 'canopy',
        anchor: g,
        eye: [0.1, -0.6, 0.2],
        aim: [-3.5, -8, 4.2],
      })
    const bulb = new T.PointLight(0xffbd61, 4, 4)
    bulb.position.y = -1.44
    g.add(bulb)
    w.tag(g, 4, 8, -1)
    w.frames.push((t) => {
      const u = clamp((t - 44 - i * 0.52) / 22)
      g.visible = u > 0
      const drift = Math.min(t, 66 + i * 0.52)
      // A shared crosswind keeps adjacent canopies apart through the drop.
      const x = -1 + 4.58 * (i - 3) + sin(drift * 0.65 + 3) * 1.1 + sin(drift * 0.65 + i) * 0.31
      const z = mix(-17 + 2 * sin(i), landingZ[i], u)
      g.position.set(x, 23 - u * (18.7 - height(x, z, true)), z)
      const collapse = ease((t - 66 - i * 0.52) / 1.6)
      g.rotation.z = 0.15 * sin(drift + i) * (1 - collapse)
      silk.position.set(1.36 * collapse, -4.06 * collapse, 0)
      const fill = 0.23 + 0.77 * ease(u * 29)
      silk.scale.set(fill * (1 - 0.31 * collapse), 1 - 0.963 * collapse, fill * (1 - 0.47 * collapse))
      bulb.intensity = 4 * (1 - collapse)
      g.userData.height = -1 - 2.8 * collapse
      g.userData.radius = 8 - 3 * collapse
    })
  }
}
