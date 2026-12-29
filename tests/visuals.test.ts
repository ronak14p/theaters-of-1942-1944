import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import * as T from 'three'
import { bake, group, v, World } from '../src/kit'
import { loft, plate, turned } from '../src/sculpt'
import { cumulus, film, paint, surface, type Finish } from '../src/textures'
import { createWorld } from '../src/world'
import { center, clearView, frameInspection, inspection, mount, owner, solids } from '../src/views'
import { Strikes } from '../src/strike'
import { clearance } from './clearance'
import { shot } from '../src/story'

it('frames both inspector layouts without changing the orbit and restores the exact lens', () => {
  const camera = new T.PerspectiveCamera(46, 1024 / 768, 0.08, 750)
  const original = camera.projectionMatrix.clone()
  frameInspection(camera, 1024, 768, { left: 668, top: 214 })
  const x = (offset: number) => (v(offset, 0, -10).project(camera).x + 1) * 512
  expect(x(-4.7)).toBeGreaterThan(0)
  expect(x(5)).toBeLessThan(668)
  frameInspection(camera, 1024, 768)
  expect(camera.projectionMatrix.equals(original)).toBe(true)
  camera.fov = 57
  frameInspection(camera, 390, 844, { left: 18, top: 453 })
  const y = (1 - v(0, 0, -10).project(camera).y) * 422
  expect(y).toBeGreaterThan(118)
  expect(y).toBeLessThan(453)
  expect(camera.position.lengthSq()).toBe(0)
  expect(camera.quaternion.w).toBe(1)
  frameInspection(camera, 390, 844)
  expect(camera.zoom).toBe(1)
  expect(v(0, 0, -10).project(camera).y).toBe(0)
})

const finishes: Finish[] = [
  'steel',
  'naval',
  'wet',
  'tank',
  'winter',
  'plane',
  'wood',
  'deck',
  'glass',
  'cloth',
  'stone',
  'brick',
  'sand',
  'shale',
  'grass',
  'snow',
  'pine',
  'needles',
  'leaves',
]

function range(map: T.DataTexture, channel: number) {
  const texels = map.image.data as Uint8Array
  let min = 255,
    max = 0
  for (let i = channel; i < texels.length; i += 4) {
    min = Math.min(min, texels[i])
    max = Math.max(max, texels[i])
  }
  return max - min
}

it('caches aligned reflectance, tangent normal and roughness fields for every finish', () => {
  for (const kind of finishes) {
    const maps = surface(kind),
      material = paint(kind)
    expect(surface(kind)).toBe(maps)
    expect(paint(kind)).toBe(material)
    for (const name of ['map', 'normalMap', 'roughnessMap'] as const) {
      const field = maps[name]
      expect(material[name]).toBe(field)
      expect(field.image.width).toBe(maps.map.image.width)
      expect(field.image.height).toBe(maps.map.image.height)
      expect(field.repeat.equals(maps.map.repeat)).toBe(true)
      expect(field.generateMipmaps).toBe(true)
    }
    expect(range(maps.map, 1), kind).toBeGreaterThan(0)
    if (kind !== 'glass') {
      expect(range(maps.roughnessMap, 1), kind).toBeGreaterThan(0)
      expect(range(maps.normalMap, 0), kind).toBeGreaterThan(0)
    }
    const n = maps.normalMap.image.data as Uint8Array
    for (let i = 0; i < n.length; i += 4092) {
      const length = Math.hypot(n[i] - 127.5, n[i + 1] - 127.5, n[i + 2] - 127.5)
      if (n[i + 2] < 127 || Math.abs(length - 127.5) > 2) throw Error(kind + ' invalid normal at ' + i)
    }
  }
}, 15000)

it('injects hull weathering into each physical shader before Three compiles it', () => {
  const variants = new Set<string>()
  for (const kind of ['tank', 'winter', 'wet', 'naval'] as const) {
    const mat = paint(kind)
    const shader = { ...T.ShaderLib.standard } as Parameters<T.Material['onBeforeCompile']>[0]
    mat.onBeforeCompile(shader, {} as T.WebGLRenderer)
    expect(shader.vertexShader).toContain('localHeight=position.y')
    expect(shader.fragmentShader).toContain('sampledDiffuseColor.g')
    expect(shader.fragmentShader).toContain('diffuseColor.rgb=mix')
    expect(shader.fragmentShader).not.toMatch(/NaN|undefined/)
    variants.add(mat.customProgramCacheKey())
  }
  expect(variants.size).toBe(4)
})

