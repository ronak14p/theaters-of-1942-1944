import * as T from 'three'
import { World, mesh, v, sin, cos, pi, group, random } from './kit'
import { age } from './events'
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
  const haze = [0xfac28e, 0x7998c2, 0xa3d5ec][i]
  w.scene.fog = new T.FogExp2(haze, [0.0108, 0.019, 0.0039][i])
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
        [-0.81, 0.273, -1],
        [0.3, 0.76, -1],
        [-0.78, 0.8, 0.33],
      ] as Point[]
    )[i],
  ).normalize()
  w.sun = sun
  w.lightDirection.copy(dir)
  w.scene.add(sun.target)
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

        dir: { value: dir },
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
   c+=vec3(1.,.62,.27)*(.38*exp(-sun*3.)+1.28*exp(-sun*11.));
   c=mix(c,vec3(5.6,3.4,1.29),1.-smoothstep(.032,.037,sun));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
 #include <colorspace_fragment>
  }`,
    }),
  )
  w.sky = sky
  sky.frustumCulled = false
  sky.renderOrder = -10
  w.frames.push((t) => (clock.value = t))
}
export function ocean(w: World) {
  const pacific = w.index === 2,
    size = pacific ? 720 : 300
  const surface = new T.PlaneGeometry(size, size, 240, 240).rotateX(-pi / 2)
  const time = { value: 0 }
  const waterMesh = mesh(
    w.scene,
    surface,
    new T.ShaderMaterial({
      transparent: !pacific,
      depthWrite: pacific,
      uniforms: {
        time,
        dir: { value: w.lightDirection },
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
      fragmentShader: `varying vec3 p;uniform float beach,time,amplitude;uniform vec3 deep,light,fogColor,dir;
 ${noise}
 void main(){
 vec3 eye=cameraPosition-p;float dist=length(eye);vec3 d=normalize(eye);
 vec3 norm=normalize(cross(dFdx(p),dFdy(p)));
 float k=n(p.xz*vec2(.63,1.93)+vec2(-time*.6,time));
 float waves=n(p.xz*.34+vec2(-time*.13,time*.23));
 vec3 ripple=vec3(.16*(waves-.5),1.,.23*(k-.5));
 norm=normalize(mix(norm,ripple,mix(.61,.27,beach)));
 vec3 ref=reflect(-d,norm);
 vec3 water=mix(deep,light,clamp(.24+.32*p.y/amplitude+k*.23,.0,.88));
 water=mix(water,fogColor,pow(1.-max(0.,d.y),4.)*.42);
 float foam=smoothstep(1.63,2.29,p.y/amplitude+k*.65)*.75;
 float alpha=1.;
 if(beach>.5){
   // Same planar beach profile as the height field. Fade before the depth test cuts off.
   float depth=p.y-(9.-p.z)*.095;
   float edge=depth+.054*(waves-.5);
   alpha=smoothstep(.0,.16,depth);
   float lace=fb(p.xz*vec2(1.8,3.7)+vec2(.1,time*.48));
   float swash=1.-smoothstep(.065,.34,edge+.09*sin(p.x*1.5+time)*lace);
   foam+=swash*(.32+.57*smoothstep(.31,.67,lace));
   foam+=.27*(1.-smoothstep(.02,.11,abs(edge-.21-.1*waves)))*lace;
 }
 water=mix(water,vec3(.86,.94,.97),clamp(foam,0.,1.));
 float sun=max(dot(ref,dir),0.);
 float spec=2.1*pow(sun,36.)+.13*smoothstep(.72,.98,k)*waves;
 water+=vec3(1.,.88,.68)*spec*(1.-smoothstep(50.,145.,dist));
 gl_FragColor=vec4(mix(water,fogColor,1.-exp(-pow(dist*mix(.0039,.0108,beach),2.))),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  )
  waterMesh.renderOrder = -2
  if (!pacific) {
    for (let i = 0; i < 19; i++) {
      const mist = puff(w.scene, 0xe9ede3)
      mist.scale.set(6.7, 1.24, 1)
      w.frames.push((t) => {
        mist.position.set((i - 9) * 3.5 + sin(t * 0.55 + i), 0.25, 9.7 + 1.3 * sin(i * 18 + t * 0.85))
        mist.material.opacity = 0.18 + 0.07 * sin(t + i * 7)
      })
    }
  }
  w.frames.push((t) => (time.value = t))
}
// Instanced, time-addressable particle fields.
export function particles(
  w: World,
  count: number,
  color: number,
  fn: (j: number, t: number, o: T.Object3D) => void,
  parent: T.Object3D = w.scene,
  fine = false,
) {
  const m = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ color, transparent: fine, depthWrite: !fine }),
    count,
  )
  // Windblown snow and embers fade near the lens. Limit angular size as well
  // so an off-axis flake just outside the fade cannot fill the foreground.
  if (fine)
    m.material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float visibility;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      vec3 centerView = (modelViewMatrix * instanceMatrix[3]).xyz;
      float radius=length((modelViewMatrix * instanceMatrix[0]).xyz);
      visibility=smoothstep(.35,2.5,length(centerView));
      transformed *= visibility*clamp(-.0036*centerView.z/max(radius,.00001),0.,1.);
    `,
        )
      shader.fragmentShader =
        'varying float visibility;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      diffuseColor.a*=visibility;
    `,
        )
    }
  const o = new T.Object3D()
  w.fields.push(m)
  m.userData.capacity = count
  m.frustumCulled = false
  parent.add(m)
  w.frames.push((t) => {
    for (let j = 0; j < m.count; j++) {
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
    data.set([255, 255, 255, 255 * clamp(1 - r * r) ** 8], j * 4)
  }
  const tex = new T.DataTexture(data, 64, 64)
  tex.magFilter = tex.minFilter = T.LinearFilter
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
  sprite.material.color.multiplyScalar(3.2)
  sprite.scale.setScalar(size)
  sprite.position.y = y
  parent.add(sprite)
  return sprite
}
// A seeded, multi-octave density field gives each rotating layer a feathered edge.
const billowMap = (() => {
  const rng = random(217)
  const density = new Float32Array(128 * 128)
  for (const cells of [4, 8, 16, 32, 64]) {
    const stride = cells + 1
    const field = Float32Array.from({ length: stride * stride }, () => rng() - 0.5)
    for (let i = 0; i < density.length; i++) {
      const x = ((i % 128) * cells) / 128,
        y = (Math.floor(i / 128) * cells) / 128
      const a = Math.floor(x) + Math.floor(y) * stride
      const u = x % 1,
        v = y % 1
      density[i] +=
        ((field[a] * (1 - u) + field[a + 1] * u) * (1 - v) +
          (field[a + stride] * (1 - u) + field[a + stride + 1] * u) * v) *
        Math.sqrt(4 / cells)
    }
  }
  const bytes = new Uint8Array(density.length * 4)
  for (let i = 0; i < density.length; i++) {
    const x = ((i % 128) - 63.5) / 64,
      y = (Math.floor(i / 128) - 63.5) / 64
    const r = Math.hypot(x, y)
    const a = clamp((0.92 - r + density[i] * 0.36) * 1.7) * clamp(4 * (1 - r))
    const c = 255 * clamp(0.88 + 0.21 * density[i])
    bytes.set([c, c, c, 255 * a * clamp(0.87 + density[i] * 0.56)], 4 * i)
  }
  const tex = new T.DataTexture(bytes, 128, 128)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
})()
export function puff(parent: T.Object3D, color: number) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({ map: billowMap, transparent: true, depthWrite: false, color }),
  )
  parent.add(sprite)
  return sprite
}
// Each plume is one draw. View-facing quads rise along a bent wind column.
function windSmoke(w: World, g: T.Group, start: number, fire: boolean) {
  const clock = { value: 0 }
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      clock,
      map: { value: billowMap },
      start: { value: start },
      winter: { value: Number(w.index === 1) },
      fire: { value: Number(fire) },
      dawn: { value: Number(w.index === 0) },
    },
    vertexShader: `uniform float clock,dawn;
 varying vec2 sampleUV; varying float u,seed;
 void main(){
 seed=float(gl_InstanceID);u=fract(seed/19.+clock*.082);
 float size=(1.7+u*(6.8-2.2*dawn))*(1.+.14*sin(seed*14.));
 float drift=(6.+4.*dawn)*u*u+u*1.33;
 vec3 center=vec3(drift+sin(seed*11.+u*6.)*size*.16,11.*u+.65,cos(seed*35.)*size*.19);
 vec4 mv=modelViewMatrix*vec4(center,1.);
 float a=seed*2.4+u*1.8;
 mv.xy+=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy*size*length(modelMatrix[0].xyz);
 gl_Position=projectionMatrix*mv;sampleUV=uv;
 }`,
    fragmentShader: `uniform sampler2D map; uniform float clock,start,winter,fire,dawn;
 varying vec2 sampleUV;varying float u,seed;
 void main(){
 vec4 f=texture2D(map,sampleUV);
 vec3 c=mix(vec3(.022,.021,.025),vec3(.062,.079,.115),winter);
 c=mix(c,mix(vec3(.37,.38,.41),vec3(.68,.39,.2),dawn),u*u*(.38+.25*cos(seed*4.)));
 c+=vec3(1.1,.21,.034)*fire*exp(-u*12.);
 float alpha=clamp((clock-start-u*12.)*2.,0.,1.)*min(1.,(1.-u)*2.4)*(.91-.29*u);
 gl_FragColor=vec4(c*f.rgb,alpha*f.a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const smoke = new T.InstancedMesh(new T.PlaneGeometry(), shader, 19)
  smoke.frustumCulled = false
  g.add(smoke)
  w.frames.push((t) => {
    clock.value = t
    smoke.visible = t > start
  })
}
function flames(w: World, g: T.Group, start: number) {
  const clock = { value: 0 }
  for (let j = 0; j < 3; j++) {
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock, seed: { value: j * 17 } },
      vertexShader: `varying vec2 p;
 void main(){p=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
 mv.xy+=position.xy*vec2(2.2,3.7)*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `varying vec2 p;uniform float clock,seed;
 ${noise}
 void main(){
 vec2 q=p*vec2(3.,4.)+vec2(seed,-clock*3.4);
 float a=fb(q+fb(q*1.26));
 float heat=(a-.36)*1.42+.7-p.y*.92-abs(p.x-.5+.19*(a-.5))*1.8;
 vec3 c=mix(vec3(2.8,.13,.006),vec3(6.,3.5,.52),smoothstep(.19,.87,heat));
 gl_FragColor=vec4(c,smoothstep(.06,.29,heat)*smoothstep(.0,.1,p.y)*(1.-smoothstep(.78,1.,p.y)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    })
    const f = mesh(g, new T.PlaneGeometry(), mat, (j - 1) * 0.57, 1.55, sin(j * 4) * 0.48)
    f.frustumCulled = false
    w.frames.push((t) => {
      clock.value = t
      f.visible = t >= start
      f.scale.setScalar(0.84 + 0.14 * sin(t * 6 + j))
    })
  }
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
  windSmoke(w, g, start, fire)
  if (!fire) return
  if (start >= 0) w.cue('blast', g, 120, -start)
  flames(w, g, start)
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
    true,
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
  const cue = w.cue('blast', group(parent, x, 0, z), period, -delay)
  particles(
    w,
    115,
    0xbfd5dd,
    (j, t, o) => {
      const u = t < delay ? -1 : age(t, cue) / 2
      const a = sin(j * 543) * 0.5 + 0.5
      o.position.set(
        x + size * cos(j) * a * u * 1.5,
        size * Math.max(0, (3 - a * 2) * u * 4 * (1 - u)),
        z + size * sin(j) * u * a * 1.5,
      )
      const r = u > 0 && u < 1 ? size * (1 - u) * (0.041 + 0.034 * sin(j * 93)) : 0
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
  m.material.color.multiplyScalar(4)
  const flash = halo(parent, 2, 0, 0xffdf8e)
  flash.position.copy(a)
  const cue = w.cue('gun', flash, period, offset)
  w.frames.push((t) => {
    const u = age(t, cue)
    m.visible = u < 0.48
    flash.visible = u < 0.14
    flash.scale.setScalar(1.85 + sin(80 * u) * 0.54)
    m.position.lerpVectors(a, b, clamp(u / 0.48))
    m.position.y += sin((u / 0.48) * pi) * 0.68
  })
}
