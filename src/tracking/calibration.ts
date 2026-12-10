import type { HandFeatures } from './features'

/** How far the user's hand comfortably sweeps, across and up and down, in picture heights. */
export interface Calib {
  spanX: number
  spanY: number
}

/** Before anyone has calibrated: a little over half the picture height across, a third up and down. */
export const DEFAULT_CALIB: Calib = { spanX: 0.6, spanY: 0.36 }

export type CalPhase = 'idle' | 'hold' | 'sweep' | 'done' | 'failed'

const HOLD_SECONDS = 1.2
const SWEEP_SECONDS = 5
/** A sweep smaller than this (in picture heights) was not a sweep. */
const MIN_SPAN = 0.12
const MAX_SPAN = 1.4

/**
 * Two short steps that learn how far this person's hand reaches from where they sit: hold a hand up for a moment so we know it can be
 * seen, then sweep it left and right and up and down as far as is comfortable. The size of that sweep is what a full movement of the
 * bar is mapped from, so a person with a small movement and a person with a big one both reach the whole stage.
 */
export class Calibrator {
  phase: CalPhase = 'idle'
  /** 0 to 1 through the current step. */
  progress = 0
  message = ''
  result: Calib | null = null
  private since = 0
  private seen = 0
  private lastT = 0
  private min = { x: Infinity, y: Infinity }
  private max = { x: -Infinity, y: -Infinity }

  start(t: number) {
    this.phase = 'hold'
    this.progress = 0
    this.since = t
    this.lastT = t
    this.seen = 0
    this.result = null
    this.min = { x: Infinity, y: Infinity }
    this.max = { x: -Infinity, y: -Infinity }
    this.message = 'Hold one hand up where the camera can see it.'
  }

  cancel() {
    this.phase = 'idle'
    this.progress = 0
    this.message = ''
  }

  get running() {
    return this.phase === 'hold' || this.phase === 'sweep'
  }

  /** Give it the hand the user is calibrating with (or null if none is in view) once per detection. */
  feed(hand: HandFeatures | null, t: number) {
    if (!this.running) return
    const dt = Math.min(0.25, Math.max(0, t - this.lastT))
    this.lastT = t
    if (this.phase === 'hold') {
      if (!hand) {
        this.since = t
        this.progress = 0
        return
      }
      this.progress = Math.min(1, (t - this.since) / HOLD_SECONDS)
      if (this.progress >= 1) {
        this.phase = 'sweep'
        this.since = t
        this.progress = 0
        this.seen = 0
        this.message = 'Now sweep your hand slowly left, right, up and down, as far as is comfortable.'
      }
      return
    }
    // sweeping
    if (hand) {
      this.seen += dt
      this.min.x = Math.min(this.min.x, hand.x)
      this.max.x = Math.max(this.max.x, hand.x)
      this.min.y = Math.min(this.min.y, hand.y)
      this.max.y = Math.max(this.max.y, hand.y)
    }
    this.progress = Math.min(1, (t - this.since) / SWEEP_SECONDS)
    if (this.progress < 1) return
    const spanX = this.max.x - this.min.x
    const spanY = this.max.y - this.min.y
    if (this.seen < SWEEP_SECONDS * 0.4 || spanX < MIN_SPAN || spanY < MIN_SPAN * 0.6) {
      this.phase = 'failed'
      this.message = this.seen < SWEEP_SECONDS * 0.4 ? 'I lost sight of your hand. Try again, a little further from the camera.' : 'I hardly saw your hand move. Try again with bigger sweeps.'
      return
    }
    this.result = { spanX: Math.min(MAX_SPAN, spanX), spanY: Math.min(MAX_SPAN, spanY) }
    this.phase = 'done'
    this.message = 'Done. A comfortable sweep of your hand now moves the bar right across the stage.'
  }
}
