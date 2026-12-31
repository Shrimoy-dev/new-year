// Procedural Web Audio sound engine for Chandra's New Year 2027 experience.
// Zero external audio files required — warm felt piano, wind ambience, chimes,
// sparkles, whooshes, and finale bell tones synthesized cleanly on demand.
// Strict autoplay compliance: audio only initializes on explicit user interaction.

type SoundListener = (enabled: boolean) => void

class MagicSoundEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private reverbNode: ConvolverNode | null = null
  private reverbGain: GainNode | null = null
  private windGain: GainNode | null = null
  private windSource: AudioBufferSourceNode | null = null
  private pianoTimer: number | null = null
  private chordIndex = 0
  private enabled = false
  private inOpening = true
  private listeners: Set<SoundListener> = new Set()

  // Warm dreamy winter chords (MIDI note numbers -> Hz)
  private readonly chords: number[][] = [
    [53, 60, 64, 67, 72], // Fmaj9
    [52, 59, 62, 67, 71], // Em7
    [50, 57, 60, 64, 69], // Dm9
    [48, 55, 59, 64, 67], // Cmaj7
    [45, 52, 55, 59, 64], // Am9
    [53, 57, 60, 64, 69], // Fmaj7
    [55, 62, 64, 67, 71], // G6
    [48, 55, 62, 64, 71], // Cmaj9
  ]

  public subscribe(listener: SoundListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  public isEnabled(): boolean {
    return this.enabled
  }

  public setOpeningMode(opening: boolean): void {
    this.inOpening = opening
    if (!this.ctx || !this.windGain) return
    const now = this.ctx.currentTime
    const target = this.enabled ? (opening ? 0.045 : 0.014) : 0
    this.windGain.gain.cancelScheduledValues(now)
    this.windGain.gain.setTargetAtTime(target, now, 1.2)
  }

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return false
      this.ctx = new AudioCtx()

      // Master bus with soft headroom
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0.0001
      const limiter = this.ctx.createDynamicsCompressor()
      limiter.threshold.value = -12
      limiter.knee.value = 24
      limiter.ratio.value = 4
      limiter.attack.value = 0.01
      limiter.release.value = 0.25
      this.masterGain.connect(limiter)
      limiter.connect(this.ctx.destination)

      // Lush generated impulse response for warm hall reverb
      this.reverbNode = this.ctx.createConvolver()
      this.reverbNode.buffer = this.createReverbImpulse(3.4, 2.3)
      this.reverbGain = this.ctx.createGain()
      this.reverbGain.gain.value = 0.48
      this.reverbNode.connect(this.reverbGain)
      this.reverbGain.connect(this.masterGain)

      // Gentle filtered wind ambience
      this.setupWind()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return true
  }

  private createReverbImpulse(duration: number, decay: number): AudioBuffer {
    const ctx = this.ctx!
    const rate = ctx.sampleRate
    const length = Math.floor(rate * duration)
    const buffer = ctx.createBuffer(2, length, rate)
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch)
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay)
        // Warm darkened tail
        data[i] = (Math.random() * 2 - 1) * env * 0.5
      }
    }
    return buffer
  }

  private setupWind(): void {
    if (!this.ctx || !this.masterGain) return
    const ctx = this.ctx
    const length = ctx.sampleRate * 6
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    // Soft pink-ish noise
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.969 * b2 + white * 0.153852
      b3 = 0.8665 * b3 + white * 0.3104856
      b4 = 0.55 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.016898
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04
      b6 = white * 0.115926
    }

    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 380
    filter.Q.value = 0.8

    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.09
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 180
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start()

    this.windGain = ctx.createGain()
    this.windGain.gain.value = 0.0001

    src.connect(filter)
    filter.connect(this.windGain)
    this.windGain.connect(this.masterGain)
    if (this.reverbNode) this.windGain.connect(this.reverbNode)
    src.start()
    this.windSource = src
  }

  private midiToHz(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12)
  }

  private playFeltPianoNote(midi: number, startTime: number, velocity = 0.09, duration = 4.2): void {
    if (!this.ctx || !this.masterGain || !this.reverbNode) return
    const ctx = this.ctx
    const freq = this.midiToHz(midi)

    // Warm fundamental + delicate harmonic
    const osc1 = ctx.createOscillator()
    osc1.type = 'sine'
    osc1.frequency.setValueAtTime(freq, startTime)

    const osc2 = ctx.createOscillator()
    osc2.type = 'triangle'
    osc2.frequency.setValueAtTime(freq * 2, startTime)
    const osc2Gain = ctx.createGain()
    osc2Gain.gain.value = 0.16

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(Math.min(2200, freq * 5.2), startTime)
    filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.4), startTime + duration)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startTime)
    env.gain.linearRampToValueAtTime(velocity, startTime + 0.032)
    env.gain.exponentialRampToValueAtTime(velocity * 0.42, startTime + 0.85)
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)

    osc1.connect(filter)
    osc2.connect(osc2Gain)
    osc2Gain.connect(filter)
    filter.connect(env)
    env.connect(this.masterGain)
    env.connect(this.reverbNode)

    osc1.start(startTime)
    osc2.start(startTime)
    osc1.stop(startTime + duration + 0.1)
    osc2.stop(startTime + duration + 0.1)
  }

  private startPianoLoop(): void {
    if (this.pianoTimer !== null) return
    const scheduleNextChord = () => {
      if (!this.enabled || !this.ctx) return
      const chord = this.chords[this.chordIndex % this.chords.length]
      this.chordIndex++
      const now = this.ctx.currentTime + 0.05

      // Gentle rubato rolled arpeggio
      chord.forEach((note, idx) => {
        const offset = idx * (0.28 + Math.random() * 0.14)
        const vel = idx === 0 ? 0.095 : 0.062 - idx * 0.005
        this.playFeltPianoNote(note, now + offset, Math.max(0.03, vel), 4.8 + Math.random() * 0.8)
      })

      // Occasional high glistening melody note
      if (Math.random() > 0.32) {
        const melodyPool = [72, 74, 76, 79, 81, 83, 84]
        const note = melodyPool[Math.floor(Math.random() * melodyPool.length)]
        this.playFeltPianoNote(note, now + 1.8 + Math.random() * 1.1, 0.04, 3.8)
      }

      this.pianoTimer = window.setTimeout(scheduleNextChord, 4900 + Math.random() * 900)
    }

    scheduleNextChord()
  }

  private stopPianoLoop(): void {
    if (this.pianoTimer !== null) {
      window.clearTimeout(this.pianoTimer)
      this.pianoTimer = null
    }
  }

  public toggle(): boolean {
    if (!this.enabled) {
      return this.enable()
    } else {
      this.disable()
      return false
    }
  }

  public enable(): boolean {
    if (!this.ensureContext() || !this.ctx || !this.masterGain) return false
    this.enabled = true
    const now = this.ctx.currentTime
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setTargetAtTime(0.75, now, 0.45)

    if (this.windGain) {
      this.windGain.gain.cancelScheduledValues(now)
      this.windGain.gain.setTargetAtTime(this.inOpening ? 0.045 : 0.014, now, 0.9)
    }

    this.startPianoLoop()
    this.playSparkle()
    this.emit()
    return true
  }

  public disable(): void {
    this.enabled = false
    this.stopPianoLoop()
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25)
    }
    this.emit()
  }

  private emit(): void {
    this.listeners.forEach((l) => l(this.enabled))
  }

  public playChime(pitchIndex = 0): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.reverbNode) return
    const scale = [76, 79, 81, 83, 84, 88] // E5, G5, A5, B5, C6, E6
    const midi = scale[Math.abs(pitchIndex) % scale.length]
    const freq = this.midiToHz(midi)
    const now = this.ctx.currentTime

    // Delicate bell chime with shimmer overtone
    const partials = [
      { mult: 1, gain: 0.055, decay: 2.8 },
      { mult: 2, gain: 0.022, decay: 1.9 },
      { mult: 3.01, gain: 0.01, decay: 1.3 },
    ]
    partials.forEach((p) => {
      const osc = this.ctx!.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq * p.mult, now)
      const g = this.ctx!.createGain()
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(p.gain, now + 0.018)
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay)
      osc.connect(g)
      g.connect(this.masterGain!)
      g.connect(this.reverbNode!)
      osc.start(now)
      osc.stop(now + p.decay + 0.05)
    })
  }

  public playSparkle(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.reverbNode) return
    const notes = [84, 88, 91, 95, 96]
    const now = this.ctx.currentTime
    notes.forEach((midi, i) => {
      const t = now + i * 0.055 + Math.random() * 0.03
      const osc = this.ctx!.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(this.midiToHz(midi), t)
      const g = this.ctx!.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(0.026, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
      osc.connect(g)
      g.connect(this.masterGain!)
      g.connect(this.reverbNode!)
      osc.start(t)
      osc.stop(t + 1.0)
    })
  }

  public playWhoosh(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.reverbNode) return
    const ctx = this.ctx
    const duration = 1.6
    const length = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1
    }

    const src = ctx.createBufferSource()
    src.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    const now = ctx.currentTime
    filter.frequency.setValueAtTime(180, now)
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.55)
    filter.frequency.exponentialRampToValueAtTime(240, now + duration)
    filter.Q.value = 1.3

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.08, now + 0.45)
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    src.connect(filter)
    filter.connect(env)
    env.connect(this.masterGain)
    env.connect(this.reverbNode)
    src.start(now)
    src.stop(now + duration + 0.05)
  }

  public playFinaleBell(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.reverbNode) return
    const now = this.ctx.currentTime
    const bellNotes = [67, 72, 76, 79, 84] // Warm Cmaj celebration chime
    bellNotes.forEach((midi, idx) => {
      const t = now + idx * 0.14
      const freq = this.midiToHz(midi)
      const osc = this.ctx!.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t)
      const oscH = this.ctx!.createOscillator()
      oscH.type = 'triangle'
      oscH.frequency.setValueAtTime(freq * 2, t)
      const hGain = this.ctx!.createGain()
      hGain.gain.value = 0.018

      const g = this.ctx!.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(0.068, t + 0.025)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 4.4)

      osc.connect(g)
      oscH.connect(hGain)
      hGain.connect(g)
      g.connect(this.masterGain!)
      g.connect(this.reverbNode!)
      osc.start(t)
      oscH.start(t)
      osc.stop(t + 4.6)
      oscH.stop(t + 4.6)
    })
  }

  public playPageTurn(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.reverbNode) return
    const ctx = this.ctx
    const now = ctx.currentTime
    // Soft airy parchment rustle
    const duration = 0.72
    const length = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length)
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(950, now)
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.28)
    filter.frequency.exponentialRampToValueAtTime(680, now + duration)
    filter.Q.value = 1.6

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.055, now + 0.08)
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    src.connect(filter)
    filter.connect(env)
    env.connect(this.masterGain)
    env.connect(this.reverbNode)
    src.start(now)
    src.stop(now + duration + 0.05)

    // Delicate accompanying chime as the cover parts
    this.playChime(3)
  }

  public playPatronusShimmer(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.reverbNode) return
    const now = this.ctx.currentTime
    // Ethereal crystalline silver-blue chord (high airy harmonics reminiscent of a Patronus glow)
    const notes = [79, 86, 91, 95, 98, 103]
    notes.forEach((midi, idx) => {
      const t = now + idx * 0.09
      const freq = this.midiToHz(midi)
      const osc = this.ctx!.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t)
      const g = this.ctx!.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(0.022 - idx * 0.0018, t + 0.14)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4)
      osc.connect(g)
      g.connect(this.masterGain!)
      g.connect(this.reverbNode!)
      osc.start(t)
      osc.stop(t + 3.6)
    })
  }

  public playFireworkBloom(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.reverbNode) return
    const now = this.ctx.currentTime
    // Soft distant muffled pop
    const osc = this.ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(160, now)
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.35)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(0.055, now + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45)
    osc.connect(g)
    g.connect(this.masterGain)
    g.connect(this.reverbNode)
    osc.start(now)
    osc.stop(now + 0.5)

    // Soft cascading golden shimmer
    const shimmer = [88, 91, 93, 96, 100]
    shimmer.forEach((m, i) => {
      const t = now + 0.06 + i * 0.045 + Math.random() * 0.06
      const s = this.ctx!.createOscillator()
      s.type = 'sine'
      s.frequency.setValueAtTime(this.midiToHz(m), t)
      const sg = this.ctx!.createGain()
      sg.gain.setValueAtTime(0.0001, t)
      sg.gain.linearRampToValueAtTime(0.014, t + 0.01)
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.75)
      s.connect(sg)
      sg.connect(this.masterGain!)
      sg.connect(this.reverbNode!)
      s.start(t)
      s.stop(t + 0.85)
    })
  }

  public dispose(): void {
    this.stopPianoLoop()
    try {
      this.windSource?.stop()
    } catch {
      // ignore
    }
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
    }
  }
}

export const soundEngine = new MagicSoundEngine()
