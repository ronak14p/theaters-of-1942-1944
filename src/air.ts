import * as T from 'three'
import { film } from './textures'
import { World, mesh, v, sin, cos, pi, group } from './kit'
import { age } from './events'
import { clamp, Point } from './story'
const noise = `
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float n(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float fb(vec2 p){return n(p)*.53+n(p*2.24)*.26+n(p*5.13)*.14+n(p*11.4)*.07;}`
export { atmosphere, ocean } from './environment'
// Instanced, time-addressable particle fields.
export function particles(
  w: World,
  count: number,
  color: number,
  fn: (j: number, t: number, o: T.Object3D) => void,
  parent: T.Object3D = w.scene,
  snow = false,
) {
  const m = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        tint: { value: new T.Color(color).multiplyScalar(snow ? 1.28 : 5.4) },
        sprite: { value: film(snow ? 'smoke' : 'ember') },
        size: { value: snow ? 2.8 : 6.9 },
      },
      vertexShader: `
      varying vec2 tex; varying float opacity;
      uniform float size;
      void main(){
        vec4 mv=modelViewMatrix*instanceMatrix[3];
        float r=length((modelViewMatrix*instanceMatrix[0]).xyz);
        float fade=smoothstep(.45,2.52,-mv.z);
        mv.xy+=position.xy*min(size*r,-.0094*mv.z)*fade;
        opacity=fade*(.77+.22*sin(float(gl_InstanceID)*23.018));
        tex=uv;
        gl_Position=projectionMatrix*mv;
      }`,
      fragmentShader: `
      uniform sampler2D sprite; uniform vec3 tint;
      varying vec2 tex; varying float opacity;
      void main(){
        gl_FragColor=vec4(tint,opacity*texture2D(sprite,tex).a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
    count,
  )
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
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
export function halo(parent: T.Object3D, size: number, y: number, color = 0xff7516) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: film('flare'),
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
export function puff(parent: T.Object3D, color: number) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({ map: film('smoke'), transparent: true, depthWrite: false, color }),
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
      map: { value: film('smoke') },
      start: { value: start },
      winter: { value: Number(w.index === 1) },
      fire: { value: Number(fire) },
      dawn: { value: Number(w.index === 0) },
    },
    vertexShader: `uniform float clock,dawn,winter,fire;
 varying vec2 sampleUV; varying float u,seed,visibility;
 void main(){
 seed=float(gl_InstanceID);u=fract(seed/29.+clock*.082);
 float size=(2.14+u*(7.85-2.9*dawn))*(1.+.14*sin(seed*14.));
 float drift=(winter>.5?-1.:1.)*((6.+4.*dawn)*u*u+u*1.33);
 vec3 center=vec3(drift+sin(seed*11.+u*6.)*size*.16,12.83*u+.65,cos(seed*35.)*size*.19);
 vec4 mv=modelViewMatrix*vec4(center,1.);
 float a=seed*2.4+u*1.8;
 // Let the camera pass through a wind column. A billboard wider than
 // the lens would otherwise turn an entire shot opaque in a single frame.
 float span=size*length(modelMatrix[0].xyz);
 visibility=smoothstep(.76,1.72,-mv.z/span);
 // Near the landing party, fade the overlapping cold puffs as a column.
 // Leave distant smoke and the brighter oil fires at full strength.
 visibility*=mix(1.,smoothstep(7.5,15.,-mv.z),dawn*(1.-fire));
 mv.xy+=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy*span;
 gl_Position=projectionMatrix*mv;sampleUV=uv;
 }`,
    fragmentShader: `uniform sampler2D map; uniform float clock,start,winter,fire,dawn;
 varying vec2 sampleUV;varying float u,seed,visibility;
 void main(){
 vec4 f=texture2D(map,sampleUV);
 vec3 c=mix(vec3(.009,.011,.013),vec3(.062,.079,.115),winter);
 c=mix(c,mix(vec3(.32,.36,.39),vec3(.38,.356,.34),dawn),u*u*(.38+.25*cos(seed*4.)));
 c+=vec3(1.1,.21,.034)*fire*exp(-u*12.);
 float alpha=clamp((clock-start-u*12.)*2.,0.,1.)*min(1.,(1.-u)*2.4)*(.92-.17*u);
 gl_FragColor=vec4(c*f.rgb,alpha*f.a*visibility);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const smoke = new T.InstancedMesh(new T.PlaneGeometry(), shader, 29)
  smoke.frustumCulled = false
  smoke.renderOrder = 1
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
    f.renderOrder = 2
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
    false,
  )
  const flame = halo(g, 9, 1.3)
  flame.renderOrder = 3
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
// A layered ballistic spray. A short dense core gives way to divergent ribbons,
// isolated droplets and then a low wind-blown cloud, all in the same draw.
export function eruption(parent: T.Object3D) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      phase: { value: 0 },
      spray: { value: film('spray') },
      mist: { value: film('smoke') },
      water: { value: 1 },
      tint: { value: new T.Color(0xe4f5fc) },
    },
    vertexShader: `
      varying vec2 tex;varying float alpha,streak,shade,aboveBase;
      uniform float phase, water;
      float hash(float n){return fract(sin(n*9.773+5.83)*3259.238);}
      void main(){
        float id=float(gl_InstanceID);
        // Land bursts use dust and mist only. Skip the drop IDs entirely.
        if(water<.5 && id>=19.)id+=159.;
        float a=id*2.39996, rand=hash(id), radius=hash(id+74.);
        float height=mix(1.17,3.58,1.-radius)*(.65+rand*.61);
        float u=clamp(phase*(1.+radius*.86)-rand*.07,.0,1.);
        float plume=sin(u*3.14159);
        float width=(.4+1.2*radius)*u;
        float reach=width*1.49;
        float drop=step(19.,id);
        float vapor=step(178.,id);
        streak=(1.-drop)*water;
        vec3 loc=vec3(cos(a)*reach,plume*height*(.71+drop*.35),sin(a)*reach);
        loc.y*=mix(.95,.59,vapor);
        loc.y+=vapor*(rand-.5)*plume;
        loc.xz*=mix(.61,1.38,drop);
        loc.xz*=mix(1.,.48,vapor);
        loc.x+=.59*u*u;
        vec4 mv=modelViewMatrix*vec4(loc,1.);
        float scale=length(modelMatrix[0].xyz);
        float tilt=.21*radius*cos(a)*(1.-vapor)+vapor*(a+u);
        vec2 size=vec2(.42+.47*rand,1.3+height*.6);
        size=mix(size,vec2(.016,.083)*(.26+1.15*rand),drop);
        size=mix(size,vec2(.92+u*1.22),vapor);
        size=mix(size,vec2(1.+.87*u,1.24+u)*(.51+.81*radius),1.-water);
        if(streak>.5){
          // Pin the root of every jet to the impact point. At the top the
          // jet blossoms into mist, with detached drops above it.
          vec4 foot=modelViewMatrix*vec4(loc.x*.27,-.06,loc.z*.27,1.);
          mv=mix(foot,mv,uv.y*1.45);
          mv.x+=scale*position.x*size.x*(.76+.49*uv.y)*min(1.,3.*plume);
        }else{
          mv.xy+=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*position.xy*size*scale*min(1.,plume*3.);
        }
        tex=uv;
        alpha=(.44+.57*rand)*min(1.,plume*1.93)*(1.-.46*vapor)*smoothstep(.27,2.,-mv.z);
        if(water<.5)alpha*=.9+.76*plume;
        // Fade the foot of each tilted vapor sheet into the spray. Its
        // lower edge can otherwise slice a straight line into a swell.
        aboveBase=dot(mv.xyz-modelViewMatrix[3].xyz,viewMatrix[1].xyz)/scale;
        shade=.51+.51*rand+.13*plume;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform sampler2D spray,mist;
      varying vec2 tex;varying float alpha,streak,shade,aboveBase;
      void main(){
        vec4 f=streak>.5?texture2D(spray,tex):texture2D(mist,tex);
        float edge=mix(smoothstep(-.045,.28,aboveBase),1.,streak);
        gl_FragColor=vec4(f.rgb*tint*shade,f.a*alpha*edge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const burst = new T.InstancedMesh(new T.PlaneGeometry(), material, 204)
  burst.frustumCulled = false
  burst.visible = false
  parent.add(burst)
  return burst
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
  const origin = group(parent, x, 0, z)
  const cue = w.cue('blast', origin, period, -delay)
  const spray = eruption(origin)
  const foam = mesh(
    origin,
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: film('foam'),
      transparent: true,
      depthWrite: false,
      color: 0xe3f4f8,
    }),
    0,
    0.114,
    0,
  )
  foam.rotation.x = -pi / 2
  spray.scale.setScalar(size)
  w.frames.push((t) => {
    const u = t < delay ? -1 : age(t, cue) / 2.28
    spray.material.uniforms.phase.value = u
    spray.visible = u > 0 && u < 1
    foam.visible = u > 0 && u < 1.39
    foam.scale.setScalar(size * (1 + u * 3.4))
    foam.material.opacity = clamp(1.2 - u)
  })
}

export function tracer(
  w: World,
  from: Point | T.Object3D,
  to: Point,
  period: number,
  offset: number,
  parent: T.Object3D = w.scene,
) {
  const a = Array.isArray(from) ? v(...from) : v(0, 0, 0),
    b = v(...to)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      path: { value: b.clone().sub(a).normalize() },
      width: { value: w.index === 2 ? 0.23 : 0.114 },
    },
    vertexShader: `
      uniform vec3 path;
      uniform float width;
      varying vec2 tex;
      void main(){
        vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
        vec3 forward=mat3(modelViewMatrix)*path;
        vec2 side=normalize(vec2(-forward.y,forward.x)+.00001);
        mv.xyz+=forward*position.y*width*14.;
        mv.xy+=side*position.x*width*(1.+max(.0,-mv.z)*.018);
        tex=uv;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec2 tex;
      void main(){
        float d=abs(tex.x*2.-1.);
        float hot=exp(-11.*d);
        float falloff=sin(tex.y*3.14159)*(.37+.63*tex.y);
        gl_FragColor=vec4(mix(vec3(3.6,.67,.08),vec3(10.,7.,2.),hot),falloff*(exp(-4.*d)+hot));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const m = mesh(parent, new T.PlaneGeometry(), mat)
  const flash = halo(parent, 2, 0, 0xffdf8e)
  flash.position.copy(a)
  flash.material.map = film('blast')
  const cue = w.cue('gun', flash, period, offset)
  w.frames.push((t) => {
    const u = age(t, cue)
    if (!Array.isArray(from)) {
      parent.worldToLocal(from.getWorldPosition(a))
      flash.position.copy(a)
    }
    m.visible = u < 0.48
    flash.visible = u < 0.14
    flash.scale.setScalar((2.24 + sin(80 * u) * 0.76) * (Array.isArray(from) ? 1 : 0.53))
    m.position.lerpVectors(a, b, clamp(u / 0.48))
    m.position.y += sin((u / 0.48) * pi) * 0.68
    mat.uniforms.path.value.subVectors(b, a)
    mat.uniforms.path.value.y += cos((u / 0.48) * pi) * 0.68 * pi
    mat.uniforms.path.value.normalize()
  })
}

// Keep all the charcoal lobes in one instanced draw and render a brief hot
// diffraction pattern through the center. Each burst still owns its audio cue.
export function flak(w: World) {
  const cells = 24,
    layers = 7
  const field = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { smoke: { value: film('smoke') }, flash: { value: film('blast') } },
      vertexShader: `
      varying vec2 tex; varying float opacity,hot;
      void main(){
        vec4 p=viewMatrix*instanceMatrix[3];
        mat2 basis=mat2(instanceMatrix[0].xy,instanceMatrix[1].xy);
        p.xy+=basis*position.xy;
        gl_Position=projectionMatrix*p;
        tex=uv;opacity=instanceMatrix[2].z;hot=instanceMatrix[2].x;
      }`,
      fragmentShader: `
      varying vec2 tex; varying float opacity,hot;
      uniform sampler2D smoke,flash;
      void main(){
        vec4 density=hot>.5?texture2D(flash,tex):texture2D(smoke,tex);
        vec3 c=hot>.5?mix(vec3(4.7,.38,.042),vec3(12.,8.,2.6),density.a):vec3(.032,.034,.042)*(.3+1.25*density.r);
        gl_FragColor=vec4(c,clamp(opacity*density.a,0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
    cells * layers,
  )
  field.frustumCulled = false
  field.instanceMatrix.setUsage(T.DynamicDrawUsage)
  w.scene.add(field)
  const matrix = new T.Matrix4()
  for (let i = 0; i < cells; i++) {
    // Leave a corridor beside the lead cockpit on its low pass.
    const x = w.rand() * 116 - 61 - (i === 8 ? 2.65 : 0),
      z = w.rand() * 107 - 79,
      y = w.rand() * 24 + 14
    const cloud = group(w.scene, x, y, z)
    const cue = w.cue('flak', cloud, 1 / 0.15, (i * 0.347) / 0.15)
    w.frames.push((t) => {
      const u = age(t, cue) * 0.15
      cloud.position.set(x + u * u * 3, y + u * 4, z)
      const growth = (0.85 + (i % 3) * 0.34) * (0.37 + clamp(u * 6) * 0.66 + u * 0.49)
      for (let k = 0; k < layers; k++) {
        const hot = k === layers - 1,
          angle = k * 2.38 + i * 11.6
        const spread = hot ? 0 : growth * (0.52 + 0.71 * sin(i + k * 33))
        const size = hot ? 8.1 : (2.38 + 1.35 * cos(k * 8.7)) * growth
        const a = angle + u * 1.42,
          c = cos(a) * size,
          s = sin(a) * size
        const opacity = hot ? clamp(1 - u * 10.3) * 1.86 : 0.93 * clamp(22 * u) * clamp(1.8 - 1.8 * u)
        matrix.set(
          c,
          -s,
          hot ? 1 : 0,
          cloud.position.x + spread * cos(angle),
          s,
          c,
          0,
          cloud.position.y + spread * sin(angle),
          0,
          0,
          opacity,
          z + spread * sin(k),
          0,
          0,
          0,
          1,
        )
        field.setMatrixAt(i * layers + k, matrix)
      }
    })
  }
  w.after.push(() => (field.instanceMatrix.needsUpdate = true))
}
