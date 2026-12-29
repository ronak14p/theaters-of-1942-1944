import * as T from 'three'
import { World, mesh, v, pi, cos, sin } from './kit'
import { cumulus, film } from './textures'
import type { Point } from './story'

// Sun, hemisphere, sky and reflected radiance share the same linear palette.
const palettes = [
  {
    direction: [-0.81, 0.292, -1],
    zenith: 0x263956,
    haze: 0x9faeb8,
    cloud: 0x3a4759,
    sun: 0xffd2a1,
    ambient: 0xc7dfef,
    bounce: 0x998571,
    density: 0.0107,
    power: 3.46,
  },
  {
    direction: [0.68, 0.237, -1],
    zenith: 0x192c55,
    haze: 0xa8a5bb,
    cloud: 0x455578,
    sun: 0xffb567,
    ambient: 0xacccff,
    bounce: 0x6376ac,
    density: 0.017,
    power: 3.6,
  },
  {
    direction: [-0.77, 1.06, -0.62],
    zenith: 0x0955a5,
    haze: 0x8ecbec,
    cloud: 0x607b9b,
    sun: 0xffefcf,
    ambient: 0xe4f3ff,
    bounce: 0x6cb6d3,
    density: 0.00281,
    power: 3.02,
  },
]

const skyFragment = `
varying vec3 ray;
uniform vec3 dir,horizon,topColor,cloud,sunlight;
uniform float clock;
uniform sampler2D density,bank;

void main() {
  vec3 d=normalize(ray);
  float h=max(0.,d.y), sun=length(d-dir);
  float glow=exp(-sun*4.8);
  float dusk=exp(-h*5.5);
  vec3 edge=horizon;
  #ifdef WINTER
    edge=mix(horizon,vec3(1.65,.66,.23),.35+.65*glow);
    edge+=vec3(.48,.11,.038)*exp(-abs(h-.14)*16.);
  #endif
  #ifdef NORMANDY
    edge=mix(horizon,vec3(1.28,.918,.658),.27+glow*.73);
  #endif
  #ifdef PACIFIC
    vec3 c=mix(topColor,edge,exp(-8.3*h));
  #else
    vec3 c=mix(topColor,edge,exp(-3.72*h));
  #endif
  c+=sunlight*(.17*exp(-sun*1.48)+.63*glow);
  vec2 wind=vec2(.0017,-.00047)*clock;
  vec2 uv=d.xz/(h+.056);
  float cirrus=texture2D(density,uv*vec2(.059,.146)+wind).r;
  c=mix(c,vec3(1.05,1.1,1.18),.32*smoothstep(.54,.81,cirrus)*smoothstep(.0,.26,h));
  // Integrate a wind-sheared cloud layer from bottom to top. Density sampled
  // toward the sun occludes silver edges and gives the cloud banks volume.
  vec3 scattered=vec3(0.);
  float transmittance=1.;
  for(int i=0;i<7;i++){
    float a=(float(i)+.5)/7.;
    vec2 p=uv*(.074+.049*a)+wind+vec2(.046,-.012)*a;
    vec4 n=texture2D(density,p);
    vec4 q=texture2D(density,p*2.78+vec2(.05,.12)*a-wind*.8);
    float billow=.68*n.r+.217*q.r+.105*n.b+.063*q.g+.027*(q.a-.5);
    float cap=pow(abs(a*2.-1.),2.)*.122;
    #ifdef PACIFIC
      float cover=.569+.053*smoothstep(.13,.56,h);
    #elif defined(WINTER)
      float cover=.534+.064*dusk;
    #else
      float cover=.407+.011*dusk+.112*glow;
    #endif
    float mass=smoothstep(cover+cap-.036,cover+cap+.11,billow);
    float shade=texture2D(density,p+dir.xz*.041).r;
    float lit=clamp(.21+.76*a+2.43*(n.r-shade)+glow*.72,0.,1.);
    float rim=clamp(1.-mass,0.,1.)*(.11+.72*glow);
    #ifdef PACIFIC
      vec3 color=mix(cloud*.93,sunlight*1.87,lit)+rim;
    #elif defined(WINTER)
      vec3 color=mix(cloud*.51,vec3(1.1,.47,.25),lit*dusk*.85)+sunlight*rim*.36;
    #else
      vec3 color=mix(cloud*.56,vec3(.52,.586,.64),lit)+sunlight*rim*(.42+glow);
    #endif
    float opacity=mass*.66;
    scattered+=transmittance*opacity*color;
    transmittance*=1.-opacity;
  }
  float visible=smoothstep(.018,.145,h);
  c=mix(c,c*transmittance+scattered,visible);
  // Unroll the horizon into the baked depth field, then advect its edges
  // independently from the high layer for billowing crests and long shadows.
  float azimuth=atan(d.z,d.x)*.15915494+.115;
  #ifdef PACIFIC
    vec2 lower=vec2(azimuth-clock*.00037,h*2.19);
  #else
    vec2 lower=vec2(azimuth-clock*.00042,h*3.17);
  #endif
  vec4 warp=texture2D(density,lower*vec2(9.,.92)-wind*.69);
  vec4 wisps=texture2D(density,lower*vec2(28.,2.42)+wind);
  vec2 roll=(warp.rg-.5)+.49*(wisps.rg-.5);
  vec4 mass=texture2D(bank,lower+roll*vec2(.013,.14));
  float shade=clamp(mass.r*.64+mass.g*.51+.41*(warp.g-.52)+.23*(wisps.g-.5)-.146,0.,1.);
  float silver=.45*pow(1.-mass.b,2.)+glow;
  #ifdef PACIFIC
    vec3 vapor=mix(cloud*.84,vec3(1.83,1.74,1.62),shade*shade)+sunlight*silver;
  #elif defined(WINTER)
    vec3 vapor=mix(cloud*.89,vec3(.89,.425,.321),shade)+sunlight*silver*.39;
  #else
    vec3 vapor=mix(cloud*.74,vec3(.549,.612,.67),shade)+sunlight*silver*.29;
  #endif
  c=mix(c,vapor,.944*mass.a*smoothstep(.0,.069,h));
  c+=sunlight*(.53+transmittance)*(.97*exp(-sun*10.)+2.8*exp(-sun*37.));
  c=mix(c,sunlight*(5.8+transmittance*4.),1.-smoothstep(.019,.023,sun));
  c=mix(horizon,c,smoothstep(-.032,.053,d.y));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function atmosphere(w: World) {
  const i = w.index,
    p = palettes[i]
  const dir = w.lightDirection.set(...(p.direction as Point)).normalize()
  w.scene.fog = new T.FogExp2(p.haze, p.density)
  w.scene.add(new T.HemisphereLight(p.ambient, p.bounce, i === 1 ? 1.31 : i === 0 ? 1.57 : 1.15))
  const sun = (w.sun = new T.DirectionalLight(p.sun, p.power))
  sun.position.copy(dir).multiplyScalar(110)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 245 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00018
  sun.shadow.normalBias = 0.023
  sun.shadow.radius = 1.65
  const rim = new T.DirectionalLight(
    i === 1 ? 0x93c3ff : 0xffebd3,
    i === 1 ? 0.73 : i === 0 ? 0.91 : 0.58,
  )
  rim.position.set(-dir.x * 5, 2, 5)
  w.scene.add(sun, sun.target, rim)
  const clock = { value: 0 }
  const sky = mesh(
    w.scene,
    new T.SphereGeometry(510, 32, 16),
    new T.ShaderMaterial({
      name: 'Scattering sky',
      side: T.BackSide,
      depthWrite: false,
      defines: { [['NORMANDY', 'WINTER', 'PACIFIC'][i]]: 1 },
      uniforms: {
        clock,
        dir: { value: dir },
        topColor: { value: new T.Color(p.zenith) },
        horizon: { value: w.scene.fog.color },
        cloud: { value: new T.Color(p.cloud) },
        sunlight: { value: sun.color },
        density: { value: film('cloud') },
        bank: { value: cumulus() },
      },
      vertexShader: `varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
      fragmentShader: skyFragment,
    }),
  )
  w.sky = sky
  sky.name = 'Sky'
  sky.frustumCulled = false
  sky.renderOrder = -10
  w.frames.push((t) => (clock.value = t))
}

