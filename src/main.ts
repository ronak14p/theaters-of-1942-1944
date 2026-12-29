import './style.css'
import { startLoop } from './lifecycle'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { height as heightAt } from './height'
import { Sound } from './audio'
import { createWorld } from './world'
import { advance, clamp, phase, phases, shot, stories, switchStory } from './story'
import { v, World } from './kit'
const $ = <E extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<E>(selector)!
const canvas = $<HTMLCanvasElement>('canvas')
const fallback = () => {
  $('main').hidden = false
  $('#hud').hidden = canvas.hidden = true
}
const icons = {
  play: 'M6 3L21 12 6 21Z',
  pause: 'M5 4H10V20H5ZM14 4H19V20H14Z',
  free: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15.5 8.5l-2 5-5 2 2-5Z',
  director: 'M3 6H15V18H3ZM15 10L21 7V17L15 14',
  inspect: 'M3 9V4H8M16 4H21V9M3 15V20H8M16 20H21V15M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sound: 'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19',
  mute: 'M3 9H7L12 5V19L7 15H3ZM16 10L21 15M16 15L21 10',
  hide: 'M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M3 3L21 21',
}
function icon(id: keyof typeof icons) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[id] + '"/></svg>'
}
function run() {
  const events = new AbortController()
  const { signal } = events
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const camera = new T.PerspectiveCamera(46, 1, 0.08, 750)
  const orbit = new OrbitControls(camera, canvas)
  orbit.maxPolarAngle = Math.PI * 0.92
  orbit.minDistance = 1.25
  orbit.maxDistance = 150
  const music = new Sound()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let state = switchStory(0),
    playing = !reduced,
    speed = 1,
    dirty = true,
    prior = -1,
    hidden = false
  let last = performance.now()
  const maxRatio = Math.min(devicePixelRatio, 1.65)
  let factor = maxRatio,
    frameCost = 0,
    samples = 0
  const cache = new Map<number, World>()
  let world: World
  const seek = $<HTMLInputElement>('#seek'),
    volume = $<HTMLInputElement>('#volume')
  const mark = (button: Element, yes: boolean) => button.setAttribute('aria-pressed', String(yes))
  const focusEye = v(0, 0, 0),
    focusAim = v(0, 0, 0),
    point = v(0, 0, 0)
  let focusStart = 0,
    selectedObject: T.Object3D | undefined
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.fov = camera.aspect < 0.9 ? 57 : 46
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(factor)
    renderer.setSize(innerWidth, innerHeight, false)
    dirty = true
  }
  resize()
  window.addEventListener('resize', resize, { signal })
  function setDirector(director: boolean) {
    state.director = director
    state.selected = -1
    mark($('#director'), director)
    mark($('#free'), !director)
    if (director) inspector(false)
    else if (!$('aside').hidden) showDetails()
    dirty = true
  }
  function inspector(open: boolean) {
    $('aside').hidden = !open
    document.body.classList.toggle('inspecting', open)
    $('#inspect').setAttribute('aria-expanded', String(open))
    if (!open) state.selected = -1
    showDetails()
  }
  function showDetails() {
    const item = stories[state.index].units[state.selected]
    $('aside').classList.toggle('focused', Boolean(item))
    Array.from($('#list').children).forEach((btn, i) => mark(btn, i === state.selected))
    $('#details').innerHTML = item
      ? '<b>' +
        item[1] +
        '</b>' +
        item[3] +
        '<em>' +
        item[2] +
        '</em><button id="back">All units</button>'
      : ''
    if (item)
      $('#back').onclick = () => {
        state.selected = -1
        showDetails()
      }
  }
  function select(id: number, instance?: T.Object3D) {
    selectedObject = instance
    setDirector(false)
    state.selected = id
    inspector(true)
    if (state.index === 1 && id === 4 && state.time < 45) state.time = 52
    focusEye.copy(camera.position)
    focusAim.copy(orbit.target)
    focusStart = performance.now()
  }
  function reset() {
    const { eye, target } = shot(state.index, state.time, camera.aspect < 0.9)
    camera.position.set(...eye)
    orbit.target.set(...target)
    orbit.update()
    dirty = true
  }
  function change(index: number) {
    state = switchStory(index)
    prior = -1
    if (!reduced)
      $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' })
    if (!cache.has(index)) cache.set(index, createWorld(index))
    world = cache.get(index)!
    world.tick(0)
    music.scene(index)
    const info = stories[index]
    $('h1').textContent = info.name
    $('#dateline').textContent = info.location + '  /  ' + info.date
    Array.from($('nav').children).forEach((btn, i) => mark(btn, i === index))
    $('#list').replaceChildren(
      ...info.units.map(([name], i) => {
        const b = document.createElement('button')
        b.textContent = name
        b.onclick = () => select(i)
        return b
      }),
    )
    setDirector(true)
    reset()
    last = performance.now()
  }
  function drawPlay() {
    $('#play').innerHTML = icon(playing ? 'pause' : 'play')
    $('#play').setAttribute('aria-label', playing ? 'Pause' : 'Play')
    dirty = true
  }
  function toggle() {
    playing = !playing
    drawPlay()
  }
  function cinema() {
    hidden = !hidden
    $('#hud').hidden = hidden
  }
  async function sound() {
    try {
      if (music.muted) await music.enable(state.index)
      else music.set(music.volume, true)
      $('#sound').innerHTML = music.muted ? icon('mute') + 'Enable Stereo Sound' : icon('sound') + 'Mute'
      $('#sound').title = music.muted ? 'Enable stereo sound (M)' : 'Mute (M)'
      volume.hidden = music.muted
    } catch {
      $('#sound').textContent = 'Sound unavailable'
    }
  }
  volume.oninput = () => music.set(+volume.value / 100)
  $('#sound').innerHTML = icon('sound') + 'Enable Stereo Sound'
  $('#sound').onclick = sound
  $('#hide').innerHTML = icon('hide')
  $('#hide').onclick = cinema
  $('#inspect').innerHTML = icon('inspect') + 'Inspect units'
  $('#inspect').onclick = () => inspector($('aside').hidden)
  $('#close').onclick = () => inspector(false)
  $('#director').innerHTML = icon('director') + 'Director'
  $('#director').onclick = () => setDirector(true)
  $('#free').innerHTML = icon('free') + 'Free orbit'
  $('#free').onclick = () => setDirector(false)
  $('#play').onclick = toggle
  drawPlay()
  $('#speed').onclick = () => {
    speed = speed === 2 ? 0.5 : speed * 2
    $('#speed').textContent = speed + '×'
  }
  seek.oninput = () => {
    state.time = +seek.value
    dirty = true
    if (playing) toggle()
  }
  $('nav').replaceChildren(
    ...stories.map(({ name }, i) => {
      const b = document.createElement('button')
      b.innerHTML = '<b>0' + (i + 1) + '</b>' + name
      b.onclick = () => change(i)
      return b
    }),
  )
  $('#phases').innerHTML = phases.map((p) => '<span>' + p + '</span>').join('')
  orbit.addEventListener('start', () => {
    setDirector(false)
    showDetails()
  })
  orbit.addEventListener('change', () => (dirty = true))
  let x = 0,
    y = 0,
    wasDirector = false
  canvas.addEventListener('pointerdown', () => (wasDirector = state.director), { capture: true, signal })
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      x = e.clientX
      y = e.clientY
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (Math.hypot(e.clientX - x, e.clientY - y) > 5) return
      if (hidden) {
        cinema()
        if (wasDirector) setDirector(true)
        return
      }
      const ray = new T.Raycaster()
      ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
      for (const hit of ray.intersectObjects(world.scene.children, true)) {
        let o: T.Object3D | null = hit.object
        while (o && o.userData.unit === undefined) o = o.parent
        if (o && o.visible) {
          select(o.userData.unit, o)
          break
        }
      }
    },
    { signal },
  )
  const keys = new Set<string>()
  const movement = ['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'q', 'e']
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (e.target instanceof HTMLInputElement && k.startsWith('arrow')) return
      if (movement.includes(k)) {
        keys.add(k)
        setDirector(false)
        e.preventDefault()
        return
      }
      if (e.repeat) return
      if (k === ' ') {
        e.preventDefault()
        toggle()
      }
      if (k === 'h' || (hidden && k === 'escape')) cinema()
      else if (k === 'escape') inspector(false)
      if (k === 'm') void sound()
      if (k === 'r') {
        setDirector(true)
        reset()
      }
      if (k === 'c') setDirector(!state.director)
      if (['1', '2', '3'].includes(k)) change(Number(k) - 1)
    },
    { signal },
  )
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()), { signal })
  window.addEventListener('blur', () => keys.clear(), { signal })
  const down = (a: string, b = '') => Number(keys.has(a) || keys.has(b))
  function frame(now: number) {
    const delta = clamp((now - last) / 1000, 0, 0.25)
    last = now
    if (!playing && !dirty && !keys.size) return
    dirty = false
    // A bounded pixel budget lets low-power devices favor motion over resolution.
    if (playing && delta > 0) {
      frameCost += delta
      samples++
      if (samples === 45) {
        const step = frameCost > 1.1 ? -0.15 : frameCost < 0.8 ? 0.075 : 0
        const ratio = clamp(factor + step, 0.7, maxRatio)
        if (ratio !== factor) {
          factor = ratio
          renderer.setPixelRatio(factor)
        }
        frameCost = 0
        samples = 0
      }
    }
    if (playing) state.time = advance(state.time, delta, speed)
    if (state.index === 1 && state.selected === 4 && state.time < 44) inspector(false)
    const t = state.time,
      p = phase(t)
    world.tick(t)
    music.tick(t, playing)
    if (state.director) reset()
    else if (state.selected >= 0) {
      const obj = selectedObject ?? world.units[state.selected].obj
      const { radius, height } = obj.userData
      obj.getWorldPosition(point)
      point.y += height
      const k = reduced ? 1 : 1 - (1 - clamp((now - focusStart) / 720)) ** 3
      orbit.target.lerpVectors(focusAim, point, k)
      const offset =
        state.index === 0 && state.selected <= 1 ? v(-0.71, 0.35, -0.7) : v(0.75, 0.46, 0.68)
      if (innerWidth <= 680 && !hidden) orbit.target.y -= radius * 0.17 * k
      camera.position.lerpVectors(
        focusEye,
        point.addScaledVector(offset, radius * (camera.aspect < 0.9 ? 1.52 : 1)),
        k,
      )
      if (k < 1) dirty = true
    } else if (keys.size) {
      const step = v(
        down('d', 'arrowright') - down('a', 'arrowleft'),
        down('e') - down('q'),
        down('s', 'arrowdown') - down('w', 'arrowup'),
      )
        .applyAxisAngle(v(0, 1, 0), orbit.getAzimuthalAngle())
        .multiplyScalar(delta * 10)
      camera.position.add(step)
      orbit.target.add(step)
    }
    orbit.update()
    if (!state.director) {
      const floor =
        state.index === 2
          ? 0.55
          : Math.max(0.45, heightAt(camera.position.x, camera.position.z, state.index === 1) + 0.42)
      if (camera.position.y < floor) {
        camera.position.y = floor
        camera.lookAt(orbit.target)
      }
    }
    renderer.render(world.scene, camera)
    if (state.director && !playing) dirty = false
    if (p !== prior) {
      $('#caption').textContent = stories[state.index].lines[p]
      Array.from($('#phases').children).forEach((el, i) => el.classList.toggle('active', p === i))
      prior = p
    }
    $('time').textContent = Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
    seek.value = String(t)
    seek.style.setProperty('--p', (t / 90) * 100 + '%')
  }
  change(0)
  const dispose = startLoop(
    canvas,
    frame,
    () => {
      events.abort()
      document.querySelectorAll<HTMLElement>('#hud button,#hud input').forEach((el) => {
        el.onclick = null
        el.oninput = null
      })
      orbit.dispose()
      music.dispose()
      const released = new Set<object>()
      for (const entry of cache.values()) entry.dispose(released)
      cache.clear()
      renderer.dispose()
    },
    fallback,
  )
  import.meta.hot?.dispose(dispose)
}
if (canvas.getContext('webgl2', { antialias: true })) {
  run()
} else fallback()
