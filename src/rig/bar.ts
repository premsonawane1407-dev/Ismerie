import { Euler, Matrix4, Vector3 } from 'three'
import { P } from './skeleton'
import { CONTROL_KEYS, type ControlKey, type ControlPose } from './control'

/**
 * The control bar: a wooden cross that hangs above the puppet and carries every string. Plain data and math;
 * strings/ControlBar.tsx draws it. Dimensions are metres in the puppet's space, bar-local axes: x right,
 * y up, z toward the audience.
 */
export const BAR = {
  /** Height of the main bar above the floor at rest. */
  restY: 1.28,
  mainHalf: 0.21,
  crossHalf: 0.115,
  /** The short paddle that carries the head strings stands this far above the main bar. */
  postH: 0.075,
  headHalf: 0.09,
  /** The leg bar hangs under the cross bar and a little toward the audience, so a knee string lifts the knee forward. */
  legY: -0.042,
  legZ: 0.1,
  legHalf: 0.1,
} as const

export type PullKey = 'handL' | 'handR' | 'kneeL' | 'kneeR' | 'bow'

export interface StringDef {
  id: string
  /** The particle the thread is tied to. */
  particle: number
  /** Which part of the bar it hangs from, and where on it (bar-local). */
  on: 'main' | 'head'
  at: [number, number, number]
  /** Drawn string-end on the paper: in this body's frame, relative to the particle. */
  end: { body: 'head' | 'torso' | 'pelvis'; at: [number, number, number] }
  /** The control that draws this string in or lets it out. */
  pull?: PullKey
  /** The most this string can be drawn in before the limb it moves has reached the end of its range, in metres. */
  maxPull?: number
  /** A little slack in the hanging string, in metres, so limbs hang free instead of being held. */
  slack?: number
}

export const STRINGS: StringDef[] = [
  { id: 'headL', particle: P.hTL, on: 'head', at: [-0.05, 0, 0], end: { body: 'head', at: [0, 0, 0.04] } },
  { id: 'headR', particle: P.hTR, on: 'head', at: [0.05, 0, 0], end: { body: 'head', at: [0, 0, 0.04] } },
  { id: 'shoulderL', particle: P.shL, on: 'main', at: [-0.12, 0, 0], end: { body: 'torso', at: [0, 0.018, 0.034] } },
  { id: 'shoulderR', particle: P.shR, on: 'main', at: [0.12, 0, 0], end: { body: 'torso', at: [0, 0.018, 0.034] } },
  { id: 'handL', particle: P.wrL, on: 'main', at: [-0.2, 0, 0], end: { body: 'torso', at: [0, 0, 0.03] }, pull: 'handL', slack: 0.004, maxPull: 0.43 },
  { id: 'handR', particle: P.wrR, on: 'main', at: [0.2, 0, 0], end: { body: 'torso', at: [0, 0, 0.03] }, pull: 'handR', slack: 0.004, maxPull: 0.43 },
  { id: 'kneeL', particle: P.knL, on: 'main', at: [-0.085, BAR.legY, BAR.legZ], end: { body: 'pelvis', at: [0, 0, 0.016] }, pull: 'kneeL', slack: 0.006, maxPull: 0.14 },
  { id: 'kneeR', particle: P.knR, on: 'main', at: [0.085, BAR.legY, BAR.legZ], end: { body: 'pelvis', at: [0, 0, 0.016] }, pull: 'kneeR', slack: 0.006, maxPull: 0.14 },
  // the back string: from the rear end of the cross bar to the back of the hips. Drawn in, it holds the hips back while the
  // bar leans forward, which is how a marionette bows. It hangs well slack (the first 6 cm of draw do nothing), so a wild
  // shake of the bar cannot snatch the hips with it.
  { id: 'back', particle: P.pel, on: 'main', at: [0, 0, -(BAR.crossHalf - 0.012)], end: { body: 'pelvis', at: [0, 0.03, -0.034] }, pull: 'bow', slack: 0.06, maxPull: 0.26 },
]

/** How quickly the bar follows the control pose (per second) and how little it overshoots. */
const OMEGA = 9
const ZETA = 1

/** The fastest a hand can move the bar: metres per second for position and string pulls, radians per second for turns. */
const MAX_RATE: Record<ControlKey, number> = {
  x: 1.6,
  y: 1.4,
  z: 1.2,
  roll: 4,
  pitch: 4,
  yaw: 4,
  headTurn: 5,
  headNod: 5,
  headTilt: 5,
  handL: 2,
  handR: 2,
  kneeL: 0.8,
  kneeR: 0.8,
  bow: 0.5,
}

/**
 * A pull handle is a brass ring on a short cord above the string's eye on the bar. It rides `RING.rest` above the eye
 * with the string let out (the knee rings higher, so they stand clear of the bar's knobs), and rises `RING.travel`
 * more with the string drawn in as far as its control goes.
 */
export const RING = {
  rest: { handL: 0.1, handR: 0.1, kneeL: 0.24, kneeR: 0.24, bow: 0.14 } as Record<PullKey, number>,
  travel: 0.2,
}

/**
 * The bar follows the control pose the way a hand-held bar follows a hand: smoothly, with a little give. It is
 * not paper, so it moves every frame, not at the paper cadence.
 */
export class Bar {
  /** Where the control pose has it right now (eased). */
  readonly value = {} as ControlPose
  private readonly vel = {} as ControlPose
  /** How quickly the bar follows (per second): raised while a hand is holding it, so it feels attached. */
  omega = OMEGA
  /** The world position of each string's top, three numbers per string, in STRINGS order. */
  readonly anchors = new Float64Array(STRINGS.length * 3)
  readonly main = new Matrix4()
  readonly head = new Matrix4()
  private readonly e = new Euler(0, 0, 0, 'YXZ')
  private readonly m = new Matrix4()
  private readonly v = new Vector3()

  constructor() {
    this.reset()
  }

  reset() {
    for (const k of CONTROL_KEYS) {
      this.value[k] = 0
      this.vel[k] = 0
    }
    this.updateMatrices()
  }

  step(h: number, target: ControlPose) {
    const w = this.omega
    for (const k of CONTROL_KEYS as readonly ControlKey[]) {
      const a = w * w * (target[k] - this.value[k]) - 2 * ZETA * w * this.vel[k]
      const cap = MAX_RATE[k]
      this.vel[k] = Math.max(-cap, Math.min(cap, this.vel[k] + a * h))
      this.value[k] += this.vel[k] * h
    }
    this.updateMatrices()
  }

  private updateMatrices() {
    const c = this.value
    this.e.set(c.pitch, c.yaw, c.roll, 'YXZ')
    this.main.makeRotationFromEuler(this.e)
    this.main.setPosition(c.x, BAR.restY + c.y, c.z)
    this.e.set(c.headNod, c.headTurn, c.headTilt, 'YXZ')
    this.m.makeRotationFromEuler(this.e)
    this.m.setPosition(0, BAR.postH, 0)
    this.head.multiplyMatrices(this.main, this.m)
    STRINGS.forEach((s, i) => {
      this.v.set(...s.at).applyMatrix4(s.on === 'head' ? this.head : this.main)
      this.anchors[i * 3] = this.v.x
      this.anchors[i * 3 + 1] = this.v.y
      this.anchors[i * 3 + 2] = this.v.z
    })
  }
}
