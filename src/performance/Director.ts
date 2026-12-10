import type { Cue, Show } from './types'

export type DirectorMode = 'idle' | 'playing' | 'paused' | 'done'

/** What the director asks of the theatre. `Stagehand` is the real one; the tests use a recording one. */
export interface Host {
  /** A cue starts. */
  begin(cue: Cue): void
  /** A cue that lasts a while is `u` (0 to 1) of the way through. It is called again with exactly 1 as it ends. */
  apply(cue: Cue, u: number): void
  /** A cue is over (called straight after `begin` for a cue that happens at once). */
  end(cue: Cue): void
  /** The show was stopped part-way: put the theatre back. */
  abort(): void
}

/**
 * Plays a show: keeps the time, starts each cue when its moment comes, and tells the cues that last a while how far along they are.
 * It can be paused, resumed, stopped and run at another speed. Everything it does to the theatre goes through the host, so the
 * same puppet is played by hand or by script.
 */
export class Director {
  mode: DirectorMode = 'idle'
  /** Seconds into the show, in show time (which runs faster or slower than the clock at another speed). */
  t = 0
  speed = 1
  show: Show | null = null
  private next = 0
  private active: Cue[] = []

  constructor(
    private readonly host: Host,
    private readonly changed: () => void = () => undefined,
  ) {}

  load(show: Show) {
    if (this.mode !== 'idle') this.stop()
    this.show = show
    this.changed()
  }

  /** Starts the show from the top (or from where it was paused). */
  play() {
    if (!this.show) return
    if (this.mode === 'paused') return this.resume()
    if (this.mode === 'playing') return
    this.t = 0
    this.next = 0
    this.active = []
    this.mode = 'playing'
    this.changed()
  }

  pause() {
    if (this.mode !== 'playing') return
    this.mode = 'paused'
    this.changed()
  }

  resume() {
    if (this.mode !== 'paused') return
    this.mode = 'playing'
    this.changed()
  }

  /** Ends the show where it is, and has the theatre put back. */
  stop() {
    if (this.mode === 'idle') return
    const was = this.mode
    this.mode = 'idle'
    this.t = 0
    this.next = 0
    this.active = []
    if (was !== 'done') this.host.abort()
    this.changed()
  }

  setSpeed(s: number) {
    this.speed = Math.min(4, Math.max(0.1, s))
    this.changed()
  }

  /** Moves the show on by `dt` seconds of the clock. */
  update(dt: number) {
    if (this.mode !== 'playing' || !this.show) return
    const { cues, duration } = this.show
    this.t += dt * this.speed
    while (this.next < cues.length && cues[this.next].at <= this.t) {
      const cue = cues[this.next++]
      this.host.begin(cue)
      if (cue.dur > 0) this.active.push(cue)
      else this.host.end(cue)
    }
    for (let i = this.active.length - 1; i >= 0; i--) {
      const cue = this.active[i]
      const u = Math.min(1, (this.t - cue.at) / cue.dur)
      this.host.apply(cue, u)
      if (u >= 1) {
        this.active.splice(i, 1)
        this.host.end(cue)
      }
    }
    if (this.next >= cues.length && this.active.length === 0 && this.t >= duration) {
      this.mode = 'done'
      this.t = duration
      this.changed()
    }
  }
}
