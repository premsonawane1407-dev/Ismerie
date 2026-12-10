import type { Object3D } from 'three'
import type { PropDefinition } from './registry'
import { boxDistance, heldPose, type Hands, type Side } from './hold'
import { PROP_Z, STAGE_HALF_X } from './layout'
import type { Pose2, PropWorld } from './world'

/** How close (metres) the palm must be to a book for her to take it. */
export const REACH = 0.045
/** Seconds a book takes to settle into a hand that has just taken it. */
const GRAB_TIME = 0.28
/** A held book sits a little behind the hand, so the fingers close over its front. */
const HELD_DZ = -0.012
/** The fastest a book is let go at, metres per second. */
const MAX_THROW = 2.6

type State =
  | { kind: 'free' }
  | { kind: 'held'; side: Side; t: number; from: Pose2; fromZ: number }
  | { kind: 'dragged'; lx: number; ly: number; trail: { x: number; y: number; t: number }[] }

export interface Item {
  id: string
  def: PropDefinition
  visual: Object3D
  home: Pose2
  /** Where its paper is drawn (the paper updates in steps; the body underneath moves smoothly). */
  pose: Pose2
  z: number
  state: State
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => t * t * (3 - 2 * t)
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/**
 * The books: which are free, which a hand has, which a pointer has. The physics lives in {@link PropWorld}; this decides who is
 * holding what, keeps the paper in step with the bodies, and hands a book back to the physics when it is let go.
 */
export class PropSystem {
  readonly items: Item[] = []
  /** Told whenever a hand takes a book or lets go of one, so the hand can close and open. */
  onHeld: (side: Side, holding: boolean) => void = () => {}
  /** The book a free hand could take right now, and which hand. */
  reach: { item: Item; side: Side } | null = null
  private readonly target: Pose2 = { x: 0, y: 0, a: 0 }

  constructor(private readonly pw: PropWorld) {}

  add(id: string, def: PropDefinition, visual: Object3D, home: Pose2) {
    this.pw.addBody(id, def.half, def.density, home)
    const item: Item = { id, def, visual, home: { ...home }, pose: { ...home }, z: PROP_Z, state: { kind: 'free' } }
    this.items.push(item)
    this.draw(item)
    return item
  }

  get dragging() {
    return this.items.some((i) => i.state.kind === 'dragged')
  }

  get holding(): Side[] {
    return this.items.flatMap((i) => (i.state.kind === 'held' ? [i.state.side] : []))
  }

  step(dt: number) {
    this.pw.step(dt)
  }

  /** Brings every book's paper up to date: from its body, from the hand that has it, or from the pointer that has it. `dt` is the time since the last call. */
  refresh(dt: number, hands: Hands) {
    for (const it of this.items) {
      const st = it.state
      if (st.kind === 'free') {
        this.pw.pose(it.id, it.pose)
        it.z = PROP_Z
        if (it.pose.y < -0.4 || Math.abs(it.pose.x) > STAGE_HALF_X + 0.3) this.sendHome(it)
      } else if (st.kind === 'held') {
        const h = hands[st.side]
        if (!h) {
          this.letGo(it, hands)
        } else {
          st.t += dt
          const b = smooth(Math.min(1, st.t / GRAB_TIME))
          heldPose(h, st.side, it.def.half[0], it.def.half[1], this.target)
          it.pose.x = lerp(st.from.x, this.target.x, b)
          it.pose.y = lerp(st.from.y, this.target.y, b)
          it.pose.a = st.from.a + wrap(this.target.a - st.from.a) * b
          it.z = lerp(st.fromZ, h.z + HELD_DZ, b)
        }
      }
      this.draw(it)
    }
    this.reach = this.nearest(hands)
    for (const it of this.items) {
      const glint = it.visual.getObjectByName('glint')
      if (glint) glint.visible = this.reach?.item === it
    }
  }

  /** A free book within reach of a free hand: the nearest such pair. */
  nearest(hands: Hands): { item: Item; side: Side } | null {
    let best: { item: Item; side: Side } | null = null
    let bestD = REACH
    const busy = this.holding
    for (const side of ['L', 'R'] as const) {
      const h = hands[side]
      if (!h || busy.includes(side)) continue
      for (const it of this.items) {
        if (it.state.kind !== 'free') continue
        const d = boxDistance(it.pose, it.def.half[0], it.def.half[1], h.x, h.y)
        if (d < bestD) {
          bestD = d
          best = { item: it, side }
        }
      }
    }
    return best
  }

