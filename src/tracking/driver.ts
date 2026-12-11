import { CONTROL_RANGE, type ControlKey } from '../rig/control'
import { DEFAULT_CALIB, type Calib } from './calibration'
import type { HandFeatures } from './features'
import { OneEuro } from './oneEuro'

/** Where the driver puts what it reads. The real one is the puppet's control pose; the tests use a plain object. */
export interface Sink {
  get(k: ControlKey): number
  set(k: ControlKey, v: number): void
  /** A hand has taken hold (+1) or let go (-1), like a finger on the mouse. */
  grab(delta: 1 | -1): void
}

export type Role = 'bar' | 'head'

/** The built-in guess, until calibration has learned this person's own: pinched when the thumb and finger are this close (in hand sizes); open again when they are further apart than the second figure. */
export const PINCH_ON = 0.36
export const PINCH_OFF = 0.58
/** A hand that has been out of sight this long is let go of. */
const LOST_AFTER = 0.25
/** A hand that "moved" further than this between two looks (picture heights) is taken to be a different hand. */
const SAME_HAND = 0.3

/** How far the bar travels for one comfortable sweep of the hand, in metres; and what the head paddle does for a sweep. */
const BAR_TRAVEL_X = 1.0
const BAR_TRAVEL_Y = 0.5
const BAR_FORWARD_PER_SIZE = 0.6
const HEAD_TURN_PER_SPAN = 1.1
const HEAD_NOD_PER_SPAN = 0.8

interface Slot {
  role: Role
  present: boolean
  /** The last hand seen here (unfiltered), to tell this hand from another. */
  last: HandFeatures
  lostFor: number
  fx: OneEuro
  fy: OneEuro
  fs: OneEuro
  fr: OneEuro
  /** Smoothed values. */
  x: number
  y: number
  size: number
  roll: number
  open: number
  closed: number
  engaged: boolean
  /** Where the hand and the controls were when it took hold. */
  from: { x: number; y: number; size: number; roll: number }
  start: Partial<Record<ControlKey, number>>
  /** What was last put in each control, to notice when something else (the keys, a let-go) has changed it. */
  wrote: Partial<Record<ControlKey, number>>
}

const ZERO: HandFeatures = { x: 0, y: 0, size: 0.1, roll: 0, pinch: 1 }

function makeSlot(role: Role): Slot {
  return {
    role,
    present: false,
    last: ZERO,
    lostFor: 0,
    fx: new OneEuro(),
    fy: new OneEuro(),
    fs: new OneEuro(1, 2),
    fr: new OneEuro(1.2, 2),
    x: 0,
    y: 0,
    size: 0.1,
    roll: 0,
    open: 0,
    closed: 0,
    engaged: false,
    from: { x: 0, y: 0, size: 0.1, roll: 0 },
    start: {},
    wrote: {},
  }
}

const clamp = (k: ControlKey, v: number) => Math.min(CONTROL_RANGE[k][1], Math.max(CONTROL_RANGE[k][0], v))

/**
 * Turns what the camera sees into the puppeteer's control pose. Pinch the thumb and a finger to take hold, move the hand, open it to
 * let go: the bar (or the head paddle) goes where the hand goes from where it was, so taking hold never makes it jump. One hand works
 * the bar. A second hand, if it is pinched too, works the head paddle: its side-to-side turns the head, up and down nods it, its tilt
 * tilts it. Positions are smoothed with a 1€ filter, which holds a raised hand steady without making a quick gesture lag.
 */
export class HandDriver {
  calib: Calib = DEFAULT_CALIB
  /** Makes the whole thing gentler (below 1) or quicker (above). */
  sensitivity = 1
  private slots: Record<Role, Slot> = { bar: makeSlot('bar'), head: makeSlot('head') }
  private lastT = 0

  constructor(private readonly sink: Sink) {}

  /** Where a pinch takes hold and where it lets go: this person's own once calibrated, else the built-in guess. */
  get pinchLimits(): { on: number; off: number } {
    return { on: this.calib.pinchOn ?? PINCH_ON, off: this.calib.pinchOff ?? PINCH_OFF }
  }

  /** Which roles have a hand holding on. */
  get holding(): { bar: boolean; head: boolean } {
    return { bar: this.slots.bar.engaged, head: this.slots.head.engaged }
  }

  /** The hands being followed, so a picture of them can be drawn. */
  get seen(): { role: Role; hand: HandFeatures; engaged: boolean }[] {
    return (['bar', 'head'] as Role[]).filter((r) => this.slots[r].present && this.slots[r].lostFor === 0).map((r) => ({ role: r, hand: this.slots[r].last, engaged: this.slots[r].engaged }))
  }

