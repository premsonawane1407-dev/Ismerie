import { CONTROL_KEYS, type ControlKey, type ControlPose } from '../rig/control'
import { CLIPS, type ClipName } from './clips'

/**
 * Plays clips as control-pose offsets and blends between them. Starting a clip fades it in while the one before fades out
 * (the two weights always add up to one, so the bar glides rather than jumps). Nothing here touches a joint.
 */

interface Layer {
  name: ClipName
  t: number
  /** How far this layer has faded in (0 to 1), where it is heading, and how many seconds a full fade takes. */
  w: number
  goal: 0 | 1
  fade: number
  /** The channels the clip leaves behind have been handed to the control pose, so the layer no longer adds them. */
  committed: boolean
  /** The clip has played to its end. */
  done: boolean
}

const smooth = (u: number) => u * u * (3 - 2 * u)
const zero = (p: ControlPose) => {
  for (const k of CONTROL_KEYS) p[k] = 0
}

export interface PlayerEvents {
  /** What a finished (or interrupted) clip leaves behind: add these to the control pose. */
  commit: (patch: Partial<ControlPose>) => void
  /** The clip that is now being played, or null. */
  playing: (name: ClipName | null) => void
}

export class ClipPlayer {
  private layers: Layer[] = []
  private readonly scratch = {} as ControlPose
  private lastPlaying: ClipName | null = null
  /** How much of the clips shows: eased down while a hand holds the strings, so the puppeteer wins. */
  private gain = 1
  /** How fast the clips run: 1 normally, more or less at another show speed, 0 while the show is held still. */
  rate = 1
  private pending: Partial<ControlPose> = {}
  /** Layers that handed their channels over this frame: they still add them once, in step with the control pose. */
  private handedOver = new Set<Layer>()

  constructor(private readonly events: PlayerEvents) {
    zero(this.scratch)
  }

  /** Starts `name`, fading the clips already playing out over `fade` seconds. Playing the same looping clip again does nothing. */
  play(name: ClipName, fade = 0.7) {
    const live = this.layers.find((l) => l.goal === 1)
    if (live && live.name === name && CLIPS[name].loop) return
    for (const l of this.layers) this.retire(l, fade)
    this.layers.push({ name, t: 0, w: 0, goal: 1, fade, committed: false, done: false })
    this.report()
  }

  /** Lets every clip fade out. */
  stop(fade = 0.5) {
    for (const l of this.layers) this.retire(l, fade)
    this.report()
  }

  get isPlaying() {
    return this.layers.some((l) => l.goal === 1)
  }

  private retire(l: Layer, fade: number) {
    if (l.goal === 0) return
    l.goal = 0
    l.fade = fade
    this.handOver(l)
  }

  /** A walk's new place stays: hand it to the control pose, and freeze the layer so the two agree. */
  private handOver(l: Layer) {
    const clip = CLIPS[l.name]
    if (l.committed || !clip.persist?.length) return
    zero(this.scratch)
    clip.sample(Math.min(l.t, clip.duration), this.scratch)
    const weight = smooth(l.w)
    for (const k of clip.persist) this.pending[k] = (this.pending[k] ?? 0) + weight * this.scratch[k]
    l.committed = true
    this.handedOver.add(l)
  }

  private report() {
    const live = this.layers.find((l) => l.goal === 1)
    const name = live ? live.name : null
    if (name !== this.lastPlaying) {
      this.lastPlaying = name
      this.events.playing(name)
    }
  }

  /** Advances by `dt` seconds and adds what the clips ask into `out`. `yielding` is true while a hand holds the bar or a string. */
  update(dt: number, out: ControlPose, yielding = false) {
    this.gain += ((yielding ? 0.15 : 1) - this.gain) * (1 - Math.exp(-dt * 6))
    const dtr = dt * this.rate
    const dts = dtr * this.gain
    for (const l of this.layers) {
      const clip = CLIPS[l.name]
      l.w = Math.min(1, Math.max(0, l.w + (l.goal === 1 ? dtr : -dtr) / l.fade))
      if (!l.committed) {
        l.t += dts
        if (l.t >= clip.duration) {
          if (clip.loop) l.t -= clip.duration
          else if (!l.done) {
            // reached the end: it keeps what it earned, then lets go
            l.t = clip.duration
            l.done = true
            this.handOver(l)
            if (l.goal === 1) {
              l.goal = 0
              l.fade = 0.4
            }
          }
        }
      }
      const weight = smooth(l.w)
      if (weight <= 0) continue
      zero(this.scratch)
      clip.sample(l.t, this.scratch)
      const frozen = l.committed && !this.handedOver.has(l) ? clip.persist : undefined
      for (const k of CONTROL_KEYS as readonly ControlKey[]) {
        if (frozen?.includes(k)) continue
        out[k] += weight * this.scratch[k]
      }
    }
    this.handedOver.clear()
    if (Object.keys(this.pending).length) {
      this.events.commit(this.pending)
      this.pending = {}
    }
    this.layers = this.layers.filter((l) => l.w > 0 || l.goal === 1)
    this.report()
  }
}