it('stencils the curved hull in local space without duplicating its PBR textures', () => {
  const keys = new Set<string>()
  for (const design of ['roundel', 'disc', 'turret'] as const) {
    const kind = design === 'turret' ? 'steel' : 'plane'
    const mat = paint(kind, design)
    expect(mat).toBe(paint(kind, design))
    expect(mat.map).toBe(paint(kind).map)
    expect(mat.normalMap).toBe(paint(kind).normalMap)
    expect(mat.roughnessMap).toBe(paint(kind).roughnessMap)
    const shader = { ...T.ShaderLib.standard } as Parameters<T.Material['onBeforeCompile']>[0]
    mat.onBeforeCompile(shader, {} as T.WebGLRenderer)
    expect(shader.vertexShader).toContain('stampPosition=position')
    expect(shader.fragmentShader).toContain('fwidth(stamp)')
    expect(shader.fragmentShader).not.toMatch(/NaN|undefined/)
    keys.add(mat.customProgramCacheKey())
  }
  expect(keys.size).toBe(3)
})

it('encodes teak, worn white guides, lift seams and a red bow roundel in deck coordinates', () => {
  const deck = surface('deck').map.image
  const sample = (x: number, z: number) => {
    const i =
      Math.floor((x / 16 + 0.5) * deck.width) + Math.floor((z / 89 + 0.5) * deck.height) * deck.width
    return Array.from((deck.data as Uint8Array).subarray(i * 4, i * 4 + 3))
  }
  const marking = sample(0, -35.1),
    guide = sample(0, 0.3),
    wood = sample(2, 0.3),
    seam = sample(3.8, 9.5)
  expect(marking[0]).toBeGreaterThan(marking[1] * 3)
  expect(guide[2]).toBeGreaterThan(wood[2] * 2)
  expect(seam[0]).toBeLessThan(wood[0] * 0.5)
})

it('keeps particle edges transparent and uses multiscale tiles for atmospheric density', () => {
  for (const name of ['smoke', 'spray', 'ember', 'flare', 'blast', 'foam', 'rotor'] as const) {
    const tex = film(name)
    expect(film(name)).toBe(tex)
    const { width, height } = tex.image,
      data = tex.image.data as Uint8Array
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        if (x && y && x !== width - 1 && y !== height - 1) continue
        if (data[4 * (x + y * width) + 3] !== 0) throw Error(name + ' hard edge at ' + x + ',' + y)
      }
    expect(range(tex, 3)).toBeGreaterThan(44)
  }
  for (const tex of [film('wake'), film('cloud'), cumulus()]) {
    expect(tex.wrapS).toBe(T.RepeatWrapping)
    for (let i = 0; i < 4; i++) expect(range(tex, i)).toBeGreaterThan(70)
  }
})

it('bakes beveled plate, smooth loft and turned profiles with consistent physical UVs', () => {
  const w = new World(0)
  const root = group(w.scene)
  plate(
    root,
    0x7799aa,
    'x',
    1,
    [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-0.5, 1],
    ],
    0.5,
    0.04,
  )
  turned(
    root,
    0x886644,
    0,
    0,
    [
      [-2, 0.11],
      [-1, 0.36],
      [2, 0.55],
    ],
    16,
  )
  loft(
    root,
    0xffddbb,
    [
      [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
        [0, 1, 0],
      ],
      [
        [0, 0, 1],
        [0.72, 0, 1],
        [0.72, 0.86, 1],
        [0, 0.86, 1],
      ],
    ],
    true,
  )
  bake(root)
  expect(root.children).toHaveLength(1)
  const geo = (root.children[0] as T.Mesh).geometry
  geo.computeBoundingBox()
  expect(geo.boundingBox!.max.x).toBeCloseTo(1.25)
  expect(geo.boundingBox!.min.z).toBeCloseTo(-2)
  expect(geo.boundingBox!.max.z).toBeCloseTo(2)
  for (const attribute of Object.values(geo.attributes)) {
    expect(attribute.count).toBe(geo.attributes.position.count)
    expect(attribute.array.every(Number.isFinite)).toBe(true)
  }
  w.dispose()
})