const waveVertex = `
varying vec3 p,seaNormal;
uniform float clock,swell;

void wave(vec2 direction,float lengthWave,float height,float speed,float phase,inout vec3 dx,inout vec3 dz){
  float k=6.2831853/lengthWave;
  vec2 D=normalize(direction);
  float a=height*swell;
  float angle=k*dot(D,position.xz)+speed*clock+phase;
  float s=sin(angle), c=cos(angle);
  p+=a*vec3(.53*D.x*c,s,.53*D.y*c);
  vec3 slope=a*k*vec3(-.53*D.x*s,c,-.53*D.y*s);
  dx+=D.x*slope;
  dz+=D.y*slope;
}
void main(){
  p=position;
  vec3 dx=vec3(1.,0.,0.),dz=vec3(0.,0.,1.);
  wave(vec2(.11,1.),15.4,.49,1.87,0.,dx,dz);
  wave(vec2(-.51,.82),9.64,.36,2.19,.87,dx,dz);
  wave(vec2(.91,.24),6.78,.213,-2.48,3.41,dx,dz);
  wave(vec2(.17,.93),4.32,.146,2.69,1.39,dx,dz);
  wave(vec2(-.75,.32),3.46,.084,3.39,.57,dx,dz);
  seaNormal=normalize(cross(dz,dx));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

const waveFragment = `
varying vec3 p,seaNormal;
uniform float clock,swell,falloff;
uniform vec3 dir,deep,shoal,haze,sky;
uniform sampler2D current;
uniform vec4 fleet[SHIPS];
uniform vec3 dimension[SHIPS];