  /** One look at the camera picture: the hands found in it (any number), at time `t` seconds. */
  update(hands: readonly HandFeatures[], t: number) {
    const dt = this.lastT ? Math.min(0.25, Math.max(0, t - this.lastT)) : 0
    this.lastT = t
    const roles: Role[] = ['bar', 'head']

    // 1. keep each hand with the job it already had, if it is still about where it was
    const taken = new Set<number>()
    const matched: Partial<Record<Role, number>> = {}
    for (const r of roles) {
      const s = this.slots[r]
      if (!s.present) continue
      let best = -1
      let bestD = SAME_HAND
      hands.forEach((h, i) => {
        if (taken.has(i)) return
        const d = Math.hypot(h.x - s.last.x, h.y - s.last.y)
        if (d < bestD) {
          bestD = d
          best = i
        }
      })
      if (best >= 0) {
        taken.add(best)
        matched[r] = best
      }
    }
    // 2. hands with no job: the right-hand one takes the bar if it is free, then the next the head
    const spare = hands.map((_, i) => i).filter((i) => !taken.has(i)).sort((a, b) => hands[b].x - hands[a].x)
    for (const i of spare) {
      const free = roles.find((r) => !this.slots[r].present) ?? roles.reduce((a, b) => (this.slots[a].lostFor >= this.slots[b].lostFor ? a : b))
      if (matched[free] !== undefined) continue
      this.release(free)
      this.slots[free].present = true
      this.slots[free].fx.reset()
      this.slots[free].fy.reset()
      this.slots[free].fs.reset()
      this.slots[free].fr.reset()
      matched[free] = i
    }
    // 3. one hand on its own, doing the head, with nothing on the bar: it is the bar's hand
    const present = roles.filter((r) => matched[r] !== undefined)
    if (present.length === 1 && present[0] === 'head' && !this.slots.head.engaged && !this.slots.bar.present) {
      this.slots.bar = { ...this.slots.head, role: 'bar' }
      this.slots.head = makeSlot('head')
      matched.bar = matched.head
      delete matched.head
    }

    for (const r of roles) {
      const s = this.slots[r]
      const i = matched[r]
      if (i === undefined) {
        if (s.present) {
          s.lostFor += dt
          if (s.lostFor > LOST_AFTER) {
            this.release(r)
            this.slots[r] = makeSlot(r)
          }
        }
        continue
      }
      s.lostFor = 0
      this.follow(s, hands[i], t)
    }
  }

  /** Lets go of everything, for when the camera stops. */
  releaseAll() {
    this.release('bar')
    this.release('head')
    this.slots = { bar: makeSlot('bar'), head: makeSlot('head') }
    this.lastT = 0
  }

  private release(r: Role) {
    const s = this.slots[r]
    if (!s.engaged) return
    s.engaged = false
    this.sink.grab(-1)
  }

  /** Takes hold from here: the hand's place and the controls' values now are the starting point. */
  private anchor(s: Slot) {
    s.from = { x: s.x, y: s.y, size: s.size, roll: s.roll }
    const keys: ControlKey[] = s.role === 'bar' ? ['x', 'y', 'z', 'roll'] : ['headTurn', 'headNod', 'headTilt']
    s.start = {}
    s.wrote = {}
    for (const k of keys) s.start[k] = this.sink.get(k)
  }

  private follow(s: Slot, h: HandFeatures, t: number) {
    s.last = h
    s.x = s.fx.filter(h.x, t)
    s.y = s.fy.filter(h.y, t)
    s.size = s.fs.filter(h.size, t)
    s.roll = s.fr.filter(h.roll, t)

    // pinch, with a gap between closing and opening and two looks to agree, so a flicker does not grab or drop
    const { on, off } = this.pinchLimits
    if (h.pinch < on) {
      s.closed++
      s.open = 0
    } else if (h.pinch > off) {
      s.open++
      s.closed = 0
    }
    if (!s.engaged && s.closed >= 2) {
      s.engaged = true
      this.anchor(s)
      this.sink.grab(1)
    } else if (s.engaged && s.open >= 2) {
      this.release(s.role)
    }
    if (!s.engaged) return
    // something else moved the controls (the keys, "let go"): carry on from where they are now, rather than snapping back
    for (const k in s.wrote) {
      const key = k as ControlKey
      if (Math.abs(this.sink.get(key) - (s.wrote[key] ?? 0)) > 0.002) {
        this.anchor(s)
        break
      }
    }

    const f = this.sensitivity
    const { spanX, spanY } = this.calib
    const dx = s.x - s.from.x
    const dy = s.y - s.from.y
    const droll = s.roll - s.from.roll
    const put = (k: ControlKey, v: number) => {
      const value = clamp(k, (s.start[k] ?? 0) + v)
      s.wrote[k] = value
      this.sink.set(k, value)
    }
    if (s.role === 'bar') {
      put('x', (dx * f * BAR_TRAVEL_X) / spanX)
      put('y', (-dy * f * BAR_TRAVEL_Y) / spanY)
      // a hand moved toward the camera is bigger; the bar comes toward the audience
      put('z', ((s.size - s.from.size) / s.from.size) * BAR_FORWARD_PER_SIZE * f)
      put('roll', -droll)
    } else {
      put('headTurn', (dx * f * HEAD_TURN_PER_SPAN) / spanX)
      put('headNod', (dy * f * HEAD_NOD_PER_SPAN) / spanY)
      put('headTilt', -droll * 0.8)
    }
  }
}
