import * as T from 'three'
import { clamp, mix } from './story'

// All pigments are linear reflectance. One texel field drives three aligned maps.
// These are ordinary typed arrays, so a headless build sees exactly the same art.
const tau = Math.PI * 2
function hash(x: number, y: number, seed = 51) {
  let a = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed
  a = Math.imul(a ^ (a >>> 13), 1274126177)
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296
}
function noise(x: number, y: number, n: number, seed: number) {
  x *= n
  y *= n
  const i = Math.floor(x),
    j = Math.floor(y)
  const a = x - i,
    b = y - j,
    u = a * a * (3 - 2 * a),
    v = b * b * (3 - 2 * b)
  const x0 = i & (n - 1),
    x1 = (i + 1) & (n - 1),
    y0 = j & (n - 1),
    y1 = (j + 1) & (n - 1)
  return mix(
    mix(hash(x0, y0, seed), hash(x1, y0, seed), u),
    mix(hash(x0, y1, seed), hash(x1, y1, seed), u),
    v,
  )
}
function fbm(x: number, y: number, seed: number) {
  return (
    noise(x, y, 4, seed) * 0.43 +
    noise(x, y, 8, seed) * 0.26 +
    noise(x, y, 16, seed) * 0.16 +
    noise(x, y, 32, seed) * 0.09 +
    noise(x, y, 64, seed) * 0.06
  )
}
const fract = (n: number) => n - Math.floor(n)
const edge = (n: number) => Math.abs(fract(n + 0.5) - 0.5)
function texture(bytes: Uint8Array, width: number, height: number, tile = 0) {
  const map = new T.DataTexture(bytes, width, height)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  if (tile) {
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.setScalar(1 / tile)
  }
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// Meters per repeat, normal relief and metallic fraction. Deck UVs span one ship.
const finishes = {
  steel: [1.6, 0.52, 0.43],
  naval: [5.6, 0.6, 0.33],
  wet: [2.2, 0.55, 0.26],
  tank: [1.8, 0.48, 0.31],
  winter: [1.8, 0.49, 0.18],
  plane: [1.95, 0.42, 0.49],
  wood: [2.1, 0.56, 0.025],
  deck: [0, 0.48, 0.04],
  glass: [2, 0.04, 0.58],
  cloth: [0.56, 0.49, 0],
  stone: [2.65, 0.74, 0.015],
  brick: [3.3, 0.85, 0.015],
  sand: [4, 0.56, 0],
  shale: [3.7, 1, 0.06],
  grass: [2.25, 0.86, 0],
  snow: [6.7, 0.7, 0.01],
  pine: [0.96, 0.72, 0],
  needles: [1, 0.39, 0],
  leaves: [1, 0.7, 0],
} as const
export type Finish = keyof typeof finishes
export type Surface = { map: T.DataTexture; normalMap: T.DataTexture; roughnessMap: T.DataTexture }
const cache = new Map<Finish, Surface>()
const paints = new Map<string, T.MeshStandardMaterial>()

function deckPaint(x: number, z: number) {
  const d = Math.abs(x)
  const end = z > 39 && z < 44.2 && d < 6.47 && edge(x / 0.535) < 0.235
  const margin = d > 6.58 && d < 6.79 && Math.abs(z) < 42.3
  const center = d < 0.108 && edge((z - 0.3) / 4.3) < 0.31
  const lift = Math.min(Math.abs(z + 23), Math.abs(z - 9.5), Math.abs(z - 27))
  const rim = Math.max(d - 3.8, lift - 3.35)
  const warning = Math.abs(d - 4.05) < 0.07 && lift < 3.6 && edge(z * 1.8) < 0.32
  const bullsEye = Math.hypot(x, z + 35.1)
  if (bullsEye < 4.52) return 2
  if (bullsEye < 4.87 || end || margin || warning || center) return 1
  if (Math.abs(rim) < 0.08) return -1
  if (rim < 0) return -2
  if (d > 5.6 && d < 6.3 && edge(z / 4) < 0.026) return 1
  return 0
}

export function surface(kind: Finish): Surface {
  const stored = cache.get(kind)
  if (stored) return stored
  const deck = kind === 'deck'
  const width = deck ? 512 : 256,
    height = deck ? 2048 : 256
  const [tile, strength] = finishes[kind]
  const length = width * height
  const colors = new Uint8Array(length * 4),
    normals = new Uint8Array(length * 4),
    rough = new Uint8Array(length * 4),
    elevation = new Float32Array(length)
  const seed = 1001 + Object.keys(finishes).indexOf(kind) * 31
  for (let i = 0; i < length; i++) {
    const x = i % width,
      y = Math.floor(i / width),
      u = x / width,
      v = y / height
    const grain = hash(x, y, seed) - 0.5
    const cloud = fbm(u, deck ? v * 4 : v, seed) - 0.5
    const pits = noise(u, v, 128, seed) - 0.5
    let a = 0.885 + cloud * 0.37 + grain * 0.16,
      h = cloud + pits * 0.19 + grain * 0.05
    let r = 1,
      g = 1,
      b = 1,
      gloss = 0.82 + 0.15 * cloud + 0.19 * grain + 0.12 * pits
    switch (kind) {
      case 'naval':
      case 'steel':
      case 'wet':
      case 'tank':
      case 'winter':
      case 'plane': {
        const plane = kind === 'plane',
          ship = kind === 'naval'
        const py = v * (ship ? 4 : 3),
          px = u * 2 + (Math.floor(py) % 2) * 0.5
        const dx = edge(px) * 0.5,
          dy = edge(py) / (ship ? 4 : 3)
        const seam = clamp(1.2 - Math.min(dx, dy) * 220)
        const pin = Math.min(
          Math.hypot(dx - 0.014, edge(v * 16) / 16),
          Math.hypot(dy - 0.014, edge(u * 16) / 16),
        )
        const rivet = clamp(1.5 - pin * 216)
        const brush = noise(u, v * 0.0625, 128, seed)
        const wear = clamp((cloud + pits * 0.45 + grain * 0.13 - 0.24) * 7)
        const salt = clamp((noise(u, v * 0.125, 64, seed) - 0.72) * 5) * clamp(1 - dy * 8)
        const chip = clamp((0.023 - Math.min(dx, dy)) * 49) * wear
        a = 0.904 + cloud * 0.48 + grain * 0.11 + pits * 0.08 + 0.13 * rivet - 0.39 * seam + 0.35 * chip
        a += 0.064 * (hash(Math.floor(px), Math.floor(py), seed) - 0.5)
        gloss =
          (plane ? 0.36 : kind === 'wet' ? 0.46 : 0.61) +
          0.22 * cloud +
          0.14 * grain -
          0.17 * chip +
          0.18 * seam
        if (plane) a += 0.13 * (brush - 0.5)
        if (ship || kind === 'wet' || kind === 'steel') {
          const rust = 0.55 * wear + salt * (ship ? 0.78 : 0.31)
          r += rust * 0.19
          g -= rust * 0.49
          b -= rust * 0.68
        }
        if (kind === 'winter') {
          const exposed = clamp((cloud + 0.08 + pits * 0.24) * 3.3)
          r -= 0.43 * exposed
          g -= 0.4 * exposed
          b -= 0.41 * exposed
        }
        if (kind === 'tank' || kind === 'winter') {
          a += cloud * 0.47 - 0.29 * wear + 0.06 * pits
          const scuff =
            clamp((0.018 - Math.min(dx, dy)) * 82) * clamp((0.46 - 2.42 * cloud + grain) * 1.83)
          r += 0.14 * scuff
          g += 0.093 * scuff
          b += 0.29 * scuff
          gloss -= scuff * 0.14
        }
        h = grain * 0.047 + cloud * 0.53 + pits * 0.1 - seam * 0.59 + rivet * 0.61 + chip * 0.1
        break
      }
      case 'deck':
      case 'wood': {
        const plank = u * (deck ? 62 : 13),
          id = Math.floor(plank)
        const run = v * (deck ? 16 : 2) + hash(id, 5)
        const timber = hash(id, Math.floor(run), seed)
        const gap = clamp(1.16 - Math.min(edge(plank) * (deck ? 8 : 20), edge(run) * 128))
        const fiber = 0.11 * sinGrain(plank, v, deck ? 12 : 1) + grain * 0.17
        a = 0.7 + timber * 0.24 + cloud * 0.39 + fiber - gap * 0.38
        h = cloud * 0.57 + fiber * 0.77 - gap * 0.49
        gloss = 0.67 + cloud * 0.35 + 0.18 * gap
        if (deck) {
          const paint = deckPaint((u - 0.5) * 16, (v - 0.5) * 89)
          r = 0.65
          g = 0.381
          b = 0.181
          if (paint === -1) {
            a *= 0.18
            h -= 0.9
          }
          if (paint === -2) {
            r = 0.44
            g = 0.293
            b = 0.18
          }
          if (paint > 0) {
            const t = clamp(0.95 + grain * 0.25 + cloud * 0.25 - (pits > 0.43 ? 0.55 : 0))
            r = mix(r, paint === 1 ? 1 : 0.63, t)
            g = mix(g, paint === 1 ? 0.98 : 0.045, t)
            b = mix(b, paint === 1 ? 0.87 : 0.02, t)
            a += 0.12
            gloss -= 0.16
          }
        }
        break
      }
      case 'sand':
      case 'snow': {
        const snow = kind === 'snow'
        const drift =
          v * (snow ? 8 : 22) + 0.47 * cloud + 0.29 * Math.sin(tau * u * 2) + noise(u, v, 8, seed)
        const crest = Math.pow(0.5 + 0.5 * Math.cos(tau * drift), snow ? 2 : 3)
        h = cloud * 2 + crest * (snow ? 0.48 : 0.27) + grain * (snow ? 0.07 : 0.12) + pits * 0.17
        a =
          (snow ? 0.94 : 0.83) +
          0.29 * cloud +
          0.085 * crest +
          grain * (snow ? 0.075 : 0.19) +
          0.1 * pits
        gloss = (snow ? 0.7 : 0.43) + cloud * 0.36 + grain * 0.13
        break
      }
      case 'brick': {
        const row = v * 11 + cloud * 0.09,
          index = Math.floor(row)
        const col = u * 5 + index * 0.5 + 0.12 * cloud
        const line = 1 - clamp(Math.min(edge(row) * 8, edge(col) * 15) - 0.15 - pits * 0.8)
        a += 0.28 * (hash(index, Math.floor(col)) - 0.5) - 0.39 * line
        h += 0.3 * cloud - 0.76 * line
        break
      }
      case 'cloth':
        a += 0.055 * Math.sin(x * piHalf) * Math.sin(y * piHalf)
        h = grain * 0.04 + cloud * 1.13 + 0.13 * Math.cos(x * piHalf) * Math.sin(y * piHalf)
        gloss = 0.925 + 0.17 * cloud + 0.09 * grain
        break
      case 'grass': {
        const clumps = noise(u, v, 16, seed + 113) - 0.5
        const thatch = noise(u + v, v, 64, seed + 97) - 0.5
        const straw = clamp((0.27 + clumps * 0.87 + thatch * 0.88 + grain * 0.55) * 1.37)
        a = 0.787 + cloud * 0.94 + clumps * 0.31 + thatch * 0.46 + grain * 0.41
        r += straw * 0.28
        g += 0.099 * straw - 0.22 * clumps
        b -= 0.26 * straw
        h = cloud * 1.65 + clumps * 0.64 + thatch * 0.66 + grain * 0.46 + pits * 0.33
        break
      }
      case 'pine':
      case 'needles':
      case 'leaves': {
        const stripe = Math.sin(tau * (u * 54 + v * 14 + cloud))
        a += stripe * 0.11 + cloud * 0.43
        h += stripe * 0.17 + cloud * 0.93
        break
      }
      case 'stone':
      case 'shale': {
        const line = kind === 'shale' ? clamp(1 - edge(v * 8 + cloud * 1.5) * 11) : 0
        a += cloud * 0.41 - 0.23 * line + grain * 0.14
        h += pits * 0.41 + grain * 0.14 + cloud * 1.9 - line * 0.58
        break
      }
      case 'glass':
        a = 0.97 + 0.02 * grain
        gloss = 0.11 + 0.054 * cloud + 0.033 * grain
        h = 0.047 * cloud + 0.015 * grain
        break
    }
    colors.set([255 * clamp(a * r), 255 * clamp(a * g), 255 * clamp(a * b), 255], 4 * i)
    if (kind === 'leaves') {
      const tu = (u - 0.5) * 2,
        tv = (v - 0.5) * 2
      const canopy = clamp((0.764 + 0.919 * cloud + 0.22 * pits - Math.hypot(tu, tv)) * 7)
      const density = clamp((0.42 + cloud + 0.51 * pits + 0.237 * grain) * 2.36)
      const light = clamp(0.6 + 0.41 * tv + 0.38 * grain + 0.68 * pits + 0.392 * cloud)
      colors.set([light * 221, light * 251, light * 154, 255 * canopy * density], 4 * i)
    }
    elevation[i] = h
    const q = clamp(gloss, 0.08, 1) * 255
    rough.set([q, q, q, 255], 4 * i)
  }
  for (let i = 0; i < length; i++) {
    const x = i % width
    const dx = elevation[x ? i - 1 : i + width - 1] - elevation[x === width - 1 ? i - width + 1 : i + 1]
    const dy = elevation[(i + length - width) % length] - elevation[(i + width) % length]
    const k = 127.5 / Math.hypot(dx * strength, dy * strength, 1)
    normals.set([128 + k * dx * strength, 128 + k * dy * strength, 127.5 + k, 255], 4 * i)
  }
  const result = {
    map: kind === 'needles' ? firSpray() : texture(colors, width, height, tile),
    normalMap: texture(normals, width, height, tile),
    roughnessMap: texture(rough, width, height, tile),
  }
  cache.set(kind, result)
  return result
}
const piHalf = Math.PI * 0.5
function sinGrain(u: number, v: number, scale: number) {
  return Math.sin(u * tau * 3 + Math.sin(v * tau * scale + u) * 1.4)
}

export type Insignia = 'turret' | 'roundel' | 'disc'

// Fold one fifth of the outline down its mirror axis. Each edge is now
// a single straight line from the tip of a point to the inner notch.
const starStencil = `
  float starDistance(vec2 p) {
    vec2 a=vec2(.309017,-.951057), b=vec2(.809017,-.587785);
    p.x=abs(p.x);
    p-=2.*max(0.,dot(p,a))*a;
    p-=2.*max(0.,dot(p,b))*b;
    return (.349*p.y + .937*abs(p.x)) - .349;
  }
`

function insignia(design: Insignia) {
  const turret = design === 'turret'
  return `
    vec3 body=stampPosition;
    ${
      turret
        ? `
      vec2 stamp=(body.zy-vec2(-.027,.544))/.354;
    `
        : `
      bool wing=abs(body.x)>2.55;
      vec2 stamp=wing ? vec2(abs(body.x)-4.21,-body.z-.273) : body.zy-vec2(1.195,0.);
      stamp/=wing ? ${design === 'disc' ? '.49' : '.61'} : ${design === 'disc' ? '.301' : '.357'};
    `
    }
    float blur=clamp(.45*length(fwidth(stamp)),.002,.38);
    float edge=${turret ? 'starDistance(stamp)' : 'length(stamp)-1.'};
    float coverage=1.-smoothstep(-blur,blur,edge);
    ${turret ? 'coverage*=step(1.,abs(body.x));' : ''}
    vec3 paintColor=${design === 'disc' ? 'vec3(.472,.033,.019)' : 'vec3(.986,.918,.756)'};
    ${
      design === 'roundel'
        ? `
      float ink=1.-smoothstep(-blur,blur,starDistance(stamp/.881));
      paintColor=mix(vec3(.009,.036,.101),paintColor,ink);
    `
        : ''
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,paintColor*sampledDiffuseColor.rgb,coverage);
  `
}

export function paint(kind: Finish, design?: Insignia) {
  const key = design ? kind + ' ' + design : kind
  const current = paints.get(key)
  if (current) return current
  const mat = new T.MeshStandardMaterial({
    name: kind,
    vertexColors: true,
    side: T.DoubleSide,
    metalness: finishes[kind][2],
    roughness: 1,
    ...surface(kind),
  })
  if (kind === 'needles' || kind === 'leaves') {
    mat.alphaTest = 0.32
    mat.alphaToCoverage = true
  }
  if (kind === 'glass') {
    mat.envMapIntensity = 2.48
    mat.side = T.FrontSide
    mat.transparent = true
    mat.opacity = 0.54
    mat.depthWrite = false
  }
  // Evaluate the tide line in local space, independent of the camera, sea and world motion.
  if (kind === 'naval' || kind === 'wet' || kind === 'tank' || kind === 'winter') {
    const boat = kind === 'wet' || kind === 'naval'
    const band = kind === 'naval' ? 1.44 : kind === 'wet' ? 0.62 : 0.91
    mat.customProgramCacheKey = () => kind
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float localHeight;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n localHeight=position.y;',
        )
      shader.fragmentShader =
        'varying float localHeight;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float band=1.-smoothstep(-.06,${band},localHeight+(sampledDiffuseColor.g-.8)*1.48);
          vec3 pigment=${boat ? 'vec3(.42,.225,.118)' : kind === 'winter' ? 'vec3(.72,.77,.78)' : 'vec3(.138,.083,.039)'};
          diffuseColor.rgb=mix(diffuseColor.rgb,pigment,.26*band);
          diffuseColor.rgb*=1.-.22*band;`,
        )
    }
  }
  if (design) {
    // Stencil the livery in local coordinates. This conforms to the cast
    // turret, tapered fuselage and dihedral without extra decal geometry.
    const prepare = mat.onBeforeCompile
    mat.customProgramCacheKey = () => key
    mat.onBeforeCompile = (shader, renderer) => {
      prepare.call(mat, shader, renderer)
      const varying = 'varying vec3 stampPosition;\n'
      shader.vertexShader =
        varying +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n stampPosition=position;',
        )
      shader.fragmentShader =
        varying +
        starStencil +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n' + insignia(design),
        )
    }
  }
  paints.set(key, mat)
  return mat
}

type Film = 'smoke' | 'spray' | 'ember' | 'flare' | 'blast' | 'foam' | 'rotor' | 'wake' | 'cloud'
const films = new Map<Film, T.DataTexture>()

// Feather both the outline and the interior. Sprites can rotate independently
// without showing a rectangular boundary, even against a bright sky.
export function film(kind: Film) {
  const cached = films.get(kind)
  if (cached) return cached
  const tile = kind === 'wake' || kind === 'cloud'
  const size = tile || kind === 'rotor' ? 256 : 128
  const bytes = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const u = ((i % size) + 0.5) / size,
      v = (Math.floor(i / size) + 0.5) / size
    const x = 2 * u - 1,
      y = 2 * v - 1,
      r = Math.hypot(x, y),
      angle = Math.atan2(y, x)
    const a = fbm(u, v, 791),
      b = fbm(u * 2, v * 2, 451),
      f = hash(i, 7)
    const density = (a - 0.47) * 1.8 + (b - 0.5) * 0.7
    let opacity = clamp((0.85 - r + density * 0.6) * 2.2) * clamp(0.83 + density)
    let light = 0.81 + density * 0.52 + 0.07 * f
    if (tile) {
      // Different spatial bands packed into independent linear channels.
      bytes.set([a * 255, b * 255, noise(u, v, 16, 749) * 255, noise(u, v, 64, 217) * 255], 4 * i)
      continue
    }
    if (kind === 'rotor') {
      const blade = 0.5 + 0.5 * Math.cos(3 * angle + r * 0.84)
      const tip = clamp(1 - Math.abs(r - 0.947) * 58)
      opacity =
        clamp((1 - 1 / size - r) * 20) *
        (0.073 + blade ** 6 * 0.24 + tip * 0.21) *
        clamp((r - 0.07) * 8)
      light = 0.75 + 0.16 * blade
      bytes.set([255 * light, 240 * light, 255 * light * (1 - tip * 0.71), 255 * opacity], 4 * i)
      continue
    }
    if (kind === 'ember' || kind === 'flare' || kind === 'blast') {
      const spoke = Math.pow(Math.max(0, Math.cos(angle * 11 + 2 * Math.sin(angle * 7))), 14)
      const center = Math.exp(-(kind === 'flare' ? 5.3 : 7.9) * r) * (1 + density * 0.5)
      opacity = center + (kind === 'blast' ? spoke * clamp(1 - r * 1.19) * 0.88 + opacity * 0.18 : 0)
      light = 1
    }
    if (kind === 'spray') {
      const jets = noise(u * 3, v * 0.5, 16, 347)
      const width = 0.21 + 0.66 * v + 0.35 * density
      opacity =
        clamp((width - Math.abs(x)) * 3) *
        clamp((1 - v) * 2.9 + density) *
        clamp(0.36 + jets + f * 0.28)
      light = 0.86 + jets * 0.17 + density * 0.32
    }
    if (kind === 'foam') {
      opacity = clamp(0.55 + density * 0.84) * clamp(1 - Math.abs(r + density * 0.21 - 0.72) * 7)
      light = 0.89 + 0.17 * f
    }
    const q = 255 * clamp(light)
    bytes.set([q, q, q, 255 * clamp(opacity) * clamp((1 - 1 / size - r) * 7)], 4 * i)
  }
  const map = texture(bytes, size, size, tile ? 1 : 0)
  films.set(kind, map)
  return map
}

// A spray of individual twigs for the margins of three-dimensional pine boughs.
// Rasterize small tapered strokes directly, without a browser canvas dependency.
function firSpray() {
  const n = 256,
    data = new Uint8Array(n * n * 4)
  function dab(x: number, y: number, r: number, shade: number, snow: boolean) {
    const a = Math.floor(x),
      b = Math.floor(y),
      width = Math.ceil(r)
    for (let j = b - width; j <= b + width; j++)
      for (let i = a - width; i <= a + width; i++) {
        if (i < 0 || i >= n || j < 0 || j >= n) continue
        const d = Math.hypot(i - x, j - y)
        if (d > r + 0.47) continue
        const k = (i + n * j) * 4
        const u = 0.88 + 0.12 * hash(i, j)
        const t = clamp(0.91 + r - d)
        if (t < data[k + 3] / 255) continue
        const light = shade * u
        data[k] = light * (snow ? 185 : 7)
        data[k + 1] = light * (snow ? 212 : 19)
        data[k + 2] = light * (snow ? 236 : 16)
        data[k + 3] = 255 * t
      }
  }
  function stroke(
    x: number,
    y: number,
    dx: number,
    dy: number,
    width: number,
    light: number,
    snow = false,
  ) {
    const count = Math.ceil(Math.hypot(dx, dy))
    for (let i = 0; i <= count; i++) {
      const t = i / count
      dab(x + dx * t, y + dy * t, width * (1 - 0.72 * t), light, snow)
    }
  }
  for (let j = 0; j < 43; j++) {
    const t = j / 43,
      x = t * 228,
      y = 158 - 27 * Math.sin(t * 2.7) + 12 * t
    const length = 28 + 71 * (1 - t) * hash(j, 2)
    const dx = length * (0.4 + 0.34 * hash(j, 33)),
      dy = length * (j % 3 ? -1 : 0.86)
    const shade = 0.52 + 0.54 * hash(j, 52)
    stroke(x, y, dx, dy, 4.7, shade)
    for (let k = 0; k < 22; k++) {
      const u = k / 22,
        a = x + dx * u,
        b = y + dy * u
      const len = 5 + 14 * hash(k, j)
      stroke(a, b, len, dy / 4 + (k % 2 ? len : -len), 1.75, shade)
    }
    if (j % 3 === 0 || hash(j, 7) < 0.24) {
      for (let k = 0; k < 12; k++) {
        const u = k / 13
        dab(
          x + dx * u,
          y + dy * u + 6,
          (4 + hash(j, k) * 8) * (1 - 0.52 * u),
          0.64 + hash(j, k) * 0.4,
          true,
        )
      }
    }
  }
  return texture(data, n, n)
}

let bank: T.DataTexture | undefined
// Bake a cylindrical slab of overlapping convection cells once. Front depth,
// sun-facing relief, column density and soft coverage stay independent of time.
export function cumulus() {
  if (bank) return bank
  const width = 2048,
    height = 160
  const depth = new Float32Array(width * height)
  const sample = (x: number, y: number) =>
    depth[(x & (width - 1)) + Math.max(0, Math.min(height - 1, y)) * width]
  for (let i = 0; i < 23; i++) {
    const center = ((i + hash(i, 31) * 0.6) * width) / 23
    const tower = 15 + hash(i, 21) ** 2 * 86
    for (let n = 0; n < 33; n++) {
      const u = hash(i, n, 215) * 2 - 1
      const x = center + u * 63
      const level = hash(i, n, 411) * (1 - Math.abs(u) ** 0.8)
      const y = 7 + level * tower + hash(i, n, 19) * 7
      const radius = (8 + hash(i, n, 76) * 20) * (0.52 + 0.55 * (1 - Math.abs(u)))
      const rx = radius * (n % 3 ? 1 : 1.64),
        ry = radius * (0.59 + hash(i, n, 421) * 0.65)
      for (let j = Math.max(0, Math.floor(y - ry)); j < Math.min(height, y + ry); j++)
        for (let k = Math.floor(x - rx); k < x + rx; k++) {
          const r2 = ((j - y) / ry) ** 2 + ((k - x) / rx) ** 2
          if (r2 >= 1) continue
          const idx = (k & (width - 1)) + width * j
          depth[idx] = Math.max(depth[idx], radius * Math.sqrt(1 - r2))
        }
    }
  }
  const bytes = new Uint8Array(depth.length * 4)
  for (let i = 0; i < depth.length; i++) {
    const x = i % width,
      y = Math.floor(i / width)
    const rel = depth[i] - sample(x - 3, y + 4),
      light = depth[i] - sample(x - 9, y + 15)
    bytes.set(
      [
        255 * clamp(0.53 + rel * 0.047),
        255 * clamp(0.51 + light * 0.021),
        255 * clamp(depth[i] * 0.047),
        255 * clamp(depth[i] * 0.17),
      ],
      4 * i,
    )
  }
  bank = texture(bytes, width, height, 1)
  bank.wrapT = T.ClampToEdgeWrapping
  return bank
}