function allSubmissions(w: World) {
  // Conservative count. Assume no frustum culling, include shadow casters,
  // back-face draws and the HD bright pass, ten blurs, composite and output.
  let calls = 15
  w.scene.traverseVisible((o) => {
    if (!(o instanceof T.Mesh || o instanceof T.Sprite || o instanceof T.Line)) return
    const m = o.material
    calls +=
      1 + Number(o.castShadow) + Number(m.transparent && m.side === T.DoubleSide && !m.forceSinglePass)
  })
  return calls
}

describe.each([0, 1, 2])('rendering theater %i', (index) => {
  let w: World
  beforeAll(() => {
    w = createWorld(index)
  }, 15000)
  afterAll(() => w.dispose())

  if (index === 0)
    it('rests all five ramp noses on the sand and frames the extended boat', () => {
      const camera = new T.PerspectiveCamera(46, 1.6, 0.08, 750)
      const boats = w.wakes.map(({ object }) => object)
      const point = v(0, 0, 0)
      for (const t of [16, 18.5, 32, 65, 87]) {
        w.tick(t)
        for (const boat of boats) {
          const ramp = boat.children.find((o) => o.userData.instance === 'bow gate')!
          ramp.localToWorld(point.set(0, 2.16, 0))
          const clearance = point.y - w.groundHeight!(point.x, point.z)
          expect(clearance).toBeGreaterThan(0)
          expect(clearance).toBeLessThan(0.04)
        }
        const hero = boats[0],
          aim = center(hero)
        camera.position.copy(aim).add(inspection(w, hero, false))
        camera.lookAt(aim)
        camera.updateMatrixWorld()
        for (const x of [-1.43, 1.43])
          for (const z of [-7.59, 5.41]) {
            hero.localToWorld(point.set(x, z < 0 ? 0.27 : 1.86, z)).project(camera)
            expect(Math.abs(point.x)).toBeLessThan(0.98)
            expect(Math.abs(point.y)).toBeLessThan(0.98)
          }
      }
    })

  if (index === 0)
    it('supports each disembarking rank on the moving deck and the lowered gate ribs', () => {
      const point = v(0, 0, 0)
      const parties = w.soldiers.map((man) => {
        const craft = man.parent!
        const gate = craft.children.find((o) => o.userData.instance === 'bow gate')!
        const feet: T.Object3D[] = []
        man.traverse((o) => {
          if (o.userData.instance === 'boot') feet.push(o)
        })
        return { man, craft, gate, feet }
      })
      const reached = new Set<T.Object3D>()
      let error = 0
      for (let frame = 0; frame <= 128; frame++) {
        w.tick(frame / 4)
        for (const { man, craft, gate, feet } of parties) {
          // Clear of the hinge and the last step, where the feet can straddle surfaces.
          const deck = man.position.z >= -4.92
          if (!deck && (man.position.z > -5.86 || man.position.z < -7.02)) continue
          let gap = Infinity
          for (const boot of feet)
            for (const z of [-0.208, 0.086]) {
              point.set(0, -0.0875, z).applyMatrix4(boot.matrixWorld)
              gap = Math.min(
                gap,
                deck ? craft.worldToLocal(point).y - 0.5 : gate.worldToLocal(point).z - 0.101,
              )
            }
          if (!deck) reached.add(man)
          error = Math.max(error, Math.abs(gap))
        }
      }
      expect(reached.size).toBe(w.soldiers.length)
      expect(error).toBeLessThan(0.009)
    }, 15000)

  if (index < 2) {
    it('plants the heel or toe on the visible triangles and isolates the landing party from hull roll', () => {
      const ground = w.scene.getObjectByName(index ? 'Snowdrifts' : 'Tidal sand') as T.Mesh
      const ray = new T.Raycaster(v(0, 50, 0), v(0, -1, 0))
      for (const [x, z] of [
        [-14.6, -24.8],
        [-10.74, -35.2],
        [13.2, -21.4],
        [-5.2, -2.8],
        [7.85, 5.29],
      ]) {
        ray.ray.origin.set(x, 50, z)
        const y = ray.intersectObject(ground, false)[0].point.y
        expect(w.groundHeight!(x, z)).toBeCloseTo(y, 5)
      }
      const boots = w.soldiers.map((man) => {
        const joints: T.Object3D[] = []
        man.traverse((o) => {
          if (o.userData.instance === 'boot') joints.push(o)
        })
        expect(joints).toHaveLength(2)
        return joints
      })
      const point = v(0, 0, 0)
      let deviation = 0,
        samples = 0
      for (let frame = 0; frame <= 180; frame++) {
        w.tick(frame / 2)
        for (const [i, man] of w.soldiers.entries()) {
          // Past the ramp toe in boat-local space. The five ramps land at different depths.
          if (!index && man.position.z > -8.2) continue
          if (!index && Math.abs(man.matrixWorld.elements[4]) > 1e-6)
            throw Error('The landing craft still moves an actor on land')
          let planted = Infinity
          for (const boot of boots[i])
            for (const z of [-0.208, 0.086]) {
              point.set(0, -0.0875, z).applyMatrix4(boot.matrixWorld)
              planted = Math.min(planted, point.y - w.groundHeight!(point.x, point.z))
            }
          deviation = Math.max(deviation, Math.abs(planted + (index ? 0.036 : 0.017)))
          samples++
        }
      }
      expect(samples).toBeGreaterThan(1000)
      expect(deviation).toBeLessThan(0.006)
    }, 15000)

    it('bends the knees in a nearby blast, keeps a planted boot and restores the gait', () => {
      w.tick(37)
      const man = w.soldiers[0]
      const body = man.children.find((o) => o.userData.instance?.startsWith('uniform-'))!
      const rest = body.position.y
      const root = man.getWorldPosition(v(0, 0, 0))
      const pool = new Strikes(w, () => {})
      pool.launch(root.clone().addScalar(0.4))
      pool.update(1.45)
      expect(body.position.y).toBeLessThan(rest - 0.11)
      expect(Math.abs(man.rotation.x)).toBeLessThan(0.12)
      expect(man.getWorldPosition(v(0, 0, 0))).toEqual(root)
      let planted = Infinity
      man.traverse((boot) => {
        if (boot.userData.instance !== 'boot') return
        for (const z of [-0.208, 0.086]) {
          const p = v(0, -0.0875, z).applyMatrix4(boot.matrixWorld)
          planted = Math.min(planted, p.y - w.groundHeight!(p.x, p.z))
        }
      })
      expect(Math.abs(planted + (index ? 0.036 : 0.017))).toBeLessThan(0.013)
      pool.clear()
      w.tick(37)
      expect(body.position.y).toBe(rest)
    })

    it('keeps each cannon flash and sound just beyond the moving muzzle', () => {
      const guns = w.cues.filter((c) => c.kind === 'cannon')
      expect(guns.length).toBeGreaterThan(0)
      for (const { source } of guns) {
        const tube = source.parent!
        expect(tube.name).toBe('Gun tube')
        const baked = tube.children.find((o) => o.userData.baked) as T.Mesh
        baked.geometry.computeBoundingBox()
        const tip = baked.geometry.boundingBox!.min.z
        expect(tip - source.position.z).toBeCloseTo(0.13)
        if (index) expect(tip).toBeLessThan(-3.55)
        else expect(tip).toBeGreaterThan(-2.5)
      }
    })
  }

  it('builds a matching wake for every hull and reproduces its transform on reverse seek', () => {
    expect(w.wakes).toHaveLength([5, 0, 7][index])
    const ocean = w.scene.getObjectByName('Ocean') as
      | T.Mesh<T.BufferGeometry, T.ShaderMaterial>
      | undefined
    if (!ocean) {
      expect(index).toBe(1)
      return
    }
    const { fleet, dimension } = ocean.material.uniforms
    const at = (t: number) => {
      w.tick(t)
      return (fleet.value as T.Vector4[]).map((p, i) => {
        const { object, length, beam } = w.wakes[i]
        expect(p.x).toBeCloseTo(object.position.x)
        expect(p.y).toBeCloseTo(object.position.z)
        expect(p.z * p.z + p.w * p.w).toBeCloseTo(1)
        expect(dimension.value[i].x).toBe(length)
        expect(dimension.value[i].y).toBe(beam)
        return p.toArray()
      })
    }
    const launch = at(2)
    expect(at(82)).not.toEqual(launch)
    expect(at(2)).toEqual(launch)
  })

  it('resolves picked instances to their own actor and keeps the inspection ray clear', () => {
    const id = [0, 0, 1][index],
      obj = w.units[id].obj
    w.tick([8, 6, 4][index])
    const list = solids(w)
    const eye = center(obj).add(inspection(w, obj, false))
    expect(clearView(list, obj, eye)).toBe(true)
    // The center of a landing craft is occupied by a separately selectable
    // squad, so cast against the outside of its planked starboard wall.
    const aim = index === 0 ? obj.localToWorld(v(1.62, 1.21, -0.982)) : center(obj)
    const hit = new T.Raycaster(eye, aim.sub(eye).normalize()).intersectObjects(list, false)[0]
    expect(owner(hit) === obj).toBe(true)
    const batches = list.filter((o) => o instanceof T.InstancedMesh && o.userData.joints)
    expect(batches.length).toBeGreaterThan(6)
    let actorCount = 0
    for (const batch of batches) {
      const joints = batch.userData.joints as T.Object3D[]
      for (const [instanceId, joint] of joints.entries()) {
        let candidate: T.Object3D | null = joint
        while (candidate && candidate.userData.unit === undefined) candidate = candidate.parent
        if (!candidate) continue
        if (owner({ object: batch, instanceId, distance: 1, point: eye }) !== candidate)
          throw Error('Pick mismatch for ' + joint.userData.instance)
        actorCount++
      }
    }
    expect(actorCount).toBeGreaterThan(10)
  })

  it('keeps the forward ray of each mounted eye out of the host model', () => {
    const camera = new T.PerspectiveCamera()
    // Sample both sides of ramp lowering, canopy inflation and store separation.
    const samples = [
      [0, 6, 11, 11.6, 12.3, 13, 19, 29, 55, 65, 80],
      [6, 29, 45.6, 46, 46.5, 52, 55, 65.5, 80],
      [0, 0.1, 2.15, 6, 29, 35, 39.3, 40.1, 42.35, 55, 79.5, 80, 82.3],
    ][index]
    for (const t of samples) {
      w.tick(t)
      const list = solids(w)
      for (const seat of w.seats) {
        if (seat.slug === 'canopy' && (t < 44 || t > 66)) continue
        mount(camera, seat, 0, 0)
        const ray = new T.Raycaster(camera.position, camera.getWorldDirection(v(0, 0, 0)), 0.08, 1.24)
        expect(ray.intersectObjects(list, false).length, seat.slug + ' at ' + t).toBe(0)
      }
    }
  })

  if (index === 1) {
    it('fires the tracer volley from the moving Panther muzzle', () => {
      const muzzle = w.tanks[1].userData.muzzle as T.Sprite
      w.tick(31.5)
      const gun = w.cues.find((c) => c.kind === 'gun' && c.source.visible)!
      expect(
        gun.source.getWorldPosition(v(0, 0, 0)).distanceTo(muzzle.getWorldPosition(v(0, 0, 0))),
      ).toBeLessThan(0.001)
    })

    it('brakes the relief column before the lead gun reaches the Sherman rear deck', () => {
      const hero = w.tanks[0],
        lead = w.tanks.find((o) => o.userData.relief)!
      for (let i = 0; i <= 120; i++) {
        w.tick(88 + i / 60)
        const muzzle = lead.userData.muzzle as T.Sprite
        const tip = hero.worldToLocal(muzzle.getWorldPosition(v(0, 0, 0)))
        expect(tip.z).toBeGreaterThan(3.5)
        expect(lead.position.z).toBeGreaterThan(3.7)
      }
      expect(lead.position.z).toBeCloseTo(3.76)
    })
  }

  if (index === 1)
    it('separates adjacent supply canopies throughout their descent', () => {
      const chutes = w.scene.children.filter((o) => o.userData.unit === 4)
      const transport = w.scene.getObjectByName('cargo')!
      expect(chutes).toHaveLength(7)
      let spacing = Infinity
      for (let frame = 0; frame <= 220; frame++) {
        w.tick(44 + frame * 0.1)
        for (let i = 0; i < chutes.length; i++) {
          if (!chutes[i].visible) continue
          if (transport.position.y - chutes[i].position.y < 4)
            throw Error('Canopy beside airframe at frame ' + frame)
          if (i === 0) continue
          const left = chutes[i - 1].position,
            right = chutes[i].position
          spacing = Math.min(spacing, Math.hypot(left.x - right.x, left.z - right.z))
        }
      }
      expect(spacing).toBeGreaterThan(2 * 1.96)
      w.tick(80)
      for (const crate of chutes)
        for (const tank of w.tanks) {
          const p = tank.worldToLocal(crate.position.clone())
          expect(
            Math.hypot(Math.max(0, Math.abs(p.x) - 1.75), Math.max(0, Math.abs(p.z) - 3.36)),
          ).toBeGreaterThan(1.25)
        }
    })

  if (index === 2) {
    it('releases the same finned payload in live and scripted dives without allocating another mesh buffer', () => {
      w.tick(6)
      const batch = w.scene.getObjectByName('ordnance') as T.InstancedMesh
      expect(batch).toBeInstanceOf(T.InstancedMesh)
      const pool = new Strikes(w, () => {})
      const p = v(22, 0, 10)
      pool.launch(p)
      pool.update(1.56)
      const slot = pool.pool[0]
      const bomb = slot.bomb as T.Mesh
      expect(bomb.visible).toBe(true)
      expect(bomb.geometry).toBe(batch.geometry)
      expect(bomb.material).toBe(batch.material)
      expect(bomb.material).toBe(paint('steel'))
      const store = slot.plane!.userData.store as T.Group
      expect(store.visible).toBe(false)
      expect(
        bomb.getWorldPosition(v(0, 0, 0)).distanceTo(store.getWorldPosition(v(0, 0, 0))),
      ).toBeLessThan(0.012)
      w.tick(6)
      pool.update(0.83)
      expect(bomb.getWorldPosition(v(0, 0, 0)).distanceTo(p)).toBeLessThan(0.75)
      pool.clear()
      w.tick(6)
    })

    it('keeps falling ordnance clear of other aircraft, deck equipment and gun tubs', () => {
      const carrier = w.units[0].obj,
        q = v(0, 0, 0),
        point = v(0, 0, 0)
      // Conservative boxes in the carrier frame, with the parked rows mirrored across the lane.
      const island = new T.Box3(v(4.3, 7, -14.05), v(9.07, 15.23, -2.14))
      const mast = new T.Box3(v(3.72, 15.31, -9.52), v(9.87, 21.2, -8.91))
      const parked = new T.Box3(v(0.97, 7, 5), v(7.73, 9.1, 37))
      let samples = 0,
        closest = Infinity
      for (let frame = 0; frame <= 1800; frame++) {
        w.tick(frame / 20)
        for (const plane of w.planes) {
          const bomb = plane.userData.bomb as T.Group
          if (!bomb.visible) continue
          samples++
          carrier.worldToLocal(point.copy(bomb.position))
          if (
            (point.y < 6.999 && Math.abs(point.x) < 8.1) ||
            (point.y < 5.7 && Math.abs(point.x) < 10.45)
          )
            throw Error('Payload passed through ship at frame ' + frame)
          closest = Math.min(closest, island.distanceToPoint(point), mast.distanceToPoint(point))
          point.x = Math.abs(point.x)
          closest = Math.min(closest, parked.distanceToPoint(point))
          for (const other of w.planes) {
            if (other === plane) continue
            other.worldToLocal(q.copy(bomb.position))
            const wing = Math.hypot(
              Math.max(0, Math.abs(q.x) - 5.49),
              q.y + 0.223 - 0.087 * Math.abs(q.x),
              Math.max(0, Math.abs(q.z + 0.4) - 1.05),
            )
            const fuselage = Math.hypot(q.x, q.y, Math.max(0, Math.abs(q.z - 0.34) - 3.56))
            closest = Math.min(closest, wing, fuselage)
          }
        }
      }
      expect(samples).toBeGreaterThan(1600)
      expect(closest).toBeGreaterThan(0.36)
    }, 15000)

    it('keeps the dive bombers clear of the moving carrier island and radar', () => {
      const carrier = w.units[0].obj
      const hazards = [
        new T.Box3(v(4.51, 7, -14.1), v(9.11, 15.3, -2.1)),
        new T.Box3(v(3.72, 15.3, -9.52), v(9.87, 17.96, -8.91)),
        new T.Box3(v(5.24, 17.96, -9.52), v(8.37, 21.45, -8.91)),
      ]
      const inverse = new T.Matrix4(),
        local = new T.Matrix4(),
        p = new T.Vector3()
      const probes = [v(0, 0, -3.21), v(0, 0, 0), v(0, 0, 4.05)]
      for (let k = -10; k <= 10; k++) {
        const x = k * 0.548
        for (const z of [-1.55 + 0.16 * Math.abs(x), 0.53])
          probes.push(v(x, -0.223 + 0.087 * Math.abs(x), z))
      }
      let closest = Infinity
      for (let frame = 0; frame <= 900; frame++) {
        w.tick(frame / 10)
        inverse.copy(carrier.matrixWorld).invert()
        for (const plane of w.planes) {
          if (plane.position.y > 30) continue
          local.multiplyMatrices(inverse, plane.matrixWorld)
          for (const probe of probes) {
            p.copy(probe).applyMatrix4(local)
            for (const box of hazards) closest = Math.min(closest, box.distanceToPoint(p))
          }
        }
      }
      expect(closest).toBeGreaterThan(1.25)
    }, 15000)
  }

  it('keeps the director clear of foreground geometry through cuts in both formats', () => {
    const camera = new T.PerspectiveCamera()
    const ray = new T.Raycaster()
    for (let i = 0; i <= 180; i++) {
      const t = i / 2
      w.tick(t)
      const list = solids(w)
      for (const phone of [false, true]) {
        const { eye, target } = shot(index, t, phone)
        camera.aspect = phone ? 390 / 844 : 1.6
        camera.fov = phone ? 57 : 46
        camera.updateProjectionMatrix()
        camera.position.set(...eye)
        camera.lookAt(...target)
        camera.updateMatrixWorld()
        ray.near = 0.08
        ray.far = Math.min(index === 2 ? 5 : 2.85, camera.position.distanceTo(v(...target)) * 0.42)
        for (const x of [0, -0.37, 0.37]) {
          ray.setFromCamera(new T.Vector2(x, x === 0 ? 0 : 0.12), camera)
          const hit = ray.intersectObjects(list, false)[0]
          if (hit)
            throw Error(
              'Blocked ' + (phone ? 'portrait' : 'wide') + ' shot at ' + t + ' by ' + hit.object.name,
            )
        }
      }
    }
  }, 45000)

  it('retains the draw budget at peak activity with all six live strike slots occupied', () => {
    const pool = new Strikes(w, () => {})
    let peak = 0
    for (let tick = 0; tick <= 360; tick++) {
      w.tick(tick * 0.25)
      // Relaunch at each sampled time, including simultaneous post-impact
      // flash, ring, scorch, ejecta and dust from all six positions.
      pool.clear()
      for (let n = 0; n < (index === 2 ? 6 : 2); n++) pool.launch(v(n * 4, 1.24, -6))
      pool.update(index === 2 ? 2.57 : 1.88)
      expect(pool.pool.every((s) => s.root.visible)).toBe(true)
      peak = Math.max(peak, allSubmissions(w))
    }
    expect(peak).toBeLessThanOrEqual(280)
    pool.clear()
  }, 15000)
})

it.each([0, 1])(
  'keeps moving squads separated from one another and expanded armored hulls in theater %i',
  (index) => {
    const { minSpacing, minClearance, overlaps } = clearance(index, 10)
    expect(overlaps).toBe(0)
    expect(minSpacing).toBeGreaterThan(index ? 0.84 : 0.7)
    expect(minClearance).toBeGreaterThan(index ? 1 : 0.7)
  },
  20000,
)
