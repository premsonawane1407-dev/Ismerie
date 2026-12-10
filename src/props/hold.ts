import type { Pose2 } from './world'

/** Where a hand is: its palm point in the world, how far the forearm leans from hanging (radians), and how fast the wrist moves. */
export interface HandFrame {
  x: number
  y: number
  z: number
  phi: number
  vx: number
  vy: number
}

export type Side = 'L' | 'R'
export type Hands = Record<Side, HandFrame | null>

/** The hand takes a book by its inner edge, a little above the middle. */
const GRIP_INSET = 0.004
const GRIP_UP = 0.25
/** The book stays mostly upright however the forearm tilts, as a held book does. */
const KEEP_UPRIGHT = 0.35

/** Where the book's centre goes when `hand` holds a book of half size (hw, hh): hung from the hand, outward and downward. */
export function heldPose(hand: HandFrame, side: Side, hw: number, hh: number, out: Pose2): Pose2 {
  const out_ = side === 'R' ? 1 : -1
  const a = KEEP_UPRIGHT * hand.phi
  const gx = -out_ * (hw - GRIP_INSET)
  const gy = hh * GRIP_UP
  const c = Math.cos(a)
  const s = Math.sin(a)
  out.x = hand.x - (c * gx - s * gy)
  out.y = hand.y - (s * gx + c * gy)
  out.a = a
  return out
}

/** The distance from the point (px, py) to the nearest part of a box at `pose` with half size (hw, hh): 0 if the point is inside. */
export function boxDistance(pose: Pose2, hw: number, hh: number, px: number, py: number): number {
  const dx = px - pose.x
  const dy = py - pose.y
  const c = Math.cos(-pose.a)
  const s = Math.sin(-pose.a)
  const lx = c * dx - s * dy
  const ly = s * dx + c * dy
  return Math.hypot(lx - Math.max(-hw, Math.min(hw, lx)), ly - Math.max(-hh, Math.min(hh, ly)))
}