  /** Takes the nearest book in reach, or if none is in reach, lets go of whatever is held. Returns what happened. */
  toggleHold(hands: Hands): 'took' | 'dropped' | 'nothing' {
    const r = this.nearest(hands)
    if (r) {
      this.take(r.item, r.side)
      return 'took'
    }
    const held = this.items.filter((i) => i.state.kind === 'held')
    for (const it of held) this.letGo(it, hands)
    return held.length ? 'dropped' : 'nothing'
  }

  private take(it: Item, side: Side) {
    this.pw.hold(it.id)
    it.state = { kind: 'held', side, t: 0, from: { ...it.pose }, fromZ: it.z }
    this.onHeld(side, true)
  }

  /** Lets go of a held book: it carries on at the hand's speed, and the world takes it from there. */
  private letGo(it: Item, hands: Hands) {
    const st = it.state
    if (st.kind !== 'held') return
    const h = hands[st.side]
    let vx = h ? h.vx * 0.9 : 0
    let vy = h ? h.vy * 0.9 : 0
    const sp = Math.hypot(vx, vy)
    if (sp > MAX_THROW) {
      vx *= MAX_THROW / sp
      vy *= MAX_THROW / sp
    }
    this.pw.release(it.id, it.pose, vx, vy, 0)
    it.state = { kind: 'free' }
    this.onHeld(st.side, false)
  }

  /** The book under a point in the stage plane, if any (a little leeway so a fingertip or a cursor finds a thin book). */
  pick(px: number, py: number, margin = 0.012): Item | null {
    let best: Item | null = null
    let bestD = margin
    for (const it of this.items) {
      const d = boxDistance(it.pose, it.def.half[0], it.def.half[1], px, py)
      if (d < bestD) {
        bestD = d
        best = it
      }
    }
    return best
  }

  /** A pointer takes hold of a book (taking it from her hand if she has it), by the point (px, py). */
  beginDrag(it: Item, px: number, py: number, hands: Hands, now: number) {
    if (it.state.kind === 'held') {
      const side = it.state.side
      this.pw.hold(it.id) // stays out of the world: the pointer has it now
      this.onHeld(side, false)
    } else if (it.state.kind === 'free') {
      this.pw.hold(it.id)
    }
    const dx = px - it.pose.x
    const dy = py - it.pose.y
    const c = Math.cos(-it.pose.a)
    const s = Math.sin(-it.pose.a)
    const [hw, hh] = it.def.half
    it.state = { kind: 'dragged', lx: clamp(c * dx - s * dy, -hw, hw), ly: clamp(s * dx + c * dy, -hh, hh), trail: [{ x: px, y: py, t: now }] }
    it.z = PROP_Z
    this.refresh(0, hands)
  }

  dragTo(it: Item, px: number, py: number, now: number) {
    const st = it.state
    if (st.kind !== 'dragged') return
    const c = Math.cos(it.pose.a)
    const s = Math.sin(it.pose.a)
    it.pose.x = clamp(px - (c * st.lx - s * st.ly), -STAGE_HALF_X, STAGE_HALF_X)
    it.pose.y = Math.max(0.05, py - (s * st.lx + c * st.ly))
    st.trail.push({ x: px, y: py, t: now })
    while (st.trail.length > 2 && now - st.trail[0].t > 120) st.trail.shift()
    this.draw(it)
  }

  /** The pointer lets go: the book is thrown at the speed the pointer was moving. */
  endDrag(it: Item, now: number) {
    const st = it.state
    if (st.kind !== 'dragged') return
    const a = st.trail[0]
    const b = st.trail[st.trail.length - 1]
    const dt = (b.t - a.t) / 1000
    let vx = 0
    let vy = 0
    if (dt > 0.016 && now - b.t < 100) {
      vx = (b.x - a.x) / dt
      vy = (b.y - a.y) / dt
      const sp = Math.hypot(vx, vy)
      if (sp > MAX_THROW) {
        vx *= MAX_THROW / sp
        vy *= MAX_THROW / sp
      }
    }
    this.pw.release(it.id, it.pose, vx, vy, 0)
    it.state = { kind: 'free' }
  }

  /** Puts every book back where it started. */
  tidy(hands: Hands) {
    for (const it of this.items) this.sendHome(it)
    this.refresh(0, hands)
  }

  private sendHome(it: Item) {
    const st = it.state
    if (st.kind === 'held') this.onHeld(st.side, false)
    this.pw.release(it.id, it.home, 0, 0, 0)
    it.pose = { ...it.home }
    it.state = { kind: 'free' }
  }

  private draw(it: Item) {
    it.visual.position.set(it.pose.x, it.pose.y, it.z)
    it.visual.rotation.z = it.pose.a
  }
}
