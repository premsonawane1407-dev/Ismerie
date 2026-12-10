import { Vector3, type Camera } from 'three'
import { BAR, RING, STRINGS, type PullKey } from '../rig/bar'
import { CONTROL_RANGE, type ControlPose } from '../rig/control'
import type { Bar } from '../rig/bar'
import { PUPPET_ORIGIN } from '../theatre/stageConfig'

/**
 * What a hand can take hold of: the bar (to move it), a brass knob at each end of the bar (to tilt it), the head
 * paddle (to turn and nod the head), a knob at each end of the paddle (to tilt the head) and four brass rings (to
 * draw a hand or a knee string in). Plain math, no scene objects: where each grip is, which one a pointer is
 * nearest to, and what a drag does to the control pose.
 */
export type GripId = 'move' | 'rollL' | 'rollR' | 'paddle' | 'tiltL' | 'tiltR' | 'pullHandL' | 'pullHandR' | 'pullKneeL' | 'pullKneeR' | 'pullBow'

export const PULL_GRIPS: Record<PullKey, GripId> = { handL: 'pullHandL', handR: 'pullHandR', kneeL: 'pullKneeL', kneeR: 'pullKneeR', bow: 'pullBow' }
const PULL_OF: Partial<Record<GripId, PullKey>> = { pullHandL: 'handL', pullHandR: 'handR', pullKneeL: 'kneeL', pullKneeR: 'kneeR', pullBow: 'bow' }

/** How far past the bar's end, and the paddle's, the brass knobs sit. */
export const KNOB_OUT = 0.02

/** Where a pull ring rides, in the bar's own space, for a given amount of string drawn in. */
export function ringLocal(pull: PullKey, drawn: number, out: Vector3): Vector3 {
  const def = STRINGS.find((s) => s.pull === pull)!
  const hi = CONTROL_RANGE[pull][1]
  return out.set(def.at[0], def.at[1] + RING.rest[pull] + (RING.travel * drawn) / hi, def.at[2])
}

export interface Grip {
  id: GripId
  /** A point (a knob or ring) or a line (the bar or the paddle), in the stage's world space. */
  a: Vector3
  b?: Vector3
}

const tmp = new Vector3()
const origin = new Vector3(...PUPPET_ORIGIN)

/** Every grip's place right now, in world space, from the bar's matrices. */
export function gripsNow(bar: Bar, out: Grip[] = []): Grip[] {
  out.length = 0
  const world = (m: typeof bar.main, x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(m).add(origin)
  const H = BAR.mainHalf
  const P = BAR.headHalf
  out.push({ id: 'rollL', a: world(bar.main, -H - KNOB_OUT, 0, 0) })
  out.push({ id: 'rollR', a: world(bar.main, H + KNOB_OUT, 0, 0) })
  out.push({ id: 'tiltL', a: world(bar.head, -P - KNOB_OUT, 0, 0) })
  out.push({ id: 'tiltR', a: world(bar.head, P + KNOB_OUT, 0, 0) })
  for (const [pull, id] of Object.entries(PULL_GRIPS) as [PullKey, GripId][]) {
    ringLocal(pull, bar.value[pull], tmp)
    out.push({ id, a: world(bar.main, tmp.x, tmp.y, tmp.z) })
  }
  out.push({ id: 'move', a: world(bar.main, -H, 0, 0), b: world(bar.main, H, 0, 0) })
  out.push({ id: 'paddle', a: world(bar.head, -P, 0, 0), b: world(bar.head, P, 0, 0) })
  return out
}

/** How close a pointer has to be to take hold, in CSS pixels. Fingers are fat. */
export const REACH: Record<string, number> = { mouse: 16, pen: 22, touch: 34 }

const sa = new Vector3()
const sb = new Vector3()

/** Screen position (CSS pixels from the canvas corner) of a world point. */
export function toScreen(camera: Camera, p: Vector3, width: number, height: number, out: Vector3): Vector3 {
  out.copy(p).project(camera)
  out.x = (out.x * 0.5 + 0.5) * width
  out.y = (-out.y * 0.5 + 0.5) * height
  return out
}

/**
 * The grip a pointer at (px, py) would take hold of, if any. Knobs and rings win over the bar and the paddle
 * when both are in reach, and the nearest wins among equals.
 */
export function pick(grips: Grip[], camera: Camera, width: number, height: number, px: number, py: number, reach: number): GripId | null {
  let best: GripId | null = null
  let bestScore = Infinity
  for (const g of grips) {
    toScreen(camera, g.a, width, height, sa)
    let d: number
    if (g.b) {
      toScreen(camera, g.b, width, height, sb)
      const dx = sb.x - sa.x
      const dy = sb.y - sa.y
      const len2 = dx * dx + dy * dy || 1
      const t = Math.max(0, Math.min(1, ((px - sa.x) * dx + (py - sa.y) * dy) / len2))
      d = Math.hypot(px - (sa.x + dx * t), py - (sa.y + dy * t))
    } else d = Math.hypot(px - sa.x, py - sa.y)
    // a line only counts a little less than a point at the same distance, so a knob beats the bar beside it
    const score = g.b ? d + reach * 0.35 : d
    if (d <= reach && score < bestScore) {
      best = g.id
      bestScore = score
    }
  }
  return best
}

export interface DragStart {
  id: GripId
  /** The control pose when the hand took hold. */
  control: ControlPose
  /** Where the pointer's ray met the grip's plane, in world space, then. */
  p0: Vector3
}

const clampTo = (k: keyof ControlPose, v: number) => Math.min(CONTROL_RANGE[k][1], Math.max(CONTROL_RANGE[k][0], v))

/** How far a drag of the head paddle turns and nods the head: radians per metre of hand travel. */
const PADDLE_GAIN = 5

/**
 * What dragging a grip to `p` (a point in world space, on the plane through where it was taken) does to the control
 * pose. Returns only the controls it changes. `now` is where the bar and paddle visibly are, for where their middles are.
 */
export function dragTo(start: DragStart, p: Vector3, now: ControlPose): Partial<ControlPose> {
  const c = start.control
  switch (start.id) {
    case 'move':
      return { x: clampTo('x', c.x + (p.x - start.p0.x)), y: clampTo('y', c.y + (p.y - start.p0.y)) }
    case 'rollR':
    case 'rollL': {
      // the knob follows the pointer, so the bar turns about its middle to point at it
      const cx = origin.x + now.x
      const cy = origin.y + BAR.restY + now.y
      const s = start.id === 'rollR' ? 1 : -1
      return { roll: clampTo('roll', Math.atan2(s * (p.y - cy), s * (p.x - cx))) }
    }
    case 'paddle':
      return {
        headTurn: clampTo('headTurn', c.headTurn + (p.x - start.p0.x) * PADDLE_GAIN),
        headNod: clampTo('headNod', c.headNod - (p.y - start.p0.y) * PADDLE_GAIN),
      }
    case 'tiltR':
    case 'tiltL': {
      const cx = origin.x + now.x
      const cy = origin.y + BAR.restY + now.y + BAR.postH
      const s = start.id === 'tiltR' ? 1 : -1
      return { headTilt: clampTo('headTilt', Math.atan2(s * (p.y - cy), s * (p.x - cx))) }
    }
    default: {
      const key = PULL_OF[start.id]
      if (!key) return {}
      // lifting the ring draws the string in; the ring travels RING.travel over the string's whole range
      return { [key]: clampTo(key, c[key] + ((p.y - start.p0.y) * CONTROL_RANGE[key][1]) / RING.travel) }
    }
  }
}
