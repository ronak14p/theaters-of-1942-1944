import * as T from 'three'
import { World, mesh, v, sin, cos, pi, group, rock, box, glow } from './kit'
import { clamp, Point } from './story'
const noise = `
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float n(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float fb(vec2 p){return n(p)*.53+n(p*2.24)*.26+n(p*5.13)*.14+n(p*11.4)*.07;}`
export function atmosphere(w: World) {
  const i = w.index,
    winter = i === 1,
    sea = i === 2
  const haze = [0xffcca0, 0x7998c2, 0xa3d5ec][i]
  w.scene.fog = new T.FogExp2(haze, [0.014, 0.022, 0.005][i])
  w.scene.add(
    new T.HemisphereLight(
      [0xffedd6, 0xc1d9ff, 0xfffdfa][i],
      [0xb99278, 0x687499, 0x7fbbde][i],
      winter ? 1.25 : 1.39,
    ),
  )
  const sun = new T.DirectionalLight([0xffd096, 0xb9daff, 0xffebca][i], winter ? 2.55 : 3.18)
  const dir = v(
    ...(
      [
        [-1, 0.72, -0.36],
        [0.3, 0.76, -1],
        [-0.78, 0.8, 0.33],
      ] as Point[]
    )[i],
  ).normalize()
  sun.position.copy(dir).multiplyScalar(110)
  sun.castShadow = true
  const r = sea ? 58 : 36
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 230 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00028
  sun.shadow.normalBias = 0.032
  w.scene.add(sun)
  const bounce = new T.DirectionalLight(winter ? 0xffb37b : 0xffeece, winter ? 1.23 : 0.84)
  bounce.position.set(winter ? -7 : 6, 3, 4)
  w.scene.add(bounce)
  const clock = { value: 0 }
  const sky = mesh(
    w.scene,
    new T.SphereGeometry(510, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        clock,
        dir: { value: i === 0 ? v(-0.81, 0.264, -1).normalize() : dir },
        topColor: { value: new T.Color([0x485679, 0x101d41, 0x0962ae][i]) },
        horizon: { value: new T.Color(haze) },
        cloud: { value: new T.Color([0x847879, 0x415170, 0xfffefa][i]) },
      },
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
      fragmentShader: `varying vec3 ray;uniform vec3 dir,topColor,horizon,cloud;uniform float clock;
  ${noise}
  void main(){
   vec3 d=normalize(ray);float h=max(0.,d.y);
   vec2 p=d.xz/(h+.08)*1.16+clock*.009;
   float a=fb(p+fb(p*.61));
   vec3 base=mix(horizon,topColor,smoothstep(-.01,.49,h));
   vec3 c=mix(base,cloud*(.57+fb(p*2.)),smoothstep(.42,.68,a)*smoothstep(.0,.14,h));
   float sun=length(d-dir);
   c+=vec3(1.,.61,.24)*(.46*exp(-sun*3.)+1.4*exp(-sun*11.)+1.8*(1.-smoothstep(.037,.042,sun)));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  w.frames.push((t) => (clock.value = t))
}
export function ocean(w: World) {
  const pacific = w.index === 2,
    size = pacific ? 720 : 300
  const surface = new T.PlaneGeometry(size, size, 240, 240).rotateX(-pi / 2)
  const time = { value: 0 }
  mesh(
    w.scene,
    surface,
    new T.ShaderMaterial({
      uniforms: {
        time,
        amplitude: { value: pacific ? 0.45 : 0.145 },
        beach: { value: pacific ? 0 : 1 },
        deep: { value: new T.Color(pacific ? 0x075085 : 0x2d4d56) },
        light: { value: new T.Color(pacific ? 0x22a5b5 : 0xa0b3af) },
        fogColor: { value: w.scene.fog!.color },
      },
      vertexShader: `varying vec3 p;uniform float time,amplitude;
 void main(){p=position;float a=p.x*.54+p.z*.31;
 p.y=amplitude*(sin(p.z*1.1+time*2.+sin(a))+.45*sin(a*2.-time)+.62*cos(a+time*.74));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p;uniform float beach,time,amplitude;uniform vec3 deep,light,fogColor;
 ${noise}
 void main(){
 vec3 eye=cameraPosition-p;float dist=length(eye);vec3 d=normalize(eye);
 vec3 norm=normalize(cross(dFdx(p),dFdy(p)));
 float k=n(p.xz*vec2(.63,1.93)+vec2(-time*.6,time));
 norm=normalize(norm+vec3(0.,0.,.22*(k-.5)));
 vec3 ref=reflect(-d,norm);
 vec3 water=mix(deep,light,clamp(.24+.32*p.y/amplitude+k*.23,.0,.88));
 water=mix(water,fogColor,pow(1.-max(0.,d.y),4.)*.42);
 float foam=smoothstep(1.61,2.1,p.y/amplitude+k*.76);
 foam+=beach*(1.-smoothstep(.0,2.6,abs(p.z-8.-2.*k+sin(time))))*(.25+k);
 water=mix(water,vec3(.93,.97,1.),clamp(foam,0.,1.));
 water+=vec3(1.,.88,.68)*(pow(max(dot(ref,normalize(vec3(-.65,.35,-1.))),0.),90.)+.45*smoothstep(.88,.98,k));
 gl_FragColor=vec4(mix(water,fogColor,1.-exp(-pow(dist*mix(.005,.014,beach),2.))),1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  w.frames.push((t) => (time.value = t))
}
// Instanced, time-addressable particle fields.
export function particles(
  w: World,
  count: number,
  color: number,
  fn: (j: number, t: number, o: T.Object3D) => void,
  parent: T.Object3D = w.scene,
  lit = false,
) {
  const m = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    lit ? new T.MeshLambertMaterial({ color, flatShading: true }) : new T.MeshBasicMaterial({ color }),
    count,
  )
  const o = new T.Object3D()
  m.frustumCulled = false
  parent.add(m)
  w.frames.push((t) => {
    for (let j = 0; j < count; j++) {
      fn(j, t, o)
      o.updateMatrix()
      m.setMatrixAt(j, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return m
}
const haloTexture = (() => {
  const data = new Uint8Array(64 * 64 * 4)
  for (let j = 0; j < 4096; j++) {
    const r = Math.hypot((j % 64) - 31.5, Math.floor(j / 64) - 31.5) / 32
    data.set([255, 255, 255, 255 * clamp(1 - r) ** 2.8], j * 4)
  }
  const tex = new T.DataTexture(data, 64, 64)
  tex.needsUpdate = true
  return tex
})()
export function halo(parent: T.Object3D, size: number, y: number, color = 0xff7516) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: haloTexture,
      blending: T.AdditiveBlending,
      color,
      depthWrite: false,
      transparent: true,
    }),
  )
  sprite.scale.setScalar(size)
  sprite.position.y = y
  parent.add(sprite)
  return sprite
}
export function plume(
  w: World,
  x: number,
  y: number,
  z: number,
  s: number,
  fire = true,
  parent: T.Object3D = w.scene,
  start = -20,
) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(s)
  for (let k = 0; k < 2; k++) {
    particles(
      w,
      21,
      k ? 0x494244 : 0x29292b,
      (j, t, o) => {
        const u = (t * 0.078 + j / 21 + k * 0.043) % 1
        const r = (0.36 + u * 2.6) * clamp(5 - u * 5) * clamp((t - start - u * 12) * 2)
        o.position.set(6 * u * u + sin(j * 65 + k) * r * 0.58, 12 * u, sin(j * 12 + k) * r * 0.55)
        o.rotation.set(u, j, u * 4)
        o.scale.setScalar(r)
      },
      g,
      true,
    )
  }
  if (!fire) return
  for (let k = 0; k < 2; k++) {
    particles(
      w,
      22,
      k ? 0xffd258 : 0xff5514,
      (j, t, o) => {
        const u = (t * (0.6 + 0.15 * sin(j)) + j / 22) % 1
        const r = (1 - u) * (0.56 - 0.18 * k) * clamp((t - start) * 4)
        o.position.set(sin(72 * j) * 0.62 + u * 0.42, u * (3.5 - k), cos(43 * j) * 0.64)
        o.scale.set(r, r * 1.9, r)
      },
      g,
    )
  }
  particles(
    w,
    50,
    0xffb22e,
    (j, t, o) => {
      const u = (t * 0.34 + j / 50) % 1
      o.position.set(sin(j * 37) + u * 3, u * 6, cos(j * 26) * 1.52)
      o.scale.setScalar(0.036 * clamp(t - start))
    },
    g,
  )
  const flame = halo(g, 9, 1.3)
  w.frames.push(
    (t) =>
      (flame.material.opacity =
        (w.index === 2 ? 0.55 : 1) * clamp((t - start) * 3) * (0.83 + 0.23 * sin(t * 14))),
  )
  const lamp = new T.PointLight(0xff691b, 10, 7 * s)
  lamp.position.y = 1.2
  g.add(lamp)
  w.frames.push((t) => (lamp.intensity = s * s * clamp((t - start) * 3) * (54 + 11 * sin(t * 24))))
}
export function splash(
  w: World,
  x: number,
  z: number,
  size: number,
  delay: number,
  period = 8,
  parent: T.Object3D = w.scene,
) {
  particles(
    w,
    55,
    0xbfd5dd,
    (j, t, o) => {
      const u = ((t - delay) % period) / 2
      const a = sin(j * 543) * 0.5 + 0.5
      o.position.set(
        x + size * cos(j) * a * u * 1.5,
        size * Math.max(0, (3 - a * 2) * u * 4 * (1 - u)),
        z + size * sin(j) * u * a * 1.5,
      )
      const r = u > 0 && u < 1 ? size * (1 - u) * (0.068 + 0.054 * sin(j * 93)) : 0
      o.scale.set(r, r * 2.14, r)
    },
    parent,
  )
}
export function tracer(
  w: World,
  from: Point,
  to: Point,
  period: number,
  offset: number,
  parent: T.Object3D = w.scene,
) {
  const m = mesh(
    parent,
    new T.BoxGeometry(0.045, 0.045, 1.35),
    new T.MeshBasicMaterial({ color: 0xffbb58 }),
  )
  const a = v(...from),
    b = v(...to)
  m.position.copy(a)
  m.lookAt(b)
  const flash = glow(parent, 0xffe3a1, ...from, 0.4)
  w.frames.push((t) => {
    const u = (t + offset) % period
    m.visible = u < 0.48
    flash.setScalar(u < 0.14 ? 0.32 + sin(80 * u) * 0.16 : 0)
    m.position.lerpVectors(a, b, clamp(u / 0.48))
    m.position.y += sin((u / 0.48) * pi) * 0.68
  })
}