void main(){
  vec3 eye=cameraPosition-p;
  float dist=length(eye);
  vec3 V=normalize(eye);
  vec2 wind=vec2(-.017,.036)*clock;
  // Domain warp and rotate the smaller eddies so distant waves never line
  // up in repeated columns, even under the high aircraft camera.
  vec2 advect=texture2D(current,p.xz*.0032+wind*.17).rg-.5;
  vec2 uv=p.xz+advect*vec2(7.1,4.6);
  vec4 a=texture2D(current,mat2(.026,.017,-.012,.067)*uv+wind);
  vec4 b=texture2D(current,mat2(-.058,.044,.037,.119)*uv-wind.yx*.81);
  vec4 c=texture2D(current,mat2(.154,-.092,.048,.367)*p.xz+wind*.91);
  vec2 ripple=(a.rg-.5)*.39+(b.gb-.5)*.164+(c.ba-.5)*.087;
  float detail=1.-.59*smoothstep(60.,251.,dist);
  vec3 N=normalize(seaNormal+vec3(ripple.x,.0,ripple.y)*detail);
  vec3 R=reflect(-V,N);
  float fresnel=.021+.83*pow(1.-clamp(dot(N,V),0.,1.),4.7);
  float crest=p.y/swell;
  float shoaling=clamp(.28+.26*crest+.41*(a.r-.5)+.16*(b.r-.5),.0,.96);
  vec3 water=mix(deep,shoal,shoaling);
  float alpha=1.;
  float foam=smoothstep(.91,1.314,crest+.52*(b.g-.44)+.26*(a.b-.5))*.87;
  float lace=clamp((c.r*.44+c.a*.27+b.r*.47+a.a*.28)-.31,.0,1.);
  #ifdef COAST
    float depth=p.y-(9.-p.z)*.095;
    float edge=depth+.128*(a.g-.5)+.095*(b.r-.48);
    alpha=smoothstep(.0,.091,depth);
    water=mix(shoal,water,smoothstep(.0,1.39,depth));
    float surge=.22+.123*sin(p.x*.618+clock*1.49)+.078*cos(p.x*1.24-clock*.74);
    float lip=1.-smoothstep(.044,.164,abs(edge-surge));
    float swash=(1.-smoothstep(.04,.34,edge))*(.23+lace*.91);
    float breaker=1.-smoothstep(.015,.151,abs(edge-.64-.16*sin(clock*1.6+p.x*.53)));
    foam+=swash+.72*lip*lace+breaker*lace*.61;
  #endif
  vec3 reflected=mix(haze,sky,smoothstep(.0,.88,max(0.,R.y)));
  reflected+=.58*smoothstep(.59,.8,a.g+b.g*.34);
  water=mix(water,reflected,fresnel*.65);
  // Sweep a Kelvin fan from each bow and turbulent wash from each propeller.
  // Evaluating in the displaced surface keeps the ribbons attached to every crest.
  float wash=0.;
  for(int i=0;i<SHIPS;i++){
    vec4 tr=fleet[i];
    vec2 delta=p.xz-tr.xy;
    vec2 q=vec2(dot(delta,vec2(tr.z,-tr.w)),dot(delta,tr.wz));
    float L=dimension[i].x,B=dimension[i].y,power=dimension[i].z;
    float u=q.y/L+.5;
    if(u<-.21||u>2.8||abs(q.x)>B*8.)continue;
    float r=abs(q.x)/B;
    float dock=max(r-1.,abs(u-.5)*3.1-1.48);
    water*=.49+.51*smoothstep(-.28,.61,dock+(b.r-.5)*.7);
    float breakUp=(a.b-.52)*.22+(b.r-.48)*.66+.025*sin(q.y*2.+clock*3.);
    float beam=smoothstep(-.038,.23,u)*.98;
    float white=1.-smoothstep(.03,.293,abs(r-beam+breakUp*.74));
    float bow=smoothstep(-.047,.034,u)*(1.-smoothstep(.02,.94,u))*white;
    float fan=abs(r-beam-max(u-.12,.0)*2.21+breakUp);
    float Vwave=(1.-smoothstep(.008,.19+.32*u,fan))*(1.-smoothstep(.19,1.79,u))*smoothstep(.0,.19,u);
    float aft=max(.0,u-.95);
    float churn=(1.-smoothstep(.07,.73+aft*1.27,r+breakUp))*smoothstep(.84,1.02,u)*(1.-smoothstep(1.,2.71,u));
    float side=1.-smoothstep(.02,.21+.28*aft,abs(r-.72-aft*1.785+breakUp));
    float turbulence=churn*.86+side*smoothstep(.86,1.13,u)*(1.-smoothstep(1.,2.25,u));
    wash+=power*(bow*1.07+Vwave+turbulence)*(.15+lace*1.21);
  }
  float gloss=max(0.,dot(R,dir));
  float glint=pow(gloss,672.)*2.64+pow(gloss,91.)*.143;
  water+=vec3(1.,.91,.74)*glint*(1.-smoothstep(98.,356.,dist));
  water=mix(water,vec3(.12,.58,.67),clamp(wash,.0,.89));
  water=mix(water,vec3(.91,1.06,1.09),clamp(foam+smoothstep(.15,1.,wash)*.79,.0,1.));
  float fog=1.-exp(-pow(dist*falloff,2.));
  fog=mix(fog,1.,smoothstep(257.,480.,dist));
  gl_FragColor=vec4(mix(water,haze,fog),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function ocean(w: World) {
  const pacific = w.index === 2
  const grid = new T.PlaneGeometry(2, 2, 286, 252).rotateX(-pi / 2)
  const points = grid.attributes.position
  // Dense around the fleet and shoreline, sparse where the sea fades into fog.
  const stretch = (u: number) =>
    pacific ? 129 * u + 95 * u ** 3 + 296 * u ** 13 : 44 * u + 27 * u ** 3 + 168 * u ** 11
  for (let i = 0; i < points.count; i++)
    points.setXYZ(i, stretch(points.getX(i)), 0, stretch(points.getZ(i)) + (pacific ? -39 : 23))
  const clock = { value: 0 }
  const count = pacific ? 7 : 5
  const fleet = Array.from({ length: count }, () => new T.Vector4())
  const dimensions = Array.from({ length: count }, () => v(1, 1, 0))
  const water = mesh(
    w.scene,
    grid,
    new T.ShaderMaterial({
      name: 'Gerstner surface',
      defines: pacific ? { SHIPS: count } : { SHIPS: count, COAST: 1 },
      transparent: !pacific,
      depthWrite: pacific,
      uniforms: {
        clock,
        dir: { value: w.lightDirection },
        swell: { value: pacific ? 0.421 : 0.178 },
        deep: { value: new T.Color(pacific ? 0x042748 : 0x183b49) },
        shoal: { value: new T.Color(pacific ? 0x087d96 : 0x688786) },
        sky: { value: new T.Color(palettes[w.index].zenith) },
        haze: { value: w.scene.fog!.color },
        falloff: { value: palettes[w.index].density * 1.05 },
        current: { value: film('wake') },
        fleet: { value: fleet },
        dimension: { value: dimensions },
      },
      vertexShader: waveVertex,
      fragmentShader: waveFragment,
    }),
  )
  water.name = 'Ocean'
  water.renderOrder = -2
  w.frames.push((t) => (clock.value = t))
  w.after.push(() => {
    w.wakes.forEach(({ object, length, beam }, i) => {
      const { position, rotation, userData } = object
      fleet[i].set(position.x, position.z, cos(rotation.y), sin(rotation.y))
      dimensions[i].set(length, beam, userData.wash ?? 1)
    })
  })
}
