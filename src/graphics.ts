import * as T from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { World, v } from './kit'
import { clamp } from './story'

export function pipeline(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.info.autoReset = false
  const capable = renderer.extensions.has('EXT_color_buffer_float')
  const skyMaps = new Map<World, T.WebGLRenderTarget>()
  const pmrem = new T.PMREMGenerator(renderer)
  const composer = new EffectComposer(
    renderer,
    new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 2 }),
  )
  const scene = new RenderPass(new T.Scene(), camera)
  // UnrealBloomPass downsamples its bright pass to half resolution internally.
  const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.32, 0.32, 1)
  const output = new OutputPass()
  for (const pass of [scene, bloom, output]) composer.addPass(pass)
  const pivot = v(0, 0, 0)
  let low = innerWidth <= 680 || !capable
  function resize() {
    const { width, height } = renderer.domElement
    composer.setSize(low ? 1 : width, low ? 1 : height)
  }
  function configure(w: World) {
    if (!skyMaps.has(w) && capable) {
      const source = new T.Scene()
      source.add(w.sky.clone())
      const map = pmrem.fromScene(source, 0, 0.1, 750, { size: 64 })
      skyMaps.set(w, map)
      w.scene.environment = map.texture
      w.scene.environmentIntensity = 0.36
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
        composer.render()
      }
      renderer.domElement.dataset.calls = String(renderer.info.render.calls)
    },
    dispose() {
      for (const map of skyMaps.values()) map.dispose()
      pmrem.dispose()
      bloom.dispose()
      output.dispose()
      composer.dispose()
    },
  }
}
