import * as T from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { World, v } from './kit'
import { clamp } from './story'

export function pipeline(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.025
  renderer.info.autoReset = false
  const capable = renderer.extensions.has('EXT_color_buffer_float')
  const skyMaps = new Map<World, T.WebGLRenderTarget>()
  const pmrem = new T.PMREMGenerator(renderer)
  const composer = new EffectComposer(
    renderer,
    new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      samples: 2,
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    }),
  )
  const scene = new RenderPass(new T.Scene(), camera)
  // UnrealBloomPass downsamples its bright pass to half resolution internally.
  const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.235, 0.36, 1.14)
  const output = new OutputPass()
  // Reuse the scene depth already resolved by the HD render target. A small
  // view-space hemisphere darkens joints and contacts without another scene pass.
  const lens = new T.Vector4()
  const texel = new T.Vector2()
  const principal = new T.Vector2()
  output.material.uniforms.principal = { value: principal }
  output.material.uniforms.texel = { value: texel }
  output.material.uniforms.lens = { value: lens }
  output.material.uniforms.tDepth = { value: null }
  output.material.fragmentShader = output.material.fragmentShader
    .replace(
      'void main() {',
      `
    uniform highp sampler2D tDepth;
    uniform vec4 lens;
    uniform vec2 texel, principal;
    vec3 surfacePoint(vec2 uv) {
      float depth=texture2D(tDepth,uv).r;
      float z=lens.z*lens.w/(lens.w-depth*(lens.w-lens.z));
      return z*vec3((uv*2.-1.+principal)*lens.xy,-1.);
    }
    float contact(vec2 uv){
      vec3 p=surfacePoint(uv);
      if(p.z < -79.)return 1.;
      // Take the nearer neighbor at silhouettes to suppress dark outlines.
      vec3 r=surfacePoint(uv+vec2(texel.x,0.))-p;
      vec3 l=p-surfacePoint(uv-vec2(texel.x,0.));
      vec3 u=surfacePoint(uv+vec2(0.,texel.y))-p;
      vec3 d=p-surfacePoint(uv-vec2(0.,texel.y));
      vec3 raw=cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d);
      if(dot(raw,raw)<1.e-18)return 1.;
      vec3 N=normalize(raw);
      float radius=clamp(-p.z*.044,.136,1.28);
      vec2 scale=radius/(-2.*p.z*lens.xy);
      float phase=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      vec2 dir=vec2(cos(phase),sin(phase));
      float ao=0.;
      for(int i=0;i<12;i++){
        float f=(float(i)+.72)/12.;
        vec3 dp=surfacePoint(uv+dir*scale*f)-p;
        float d2=dot(dp,dp);
        float facing=max(0.,(dot(dp,N)-radius*.012)*inversesqrt(d2+.000001)-.063);
        ao+=facing*max(0.,1.-d2/(radius*radius));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      return 1.-min(.38,.132*ao)*(1.-smoothstep(21.,79.,-p.z));
    }
    void main() {
  `,
    )
    .replace(
      'gl_FragColor = texture2D( tDiffuse, vUv );',
      `gl_FragColor = texture2D( tDiffuse, vUv );
     vec2 frame=2.*vUv-1.;
     gl_FragColor.rgb*=contact(vUv)*(1.-.22*smoothstep(.23,1.92,dot(frame,frame)));`,
    )
  for (const pass of [scene, bloom, output]) composer.addPass(pass)
  const pivot = v(0, 0, 0)
  let low = innerWidth <= 680 || !capable
  function resize() {
    const { width, height } = renderer.domElement
    texel.set(1 / width, 1 / height)
    composer.setSize(low ? 1 : width, low ? 1 : height)
  }
  function configure(w: World) {
    renderer.toneMappingExposure = [1.1, 1.07, 0.94][w.index]
    if (!skyMaps.has(w) && capable) {
      const source = new T.Scene()
      // Reference the world-owned maps directly. Cloning a ShaderMaterial
      // also clones the large density textures and orphaned GPU handles.
      const dome = new T.Mesh(w.sky.geometry, w.sky.material)
      dome.frustumCulled = false
      source.add(dome)
      const map = pmrem.fromScene(source, 0, 0.1, 750, { size: 64 })
      skyMaps.set(w, map)
      w.scene.environment = map.texture
      w.scene.environmentIntensity = w.index === 1 ? 0.54 : 0.49
    }
    const shadow = w.sun.shadow
    const size = low ? 1024 : 2048
    if (shadow.mapSize.x !== size) {
      shadow.map?.dispose()
      shadow.map = null
      shadow.mapSize.set(size, size)
    }
    for (const field of w.fields) field.count = Math.ceil(field.userData.capacity * (low ? 0.5 : 1))
  }
  return {
    get low() {
      return low
    },
    capable,
    resize,
    configure,
    toggle(w: World) {
      low = !capable || !low
      resize()
      configure(w)
    },
    draw(w: World, target: T.Vector3) {
      const distance = camera.position.distanceTo(target)
      const extent = clamp(distance * 0.72 + 5, w.index === 2 ? 26 : 13, w.index === 2 ? 100 : 42)
      const sun = w.sun
      pivot.copy(target).lerp(camera.position, 0.18)
      sun.target.position.copy(pivot)
      sun.position.copy(pivot).addScaledVector(w.lightDirection, 110)
      Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent })
      sun.shadow.camera.updateProjectionMatrix()
      renderer.info.reset()
      if (low) renderer.render(w.scene, camera)
      else {
        scene.scene = w.scene
        const projection = camera.projectionMatrix.elements
        principal.set(projection[8], projection[9])
        const scale = 1 / projection[5]
        lens.set(camera.aspect * scale, scale, camera.near, camera.far)
        output.material.uniforms.tDepth.value = composer.readBuffer.depthTexture
        composer.render()
      }
      renderer.domElement.dataset.calls = String(renderer.info.render.calls)
    },
    dispose() {
      for (const map of skyMaps.values()) map.dispose()
      skyMaps.clear()
      pmrem.dispose()
      // Three r180 disposes the blur and blend programs, leaving the
      // high-pass shader to the caller.
      bloom.materialHighPassFilter.dispose()
      bloom.dispose()
      output.dispose()
      composer.dispose()
    },
  }
}
