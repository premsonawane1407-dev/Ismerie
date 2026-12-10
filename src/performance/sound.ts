import type { SoundName } from './types'

/**
 * The theatre's few sounds, made on the spot with the browser's audio (no sound files): a chime, the swish of the curtain, a page
 * turning, a book set down, a footfall. Quiet by design. Browsers only let a page make sound after a click or key press, so the
 * context is made when the show is started, which is such a moment.
 */
class Sound {
  private ctx: AudioContext | null = null
  private out: GainNode | null = null
  private noise: AudioBuffer | null = null

  /** Call from a click or key press. */
  unlock() {
    if (!this.ctx) {
      const Ctor = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
      if (!Ctor) return
      this.ctx = new Ctor()
      this.out = this.ctx.createGain()
      this.out.gain.value = 0.22
      this.out.connect(this.ctx.destination)
      const n = this.ctx.sampleRate * 2
      this.noise = this.ctx.createBuffer(1, n, this.ctx.sampleRate)
      const d = this.noise.getChannelData(0)
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  play(name: SoundName) {
    const c = this.ctx
    if (!c || !this.out || c.state !== 'running') return
    const now = c.currentTime
    switch (name) {
      case 'chime':
        // a bell: a pitch and two overtones, each dying away at its own rate
        this.tone(now, 784, 0.5, 1.8)
        this.tone(now + 0.02, 1176, 0.22, 1.2)
        this.tone(now + 0.04, 1568, 0.1, 0.8)
        break
      case 'swish':
        // cloth drawn along a rail: noise passed through a filter that opens and closes
        this.burst(now, 3.2, 'bandpass', 380, 1500, 0.5, 0.9)
        break
      case 'page':
        this.burst(now, 0.22, 'highpass', 1800, 4200, 0.28, 0.02)
        break
      case 'thud':
        this.tone(now, 110, 0.5, 0.16, 48)
        this.burst(now, 0.08, 'lowpass', 500, 300, 0.25, 0.005)
        break
      case 'tap':
        this.burst(now, 0.07, 'lowpass', 900, 400, 0.3, 0.003)
        break
    }
  }

  /** A pure tone that starts at once and fades away over `len` seconds, sliding to `to` Hz if asked. */
  private tone(at: number, hz: number, peak: number, len: number, to?: number) {
    const c = this.ctx!
    const o = c.createOscillator()
    const g = c.createGain()
    o.frequency.setValueAtTime(hz, at)
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + len)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, at + len)
    o.connect(g).connect(this.out!)
    o.start(at)
    o.stop(at + len + 0.05)
  }

  /** Filtered noise that swells over `attack` seconds and fades by `len`, its filter sliding from `f0` to `f1`. */
  private burst(at: number, len: number, type: BiquadFilterType, f0: number, f1: number, peak: number, attack: number) {
    const c = this.ctx!
    const s = c.createBufferSource()
    s.buffer = this.noise
    const f = c.createBiquadFilter()
    f.type = type
    f.Q.value = 0.8
    f.frequency.setValueAtTime(f0, at)
    f.frequency.exponentialRampToValueAtTime(f1, at + len)
    const g = c.createGain()
    const swell = Math.max(0.005, Math.min(attack, len * 0.6))
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + swell)
    g.gain.exponentialRampToValueAtTime(0.0001, at + len)
    s.connect(f).connect(g).connect(this.out!)
    s.start(at, Math.random())
    s.stop(at + len + 0.05)
  }
}

export const sound = new Sound()
