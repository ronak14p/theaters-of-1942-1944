import './style.css'
import { pipeline } from './graphics'
import {
  center,
  inspection,
  owner,
  solids,
  mount,
  globalSpace,
  frameInspection,
  resizeViewport,
  followSubject,
} from './views'
import { Strikes, targetPoint } from './strike'
import { startLoop } from './lifecycle'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { height as heightAt } from './height'
import { Sound } from './audio'
import { createWorld } from './world'
import { advance, clamp, phase, phases, shot, stories, switchStory } from './story'
import { v, World } from './kit'
const $ = <E extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!
const canvas = $<HTMLCanvasElement>('canvas')
const fallback = () => {
  $('main').hidden = false
  $('#hud').hidden = canvas.hidden = true
}
const icons = {
  photo: 'M2 7H7L9 4H15L17 7H22V20H2ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
  strike: 'M2 12H8M16 12H22M12 2V8M12 16V22M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12',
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
type Resume = {
  index: number
  time: number
  speed: number
  low: boolean
  riding: number
  yaw: number
  pitch: number
  director: boolean
  eye: T.Vector3
  aim: T.Vector3
}
let shutdown: (() => void) | undefined
function run(resume?: Resume) {
  $('main').hidden = true
  $('#hud').hidden = canvas.hidden = false
  delete canvas.dataset.calls
  const events = new AbortController()
  const { signal } = events
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const camera = new T.PerspectiveCamera(46, 1, 0.08, 750)
  const graphics = pipeline(renderer, camera)
  const orbit = new OrbitControls(camera, canvas)
  orbit.maxPolarAngle = Math.PI * 0.92
  orbit.minDistance = 1.25
  orbit.maxDistance = 150
  const music = new Sound()
  document.addEventListener('visibilitychange', () => music.visibility(document.hidden), { signal })
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let state = switchStory(0),
    playing = !resume && !reduced,
    speed = resume?.speed ?? 1,
    dirty = true,
    prior = -1,
    hidden = false
  let last = performance.now()
  const maxRatio = Math.min(devicePixelRatio, 1.65)
  let factor = maxRatio,
    frameCost = 0,
    samples = 0
  const cache = new Map<number, World>()
  const pools = new Map<World, Strikes>()
  let world!: World, strikes: Strikes
  let riding = -1,
    yaw = 0,
    pitch = 0,
    armed = false,
    photo = false,
    dragging = false
  let offset: T.Vector3 | undefined,
    follow = false
  const slugs = ['omaha', 'bastogne', 'midway']
  function aim(on: boolean) {
    armed = on
    mark($('#strike'), on)
    document.body.classList.toggle('armed', on)
    $('#hint').hidden = !on
    $('#reticle').hidden = !on
    $('#hint').textContent = [
      'Naval salvo · choose a position',
      'Artillery · choose a position',
      'Dive bomber · choose a position',
    ][state.index]
    orbit.enabled = riding < 0 && !on
  }
  function ride(index: number, restoring = false) {
    setDirector(false)
    inspector(false)
    riding = index
    const seat = world.seats[index]
    if (!restoring && seat.slug === 'canopy' && (state.time <= 44 || state.time > 66)) {
      strikes.clear()
      music.seek()
      state.time = 52
    }
    if (!restoring && seat.slug === 'bomb' && !(state.time % 40 < 3.2)) {
      strikes.clear()
      music.seek()
      state.time = 40.1
    }
    yaw = pitch = 0
    orbit.enabled = false
    mark($('#free'), false)
    mark($('#ride'), true)
    $('#seat').hidden = false
    $('#seat').textContent = seat.name + '  ›'
    dirty = true
  }
  function quality() {
    $('#quality').textContent = graphics.low ? 'Lite' : 'HD'
    $('#quality').title = graphics.low ? 'Enable HDR and high shadows' : 'Switch to low power graphics'
    $('#quality').toggleAttribute('disabled', !graphics.capable)
    dirty = true
  }
  quality()
  $('#quality').onclick = () => {
    graphics.toggle(world)
    quality()
  }
  $('#seat').onclick = () => ride((riding + 1) % 3)
  $('#ride').onclick = () => ride((riding + 1) % 3)
  $('#photo').innerHTML = icon('photo')
  $('#photo').onclick = () => {
    photo = dirty = true
  }
  $('#strike').innerHTML = icon('strike') + '<span>Call strike</span>'
  $('#strike').onclick = () => aim(!armed)
  const seek = $<HTMLInputElement>('#seek'),
    volume = $<HTMLInputElement>('#volume')
  const mark = (button: Element, yes: boolean) => button.setAttribute('aria-pressed', String(yes))
  const focusEye = v(0, 0, 0),
    focusAim = v(0, 0, 0),
    point = v(0, 0, 0)
  let focusStart = 0,
    selectedObject: T.Object3D | undefined
  function composeView() {
    const card = state.selected >= 0 && !hidden ? $('aside').getBoundingClientRect() : undefined
    frameInspection(camera, innerWidth, innerHeight, card)
    dirty = true
  }
  function resize() {
    resizeViewport(camera, renderer, innerWidth, innerHeight, factor)
    graphics.resize()
    composeView()
  }
  resize()
  window.addEventListener('resize', resize, { signal })
  function setDirector(director: boolean) {
    riding = -1
    mark($('#ride'), false)
    $('#seat').hidden = true
    aim(false)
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
    composeView()
    if (item)
      $('#back').onclick = () => {
        state.selected = -1
        showDetails()
      }
  }
  function select(id: number, instance?: T.Object3D) {
    offset = undefined
    follow = false
    selectedObject = instance
    setDirector(false)
    state.selected = id
    inspector(true)
    if (state.index === 1 && id === 4 && state.time < 45) {
      strikes.clear()
      music.seek()
      state.time = 52
    }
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
    strikes?.clear()
    state = switchStory(index)
    prior = -1
    if (!reduced)
      $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' })
    if (!cache.has(index)) cache.set(index, createWorld(index))
    world = cache.get(index)!
    if (!pools.has(world))
      pools.set(
        world,
        new Strikes(world, (point, incoming) =>
          music.impact(point, camera, incoming ? 'incoming' : 'blast'),
        ),
      )
    strikes = pools.get(world)!
    graphics.configure(world)
    if (!world.scene.userData.warm) {
      renderer.compile(world.scene, camera)
      world.scene.userData.warm = true
    }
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
    composeView()
  }
  async function sound() {
    try {
      if (music.muted) await music.enable(state.index)
      else music.set(music.volume, true)
      $('#sound').innerHTML = music.muted
        ? icon('mute') + 'Enable Stereo Sound'
        : icon('sound') + 'Mute'
      $('#sound').title = music.muted ? 'Enable stereo sound (M)' : 'Mute (M)'
      volume.hidden = music.muted
    } catch {
      $('#sound').textContent = 'Sound unavailable'
    }
  }
  volume.hidden = true
  $('#sound').title = 'Enable stereo sound (M)'
  $('#speed').textContent = speed + '×'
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
    strikes.clear()
    music.seek()
    aim(false)
    if (state.selected >= 0) {
      offset = undefined
      follow = false
      focusStart = 0
    }
    if (riding >= 0 && world.seats[riding].slug === 'canopy' && Number(seek.value) < 44)
      setDirector(true)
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
    if (state.selected >= 0) {
      follow = true
      return
    }
    setDirector(false)
    showDetails()
  })
  orbit.addEventListener('change', () => (dirty = true))
  let x = 0,
    y = 0,
    wasDirector = false
  canvas.addEventListener('pointerdown', () => (wasDirector = state.director), {
    capture: true,
    signal,
  })
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      dragging = true
      x = e.clientX
      y = e.clientY
    },
    { signal },
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (armed) {
        $('#reticle').style.left = e.clientX + 'px'
        $('#reticle').style.top = e.clientY + 'px'
      }
      if (dragging && riding >= 0 && !armed) {
        yaw -= e.movementX * 0.005
        pitch = clamp(pitch - e.movementY * 0.005, -1.33, 1.33)
        dirty = true
      }
    },
    { signal },
  )
  canvas.addEventListener('pointercancel', () => (dragging = false), { signal })
  canvas.addEventListener(
    'pointerup',
    (e) => {
      dragging = false
      if (Math.hypot(e.clientX - x, e.clientY - y) > 5) return
      if (hidden) {
        cinema()
        if (wasDirector) setDirector(true)
        return
      }
      const ray = new T.Raycaster()
      ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
      if (armed) {
        const point = targetPoint(world, ray)
        if (point) {
          strikes.launch(point)
          aim(false)
          dirty = true
        } else $('#hint').textContent = 'Choose open ground, water or a vehicle'
        return
      }
      if (riding >= 0) return
      const hit = ray.intersectObjects(solids(world), false)[0]
      const o = hit && owner(hit)
      if (o) select(o.userData.unit, o)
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
      if (k === 'f') aim(!armed)
      if (k === ' ' && !globalSpace((e.target as Element)?.tagName)) return
      if (k === ' ') {
        e.preventDefault()
        toggle()
      }
      if (k === 'h' || (hidden && k === 'escape')) cinema()
      else if (k === 'escape') {
        aim(false)
        inspector(false)
      }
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
    if (!playing && !dirty && !keys.size && (!strikes.active || delta === 0)) return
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
          resize()
        }
        frameCost = 0
        samples = 0
      }
    }
    if (playing) {
      const next = advance(state.time, delta, speed)
      if (next < state.time) change((state.index + 1) % 3)
      state.time = next
    }
    if (state.index === 1 && state.selected === 4 && state.time <= 44) inspector(false)
    const t = state.time,
      p = phase(t)
    world.tick(t)
    const shake = strikes.active ? strikes.update(delta) : 0
    if (state.director) reset()
    else if (riding >= 0) {
      orbit.target.copy(mount(camera, world.seats[riding], yaw, pitch))
    } else if (state.selected >= 0) {
      const obj = selectedObject ?? world.units[state.selected].obj
      point.copy(center(obj))
      if (follow) {
        followSubject(camera, orbit.target, point)
      } else {
        offset ??= inspection(world, obj, camera.aspect < 0.9)
        const k = reduced ? 1 : 1 - (1 - clamp((now - focusStart) / 720)) ** 3
        orbit.target.lerpVectors(focusAim, point, k)
        camera.position.lerpVectors(focusEye, center(obj).add(offset), k)
        if (k < 1) dirty = true
        else follow = true
      }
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
    if (riding < 0) orbit.update()
    if (!state.director && riding < 0) {
      const floor =
        state.index === 2
          ? 0.55
          : Math.max(0.45, heightAt(camera.position.x, camera.position.z, state.index === 1) + 0.42)
      if (camera.position.y < floor) {
        camera.position.y = floor
        camera.lookAt(orbit.target)
      }
    }
    music.tick(t, playing, world.cues, camera)
    const stable = camera.quaternion.clone()
    if (!reduced && shake) camera.rotateX(shake)
    graphics.draw(world, orbit.target)
    camera.quaternion.copy(stable)
    if (photo) {
      photo = false
      const name = slugs[state.index] + '-' + t.toFixed(2) + '.png'
      canvas.toBlob((blob) => {
        if (!blob) return
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = name
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      })
    }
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
  const params = new URLSearchParams(location.search)
  change(resume?.index ?? Math.max(0, slugs.indexOf(params.get('scene') || '')))
  state.time = resume?.time ?? clamp(Number(params.get('t')) || 0, 0, 90)
  if (resume && graphics.capable && graphics.low !== resume.low) {
    graphics.toggle(world)
    quality()
  }
  const seat = resume?.riding ?? world.seats.findIndex((s) => s.slug === params.get('cam'))
  if (seat >= 0) {
    ride(seat, !!resume)
    yaw = resume?.yaw ?? 0
    pitch = resume?.pitch ?? 0
  } else if (resume ? !resume.director : params.get('cam') === 'free') {
    if (resume) {
      camera.position.copy(resume.eye)
      orbit.target.copy(resume.aim)
    } else reset()
    setDirector(false)
  }
  shutdown = startLoop(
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
      pools.clear()
      graphics.dispose()
      renderer.dispose()
    },
    fallback,
    // Resume paused at the same camera and instant. Sound always requires
    // a fresh gesture. Pending strikes belong to the lost renderer.
    () =>
      run({
        index: state.index,
        time: state.time,
        speed,
        low: graphics.low,
        riding,
        yaw,
        pitch,
        director: state.director,
        eye: camera.position.clone(),
        aim: orbit.target.clone(),
      }),
  )
}
import.meta.hot?.dispose(() => shutdown?.())
if (canvas.getContext('webgl2', { antialias: true })) {
  run()
} else fallback()
