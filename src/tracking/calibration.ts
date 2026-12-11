import type { HandFeatures } from './features'

/**
 * What the camera learned about this person: how far their hand comfortably sweeps (in picture heights), and how far apart their
 * thumb and finger are when they count as pinched and as let go (in hand sizes; see HandFeatures.pinch). The pinch numbers are
 * learned because they depend on the hand, the camera and the angle: a fixed guess can be one nobody ever reaches.
 */
export interface Calib {
  spanX: number
  spanY: number
  /** A pinch below this takes hold. Missing means the built-in guess. */
  pinchOn?: number
  /** A pinch above this lets go. */
  pinchOff?: number
}

/** Before anyone has calibrated: a little over half the picture height across, a third up and down. */
export const DEFAULT_CALIB: Calib = { spanX: 0.6, spanY: 0.36 }

export type CalPhase = 'idle' | 'pinch' | 'spread' | 'sweep' | 'done' | 'failed'

/** Each of the two pinch steps lasts this long; the first part is for getting the hand into place, the rest is measured. */
const POSE_SECONDS = 1.7
const POSE_SETTLE = 0.6
const SWEEP_SECONDS = 5
/** A sweep smaller than this (in picture heights) was not a sweep. */
const MIN_SPAN = 0.12
const MAX_SPAN = 1.4
/** A pinch and an open hand closer together than this (in hand sizes) could not be told apart. */
const MIN_GAP = 0.25

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : NaN
}

/**
 * Three short steps that learn this person: pinch the thumb and finger together and hold it; open the hand wide and hold it; then sweep
 * it left and right and up and down as far as is comfortable. The first two give the pinch's own range, so grabbing works whatever the
 * camera and the way the hand is held. The sweep is what a full movement of the bar is mapped from, so a person with a small movement
 * and a person with a big one both reach the whole stage.
 */
export class Calibrator {
  phase: CalPhase = 'idle'
  /** 0 to 1 through the current step. */
  progress = 0
  message = ''
  result: Calib | null = null
  /** What the pinch and the open hand measured, once known. */
  closed = NaN
  open = NaN
  private since = 0
  private seen = 0
  private lastT = 0
  private samples: number[] = []
  private min = { x: Infinity, y: Infinity }
  private max = { x: -Infinity, y: -Infinity }

  start(t: number) {
    this.phase = 'pinch'
    this.progress = 0
    this.since = t
    this.lastT = t
    this.seen = 0
    this.result = null
    this.closed = NaN
    this.open = NaN
    this.samples = []
    this.min = { x: Infinity, y: Infinity }
    this.max = { x: -Infinity, y: -Infinity }
    this.message = 'Hold one hand up and pinch your thumb and first finger tightly together. Keep it pinched.'
  }

  cancel() {
    this.phase = 'idle'
    this.progress = 0
    this.message = ''
  }

  get running() {
    return this.phase === 'pinch' || this.phase === 'spread' || this.phase === 'sweep'
  }

  /** Give it the hand the user is calibrating with (or null if none is in view) once per detection. */
  feed(hand: HandFeatures | null, t: number) {
    if (!this.running) return
    const dt = Math.min(0.25, Math.max(0, t - this.lastT))
    this.lastT = t

    if (this.phase === 'pinch' || this.phase === 'spread') {
      if (!hand) {
        // the hand left: begin this step again
        this.since = t
        this.progress = 0
        this.samples = []
        return
      }
      const into = t - this.since
      if (into >= POSE_SETTLE) this.samples.push(hand.pinch)
      this.progress = Math.min(1, into / POSE_SECONDS)
      if (this.progress < 1) return
      const value = median(this.samples)
      this.samples = []
      this.since = t
      this.progress = 0
      if (this.phase === 'pinch') {
        this.closed = value
        this.phase = 'spread'
        this.message = 'Now open your hand wide, fingers apart, still facing the camera. Keep it open.'
        return
      }
      this.open = value
      if (!(this.open - this.closed >= MIN_GAP)) {
        this.phase = 'failed'
        this.message = `I could not tell your pinch from your open hand (pinched ${this.closed.toFixed(2)}, open ${this.open.toFixed(2)}). Face your palm to the camera, press the fingertips firmly together, then spread the hand wide.`
        return
      }
      this.phase = 'sweep'
      this.seen = 0
      this.message = 'Now sweep your hand slowly left, right, up and down, as far as is comfortable.'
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
    const gap = this.open - this.closed
    const pinchOn = Math.min(0.75, Math.max(0.1, this.closed + 0.4 * gap))
    const pinchOff = Math.max(pinchOn + 0.08, this.closed + 0.62 * gap)
    this.result = { spanX: Math.min(MAX_SPAN, spanX), spanY: Math.min(MAX_SPAN, spanY), pinchOn, pinchOff }
    this.phase = 'done'
    this.message = `Done. A pinch is now anything under ${pinchOn.toFixed(2)}, and a sweep of your hand moves the bar right across the stage.`
  }
}
