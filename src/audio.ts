// A single gesture owns the context. Every layer terminates at the master bus.
export class Sound {
  private ctx?: AudioContext
  private out?: GainNode
  private noise?: AudioBuffer
  private compressor?: DynamicsCompressorNode
  private layers = new Map<AudioScheduledSourceNode, AudioNode[]>()
  private last = -1
  private pass?: { pitch: AudioParam; pan: AudioParam; level: AudioParam }
  volume = 0.52
  muted = true
  index = 0
  async enable(index: number) {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.out = c.createGain()
      this.out.gain.value = 0
      const compressor = (this.compressor = c.createDynamicsCompressor())
      compressor.threshold.value = -16
      compressor.knee.value = 14
      compressor.ratio.value = 5
      compressor.attack.value = 0.003
      compressor.release.value = 0.24
      this.out.connect(compressor).connect(c.destination)
      this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)
      const samples = this.noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      this.scene(index)
    }
    const active = this.ctx
    await active.resume()
    if (active !== this.ctx) return
    this.set(this.volume, false)
  }
  set(level: number, mute = this.muted) {
    this.muted = mute
    this.volume = level
    if (this.ctx) this.out!.gain.setTargetAtTime(mute ? 0 : level * 0.8, this.ctx.currentTime, 0.05)
  }
  private disconnect(source: AudioScheduledSourceNode) {
    const nodes = this.layers.get(source)
    if (!nodes) return
    this.layers.delete(source)
    source.onended = null
    source.disconnect()
    for (const node of nodes) node.disconnect()
  }
  private clearLayers() {
    this.pass = undefined
    for (const source of this.layers.keys()) {
      try {
        source.stop()
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'InvalidStateError')) throw error
      } finally {
        this.disconnect(source)
      }
    }
  }
  private layer(hz: number, level: number, pan: number, rate: number, noise = false, short = 0) {
    const c = this.ctx!,
      now = c.currentTime,
      amp = c.createGain(),
      filter = c.createBiquadFilter(),
      pos = c.createStereoPanner()
    pos.pan.value = pan
    filter.frequency.value = noise ? hz : hz * 2.6
    let source: AudioBufferSourceNode | OscillatorNode
    if (noise) {
      const n = c.createBufferSource()
      n.buffer = this.noise!
      n.loop = true
      source = n
      filter.type = hz > 800 ? 'bandpass' : 'lowpass'
    } else {
      const n = c.createOscillator()
      n.type = 'sawtooth'
      n.frequency.value = hz
      source = n
    }
    source.connect(filter).connect(amp).connect(pos).connect(this.out!)
    this.layers.set(source, [filter, amp, pos])
    if (short) {
      amp.gain.value = level
      amp.gain.exponentialRampToValueAtTime(0.00001, now + short)
      source.onended = () => this.disconnect(source)
      source.start()
      source.stop(now + short)
    } else {
      amp.gain.value = level
      const lfo = c.createOscillator(),
        depth = c.createGain()
      depth.gain.value = level * 0.64
      lfo.frequency.value = rate
      lfo.connect(depth).connect(amp.gain)
      lfo.start()
      source.start()
      this.layers.set(lfo, [depth])
    }
  }
  scene(index: number) {
    this.index = index
    this.last = -1
    this.clearLayers()
    if (!this.ctx) return
    if (index !== 1) {
      const c = this.ctx,
        engine = c.createOscillator(),
        pan = c.createStereoPanner(),
        gain = c.createGain()
      engine.type = 'triangle'
      gain.gain.value = 0
      engine.connect(pan).connect(gain).connect(this.out!)
      engine.start()
      this.layers.set(engine, [pan, gain])
      this.pass = { pitch: engine.frequency, pan: pan.pan, level: gain.gain }
    }
    for (const side of [-1, 1]) {
      this.layer([570, 1040, 765][index], 0.26, side * 0.79, 0.163 + side * 0.024, true)
      this.layer([1480, 465, 1890][index], 0.073, side * 0.84, 0.091 + side * 0.013, true)
      this.layer(
        [49, 37, 67][index] + side * 0.69,
        index === 1 ? 0.013 : 0.04,
        side * 0.65,
        0.118 + side * 0.026,
      )
      for (const f of [110, 164.81, 220, 261.63])
        this.layer(f + side * 0.36, 0.009, side * 0.49, 0.033 + f * 0.00011)
    }
  }
  tick(t: number, playing: boolean) {
    if (!this.ctx || this.muted) return
    if (this.pass) {
      const now = this.ctx.currentTime
      const offset = this.index === 0 ? (((t * 14 + 48) % 212) - 106) / 28 : Math.sin(t * 0.51) * 1.65
      this.pass.pan.setTargetAtTime(Math.tanh(offset), now, 0.06)
      this.pass.pitch.setTargetAtTime(96 - 27 * Math.tanh(offset), now, 0.06)
      this.pass.level.setTargetAtTime(playing ? 0.27 / (1 + offset * offset) : 0, now, 0.09)
    }
    if (!playing) return
    const step = Math.floor(t * 10)
    if (step === this.last) return
    this.last = step
    const pan = Math.sin(step * 13)
    if (step % [37, 30, 14][this.index] === 0) {
      this.layer(142, 1.54, pan, 0.1, true, 2.4)
      this.layer(48, 0.28, pan, 0.1, false, 1.4)
    }
    if (this.index === 0 && step % 31 < 5) this.layer(2100, 0.39, pan * 0.8, 0.1, true, 0.14)
    if (this.index === 2 && step % 17 === 0) this.layer(510, 0.65, pan, 0.1, true, 0.51)
  }
  dispose() {
    this.clearLayers()
    this.out?.disconnect()
    this.compressor?.disconnect()
    this.out = undefined
    this.compressor = undefined
    this.noise = undefined
    void this.ctx?.close()
    this.ctx = undefined
    this.muted = true
  }
}
