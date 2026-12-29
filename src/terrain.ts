import * as T from 'three'
import { height, drawDistance, tankApron, blastRadius } from './height'
import { group, mesh, World, sin, cos, random, rock, finish, pi, part, cyl } from './kit'
import { paint, surface } from './textures'
import { ease } from './story'

function terrainMaterial(winter: boolean) {
  const mat = paint(winter ? 'snow' : 'sand').clone()
  mat.customProgramCacheKey = () => (winter ? 'snow road' : 'tidal sand')
  mat.onBeforeCompile = (shader) => {
    // Share one transition mask across albedo, normals and roughness. A
    // per-triangle material split leaves hard facets in the tidal grass.
    shader.vertexShader =
      'varying vec3 ground; varying vec3 slope;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n ground=position; slope=normal;',
      )
    if (!winter) {
      const grass = surface('grass'),
        stone = surface('shale')
      Object.assign(shader.uniforms, {
        turfMap: { value: grass.map },
        turfNormal: { value: grass.normalMap },
        turfRough: { value: grass.roughnessMap },
        shaleMap: { value: stone.map },
        shaleNormal: { value: stone.normalMap },
        shaleRough: { value: stone.roughnessMap },
      })
      shader.fragmentShader =
        `
        varying vec3 slope;
        uniform sampler2D turfMap,turfNormal,turfRough,shaleMap,shaleNormal,shaleRough;
        ` +
        shader.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          T.ShaderChunk.normal_fragment_maps.replace(
            'normal = normalize( tbn * mapN );',
            `
            vec3 turf=texture2D(turfNormal,grassUV).xyz*2.-1.;
            vec3 rockFront=texture2D(shaleNormal,faceUV).xyz*2.-1.;
            vec3 rockSide=texture2D(shaleNormal,sideUV).xyz*2.-1.;
            vec3 bed=mix(getTangentFrame(-vViewPosition,normal,faceUV)*rockFront,
                         getTangentFrame(-vViewPosition,normal,sideUV)*rockSide,flank);
            normal=normalize(mix(tbn*mapN,mix(tbn*turf,bed,rocky),cover));`,
          ),
        )
    }
    shader.fragmentShader =
      'varying vec3 ground;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        float grain=texture2D(map,vMapUv*.29).g;
        diffuseColor.rgb*=.79+.27*grain;
        ${
          winter
            ? `
          vec2 p=ground.xz;
          vec2 road=vec2(p.x+sin(p.y*.13)+smoothstep(51.,79.,p.y)*13.,p.y+7.+p.x*.24);
          float rut=min(abs(abs(road.x)-1.24),abs(abs(road.y)-1.24));
          float trail=abs(abs(road.x)-1.24)<abs(abs(road.y)-1.24)?p.y:p.x;
          float mark=1.-smoothstep(.218,.437,rut+.28*(grain-.81));
          float cleat=smoothstep(.17,.26,abs(fract(trail*3.91+rut*.61)-.5));
          diffuseColor.rgb*=1.-mark*(.25+.19*cleat);
          diffuseColor.rgb+=.084*exp(-pow(abs(rut-.55)*7.,2.));`
            : `
          vec2 grassUV=(ground.xz+vec2(.034,.38)*ground.y)/2.25;
          // A beach projection stretches into stripes on near-vertical faces.
          // Project the sediment across the bluff and wrap it down each flank.
          vec2 faceUV=vec2(ground.x,ground.y-.12*ground.z)/2.87;
          vec2 sideUV=vec2(ground.z,ground.y+.075*ground.x)/2.87;
          float flank=smoothstep(.25,.75,abs(slope.x)/(abs(slope.x)+abs(slope.z)+.0001));
          float rocky=1.-smoothstep(.74,.937,slope.y+.45*(grain-.87));
          float cover=smoothstep(11.6,19.,-ground.z+11.*(grain-.87));
          vec3 turfColor=texture2D(turfMap,grassUV).rgb;
          vec3 stoneColor=mix(texture2D(shaleMap,faceUV).rgb,texture2D(shaleMap,sideUV).rgb,flank)*vec3(.94,.91,.89);
          vec3 shaleTint=mix(vec3(.242,.196,.16),vColor.rgb,.29);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(turfColor*vColor.rgb,stoneColor*shaleTint,rocky),cover);
          float wet=smoothstep(1.,9.,ground.z+2.4*(grain-.87));
          float dust=1.-smoothstep(.16,1.,abs(ground.z-5.4+1.9*(grain-.87)));
          diffuseColor.rgb*=mix(vec3(1.04,.98,.91),vec3(.46,.521,.58),wet);
          diffuseColor.rgb+=.041*dust;
          float lane=abs(ground.x+10.+.31*sin(ground.z*.269));
          float track=1.-smoothstep(.23,.67,abs(lane-.917)+.61*(grain-.79));
          float road=(1.-smoothstep(1.36,2.59,lane+.61*(grain-.79)))*smoothstep(18.,35.,-ground.z);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.182,.099)*(.52+.5*grain),road*(.45+.41*track));`
        }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
        ${
          winter
            ? 'roughnessFactor*=1.-.24*mark;'
            : `
          float roughLand=mix(texture2D(turfRough,grassUV).g, mix(texture2D(shaleRough,faceUV).g,texture2D(shaleRough,sideUV).g,flank), rocky);
          roughnessFactor=mix(max(roughnessFactor*mix(1.97,.65,wet),.6*(1.-wet)),roughLand,cover);`
        }`,
        )
    // Fade the moving orthographic shadow map near its edges. Otherwise camera
    // cuts can reveal a hard diagonal through the far snowfield.
    const shadow = T.ShaderChunk.shadowmap_pars_fragment.replace(
      'shadowCoord.xyz /= shadowCoord.w;',
      `shadowCoord.xyz /= shadowCoord.w;
      vec2 bound=abs(shadowCoord.xy*2.-1.);
      shadowIntensity*=1.-smoothstep(.76,.997,max(bound.x,bound.y));`,
    )
    shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', shadow)
  }
  return mat
}

const offsetZ = -28
const jitter = 0.24

// Feet and contact shadows need the actual triangles, especially on the
// stepped banks. Every vertex moves only in +x/+z, so the nominal grid cell
// and its three predecessors contain all possible hits. No scene raycasts.
function footing(field: T.PlaneGeometry, winter: boolean) {
  const { width, height: depth, widthSegments: cols, heightSegments: rows } = field.parameters
  const index = field.index!.array,
    p = field.attributes.position
  return (x: number, z: number) => {
    const u = ((x + width / 2) * cols) / width,
      v = ((z - offsetZ + depth / 2) * rows) / depth
    const col = Math.floor(u),
      row = Math.floor(v)
    const x0 = Math.max(0, Math.floor(u - (jitter * cols) / width))
    const z0 = Math.max(0, Math.floor(v - (jitter * rows) / depth))
    for (let j = Math.min(row, rows - 1); j >= z0; j--)
      for (let i = Math.min(col, cols - 1); i >= x0; i--) {
        const k = 6 * (j * cols + i)
        for (let t = k; t < k + 6; t += 3) {
          const a = index[t],
            b = index[t + 1],
            c = index[t + 2]
          const ax = p.getX(a),
            az = p.getZ(a)
          const bx = p.getX(b) - ax,
            bz = p.getZ(b) - az
          const cx = p.getX(c) - ax,
            cz = p.getZ(c) - az
          const det = bx * cz - bz * cx
          const wb = ((x - ax) * cz - (z - az) * cx) / det
          const wc = (bx * (z - az) - bz * (x - ax)) / det
          if (wb >= -1e-6 && wc >= -1e-6 && wb + wc <= 1.000001)
            return (1 - wb - wc) * p.getY(a) + wb * p.getY(b) + wc * p.getY(c)
        }
      }
    // Off-grid or on the stretched hills beyond the playable snowfield.
    return height(x, z, winter)
  }
}

export function ground(w: World, winter = false) {
  const field = new T.PlaneGeometry(180, 156, 224, 202).rotateX(-pi / 2).translate(0, 0, offsetZ)
  const p = field.attributes.position,
    r = random(128)
  const colors: number[] = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + r() * jitter
    const row = p.getZ(i) + r() * jitter
    const z = winter ? row + Math.max(0, row - 29) ** 2 * 0.144 : row
    const h = height(x, z, winter)
    p.setXYZ(i, x, h, z)
    field.attributes.uv.setXY(i, x, z)
    const lane = Math.min(Math.abs(x + sin(z * 0.13)), Math.abs(z + 7 + x * 0.24))
    const trail = ease((3.66 - lane + 0.36 * sin(x * 3 + z)) / 1.51)
    const base = new T.Color(winter ? 0xf2f6ff : 0xd4bd98)
    if (winter) base.lerp(new T.Color(0xb4bdc5), trail)
    else {
      const vegetation = ease(
        (-z - 12 - 0.82 * sin(x * 0.9) - 5 * ease((5 - drawDistance(x)) / 3)) / 5.7,
      )
      base.lerp(new T.Color(0x737e48), vegetation)
      const q = blastRadius(x, z)
      if (q < 1.71) base.lerp(new T.Color(0x452d1d), 1 - ease((q - 0.42) / 1.29))
      if (z < -19 && z > -27 && drawDistance(x) > 3.8) base.lerp(new T.Color(0x837664), 0.65)
    }
    colors.push(...base.multiplyScalar(0.89 + r() * 0.157 + 0.047 * sin(x * 0.55 + z * 0.43)).toArray())
  }
  w.groundHeight = footing(field, winter)
  field.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  field.computeVertexNormals()
  const land = mesh(w.scene, field, terrainMaterial(winter))
  land.receiveShadow = true
  land.name = winter ? 'Snowdrifts' : 'Tidal sand'
  const grit = group(w.scene)
  finish(grit, winter ? 'snow' : 'shale')
  for (let i = 0; i < 1160; i++) {
    const x = r() * 85 - 43,
      z = r() * 54 - 38,
      y = w.groundHeight(x, z)
    const d = 0.025 + r() ** 6 * (winter ? 0.27 : 0.19)
    rock(
      grit,
      winter ? 0xcbd6e1 : r() < 0.5 ? 0x816f57 : 0x665949,
      x,
      y - 0.037,
      z,
      d,
      d * 0.48,
      d * 0.86,
      r() * pi,
    )
  }
  return w.groundHeight
}

// A dark elliptical footprint softens the hard shadow directly under a hull.
// Reproject onto the same terrain profile as the suspension after each seek.
export function vehicleContact(w: World) {
  const contact = new T.InstancedMesh(
    new T.PlaneGeometry(5.41, 8.4).rotateX(-pi / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      vertexShader: `varying vec2 p;void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: `varying vec2 p;void main(){
        float r=length(pow(abs(p),vec2(2.)));
        float k=1.-smoothstep(.13,.91,r);
        gl_FragColor=vec4(.009,.011,.014,k*.78);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
    w.tanks.length,
  )
  contact.frustumCulled = false
  w.scene.add(contact)
  const foot = new T.Object3D()
  w.sync.push(() => {
    w.tanks.forEach((g, i) => {
      const { x, z } = g.position,
        h = height(x, z, w.index === 1)
      foot.position.set(x, h + 0.068, z)
      foot.scale.setScalar(g.visible ? 1 : 0)
      foot.rotation.set(
        Math.atan(h - height(x, z + 1, w.index === 1)),
        0,
        Math.atan(height(x + 1, z, w.index === 1) - h),
      )
      foot.rotateY(g.rotation.y)
      foot.updateMatrix()
      contact.setMatrixAt(i, foot.matrix)
    })
    contact.instanceMatrix.needsUpdate = true
  })
}

// The companies spread out on the sand, then funnel into the two draws.
// Leave room for the whole boulder, including the stone below its toe.
function approachMargin(x: number, z: number) {
  const fan = Math.max(0, z + 26)
  const left = Math.max(-14 - 1.25 * fan - 0.58 * Math.max(0, fan - 5) - x, x + 6 - 0.3 * fan)
  const right = Math.max(9.22 - 0.12 * fan - x, x - 14.76 - 0.39 * fan - 1.28 * Math.max(0, fan - 5))
  return Math.min(left, right)
}

export function bluffs(w: World) {
  const r = random(2291),
    cliffs = group(w.scene),
    grass = group(w.scene)
  // The bottom of a shelf must reach the receding hillside even at its
  // downhill lip. Extend the buried part without raising the exposed crown.
  const floor = w.groundHeight ?? ((x: number, z: number) => height(x, z, false))
  function ledge(
    tint: number,
    x: number,
    z: number,
    width: number,
    rise: number,
    depth: number,
    turn: number,
    sink: number,
  ) {
    const y = floor(x, z)
    const downhill = Math.min(
      floor(x + width * 0.65, z),
      floor(x - width * 0.65, z),
      floor(x, z + depth * 0.86),
    )
    const buried = Math.min(Math.max(y - downhill, 0), 1.3 * width) * 0.66
    rock(cliffs, tint, x, y - sink - buried, z, width, rise + buried, depth, turn)
  }
  finish(cliffs, 'shale')
  finish(grass, 'grass')
  for (let i = 0; i < 366; i++) {
    const x = r() * 122 - 61,
      z = -18 - r() * 10
    if (drawDistance(x) < 4.56 || (tankApron(x) > 0.18 && z > -23.7)) continue
    const size = 0.43 + 1.52 * r()
    const tint = r() < 0.54 ? 0x857568 : 0x776957,
      rise = size * (0.42 + 0.49 * r())
    const turn = r(),
      toe = r()
    if (approachMargin(x, z + size) > size + 0.32) {
      ledge(tint, x, z, size, rise, size * 0.69, turn, 0.216)
    }
    if (approachMargin(x - 0.39, z + 0.83 + size) > size * 1.18 + 0.32) {
      ledge(0x64584d, x - 0.39, z + 0.83, size * 1.18, size * 0.4, size * 0.63, toe, 0.11)
    }
  }
  // Thin, irregular blades leave patches of exposed shale between tussocks.
  const vertices: number[] = []
  for (let i = 0; i < 2880; i++) {
    const x = r() * 109 - 54,
      z = -12 - r() * 24
    if (drawDistance(x) < 3.29) continue
    const size = 0.16 + r() * 0.43
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4
      const dx = x + cos(a) * r() * 0.45,
        dz = z + sin(a) * r() * 0.46,
        h = floor(dx, dz) - 0.049
      const blade = size * (0.4 + r())
      if ((tankApron(dx) > 0.62 && dz > -19.8) || blastRadius(dx, dz) < 1.41) continue
      const b = 0.046 * size + 0.008
      vertices.push(
        dx - b,
        h,
        dz,
        dx + b,
        h,
        dz + 0.02,
        dx + 0.12 + cos(a) * size * 0.26,
        h + blade,
        dz + sin(a) * size * 0.36,
      )
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.computeVertexNormals()
  part(grass, geo, 0x979c51, 0, 0, 0, 1, 1, 1)
}

// Evergreen branches fork out from the stem. Snow rests on the upper ridge,
// leaving the tips and undersides exposed. On the far ridges we retain the
// solid snow silhouette and skip the fine underside sprays.
function firBranch(o: T.Group, fronds: T.Group, seed: number) {
  const rng = random(631 + seed),
    distant = seed >= 6
  cyl(o, 0x42362e, 0, 4.53, 0, 0.17, 9.217, 0, 0, true)
  const spray = new T.PlaneGeometry(1, 1)
  spray.userData.sourceUV = true
  const needles: number[] = [],
    snow: number[] = []
  for (let k = 0; k < 9; k++) {
    const y = 1.478 + 0.882 * k + 0.185 * sin(k * 1.57 + seed)
    const width = 2.372 - 0.214 * k
    const count = distant ? 5 : 9 - Math.floor(k / 3)
    for (let j = 0; j < count; j++) {
      const a = (2 * pi * (j + rng() * 0.31)) / count + k * 2.493
      const d = width * (0.67 + rng() * 0.69)
      const sag = 0.35 + rng() * 0.51
      const side = 0.186 + rng() * 0.139
      const drift = (rng() - 0.5) * 0.8
      const point = (r: number, t: number, lift: number) => {
        const q = r * d,
          span = (t + drift * r) * width
        return [
          q * cos(a) + span * sin(a),
          y + lift * width - sag * r * width * 0.54,
          q * sin(a) - span * cos(a),
        ]
      }
      const root = point(0.012, 0, 0.321),
        ridge = point(0.43, 0, 0.159)
      const tip = point(0.743, 0, 0.028 + rng() * 0.084)
      const mid = point(0.557, 0, 0.025)
      part(
        fronds,
        spray,
        0xffffff,
        mid[0],
        mid[1],
        mid[2],
        1.34 * d,
        width * (0.81 + rng() * 0.29),
        1,
        0.38 * sin(a),
        -a,
        -0.369 - 0.16 * rng(),
      )
      const needle = point(0.596, 0.0, 0.085)
      if (!distant)
        part(
          fronds,
          spray,
          0xe9f3f7,
          needle[0],
          needle[1],
          needle[2],
          d * 1.317,
          width * 0.957,
          1,
          pi * 0.362,
          -a,
          -0.396,
        )
      const lower = point(0.348, 0, -0.089)
      for (const s of [-1, 1]) {
        const elbow = point(0.321, s * side * 0.79, 0.074)
        const fringe = point(0.577, s * side * 0.74, -0.038 - rng() * 0.06)
        needles.push(
          ...root,
          ...elbow,
          ...ridge,
          ...ridge,
          ...elbow,
          ...fringe,
          ...ridge,
          ...fringe,
          ...tip,
          ...lower,
          ...elbow,
          ...root,
          ...lower,
          ...tip,
          ...elbow,
        )
        if (rng() > 0.12) {
          const crown = point(0.364, 0, 0.294),
            cap = point(0.059, 0, 0.376)
          const edge = point(0.384, s * side * 0.96, 0.144),
            flank = point(0.645, s * side * 0.47, 0.046)
          const end = point(0.787, 0, 0.05)
          snow.push(
            ...cap,
            ...edge,
            ...crown,
            ...edge,
            ...flank,
            ...crown,
            ...crown,
            ...flank,
            ...end,
            ...crown,
            ...end,
            ...ridge,
            ...cap,
            ...root,
            ...edge,
            ...edge,
            ...elbow,
            ...flank,
          )
        }
        // A second drooping tip breaks the silhouette of the larger limbs.
        if (k < 7 && !distant) {
          const tip = point(0.64, s * side, 0.059)
          part(
            fronds,
            spray,
            0xd4e1ed,
            tip[0],
            tip[1],
            tip[2],
            0.793 * d,
            width * 0.531,
            1,
            s * 0.221,
            -a + s * 0.371,
            -0.437 - rng() * 0.234,
          )
        }
      }
    }
  }
  for (const [points, color] of [
    [needles, seed % 2 ? 0x193a35 : 0x25443c],
    [snow, seed % 2 ? 0xdfe9ed : 0xc7dce7],
  ] as const) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.computeVertexNormals()
    part(o, geo, color, 0, 0, 0, 1, 1, 1)
  }
}

export function pine(w: World, x: number, z: number, h: number) {
  const variant = Math.abs(Math.round(x * 7 + z * 11))
  const v = Math.abs(x) > 23 || z < -32 || z > 43 ? 6 + (variant % 3) : variant % 6
  const g = group(w.scene, x, height(x, z, true) - 0.16, z)
  finish(g, 'pine')
  const fronds = group(g)
  finish(fronds, 'needles')
  fronds.userData.noShadow = true
  w.repeat(fronds, 'spray ' + v)
  if (w.repeat(g, 'fir ' + v)) firBranch(g, fronds, v)
  g.scale.set(h * 0.108, h * 0.11, h * 0.108)
  g.rotation.set(0.039 * sin(x + z), x * 2.597, 0.031 * cos(z))
}
